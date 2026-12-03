
# Part 23: Data Types and Schema Design Rules

> **In one line:** Pick the **smallest correct type**, store money as `DECIMAL`, text as `utf8mb4`, time in UTC, and enforce rules with constraints. Bad types cause silent bugs that are very expensive to fix later.

## 23.1 Type Cheat Sheet

| Data | Use | Avoid | Why |
|---|---|---|---|
| IDs | `BIGINT UNSIGNED AUTO_INCREMENT` | `INT` for big tables | INT max ~2.1 billion (4.29 billion unsigned) -- tables do run out |
| Money | `DECIMAL(19,4)` or integer paise/cents in `BIGINT` | `FLOAT`, `DOUBLE` | `0.1 + 0.2 != 0.3` in floating point |
| Short text | `VARCHAR(n)` with realistic n | `VARCHAR(255)` everywhere, `TEXT` for short values | Large declared sizes inflate temporary tables and sort buffers |
| Character set | `utf8mb4` (MySQL 8 default) | `utf8` (= `utf8mb3`) | utf8mb3 cannot store emojis and some characters |
| Boolean | `TINYINT(1)` / `BOOLEAN` | `CHAR('Y'/'N')` | Smaller, clearer |
| Point in time (events) | `DATETIME(3)` stored in **UTC**, or `TIMESTAMP` | Local time without zone | DST/timezone bugs |
| Date only | `DATE` | `VARCHAR` dates | Sorting and range queries |
| Status | `VARCHAR(20)` + `CHECK`, or lookup table | `ENUM` for values that change | Adding an ENUM value is an ALTER; order quirks |
| Flexible attributes | `JSON` (+ generated column index for searched keys) | Huge EAV tables | Validated JSON, indexable paths |
| UUID | `BINARY(16)` with `UUID_TO_BIN(uuid, 1)`, or time-ordered UUIDv7 | `CHAR(36)` random UUID as PK | 36 bytes in every secondary index; random inserts split pages |

**`TIMESTAMP` vs `DATETIME`:** `TIMESTAMP` is converted to UTC for storage using the session time zone and only goes to **2038-01-19** (the "2038 problem"). `DATETIME` stores the value as given, range up to year 9999. Common practice: `DATETIME(3)` + always write UTC from the application.

## 23.2 NULL -- Small Word, Many Bugs

- `NULL` means "unknown". `NULL = NULL` is **not true** -> use `IS NULL`.
- `COUNT(col)` skips NULLs, `COUNT(*)` does not. `AVG(col)` ignores NULL rows.
- `NOT IN (subquery with NULL)` returns no rows (Part 20).
- `UNIQUE` allows **many** NULLs.
- Make columns `NOT NULL` unless "unknown" is a real business state. Use defaults (`DEFAULT 0`, `DEFAULT CURRENT_TIMESTAMP`).

## 23.3 Constraints Are Free Bug Prevention

```sql
CREATE TABLE payment (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id      BIGINT UNSIGNED NOT NULL,
  idempotency_key VARCHAR(64)  NOT NULL,
  amount        DECIMAL(19,4)  NOT NULL,
  status        VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
  created_at    DATETIME(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT uq_payment_idem   UNIQUE (idempotency_key),                         -- no double charge
  CONSTRAINT ck_payment_amount CHECK (amount > 0),                               -- enforced since 8.0.16
  CONSTRAINT ck_payment_status CHECK (status IN ('PENDING','CAPTURED','FAILED','REFUNDED')),
  CONSTRAINT fk_payment_order  FOREIGN KEY (order_id) REFERENCES orders(id),
  INDEX ix_payment_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

**Foreign keys -- use or not?**

| Use FKs | Skip FKs (enforce in app) |
|---|---|
| Single database, data integrity matters most | Very high write throughput where FK checks/locks hurt |
| Most business applications | Sharded data, online schema tools (gh-ost does not support FKs well) |
| Prevents orphan rows forever | Data across microservices (no FKs across databases anyway) |

## 23.4 JSON Columns Done Right

```sql
CREATE TABLE product (
  id         BIGINT UNSIGNED PRIMARY KEY,
  name       VARCHAR(200) NOT NULL,
  attributes JSON NOT NULL,
  brand      VARCHAR(100) AS (attributes->>'$.brand') STORED,    -- generated column
  INDEX ix_product_brand (brand)
);

SELECT id, name FROM product WHERE brand = 'Acme';                 -- uses the index
SELECT JSON_EXTRACT(attributes, '$.size') FROM product WHERE id = 5;
```

Use JSON for **truly variable** attributes; keep anything you filter, join or report on in real columns.

## 23.5 Naming and Design Conventions

- Plural or singular table names -- pick one and be consistent; `snake_case` columns.
- Every table: `id` PK, `created_at`, `updated_at`; consider `version` for optimistic locking.
- Soft delete (`deleted_at`) only when needed -- every query must filter it out, and unique constraints break: `UNIQUE(email, deleted_at)` still allows two **active** rows with the same email, because both have `deleted_at = NULL` and NULLs are never equal. Fix with a generated column (e.g. `active_email = IF(deleted_at IS NULL, email, NULL)`) that has the UNIQUE index.
- Store derived/aggregated data only with a clear refresh strategy.

**Remember:** DECIMAL for money, BIGINT for IDs, utf8mb4 for text, UTC for time, NOT NULL + constraints by default.

---

# Part 24: Advanced SQL Patterns You Will Actually Use

> **In one line:** Window functions, CTEs and a few classic patterns (top-N per group, gaps and islands, running totals, upsert) solve most "hard" reporting and interview problems in one query.

## 24.1 Window Frames: ROWS vs RANGE

```sql
SELECT sale_date, amount,
       SUM(amount)  OVER (ORDER BY sale_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(amount)  OVER (ORDER BY sale_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)         AS moving_avg_7d,
       amount - LAG(amount) OVER (ORDER BY sale_date)                                          AS change_vs_prev_day,
       ROUND(100 * amount / SUM(amount) OVER (), 2)                                            AS pct_of_total
FROM daily_sales;
```

- `ROWS` counts physical rows; `RANGE` groups rows with the **same ORDER BY value** together (ties are summed at once).
- With `ORDER BY` and no frame, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` -- duplicate dates are added together, which surprises people. Write `ROWS ...` explicitly for running totals.

## 24.2 Top-N Per Group

```sql
-- Latest 3 orders for each customer
WITH ranked AS (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) AS rn
  FROM orders o
)
SELECT * FROM ranked WHERE rn <= 3;
```
Use `ROW_NUMBER` for exactly N, `RANK`/`DENSE_RANK` to include ties. Supporting index: `(customer_id, created_at)`.

## 24.3 Gaps and Islands (Consecutive Sequences)

```sql
-- Streaks of consecutive login days per user
WITH d AS (SELECT DISTINCT user_id, login_date FROM logins),
g AS (
  SELECT user_id, login_date,
         DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) DAY) AS grp
  FROM d
)
SELECT user_id, MIN(login_date) AS streak_start, MAX(login_date) AS streak_end, COUNT(*) AS days
FROM g GROUP BY user_id, grp
HAVING COUNT(*) >= 3;
```
Trick: for consecutive dates, `date - row_number` is constant, so it identifies the "island".

## 24.4 Recursive CTE -- Hierarchies and Series

```sql
-- Whole reporting chain under manager 1
WITH RECURSIVE team AS (
  SELECT id, name, manager_id, 1 AS level FROM employee WHERE id = 1
  UNION ALL
  SELECT e.id, e.name, e.manager_id, t.level + 1
  FROM employee e JOIN team t ON e.manager_id = t.id
)
SELECT * FROM team ORDER BY level, name;

-- Generate every date of a month (to show days with zero sales)
WITH RECURSIVE days AS (
  SELECT DATE '2025-03-01' AS d
  UNION ALL SELECT d + INTERVAL 1 DAY FROM days WHERE d < '2025-03-31'
)
SELECT days.d, COALESCE(SUM(s.amount), 0) AS total
FROM days LEFT JOIN sales s ON s.sale_date = days.d
GROUP BY days.d;
```
Guard against cycles in bad data with a level limit (`WHERE t.level < 20`); MySQL also stops at `cte_max_recursion_depth` (default 1000).

## 24.5 Pivot With Conditional Aggregation

```sql
SELECT customer_id,
       SUM(CASE WHEN status = 'PAID'      THEN total ELSE 0 END) AS paid_total,
       SUM(CASE WHEN status = 'CANCELLED' THEN 1     ELSE 0 END) AS cancelled_count,
       COUNT(*)                                                  AS all_orders
FROM orders GROUP BY customer_id;
```

## 24.6 Upsert and Deduplication

```sql
-- Insert or update (MySQL 8.0.19+ alias syntax; VALUES() is deprecated)
INSERT INTO daily_stock (sku, stock_date, qty) VALUES ('SKU-1', '2025-03-14', 5) AS new
ON DUPLICATE KEY UPDATE qty = daily_stock.qty + new.qty;

-- Keep the newest row per email, delete the rest
DELETE u FROM users u
JOIN (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC) AS rn FROM users
) x ON x.id = u.id
WHERE x.rn > 1;
```
Upserts need a `UNIQUE`/`PRIMARY KEY` to detect the duplicate. Under concurrency they also take gap locks -- heavy upsert workloads can deadlock; retry.

## 24.7 JSON_TABLE -- Turn JSON Arrays Into Rows

```sql
SELECT o.id, items.sku, items.qty
FROM orders o,
     JSON_TABLE(o.items_json, '$[*]' COLUMNS (sku VARCHAR(40) PATH '$.sku', qty INT PATH '$.qty')) AS items
WHERE o.id = 1042;
```

**Remember:** Window functions replace self-joins and correlated subqueries; write explicit frames; recursive CTEs need a stop condition; upserts need a unique key.

---

# Part 25: Scaling MySQL -- Replication, Partitioning and Sharding

> **In one line:** Scale in this order: **fix queries and indexes -> cache -> read replicas -> partition big tables -> bigger server -> shard**. Each step adds complexity, so do not skip ahead.

## 25.1 Replication

```
  App writes --> PRIMARY --binlog--> REPLICA 1 (reads, reports)
                         \---------> REPLICA 2 (reads, backups)
```

| Concept | Meaning |
|---|---|
| **Asynchronous** (default) | Primary commits without waiting; replicas apply later -> **replica lag** possible; a primary crash can lose the last transactions on failover |
| **Semi-synchronous** | Primary waits until at least one replica has **received** the change -> less data loss risk, a bit more latency |
| **GTID** | Global transaction IDs; makes failover and re-pointing replicas much simpler -- enable it |
| **Binlog format ROW** | Replicates the actual row changes (default); safest for non-deterministic statements |
| **Group Replication / InnoDB Cluster** | Built-in HA with automatic failover |
| **Managed** (RDS Multi-AZ, Aurora) | Provider handles replication and failover |

**Replica lag in the application:**
- After a user writes, reading from a lagging replica shows **old data** ("I updated my address but it still shows the old one").
- Fixes: read-your-writes from the primary for that user for a few seconds; route critical reads to the primary; monitor lag (`SHOW REPLICA STATUS` -> `Seconds_Behind_Source`) and remove lagging replicas from the pool.

Spring routing idea: `@Transactional(readOnly = true)` -> replica DataSource via `AbstractRoutingDataSource` (wrap it in `LazyConnectionDataSourceProxy` so the routing decision happens after the transaction starts).

## 25.2 Partitioning (One Server, Split Table)

```sql
CREATE TABLE audit_log (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at DATETIME NOT NULL,
  event      VARCHAR(100) NOT NULL,
  payload    JSON,
  PRIMARY KEY (id, created_at)                       -- partition column must be in EVERY unique key
)
PARTITION BY RANGE COLUMNS (created_at) (
  PARTITION p2025_01 VALUES LESS THAN ('2025-02-01'),
  PARTITION p2025_02 VALUES LESS THAN ('2025-03-01'),
  PARTITION pmax     VALUES LESS THAN (MAXVALUE)
);

ALTER TABLE audit_log DROP PARTITION p2025_01;        -- delete a month instantly, no huge DELETE
```

| Good for | Not a fix for |
|---|---|
| Time-series/log tables with retention (drop old partitions instantly) | Slow queries that do not filter on the partition key (they scan all partitions) |
| **Partition pruning**: queries with `created_at` ranges touch only some partitions | Write scaling (still one server) |

Limits: every unique key must include the partition column; InnoDB partitioned tables cannot have foreign keys.

## 25.3 Sharding (Many Servers)

Split data across database servers by a **shard key** (e.g. `tenant_id` or `customer_id`).

| Strategy | How | Trade-off |
|---|---|---|
| **Hash** | `shard = hash(customer_id) % N` | Even spread; resharding moves data |
| **Range** | Customers 1-1M on shard 1... | Simple; hot spots on newest range |
| **Directory / lookup** | Table maps tenant -> shard | Flexible moves; extra lookup |

**What gets hard:** cross-shard joins and transactions, global unique IDs (use Snowflake-style or UUIDv7 IDs), reporting (stream to a warehouse), rebalancing. Tools: Vitess, ProxySQL routing, or application-level routing. **Shard only when a single well-tuned primary truly cannot handle the writes.**

## 25.4 Connection Management at Scale

- Each MySQL connection uses a thread and memory. Thousands of idle connections from many pods hurt.
- Total = pods x pool size; keep it well under `max_connections`.
- Use **ProxySQL** or **RDS Proxy** for connection pooling/multiplexing and read/write splitting when you have many application instances.

**Remember:** Replicas scale reads (watch lag), partitions manage big tables (need the key in queries), shards scale writes (at a large complexity cost).

---

# Part 26: Online Schema Changes and Migrations

> **In one line:** On big, busy tables an `ALTER TABLE` can block traffic for minutes. Know which changes are **instant**, beware the **metadata lock** queue, and use online tools and expand/contract steps.

## 26.1 ALTER Algorithms in MySQL 8

| Algorithm | What happens | Examples |
|---|---|---|
| **INSTANT** | Only metadata changes; seconds even on billions of rows | Add a column (8.0.12+; any position since 8.0.29), drop a column (8.0.29+), rename a column, change a default |
| **INPLACE** | Rebuilds inside InnoDB; concurrent DML usually allowed | Add a secondary index, drop an index |
| **COPY** | Copies the whole table; blocks writes | Change a column type, change character set |

Ask for what you expect, so MySQL fails instead of silently doing something slower:

```sql
ALTER TABLE orders ADD COLUMN channel VARCHAR(20) NULL, ALGORITHM=INSTANT;
ALTER TABLE orders ADD INDEX ix_orders_channel (channel), ALGORITHM=INPLACE, LOCK=NONE;
```

## 26.2 The Metadata Lock Trap (A Classic Outage)

```
 t0  A long-running transaction (or a slow report) has read from table orders -> holds a shared metadata lock
 t1  ALTER TABLE orders ...  needs an EXCLUSIVE metadata lock -> WAITS for t0
 t2  Every new SELECT/UPDATE on orders queues BEHIND the waiting ALTER  -> app threads pile up -> outage
```

**Prevention:**
- Before any DDL, check for long transactions (`information_schema.innodb_trx`) and long queries (`SHOW PROCESSLIST`).
- Set a short wait so the ALTER gives up instead of blocking everybody: `SET SESSION lock_wait_timeout = 5;` then retry later.
- Run DDL in low-traffic windows.

## 26.3 Online Schema Change Tools

For changes that need COPY on large tables: **gh-ost** (binlog-based, throttles on replica lag, pausable) or **pt-online-schema-change** (trigger-based). They build a shadow table, copy rows in chunks, keep it in sync, then swap names in a quick cut-over.

## 26.4 Zero-Downtime Migration Steps (Expand / Contract)

During a rolling deploy, **old and new application versions run at the same time** on the same schema.

| Change | Safe sequence |
|---|---|
| Add a NOT NULL column | 1) add nullable column  2) deploy code writing it  3) backfill in batches  4) add NOT NULL |
| Rename a column | add new -> write both -> backfill -> read new -> stop writing old -> drop old (several releases) |
| Drop a column | deploy code that no longer uses it -> later drop it |
| Add a unique constraint | find and fix duplicates first -> add the index online |

**Batched backfill (avoid one giant transaction):**
```sql
UPDATE customer SET full_name = CONCAT(first_name, ' ', last_name)
WHERE id BETWEEN ? AND ? AND full_name IS NULL;    -- run for ranges of 5,000 ids, pause between batches
```

## 26.5 Flyway / Liquibase Rules

- Migrations are **versioned, reviewed and immutable** once applied (`V27__add_order_channel.sql`).
- `spring.jpa.hibernate.ddl-auto=validate` in production; never `update`.
- Separate large data backfills from schema migrations (backfill as a job, not at app startup).
- Test migrations on a production-sized copy to know how long they take.

**Remember:** Check INSTANT first, watch for metadata locks, use gh-ost/pt-osc for big rebuilds, and change schemas in backward-compatible steps.

---

# Part 27: Backup, Recovery and Security

> **In one line:** A backup you have never restored is only a hope. Know your **RPO** (how much data you may lose) and **RTO** (how fast you must be back), and protect data with least privilege and parameterised queries.

## 27.1 Backup Types

| Type | Tool | Pros | Cons |
|---|---|---|---|
| **Logical** | `mysqldump --single-transaction`, MySQL Shell dump utilities | Portable, readable, per table | Slow restore for big databases |
| **Physical** | Percona XtraBackup, MySQL Enterprise Backup, storage snapshots | Fast backup and restore for large data | Same MySQL version/platform |
| **Managed** | RDS/Aurora automated backups + snapshots | Point-in-time restore built in | Provider-specific |

`--single-transaction` takes a consistent snapshot of InnoDB tables **without locking** them (thanks to MVCC).

## 27.2 Point-in-Time Recovery (PITR)

```
 Sunday 02:00 full backup ---- binlogs ---- Wednesday 14:31 someone runs DELETE without WHERE
 Restore: full backup  +  replay binlogs up to 14:30:59  =  data as it was just before the mistake
```

Needs binlogs retained at least back to the last full backup (`binlog_expire_logs_seconds`) and stored safely off the server.

## 27.3 RPO, RTO and Restore Drills

- **RPO** (Recovery Point Objective): max data loss allowed, e.g. 5 minutes -> continuous binlog shipping/replication.
- **RTO** (Recovery Time Objective): max downtime, e.g. 30 minutes -> physical backups or standby replicas.
- **Test restores regularly** (monthly, automated): restore to a fresh server, run checks (row counts, latest timestamps), time it. Many teams discover broken backups only during an incident.

## 27.4 Security Essentials

| Area | Practice |
|---|---|
| **SQL injection** | Always parameterised queries; never concatenate user input into SQL |
| **Least privilege** | App user gets only `SELECT, INSERT, UPDATE, DELETE` on its schema; separate migration user for DDL; no `root` from apps |
| **Roles** (MySQL 8) | `CREATE ROLE app_rw; GRANT ... TO app_rw; GRANT app_rw TO 'order_svc'@'%';` |
| **Network** | DB in a private subnet; TLS required (`REQUIRE SSL` / `require_secure_transport=ON`) |
| **Secrets** | Passwords from a vault / secrets manager, rotated |
| **Encryption at rest** | InnoDB tablespace encryption or provider-managed disk encryption |
| **Sensitive data** | Hash passwords (bcrypt/argon2 in the app), mask PII in non-prod copies, audit access |

**Parameterised queries -- Java and Python:**
```java
// Java (JdbcTemplate) -- the value is sent separately, never parsed as SQL
List<Order> orders = jdbc.query(
    "SELECT id, total FROM orders WHERE customer_id = ? AND status = ?",
    (rs, i) -> new Order(rs.getLong("id"), rs.getBigDecimal("total")),
    customerId, status);
```
```python
# Python (mysql-connector / PyMySQL style)
cursor.execute("SELECT id, total FROM orders WHERE customer_id = %s AND status = %s", (customer_id, status))
```

**Dynamic `ORDER BY` / column names cannot be parameters** -- map user input to an allow-list:
```java
String sortColumn = Map.of("date", "created_at", "total", "total").getOrDefault(req.sort(), "created_at");
```

**Remember:** Backups + binlogs + tested restores = recoverability. Parameterised queries + least privilege + TLS = baseline security.

---

# Part 28: Production Playbook and Quick Revision

## 28.1 Symptom -> Cause -> Fix

| Symptom | Likely cause | Confirm with | Fix |
|---|---|---|---|
| One query suddenly slow | Plan changed, stale stats, data growth | `EXPLAIN ANALYZE`, estimated vs actual rows | `ANALYZE TABLE`, better composite index, rewrite |
| Many queries slow, DB CPU high | Missing index on a hot query, N+1 storm | `performance_schema` / `sys.statement_analysis` top by total time | Index, fix N+1, cache |
| Queries slow, CPU low, disk busy | Working set larger than buffer pool | Buffer pool hit ratio, disk IOPS | More RAM / buffer pool, archive old data, covering indexes |
| `Lock wait timeout exceeded` | Long transaction holding locks; missing index on UPDATE | `sys.innodb_lock_waits`, `innodb_trx` | Short transactions, index WHERE columns |
| `Deadlock found` errors | Inconsistent lock order, gap locks | `SHOW ENGINE INNODB STATUS` | Consistent ordering, READ COMMITTED, retry |
| All queries on one table hang during deploy | Metadata lock queue behind ALTER | `SHOW PROCESSLIST` ("Waiting for table metadata lock") | Kill blocker or ALTER, use `lock_wait_timeout`, online tools |
| `Too many connections` | Pods x pool size too high, leaks | `SHOW STATUS LIKE 'Threads_connected'` | Smaller pools, proxy, fix leaks |
| Replicas show old data | Replica lag | `Seconds_Behind_Source` | Read-your-writes from primary, fix heavy writes, parallel replication |
| Disk filling up fast | Binlogs, undo growth from long transaction, logs table | File sizes, History list length | Binlog expiry, kill long tx, partition + drop |
| Duplicate rows created | Missing unique constraint + retries | Find duplicates by business key | Add UNIQUE, idempotency keys, upsert |

## 28.2 SQL and MySQL in 30 Lines

1. InnoDB tables are B+ trees ordered by the primary key; leaf pages hold full rows.
2. Secondary indexes store column values + PK -> second lookup unless covering.
3. Use sequential primary keys (BIGINT auto-increment or time-ordered UUID).
4. Buffer pool = RAM cache of pages; size ~70-80% of RAM on a dedicated server.
5. Commit = redo log flushed; data pages written later; undo keeps old versions.
6. Composite index order: equality columns, then range/sort, then covering columns.
7. Leftmost prefix rule; after a range column, later columns cannot be used to seek.
8. Keep predicates sargable: no functions or type conversions on indexed columns.
9. Low-selectivity columns rarely help alone; stale stats -> `ANALYZE TABLE`.
10. EXPLAIN: watch `type=ALL`, `Using filesort`, `Using temporary`, rows estimates.
11. EXPLAIN ANALYZE shows actual rows and time -- it executes the query.
12. Index join columns; `NOT EXISTS` instead of `NOT IN` with nullable subqueries.
13. Keyset pagination for deep pages; never `OFFSET 200000`.
14. Plain SELECT = snapshot read, no locks; locking statements lock what they scan.
15. REPEATABLE READ uses next-key (record + gap) locks; READ COMMITTED mostly does not.
16. No index on an UPDATE's WHERE = locks the whole table.
17. Deadlocks: consistent lock order, short transactions, retry.
18. `FOR UPDATE SKIP LOCKED` for job queues.
19. Lost updates: atomic `UPDATE ... SET x = x - 1`, `FOR UPDATE`, or version column.
20. Long transactions block DDL, grow undo, and hold locks -- alert on them.
21. DECIMAL for money, BIGINT for IDs, utf8mb4, UTC times, NOT NULL by default.
22. CHECK constraints are enforced since 8.0.16; UNIQUE keys stop duplicates for real.
23. Window functions: explicit `ROWS` frames; ROW_NUMBER for top-N per group.
24. Recursive CTEs for hierarchies and date series, with a stop condition.
25. Scale order: queries/indexes -> cache -> replicas -> partitions -> bigger box -> shards.
26. Replicas lag: read-your-writes from primary for recent writers.
27. Partition key must be in every unique key; queries must filter on it to prune.
28. Prefer INSTANT/INPLACE ALTERs; beware the metadata lock queue; gh-ost for big rebuilds.
29. Backups are only real if restores are tested; binlogs enable point-in-time recovery.
30. Parameterised queries, least-privilege users, TLS -- always.
