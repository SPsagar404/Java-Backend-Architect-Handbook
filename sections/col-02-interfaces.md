
# Chapter 2: Core Interfaces Deep Dive

## 2.1 Iterable\<E\> Interface

### What
`Iterable<E>` is the **root interface** of the entire collection hierarchy. It is defined in the `java.lang` package (not `java.util`). Any class implementing `Iterable` can be used with the **enhanced for-each loop**.

### Why
It provides a standard way to iterate over elements without exposing the internal structure of the collection. It decouples the traversal logic from the collection implementation.

### When
Use `Iterable` whenever you want your custom class to support the for-each loop and stream operations.

### Where (Enterprise Usage)
```java
// Custom paginated result that is Iterable
public class PaginatedResult<T> implements Iterable<T> {
    private final List<T> items;
    private final int totalPages;
    private final int currentPage;
    
    public PaginatedResult(List<T> items, int totalPages, int currentPage) {
        this.items = items;
        this.totalPages = totalPages;
        this.currentPage = currentPage;
    }
    
    @Override
    public Iterator<T> iterator() {
        return items.iterator();
    }
    
    // Java 8: forEach with Consumer
    @Override
    public void forEach(Consumer<? super T> action) {
        items.forEach(action);
    }
    
    // Java 8: spliterator for parallel streams
    @Override
    public Spliterator<T> spliterator() {
        return items.spliterator();
    }
}

// Usage in controller
PaginatedResult<OrderDTO> result = orderService.getOrders(page, size);
for (OrderDTO order : result) {  // Works because of Iterable
    log.info("Order: {}", order.getId());
}
```

### How It Works Internally
The `Iterable` interface has three methods:
```java
public interface Iterable<T> {
    Iterator<T> iterator();                          // Required
    default void forEach(Consumer<? super T> action) { }  // Java 8
    default Spliterator<T> spliterator() { }              // Java 8
}
```

When the compiler encounters a for-each loop:
```java
for (String s : collection) { ... }
```
It transforms it into:
```java
Iterator<String> it = collection.iterator();
while (it.hasNext()) {
    String s = it.next();
    ...
}
```

### Deep Theory: Spliterator and Parallel Processing

Java 8 added `spliterator()` to enable parallel streams. A Spliterator can split a collection into chunks for concurrent processing:

```java
// How parallelStream() works internally:
// 1. collection.spliterator() creates the root Spliterator
// 2. ForkJoinPool calls trySplit() to divide data
// 3. Each partition is processed by a separate thread
// 4. Results are combined

// Custom Spliterator characteristics affect performance:
// ORDERED -- elements have a defined encounter order (List)
// DISTINCT -- no two elements are equal (Set)
// SORTED -- elements are in sorted order (TreeSet)
// SIZED -- exact size is known (ArrayList)
// NONNULL -- source guarantees no nulls
```

**Production Tip:** `ArrayList.spliterator()` supports efficient splitting (divides array in half). `LinkedList.spliterator()` splits poorly (must traverse to find midpoint). This is why parallel streams on `ArrayList` are 2-5x faster than on `LinkedList`.

> **Architect's Note:** In a server, `parallelStream()` runs on the JVM-wide `ForkJoinPool.commonPool()`, which by default has (available processors - 1) threads and is shared by every request, every library and every `CompletableFuture.supplyAsync` without an explicit executor. One request doing blocking I/O inside a parallel stream can starve all the others. In containers, "available processors" is derived from the CPU limit, so a pod limited to 2 CPUs gets a common pool of 1 thread. Use parallel streams only for CPU-bound work on large, well-splitting sources (arrays, `ArrayList`, `HashMap` key sets), never for I/O, and measure the gain (Chapter 23).

---

## 2.2 Collection\<E\> Interface

### What
`Collection<E>` is the **root interface** for most collection types (except `Map`). It extends `Iterable<E>` and defines the basic operations that all collections support.

### Why
It provides a **uniform API** for adding, removing, checking, and iterating over elements regardless of the underlying data structure.

### Key Methods
```java
public interface Collection<E> extends Iterable<E> {
    // Query Operations
    int size();
    boolean isEmpty();
    boolean contains(Object o);
    Iterator<E> iterator();
    Object[] toArray();
    <T> T[] toArray(T[] a);
    
    // Modification Operations
    boolean add(E e);
    boolean remove(Object o);
    
    // Bulk Operations
    boolean containsAll(Collection<?> c);
    boolean addAll(Collection<? extends E> c);
    boolean removeAll(Collection<?> c);
    boolean retainAll(Collection<?> c);
    void clear();
    
    // Java 8+ Methods
    default boolean removeIf(Predicate<? super E> filter) { }
    default Stream<E> stream() { }
    default Stream<E> parallelStream() { }
}
```

### Enterprise Example
```java
@Service
public class NotificationService {
    
    public void sendBulkNotifications(Collection<User> users, String message) {
        // Works with ANY Collection - List, Set, Queue, etc.
        users.stream()
             .filter(User::isActive)
             .forEach(user -> sendNotification(user, message));
    }
    
    public void removeInactiveUsers(Collection<User> users) {
        // Java 8 removeIf
        users.removeIf(user -> !user.isActive());
    }
}
```

> **Production Insight:** A method that accepts `Collection<User>` and calls `removeIf()` silently mutates the caller's data. If the caller passed `List.of(...)` or `Stream.toList()` it fails at runtime with `UnsupportedOperationException`; if the caller passed a Hibernate-managed collection (`PersistentBag`, `PersistentSet`) it can schedule orphan deletes at flush time. Treat incoming collections as read-only and return a new collection instead of mutating parameters.

### Deep Theory: The UnsupportedOperationException Contract

The Collection interface includes methods like `add()`, `remove()`, `clear()`, but NOT all implementations support them. Immutable collections throw `UnsupportedOperationException`:

```java
List<String> immutable = List.of("A", "B", "C");
immutable.add("D"); // UnsupportedOperationException!

// This is the "optional operation" pattern in JCF
// The interface declares the method, but Javadoc marks it as optional
// Implementation decides whether to support it
```

**Why this design?** To avoid an explosion of sub-interfaces (ReadableCollection, WritableCollection, etc.). This is a trade-off: compile-time type safety is sacrificed for interface simplicity.

> **Production Insight:** Because mutability is not visible in the type, it becomes a hidden part of every API contract. A classic outage: a shared library changes a method from returning `new ArrayList<>(...)` to `List.of(...)`; every caller that did `result.add(...)` now throws `UnsupportedOperationException` -- at runtime, in production, with no compile error. Two rules prevent this: (1) document in Javadoc whether a returned collection is modifiable, and (2) if you need to mutate something you did not create, copy it first: `List<Item> mine = new ArrayList<>(received);`. See Chapter 18 for the full unmodifiable spectrum.

> **Production Insight:** The "optional operation" contract is where refactors break. Replacing `.collect(Collectors.toList())` with Java 16's `.toList()` looks harmless, but the result becomes unmodifiable and any downstream `add()`/`sort()` now fails at runtime, not compile time. The immutable factories also reject nulls aggressively: `List.of("a").contains(null)` throws `NullPointerException`.

| Factory / wrapper | Mutable? | Nulls allowed? | Copy or view? |
|---|---|---|---|
| `new ArrayList<>(src)` | Yes | Yes | Copy |
| `Collectors.toList()` | Yes (unspecified, ArrayList today) | Yes | Copy |
| `Stream.toList()` (16+) | No | Yes | Copy |
| `List.of()` / `List.copyOf()` | No | No (NPE on create and on `contains(null)`) | Copy |
| `Collections.unmodifiableList()` | No | Yes | View (sees source changes) |
| `Arrays.asList()` | `set()` only | Yes | View over the array |

### Interview Question for Chapter 2

**Q: Why does Map not extend Collection?**
A: Because Map stores key-value pairs, not individual elements. The `add(E e)` method of Collection doesn't make sense for maps (what would you add -- a key? a value? both?). Maps have their own hierarchy with `put(K, V)`, `get(K)`, `entrySet()`, etc.

---

## 2.3 List\<E\> Interface

### What
`List<E>` is an **ordered collection** (also known as a **sequence**) that allows **duplicate elements** and provides **positional (index-based) access**.

### Why
When you need to maintain insertion order and access elements by their position. Lists are the most commonly used collection type in enterprise applications.

### When to Use
- Maintaining ordered data (e.g., list of orders by date)
- When duplicates are allowed
- When you need index-based access
- REST API response payloads (most common return type)

### Where (Enterprise Usage)
```java
// REST API - Most common usage
@GetMapping("/api/products")
public ResponseEntity<List<ProductDTO>> getProducts(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
    
    List<ProductDTO> products = productService.findAll(page, size);
    return ResponseEntity.ok(products);
}

// Service Layer - Business Logic
@Service
public class OrderService {
    
    public List<OrderDTO> getOrdersByCustomer(Long customerId) {
        List<Order> orders = orderRepository.findByCustomerId(customerId);
        return orders.stream()
                     .map(this::toDTO)
                     .sorted(Comparator.comparing(OrderDTO::getCreatedAt).reversed())
                     .collect(Collectors.toList());
    }
}
```

> **Architect's Note:** Every `List` returned from a REST endpoint is a memory and latency liability proportional to its size. Validate `size` with `@Max` (or rely on Spring Data's `spring.data.web.pageable.max-page-size`, default 2000), and never expose repository methods like `findByCustomerId()` that return an unbounded `List` for a key that can grow without limit. A single "customer with 400k orders" will turn into a multi-hundred-MB JSON response, a long GC pause, and a timeout at the gateway.

```java
@Validated
@RestController
public class ProductController {
    @GetMapping("/api/products")
    public List<ProductDTO> getProducts(@RequestParam(defaultValue = "0") @Min(0) int page,
                                        @RequestParam(defaultValue = "20") @Max(200) int size) {
        return productService.findAll(page, size); // hard ceiling on response size
    }
}
```

### Key Methods Unique to List
```java
// Positional access
E get(int index);
E set(int index, E element);
void add(int index, E element);
E remove(int index);

// Search
int indexOf(Object o);
int lastIndexOf(Object o);

// Range view
List<E> subList(int fromIndex, int toIndex);

// List Iterator (bidirectional)
ListIterator<E> listIterator();
ListIterator<E> listIterator(int index);

// Java 9+ Factory Methods
List<String> immutable = List.of("A", "B", "C");
List<String> copy = List.copyOf(existingList);

// Java 10+
List<String> unmodifiable = List.copyOf(mutableList);
```

### Deep Theory: The subList() Trap

`subList()` returns a VIEW of the original list, not a copy. This is both powerful and dangerous:

```java
List<String> original = new ArrayList<>(List.of("A", "B", "C", "D", "E"));
List<String> sub = original.subList(1, 4); // [B, C, D] -- VIEW, not copy

sub.set(0, "X"); // original is now [A, X, C, D, E]
original.add("F"); // DANGER: structurally modifying original
sub.get(0); // ConcurrentModificationException! subList is invalidated

// SAFE pattern: copy the subList if you need independence
List<String> safeSub = new ArrayList<>(original.subList(1, 4));
```

**Production Scenario:** A developer returned `list.subList(0, 10)` from a service method. The caller stored it. Later, the original list was cleared. The subList now threw CME on every access, causing intermittent 500 errors.

> **Architect's Note:** `subList` also causes a quieter failure: **memory retention**. A view holds a reference to its parent, so caching "the top 10" via `bigList.subList(0, 10)` keeps the entire million-element parent list alive for as long as the cache entry lives. Heap dumps show a huge `ArrayList` retained by a tiny `SubList`. Any view (`subList`, `keySet()`, `values()`, `entrySet()`, `Collections.unmodifiableXxx`) that outlives the method that created it should be copied: `List.copyOf(bigList.subList(0, 10))`.

---

## 2.4 Set\<E\> Interface

### What
`Set<E>` is a collection that contains **no duplicate elements**. It models the mathematical set abstraction.

### Why
When you need to enforce uniqueness of elements. Sets use `equals()` and `hashCode()` to determine element equality.

### When to Use
- Removing duplicates from data
- Membership testing (contains check)
- Set operations (union, intersection, difference)
- Storing unique identifiers (user IDs, session tokens)

### Where (Enterprise Usage)
```java
@Service
public class PermissionService {
    
    // Using Set to enforce unique permissions
    public Set<String> getUserPermissions(Long userId) {
        Set<String> permissions = new HashSet<>();
        
        // Role-based permissions
        Set<Role> roles = roleRepository.findByUserId(userId);
        for (Role role : roles) {
            permissions.addAll(role.getPermissions());
        }
        
        // Direct permissions
        permissions.addAll(permissionRepository.findByUserId(userId));
        
        return Collections.unmodifiableSet(permissions);
    }
    
    // Set operations for access control
    public boolean hasAccess(Long userId, Set<String> requiredPermissions) {
        Set<String> userPermissions = getUserPermissions(userId);
        return userPermissions.containsAll(requiredPermissions);
    }
}

// Deduplication in data processing
@Service
public class DataImportService {
    
    public ImportResult importCustomers(List<CustomerDTO> rawData) {
        Set<String> processedEmails = new HashSet<>();
        List<CustomerDTO> uniqueCustomers = new ArrayList<>();
        List<CustomerDTO> duplicates = new ArrayList<>();
        
        for (CustomerDTO customer : rawData) {
            if (processedEmails.add(customer.getEmail().toLowerCase())) {
                uniqueCustomers.add(customer);
            } else {
                duplicates.add(customer);
            }
        }
        
        return new ImportResult(uniqueCustomers, duplicates);
    }
}
```

> **Production Insight:** Two subtle issues in deduplication code like `DataImportService`: (1) `toLowerCase()` without an argument uses the JVM default locale -- on a server with a Turkish locale, `"TITLE@X.COM".toLowerCase()` produces a dotless `i` and two "identical" emails no longer match; use `toLowerCase(Locale.ROOT)`. (2) An in-memory `Set` only deduplicates within one invocation on one pod. Across retries, restarts, and replicas, uniqueness must be enforced by a database unique constraint or an idempotency-key store -- the `Set` is an optimization, not the guarantee.

```java
String normalized = customer.getEmail().trim().toLowerCase(Locale.ROOT);
if (processedEmails.add(normalized)) { ... }
// plus, in the schema: CREATE UNIQUE INDEX ux_customer_email ON customer (lower(email));
```

### Sub-interfaces
- **SortedSet\<E\>**: Elements maintained in sorted order. Provides `first()`, `last()`, `headSet()`, `tailSet()`, `subSet()`.
- **NavigableSet\<E\>** (Java 6+): Extends SortedSet with navigation methods: `lower()`, `floor()`, `ceiling()`, `higher()`, `pollFirst()`, `pollLast()`.

### Deep Theory: Set Algebra in Production

Sets support mathematical set operations that are tremendously useful:

```java
// UNION: combine two sets
Set<String> union = new HashSet<>(setA);
union.addAll(setB);

// INTERSECTION: common elements
Set<String> intersection = new HashSet<>(setA);
intersection.retainAll(setB);

// DIFFERENCE: elements in A but not in B
Set<String> difference = new HashSet<>(setA);
difference.removeAll(setB);

// SYMMETRIC DIFFERENCE: elements in A or B but not both
Set<String> symDiff = new HashSet<>(setA);
symDiff.addAll(setB);
Set<String> common = new HashSet<>(setA);
common.retainAll(setB);
symDiff.removeAll(common);
```

**Real-World Use Case:** In a permissions system, you compute which permissions were added/removed when a role changes:
```java
Set<String> oldPerms = getPermissions(role, oldVersion);
Set<String> newPerms = getPermissions(role, newVersion);
Set<String> added = new HashSet<>(newPerms);   added.removeAll(oldPerms);
Set<String> removed = new HashSet<>(oldPerms); removed.removeAll(newPerms);
auditLog.record(role, added, removed);
```

> **Production Insight:** Bulk set operations have a hidden performance trap. `AbstractSet.removeAll(c)` chooses its strategy by size: when the set is not larger than `c`, it iterates the set and calls `c.contains(e)` for each element. If `c` is a `List`, each `contains` is O(m), so the operation degrades to O(n x m) -- seconds instead of milliseconds for collections of ~100K elements. `retainAll` always calls `c.contains`. Always pass a `Set` as the argument: `set.removeAll(new HashSet<>(list))`. For very large id sets (millions), push the set algebra into the database (`EXCEPT`, anti-joins) or use compressed bitmaps such as RoaringBitmap (Chapter 22).

---

## 2.5 Queue\<E\> Interface

### What
`Queue<E>` is a collection designed for holding elements **prior to processing**, typically in **FIFO (First-In, First-Out)** order.

### Why
When you need to process elements in a specific order, typically the order in which they arrive.

### When to Use
- Task scheduling and job queues
- Message processing in microservices
- BFS (Breadth-First Search) algorithms
- Rate limiting and throttling
- Producer-consumer patterns

### Key Methods
```java
public interface Queue<E> extends Collection<E> {
    // Throws exception on failure
    boolean add(E e);      // Inserts element
    E remove();            // Removes and returns head
    E element();           // Returns head without removing
    
    // Returns special value on failure
    boolean offer(E e);    // Inserts element, returns false if full
    E poll();              // Removes and returns head, returns null if empty
    E peek();              // Returns head without removing, returns null if empty
}
```

| Operation | Throws Exception | Returns Special Value |
|---|---|---|
| Insert | `add(e)` | `offer(e)` |
| Remove | `remove()` | `poll()` |
| Examine | `element()` | `peek()` |

### Enterprise Usage
```java
@Service
public class EmailQueueService {
    private final Queue<EmailRequest> emailQueue = new LinkedList<>();
    
    public void queueEmail(EmailRequest request) {
        emailQueue.offer(request);
        log.info("Email queued. Queue size: {}", emailQueue.size());
    }
    
    @Scheduled(fixedRate = 1000)
    public void processEmails() {
        EmailRequest request;
        int batchSize = 10;
        int processed = 0;
        
        while (processed < batchSize && (request = emailQueue.poll()) != null) {
            try {
                emailSender.send(request);
                processed++;
            } catch (Exception e) {
                emailQueue.offer(request); // Re-queue on failure
                log.error("Failed to send email", e);
            }
        }
    }
}
```

> **Architect's Note:** `EmailQueueService` is a teaching example, not a production design. It has three defects that surface under real load: (1) `LinkedList` is accessed by HTTP threads (`offer`) and the scheduler thread (`poll`) with no synchronization, so elements are lost or the list is corrupted; (2) the queue lives on the heap, so every redeploy or pod eviction drops pending emails; (3) re-queuing on failure with no retry limit turns one poison message into an infinite loop and the unbounded queue grows until `OutOfMemoryError`. In-process, use a bounded `BlockingQueue` with a retry counter; across restarts, use a durable broker (Kafka, RabbitMQ, SQS) with a dead-letter queue.

```java
private final BlockingQueue<EmailRequest> queue = new ArrayBlockingQueue<>(10_000);

public boolean queueEmail(EmailRequest r) {
    return queue.offer(r); // false = back-pressure: return 429/503, do not block the request thread
}
```

---

---

## 2.6 Deque\<E\> Interface

### What
`Deque<E>` (Double-Ended Queue, pronounced "deck") is a linear collection that supports element insertion and removal at **both ends**.

### Why
It can be used as both a **Queue (FIFO)** and a **Stack (LIFO)**, making it more versatile than either alone. Java recommends `Deque` over the legacy `Stack` class.

### When to Use
- When you need both stack and queue behavior
- Undo/redo functionality
- Sliding window algorithms
- Browser history (back/forward)

> **Production Insight:** `ConfigurationService.updateConfig()` writes the cache before the database. If `save()` fails, this pod serves a value that was never persisted; and in a 6-replica deployment, the other 5 pods never see the change at all. Persist first, then publish an invalidation (Spring Cloud Bus, Redis pub/sub, or a short TTL) so every instance converges. Likewise, `ReportService` pulls the whole `orders` table into heap to count it -- a `GROUP BY` query returns the same `Map<String, Long>` with a few KB of traffic instead of the full table.

### Key Methods
```java
// First Element (Head)               // Last Element (Tail)
addFirst(e) / offerFirst(e)           addLast(e) / offerLast(e)
removeFirst() / pollFirst()           removeLast() / pollLast()
getFirst() / peekFirst()              getLast() / peekLast()

// Stack operations (LIFO)
push(e)    // equivalent to addFirst(e)
pop()      // equivalent to removeFirst()
peek()     // equivalent to peekFirst()

// Queue operations (FIFO)
offer(e)   // equivalent to offerLast(e)
poll()     // equivalent to pollFirst()
peek()     // equivalent to peekFirst()
```

### Deep Theory: Why ArrayDeque is Faster Than LinkedList

```
Benchmark Results (JMH, 1M operations):
  ArrayDeque.offer():   ~12 ns/op
  LinkedList.offer():   ~35 ns/op  (3x slower)
  
  ArrayDeque.poll():    ~8 ns/op
  LinkedList.poll():    ~25 ns/op  (3x slower)

Reasons:
1. CPU Cache Locality: ArrayDeque stores elements in contiguous array
   → CPU prefetcher loads adjacent elements into L1 cache
   LinkedList nodes are scattered across heap → cache misses

2. Memory Overhead: ArrayDeque has zero per-element overhead
   LinkedList creates a Node object (48 bytes) per element

3. GC Pressure: ArrayDeque creates no garbage on poll()
   LinkedList creates garbage Node objects for GC to collect
```

**Rule:** Always use `ArrayDeque` instead of `LinkedList` for Stack/Queue behavior. The only exception is when you need null elements (ArrayDeque forbids nulls).

> **Production Insight:** `ArrayDeque` grows by doubling but never shrinks. A deque used as a work buffer that briefly held 2M elements during a traffic spike keeps a 2M-slot array (about 8 MB with compressed oops) for the rest of the JVM's life. For long-lived buffers with bursty load, either bound the size or replace the instance after the burst drains.

### Enterprise Usage
```java
@Service
public class AuditTrailService {
    // Keep last 1000 audit events using Deque
    private final Deque<AuditEvent> recentEvents = new ArrayDeque<>();
    private static final int MAX_SIZE = 1000;
    
    public void recordEvent(AuditEvent event) {
        recentEvents.addFirst(event); // Most recent at head
        if (recentEvents.size() > MAX_SIZE) {
            recentEvents.removeLast(); // Remove oldest
        }
    }
    
    public List<AuditEvent> getRecentEvents(int count) {
        return recentEvents.stream()
                          .limit(count)
                          .collect(Collectors.toList());
    }
}
```

> **Architect's Note:** `AuditTrailService` is a Spring singleton shared by all request threads, and `ArrayDeque` is not thread-safe -- concurrent `addFirst()`/`removeLast()` calls corrupt `head`/`tail`. Do not "fix" it with `ConcurrentLinkedDeque` either: its `size()` is O(n) and not atomic with the add, so the size check becomes both slow and racy. A bounded `LinkedBlockingDeque(1000)` (drop the oldest when `offerFirst()` returns false) or a `synchronized` wrapper around the `ArrayDeque` is the correct choice for a bounded in-memory history.

---

---

## 2.7 Map\<K,V\> Interface

### What
`Map<K,V>` is an object that maps **keys to values**. A map cannot contain duplicate keys; each key maps to at most one value. **Map does NOT extend Collection.**

### Why
Maps provide the most efficient way to associate keys with values, enabling O(1) average-case lookup in hash-based implementations.

### When to Use
- Key-value associations (caching, configuration)
- Counting/frequency analysis
- Grouping data by a key
- Database-like lookups in memory

### Where (Enterprise Usage)
```java
@Service
public class ConfigurationService {
    private final Map<String, String> configCache = new ConcurrentHashMap<>();
    
    @PostConstruct
    public void loadConfig() {
        // Load all configs into memory Map
        configRepository.findAll()
            .forEach(c -> configCache.put(c.getKey(), c.getValue()));
    }
    
    public String getConfig(String key) {
        return configCache.getOrDefault(key, "default");
    }
    
    public void updateConfig(String key, String value) {
        configCache.put(key, value);
        configRepository.save(new ConfigEntity(key, value));
    }
}

// Grouping with Map
@Service
public class ReportService {
    
    public Map<String, List<Order>> getOrdersByStatus() {
        List<Order> allOrders = orderRepository.findAll();
        return allOrders.stream()
                       .collect(Collectors.groupingBy(
                           order -> order.getStatus().name()
                       ));
    }
    
    public Map<String, Long> getOrderCountByCity() {
        return orderRepository.findAll().stream()
                .collect(Collectors.groupingBy(
                    Order::getCity,
                    Collectors.counting()
                ));
    }
}
```

### Key Methods
```java
// Basic operations
V put(K key, V value);
V get(Object key);
V remove(Object key);
boolean containsKey(Object key);
boolean containsValue(Object value);
int size();

// Bulk operations
void putAll(Map<? extends K, ? extends V> m);
void clear();

// Collection views
Set<K> keySet();
Collection<V> values();
Set<Map.Entry<K,V>> entrySet();

// Java 8+ Methods
V getOrDefault(Object key, V defaultValue);
V putIfAbsent(K key, V value);
V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction);
V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction);
V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction);
V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction);
void forEach(BiConsumer<? super K, ? super V> action);
void replaceAll(BiFunction<? super K, ? super V, ? extends V> function);

// Java 9+ Factory Methods
Map<String, Integer> immutable = Map.of("A", 1, "B", 2, "C", 3);
Map<String, Integer> copy = Map.copyOf(existingMap);
```

### Sub-interfaces
- **SortedMap\<K,V\>**: Keys maintained in sorted order
- **NavigableMap\<K,V\>**: Extended SortedMap with navigation methods
- **ConcurrentMap\<K,V\>**: Thread-safe map with atomic operations

### Deep Theory: Java 8 Map Methods Cheat Sheet

| Method | When to Use | Example |
|---|---|---|
| `getOrDefault(k, def)` | Avoid null checks | `map.getOrDefault("key", "N/A")` |
| `putIfAbsent(k, v)` | Insert only if missing | `cache.putIfAbsent(id, loadFromDB())` |
| `computeIfAbsent(k, fn)` | Lazy compute on miss | `map.computeIfAbsent(key, k -> new ArrayList<>())` |
| `computeIfPresent(k, fn)` | Update only if exists | `map.computeIfPresent(key, (k,v) -> v + 1)` |
| `compute(k, fn)` | Insert or update | `map.compute(key, (k,v) -> v == null ? 1 : v + 1)` |
| `merge(k, v, fn)` | Elegant frequency counting | `map.merge(word, 1, Integer::sum)` |
| `replaceAll(fn)` | Transform all values | `map.replaceAll((k,v) -> v.toUpperCase())` |

**Production Pattern -- Multi-Value Map:**
```java
// Building a Map<String, List<String>> safely
Map<String, List<String>> multiMap = new HashMap<>();
multiMap.computeIfAbsent("category", k -> new ArrayList<>()).add("item1");
multiMap.computeIfAbsent("category", k -> new ArrayList<>()).add("item2");
// Result: {category=[item1, item2]}

// WRONG approach (NPE if key doesn't exist):
multiMap.get("category").add("item1"); // NullPointerException!
```

> **Architect's Note:** Three subtle semantics of these methods cause real bugs:
> 1. `putIfAbsent(id, loadFromDB())` evaluates `loadFromDB()` **on every call**, even when the key is present -- Java evaluates arguments eagerly. Use `computeIfAbsent(id, this::loadFromDB)` so the loader runs only on a miss.
> 2. A remapping function that returns `null` **removes** the mapping in `compute`, `computeIfPresent` and `merge`. This is useful for "decrement and delete at zero", and surprising if accidental.
> 3. `getOrDefault(k, def)` on `HashMap` returns `null`, not `def`, when the key is present but explicitly mapped to `null`. Avoid storing `null` values in maps; `ConcurrentHashMap` forbids them for exactly this reason.

> **Architect's Note:** The mapping function passed to `computeIfAbsent()` must be short and must not modify the same map. On `HashMap` (Java 9+) a re-entrant modification throws `ConcurrentModificationException`; on `ConcurrentHashMap` it throws `IllegalStateException: Recursive update` (Java 9+) or could livelock on Java 8. The function also runs while the bin is locked in `ConcurrentHashMap`, so a remote call inside `computeIfAbsent()` blocks every other writer that hashes to that bin. Load expensive values outside the map, or store a future so the lock is held only long enough to insert it.

```java
// BAD: remote call executes while the CHM bin lock is held
prices.computeIfAbsent(sku, k -> pricingClient.fetch(k));

// BETTER: Caffeine AsyncLoadingCache stores a CompletableFuture; the load runs on an executor
AsyncLoadingCache<String, Price> prices = Caffeine.newBuilder()
    .maximumSize(50_000)
    .expireAfterWrite(Duration.ofMinutes(5))
    .buildAsync(pricingClient::fetch);
```

### Interview Questions for Chapter 2

**Q: What is the difference between offer() and add() in Queue?**
A: Both insert elements, but `add()` throws `IllegalStateException` if the queue is full (bounded queues), while `offer()` returns `false`. In unbounded queues (LinkedList, ArrayDeque), both behave identically.

**Q: Why does Java recommend Deque over Stack?**
A: Stack extends Vector (synchronized overhead, bad IS-A relationship). Stack also inherits `add(index, e)` which breaks LIFO semantics. ArrayDeque is faster, not synchronized, and enforces Deque contract properly.

**Q: Why does Map not extend Collection?**
A: Map stores key-value pairs, not individual elements. Collection's `add(E)` method doesn't fit maps. Map has its own API: `put(K,V)`, `get(K)`, `entrySet()`. However, you can get Collection views: `map.keySet()`, `map.values()`, `map.entrySet()`.

---
