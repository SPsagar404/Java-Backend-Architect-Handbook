
# Part 17: How MySQL Stores and Finds Your Data (InnoDB Internals)

> **In one line:** InnoDB stores every table **as a B+ tree ordered by the primary key**, reads and writes in 16 KB pages through an in-memory **buffer pool**, and protects commits with the **redo log**. Understand this and indexing, locking and performance all make sense.

## 17.1 Simple Picture: A Library

- The **clustered index** (primary key) is the bookshelf itself: books (rows) are physically arranged by their number.
- A **secondary index** is the card catalogue: it lists "author -> book number". To get the book, you find the card, then walk to the shelf (a second lookup).
- The **buffer pool** is the reading table: pages you used recently stay on the table, so you do not walk to the shelves (disk) again.

## 17.2 The Clustered Index (Primary Key)

```
                      [ root page: 1 | 5000 | 9000 ]
                     /              |               \
        [ 1 | 2500 ]         [ 5000 | 7000 ]       [ 9000 | ... ]       <- internal pages (keys only)
         /       \             /        \
 [rows 1..2499] [rows 2500..4999] ...                                   <- leaf pages hold FULL ROWS
      <-> linked list between leaf pages (fast range scans)
```

- Leaf pages contain the **whole row**. So a lookup by primary key goes straight to the data: 3-4 page reads even for hundreds of millions of rows.
- Rows are stored **in primary key order**. Inserting random keys (random UUIDs) splits pages all over the tree -> slower inserts, fragmented, bigger tables. Sequential keys (AUTO_INCREMENT, time-ordered UUIDs) append at the end.
- No primary key defined? InnoDB uses the first `NOT NULL UNIQUE` index, or creates a hidden 6-byte row ID. **Always define a primary key.**

## 17.3 Secondary Indexes and the "Double Lookup"

```sql
CREATE INDEX idx_orders_customer ON orders (customer_id);
SELECT id, status, total FROM orders WHERE customer_id = 42;
```

```
 idx_orders_customer leaf:  (customer_id=42, id=1001) (42, 1007) (42, 1310) ...
                                     |                   |
                                     v                   v
 clustered index:            row 1001 {status,total}  row 1007 {...}      <- one extra lookup PER ROW
```

- A secondary index stores **index columns + the primary key**. Every match needs a second lookup into the clustered index ("bookmark lookup").
- For 3 rows that is nothing. For 300,000 rows, MySQL may decide a **full table scan is cheaper** -- and ignore your index.
- **Covering index:** if the index already contains every column the query needs, no second lookup happens (`Extra: Using index`).

```sql
CREATE INDEX idx_orders_cust_status_total ON orders (customer_id, status, total);
-- Now the query above is answered from the index alone (id is included automatically).
```

- A long primary key makes **every** secondary index bigger (each entry copies the PK). Another reason to prefer `BIGINT` over `VARCHAR(255)` primary keys.

## 17.4 Buffer Pool -- Why "Hot" Queries Are Fast

- InnoDB never reads a single row from disk; it reads the whole **16 KB page** into the buffer pool.
- Pages stay in memory (LRU with a "young/old" split so one big scan does not push out hot pages).
- On a dedicated DB server give the buffer pool **~70-80% of RAM** (`innodb_buffer_pool_size`).
- **Health check:** buffer pool hit ratio should be > 99% for OLTP workloads. If your working set (hot data + indexes) does not fit, every query becomes a disk read.

## 17.5 What Happens When You COMMIT

```
 UPDATE accounts SET balance = balance - 100 WHERE id = 7;
   1. Page with row 7 is loaded into the buffer pool (if not already there)
   2. Old version written to the UNDO log            -> for rollback and MVCC readers
   3. Row changed in memory (page is now "dirty")
   4. Change described in the REDO log buffer
 COMMIT;
   5. Redo log flushed to disk (fsync)                -> commit is now DURABLE
   6. Binary log written (for replication / point-in-time recovery)
   7. Dirty page written to the data file LATER by background flushing (checkpointing)
```

| Log | Purpose | Simple picture |
|---|---|---|
| **Redo log** | Crash recovery: replay committed changes not yet in data files | Shop's daily receipt roll |
| **Undo log** | Rollback + old row versions for consistent reads (MVCC) | "Before" photos |
| **Binary log (binlog)** | Replication and point-in-time recovery | Copy of all changes for others |

**Why this is fast:** writing sequentially to the redo log is much cheaper than writing random data pages. The data pages are flushed in the background.

**Durability settings:** `innodb_flush_log_at_trx_commit=1` and `sync_binlog=1` (defaults) = no committed transaction lost on crash. Changing them to 0/2 is faster but can lose the last second of commits -- only for data you can rebuild.

**Remember:** Primary key = physical order of the table. Secondary index = card catalogue + extra lookup. Memory (buffer pool) decides whether your queries touch disk.

---

# Part 18: Indexing in Depth -- Designing the Right Index

> **In one line:** A good index matches **how the query filters and sorts**: equality columns first, then the range or sort column. One well-designed composite index often beats five single-column indexes.

## 18.1 The Leftmost Prefix Rule (With a Phone Book)

A phone book is sorted by **(last_name, first_name)**. You can quickly find:
- everyone named "Sharma" (first column),
- "Sharma, Ravi" (both columns).
You **cannot** quickly find everyone named "Ravi" -- first names are scattered across the whole book.

```sql
CREATE INDEX idx ON orders (customer_id, status, created_at);
```

| Query `WHERE` | Uses index? | Why |
|---|---|---|
| `customer_id = 42` | Yes | Leftmost column |
| `customer_id = 42 AND status = 'PAID'` | Yes, both columns | Prefix |
| `customer_id = 42 AND status = 'PAID' AND created_at > '2025-01-01'` | Yes, all three | Equality, equality, range |
| `customer_id = 42 ORDER BY created_at` | Partly: filter yes, sort needs `status` fixed | Gap in the middle |
| `status = 'PAID'` | No (or full index scan) | Leftmost column missing |
| `customer_id > 40 AND status = 'PAID'` | Only `customer_id` range | **After a range, later columns cannot be used to seek** |

## 18.2 The Design Recipe: Equality -> Sort/Range

For this query:

```sql
SELECT id, total, created_at FROM orders
WHERE customer_id = ? AND status = 'PAID'
ORDER BY created_at DESC
LIMIT 20;
```

Best index: `(customer_id, status, created_at)`.
- Equality columns (`customer_id`, `status`) first -> MySQL jumps to the exact slice.
- `created_at` next -> rows in that slice are already sorted -> **no filesort**, and `LIMIT 20` stops after 20 rows.
- Add `total` at the end to make it **covering**: `(customer_id, status, created_at, total)`.

## 18.3 Selectivity and Cardinality

- **Selectivity** = how much a condition narrows the rows. `email = ?` (1 row) is very selective; `is_active = 1` (90% of rows) is not.
- An index on a low-selectivity column alone rarely helps -- reading 90% of rows via an index is slower than a scan.
- But low-selectivity columns are fine **inside** a composite index after a selective column, or when you look for the rare value (`status = 'FAILED'` when only 0.1% fail).
- MySQL decides using **statistics** (`SHOW INDEX` -> Cardinality). Stale statistics cause bad plans: run `ANALYZE TABLE orders;` after big data changes. For skewed non-indexed columns, MySQL 8 supports **histograms**: `ANALYZE TABLE orders UPDATE HISTOGRAM ON status;`

## 18.4 Sargable Queries -- Let the Index Work

"Sargable" = written so the index **can** be used. Never wrap the indexed column in a function or calculation.

| Not sargable (full scan) | Sargable rewrite |
|---|---|
| `WHERE YEAR(created_at) = 2025` | `WHERE created_at >= '2025-01-01' AND created_at < '2026-01-01'` |
| `WHERE DATE(created_at) = '2025-03-14'` | `WHERE created_at >= '2025-03-14' AND created_at < '2025-03-15'` |
| `WHERE price * 1.18 > 1000` | `WHERE price > 1000 / 1.18` |
| `WHERE LOWER(email) = 'a@b.com'` | Store normalised email, or a **functional index** (MySQL 8.0.13+): `CREATE INDEX ix ON users ((LOWER(email)));` |
| `WHERE phone = 9876543210` (phone is VARCHAR) | `WHERE phone = '9876543210'` -- type mismatch forces conversion on every row |
| `WHERE name LIKE '%kumar'` | Leading wildcard cannot use B-tree; use FULLTEXT or a search engine |
| `WHERE a = 1 OR b = 2` | Separate indexes on a and b + `UNION`, or rely on index merge |

## 18.5 Useful MySQL 8 Index Features

| Feature | Use |
|---|---|
| **Invisible index** `ALTER TABLE t ALTER INDEX ix INVISIBLE;` | Test dropping an index safely: the optimizer ignores it but it is still maintained; make it VISIBLE again instantly if queries get slow |
| **Descending index** `(created_at DESC)` | Mixed sort orders like `ORDER BY a ASC, b DESC` without filesort |
| **Functional index** | Index an expression (`LOWER(email)`, JSON value) |
| **Index Condition Pushdown** (`Using index condition`) | Filters later index columns inside the storage engine before fetching rows |
| **Prefix index** `(url(100))` | Index long strings cheaply (cannot be covering, less selective) |

## 18.6 How Many Indexes Are Too Many?

Every index:
- Slows every `INSERT`, and every `UPDATE`/`DELETE` that touches its columns.
- Uses buffer pool memory (competing with data).
- Must be considered by the optimizer.

**Practical rules:** design indexes from the **top queries** (by total time), not by guessing; remove duplicates (`(a)` is redundant if `(a, b)` exists); find unused ones with `sys.schema_unused_indexes`; a typical OLTP table has 3-6 indexes.

**Remember:** Equality first, then range/sort, then extra columns for covering. Keep queries sargable. Measure with EXPLAIN, do not guess.

---

# Part 19: Reading EXPLAIN Like a Pro

> **In one line:** `EXPLAIN` shows the **plan** MySQL will use; `EXPLAIN ANALYZE` actually runs the query and shows **real** row counts and time. Read the `type`, `key`, `rows` and `Extra` columns first.

## 19.1 The Columns That Matter

| Column | Question it answers |
|---|---|
| `type` | **How** is the table accessed? (see ladder below) |
| `possible_keys` / `key` | Which indexes could be used / which one **was** chosen |
| `key_len` | How many bytes of the index are used -> how many columns of a composite index |
| `rows` | Estimated rows to examine (estimate, not exact) |
| `filtered` | % of examined rows that survive the WHERE |
| `Extra` | Important details: covering, filesort, temporary table... |

## 19.2 The `type` Ladder (Best to Worst)

```
 system / const   one row by primary key or unique key           WHERE id = 5
 eq_ref           one row per joined row via PK/unique             JOIN customers c ON c.id = o.customer_id
 ref              several rows via non-unique index equality       WHERE customer_id = 42
 range            index range                                       WHERE created_at BETWEEN ... / IN (...)
 index            FULL scan of an index (better than ALL only if covering)
 ALL              FULL TABLE SCAN                                    <- investigate on big tables
```

## 19.3 The `Extra` Values You Must Know

| Extra | Meaning | Good or bad? |
|---|---|---|
| `Using index` | Covering index -- no table lookup | Good |
| `Using where` | Rows filtered after reading | Normal; bad if `rows` is huge |
| `Using index condition` | Index Condition Pushdown | Good |
| `Using filesort` | Extra sort step (memory or disk) | Bad on large results -- fix with index order |
| `Using temporary` | Temporary table (GROUP BY / DISTINCT / UNION) | Bad on large results |
| `Using join buffer (hash join)` | No usable index for the join | Often a missing index on the join column |
| `Select tables optimized away` | Answered from index metadata (e.g. `MIN(id)`) | Great |

## 19.4 Worked Example: From 4 Seconds to 3 Milliseconds

```sql
EXPLAIN SELECT id, total FROM orders
WHERE customer_id = 42 AND status = 'PAID'
ORDER BY created_at DESC LIMIT 20;
```

**Before** (only an index on `status`):
```
 type: ref   key: idx_status   rows: 2,400,000   Extra: Using where; Using filesort
```
Reads 2.4 million PAID orders, filters by customer, sorts them all, returns 20.

**After** `CREATE INDEX idx_cust_status_created ON orders (customer_id, status, created_at, total);`
```
 type: ref   key: idx_cust_status_created   rows: 20   Extra: Backward index scan; Using index
```
Jumps to customer 42 + PAID, reads 20 entries already sorted, covering. Done.

## 19.5 EXPLAIN ANALYZE (MySQL 8.0.18+)

```sql
EXPLAIN ANALYZE SELECT ...;
-> Limit: 20 row(s)  (cost=4.5 rows=20) (actual time=0.05..0.21 rows=20 loops=1)
    -> Index lookup on orders using idx_cust_status_created (customer_id=42, status='PAID') (reverse)
       (actual time=0.05..0.20 rows=20 loops=1)
```

- Compare **estimated rows vs actual rows**. A big difference = stale statistics or skewed data -> `ANALYZE TABLE`, histograms.
- `loops` x `rows` in nested joins shows where the work explodes.
- Careful: it **executes** the query -- never run it on a heavy `UPDATE`/`DELETE` in production.

**Remember:** Look for `ALL` on big tables, `Using filesort`/`Using temporary` on big results, and estimated vs actual rows. Fix with the right composite index or a query rewrite.

---

# Part 20: Joins, Subqueries and Query Rewriting

> **In one line:** MySQL joins tables mostly with **nested loops driven by indexes**, so the join column of the inner table must be indexed. Many slow queries become fast with a simple rewrite.

## 20.1 How a Join Executes

```
 SELECT ... FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status = 'NEW';

 for each row in orders where status = 'NEW'          (outer / driving table)
     look up customers by PRIMARY KEY c.id            (inner table: eq_ref, 1 page read)
```

- If the inner join column has **no index**, MySQL 8.0.18+ uses a **hash join** (builds a hash table of one side) -- better than old block nested loop, but still a sign you may be missing an index.
- The optimizer picks the join **order**: usually the table that leaves the fewest rows after filtering drives the join.
- Index the **foreign key columns** you join on (`orders.customer_id`). InnoDB creates an index automatically for a declared foreign key, but if you do not declare FKs you must add it yourself.

## 20.2 IN vs EXISTS vs JOIN

```sql
-- Customers who ordered in 2025 -- three ways
SELECT * FROM customers c WHERE c.id IN (SELECT o.customer_id FROM orders o WHERE o.created_at >= '2025-01-01');
SELECT * FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.created_at >= '2025-01-01');
SELECT DISTINCT c.* FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.created_at >= '2025-01-01';
```

- In MySQL 8 the optimizer converts `IN`/`EXISTS` subqueries into **semi-joins**, so the first two are usually equally fast.
- The JOIN version needs `DISTINCT` (a customer with 10 orders appears 10 times) -- extra work.
- **`NOT IN` trap:** if the subquery returns any `NULL`, `NOT IN` returns **no rows at all**. Prefer `NOT EXISTS` or `LEFT JOIN ... WHERE x.id IS NULL`.

## 20.3 Rewrites That Fix Real Slow Queries

| Slow pattern | Faster rewrite |
|---|---|
| `SELECT *` on wide tables | Select only needed columns (enables covering indexes, less network) |
| Deep pagination `LIMIT 20 OFFSET 200000` (reads and throws away 200,000 rows) | **Keyset pagination:** `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20` |
| `ORDER BY RAND() LIMIT 1` | Pick a random id in range in the app, then `WHERE id >= ? LIMIT 1` |
| `COUNT(*)` on huge table for every page view | Cache the count, show "10,000+", or maintain a counter table |
| Correlated subquery in SELECT list executed per row | Rewrite as a JOIN with GROUP BY, or a window function |
| `OR` across different columns | `UNION ALL` of two indexed queries (dedupe if needed) |
| N+1 queries from the application loop | One query with `IN (...)` or a JOIN |
| Large `IN` list of 50,000 ids | Load ids into a temporary table and JOIN; or batch in chunks of 1,000 |

## 20.4 Keyset Pagination in Detail

```sql
-- Page 1
SELECT id, created_at, total FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- Next page: pass the LAST row's (created_at, id) from the previous page
SELECT id, created_at, total FROM orders
WHERE customer_id = 42
  AND (created_at < :lastCreatedAt OR (created_at = :lastCreatedAt AND id < :lastId))
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Index: `(customer_id, created_at, id)`. Every page costs the same, page 1 or page 10,000. Trade-off: no "jump to page 57" -- fine for feeds, infinite scroll and APIs.

## 20.5 Derived Tables and CTEs

- MySQL 8 can **merge** simple derived tables/CTEs into the outer query, or **materialise** them into a temporary table (indexed automatically when useful).
- A CTE referenced several times may be materialised once -- good for reuse, but check EXPLAIN for large temporary tables.
- Push filters **inside** the CTE/derived table when possible so fewer rows are materialised.

**Remember:** Index the join columns, prefer `NOT EXISTS` over `NOT IN`, use keyset pagination for deep pages, and rewrite row-by-row patterns into set-based SQL.

---

# Part 21: Locking and MVCC in Depth

> **In one line:** Normal `SELECT`s read a **snapshot** and take no locks (MVCC). `UPDATE`, `DELETE` and `SELECT ... FOR UPDATE` lock the **index records they scan** -- so a missing index can lock far more rows than you expect.

## 21.1 Two Kinds of Reads

| Read type | Statement | Sees | Locks |
|---|---|---|---|
| **Consistent (snapshot) read** | plain `SELECT` | Data as of the snapshot (start of first read in the transaction under REPEATABLE READ; each statement under READ COMMITTED) | None -- readers never block writers |
| **Locking (current) read** | `SELECT ... FOR UPDATE` / `FOR SHARE`, `UPDATE`, `DELETE` | The **latest committed** version | Row locks (and gap locks under REPEATABLE READ) |

**MVCC picture:** each row has hidden "transaction id" and "roll pointer" fields. A reader that needs an older version follows the pointer into the **undo log** to rebuild the row as it was at its snapshot.

## 21.2 Record, Gap and Next-Key Locks

```
 index on orders.amount:   ... 100 ......... 200 ......... 300 ...
                                 ^           ^    ^
                          record lock   gap lock  next-key lock = record + gap before it
```

| Lock | Locks | Purpose |
|---|---|---|
| **Record lock** | One index entry | Protect an existing row |
| **Gap lock** | The space between entries | Stop inserts into a range (prevents phantoms) |
| **Next-key lock** | Record + the gap before it | Default for locking reads/updates under REPEATABLE READ |
| **Insert intention lock** | Special gap lock for inserts | Many inserts into the same gap at different positions do not block each other |

```sql
-- Session A (REPEATABLE READ)
START TRANSACTION;
SELECT * FROM orders WHERE amount BETWEEN 100 AND 200 FOR UPDATE;   -- locks entries AND gaps in that range

-- Session B
INSERT INTO orders (amount, ...) VALUES (150, ...);                  -- BLOCKS until A commits (gap lock)
```

Under **READ COMMITTED**, gap locking is mostly disabled -> fewer lock waits and deadlocks, but phantom rows become possible. Many high-concurrency OLTP systems choose READ COMMITTED (it needs `binlog_format=ROW`, the default since MySQL 5.7.7; statement-based binlog is not allowed with it).

## 21.3 The Missing-Index Trap

```sql
-- No index on orders.reference_no
UPDATE orders SET status = 'CANCELLED' WHERE reference_no = 'REF-991';
```

InnoDB locks **every index record it scans**. Without an index it scans the whole clustered index -> **locks every row in the table** (under REPEATABLE READ) until commit. Every other writer waits. One missing index turns a 1-row update into a table-wide lock.

**Fix:** index the columns used in `WHERE` of `UPDATE`/`DELETE`/`FOR UPDATE`.

## 21.4 A Deadlock Step by Step

```
 Time  Session A                                   Session B
 t1    UPDATE accounts SET ... WHERE id = 1;       
       (locks row 1)
 t2                                                UPDATE accounts SET ... WHERE id = 2;
                                                   (locks row 2)
 t3    UPDATE accounts SET ... WHERE id = 2;       
       (waits for B)
 t4                                                UPDATE accounts SET ... WHERE id = 1;
                                                   (waits for A)  -> CYCLE
 t5    InnoDB detects the cycle immediately and rolls back the "cheaper" transaction:
       ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction
```

**Prevention:**
1. Lock rows in a **consistent order** (e.g. always lower account id first): `ORDER BY id ... FOR UPDATE`.
2. Keep transactions **short**; no user input or HTTP calls inside them.
3. Index the `WHERE` columns so fewer rows/gaps are locked.
4. Consider READ COMMITTED to remove most gap-lock deadlocks.
5. **Retry** the rolled-back transaction in the application (Spring: retry on `DeadlockLoserDataAccessException` / `CannotAcquireLockException`).

## 21.5 Diagnosing Lock Waits in Production

```sql
-- Who is waiting for whom (MySQL 8)
SELECT * FROM sys.innodb_lock_waits\G

-- Locks currently held / requested
SELECT engine_transaction_id, object_name, index_name, lock_type, lock_mode, lock_status, lock_data
FROM performance_schema.data_locks;

-- Long-running transactions (often the root blocker)
SELECT trx_id, trx_started, TIMESTAMPDIFF(SECOND, trx_started, NOW()) AS age_s, trx_mysql_thread_id, trx_query
FROM information_schema.innodb_trx ORDER BY trx_started;

-- Last deadlock details
SHOW ENGINE INNODB STATUS\G
```

`innodb_lock_wait_timeout` (default 50 s) is how long a statement waits before `ERROR 1205`. For APIs, a shorter value (5-10 s at session level) fails faster.

## 21.6 Job Queues With SKIP LOCKED

Several workers pick jobs from one table without blocking each other (MySQL 8.0.1+):

```sql
START TRANSACTION;
SELECT id, payload FROM jobs
WHERE status = 'PENDING'
ORDER BY id
LIMIT 10
FOR UPDATE SKIP LOCKED;          -- rows locked by other workers are skipped, not waited for
UPDATE jobs SET status = 'RUNNING', picked_at = NOW() WHERE id IN (...);
COMMIT;
```

`NOWAIT` instead fails immediately if a row is locked -- useful for "try to book this seat now".

**Remember:** Plain SELECTs do not lock. Locking statements lock what they **scan**, so index them. Deadlocks are normal at some rate: order your locks, keep transactions short, and retry.

---

# Part 22: Transactions in Practice

> **In one line:** A transaction makes several statements succeed or fail together. Keep it **short**, choose the isolation level deliberately, and protect read-modify-write logic from lost updates.

## 22.1 Seeing the Anomalies With Two Sessions

**Non-repeatable read (READ COMMITTED):**
```
 A: START TRANSACTION; SELECT balance FROM accounts WHERE id=7;   -> 1000
 B: UPDATE accounts SET balance = 500 WHERE id=7; COMMIT;
 A: SELECT balance FROM accounts WHERE id=7;                      -> 500   (changed inside A's transaction)
```
Under REPEATABLE READ (MySQL default), A sees 1000 both times -- the snapshot is fixed.

**Lost update (any level, if done naively):**
```
 A: SELECT stock FROM product WHERE id=1;   -> 10
 B: SELECT stock FROM product WHERE id=1;   -> 10
 A: UPDATE product SET stock = 9 WHERE id=1;  COMMIT;     (app computed 10 - 1)
 B: UPDATE product SET stock = 9 WHERE id=1;  COMMIT;     (should be 8!)  -> one sale lost
```

## 22.2 Three Ways to Prevent Lost Updates

| Technique | SQL | Best for |
|---|---|---|
| **Atomic update** | `UPDATE product SET stock = stock - 1 WHERE id = 1 AND stock >= 1;` (check affected rows) | Counters, stock, balances -- simplest and fastest |
| **Pessimistic lock** | `SELECT stock FROM product WHERE id = 1 FOR UPDATE;` then update in same tx | Complex logic between read and write, high contention |
| **Optimistic lock** | `UPDATE product SET stock = ?, version = version + 1 WHERE id = 1 AND version = ?;` (0 rows = conflict -> retry) | Low contention, web forms, JPA `@Version` |

## 22.3 Long Transactions -- The Silent Killer

A transaction that stays open for minutes (forgotten `autocommit=0` session, batch job, debugging session, app waiting on an API inside `@Transactional`):
- Holds **row locks** -> other writers time out.
- Holds a **metadata lock** on every table it touched -> `ALTER TABLE` waits, and then **all** new queries on the table queue behind the ALTER (Part 26).
- Prevents **undo purge**: InnoDB must keep old row versions for its snapshot. The "History list length" in `SHOW ENGINE INNODB STATUS` grows, undo space grows, and every read gets slower walking long version chains.

**Rules:** no network calls inside transactions; batch jobs commit every 1,000-10,000 rows; monitor `information_schema.innodb_trx` for transactions older than e.g. 60 s and alert.

## 22.4 Autocommit and Transaction Boundaries

- MySQL `autocommit=1` by default: every statement is its own transaction.
- Frameworks (Spring `@Transactional`, JDBC `setAutoCommit(false)`) group statements. Make sure every code path **commits or rolls back** -- a returned connection with an open transaction poisons the pool.
- DDL statements (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`) cause an **implicit commit** in MySQL -- they cannot be rolled back with your transaction.

## 22.5 Choosing the Isolation Level

| Choose | When |
|---|---|
| **REPEATABLE READ** (default) | General purpose; consistent reports inside one transaction |
| **READ COMMITTED** | High write concurrency, many gap-lock waits/deadlocks; each statement sees latest committed data |
| **SERIALIZABLE** | Rarely; turns plain SELECTs into locking reads (big concurrency cost) -- prefer explicit `FOR UPDATE` where needed |
| **READ UNCOMMITTED** | Almost never (dirty reads) |

Set per transaction where needed: `SET TRANSACTION ISOLATION LEVEL READ COMMITTED;` or `@Transactional(isolation = Isolation.READ_COMMITTED)`.

**Remember:** Short transactions, atomic updates for counters, `FOR UPDATE` or `@Version` for read-modify-write, and alerts on long-running transactions.
