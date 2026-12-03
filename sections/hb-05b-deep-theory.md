
# Part 29: Fetching Mastery -- Getting Exactly the Data You Need

> **In one line:** Map every relationship as LAZY, then decide **per use case** what to load -- with JOIN FETCH, an entity graph, batch fetching, or a DTO projection.

## 29.1 The Golden Rule

Fetching is a decision of the **query**, not of the **mapping**. If you put `EAGER` on the mapping, every query in the whole application pays for it forever -- even screens that never show that data.

```java
@ManyToOne(fetch = FetchType.LAZY)        // ALWAYS for ...ToOne (default is EAGER!)
@JoinColumn(name = "customer_id")
private Customer customer;

@OneToMany(mappedBy = "order")            // LAZY by default -- keep it
private Set<OrderLine> lines = new HashSet<>();
```

## 29.2 The Toolbox

| Tool | What it does | SQL shape | Best for |
|---|---|---|---|
| `JOIN FETCH` in JPQL | Load parent + relationship in one query | 1 query with JOIN | Detail screens of one or few entities |
| `@EntityGraph(attributePaths = ...)` | Same, declared on a repository method | 1 query with LEFT JOIN | Reusing derived query methods |
| `@BatchSize` / `hibernate.default_batch_fetch_size` | Load lazy relationships for many parents at once | 1 + N/size queries with `IN (...)` | Lists where some parents need children |
| DTO projection | Select only needed columns into a record | 1 query, few columns | Read-only lists, reports, APIs |
| `Hibernate.initialize()` | Force-load inside the transaction | Extra query | Rare cases |

## 29.3 JOIN FETCH vs Normal JOIN

```java
// Normal join: used for FILTERING only. o.lines is NOT loaded.
@Query("select o from Order o join o.lines l where l.sku = :sku")
List<Order> findContainingSku(@Param("sku") String sku);

// Join fetch: loads o.lines into each Order in the same query.
@Query("select distinct o from Order o join fetch o.lines where o.customer.id = :customerId")
List<Order> findWithLines(@Param("customerId") long customerId);
```

In Hibernate 6, duplicate parents from a fetch join are removed automatically; `distinct` is still harmless and makes intent clear.

## 29.4 Trap 1: MultipleBagFetchException

```java
// Order has List<OrderLine> lines and List<Payment> payments (both are "bags" = List without order column)
@Query("select o from Order o join fetch o.lines join fetch o.payments where o.id = :id")
// -> MultipleBagFetchException: cannot simultaneously fetch multiple bags
```

**Why:** fetching two collections in one SQL creates a **cartesian product** (5 lines x 4 payments = 20 rows). Hibernate cannot tell the duplicates apart for `List` collections, so it refuses.

**Fixes:**
1. Fetch one collection per query (Hibernate fills the second one in the same persistence context):
```java
@Transactional(readOnly = true)
public Order loadFull(long id) {
    Order order = orderRepository.findWithLines(id);      // query 1: join fetch lines
    orderRepository.findWithPayments(id);                 // query 2: join fetch payments, same Order object
    return order;
}
```
2. Use `Set` instead of `List` -- the exception disappears, but the cartesian product (and its cost) remains. Prefer option 1 for big collections.

## 29.5 Trap 2: Pagination + JOIN FETCH of a Collection

```java
@Query("select o from Order o join fetch o.lines")
Page<Order> findAllWithLines(Pageable pageable);
// WARNING HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory
```

**What happens:** the database cannot "LIMIT 20 orders" when each order is several rows, so Hibernate loads **all** matching rows and paginates in Java memory. With 1 million orders this is an outage.

**Fix -- the two-query pattern:**
```java
@Query("select o.id from Order o where o.status = :status")
Page<Long> findIds(@Param("status") OrderStatus status, Pageable pageable);          // query 1: page of IDs

@Query("select distinct o from Order o join fetch o.lines where o.id in :ids")
List<Order> findWithLinesByIds(@Param("ids") List<Long> ids);                       // query 2: full data

public Page<Order> page(OrderStatus status, Pageable pageable) {
    Page<Long> ids = orderRepository.findIds(status, pageable);
    List<Order> orders = orderRepository.findWithLinesByIds(ids.getContent());
    return new PageImpl<>(orders, pageable, ids.getTotalElements());   // re-sort orders to match id order if needed
}
```

You can make Hibernate fail fast instead of paginating in memory: `hibernate.query.fail_on_pagination_over_collection_fetch=true`.

## 29.6 Batch Fetching -- The Easy N+1 Reducer

```yaml
spring.jpa.properties.hibernate.default_batch_fetch_size: 50
```

```
 Without:  SELECT orders (20 rows)  +  20 x SELECT lines WHERE order_id = ?      = 21 queries
 With:     SELECT orders (20 rows)  +   1 x SELECT lines WHERE order_id IN (20 ids) = 2 queries
```

It is a safe global default for most applications -- it does not change results, only the number of queries.

## 29.7 DTO Projections -- The Fastest Read

```java
public record OrderSummary(long id, String orderNumber, OrderStatus status, BigDecimal total, String customerName) { }

@Query("""
       select new com.acme.order.OrderSummary(o.id, o.orderNumber, o.status, o.total, c.name)
       from Order o join o.customer c
       where o.createdAt >= :from
       order by o.createdAt desc
       """)
Page<OrderSummary> summaries(@Param("from") Instant from, Pageable pageable);
```

Why it is fast: only 5 columns, no entity objects, no snapshots, no dirty checking, no lazy-loading traps. **Use entities when you will change data; use DTO projections when you only show data.**

| Projection type | Example | Note |
|---|---|---|
| Class/record (constructor expression) | `select new ...Dto(...)` | Type-safe, fastest |
| Interface-based (Spring Data) | `interface OrderView { String getOrderNumber(); }` | Simple; open projections with SpEL load full entities -- avoid |
| Tuple | `List<Tuple>` | Dynamic queries |

---

# Part 30: Inheritance Mapping -- Which Strategy and What SQL You Get

> **In one line:** If you need polymorphic queries, use `SINGLE_TABLE` for speed or `JOINED` for clean tables; if you only want to share fields, use `@MappedSuperclass`.

**Example domain:** `Payment` with subtypes `CardPayment` (cardLast4) and `UpiPayment` (upiId).

## 30.1 @MappedSuperclass -- Shared Fields Only

```java
@MappedSuperclass
public abstract class BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) protected Long id;
    @Version protected long version;
    protected Instant createdAt;
}
@Entity public class Customer extends BaseEntity { ... }   // table customer has id, version, created_at
```

No table for `BaseEntity`, and you cannot query "all BaseEntities". Most common and simplest.

## 30.2 SINGLE_TABLE (default)

```java
@Entity
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "payment_type")
public abstract class Payment { @Id Long id; BigDecimal amount; }

@Entity @DiscriminatorValue("CARD") public class CardPayment extends Payment { String cardLast4; }
@Entity @DiscriminatorValue("UPI")  public class UpiPayment  extends Payment { String upiId; }
```
```
 payment: id | payment_type | amount | card_last4 | upi_id
          1  | CARD         | 500    | 4242       | null
          2  | UPI          | 200    | null       | ravi@upi
```
SQL for `select p from Payment p`: one simple `SELECT` from one table -- fastest. Downside: subtype columns must be nullable.

## 30.3 JOINED

```java
@Inheritance(strategy = InheritanceType.JOINED)
```
```
 payment(id, amount)   card_payment(id FK, card_last4)   upi_payment(id FK, upi_id)
```
Clean, normalised tables with NOT NULL constraints. Polymorphic queries need `LEFT JOIN` to every subtype table -- slower as the hierarchy grows.

## 30.4 TABLE_PER_CLASS

Each concrete class has its own full table. Polymorphic queries use `UNION ALL` across tables, and `IDENTITY` IDs are not allowed. Rarely the right choice.

## 30.5 Decision Table

| Need | Choose |
|---|---|
| Only share common columns | `@MappedSuperclass` |
| Polymorphic queries, few subtype fields, performance first | `SINGLE_TABLE` |
| Polymorphic queries, many subtype fields, strict NOT NULL constraints | `JOINED` |
| Subtypes almost never queried together | Separate entities (no inheritance) |

> **Architect's Note:** Deep inheritance hierarchies in entities age badly. Often a single entity with a `type` enum plus an `@Embedded` details object, or composition, is simpler to evolve and query.

---

# Part 31: Useful Modern Hibernate Features

## 31.1 JSON Columns (Hibernate 6)

```java
@Entity
public class Product {
    @Id Long id;

    @JdbcTypeCode(SqlTypes.JSON)            // stored as json/jsonb in PostgreSQL, JSON in MySQL
    @Column(columnDefinition = "jsonb")
    private Map<String, String> attributes;  // {"color":"black","ram":"8GB"}
}
```
Good for flexible, rarely-filtered attributes. If you filter or join on a field often, make it a real column.

## 31.2 Soft Delete

```java
@Entity
@SoftDelete                                  // Hibernate 6.4+: delete() sets a flag instead of deleting
public class Customer { ... }
```
Older approach (still common): a `deleted` boolean column + `@SQLDelete(sql = "update customer set deleted = true where id = ?")` + `@SQLRestriction("deleted = false")`.

**Remember:** unique constraints still see soft-deleted rows (re-registering the same email fails) -- use partial unique indexes (`WHERE deleted = false`) in PostgreSQL.

## 31.3 Auditing History with Envers

```java
@Entity
@Audited                                      // hibernate-envers dependency
public class Price { @Id Long id; BigDecimal amount; }
```
Every change writes a row to `price_aud` with a revision number. Query history with `AuditReader`. Great for "who changed the price and when". For simple "created/updated by" fields, Spring Data auditing (`@CreatedDate`, `@LastModifiedBy`) is enough.

## 31.4 Filters

```java
@Entity
@FilterDef(name = "tenant", parameters = @ParamDef(name = "tenantId", type = String.class))
@Filter(name = "tenant", condition = "tenant_id = :tenantId")
public class Invoice { ... }

session.enableFilter("tenant").setParameter("tenantId", currentTenant());
```
Applies an extra `WHERE` automatically to queries for that entity -- used for multi-tenancy or "active only" views. Filters are not applied to `find()` by ID; do not rely on them alone for security.

## 31.5 Multi-Tenancy Options

| Model | How | Isolation | Cost |
|---|---|---|---|
| Shared table + `tenant_id` column | Filter / `@TenantId` (Hibernate 6) | Logical | Cheapest, easiest to operate |
| Schema per tenant | `MultiTenantConnectionProvider` switches schema | Better | More migrations to run |
| Database per tenant | Route DataSource per tenant | Strongest | Most expensive |

## 31.6 Immutable and Read-Only Entities

`@Immutable` on an entity (for example mapped to a database view) tells Hibernate it never changes: no dirty checking, updates ignored. Great for reporting views.

---

# Part 32: Running Hibernate in Production

## 32.1 Schema Management

| `spring.jpa.hibernate.ddl-auto` | Meaning | Where |
|---|---|---|
| `create` / `create-drop` | Drop and create tables | Tests only |
| `update` | Try to alter tables to match entities | **Never in production** (cannot rename, may lose data, no history) |
| `validate` | Fail startup if entities and tables do not match | **Production** |
| `none` | Do nothing | Production with migrations |

Use **Flyway or Liquibase** for every schema change: versioned SQL files, reviewed like code, applied the same way in every environment.

```
src/main/resources/db/migration/
  V1__create_orders.sql
  V2__add_order_status_index.sql
  V3__add_customer_email_unique.sql
```

## 32.2 See What Hibernate Is Doing

```yaml
logging:
  level:
    org.hibernate.SQL: debug                 # the SQL statements
    org.hibernate.orm.jdbc.bind: trace       # bound parameter values (Hibernate 6) - not in prod, may log PII
spring:
  jpa:
    properties:
      hibernate:
        generate_statistics: true            # query counts, cache hits, flush counts (dev/test)
        log_slow_query: 200                  # slow-query log in ms (Hibernate 6.2+)
```

In tests, **assert the number of queries** for key endpoints (for example with a datasource-proxy based library). An accidental N+1 then fails the build instead of production.

## 32.3 Connection Pool (HikariCP) Basics

- Pool size is usually **small**: start around 10-20 per instance and measure. More connections than the database can serve makes everything slower.
- Total connections = pool size x number of pods. 20 pods x 30 = 600 connections can overload a database.
- Set `connection-timeout` (how long a request waits for a connection) so overload fails fast instead of piling up.
- Long transactions and OSIV keep connections busy -- the real cause of most "pool exhausted" incidents.

## 32.4 Production Checklist

- [ ] `ddl-auto=validate`, migrations with Flyway/Liquibase
- [ ] `open-in-view=false`
- [ ] All `...ToOne` relationships `LAZY`
- [ ] `default_batch_fetch_size` set; JDBC batching on with `SEQUENCE` IDs
- [ ] `@Version` on entities edited concurrently
- [ ] `@Enumerated(EnumType.STRING)`
- [ ] Read methods `@Transactional(readOnly = true)`; DTO projections for lists
- [ ] No remote calls inside transactions
- [ ] Indexes for every foreign key and frequent filter column
- [ ] Query count tests for critical endpoints; slow-query logging on

---

# Part 33: Common Hibernate Exceptions -- What They Mean and How to Fix

| Exception / message | What it means in simple words | Usual fix |
|---|---|---|
| `LazyInitializationException: could not initialize proxy - no Session` | You touched a lazy relationship after the transaction ended | Fetch it in the query or map to a DTO inside the transaction |
| `MultipleBagFetchException` | You JOIN FETCHed two `List` collections in one query | Separate queries, or `Set` |
| `PersistentObjectException: detached entity passed to persist` | `persist()` on an object that already has an ID | `merge()`, or load and update; check cascade on relationships |
| `TransientPropertyValueException: object references an unsaved transient instance` | You saved an entity pointing to a related object that was never saved | Save the related object first, or add `cascade = PERSIST` from the parent |
| `NonUniqueObjectException` | Two different Java objects for the same row in one context | Use the managed instance; `merge()` instead of re-attaching |
| `OptimisticLockException` / `ObjectOptimisticLockingFailureException` / `StaleObjectStateException` | Someone else updated the row after you read it | Retry the transaction or return 409 |
| `IncorrectResultSizeDataAccessException` / `NonUniqueResultException` | Query for one result returned several rows | Fix the query/unique constraint; return `List` |
| `DataIntegrityViolationException` | Database constraint failed (unique, not null, FK) | Validate earlier; map duplicates to 409; check flush order |
| `InvalidDataAccessApiUsageException: Executing an update/delete query` | `@Modifying` query without a transaction | Add `@Transactional` |
| `HHH90003004 ... applying in memory` (warning) | Pagination with a collection fetch | Two-query pattern (Part 29.5) |
| `SchemaManagementException` at startup (validate) | Entity does not match the table | Write/fix the migration |
| `QuerySyntaxException` / `UnknownEntityException` | JPQL uses table names or wrong entity/field names | JPQL uses **entity and field names**, not table and column names |
| `A collection with cascade="all-delete-orphan" was no longer referenced` | You replaced a collection that has `orphanRemoval` | Modify the existing collection (`clear()` + `addAll()`) |

---

# Part 34: Quick Revision -- Hibernate in 30 Lines

1. **Persistence context** = per-transaction working memory: one object per row, snapshots, dirty checking.
2. **Managed + changed = UPDATE** at flush. No `save()` needed.
3. **Write-behind:** SQL runs at flush (before commit, before affected queries, or manually).
4. **Flush order:** inserts -> updates -> collection changes -> deletes.
5. **readOnly = true:** no snapshots, no dirty checking -> faster, safer reads.
6. **persist** = new object becomes managed; **merge** = copy onto a managed copy and *return it*.
7. **save()** = persist if new (null ID / null version) else merge.
8. **Update from REST:** load, change allowed fields, commit. Avoid merging request bodies.
9. **getReferenceById** = foreign key without SELECT.
10. **LAZY everywhere**; `...ToOne` defaults to EAGER -- change it.
11. **Fetch per use case:** JOIN FETCH, `@EntityGraph`, batch fetching, DTO projections.
12. **LazyInitializationException** = touching lazy data after the transaction; fix the query, not with OSIV.
13. **open-in-view=false** in production.
14. **Never fetch two Lists together** (MultipleBagFetchException).
15. **Never paginate a collection fetch** -- page IDs first, then fetch.
16. **SEQUENCE + allocationSize** for batching; **IDENTITY disables batching**.
17. **Batching** needs `batch_size`, `order_inserts`, flush+clear every N rows.
18. **Bulk `@Modifying` updates** skip versioning, listeners and cascades.
19. **equals/hashCode:** business key, or ID equality with constant hashCode. No Lombok `@Data`.
20. **Proxies:** no `final`, use getters, `Hibernate.getClass/unproxy`.
21. **Lost update** is real -- use `@Version` by default.
22. **Optimistic** = detect at write (retry or 409). **Pessimistic** = `FOR UPDATE` with timeout for hot rows.
23. **Lock in a fixed order** to avoid deadlocks.
24. **`@Enumerated(STRING)`** always.
25. **Inheritance:** `@MappedSuperclass` to share fields; `SINGLE_TABLE` for fast polymorphism; `JOINED` for strict schemas.
26. **JSON columns:** `@JdbcTypeCode(SqlTypes.JSON)`; real columns for things you filter on.
27. **Soft delete:** `@SoftDelete` (6.4+) or flag + `@SQLRestriction`; mind unique constraints.
28. **ddl-auto=validate** + Flyway/Liquibase.
29. **Log SQL in dev, count queries in tests**, slow-query log in prod.
30. **No remote calls inside transactions**; keep transactions short.
