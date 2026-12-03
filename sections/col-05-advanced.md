
# Chapter 9: Time Complexity and Performance Comparison

## 9.1 List Implementations Comparison

| Operation | ArrayList | LinkedList | Vector | CopyOnWriteArrayList |
|---|---|---|---|---|
| `get(index)` | **O(1)** | O(n) | O(1) | O(1) |
| `add(e)` (end) | **O(1)*** | O(1) | O(1)* | O(n) |
| `add(index, e)` | O(n) | O(n)** | O(n) | O(n) |
| `remove(index)` | O(n) | O(n)** | O(n) | O(n) |
| `contains(o)` | O(n) | O(n) | O(n) | O(n) |
| `iterator.remove()` | O(n) | **O(1)** | O(n) | N/A (snapshot) |
| Thread-safe | No | No | Yes | Yes |
| Memory/element | ~4 bytes† | ~40 bytes | ~4 bytes† | ~4 bytes† |

\* Amortized   \*\* O(1) at known position, O(n) to find position   † Object reference only

### When to Choose What

```
Need random access?         → ArrayList
Need thread safety?         → CopyOnWriteArrayList (read-heavy) or synchronizedList
Need queue/deque behavior?  → ArrayDeque (NOT LinkedList)
Need stable sort order?     → ArrayList
Legacy code requirement?    → Vector (avoid if possible)
```

## 9.2 Set Implementations Comparison

| Operation | HashSet | LinkedHashSet | TreeSet | EnumSet |
|---|---|---|---|---|
| `add(e)` | **O(1)** | O(1) | O(log n) | **O(1)** |
| `remove(o)` | **O(1)** | O(1) | O(log n) | **O(1)** |
| `contains(o)` | **O(1)** | O(1) | O(log n) | **O(1)** |
| `first()`/`last()` | N/A | N/A | O(log n) | O(1) |
| Iteration order | None | **Insertion** | **Sorted** | **Natural** |
| Null elements | Yes (one) | Yes (one) | No‡ | No |

‡ TreeSet with natural ordering doesn't allow null; with Comparator it depends on the implementation.

### When to Choose What
```
Need fastest operations?           → EnumSet (if enum type) or HashSet
Need insertion order?              → LinkedHashSet
Need sorted elements?              → TreeSet
Need thread safety?                → CopyOnWriteArraySet (small sets) or 
                                     Collections.synchronizedSet(new HashSet<>())
Need range queries on elements?    → TreeSet (NavigableSet)
```

## 9.3 Map Implementations Comparison

| Operation | HashMap | LinkedHashMap | TreeMap | ConcurrentHashMap | Hashtable |
|---|---|---|---|---|---|
| `put(k,v)` | **O(1)** | O(1) | O(log n) | O(1) | O(1) |
| `get(k)` | **O(1)** | O(1) | O(log n) | O(1) | O(1) |
| `remove(k)` | **O(1)** | O(1) | O(log n) | O(1) | O(1) |
| `containsKey(k)` | **O(1)** | O(1) | O(log n) | O(1) | O(1) |
| Null keys | Yes (1) | Yes (1) | No‡ | **No** | **No** |
| Null values | Yes | Yes | Yes | **No** | **No** |
| Ordering | None | **Insertion/Access** | **Sorted** | None | None |
| Thread-safe | No | No | No | **Yes** | Yes |

### When to Choose What
```
General purpose?                    → HashMap
Need insertion order?               → LinkedHashMap
Need sorted keys?                   → TreeMap
Need thread safety?                 → ConcurrentHashMap
Need LRU cache?                     → LinkedHashMap (access order)
Need enum keys?                     → EnumMap
Need auto-cleanup of unused keys?   → WeakHashMap
```

> **Architect's Note:** Big-O tables describe how cost scales, not what it costs. In real services the constant factor -- object count, pointer chasing, boxing, GC tracing work -- often dominates, and two structures with the same complexity can differ several-fold in throughput and memory. Use these tables to rule options out, then measure the finalists with JMH and a heap histogram (Chapters 15, 16 and 23).


## 9.4 Queue/Deque Implementations Comparison

| Operation | PriorityQueue | ArrayDeque | LinkedList |
|---|---|---|---|
| `offer(e)` | O(log n) | **O(1)*** | O(1) |
| `poll()` | O(log n) | **O(1)** | O(1) |
| `peek()` | **O(1)** | **O(1)** | O(1) |
| Ordering | Priority | FIFO/LIFO | FIFO/LIFO |
| Thread-safe | No | No | No |
| Null elements | No | No | Yes |
| Memory | Array-based | Array-based | Node-based |

### Deep Theory: The Collection Selection Decision Matrix

```
Step 1: Do you need key-value pairs?
  YES --> Map family
    Need sorted keys? --> TreeMap
    Need insertion order? --> LinkedHashMap
    Need thread safety? --> ConcurrentHashMap
    Otherwise --> HashMap
  NO --> Collection family

Step 2: Do you need uniqueness?
  YES --> Set family
    Need sorted? --> TreeSet
    Need insertion order? --> LinkedHashSet
    Need enum type? --> EnumSet
    Otherwise --> HashSet
  NO --> Continue

Step 3: Do you need FIFO/priority processing?
  YES --> Queue/Deque family
    Need priority ordering? --> PriorityQueue
    Need blocking? --> ArrayBlockingQueue / LinkedBlockingQueue
    Need stack (LIFO)? --> ArrayDeque
    Need double-ended? --> ArrayDeque
  NO --> List family
    Default choice --> ArrayList
    Need thread-safe reads? --> CopyOnWriteArrayList
```

### Real-World Timing: How Fast Are Collections Actually?

```
Benchmark on modern hardware (JMH, Java 17, 1M elements):

ArrayList.get(i):        ~3 ns     (direct array access)
HashMap.get(key):        ~8 ns     (hash + equals)
TreeMap.get(key):       ~40 ns     (tree traversal)
LinkedList.get(i):     ~500 us     (traverse from end, 500,000 ns for middle)

ArrayList.add(end):      ~5 ns     (amortized)
HashMap.put(k,v):       ~12 ns     (hash + insert)
TreeMap.put(k,v):       ~50 ns     (tree insert + rebalance)

HashSet.contains(o):     ~8 ns     (same as HashMap.get)
ArrayList.contains(o): ~2.5 ms     (linear scan of 1M elements)
                                    312,500x SLOWER than HashSet!
```

**Critical Lesson:** The single most impactful optimization in Java code is replacing `list.contains()` with `set.contains()` inside a loop. This turns O(n^2) into O(n).

> **Architect's Note:** Treat the timings above as orders of magnitude, not facts: they vary several-fold with hardware, JDK version, key types, data size relative to CPU caches, and whether the JIT has warmed up. The *ratios* are what matter in design reviews -- O(1) hash lookups versus O(n) scans differ by five to six orders of magnitude at a million elements, while `HashMap` versus `TreeMap` differ by a small constant factor. When the choice is close, settle it with a JMH benchmark on realistic data (Chapter 23), and remember that memory per entry (Chapter 15) is often the deciding factor for large collections, not nanoseconds per call.

---

# Chapter 10: Real-Time Enterprise Usage Scenarios

## 10.1 Using Map for Caching in Spring Boot

```java
@Service
public class ProductCacheService {
    
    // Level 1: Simple in-memory cache
    private final Map<String, ProductDTO> l1Cache = new ConcurrentHashMap<>();
    
    // Level 2: LRU cache with max size
    private final Map<String, ProductDTO> l2Cache = 
        Collections.synchronizedMap(new LinkedHashMap<>(100, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, ProductDTO> eldest) {
                return size() > 1000;
            }
        });
    
    public ProductDTO getProduct(String productId) {
        // Check L1 cache
        ProductDTO product = l1Cache.get(productId);
        if (product != null) return product;
        
        // Check L2 cache
        product = l2Cache.get(productId);
        if (product != null) {
            l1Cache.put(productId, product); // Promote to L1
            return product;
        }
        
        // Load from database
        product = productRepository.findById(productId)
            .map(mapper::toDTO)
            .orElseThrow(() -> new ProductNotFoundException(productId));
        
        l2Cache.put(productId, product);
        l1Cache.put(productId, product);
        return product;
    }
    
    @CacheEvict(allEntries = true)
    @Scheduled(fixedRate = 300000) // 5 minutes
    public void evictL1Cache() {
        l1Cache.clear();
    }
}
```

> **Production Insight:** The map-based cache shown here is fine for learning, but in production every runtime-written map needs an upper bound and an expiry policy. The most common collection-related OOM in Spring services is a singleton `Map` cache with unbounded key cardinality (user IDs, timestamps, query strings). Use Caffeine via `spring.cache.type=caffeine` with `maximumSize` and `expireAfterWrite`, and export hit/miss metrics (Chapter 20).


> **Architect's Note:** This two-level cache demonstrates collection mechanics, but a design review would flag it:
> - **Unbounded L1:** `ConcurrentHashMap` has no size limit; between clears it can grow to the full product catalog.
> - **Thundering herd:** clearing all of L1 every five minutes sends every hot key to L2 or the database at the same moment.
> - **Global lock in L2:** `synchronizedMap` around an access-ordered `LinkedHashMap` serializes every read (reads modify the access order).
> - **Cache stampede:** concurrent misses for the same key all hit the database; nothing coordinates them.
> - **Misleading annotation:** `@CacheEvict` applies to Spring's cache abstraction, not to these private maps, so it does nothing here.
>
> A production version replaces both maps with one bounded, self-loading cache:
>
> ```java
> private final LoadingCache<String, ProductDTO> products = Caffeine.newBuilder()
>         .maximumSize(50_000)
>         .refreshAfterWrite(Duration.ofMinutes(5))   // hot keys refresh in the background
>         .expireAfterWrite(Duration.ofMinutes(30))   // hard staleness bound
>         .recordStats()
>         .build(id -> productRepository.findById(id).map(mapper::toDTO)
>                                       .orElseThrow(() -> new ProductNotFoundException(id)));
>
> public ProductDTO getProduct(String productId) {
>     return products.get(productId);   // one load per key, concurrent callers wait for it
> }
> ```
>
> See Chapter 20 for the full caching design checklist.

## 10.2 Using Set for Uniqueness in Data Processing

```java
@Service
public class DataDeduplicationService {
    
    public List<TransactionDTO> deduplicateTransactions(
            List<TransactionDTO> incomingTransactions) {
        
        Set<String> processedIds = new HashSet<>();
        List<TransactionDTO> uniqueTransactions = new ArrayList<>();
        List<TransactionDTO> duplicates = new ArrayList<>();
        
        for (TransactionDTO txn : incomingTransactions) {
            if (processedIds.add(txn.getTransactionId())) {
                uniqueTransactions.add(txn);
            } else {
                duplicates.add(txn);
                log.warn("Duplicate transaction detected: {}", txn.getTransactionId());
            }
        }
        
        metricsService.recordDuplicateCount(duplicates.size());
        return uniqueTransactions;
    }
}
```

> **Production Insight:** The `processedIds` set deduplicates within **one call** only. Duplicates that arrive in different batches, on different pods, or after a restart pass straight through. For financial transactions, make the database the source of truth (a unique constraint on `transaction_id`, with `INSERT ... ON CONFLICT DO NOTHING` or catching the constraint violation) and use the in-memory set only to avoid pointless round trips within a batch. Also note that the returned list keeps the order of first occurrence -- a property worth documenting, because callers will start to depend on it.

## 10.3 Using List in REST API Responses

```java
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {
    
    @GetMapping
    public ResponseEntity<PagedResponse<OrderDTO>> getOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {
        
        Page<Order> orderPage = orderService.findOrders(page, size, status);
        
        List<OrderDTO> orderDTOs = orderPage.getContent().stream()
            .map(mapper::toDTO)
            .collect(Collectors.toList());
        
        PagedResponse<OrderDTO> response = new PagedResponse<>(
            orderDTOs,
            orderPage.getNumber(),
            orderPage.getSize(),
            orderPage.getTotalElements(),
            orderPage.getTotalPages(),
            orderPage.isLast()
        );
        
        return ResponseEntity.ok(response);
    }
}
```

> **Architect's Note:** Never return an unbounded `List` from a REST endpoint. Back response lists with pagination (`Pageable` with a server-side maximum page size, or keyset/cursor pagination for large tables) so payload size, serialization time and DB load stay bounded as data grows. Return `List.of()` rather than `null` for empty results, and return immutable copies so callers cannot mutate cached or managed objects.


> **Architect's Note:** Pagination is a safety mechanism, so enforce it: cap `size` (for example `@Max(100)` or `spring.data.web.pageable.max-page-size`), because a client sending `size=1000000` turns this endpoint back into `findAll()`. `Page` runs an extra `count(*)` query on every request, which can cost more than the data query on large tables -- return a `Slice` when the UI does not need total counts. For deep pagination and APIs consumed by machines, keyset pagination (`WHERE id > :lastId ORDER BY id LIMIT :size`) stays fast at any depth; see Chapter 19.5. On Java 16+, `.toList()` replaces `.collect(Collectors.toList())` and returns an unmodifiable list.

## 10.4 Using ConcurrentHashMap in Multi-Threaded Systems

```java
@Component
public class SessionManager {
    private final ConcurrentHashMap<String, UserSession> activeSessions = 
        new ConcurrentHashMap<>();
    
    public UserSession createSession(User user) {
        String sessionId = UUID.randomUUID().toString();
        UserSession session = new UserSession(sessionId, user, Instant.now());
        activeSessions.put(sessionId, session);
        return session;
    }
    
    public Optional<UserSession> getSession(String sessionId) {
        return Optional.ofNullable(activeSessions.get(sessionId));
    }
    
    public void invalidateSession(String sessionId) {
        activeSessions.remove(sessionId);
    }
    
    // Cleanup expired sessions periodically
    @Scheduled(fixedRate = 60000)
    public void cleanupExpiredSessions() {
        Instant cutoff = Instant.now().minus(Duration.ofHours(24));
        
        activeSessions.entrySet().removeIf(
            entry -> entry.getValue().getCreatedAt().isBefore(cutoff)
        );
        
        log.info("Active sessions after cleanup: {}", activeSessions.size());
    }
    
    // Thread-safe metrics
    public Map<String, Long> getSessionStatistics() {
        return activeSessions.values().stream()
            .collect(Collectors.groupingBy(
                session -> session.getUser().getRole().name(),
                Collectors.counting()
            ));
    }
}
```


> **Production Insight:** In-memory session maps work on a single instance and break silently when you scale out: the next request may reach a pod that has never seen the session. Use sticky sessions only as a stop-gap; the standard solution is externalized sessions (Spring Session with Redis or JDBC) or stateless tokens. Within a pod, also consider: (1) bots and unauthenticated traffic can create sessions far faster than the hourly cleanup removes them -- add a hard bound; (2) `removeIf` on a `ConcurrentHashMap` entry set is safe while other threads write (iteration is weakly consistent), but `getSessionStatistics()` walks the entire map on every call, so never expose it on a high-traffic endpoint without caching the result.

## 10.5 Using PriorityQueue in Scheduling Systems

```java
@Service
public class NotificationScheduler {
    
    private final PriorityQueue<ScheduledNotification> queue = new PriorityQueue<>(
        Comparator.comparing(ScheduledNotification::getScheduledTime)
                  .thenComparing(ScheduledNotification::getPriority)
    );
    
    public void schedule(String userId, String message, 
                         Instant scheduledTime, Priority priority) {
        queue.offer(new ScheduledNotification(
            userId, message, scheduledTime, priority
        ));
    }
    
    @Scheduled(fixedRate = 1000)
    public void processNotifications() {
        Instant now = Instant.now();
        
        while (!queue.isEmpty() && queue.peek().getScheduledTime().isBefore(now)) {
            ScheduledNotification notification = queue.poll();
            try {
                notificationSender.send(notification);
            } catch (Exception e) {
                log.error("Failed to send notification", e);
                // Reschedule with delay
                notification.setScheduledTime(now.plusSeconds(30));
                queue.offer(notification);
            }
        }
    }
}
```

> **Architect's Note:** An in-memory priority queue loses all pending work on deployment or crash. For durable scheduling persist jobs (a DB table polled with `SELECT ... FOR UPDATE SKIP LOCKED`, Quartz with a JDBC job store, or a broker with delayed delivery) and use the in-memory queue only as a short-lived buffer.


> **Architect's Note:** `NotificationScheduler` has a concurrency bug that only appears under load: `schedule()` runs on request threads while `processNotifications()` runs on the scheduler thread, and `PriorityQueue` is not thread-safe -- concurrent `offer`/`poll` can corrupt the heap. Use `PriorityBlockingQueue`, or better, `DelayQueue`, which is designed for "release at time T". Beyond that: pending notifications are lost on restart or redeploy, every replica runs its own queue, and a permanently failing notification is retried every 30 seconds forever. Durable schedulers (a database table polled with `SELECT ... FOR UPDATE SKIP LOCKED`, Quartz in clustered mode, or db-scheduler) plus a maximum retry count solve all three.

## 10.6 Batch Processing with Collections

```java
@Service
public class BatchExportService {
    
    private static final int BATCH_SIZE = 500;
    
    public void exportAllCustomers(OutputStream outputStream) {
        int page = 0;
        List<Customer> batch;
        
        do {
            batch = customerRepository.findAll(
                PageRequest.of(page, BATCH_SIZE, Sort.by("id"))
            ).getContent();
            
            // Process batch using streams
            List<CustomerExportDTO> exportBatch = batch.stream()
                .map(this::toExportDTO)
                .collect(Collectors.toList());
            
            writeToStream(exportBatch, outputStream);
            page++;
            
        } while (batch.size() == BATCH_SIZE);
    }
    
    // Group processing results
    public Map<String, List<ProcessingResult>> processBatch(
            List<String> orderIds) {
        
        return orderIds.stream()
            .map(this::processOrder)
            .collect(Collectors.groupingBy(
                result -> result.isSuccess() ? "SUCCESS" : "FAILED"
            ));
    }
}
```

> **Production Insight:** `exportAllCustomers` uses offset pagination. Two problems appear at scale: (1) `PageRequest.of(page, 500)` becomes `OFFSET page*500`, so page 2,000 makes the database read and discard a million rows -- the export gets slower with every page; (2) rows inserted or deleted during the export shift page boundaries, causing skipped or duplicated customers. Keyset pagination (`findTop500ByIdGreaterThanOrderByIdAsc(lastId)`) fixes both. Also clear the persistence context between batches (`entityManager.clear()`), or managed entities accumulate for the whole export. In `processBatch`, `groupingBy` holds every result in memory; for large inputs, aggregate counts (`groupingBy(..., counting())`) and stream failures to a log or table instead.

### Deep Theory: Thread Safety Decision for Collections

```
Scenario                          Best Collection Choice
---------                         ---------------------
Read-only after initialization    Collections.unmodifiableXxx() or List.of()
Single writer, many readers       CopyOnWriteArrayList / CopyOnWriteArraySet
Many writers, many readers (Map)  ConcurrentHashMap
Bounded producer-consumer         ArrayBlockingQueue
Unbounded producer-consumer       ConcurrentLinkedQueue
Priority-based processing         PriorityBlockingQueue
Sorted concurrent map             ConcurrentSkipListMap
General purpose (single thread)   ArrayList, HashMap, HashSet
```

**Anti-Pattern: Double-Checked Locking on Collections**
```java
// WRONG: Race condition between check and put
if (!map.containsKey(key)) {
    map.put(key, computeValue(key));
}

// RIGHT: Atomic operation
map.computeIfAbsent(key, k -> computeValue(k));
```

> **Production Insight:** Chunk everything. Accumulating a whole file or table into one `List` before processing ties memory to input size -- the definition of a future OOM. Process in fixed-size chunks (e.g., 500-1,000 records), flush and clear the JPA persistence context per chunk, and use Spring Batch for restartability. Lists should be sized to the chunk, not to the dataset.


---

# Chapter 11: Common Pitfalls and Best Practices

## 11.1 ConcurrentModificationException

### What
Thrown when a collection is modified while being iterated using a fail-fast iterator.

### The Problem
```java
// WRONG: Modifying list during iteration
List<String> list = new ArrayList<>(Arrays.asList("A", "B", "C", "D"));
for (String item : list) {
    if (item.equals("B")) {
        list.remove(item); // ConcurrentModificationException!
    }
}
```

### Solutions
```java
// Solution 1: Use Iterator.remove()
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    if (it.next().equals("B")) {
        it.remove(); // Safe!
    }
}

// Solution 2: removeIf (Java 8+)
list.removeIf(item -> item.equals("B"));

// Solution 3: Collect items to remove, then removeAll
List<String> toRemove = new ArrayList<>();
for (String item : list) {
    if (item.equals("B")) toRemove.add(item);
}
list.removeAll(toRemove);

// Solution 4: Use CopyOnWriteArrayList (for concurrent scenarios)
List<String> cowList = new CopyOnWriteArrayList<>(list);
for (String item : cowList) {
    if (item.equals("B")) cowList.remove(item); // Safe, iterates over snapshot
}
```

> **Architect's Note:** `ConcurrentModificationException` is a best-effort detector, not a guarantee: fail-fast iterators throw *sometimes*, and the same bug can also corrupt state silently. When you see it in a multi-threaded service, don't just switch to an iterator-safe collection to silence it -- find out which threads share the collection and establish a clear ownership or hand-off model.


## 11.2 Fail-Fast vs Fail-Safe Iterators

| Feature | Fail-Fast | Fail-Safe |
|---|---|---|
| Throws CME | Yes | No |
| Works on | Original collection | Copy/snapshot |
| Examples | ArrayList, HashMap, HashSet | CopyOnWriteArrayList, ConcurrentHashMap |
| Memory | No extra memory | Extra memory for copy |
| Reflects changes | N/A (throws) | No (snapshot of original) |
| Use case | Single-threaded | Multi-threaded |

> **Architect's Note:** Two corrections to common folklore. First, fail-fast is **best-effort**: the Javadoc explicitly says `ConcurrentModificationException` cannot be guaranteed in the presence of unsynchronized concurrent modification, so never rely on CME to detect races -- its absence proves nothing. Second, "fail-safe" is an informal term covering two different guarantees: `CopyOnWriteArrayList` iterates a true **snapshot**, while `ConcurrentHashMap` iterators are **weakly consistent** -- they traverse the live table and may or may not reflect updates made after the iterator was created, but never throw CME and never return an element twice. Code that needs a consistent view of a `ConcurrentHashMap` must build it itself (for example, `Map.copyOf(map)` -- which is still not atomic with respect to concurrent writers).

### How Fail-Fast Detection Works (modCount)
```java
// Inside ArrayList:
protected transient int modCount = 0; // Incremented on every structural modification

// Inside Iterator:
private class Itr implements Iterator<E> {
    int expectedModCount = modCount; // Snapshot at iterator creation
    
    public E next() {
        checkForComodification(); // Check before every operation
        // ...
    }
    
    final void checkForComodification() {
        if (modCount != expectedModCount)
            throw new ConcurrentModificationException();
    }
}
```

## 11.3 Improper equals() and hashCode()

### The Problem
```java
// BAD: Missing hashCode override
public class Employee {
    private Long id;
    private String name;
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Employee)) return false;
        return Objects.equals(id, ((Employee) o).id);
    }
    // Missing hashCode()!
}

Employee e1 = new Employee(1L, "John");
Employee e2 = new Employee(1L, "John");

Set<Employee> set = new HashSet<>();
set.add(e1);
set.contains(e2); // May return FALSE! (different hashCode → different bucket)

Map<Employee, String> map = new HashMap<>();
map.put(e1, "value");
map.get(e2); // Returns NULL! (different bucket)
```

### The Contract
1. If `a.equals(b)` returns `true`, then `a.hashCode() == b.hashCode()` MUST be true
2. If `a.hashCode() != b.hashCode()`, then `a.equals(b)` MUST return `false`
3. If `a.hashCode() == b.hashCode()`, `a.equals(b)` may or may not be true (collision is OK)

### The Fix
```java
// GOOD: Always override both
public class Employee {
    private Long id;
    private String name;
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Employee employee = (Employee) o;
        return Objects.equals(id, employee.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```


> **Production Insight:** In modern Java, a **record** generates correct `equals`, `hashCode` and `toString` from its components, eliminating this entire class of bug for value types:
>
> ```java
> public record EmployeeKey(long departmentId, String employeeCode) { }
> ```
>
> Two design decisions remain. `getClass() != o.getClass()` (used above) keeps `equals` symmetric across subclasses; `instanceof` allows subclass equality but can break symmetry if a subclass adds state -- and it is the form you need for Hibernate proxies (see Chapter 19.3 for the entity-specific pattern). And `Objects.hash(...)` allocates a varargs array and boxes primitives on every call; it is fine for most code but worth hand-writing for keys hashed millions of times per second (Chapter 17.1).

## 11.4 Mutable Keys in Maps

```java
// DANGEROUS: Using mutable object as Map key
List<String> key = new ArrayList<>(Arrays.asList("A", "B"));
Map<List<String>, String> map = new HashMap<>();
map.put(key, "value");

System.out.println(map.get(key)); // "value"

key.add("C"); // Mutating the key changes its hashCode!

System.out.println(map.get(key)); // null! Key is lost in wrong bucket

// BEST PRACTICE: Always use immutable objects as Map keys
// Good key types: String, Integer, Long, enum, immutable custom classes
```

## 11.5 Thread Safety Best Practices

```java
// 1. For read-heavy, write-rare: CopyOnWriteArrayList / CopyOnWriteArraySet
// 2. For general concurrent map: ConcurrentHashMap
// 3. For general concurrent set: ConcurrentHashMap.newKeySet()
// 4. For blocking queue: ArrayBlockingQueue, LinkedBlockingQueue
// 5. AVOID: Collections.synchronizedXxx() wrappers (poor performance under contention)

// Compound operations need external synchronization even with synchronizedMap:
Map<String, List<String>> syncMap = Collections.synchronizedMap(new HashMap<>());

// WRONG: Not atomic!
if (!syncMap.containsKey("key")) {
    syncMap.put("key", new ArrayList<>());
}

// RIGHT: Use ConcurrentHashMap with atomic operations
ConcurrentHashMap<String, List<String>> concMap = new ConcurrentHashMap<>();
concMap.computeIfAbsent("key", k -> new ArrayList<>()).add("value");
```

## 11.6 Memory Considerations

```java
// 1. Trim ArrayList when it won't grow further
ArrayList<String> list = new ArrayList<>();
// ... add many elements, then remove many ...
list.trimToSize(); // Reduces internal array to actual size

// 2. Specify initial capacity to avoid repeated resizing
// BAD:
Map<String, Object> map = new HashMap<>(); // Default capacity 16
// Adding 10,000 entries triggers multiple resizes: 16→32→64→...→16384

// GOOD: Pre-size based on expected elements
// capacity = expectedSize / loadFactor + 1
Map<String, Object> map = new HashMap<>(expectedSize * 4 / 3 + 1);

// BEST (Java 19+):
Map<String, Object> map = HashMap.newHashMap(expectedSize);

// 3. Use specialized collections for primitives (consider Eclipse Collections, Trove)
// Java collections box primitives: int → Integer (16 bytes overhead per element)
```

> **Architect's Note:** Section 11.6 lists the tactics; Chapter 15 gives the numbers behind them. The essential figures with default JVM settings (heap under ~32 GB): an `Integer` costs 16 bytes and a `Long` 24 bytes versus 4 and 8 as primitives; a `HashMap` entry costs ~37-43 bytes of structure before counting key and value; a `LinkedList` node costs 24 bytes. A `HashMap<Long, Long>` therefore spends roughly 85-90 bytes to store 16 bytes of data. Before optimizing, measure: `jcmd <pid> GC.class_histogram` shows immediately whether boxing and map nodes dominate the heap.


---

# Chapter 12: Collections and Java 8 Integration

## 12.1 Streams with Collections

```java
List<Order> orders = orderRepository.findAll();

// Filter and collect
List<Order> activeOrders = orders.stream()
    .filter(o -> o.getStatus() == OrderStatus.ACTIVE)
    .collect(Collectors.toList());

// Map transformation
List<String> orderIds = orders.stream()
    .map(Order::getId)
    .collect(Collectors.toList());

// Reduce
double totalRevenue = orders.stream()
    .mapToDouble(Order::getAmount)
    .sum();

// Sort
List<Order> sorted = orders.stream()
    .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
    .collect(Collectors.toList());
```

## 12.2 map vs flatMap

```java
// map: One-to-one transformation
// Input: Stream<Order>  →  Output: Stream<String>
List<String> customerNames = orders.stream()
    .map(Order::getCustomerName)
    .collect(Collectors.toList());

// flatMap: One-to-many transformation (flattens nested structures)
// Input: Stream<Order>  →  Output: Stream<OrderItem> (flattened)
List<OrderItem> allItems = orders.stream()
    .flatMap(order -> order.getItems().stream())
    .collect(Collectors.toList());

// Real-world: Flatten lists of lists
List<List<String>> nestedTags = List.of(
    List.of("java", "spring"),
    List.of("docker", "k8s"),
    List.of("java", "microservices")
);

List<String> allTags = nestedTags.stream()
    .flatMap(Collection::stream)
    .distinct()
    .sorted()
    .collect(Collectors.toList());
// Result: [docker, java, k8s, microservices, spring]
```

## 12.3 Collectors.groupingBy

```java
// Simple grouping
Map<OrderStatus, List<Order>> byStatus = orders.stream()
    .collect(Collectors.groupingBy(Order::getStatus));

// Grouping with counting
Map<OrderStatus, Long> countByStatus = orders.stream()
    .collect(Collectors.groupingBy(Order::getStatus, Collectors.counting()));

// Grouping with downstream collector
Map<String, Double> avgAmountByCity = orders.stream()
    .collect(Collectors.groupingBy(
        Order::getCity,
        Collectors.averagingDouble(Order::getAmount)
    ));

// Multi-level grouping
Map<String, Map<OrderStatus, List<Order>>> byCityAndStatus = orders.stream()
    .collect(Collectors.groupingBy(
        Order::getCity,
        Collectors.groupingBy(Order::getStatus)
    ));

// Grouping with custom map type (TreeMap for sorted keys)
TreeMap<String, List<Order>> sortedByCity = orders.stream()
    .collect(Collectors.groupingBy(
        Order::getCity,
        TreeMap::new,
        Collectors.toList()
    ));
```

> **Production Insight:** `groupingBy` materializes every group in memory at once. Grouping 10M rows by customer builds 10M list entries plus the group map. If you only need aggregates, use a downstream collector (`counting()`, `summingLong`, `reducing`) so each group holds one number instead of a list -- or push the aggregation into SQL `GROUP BY`.


## 12.4 Collectors.partitioningBy

```java
// Partition into exactly TWO groups (true/false)
Map<Boolean, List<Order>> partitioned = orders.stream()
    .collect(Collectors.partitioningBy(
        order -> order.getAmount() > 1000.0
    ));

List<Order> highValue = partitioned.get(true);
List<Order> lowValue = partitioned.get(false);

// With downstream collector
Map<Boolean, Long> countPartition = orders.stream()
    .collect(Collectors.partitioningBy(
        order -> order.getAmount() > 1000.0,
        Collectors.counting()
    ));
```

## 12.5 Advanced Collectors

```java
// toMap
Map<String, Order> orderById = orders.stream()
    .collect(Collectors.toMap(
        Order::getId,
        Function.identity(),
        (existing, replacement) -> existing // merge function for duplicates
    ));

// joining
String csvIds = orders.stream()
    .map(Order::getId)
    .collect(Collectors.joining(", ", "[", "]"));
// Result: "[ORD-001, ORD-002, ORD-003]"

// summarizing
DoubleSummaryStatistics stats = orders.stream()
    .collect(Collectors.summarizingDouble(Order::getAmount));
// stats.getCount(), stats.getSum(), stats.getMin(), stats.getMax(), stats.getAverage()

// collectingAndThen
List<Order> unmodifiable = orders.stream()
    .filter(o -> o.getStatus() == OrderStatus.ACTIVE)
    .collect(Collectors.collectingAndThen(
        Collectors.toList(),
        Collections::unmodifiableList
    ));

// toUnmodifiableList (Java 10+)
List<Order> immutable = orders.stream()
    .filter(o -> o.getStatus() == OrderStatus.ACTIVE)
    .collect(Collectors.toUnmodifiableList());
```

> **Production Insight:** Collector defaults that cause production bugs:
>
> | Collector | Default behaviour | Failure mode | Safer form |
> |---|---|---|---|
> | `toMap(k, v)` | Throws on duplicate keys | `IllegalStateException: Duplicate key` the first time production data has a duplicate | Always pass a merge function, or use `groupingBy` |
> | `toMap(k, v)` with a null value | Uses `HashMap.merge`, which rejects null values | `NullPointerException` deep in the collector | Filter nulls, or map them to `Optional`/sentinels |
> | `groupingBy(k)` | Returns a `HashMap` | Non-deterministic key order in JSON and reports | `groupingBy(k, LinkedHashMap::new, toList())` or `TreeMap::new` / `EnumMap` |
> | `toList()` (Collector) | Mutability unspecified | Callers start mutating results; a future JDK could break them | `Stream.toList()` (Java 16+) or `toUnmodifiableList()` |
> | `toSet()` | Returns a `HashSet` | Iteration order differs between runs and JDK versions | `toCollection(LinkedHashSet::new)` or `TreeSet::new` |
>
> ```java
> Map<String, Order> latestById = orders.stream()
>     .collect(Collectors.toMap(
>         Order::getId,
>         Function.identity(),
>         BinaryOperator.maxBy(Comparator.comparing(Order::getUpdatedAt)), // explicit conflict policy
>         LinkedHashMap::new));                                             // explicit map type and order
> ```

## 12.6 forEach, replaceAll, compute Methods

```java
// Map.forEach
Map<String, Integer> inventory = new HashMap<>();
inventory.forEach((product, count) -> 
    System.out.println(product + ": " + count));

// Map.replaceAll
inventory.replaceAll((product, count) -> count * 2); // Double all quantities

// Map.compute
inventory.compute("Widget", (key, val) -> (val == null) ? 1 : val + 1);

// Map.merge - frequency counting
Map<String, Integer> wordCount = new HashMap<>();
for (String word : words) {
    wordCount.merge(word, 1, Integer::sum); // Elegant frequency counter
}

// List.replaceAll (UnaryOperator)
List<String> names = new ArrayList<>(Arrays.asList("alice", "bob", "charlie"));
names.replaceAll(String::toUpperCase); // [ALICE, BOB, CHARLIE]

// List.sort (in-place)
names.sort(Comparator.naturalOrder());
names.sort(Comparator.reverseOrder());
names.sort(Comparator.comparing(String::length));
```

---

> **Architect's Note:** `merge(word, 1, Integer::sum)` is idiomatic but allocates boxed `Integer`s for counts above 127. That is irrelevant for typical request-sized data and significant in tight loops over millions of elements -- where a `HashMap<String, int[]>` holder, a `LongAdder` value, or a primitive map such as fastutil's `Object2IntOpenHashMap` with `addTo(key, 1)` avoids the churn. On a `ConcurrentHashMap`, `merge` and `compute` are atomic per key, so the same frequency-count code is thread-safe there -- but not on a plain `HashMap` shared between threads.

---

# Chapter 13: Design Patterns in the Collections Framework

## 13.1 Iterator Pattern

### What
Provides sequential access to elements of a collection without exposing its underlying representation.

### Implementation in JCF
```java
// Every Collection implements Iterable, which provides an Iterator
public interface Iterable<T> {
    Iterator<T> iterator();
}

public interface Iterator<E> {
    boolean hasNext();
    E next();
    default void remove() { throw new UnsupportedOperationException(); }
    default void forEachRemaining(Consumer<? super E> action) { ... }
}

// Each collection provides its own Iterator implementation:
// ArrayList → Itr (array-based traversal)
// LinkedList → ListItr (node-based traversal)
// HashSet → HashMap.KeyIterator (bucket traversal)
// TreeSet → TreeMap.KeyIterator (in-order traversal)
```

### Why This Pattern
- **Decouples** traversal from collection structure
- Client code works with any collection uniformly
- Multiple traversals can happen simultaneously
- `ListIterator` adds bidirectional traversal for Lists

## 13.2 Factory Pattern

### What
Factory methods create collection instances without specifying exact classes.

### Implementation in JCF
```java
// Static factory methods (Java 9+)
List<String> list = List.of("A", "B", "C");           // Returns immutable List
Set<String> set = Set.of("A", "B", "C");               // Returns immutable Set
Map<String, Integer> map = Map.of("A", 1, "B", 2);    // Returns immutable Map

// Collections utility factory methods
List<String> empty = Collections.emptyList();
List<String> single = Collections.singletonList("A");
List<String> nCopies = Collections.nCopies(10, "default");

// The actual implementation classes are HIDDEN
// List.of() may return List12 (1-2 elements) or ListN (3+ elements)
// These are package-private classes - client never sees them
```

### Why This Pattern
- Hides implementation details
- Can return optimized implementations based on input
- Allows implementation changes without breaking client code

## 13.3 Strategy Pattern

### What
Defines a family of algorithms, encapsulates each one, and makes them interchangeable.

### Implementation in JCF
```java
// Comparator is the Strategy:
List<Employee> employees = getEmployees();

// Strategy 1: Sort by name
employees.sort(Comparator.comparing(Employee::getName));

// Strategy 2: Sort by salary (descending)
employees.sort(Comparator.comparing(Employee::getSalary).reversed());

// Strategy 3: Complex multi-field sorting
employees.sort(
    Comparator.comparing(Employee::getDepartment)
              .thenComparing(Employee::getSalary, Comparator.reverseOrder())
              .thenComparing(Employee::getName)
);

// TreeSet/TreeMap use Comparator as strategy for ordering
TreeSet<Employee> sorted = new TreeSet<>(
    Comparator.comparing(Employee::getName)
);
```

### Why This Pattern
- Sorting algorithm is fixed, but comparison logic is pluggable
- Same sort method works with any ordering strategy

## 13.4 Adapter Pattern

### What
Converts the interface of a class into another interface clients expect. Allows incompatible interfaces to work together.

### Implementation in JCF
```java
// Arrays.asList() - Adapts Array to List
String[] array = {"A", "B", "C"};
List<String> list = Arrays.asList(array);
// Returns a fixed-size List backed by the array - an adapter!

// Collections.enumeration() - Adapts Iterator to Enumeration
List<String> list = new ArrayList<>();
Enumeration<String> enumeration = Collections.enumeration(list);

// Collections.list() - Adapts Enumeration to ArrayList
ArrayList<String> fromEnum = Collections.list(enumeration);

// Map views: keySet(), values(), entrySet()
// These are adapter views - they appear as Set/Collection but are backed by the Map
Map<String, Integer> map = new HashMap<>();
Set<String> keys = map.keySet();      // View adapter
Collection<Integer> values = map.values(); // View adapter
// Changes to the map are reflected in the views and vice versa
```

## 13.5 Decorator Pattern

### What
Attaches additional responsibilities to objects dynamically by wrapping them.

### Implementation in JCF
```java
// Unmodifiable wrappers - add read-only behavior
List<String> mutable = new ArrayList<>();
List<String> readOnly = Collections.unmodifiableList(mutable);
// readOnly wraps mutable, intercepting and blocking write operations

// Synchronized wrappers - add thread-safety behavior
List<String> syncList = Collections.synchronizedList(new ArrayList<>());
// syncList wraps the list, adding synchronized blocks to all methods

// Checked wrappers - add runtime type checking
List<String> checked = Collections.checkedList(new ArrayList<>(), String.class);
// Prevents raw-type insertion of wrong types at runtime
```

## 13.6 Template Method Pattern

### What
Defines the skeleton of an algorithm in a base class, allowing subclasses to override specific steps.

### Implementation in JCF
```java
// AbstractList provides template methods
// Concrete implementations only need to implement:
//   - get(int index) → for immutable list
//   - get(int index) + set() + add() + remove() → for mutable list
// All other methods (indexOf, contains, iterator, subList, etc.) 
// are implemented in terms of these primitive operations

public abstract class AbstractList<E> extends AbstractCollection<E> {
    // Template methods that use get():
    public int indexOf(Object o) {
        ListIterator<E> it = listIterator();
        while (it.hasNext()) {
            if (Objects.equals(it.next(), o)) return it.previousIndex();
        }
        return -1;
    }
}
```

### Deep Theory: Design Patterns Summary Table

| Pattern | JCF Implementation | Purpose |
|---|---|---|
| **Iterator** | `Iterator`, `ListIterator`, `Spliterator` | Traverse without exposing internals |
| **Factory** | `List.of()`, `Collections.emptyList()` | Hide implementation classes |
| **Strategy** | `Comparator` in `sort()`, `TreeSet`, `TreeMap` | Pluggable comparison algorithms |
| **Adapter** | `Arrays.asList()`, `Map.keySet()` | Convert between interfaces |
| **Decorator** | `unmodifiableList()`, `synchronizedList()` | Add behavior (read-only, thread-safe) |
| **Template Method** | `AbstractList`, `AbstractMap` | Skeleton + customizable steps |
| **Null Object** | `Collections.emptyList()`, `Collections.emptyMap()` | Safe empty returns instead of null |

**Architect Insight:** The largest design lesson from JCF is "program to the interface". Every method signature should accept `List`, `Set`, `Map` -- never `ArrayList`, `HashSet`, `HashMap`. This allows swapping implementations without changing client code.

### Interview Questions for Chapters 12-13

**Q: What is the difference between stream().forEach() and collection.forEach()?**
A: `collection.forEach()` iterates directly and may be slightly faster (no stream pipeline overhead). `stream().forEach()` creates a stream pipeline with potential lazy evaluation. `parallelStream().forEach()` order is non-deterministic. For side effects, use `collection.forEach()`. For transformation chains, use streams.

**Q: Name three design patterns used in the Collections Framework and give examples.**
A: 1) **Iterator** -- `list.iterator()` decouples traversal from data structure. 2) **Decorator** -- `Collections.unmodifiableList()` wraps a list to add read-only behavior. 3) **Strategy** -- `Comparator` passed to `TreeSet`, `Collections.sort()` for pluggable ordering.

---

# Chapter 14: Build It Yourself — Product Inventory Manager

> **Goal:** Build a complete Spring Boot Product Inventory Manager that demonstrates all major collection types in a real application.

## Concept Overview

Before writing code, understand what we are building and why each collection type matters:

| Component | Collection Used | Why This Collection |
|---|---|---|
| Product catalog | `ArrayList<Product>` | Ordered list with fast random access for browsing |
| Unique categories | `HashSet<String>` | Automatically prevents duplicate category names |
| Product lookup cache | `HashMap<String, Product>` | O(1) lookup by product SKU — instant cache retrieval |
| Price-sorted products | `TreeMap<BigDecimal, List<Product>>` | Automatically sorted by price for range queries |
| Processing queue | `PriorityQueue<RestockRequest>` | Processes urgent restocks first based on priority |
| LRU cache | `LinkedHashMap` | Access-order tracking for evicting least-recently-used items |

---

## Step 1: Create the Spring Boot Project

**Concept:** Spring Initializr generates a Maven/Gradle project with all necessary dependencies pre-configured.

```bash
# Using Spring Initializr CLI or https://start.spring.io
# Dependencies: Spring Web, Spring Data JPA, H2 Database, Lombok
```

**What each dependency does:**
- `Spring Web` → REST controllers (`@RestController`, `@GetMapping`)
- `Spring Data JPA` → Database access via repositories
- `H2` → In-memory database for development (no setup needed)
- `Lombok` → Reduces boilerplate (`@Data`, `@Builder`, `@AllArgsConstructor`)

---

## Step 2: Define the Product Entity

**Concept:** An entity is a Java class that maps to a database table. Each field maps to a column.

```java
// src/main/java/com/app/entity/Product.java
@Entity                                    // Marks this class as a JPA entity (database table)
@Table(name = "products")                  // Maps to "products" table
@Data                                      // Lombok: generates getters, setters, toString, equals, hashCode
@NoArgsConstructor                         // JPA requires a no-arg constructor
@AllArgsConstructor
@Builder
public class Product implements Comparable<Product> {

    @Id                                    // Primary key
    @GeneratedValue(strategy = GenerationType.IDENTITY)  // Auto-increment
    private Long id;

    @Column(nullable = false, unique = true)  // SKU must be unique, not null
    private String sku;

    @Column(nullable = false)
    private String name;

    private String category;

    @Column(precision = 10, scale = 2)     // Decimal with 2 decimal places
    private BigDecimal price;

    private int stockQuantity;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist                            // Called automatically before INSERT
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    @Override
    public int compareTo(Product other) {  // Natural ordering by name (for TreeSet/TreeMap)
        return this.name.compareTo(other.name);
    }
}
```

**Key Takeaways:**
- `@Entity` + `@Table` → maps Java class to database table
- `@Id` + `@GeneratedValue` → auto-generated primary key
- `@PrePersist` → lifecycle callback, runs before save
- `Comparable<Product>` → enables natural ordering in sorted collections

---

## Step 3: Build the Inventory Service (Using ALL Collection Types)

**Concept:** The service layer contains business logic. Here we use different collections for different data access patterns.

```java
// src/main/java/com/app/service/InventoryService.java
@Service
public class InventoryService {

    // ─── Collection 1: ArrayList ───
    // WHY ArrayList: We need an ordered list for product catalog browsing.
    // ArrayList gives O(1) random access, ideal for paginated API responses.
    private final List<Product> catalogCache = new ArrayList<>();

    // ─── Collection 2: HashSet ───
    // WHY HashSet: Categories must be unique. HashSet automatically rejects
    // duplicates and provides O(1) lookup for "does this category exist?"
    private final Set<String> categories = new HashSet<>();

    // ─── Collection 3: HashMap ───
    // WHY HashMap: We need instant O(1) product lookup by SKU.
    // This is our in-memory cache — avoids hitting the database for every request.
    private final Map<String, Product> skuCache = new ConcurrentHashMap<>();

    // ─── Collection 4: TreeMap ───
    // WHY TreeMap: Keys are automatically sorted. We can do range queries like
    // "find all products between $10 and $50" using subMap() in O(log n).
    private final TreeMap<BigDecimal, List<Product>> priceIndex = new TreeMap<>();

    // ─── Collection 5: PriorityQueue ───
    // WHY PriorityQueue: Restock requests must be processed by urgency.
    // PriorityQueue always gives us the highest-priority request first.
    private final PriorityQueue<RestockRequest> restockQueue = new PriorityQueue<>(
        Comparator.comparing(RestockRequest::getPriority)     // Sort by priority (1=highest)
                  .thenComparing(RestockRequest::getRequestedAt)  // Then by time (oldest first)
    );

    // ─── Collection 6: LinkedHashMap (LRU Cache) ───
    // WHY LinkedHashMap with accessOrder=true: Tracks access order.
    // removeEldestEntry removes the least-recently-used item when cache is full.
    private final Map<String, Product> lruCache = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Product> eldest) {
            return size() > 100;  // Keep only 100 most recently accessed products
        }
    };

    @Autowired
    private ProductRepository productRepository;

    // ─── Method using ArrayList + HashSet ───
    public void refreshCatalog() {
        List<Product> allProducts = productRepository.findAll();

        catalogCache.clear();
        catalogCache.addAll(allProducts);                     // ArrayList: ordered catalog

        categories.clear();
        allProducts.forEach(p -> categories.add(p.getCategory()));  // HashSet: unique categories
    }

    // ─── Method using HashMap (O(1) lookup) ───
    public Product findBySku(String sku) {
        // Step 1: Check the cache first (O(1) lookup)
        Product cached = skuCache.get(sku);
        if (cached != null) return cached;

        // Step 2: Cache miss → load from database
        Product product = productRepository.findBySku(sku)
            .orElseThrow(() -> new ProductNotFoundException(sku));

        // Step 3: Store in cache for future lookups
        skuCache.put(sku, product);
        return product;
    }

    // ─── Method using TreeMap (range queries) ───
    public List<Product> findByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        // subMap returns all entries where key >= minPrice AND key <= maxPrice
        // This is O(log n) to find the range, then O(k) to iterate results
        return priceIndex.subMap(minPrice, true, maxPrice, true)
            .values()
            .stream()
            .flatMap(Collection::stream)    // Flatten List<List<Product>> to List<Product>
            .collect(Collectors.toList());
    }

    // ─── Method using PriorityQueue ───
    public void submitRestockRequest(String sku, int quantity, int priority) {
        RestockRequest request = new RestockRequest(sku, quantity, priority, Instant.now());
        restockQueue.offer(request);   // offer() adds to the correct position by priority
    }

    public RestockRequest processNextRestock() {
        return restockQueue.poll();    // poll() returns and removes the highest-priority request
    }

    // ─── Method using Collectors.groupingBy (Java 8 Streams + Map) ───
    public Map<String, Long> getProductCountByCategory() {
        return catalogCache.stream()
            .collect(Collectors.groupingBy(
                Product::getCategory,    // Group by category name
                Collectors.counting()    // Count products in each category
            ));
    }

    // ─── Method using Comparator (sorting strategies) ───
    public List<Product> getProductsSorted(String sortBy) {
        Comparator<Product> comparator = switch (sortBy) {
            case "price-asc"  -> Comparator.comparing(Product::getPrice);
            case "price-desc" -> Comparator.comparing(Product::getPrice).reversed();
            case "name"       -> Comparator.comparing(Product::getName);
            case "stock"      -> Comparator.comparing(Product::getStockQuantity).reversed();
            default           -> Comparator.comparing(Product::getId);
        };

        return catalogCache.stream()
            .sorted(comparator)
            .collect(Collectors.toList());
    }
}
```

---

## Step 4: Create the REST Controller

**Concept:** The controller maps HTTP requests to service methods. Each endpoint returns data as JSON.

```java
// src/main/java/com/app/controller/InventoryController.java
@RestController                                   // Marks class as REST API controller
@RequestMapping("/api/inventory")                 // Base URL for all endpoints
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/products")                      // GET /api/inventory/products?sortBy=price-asc
    public List<Product> getProducts(@RequestParam(defaultValue = "name") String sortBy) {
        return inventoryService.getProductsSorted(sortBy);
    }

    @GetMapping("/products/{sku}")                // GET /api/inventory/products/SKU-001
    public Product getProduct(@PathVariable String sku) {
        return inventoryService.findBySku(sku);
    }

    @GetMapping("/products/price-range")          // GET /api/inventory/products/price-range?min=10&max=50
    public List<Product> getByPriceRange(
            @RequestParam BigDecimal min,
            @RequestParam BigDecimal max) {
        return inventoryService.findByPriceRange(min, max);
    }

    @GetMapping("/categories/stats")              // GET /api/inventory/categories/stats
    public Map<String, Long> getCategoryStats() {
        return inventoryService.getProductCountByCategory();
    }

    @PostMapping("/restock")                      // POST /api/inventory/restock
    public ResponseEntity<String> requestRestock(@RequestBody RestockRequest request) {
        inventoryService.submitRestockRequest(
            request.getSku(), request.getQuantity(), request.getPriority());
        return ResponseEntity.accepted().body("Restock request queued");
    }
}
```

---

## Step 5: Run and Test

**Concept:** With H2 in-memory database, the application runs without any external database setup.

```yaml
# src/main/resources/application.yml
spring:
  datasource:
    url: jdbc:h2:mem:inventorydb      # In-memory database — data resets on restart
    driver-class-name: org.h2.Driver
  jpa:
    hibernate:
      ddl-auto: create-drop           # Create tables on start, drop on shutdown
    show-sql: true                     # See SQL queries in console
  h2:
    console:
      enabled: true                    # Access H2 console at /h2-console
```

```bash
# Run the application
mvn spring-boot:run

# Test the endpoints
curl http://localhost:8080/api/inventory/products?sortBy=price-asc
curl http://localhost:8080/api/inventory/products/SKU-001
curl http://localhost:8080/api/inventory/products/price-range?min=10&max=50
curl http://localhost:8080/api/inventory/categories/stats
```

---

## Key Takeaways — Which Collection When

| Need | Use | Why |
|---|---|---|
| Ordered list, random access | `ArrayList` | O(1) get by index, dynamic size |
| Unique elements | `HashSet` | O(1) add/contains, auto-dedup |
| Key-value lookup | `HashMap` | O(1) put/get by key |
| Sorted keys, range queries | `TreeMap` | O(log n) with subMap/floorKey |
| Priority processing | `PriorityQueue` | Always gives highest priority first |
| Insertion-order tracking | `LinkedHashMap` | Preserves order, supports LRU |
| Thread-safe map | `ConcurrentHashMap` | Lock-free reads, per-bucket locking |

### Taking the Inventory Manager to Production

The project above deliberately keeps everything in memory to showcase each collection. Before shipping something similar, an architect would require:

| Area | Change | Where covered |
|---|---|---|
| Thread safety | Every collection field in a Spring singleton must be concurrent, immutable, or guarded | Chapter 21 |
| Bounds | LRU and lookup caches become bounded Caffeine caches with metrics | Chapter 20 |
| Persistence | The database is the source of truth; in-memory structures are derived, rebuildable views | Chapter 19 |
| Reads | Catalog endpoints paginate and cap page size | Chapter 19.5 |
| Priority queue | Restock requests go to a durable queue or table, not a `PriorityQueue` lost on restart | Chapter 10.5 note |
| Sizing | Memory budget computed for the expected catalog size | Chapter 15.6 |
| Observability | Cache hit rate, queue depth and collection sizes exported via Micrometer | Chapters 20 and 24 |

---
