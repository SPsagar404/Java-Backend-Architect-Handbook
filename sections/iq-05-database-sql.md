
# Chapter 12: Databases and SQL -- Concept Questions

### Q97. What are ACID properties?
**A**tomicity (all or nothing), **C**onsistency (constraints always hold), **I**solation (concurrent transactions do not interfere, to the chosen level), **D**urability (committed data survives crashes -- write-ahead log/redo log).

### Q98. Explain isolation levels and the anomalies they prevent.
| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | possible | possible | possible |
| READ COMMITTED (PostgreSQL, Oracle, SQL Server default) | no | possible | possible |
| REPEATABLE READ (MySQL InnoDB default) | no | no | mostly no in InnoDB (gap locks / MVCC snapshot) |
| SERIALIZABLE | no | no | no |

Also know **lost update**: two transactions read-modify-write the same row -> one overwrites the other. Prevent with `@Version`, `SELECT ... FOR UPDATE`, or atomic `UPDATE ... SET qty = qty - 1`.

### Q99. How do indexes work? When do they NOT help?
Usually a **B+ tree**: sorted keys, O(log n) lookup, range scans in order. In InnoDB the primary key is the **clustered index** (rows stored in PK order); secondary indexes store the PK and require a second lookup unless the index is **covering**.
Indexes do not help (or are not used) when: low selectivity (`status` with 3 values), function on the column (`WHERE YEAR(created_at) = 2025` -> use a range instead), leading wildcard (`LIKE '%abc'`), implicit type conversion (comparing varchar column to a number), composite index without the leftmost column.
Cost: every index slows writes and uses memory.

### Q100. Composite index column order -- how do you decide?
Leftmost prefix rule: index `(customer_id, status, created_at)` serves `WHERE customer_id = ?`, `customer_id = ? AND status = ?`, and `customer_id = ? AND status = ? ORDER BY created_at` -- but not `WHERE status = ?` alone. Put **equality** columns first, then range/sort columns.

### Q101. How do you read an execution plan?
`EXPLAIN` (MySQL) / `EXPLAIN ANALYZE` (PostgreSQL, MySQL 8.0.18+). Look for: full table scans (`type=ALL` / `Seq Scan`) on big tables, estimated vs actual rows (bad statistics), `Using filesort` / `Using temporary`, nested loops over large row counts, which index was chosen.

### Q102. Joins -- explain INNER, LEFT, RIGHT, FULL, CROSS, SELF.
INNER: matching rows only. LEFT: all left rows + matches (NULLs if none). RIGHT: mirror. FULL OUTER: all rows of both (MySQL has none -- `UNION` of LEFT and RIGHT). CROSS: every combination. SELF: table joined with itself (employee-manager).

### Q103. WHERE vs HAVING? GROUP BY? Order of execution?
Logical order: `FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT`. WHERE filters rows before grouping; HAVING filters groups (can use aggregates). That is why you cannot use a SELECT alias in WHERE.

### Q104. DELETE vs TRUNCATE vs DROP?
DELETE: row by row, WHERE allowed, logged, triggers fire, can roll back. TRUNCATE: removes all rows quickly, resets auto-increment, DDL (implicit commit in MySQL). DROP: removes the table itself.

### Q105. Normalization vs denormalization?
1NF atomic values, 2NF no partial dependency on part of a composite key, 3NF no transitive dependency (non-key depends only on the key). Normalise for write integrity; **denormalise** deliberately for read performance (reporting tables, read models), accepting duplication you must keep in sync.

### Q106. What are window functions? Examples?
Compute over a set of rows **without collapsing** them.
```sql
-- rank employees by salary within each department
SELECT name, dept_id, salary,
       DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
FROM employee;

-- running total of daily sales
SELECT sale_date, amount, SUM(amount) OVER (ORDER BY sale_date) AS running_total FROM daily_sales;

-- previous order amount per customer
SELECT customer_id, order_date, amount,
       LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_amount FROM orders;
```
`ROW_NUMBER` (unique 1,2,3), `RANK` (1,1,3 -- gaps), `DENSE_RANK` (1,1,2 -- no gaps).

### Q107. Stored procedures -- pros and cons?
Pros: fewer round trips, logic close to data, permissions control. Cons: business logic split between app and DB, harder testing/versioning/debugging, vendor lock-in, scaling the DB is harder than scaling apps. Use for heavy set-based data operations; keep business rules in the application.

### Q108. SQL vs NoSQL -- how do you choose?
SQL: relations, transactions, complex queries, strong consistency (orders, payments). NoSQL: Document (MongoDB) for flexible aggregates; Key-value (Redis, DynamoDB) for very high-scale lookups by key; Wide-column (Cassandra) for huge write volume / time series; Search (Elasticsearch) for full-text. Choose by **access patterns**, not hype. Many systems use both (polyglot persistence).

### Q109. Replication, sharding, partitioning?
Replication: copies of the DB (primary + read replicas); scales reads; replica lag means reads may be stale (read-your-writes from primary). Partitioning: split a big table inside one DB (by date range) -- faster pruning and archiving. Sharding: split data across DB servers by a shard key (customer_id) -- scales writes, but cross-shard queries and transactions become hard. Shard last, after indexing, caching, replicas and partitioning.

### Q110. What is connection pooling? How do you size HikariCP?
Reuse open DB connections instead of opening one per request. Start small (around 10 per instance), remember total = pods x pool size must be below DB `max_connections`, monitor `pending` threads and connection acquisition time. Bigger pools often make the DB **slower** (contention).

---

# Chapter 13: SQL -- Most Asked Query Questions

### Q111. Second (or Nth) highest salary
```sql
SELECT MAX(salary) FROM employee WHERE salary < (SELECT MAX(salary) FROM employee);   -- 2nd

SELECT salary FROM (                                                                  -- Nth, ties handled
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) rnk FROM employee) t
WHERE rnk = 3 LIMIT 1;
```

### Q112. Highest salary in each department (with the employee name)
```sql
SELECT dept_id, name, salary FROM (
  SELECT e.*, RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) rnk FROM employee e) t
WHERE rnk = 1;
```

### Q113. Find duplicate emails / delete duplicates keeping the lowest id
```sql
SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;

DELETE u1 FROM users u1 JOIN users u2 ON u1.email = u2.email AND u1.id > u2.id;   -- MySQL
```

### Q114. Employees who earn more than their manager
```sql
SELECT e.name FROM employee e JOIN employee m ON e.manager_id = m.id WHERE e.salary > m.salary;
```

### Q115. Customers who never placed an order
```sql
SELECT c.id, c.name FROM customer c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;
-- or NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)  -- safe with NULLs, unlike NOT IN
```

### Q116. Top 3 products by revenue per month
```sql
SELECT * FROM (
  SELECT DATE_FORMAT(o.order_date, '%Y-%m') AS month, oi.product_id, SUM(oi.qty * oi.price) AS revenue,
         ROW_NUMBER() OVER (PARTITION BY DATE_FORMAT(o.order_date, '%Y-%m') ORDER BY SUM(oi.qty * oi.price) DESC) rn
  FROM orders o JOIN order_item oi ON oi.order_id = o.id
  GROUP BY month, oi.product_id) t
WHERE rn <= 3;
```

### Q117. Consecutive days login (3 days in a row)
```sql
SELECT DISTINCT user_id FROM (
  SELECT user_id, login_date,
         DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) DAY) grp
  FROM (SELECT DISTINCT user_id, login_date FROM logins) d) t
GROUP BY user_id, grp HAVING COUNT(*) >= 3;
```
Trick: date minus row number is constant for consecutive dates.

---

# Chapter 14: Database -- Scenario Questions

### Q118. A query that was fast is now slow. How do you troubleshoot?
1. Get the actual query and parameters (slow query log, APM trace).
2. `EXPLAIN ANALYZE`: plan changed? full scan? estimated rows wrong?
3. Causes: data grew, statistics stale (`ANALYZE TABLE`), missing/unused index, parameter type mismatch, lock waits (check `SHOW ENGINE INNODB STATUS` / `pg_stat_activity`).
4. Fix: index for the access pattern, rewrite query (avoid functions on columns, `SELECT *`), pagination, cache.
5. Prevent: slow query alerts, review plans for new queries.

### Q119. You get deadlocks in production. What do you do?
Read the deadlock report (`SHOW ENGINE INNODB STATUS` -> LATEST DETECTED DEADLOCK) to see the two statements and locks. Fixes: access rows in a consistent order (e.g. sort IDs before updating), keep transactions short, add indexes so updates lock fewer rows (no index = more rows/gaps locked), avoid user/remote calls inside transactions, and **retry** the victim transaction (deadlocks are normal at some rate).

### Q120. How do you prevent overselling the last item when 100 users buy at once?
Atomic conditional update -- the database decides:
```sql
UPDATE product_stock SET available = available - 1 WHERE sku = 'SKU-1' AND available >= 1;
-- rows affected = 1 -> success; 0 -> sold out
```
Alternatives: pessimistic lock (`SELECT ... FOR UPDATE`) in a short transaction, optimistic `@Version` + retry, or a Redis atomic decrement for flash sales with later DB reconciliation.

### Q121. How do you add a column / index to a 500-million-row table with no downtime?
Online DDL (MySQL 8 `ALGORITHM=INPLACE/INSTANT`, PostgreSQL `CREATE INDEX CONCURRENTLY`), or tools like gh-ost / pt-online-schema-change. Add nullable column first, backfill in batches, then add constraints. Use expand/contract so old and new app versions both work during rollout.

### Q122. The database CPU is at 90%. What do you check?
Top queries by total time (`performance_schema` / `pg_stat_statements`), missing indexes, N+1 patterns from the application (thousands of tiny identical queries), connection storms after scaling pods, long-running reports on the primary (move to replica), lock contention. Quick relief: kill runaway queries, rate-limit the offending endpoint, add the index.

### Q123. How do you archive old data from a huge table?
Partition by date and drop/detach old partitions (instant), or batch delete in small chunks (`DELETE ... LIMIT 5000` in a loop) to avoid long locks and replication lag. Copy to archive storage (S3/warehouse) first; respect legal retention rules.
