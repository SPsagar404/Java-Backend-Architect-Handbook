
# Part 23: Persistence Context -- The Heart of Hibernate

> **In one line:** The persistence context is a "working memory" that holds every entity you loaded or saved in the current transaction, remembers how each one looked when it arrived, and at the end writes only the differences to the database.

If you understand this one Part well, 80% of "strange" Hibernate behaviour becomes obvious.

## 23.1 What It Is (Simple Picture)

Think of the persistence context as a **shopping cart with a photo of every item**:

- When you load an entity, Hibernate puts it in the cart **and takes a photo** (a snapshot of its field values).
- You change the object in Java -- no SQL yet.
- At checkout (flush/commit), Hibernate compares each item with its photo. Anything different becomes an `UPDATE`.

```
 Transaction starts
      |
      v
 +----------------------------- Persistence Context ------------------------------+
 |  Key (Entity type + ID)      Entity object (what you change)   Snapshot (photo) |
 |  Order#42                    status = PAID                      status = NEW     |  <- dirty
 |  Customer#7                  name = "Ravi"                      name = "Ravi"    |  <- clean
 +---------------------------------------------------------------------------------+
      |
   flush()  -> compares object vs snapshot -> UPDATE orders SET status='PAID' WHERE id=42
      |
 Transaction commits
```

In Spring, one persistence context normally lives for **one transaction** (one `@Transactional` method call, including the methods it calls).

## 23.2 Guarantee 1: One Row = One Java Object (Identity)

Inside one persistence context, loading the same row twice gives you **the same object**, and the second time no SQL is executed.

```java
@Transactional
public void identityDemo() {
    Order a = orderRepository.findById(42L).orElseThrow();   // SELECT ... WHERE id = 42
    Order b = orderRepository.findById(42L).orElseThrow();   // no SQL - taken from the context
    System.out.println(a == b);                              // true
}
```

**Why it matters:**
- You never have two different versions of the same row in one transaction -- no confusion about "which copy is correct".
- It is also called the **first-level cache**. It is not a shared cache: it disappears when the transaction ends, and other users never see it.

**Remember:** `findById` by ID uses the context. A JPQL query (`findByOrderNumber`) still goes to the database -- but if the row is already in the context, Hibernate returns the existing object (your unsaved changes win over the database values).

## 23.3 Guarantee 2: Automatic Dirty Checking

You do not call `save()` to update a managed entity. Changing it is enough.

```java
@Transactional
public void markPaid(long orderId) {
    Order order = orderRepository.findById(orderId).orElseThrow();
    order.setStatus(OrderStatus.PAID);
    // no save() needed
}   // commit -> flush -> UPDATE orders SET status='PAID', version=4 WHERE id=? AND version=3
```

**How it works:** at flush, Hibernate loops through every managed entity and compares each field with the snapshot.

**Consequences you must know:**

| Fact | Effect in real life |
|---|---|
| Every managed entity is compared at flush | Loading 50,000 entities in one transaction makes flush slow and uses a lot of memory |
| Snapshots double the memory | A big read in a write transaction costs about 2x memory |
| Changes are saved even if you "didn't mean to" | Calling `order.setStatus(...)` just to build a response DTO will update the database! |
| `@Transactional(readOnly = true)` | Hibernate skips snapshots and dirty checking -- faster and safer for reads |

**Remember:** "Managed + changed = UPDATE." To prevent accidental updates, use read-only transactions for reads and map to DTOs instead of changing entities.

## 23.4 Write-Behind: SQL Is Delayed Until Flush

When you call `persist()` or change an entity, Hibernate does **not** run SQL immediately. It queues the work and runs it at **flush**. This is called *write-behind*.

```java
@Transactional
public void writeBehindDemo() {
    Product p = new Product("SKU-1", "Phone");
    entityManager.persist(p);          // (with SEQUENCE ids) no INSERT yet, only the ID is assigned
    p.setName("Smart Phone");          // still no SQL
    // ... more work ...
}   // flush: ONE insert with name='Smart Phone' (not insert + update)
```

**Benefits:** fewer SQL statements, JDBC batching, locks held for a shorter time.

**When does flush happen?**

| Trigger | Example |
|---|---|
| Before commit | End of the `@Transactional` method |
| Before a query that may need the pending changes (FlushMode AUTO, the default) | You persist an Order and then run `select count(o) from Order o` -- Hibernate flushes first so the count is correct |
| Before a native SQL query (in JPA mode) | `@Query(nativeQuery = true)` |
| Manual | `entityManager.flush()` / `repository.saveAndFlush()` |

**Exception surprise:** because SQL runs at flush, a unique-constraint error from `save()` often appears **later** -- at the next query or at commit -- not on the `save()` line. If you need to catch it at a specific point, call `flush()` there.

## 23.5 The Order Hibernate Executes SQL (Action Queue)

At flush, Hibernate does not run statements in the order you wrote them. It groups them: **inserts first, then updates, then collection changes, and deletes last**.

**Classic bug this causes:**

```java
@Transactional
public void replaceCoupon(String code) {
    couponRepository.deleteByCode(code);          // you expect DELETE first
    couponRepository.save(new Coupon(code));      // then INSERT
}
// Real order at flush: INSERT coupon(code) ... -> unique constraint violation (old row still exists)
//                      DELETE would have come after
```

**Fix:** call `couponRepository.flush()` after the delete, or update the existing row instead of delete + insert.

**Remember:** "Inserts first, deletes last."

## 23.6 Flush Modes

| Mode | Meaning | Use |
|---|---|---|
| `AUTO` (default) | Flush before commit and before queries that might be affected | Normal applications |
| `COMMIT` | Flush only at commit | Long read-heavy logic where you know queries do not depend on pending changes |
| `MANUAL` (Hibernate) | Only when you call `flush()` | Read-only / special batch processing |

## 23.7 Clearing and Detaching

- `entityManager.detach(entity)` -- stop tracking one entity.
- `entityManager.clear()` -- stop tracking **all** entities (the context becomes empty).

Real use: processing many rows in one transaction.

```java
@Transactional
public void recalculateAllPrices() {
    int page = 0;
    Slice<Product> slice;
    do {
        slice = productRepository.findAllBy(PageRequest.of(page++, 500));
        slice.forEach(Product::recalculatePrice);
        entityManager.flush();     // write this chunk
        entityManager.clear();     // forget it -> memory stays flat
    } while (slice.hasNext());
}
```

> **Production Insight:** Without `clear()`, a job that touches 1,000,000 rows keeps 1,000,000 entities plus snapshots in memory, and every flush re-checks all of them -- the job gets slower and slower and finally fails with `OutOfMemoryError`.

## 23.8 Quick Self-Check

1. You load an entity, change it, and never call `save()`. Is it updated? -> **Yes**, if it is managed and the transaction commits.
2. Why does a duplicate-key error appear at commit and not at `save()`? -> Write-behind; SQL runs at flush.
3. Why is `readOnly = true` faster? -> No snapshots, no dirty checking (and flush mode is set to manual).

---

# Part 24: persist, merge, save -- Saving Entities Correctly

> **In one line:** `persist` makes a **new** object managed; `merge` copies a **detached** object's data onto a managed copy and returns that copy; Spring Data `save()` decides which one to call.

## 24.1 The Four Situations

| Your object | What it is | Correct action |
|---|---|---|
| `new Order(...)`, never saved | Transient | `persist()` (or `save()`) |
| Loaded in this transaction | Managed | Just change it -- nothing to call |
| Loaded in an earlier transaction / came from JSON | Detached | `merge()` -- or better, load + copy fields |
| Scheduled for delete | Removed | -- |

## 24.2 persist()

```java
Order order = new Order("ORD-1");
entityManager.persist(order);     // order itself becomes managed
order.setNote("gift");            // tracked -> included in the INSERT
```

- Works only on new objects. Calling it on a detached object (with an ID) throws **"detached entity passed to persist"**.
- Returns `void` -- the object you passed **is** the managed one.

## 24.3 merge() -- The Most Misunderstood Method

```java
Order detached = ...;                         // e.g. built from a request body, id = 42
Order managed = entityManager.merge(detached);
// Hibernate: SELECT order 42 (if not in context), copy ALL fields from detached onto it
managed.setNote("x");     // tracked
detached.setNote("y");    // NOT tracked - detached object stays detached!
```

**Key points in simple words:**
1. `merge` **returns a different object**. Always continue with the returned one.
2. It copies **every** field, including `null`s. If your detached object came from a partial JSON body, `merge` will overwrite real data with `null`.
3. It usually costs an extra `SELECT`.

## 24.4 How Spring Data `save()` Works

```java
public <S extends T> S save(S entity) {                 // simplified SimpleJpaRepository
    if (entityInformation.isNew(entity)) {
        entityManager.persist(entity);
        return entity;
    } else {
        return entityManager.merge(entity);
    }
}
```

`isNew` is true when the ID is `null` (or `0` for primitive IDs), or -- if the entity has a `@Version` of a wrapper type -- when the version is `null`.

**Surprise:** if you assign IDs yourself (for example a UUID set in the constructor), `isNew` is **false**, so `save()` calls `merge` -> an extra `SELECT` before every insert. Fix: add a `@Version Long version` field (null means new) or implement `Persistable<ID>`.

```java
@Entity
public class Payment implements Persistable<UUID> {
    @Id private UUID id = UuidCreator.getTimeOrderedEpoch();   // app-assigned, e.g. UUIDv7 library
    @Transient private boolean isNew = true;

    @Override public UUID getId() { return id; }
    @Override public boolean isNew() { return isNew; }

    @PostLoad @PostPersist
    void markNotNew() { this.isNew = false; }
}
```

## 24.5 The Right Way to Update from a REST Request

**Avoid:** mapping the request JSON straight into an entity and calling `save()` (merge overwrites fields, and clients could set fields they should not, like `status` or `customerId`).

**Do:** load -> change only allowed fields -> let dirty checking write.

```java
@Transactional
public OrderResponse updateAddress(long orderId, UpdateAddressRequest req) {
    Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new OrderNotFoundException(orderId));
    order.changeShippingAddress(req.toAddress());     // domain method with rules (e.g. not after SHIPPED)
    return OrderResponse.from(order);                 // no save() call needed
}
```

**Remember:** "Load, change, commit." Use `merge` only when you really have a detached entity graph to reattach.

## 24.6 getReference / getReferenceById -- Linking Without Loading

When you only need a relationship (a foreign key), you do not need to load the other row.

```java
@Transactional
public void addReview(long productId, String text) {
    Product productRef = productRepository.getReferenceById(productId);  // proxy, NO select
    reviewRepository.save(new Review(productRef, text));                 // INSERT review(product_id = ?)
}
```

`findById` = "SELECT now". `getReferenceById` = "give me a placeholder with this ID". If the row does not exist, you get an error only when the proxy is used (or a foreign-key error at insert).

---

# Part 25: Proxies and Lazy Loading -- How It Really Works

> **In one line:** For LAZY relationships, Hibernate gives you a **stand-in object (proxy)** or an **empty collection wrapper**; the real data is loaded from the database the first time you touch it -- but only while the persistence context is still open.

## 25.1 What a Proxy Is

```java
Order order = orderRepository.findById(42L).orElseThrow();
Customer c = order.getCustomer();           // @ManyToOne(fetch = LAZY)
System.out.println(c.getClass());           // class Customer$HibernateProxy$Xyz  <- a subclass
c.getId();                                  // no SQL - the proxy already knows the ID
c.getName();                                // SELECT * FROM customer WHERE id = 7  <- loaded now
```

```
 order.customer ---> [ Customer PROXY | id = 7 | target = null ]
                                  |
                        first call to getName()
                                  v
                    SELECT ... FROM customer WHERE id = 7
                                  |
                     [ Customer PROXY | id = 7 | target = real Customer ]
```

For collections (`@OneToMany`), Hibernate uses its own collection classes (`PersistentBag`, `PersistentSet`). The list object exists, but its contents load on the first `size()`, iteration or `get()`.

## 25.2 LazyInitializationException -- Why It Happens

```java
@Transactional(readOnly = true)
public Order find(long id) { return orderRepository.findById(id).orElseThrow(); }

// controller, outside the transaction:
Order order = orderService.find(42L);
order.getLines().size();   // LazyInitializationException: could not initialize proxy - no Session
```

The transaction ended, so the persistence context (and its DB connection) is gone. The proxy cannot load data anymore.

## 25.3 Five Fixes -- Best First

| Fix | How | When |
|---|---|---|
| 1. Return DTOs from the service | Map inside the transaction | **Default choice** -- the API never sees entities |
| 2. Fetch what you need in the query | `JOIN FETCH`, `@EntityGraph` | When the use case needs the relationship |
| 3. DTO projection query | `select new ...Dto(...)` | Read-only screens, lists, reports |
| 4. `Hibernate.initialize(order.getLines())` inside the transaction | Explicit load | Rare, special cases |
| 5. Open Session in View (OSIV) | Keep context open during the whole web request | **Avoid in production** (see below) |

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    @Query("select o from Order o join fetch o.lines where o.id = :id")
    Optional<Order> findWithLines(@Param("id") long id);
}

@Transactional(readOnly = true)
public OrderDetailsDto details(long id) {
    Order order = orderRepository.findWithLines(id).orElseThrow();
    return OrderDetailsDto.from(order);       // all needed data copied while the context is open
}
```

## 25.4 Open Session in View (spring.jpa.open-in-view)

Spring Boot sets `spring.jpa.open-in-view=true` by default and prints a warning at startup. With it on, the persistence context stays open until the HTTP response is written, so lazy loading "just works" in controllers and Jackson serialization.

**Why architects turn it off:**
- A DB connection can be held for the **whole request**, including slow serialization and network writes -> connection pool exhaustion under load.
- Lazy loads during JSON serialization create hidden N+1 queries that nobody sees in the service code.
- It hides design problems instead of fixing them.

```yaml
spring:
  jpa:
    open-in-view: false     # recommended; fix the fetch plans in the service layer instead
```

## 25.5 Proxy Gotchas

| Gotcha | Example | Safe way |
|---|---|---|
| `getClass()` comparison | `a.getClass() == b.getClass()` is false for proxy vs real | Use `Hibernate.getClass(obj)` or `instanceof` |
| `instanceof` with inheritance | A `Payment` proxy is not `instanceof CardPayment` even if the row is a card payment | `Hibernate.unproxy(obj)` before checking |
| `final` classes/methods | Hibernate cannot subclass them -> proxies disabled, relationships load eagerly or fail | Do not make entities or their getters `final` |
| Field access in `equals` | `other.name` reads the proxy's empty field | Use getters in `equals` |
| Checking without loading | `Hibernate.isInitialized(order.getLines())` | Useful in mappers and logs |

---

# Part 26: Identifiers, equals() and hashCode()

> **In one line:** Choose ID generation for performance (SEQUENCE with batching), and write `equals`/`hashCode` so they never change while the entity is in a `Set`.

## 26.1 ID Generation in Simple Words

| Strategy | Who creates the ID, and when | Good | Bad |
|---|---|---|---|
| `IDENTITY` | Database, during INSERT | Simple, MySQL-friendly | Hibernate must insert immediately -> **no JDBC batching** |
| `SEQUENCE` | Database sequence, before INSERT | Batching works; with `allocationSize = 50` one DB call gives 50 IDs | Needs a database with sequences (PostgreSQL, Oracle, SQL Server, MariaDB 10.3+) |
| `UUID` | Application | No DB round trip, safe across services | 16 bytes; random UUIDv4 spreads index inserts all over the B-tree -> slower inserts. Prefer time-ordered UUIDv7 |
| `TABLE` | A table imitating a sequence | Works everywhere | Slow, lock contention -- avoid |

```java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
@SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
private Long id;
// SQL: CREATE SEQUENCE order_seq START WITH 1 INCREMENT BY 50;   <- must match allocationSize
```

**How `allocationSize = 50` works (pooled optimizer):** Hibernate calls the sequence once, gets a value, and hands out the next 50 IDs from memory. 10,000 inserts -> about 200 sequence calls instead of 10,000. IDs may have gaps after restarts -- that is normal and harmless.

## 26.2 Why equals/hashCode Is Hard for Entities

Rules of `HashSet`: an object's `hashCode` must not change while it is inside the set.

**The trap:** an entity with a generated ID has `id = null` before saving and `id = 101` after saving.

```java
Set<OrderLine> lines = new HashSet<>();
OrderLine line = new OrderLine("SKU-1", 2);   // id = null
lines.add(line);                              // stored in bucket for hash(null)
entityManager.persist(line);                  // id becomes 101 -> hashCode changes
lines.contains(line);                         // FALSE - looks in the wrong bucket
```

## 26.3 Three Safe Options

| Option | equals | hashCode | Use when |
|---|---|---|---|
| A. Business key (natural ID) | Compare unique, immutable business field (`orderNumber`, `isbn`, `email`) | `Objects.hash(businessKey)` | A stable unique business key exists -- best choice |
| B. Generated ID + constant hash | `id != null && id.equals(other.getId())` | `getClass().hashCode()` (constant) | No business key |
| C. Do not override | Object identity | Object identity | Entities never put in Sets across contexts, never compared after reload |

```java
@Entity
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @NaturalId @Column(nullable = false, unique = true, updatable = false) private String sku;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Product other)) return false;     // instanceof works with proxies
        return sku != null && sku.equals(other.getSku());    // getter, not field (proxy safe)
    }

    @Override
    public int hashCode() { return Objects.hash(sku); }
}
```

**Never** use Lombok `@Data` or `@EqualsAndHashCode` with all fields on entities: it includes mutable fields and lazy relationships (extra SQL, `LazyInitializationException`, infinite recursion on bidirectional links).

---

# Part 27: Writing Data Fast -- Batching and Bulk Work

> **In one line:** Hibernate can send many INSERTs/UPDATEs in one network round trip (JDBC batching), but only if you switch it on, use SEQUENCE IDs, and flush/clear in chunks.

## 27.1 The Problem

Saving 10,000 rows one by one = 10,000 network round trips. At 1 ms each, that is 10 seconds of pure waiting.

## 27.2 Switch On JDBC Batching

```yaml
spring:
  jpa:
    properties:
      hibernate:
        jdbc:
          batch_size: 50          # group up to 50 statements per round trip
        order_inserts: true       # group inserts of the same table together
        order_updates: true       # same for updates
```

```
 Without batching:  INSERT ... (1 trip)  INSERT ... (1 trip)  x 10,000
 With batching:     [INSERT ... x 50] (1 trip)                x 200
```

**Batching does NOT work with `IDENTITY` IDs** -- Hibernate needs the generated ID immediately after each INSERT. Use `SEQUENCE`.

For PostgreSQL, adding `reWriteBatchedInserts=true` to the JDBC URL lets the driver rewrite a batch into a multi-row INSERT -- often another large speed-up. MySQL has `rewriteBatchedStatements=true`.

## 27.3 Chunk + Flush + Clear

```java
@Transactional
public void importProducts(List<ProductCsvRow> rows) {
    int i = 0;
    for (ProductCsvRow row : rows) {
        entityManager.persist(Product.from(row));
        if (++i % 50 == 0) {           // same number as batch_size
            entityManager.flush();     // send the batch
            entityManager.clear();     // free memory
        }
    }
}
```

`saveAll(list)` alone is not enough for big imports: it still keeps everything in the persistence context until commit. For very large files, use Spring Batch (chunk transactions, restart, skip/retry).

## 27.4 Bulk Statements -- One SQL for Many Rows

```java
@Modifying(clearAutomatically = true)
@Query("update Order o set o.status = 'EXPIRED' where o.status = 'PENDING' and o.createdAt < :cutoff")
int expireOld(@Param("cutoff") Instant cutoff);
```

One SQL statement instead of loading thousands of entities. **But:** it skips dirty checking, `@Version` increments, entity listeners/auditing, cascades and the second-level cache. Use it for simple status changes and cleanup, not for logic that depends on entity behaviour.

## 27.5 StatelessSession for Huge Jobs

`StatelessSession` (Hibernate API) has **no** persistence context: no first-level cache, no dirty checking, no cascades, no lazy loading -- every call is a direct SQL operation. Good for ETL/migration jobs with millions of rows.

```java
try (StatelessSession session = entityManagerFactory.unwrap(SessionFactory.class).openStatelessSession()) {
    Transaction tx = session.beginTransaction();
    rows.forEach(r -> session.insert(Product.from(r)));
    tx.commit();
}
```

## 27.6 Choosing the Right Tool

| Job | Use |
|---|---|
| Normal business write (1-100 entities) | Regular entities + dirty checking |
| Import 10k-1M rows | Batching + flush/clear in chunks, or Spring Batch |
| Change one column on many rows | `@Modifying` bulk JPQL |
| Millions of rows, no business logic | `StatelessSession` or plain JDBC `batchUpdate` |

---

# Part 28: Locking and Concurrency -- Stopping Lost Updates

> **In one line:** When two users change the same row at the same time, one change can silently overwrite the other. Optimistic locking detects it; pessimistic locking prevents it.

## 28.1 The Lost Update Problem (Real Example)

Stock of product SKU-1 is 10. Two customers buy at the same moment.

```
 Time   Request A (buys 3)                  Request B (buys 4)
 t1     read stock = 10
 t2                                         read stock = 10
 t3     write stock = 10 - 3 = 7
 t4                                         write stock = 10 - 4 = 6     <- A's update LOST
 Final: 6   (correct answer: 3)
```

No error, no log -- just wrong data. This happens in every system with concurrent writes.

## 28.2 Optimistic Locking with @Version (Default Choice)

```java
@Entity
public class Stock {
    @Id private String sku;
    private int quantity;
    @Version private long version;
}
```

```
 t3  A: UPDATE stock SET quantity=7, version=6 WHERE sku='SKU-1' AND version=5   -> 1 row updated
 t4  B: UPDATE stock SET quantity=6, version=6 WHERE sku='SKU-1' AND version=5   -> 0 rows updated
     Hibernate sees 0 rows -> throws OptimisticLockException
     (Spring: ObjectOptimisticLockingFailureException)
```

What to do with the exception:
- **Retry the whole transaction** (reload fresh data and apply the change again) -- good for automatic operations like stock reservation.
- **Return HTTP 409 Conflict** -- good when a human edited a form ("someone else changed this order, please reload").

```java
@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3,
           backoff = @Backoff(delay = 50, random = true))
@Transactional
public void reserve(String sku, int qty) {
    Stock stock = stockRepository.findById(sku).orElseThrow();
    stock.decrease(qty);          // throws if not enough stock
}
```

**Why "optimistic":** it assumes conflicts are rare, takes no DB locks, and only checks at write time. Cheap and scalable.

## 28.3 Pessimistic Locking -- Lock the Row While You Work

```java
public interface WalletRepository extends JpaRepository<Wallet, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)                           // SELECT ... FOR UPDATE
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "2000"))
    @Query("select w from Wallet w where w.id = :id")
    Optional<Wallet> lockById(@Param("id") long id);
}

@Transactional
public void debit(long walletId, BigDecimal amount) {
    Wallet wallet = walletRepository.lockById(walletId).orElseThrow();  // other debits WAIT here
    wallet.debit(amount);
}   // commit releases the lock
```

| Lock mode | SQL (typical) | Meaning |
|---|---|---|
| `PESSIMISTIC_READ` | `FOR SHARE` | Others can read-lock, nobody can write |
| `PESSIMISTIC_WRITE` | `FOR UPDATE` | Exclusive -- others wait |
| `PESSIMISTIC_FORCE_INCREMENT` | `FOR UPDATE` + version++ | Lock and bump version |
| `OPTIMISTIC_FORCE_INCREMENT` | version++ at commit | Mark parent changed when only children changed |

## 28.4 Which One to Choose?

| Situation | Choose | Why |
|---|---|---|
| Conflicts are rare (profile edit, order update) | Optimistic | No locks, best throughput |
| Conflicts are frequent on a hot row (wallet balance, ticket seat, inventory of a flash-sale item) | Pessimistic | Retries would be constant; waiting is cheaper |
| Human edits a form for minutes | Optimistic (send `version` to the client and back) | Never hold DB locks while a human thinks |
| Worker pool picks jobs from a table | `FOR UPDATE SKIP LOCKED` (native query) | Each worker takes different rows, no waiting |
| Simple counters | Atomic SQL: `update ... set qty = qty - :n where sku = :s and qty >= :n` | One statement, no read-modify-write race |

## 28.5 Deadlocks in Simple Words

Two transactions each lock one row and then wait for the other's row -> the database kills one of them. **Prevention:** always lock rows in the same order (for a transfer, lock the smaller account ID first), keep transactions short, and set lock timeouts.

```java
@Transactional
public void transfer(long fromId, long toId, BigDecimal amount) {
    long first = Math.min(fromId, toId), second = Math.max(fromId, toId);
    Wallet a = walletRepository.lockById(first).orElseThrow();      // always smaller id first
    Wallet b = walletRepository.lockById(second).orElseThrow();
    Wallet from = (a.getId() == fromId) ? a : b;
    Wallet to   = (from == a) ? b : a;
    from.debit(amount);
    to.credit(amount);
}
```

**Remember:** "Optimistic = detect at the end. Pessimistic = block at the start. Always set a timeout. Always lock in the same order."
