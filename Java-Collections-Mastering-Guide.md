---
pdf_options:
  format: A4
  margin:
    top: 12mm
    bottom: 12mm
    left: 11mm
    right: 11mm
  printBackground: true
---

<style>
body { font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 9.5pt; line-height: 1.42; color: #1f2328; }
p, ul, ol { margin: 4px 0 6px; }
li { margin: 1px 0; }
h1 { color: #1a237e; border-bottom: 2px solid #1a237e; padding-bottom: 4px; margin: 18px 0 8px; font-size: 17pt; break-after: avoid; }
h2 { color: #283593; margin: 14px 0 6px; font-size: 13pt; break-after: avoid; }
h3 { color: #3949ab; margin: 10px 0 4px; font-size: 11pt; break-after: avoid; }
h4 { color: #5c6bc0; margin: 8px 0 3px; font-size: 10pt; break-after: avoid; }
code { font-family: 'Consolas', 'Courier New', monospace; font-size: 8.2pt; }
pre { background: #f6f8fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 6px 9px; margin: 6px 0; overflow-x: auto; font-size: 8pt; line-height: 1.3; white-space: pre-wrap; }
pre code { font-family: 'Consolas', 'Courier New', monospace; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 8.6pt; }
th { background: #1a237e; color: white; padding: 4px 7px; text-align: left; }
td { border: 1px solid #e0e0e0; padding: 3px 7px; vertical-align: top; }
tr { break-inside: avoid; }
tr:nth-child(even) { background: #f5f5f5; }
blockquote { border-left: 4px solid #ff9800; background: #fff3e0; padding: 4px 12px; margin: 6px 0; }
hr { border: 0; border-top: 1px solid #ddd; margin: 8px 0; }
pre, .markdown-body pre { padding: 6px 9px !important; margin: 6px 0 !important; border-radius: 4px !important; }
pre code, pre code.hljs, .hljs { padding: 0 !important; background: transparent !important; font-size: 8pt !important; }
:not(pre) > code { padding: 0 3px !important; font-size: 8.2pt !important; }
table th, table td { padding: 3px 7px !important; }
.markdown-body, body { max-width: none !important; }
</style>

# Mastering Java Collections Framework - Internals, Architecture, and Enterprise Usage Guide

---

**Author:** Senior Java Architect  
**Target Audience:** Java developers with ~3 years of experience aiming for senior/architect roles  
**Prerequisites:** Core Java, Spring Boot basics, REST API development  

---

# Table of Contents

1. [Introduction to Java Collections Framework](#chapter-1-introduction-to-java-collections-framework)
2. [Core Interfaces Deep Dive](#chapter-2-core-interfaces-deep-dive)
3. [List Implementations Deep Dive](#chapter-3-list-implementations-deep-dive)
4. [Set Implementations Deep Dive](#chapter-4-set-implementations-deep-dive)
5. [Queue and Deque Implementations Deep Dive](#chapter-5-queue-and-deque-implementations-deep-dive)
6. [Map Implementations Deep Dive](#chapter-6-map-implementations-deep-dive)
7. [HashMap Internals - The Complete Deep Dive](#chapter-7-hashmap-internals--the-complete-deep-dive)
8. [TreeMap, LinkedHashMap, and ConcurrentHashMap Internals](#chapter-8-treemap-linkedhashmap-and-concurrenthashmap-internals)
9. [Time Complexity and Performance Comparison](#chapter-9-time-complexity-and-performance-comparison)
10. [Real-Time Enterprise Usage Scenarios](#chapter-10-real-time-enterprise-usage-scenarios)
11. [Common Pitfalls and Best Practices](#chapter-11-common-pitfalls-and-best-practices)
12. [Collections and Java 8 Integration](#chapter-12-collections-and-java-8-integration)
13. [Design Patterns in the Collections Framework](#chapter-13-design-patterns-in-the-collections-framework)
14. [Build It Yourself -- Product Inventory Manager](#chapter-14-build-it-yourself--product-inventory-manager)
15. [Memory Footprint and Object Layout of Collections](#chapter-15-memory-footprint-and-object-layout-of-collections)
16. [Collections, Garbage Collection, and CPU Caches](#chapter-16-collections-garbage-collection-and-cpu-caches)
17. [Hashing in Production and Hash Flooding Defense](#chapter-17-hashing-in-production-and-hash-flooding-defense)
18. [Immutability, Defensive Copying, and Sequenced Collections](#chapter-18-immutability-defensive-copying-and-sequenced-collections)
19. [Collections Across Architecture Layers (JPA, JSON, Pagination)](#chapter-19-collections-across-architecture-layers-jpa-json-pagination)
20. [Caching Design with Collections](#chapter-20-caching-design-with-collections)
21. [Concurrency-Aware Collection Choices](#chapter-21-concurrency-aware-collection-choices)
22. [High-Performance Collection Libraries and When to Justify Them](#chapter-22-high-performance-collection-libraries-and-when-to-justify-them)
23. [Benchmarking Collections with JMH](#chapter-23-benchmarking-collections-with-jmh)
24. [Production Incident Case Studies](#chapter-24-production-incident-case-studies)
25. [Architect Decision Matrix and Review Checklist](#chapter-25-architect-decision-matrix-and-review-checklist)
26. [Interview Preparation - 150+ Questions with Answers](#chapter-26-interview-preparation--150-questions-with-answers)
27. [Coding Exercises and Problems](#chapter-27-coding-exercises-and-problems)

---

# Chapter 1: Introduction to Java Collections Framework

## 1.1 What is the Java Collections Framework?

The **Java Collections Framework (JCF)** is a unified architecture introduced in **Java 1.2** (JDK 1.2, December 1998) for representing and manipulating groups of objects. It provides a set of **interfaces**, **implementations** (classes), and **algorithms** (utility methods) that allow developers to work with data structures in a standardized, efficient, and interoperable way.

### What
The JCF is a comprehensive set of classes and interfaces that implement commonly reusable collection data structures. It is located in the `java.util` package and includes:
- **Interfaces:** Abstract data types representing collections (e.g., `List`, `Set`, `Map`)
- **Implementations:** Concrete implementations of the collection interfaces (e.g., `ArrayList`, `HashSet`, `HashMap`)
- **Algorithms:** Static methods in the `Collections` utility class for sorting, searching, shuffling, etc.

### Why
Before JCF, Java developers had to rely on arrays, `Vector`, `Hashtable`, and custom data structures. Each had its own API, no common interface, and poor interoperability. The JCF was introduced to:
- Provide a **standard interface** for common data structures
- Reduce programming effort through reusable data structures
- Increase **performance** with optimized implementations
- Foster **interoperability** between unrelated APIs
- Promote **software reuse** and reduce learning effort

### When
Use the Collections Framework whenever you need to:
- Store and retrieve groups of objects
- Maintain ordered or unordered data
- Ensure uniqueness of elements
- Associate keys with values
- Process data in FIFO or priority-based order

### Where (Enterprise Context)
In a typical **Spring Boot microservices** application, collections are used everywhere:

```java
// REST Controller - Returning a List of DTOs
@GetMapping("/api/orders")
public ResponseEntity<List<OrderDTO>> getAllOrders() {
    List<OrderDTO> orders = orderService.findAll();
    return ResponseEntity.ok(orders);
}

// Service Layer - Using Map for caching
@Service
public class ProductCacheService {
    private final Map<String, Product> cache = new ConcurrentHashMap<>();
    
    public Product getProduct(String id) {
        return cache.computeIfAbsent(id, productRepository::findById);
    }
}

// Batch Processing - Using Queue for task management
@Component
public class OrderProcessor {
    private final Queue<Order> pendingOrders = new LinkedList<>();
    
    public void enqueue(Order order) {
        pendingOrders.offer(order);
    }
    
    @Scheduled(fixedRate = 5000)
    public void processBatch() {
        while (!pendingOrders.isEmpty()) {
            Order order = pendingOrders.poll();
            processOrder(order);
        }
    }
}
```

### How
The JCF is built around a core set of interfaces that form a hierarchy. Concrete classes implement these interfaces, and the `Collections` utility class provides algorithms. You choose the right implementation based on your requirements for ordering, uniqueness, thread safety, and performance.

### Deep Theory: How Senior Engineers Think About Data Structure Selection

When a senior engineer picks a collection, they ask four questions in order:

```
1. SHAPE: Do I need key-value pairs (Map) or just elements (Collection)?
2. CONSTRAINT: Do I need uniqueness (Set), ordering (List), or processing order (Queue)?
3. ORDERING: Do I need sorted order (TreeMap/TreeSet), insertion order (LinkedHashMap), or none (HashMap)?
4. CONCURRENCY: Will multiple threads access this? (ConcurrentHashMap, CopyOnWriteArrayList)
```

**The 80/20 Rule in Production:** In 80% of enterprise code, you only use these four:
- `ArrayList` -- for ordered data and API responses
- `HashMap` -- for key-value lookups and caching
- `HashSet` -- for deduplication and membership tests
- `ConcurrentHashMap` -- for thread-safe caching

The remaining 20% of cases require specialized choices (TreeMap for sorted ranges, LinkedHashMap for LRU caches, PriorityQueue for scheduling).

### Memory Model: How Collections Consume Memory

```
Object Overhead in Java (64-bit JVM with compressed oops):
- Object header: 12 bytes (mark word + class pointer)
- Alignment padding: to 8-byte boundary
- Reference: 4 bytes (compressed) or 8 bytes

Collection Memory Per Element:
- ArrayList: ~4 bytes (object reference in array)
- LinkedList: ~48 bytes (Node object: 16 header + 4 item ref + 4 next + 4 prev + padding)
- HashMap: ~48-80 bytes (Node: 16 header + 4 hash + 4 key + 4 value + 4 next + padding)
- HashSet: same as HashMap (uses HashMap internally)
- TreeMap: ~64 bytes (TreeNode with parent/left/right/color)

For 1 million elements:
- ArrayList: ~4 MB + array overhead
- LinkedList: ~48 MB (12x more!)
- HashMap: ~48-80 MB per million entries
```

**Production Lesson:** A developer once used `LinkedList` for a 5-million-record dataset. Memory usage was 240MB instead of 20MB with `ArrayList`. The app ran out of heap space in production during peak load.

---

## 1.2 Why Was the Collections Framework Introduced?

### Problems Before JCF (Pre-Java 1.2)

Before JCF, Java provided only a handful of data structure classes:

| Legacy Class | Problems |
|---|---|
| **Arrays** | Fixed size, no built-in methods for search/sort, type-unsafe with Object arrays |
| **Vector** | Synchronized (performance overhead), no interface abstraction |
| **Hashtable** | Synchronized, no null keys/values, no ordering guarantees |
| **Stack** | Extended Vector (violates IS-A), synchronized unnecessarily |
| **Enumeration** | Read-only traversal, no remove capability, verbose naming |
| **Dictionary** | Abstract class (not interface), limited functionality |
| **Properties** | String-only key-value pairs, inherits from Hashtable |

### Key Limitations

**1. No Common Interface:**
```java
// Pre-JCF: Each class had its own API
Vector v = new Vector();
v.addElement("item");        // Vector method
Hashtable ht = new Hashtable();
ht.put("key", "value");     // Hashtable method
// No way to write code that works with both!
```

**2. Arrays Are Fixed Size:**
```java
String[] names = new String[3];
names[0] = "Alice";
names[1] = "Bob";
names[2] = "Charlie";
// names[3] = "David"; // ArrayIndexOutOfBoundsException!
// Cannot grow or shrink dynamically
```

**3. Thread Safety Overhead:**
```java
// Vector and Hashtable are synchronized even in single-threaded contexts
Vector<String> vector = new Vector<>();
// Every method call acquires a lock - unnecessary overhead
vector.add("item"); // synchronized - slow in single-threaded code
```

**4. No Iterator with Remove:**
```java
// Enumeration cannot modify the collection during traversal
Enumeration<String> e = vector.elements();
while (e.hasMoreElements()) {
    String item = e.nextElement();
    // Cannot remove elements during iteration!
}
```

---

## 1.3 Architecture of the Collections Framework

The JCF is designed around **two main hierarchies**:

### Hierarchy 1: Collection Hierarchy

```
                    Iterable<E>
                       |
                  Collection<E>
                 /     |       \
              List<E>  Set<E>   Queue<E>
               |       |    \       |
               |    SortedSet  \   Deque<E>
               |       |    NavigableSet
               |   NavigableSet
               |
          +----+------------+
     ArrayList  LinkedList  Vector
                               |
                             Stack
```

### Hierarchy 2: Map Hierarchy

```
              Map<K,V>
             /    |    \
     SortedMap    |   ConcurrentMap
        |         |        |
   NavigableMap   |   ConcurrentHashMap
        |         |
     TreeMap   HashMap -- LinkedHashMap
               Hashtable
               WeakHashMap
               IdentityHashMap
               EnumMap
```

### Design Philosophy

The JCF follows several key design principles:

**1. Interface-Based Design:**
All collection types are defined as interfaces first. This allows multiple implementations and enables programming to abstractions.

```java
// Program to the interface, not the implementation
List<String> names = new ArrayList<>();  // Can switch to LinkedList easily
Map<String, Object> config = new HashMap<>(); // Can switch to TreeMap
```

**2. Separation of Interface and Implementation:**
The framework separates WHAT a collection does (interface) from HOW it does it (implementation). This is the **Strategy Pattern** in action.

**3. Support for Generics (Java 5+):**
```java
// Type-safe collections
List<Order> orders = new ArrayList<>();
orders.add(new Order()); // OK
// orders.add("string"); // Compile-time error!
```

**4. Unmodifiable and Synchronized Wrappers:**
```java
List<String> immutable = Collections.unmodifiableList(mutableList);
List<String> syncList = Collections.synchronizedList(new ArrayList<>());
```

**5. Fail-Fast Iterators:**
Iterators detect concurrent modification and throw `ConcurrentModificationException` rather than producing unpredictable results.

**Deep Theory: fail-fast is "best-effort", not guaranteed.** The `modCount` mechanism does not use synchronization, so under true concurrent access from multiple threads, the CME may not be thrown -- you might get corrupted data silently instead. This is why `ConcurrentHashMap`/`CopyOnWriteArrayList` exist for multi-threaded scenarios.

---

## 1.4 The java.util.Collections Utility Class

The `Collections` class provides static methods that operate on or return collections:

```java
// Sorting
Collections.sort(list);
Collections.sort(list, Comparator.reverseOrder());

// Searching
int index = Collections.binarySearch(sortedList, key);

// Shuffling
Collections.shuffle(list);

// Min/Max
String min = Collections.min(list);
String max = Collections.max(list);

// Frequency and Disjoint
int count = Collections.frequency(list, element);
boolean noCommon = Collections.disjoint(list1, list2);

// Unmodifiable wrappers
List<String> readOnly = Collections.unmodifiableList(list);
Map<K,V> readOnlyMap = Collections.unmodifiableMap(map);

// Synchronized wrappers
List<String> syncList = Collections.synchronizedList(list);
Map<K,V> syncMap = Collections.synchronizedMap(map);

// Singleton and Empty collections
List<String> single = Collections.singletonList("only");
List<String> empty = Collections.emptyList();
Map<K,V> emptyMap = Collections.emptyMap();
```

### Enterprise Usage Example - Spring Boot Configuration

```java
@Configuration
public class AppConfig {
    
    @Bean
    public List<String> allowedOrigins() {
        return Collections.unmodifiableList(
            Arrays.asList("https://app.example.com", "https://admin.example.com")
        );
    }
    
    @Bean
    public Map<String, String> errorCodeMapping() {
        Map<String, String> map = new HashMap<>();
        map.put("E001", "Invalid Request");
        map.put("E002", "Unauthorized Access");
        map.put("E003", "Resource Not Found");
        return Collections.unmodifiableMap(map);
    }
}
```

### Common Gotchas with Collections Utility

```java
// GOTCHA 1: Collections.unmodifiableList() is a VIEW, not a copy
List<String> original = new ArrayList<>(Arrays.asList("A", "B"));
List<String> readOnly = Collections.unmodifiableList(original);
original.add("C"); // Modifies the original
System.out.println(readOnly); // [A, B, C] -- view reflects change!
// FIX: List.copyOf(original) creates a true immutable copy (Java 10+)

// GOTCHA 2: Collections.synchronizedList() doesn't protect iteration
List<String> syncList = Collections.synchronizedList(new ArrayList<>());
// WRONG: iteration is NOT synchronized
for (String s : syncList) { ... } // ConcurrentModificationException risk!
// FIX: wrap iteration in synchronized block
synchronized (syncList) {
    for (String s : syncList) { ... }
}

// GOTCHA 3: Collections.emptyList() returns immutable singleton
List<String> empty = Collections.emptyList();
empty.add("A"); // UnsupportedOperationException!
// Use new ArrayList<>() if you need to add elements later
```

### Production Debugging: Collection-Related Issues

| Symptom | Likely Cause | Diagnosis |
|---|---|---|
| `ConcurrentModificationException` | Modifying collection during iteration | Check for `list.remove()` inside for-each loop |
| `OutOfMemoryError` | Wrong collection choice for large data | Profile with VisualVM, check LinkedList vs ArrayList |
| `NullPointerException` on Map.get() | Assuming non-null return | Use `getOrDefault()` or `Optional.ofNullable()` |
| `StackOverflowError` | Circular references in `equals()`/`hashCode()` | Check bidirectional entity relationships |
| Lost HashMap entries | Mutable key modified after insertion | Use immutable keys only (String, Integer, records) |
| Slow API responses | `contains()` on ArrayList in loop (O(n^2)) | Switch to HashSet for O(1) lookup |

---

## 1.5 Arrays vs Collections - Detailed Comparison

| Feature | Arrays | Collections |
|---|---|---|
| **Size** | Fixed at creation | Dynamic (grows/shrinks) |
| **Type Safety** | Supports primitives and objects | Objects only (autoboxing for primitives) |
| **Data Structure** | Single (contiguous memory) | Multiple (List, Set, Map, Queue) |
| **Performance** | Fast (direct memory access) | Slightly slower (wrapper overhead) |
| **Utility Methods** | Limited (`Arrays` class) | Rich (`Collections`, `Streams`) |
| **Thread Safety** | Not thread-safe | Synchronized wrappers available |
| **Null Handling** | Allows null elements | Depends on implementation |
| **Memory** | Compact (no object overhead per element for primitives) | Higher (boxing, node objects) |
| **Iteration** | for loop, enhanced for | Iterator, for-each, Stream |
| **Generics** | Covariant (can cause issues) | Invariant (type-safe) |

### When to Use Arrays Over Collections

```java
// 1. Performance-critical numeric processing
double[] prices = new double[1_000_000]; // No boxing overhead

// 2. Fixed-size data known at compile time
String[] days = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};

// 3. Multi-dimensional data
int[][] matrix = new int[3][3];

// 4. Interop with legacy APIs
public static void main(String[] args) { } // String array parameter
```

### When to Use Collections Over Arrays

```java
// 1. Dynamic sizing
List<Order> orders = new ArrayList<>();
orders.add(newOrder); // Grows automatically

// 2. Need for uniqueness
Set<String> uniqueEmails = new HashSet<>();

// 3. Key-value associations
Map<String, Customer> customerCache = new HashMap<>();

// 4. Need for rich API
list.stream()
    .filter(o -> o.getStatus() == Status.ACTIVE)
    .sorted(Comparator.comparing(Order::getDate))
    .collect(Collectors.toList());
```

### Interview Questions for Chapter 1

**Q: How does ArrayList grow internally and what is the growth factor?**
A: ArrayList grows by 50% -- `newCapacity = oldCapacity + (oldCapacity >> 1)`. It uses `Arrays.copyOf()` which calls the native `System.arraycopy()` to copy elements to the new, larger array. The first `add()` on a default-constructed ArrayList allocates an array of size 10.

**Q: When would you choose an array over a collection in production code?**
A: For performance-critical numeric processing (avoids boxing overhead), fixed-size data known at compile time, multi-dimensional data (matrices), and interop with native JNI or legacy APIs. In all other cases, collections provide a richer API.

**Q: What is the memory overhead difference between ArrayList and LinkedList?**
A: ArrayList uses ~4 bytes per element (object reference). LinkedList uses ~48 bytes per element (Node object with header, item, prev, next). For 1 million objects, that's ~4MB vs ~48MB -- a 12x difference. Always prefer ArrayList unless you specifically need O(1) insertions at both ends.

---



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
   -> CPU prefetcher loads adjacent elements into L1 cache
   LinkedList nodes are scattered across heap -> cache misses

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



# Chapter 3: List Implementations Deep Dive

## 3.1 ArrayList

### What
`ArrayList` is a **resizable-array** implementation of the `List` interface. It is the **most commonly used** collection in Java applications.

### Internal Data Structure
```java
// Simplified internal structure
public class ArrayList<E> extends AbstractList<E> implements List<E>, 
        RandomAccess, Cloneable, Serializable {
    
    transient Object[] elementData;  // The array buffer
    private int size;                // Actual number of elements
    
    private static final int DEFAULT_CAPACITY = 10;
    private static final Object[] EMPTY_ELEMENTDATA = {};
    private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};
}
```

### How It Works

**Initialization:**
```java
// Default constructor - lazy initialization (empty array until first add)
List<String> list = new ArrayList<>();         // elementData = {} (size 0)

// First add triggers growth to DEFAULT_CAPACITY (10)
list.add("A"); // elementData = new Object[10], elementData[0] = "A", size = 1

// With initial capacity
List<String> list2 = new ArrayList<>(100);     // elementData = new Object[100]

// From another collection
List<String> list3 = new ArrayList<>(existingList);
```

**Growth Mechanism (Resizing):**
When the internal array is full, ArrayList grows by **50%** (newCapacity = oldCapacity + oldCapacity >> 1):

```
Initial:   [A][B][C][D][E][F][G][H][I][J]  capacity=10, size=10
Add "K":   Needs growth -> new capacity = 10 + 5 = 15
           [A][B][C][D][E][F][G][H][I][J][K][ ][ ][ ][ ]  capacity=15, size=11
```

Internally, `Arrays.copyOf()` is called which uses `System.arraycopy()` (native method) for efficient memory copying.

**Insertion Process:**
```java
// add(E e) - Appends to end - O(1) amortized
list.add("X");
// 1. ensureCapacityInternal(size + 1) - checks if resize needed
// 2. elementData[size++] = "X"

// add(int index, E e) - Inserts at position - O(n)
list.add(2, "X");
// 1. rangeCheckForAdd(index)
// 2. ensureCapacityInternal(size + 1)
// 3. System.arraycopy(elementData, 2, elementData, 3, size - 2) // shift right
// 4. elementData[2] = "X"
// 5. size++
```

**Removal Process:**
```java
// remove(int index) - O(n) due to shifting
list.remove(2);
// 1. rangeCheck(index)
// 2. E oldValue = elementData[index]
// 3. int numMoved = size - index - 1
// 4. System.arraycopy(elementData, 3, elementData, 2, numMoved) // shift left
// 5. elementData[--size] = null // clear for GC
// 6. return oldValue
```

### Time Complexity

| Operation | Time Complexity | Notes |
|---|---|---|
| `get(index)` | O(1) | Direct array access |
| `set(index, e)` | O(1) | Direct array assignment |
| `add(e)` (end) | O(1) amortized | O(n) when resize needed |
| `add(index, e)` | O(n) | Element shifting required |
| `remove(index)` | O(n) | Element shifting required |
| `remove(Object)` | O(n) | Linear search + shift |
| `contains(o)` | O(n) | Linear search |
| `indexOf(o)` | O(n) | Linear search |
| `size()` | O(1) | Returns field value |
| `isEmpty()` | O(1) | Checks size == 0 |

### Deep Theory: ArrayList Resize Cost Analysis

```
Growth Pattern (starting from default capacity 10):
Capacity:  10 -> 15 -> 22 -> 33 -> 49 -> 73 -> 109 -> 163 -> 244 -> ...

To store 1,000,000 elements:
- Number of resizes: ~29 times (1.5x growth: 10 x 1.5^29 is about 1.3M)
- Total elements copied across all resizes: ~2,000,000 (2x total elements)
- Amortized cost per add(): O(1) -- despite O(n) individual resizes

Pre-sizing avoidance:
new ArrayList<>(1_000_000)  -- ZERO resizes, ZERO copies
new ArrayList<>()          -- ~29 resizes, ~2M copies
```

**Production Rule:** Always pre-size ArrayList when you know or can estimate the size:
```java
// Converting database results -- you know the size!
List<DTO> dtos = new ArrayList<>(entities.size()); // Pre-sized
for (Entity e : entities) { dtos.add(toDTO(e)); }
```

> **Production Insight:** Amortized O(1) hides two production costs. First, each growth step briefly needs **both** the old and new arrays in memory (about 2.5x the final size at the moment of the last copy). Second, on G1 every backing array larger than half a heap region is a *humongous* object allocated directly in the old generation; a list growing past a few hundred thousand elements can trigger a burst of humongous allocations (see Chapter 16.2). For large lists, presize from a known count -- or better, do not materialize the list at all and stream the data (Chapter 19.5).

### Thread Safety
**ArrayList is NOT thread-safe.** For concurrent access:
```java
// Option 1: Synchronized wrapper
List<String> syncList = Collections.synchronizedList(new ArrayList<>());

// Option 2: CopyOnWriteArrayList (for read-heavy scenarios)
List<String> cowList = new CopyOnWriteArrayList<>();

// Option 3: External synchronization
synchronized (list) {
    list.add("item");
}
```

### Enterprise Best Practices
```java
@Service
public class ProductService {
    
    // GOOD: Specify initial capacity when size is known/estimated
    public List<ProductDTO> convertToDTO(List<Product> products) {
        List<ProductDTO> dtos = new ArrayList<>(products.size()); // Pre-sized
        for (Product p : products) {
            dtos.add(mapper.toDTO(p));
        }
        return dtos;
    }
    
    // GOOD: Return unmodifiable list from service
    public List<ProductDTO> getActiveProducts() {
        return Collections.unmodifiableList(
            productRepository.findByActive(true)
                .stream()
                .map(mapper::toDTO)
                .collect(Collectors.toList())
        );
    }
}
```

---

> **Architect's Note:** Three refinements for modern code:
> - On Java 16+, prefer `stream().map(...).toList()` over wrapping `Collectors.toList()` in `Collections.unmodifiableList(...)`: it is shorter, already unmodifiable, and permits `null` elements.
> - Removing elements inside an index loop (`list.remove(i)`) is O(n) per removal and O(n^2) overall; `list.removeIf(predicate)` compacts the array in a single O(n) pass.
> - `ArrayList` is a poor queue: `remove(0)` shifts every element. Code that repeatedly takes from the front of a "work list" should use `ArrayDeque`. For long-lived lists that have finished growing, `trimToSize()` releases up to a third of the backing array.

> **Architect's Note:** `ArrayList` is the default list for a reason: contiguous references, amortized O(1) append and excellent CPU-cache behavior. The two production costs are (1) growth copies -- each resize allocates a new array 1.5x larger and copies everything, so a list built to 10M elements goes through dozens of resizes and leaves large garbage arrays behind (pre-size with `new ArrayList<>(expected)` when the size is known, e.g. from a DB count or page size), and (2) `remove(0)` / `add(0, x)` shift every element -- if you remove from the front, you wanted an `ArrayDeque`.


---

## 3.2 LinkedList

### What
`LinkedList` is a **doubly-linked list** implementation of both `List` and `Deque` interfaces. Each element is stored in a **Node** object with references to previous and next nodes.

### Internal Data Structure
```java
public class LinkedList<E> extends AbstractSequentialList<E>
        implements List<E>, Deque<E>, Cloneable, Serializable {
    
    transient int size = 0;
    transient Node<E> first;  // Pointer to first node
    transient Node<E> last;   // Pointer to last node
    
    private static class Node<E> {
        E item;
        Node<E> next;
        Node<E> prev;
        
        Node(Node<E> prev, E element, Node<E> next) {
            this.item = element;
            this.next = next;
            this.prev = prev;
        }
    }
}
```

### How It Works

**Insertion at End:**
```java
list.add("X");
// void linkLast(E e) {
//     Node<E> l = last;
//     Node<E> newNode = new Node<>(l, e, null);
//     last = newNode;
//     if (l == null) first = newNode;
//     else l.next = newNode;
//     size++;
// }
```

**Insertion at Index:**
```java
list.add(2, "X");
// 1. Check index bounds
// 2. If index == size, linkLast(element)
// 3. Else, traverse to node at index (from closest end)
//    - if index < size/2: traverse from first
//    - if index >= size/2: traverse from last
// 4. Link new node before the found node
```

**Lookup (get):**
```java
list.get(5);
// Node<E> node(int index) {
//     if (index < (size >> 1)) {
//         Node<E> x = first;
//         for (int i = 0; i < index; i++) x = x.next;
//         return x;
//     } else {
//         Node<E> x = last;
//         for (int i = size - 1; i > index; i--) x = x.prev;
//         return x;
//     }
// }
```

### Time Complexity

| Operation | Time Complexity | Notes |
|---|---|---|
| `get(index)` | O(n) | Must traverse from nearest end |
| `set(index, e)` | O(n) | Must traverse to find node |
| `add(e)` (end) | O(1) | Direct link to last |
| `addFirst(e)` | O(1) | Direct link to first |
| `add(index, e)` | O(n) | Traverse + O(1) link |
| `remove(index)` | O(n) | Traverse + O(1) unlink |
| `removeFirst()` | O(1) | Direct unlink |
| `removeLast()` | O(1) | Direct unlink |
| `contains(o)` | O(n) | Linear traversal |

### When to Use LinkedList
- Frequent insertions/deletions at **both ends** (use as Deque)
- Implementing a **queue or stack**
- When you **never need random access** by index

### When NOT to Use LinkedList
- Random access patterns (use ArrayList instead)
- Memory-constrained environments (each element has ~40 bytes overhead for Node object)
- Cache performance matters (non-contiguous memory layout -- poor CPU cache utilization)

### Deep Theory: The CPU Cache Problem with LinkedList

```
ArrayList in Memory:    [A][B][C][D][E][F][G][H]  -- contiguous
  CPU cache line (64 bytes) loads multiple elements at once
  Access pattern: predictable, sequential -- CPU prefetcher loves this

LinkedList in Memory:   [A]-->[somewhere in heap][B]-->[elsewhere][C]...
  Each Node is a separate heap allocation
  Access pattern: random jumps -- CPU prefetcher cannot predict
  Result: cache miss on almost every node access
```

**Benchmark Reality:** Even for operations where LinkedList has O(1) complexity (like insertion at a known iterator position), ArrayList is often faster in practice due to CPU cache effects -- up to 10x faster for sequential access patterns.

> **Architect's Note:** Precise numbers (compressed oops, Chapter 15): a `LinkedList.Node` is 24 bytes versus a 4-byte array slot in `ArrayList`, so the structure alone is about 6x larger, before counting the elements. In over a decade of production code reviews, legitimate uses of `LinkedList` are rare enough that many teams ban it via static analysis and use `ArrayList` for lists and `ArrayDeque` for queues. When you need O(1) removal of arbitrary known entries (for example an LRU), use a structure designed for it (`LinkedHashMap`, Caffeine) rather than a general-purpose `LinkedList`.

### Interview Questions for List Implementations

**Q: A developer says "I use LinkedList because insertion is O(1)". Is that correct?**
A: Partially. Insertion at a KNOWN position (via iterator) is O(1). But finding that position is O(n). In practice, most insertions require finding the position first, making it O(n). ArrayList's O(n) shift operation uses `System.arraycopy()` (native memcpy), which is extremely fast due to cache locality.

**Q: When would you actually use LinkedList in production?**
A: Almost never as a List. The only valid use is as a `Deque` (double-ended queue) when you need both `addFirst()` and `addLast()` O(1). But even then, `ArrayDeque` is faster. LinkedList's real niche: when you need to remove elements during iteration using `Iterator.remove()` without shifting.


---

## 3.3 Vector (Legacy)

### What
`Vector` is a **synchronized**, resizable-array implementation of `List`. It was part of Java 1.0 and is now considered **legacy**.

### Key Differences from ArrayList

| Feature | ArrayList | Vector |
|---|---|---|
| Synchronization | Not synchronized | All methods synchronized |
| Growth | Grows by 50% | Grows by 100% (doubles) |
| Performance | Faster (no sync overhead) | Slower (sync overhead) |
| Iterator | Fail-fast | Fail-fast |
| Legacy | Java 1.2 (recommended) | Java 1.0 (legacy) |

### Why to Avoid
```java
// DON'T use Vector in modern code
Vector<String> v = new Vector<>(); // Synchronizes every method unnecessarily

// DO use ArrayList + external synchronization if needed
List<String> list = Collections.synchronizedList(new ArrayList<>());

// OR use CopyOnWriteArrayList for concurrent read-heavy scenarios
List<String> list = new CopyOnWriteArrayList<>();
```

> **Production Insight:** `Vector` and `Stack` still appear in legacy code. Their per-method `synchronized` gives a false sense of safety: compound actions (`if (!v.contains(x)) v.add(x)`) and iteration are still racy, while every single call pays for a lock. Migrate to `ArrayList` (thread-confined), `CopyOnWriteArrayList` (read-mostly shared) or a `java.util.concurrent` queue.


---

## 3.4 Stack (Legacy)

### What
`Stack` extends `Vector` and provides **LIFO (Last-In, First-Out)** operations: `push()`, `pop()`, `peek()`.

### Why to Avoid
```java
// DON'T use Stack - it extends Vector (poor design decision)
Stack<String> stack = new Stack<>();
stack.push("A");
// Problem: Stack inherits Vector methods like add(index, e) 
// which breaks LIFO semantics
stack.add(0, "B"); // This bypasses LIFO!

// DO use Deque instead (Java recommends this)
Deque<String> stack = new ArrayDeque<>();
stack.push("A");
stack.push("B");
String top = stack.pop(); // "B" - proper LIFO
```

---

## 3.5 CopyOnWriteArrayList

### What
`CopyOnWriteArrayList` is a **thread-safe** variant of ArrayList where all mutative operations (add, set, remove) create a **new copy** of the underlying array.

### Internal Mechanism
```java
// Simplified internal working
public class CopyOnWriteArrayList<E> {
    private transient volatile Object[] array; // volatile for visibility
    final transient Object lock = new Object();
    
    public boolean add(E e) {
        synchronized (lock) {
            Object[] elements = getArray();
            int len = elements.length;
            Object[] newElements = Arrays.copyOf(elements, len + 1); // COPY!
            newElements[len] = e;
            setArray(newElements); // Atomic swap
            return true;
        }
    }
    
    public E get(int index) {
        // NO synchronization needed - reads see a consistent snapshot
        return elementAt(getArray(), index);
    }
}
```

### When to Use
- **Read-heavy, write-rare** scenarios
- Event listener lists
- Configuration lists that rarely change
- Observer pattern implementations

### Enterprise Usage
```java
@Component
public class EventPublisher {
    // Listeners rarely change, but are iterated frequently
    private final List<EventListener> listeners = new CopyOnWriteArrayList<>();
    
    public void addListener(EventListener listener) {
        listeners.add(listener); // Creates new array copy
    }
    
    public void publishEvent(Event event) {
        // Safe iteration without synchronization
        for (EventListener listener : listeners) {
            listener.onEvent(event);
        }
    }
}
```

### Time Complexity

| Operation | Time Complexity |
|---|---|
| `get(index)` | O(1) - No lock needed |
| `add(e)` | O(n) - Full array copy |
| `set(index, e)` | O(n) - Full array copy |
| `remove(index)` | O(n) - Full array copy |
| `contains(o)` | O(n) - Linear scan |
| Iteration | O(n) - Snapshot, no ConcurrentModificationException |

### Deep Theory: Why CopyOnWriteArrayList Iterators Never Throw CME

```
Thread A (reading):              Thread B (writing):
iterator = list.iterator()       list.add("X")
  |-- snapshot = array@v1          |-- creates new array@v2
  |-- iterating over array@v1      |-- array@v2 = copy + "X"
  |-- sees: [A, B, C]             |-- list.array = array@v2
  |-- NEVER sees "X"              
  |-- NO CME thrown               

Key: iterator holds reference to OLD array snapshot
New writes create entirely new arrays
Old array is eventually GC'd when iterator finishes
```

**Warning:** CopyOnWriteArrayList is TERRIBLE for write-heavy workloads. Adding 1000 elements to a list of 10,000 creates 1000 array copies of ~10,000 elements each = 10 million element copies!

> **Production Insight:** Snapshot iteration has semantic consequences, not just performance ones. A listener that unregisters itself may still receive the event currently being dispatched (the iterator holds the old array), and a listener registered during dispatch will not receive it. Design listeners to tolerate one late event. Also remember that `CopyOnWriteArrayList.addIfAbsent` and `CopyOnWriteArraySet.add` are O(n) scans plus an O(n) copy. Do the write-rate arithmetic in Chapter 21.5 before choosing copy-on-write for anything that changes per request.

> **Architect's Note:** Every write copies the entire array, so a 10,000-element COW list written 100 times per second generates megabytes of garbage per second and serializes writers on a single lock. Reserve it for small, read-mostly data (listeners, interceptors, routing rules). Its iterators are snapshots: a listener added during a broadcast will not receive the event currently being dispatched -- usually desirable, but document it.


---

# Chapter 4: Set Implementations Deep Dive

## 4.1 HashSet

### What
`HashSet` is the most commonly used Set implementation. It is backed by a **HashMap** internally.

### Internal Data Structure
```java
public class HashSet<E> extends AbstractSet<E> 
        implements Set<E>, Cloneable, Serializable {
    
    private transient HashMap<E, Object> map;
    private static final Object PRESENT = new Object(); // Dummy value
    
    public HashSet() {
        map = new HashMap<>();
    }
    
    public boolean add(E e) {
        return map.put(e, PRESENT) == null;
    }
    
    public boolean contains(Object o) {
        return map.containsKey(o);
    }
    
    public boolean remove(Object o) {
        return map.remove(o) == PRESENT;
    }
    
    public int size() {
        return map.size();
    }
}
```

**Key Insight:** HashSet is literally a HashMap where elements are stored as **keys** and a dummy `PRESENT` object is used as the value for every entry.

### How Uniqueness is Enforced
1. When `add(e)` is called, it calls `map.put(e, PRESENT)`
2. HashMap computes `hashCode()` of the element
3. If a key with the same hash AND `equals()` already exists, `put()` returns the old value (not null)
4. `add()` returns `true` only if `put()` returned `null` (meaning no duplicate existed)

### Critical: equals() and hashCode() Contract
```java
// MUST override both equals() and hashCode() for custom objects in HashSet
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

### Time Complexity

| Operation | Average | Worst Case |
|---|---|---|
| `add(e)` | O(1) | O(n) |
| `remove(o)` | O(1) | O(n) |
| `contains(o)` | O(1) | O(n) |
| Iteration | O(n + capacity) | O(n + capacity) |

### Deep Theory: Why HashSet Uniqueness Can Silently Break

```java
// DANGEROUS: Mutable object in HashSet
List<String> list1 = new ArrayList<>(Arrays.asList("A"));
Set<List<String>> set = new HashSet<>();
set.add(list1);

System.out.println(set.contains(list1)); // true

list1.add("B"); // Mutating the element AFTER adding to set!

System.out.println(set.contains(list1)); // FALSE! hashCode changed!
// The element is STILL in the set, but in the wrong bucket
// It's a phantom entry -- you can't find it, can't remove it
// It stays in memory until the set is garbage collected
```

**Production Rule:** Objects stored in HashSet (or used as HashMap keys) must be effectively immutable. Use `String`, `Integer`, `Long`, `enum`, or immutable records.

> **Architect's Note:** A `HashSet<String>` used for deduplication only protects **one JVM, one process lifetime**. In a horizontally scaled service with retries, the same message can reach a different pod, or arrive after a restart. Real idempotency needs a durable check -- a unique constraint or an idempotency-key table in the database. In-memory sets are a fast first filter; for long-running stream deduplication bound them with a time window (a Caffeine cache with `expireAfterWrite`) or a Bloom filter, otherwise they grow forever (about 40 bytes per entry plus the element itself). JPA entities in a `HashSet` have their own traps -- see Chapter 19.3.

> **Architect's Note:** A `HashSet` is a `HashMap` with a dummy value, so it inherits HashMap costs: roughly 32-48 bytes of overhead per element plus the element itself. For deduplicating millions of IDs consider a `BitSet` (dense integer IDs), a sorted primitive array or a primitive set library. For deduplicating unbounded streams (event IDs, idempotency keys) a set is a memory leak -- use a bounded/expiring structure (Caffeine, Redis with TTL) or a database unique constraint.

> **Production Insight:** Every `HashSet` is only as correct as its elements' `equals`/`hashCode`. JPA entities, mutable DTOs and objects whose hash uses a generated ID are the classic cause of "duplicate" elements and failed `contains`/`remove` calls. See Chapter 19 for entity equality rules.


---

## 4.2 LinkedHashSet

### What
`LinkedHashSet` extends `HashSet` and maintains a **doubly-linked list** across all entries, preserving **insertion order**.

### Internal Data Structure
It uses `LinkedHashMap` internally instead of `HashMap`:
```java
public class LinkedHashSet<E> extends HashSet<E> {
    public LinkedHashSet() {
        super(16, .75f, true); // Calls HashSet constructor that creates LinkedHashMap
    }
}

// In HashSet:
HashSet(int initialCapacity, float loadFactor, boolean dummy) {
    map = new LinkedHashMap<>(initialCapacity, loadFactor);
}
```

### When to Use
- When you need **Set uniqueness** + **insertion order**
- Building ordered caches (e.g., LRU cache foundation)
- When iteration order matters

### Enterprise Example
```java
@Service
public class NavigationService {
    
    // Maintain unique breadcrumb trail in order
    public LinkedHashSet<String> buildBreadcrumbs(String path) {
        LinkedHashSet<String> breadcrumbs = new LinkedHashSet<>();
        breadcrumbs.add("Home");
        
        String[] parts = path.split("/");
        for (String part : parts) {
            if (!part.isEmpty()) {
                breadcrumbs.add(formatBreadcrumb(part));
            }
        }
        return breadcrumbs; // Ordered and unique
    }
}
```

> **Production Insight:** Use `LinkedHashSet` whenever iteration order leaks to the outside world -- JSON arrays in API responses, generated SQL `IN` lists, log output, test assertions. `HashSet` order depends on capacity and hash codes and can change between JDK versions or after a resize, producing flaky tests and non-deterministic responses that break ETags and contract tests.


---

## 4.3 TreeSet

### What
`TreeSet` is a Set implementation based on a **Red-Black Tree** (self-balancing BST). Elements are stored in **sorted order** (natural ordering or custom Comparator).

### Internal Data Structure
```java
public class TreeSet<E> extends AbstractSet<E>
        implements NavigableSet<E>, Cloneable, Serializable {
    
    private transient NavigableMap<E, Object> m; // Backed by TreeMap
    private static final Object PRESENT = new Object();
    
    public TreeSet() {
        this(new TreeMap<>());
    }
    
    public TreeSet(Comparator<? super E> comparator) {
        this(new TreeMap<>(comparator));
    }
}
```

### Time Complexity

| Operation | Time Complexity |
|---|---|
| `add(e)` | O(log n) |
| `remove(o)` | O(log n) |
| `contains(o)` | O(log n) |
| `first()` / `last()` | O(log n) |
| `lower()` / `higher()` | O(log n) |
| `floor()` / `ceiling()` | O(log n) |

### Deep Theory: Comparable vs Comparator Trap in TreeSet

```java
// TRAP: TreeSet uses compareTo() for EQUALITY, not equals()
TreeSet<String> set = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
set.add("Hello");
set.add("hello"); // NOT added! compareTo returns 0 ("equal" by comparator)
System.out.println(set.size()); // 1!

// This means TreeSet's behavior depends on the Comparator
// Two objects are "equal" in TreeSet if compare() returns 0
// Even if equals() returns false

// Production impact: sorting by just one field can silently drop duplicates
TreeSet<Employee> byName = new TreeSet<>(Comparator.comparing(Employee::getName));
// If two employees have same name, only ONE is kept!
```

**Fix:** Use a tiebreaker in the comparator:
```java
TreeSet<Employee> safe = new TreeSet<>(
    Comparator.comparing(Employee::getName)
              .thenComparing(Employee::getId) // Ensures uniqueness
);
```

> **Production Insight:** Two more comparator bugs appear regularly in production:
> - **Subtraction comparators overflow:** `(a, b) -> a.getAmount() - b.getAmount()` gives the wrong sign when the difference exceeds `Integer.MAX_VALUE` (for example, large negative and positive values), silently corrupting `TreeSet`/`TreeMap` ordering. Use `Integer.compare` / `Comparator.comparingInt`.
> - **Null handling:** `Comparator.comparing(Employee::getDepartment)` throws `NullPointerException` on the first null department -- often only with production data. Make the policy explicit: `Comparator.comparing(Employee::getDepartment, Comparator.nullsLast(Comparator.naturalOrder()))`.

### Enterprise Usage
```java
@Service
public class PricingService {
    
    // TreeSet for sorted price tiers
    public NavigableSet<PriceTier> getPriceTiers() {
        TreeSet<PriceTier> tiers = new TreeSet<>(
            Comparator.comparing(PriceTier::getMinQuantity)
        );
        tiers.addAll(priceTierRepository.findAll());
        return Collections.unmodifiableNavigableSet(tiers);
    }
    
    // Find applicable price tier for a quantity
    public PriceTier findTier(int quantity) {
        NavigableSet<PriceTier> tiers = getPriceTiers();
        PriceTier searchTier = new PriceTier(quantity);
        PriceTier floor = tiers.floor(searchTier); // Largest tier <= quantity
        return floor != null ? floor : tiers.first();
    }
}
```

---

> **Architect's Note:** The `PricingService` example loads all tiers from the database on **every** `findTier` call. In production, build the `NavigableSet` (or a `TreeMap<Integer, PriceTier>` keyed by minimum quantity, which makes `floorEntry(quantity)` read naturally without a dummy search object) once, publish it as an immutable snapshot through a `volatile` field, and refresh it on a schedule or on a change event (Chapter 16.1). Sorted structures are ideal for read-mostly reference data precisely because they can be built once and shared lock-free.

> **Architect's Note:** `TreeSet` uses the `Comparator` (or `compareTo`) for equality, **not** `equals`. A comparator that compares only `price` silently drops distinct products with equal prices. Always add a unique tie-breaker (`thenComparing(Product::getId)`). Each element also costs a ~40-byte tree node and lookups chase ~log2(n) pointers; for read-only sorted data, a sorted array with `Arrays.binarySearch` is far cheaper.


---

## 4.4 EnumSet

### What
`EnumSet` is a specialized Set implementation for use with **enum types**. It is extremely efficient, using a **bit vector** internally.

### Internal Implementation
```java
// For enums with <= 64 constants: uses a single long (RegularEnumSet)
// For enums with > 64 constants: uses long[] array (JumboEnumSet)

// RegularEnumSet (simplified)
class RegularEnumSet<E extends Enum<E>> extends EnumSet<E> {
    private long elements = 0L; // Each bit represents an enum constant
    
    void add(E e) {
        elements |= (1L << e.ordinal()); // Set the bit
    }
    
    boolean contains(Object e) {
        return (elements & (1L << ((Enum<?>)e).ordinal())) != 0;
    }
}
```

### Enterprise Usage
```java
public enum Permission {
    READ, WRITE, DELETE, ADMIN, EXPORT, IMPORT, AUDIT
}

@Service
public class SecurityService {
    
    public EnumSet<Permission> getPermissions(Role role) {
        switch (role) {
            case ADMIN:   return EnumSet.allOf(Permission.class);
            case EDITOR:  return EnumSet.of(Permission.READ, Permission.WRITE);
            case VIEWER:  return EnumSet.of(Permission.READ);
            default:      return EnumSet.noneOf(Permission.class);
        }
    }
    
    public boolean hasPermission(User user, Permission required) {
        EnumSet<Permission> userPerms = getPermissions(user.getRole());
        return userPerms.contains(required);
    }
}
```

### Performance
All operations are **O(1)** using bitwise operations. EnumSet is the **fastest Set implementation** in Java.

> **Production Insight:** `EnumSet` and `EnumMap` are internally keyed by `ordinal()`. That is perfect in memory but dangerous if ordinals leak into **persistence or messages**: inserting a new constant in the middle of an enum shifts every ordinal after it. Persist enums by name (`@Enumerated(EnumType.STRING)`, JSON strings), and if you store a permission set as a bitmask for compactness, define explicit, stable bit positions per constant rather than relying on declaration order.

> **Production Insight:** `EnumSet` is a bit vector (a single `long` for up to 64 constants), so `contains`, `addAll` and `retainAll` are single bitwise operations. It is the ideal representation for permissions, feature flags, status filters and role sets. Prefer it over `Set<String>` for any closed set of values; it also gives you compile-time safety.


---

## 4.5 CopyOnWriteArraySet

### What
A thread-safe Set backed by `CopyOnWriteArrayList`. All mutative operations create a new copy of the underlying array. Best for **small sets** that are read frequently and modified rarely.

```java
// Internally
public class CopyOnWriteArraySet<E> extends AbstractSet<E> {
    private final CopyOnWriteArrayList<E> al;
    
    public boolean add(E e) {
        return al.addIfAbsent(e); // O(n) - checks for duplicates
    }
}
```

---

# Chapter 5: Queue and Deque Implementations Deep Dive

## 5.1 PriorityQueue

### What
`PriorityQueue` is an unbounded queue based on a **binary min-heap**. Elements are ordered by their natural ordering or by a custom `Comparator`. The head of the queue is always the **smallest** element.

### Internal Data Structure
```java
public class PriorityQueue<E> extends AbstractQueue<E> {
    transient Object[] queue; // Binary heap stored as array
    int size;
    private final Comparator<? super E> comparator;
    private static final int DEFAULT_INITIAL_CAPACITY = 11;
}
```

### Binary Heap Properties
```
// Array representation of binary heap:
// Parent of index i: (i - 1) / 2
// Left child of i:  2 * i + 1
// Right child of i: 2 * i + 2

// Example: [1, 3, 2, 7, 5, 4, 8]
//           1
//         /   \
//        3     2
//       / \   / \
//      7   5 4   8
```

### How Operations Work

**offer(e) - Insert:**
1. Add element at the end of array (last position)
2. "Sift up" (bubble up) - compare with parent, swap if smaller
3. Repeat until heap property is restored

**poll() - Remove head:**
1. Save root element (index 0)
2. Move last element to root
3. "Sift down" (bubble down) - compare with smaller child, swap
4. Repeat until heap property is restored

### Time Complexity

| Operation | Time Complexity |
|---|---|
| `offer(e)` / `add(e)` | O(log n) |
| `poll()` / `remove()` | O(log n) |
| `peek()` / `element()` | O(1) |
| `remove(Object)` | O(n) |
| `contains(Object)` | O(n) |

### Enterprise Usage
```java
@Service
public class TaskSchedulerService {
    
    // Priority-based task execution
    private final PriorityQueue<ScheduledTask> taskQueue = new PriorityQueue<>(
        Comparator.comparing(ScheduledTask::getPriority)
                  .thenComparing(ScheduledTask::getScheduledTime)
    );
    
    public void scheduleTask(ScheduledTask task) {
        taskQueue.offer(task);
    }
    
    @Scheduled(fixedRate = 1000)
    public void executeNextTask() {
        ScheduledTask task = taskQueue.poll();
        if (task != null && task.getScheduledTime().isBefore(Instant.now())) {
            taskExecutor.execute(task);
        } else if (task != null) {
            taskQueue.offer(task); // Not ready yet, put back
        }
    }
}

// Top-N elements pattern
public List<Product> getTopNExpensiveProducts(List<Product> products, int n) {
    // Min-heap of size N
    PriorityQueue<Product> minHeap = new PriorityQueue<>(
        Comparator.comparing(Product::getPrice)
    );
    
    for (Product p : products) {
        minHeap.offer(p);
        if (minHeap.size() > n) {
            minHeap.poll(); // Remove smallest
        }
    }
    
    return new ArrayList<>(minHeap);
}
```

### Deep Theory: PriorityQueue is NOT Sorted

A common misconception: PriorityQueue does NOT maintain elements in sorted order. Only the HEAD is guaranteed to be the minimum:

```java
PriorityQueue<Integer> pq = new PriorityQueue<>();
pq.addAll(List.of(5, 1, 3, 4, 2));

// Internal array might be: [1, 2, 3, 5, 4] -- NOT sorted!
// Only pq.peek() = 1 is guaranteed to be minimum

// To get sorted output, you MUST drain the queue:
while (!pq.isEmpty()) {
    System.out.print(pq.poll() + " "); // 1 2 3 4 5 (sorted!)
}

// Common mistake: iterating PriorityQueue directly
for (int x : pq) { ... } // NOT in sorted order!
```

**Production Tip:** Use PriorityQueue when you only need the min/max element repeatedly (scheduling, top-N). If you need all elements sorted, use `TreeSet` or sort a `List`.

> **Architect's Note:** For "top K of N" (top 10 products out of 5 million sales rows), do **not** add all N elements to a max-heap. Keep a **min-heap of size K**: O(N log K) time and O(K) memory.
>
> ```java
> PriorityQueue<Sale> top = new PriorityQueue<>(k + 1, Comparator.comparingLong(Sale::amount));
> for (Sale s : sales) {            // can be a stream over a DB cursor
>     top.offer(s);
>     if (top.size() > k) top.poll(); // evict the smallest of the current top K
> }
> ```
>
> Two further pitfalls: `PriorityQueue` is unbounded and not thread-safe (use `PriorityBlockingQueue` across threads, and bound it yourself), and **mutating an element's priority while it is in the queue silently breaks the heap invariant** -- remove it, update it, then re-insert it.

### Interview Questions for Queue/Deque Implementations

**Q: What is the time complexity of PriorityQueue.remove(Object)?**
A: O(n). It performs a linear search to find the element, then O(log n) sift operation. Unlike `poll()` which is O(log n) because it always removes the head.

**Q: Why does ArrayDeque use a power-of-2 array size?**
A: To enable bitwise AND for index wrapping: `index & (length - 1)` instead of `index % length`. Bitwise AND is ~10x faster than modulo on most CPUs.

> **Architect's Note:** This answer describes the JDK 8 implementation. Since JDK 9, `ArrayDeque` was rewritten: capacity is no longer forced to a power of two and indexes wrap with simple comparisons (`if (++i >= length) i = 0`). The interview point still stands for `HashMap`, whose table length is always a power of two. Being able to say "this changed in JDK 9" is the kind of precision that distinguishes an architect-level answer.

> **Architect's Note:** `PriorityQueue` is not thread-safe and its iterator does **not** return elements in priority order (only `poll()` does). For scheduling across threads use `PriorityBlockingQueue` (unbounded -- guard capacity yourself) or `DelayQueue`. For top-K over a large stream keep a min-heap of size K: O(n log K) time and O(K) memory instead of sorting the full dataset.

> **Production Insight:** Priority-based job queues can starve low-priority work indefinitely under sustained load. Production schedulers add **aging** (priority rises with wait time) or use separate queues per priority with weighted polling.


---

## 5.2 ArrayDeque

### What
`ArrayDeque` is a **resizable-array** implementation of the `Deque` interface. It is **faster than Stack** (when used as stack) and **faster than LinkedList** (when used as queue).

### Internal Data Structure
```java
public class ArrayDeque<E> extends AbstractCollection<E>
        implements Deque<E>, Cloneable, Serializable {
    
    transient Object[] elements;  // Circular array
    transient int head;           // Index of the head element
    transient int tail;           // Index where next element will be added
}
```

### Circular Buffer Mechanism
```
// ArrayDeque uses a circular buffer
// Example: elements = [D, E, _, _, _, A, B, C]
//                       ^tail          ^head
// Logical order: A, B, C, D, E

// addLast: elements[tail] = e; tail = (tail + 1) & (length - 1)
// addFirst: head = (head - 1) & (length - 1); elements[head] = e
// When head == tail: array is full -> double the capacity
```

### Time Complexity

| Operation | Time Complexity |
|---|---|
| `addFirst(e)` / `offerFirst(e)` | O(1) amortized |
| `addLast(e)` / `offerLast(e)` | O(1) amortized |
| `removeFirst()` / `pollFirst()` | O(1) |
| `removeLast()` / `pollLast()` | O(1) |
| `getFirst()` / `peekFirst()` | O(1) |
| `getLast()` / `peekLast()` | O(1) |
| `size()` | O(1) |

### Best Practice: Use ArrayDeque over Stack and LinkedList
```java
// As Stack (LIFO)
Deque<String> stack = new ArrayDeque<>();
stack.push("A"); stack.push("B"); stack.push("C");
String top = stack.pop(); // "C"

// As Queue (FIFO)
Deque<String> queue = new ArrayDeque<>();
queue.offer("A"); queue.offer("B"); queue.offer("C");
String first = queue.poll(); // "A"
```

> **Architect's Note:** `ArrayDeque` is the correct default for stacks, FIFO queues and sliding windows in single-threaded code: a circular array with no per-element node, faster than both `Stack` and `LinkedList`. It rejects `null` (so `poll()` returning `null` unambiguously means empty). For cross-thread hand-off use a `BlockingQueue` -- `ArrayDeque` gives no memory-visibility guarantees.


---

## 5.3 LinkedList as Queue

`LinkedList` implements both `List` and `Deque`, so it can be used as a queue:

```java
Queue<String> queue = new LinkedList<>();
queue.offer("A");
queue.offer("B");
String head = queue.poll(); // "A"
```

**However, `ArrayDeque` is generally preferred** over `LinkedList` as a Queue/Deque because:
- Better cache locality (contiguous memory)
- Less memory overhead (no Node objects)
- Faster in practice for most use cases

**Use LinkedList only when you need:**
- A list that also acts as a queue
- Frequent insertion/removal at arbitrary positions during concurrent iteration

> **Production Insight:** `LinkedList` permits `null` elements, but `Queue.poll()` and `peek()` use `null` to mean "empty". A `null` element in a queue is therefore indistinguishable from an empty queue and typically causes a consumer loop to stop early. Treat a need for `null` queue elements as a design smell; use a sentinel object or `Optional` wrapper instead.

---



# Chapter 6: Map Implementations Deep Dive

## 6.1 HashMap

### What
`HashMap` is the most commonly used Map implementation, providing **O(1) average-case** operations. It stores key-value pairs in an **array of buckets** using hashing.

### Internal Data Structure (Java 8+)
```java
public class HashMap<K,V> extends AbstractMap<K,V> implements Map<K,V> {
    
    static final int DEFAULT_INITIAL_CAPACITY = 16;    // Must be power of 2
    static final int MAXIMUM_CAPACITY = 1 << 30;
    static final float DEFAULT_LOAD_FACTOR = 0.75f;
    static final int TREEIFY_THRESHOLD = 8;            // LinkedList -> Tree
    static final int UNTREEIFY_THRESHOLD = 6;          // Tree -> LinkedList
    static final int MIN_TREEIFY_CAPACITY = 64;
    
    transient Node<K,V>[] table;      // The bucket array
    transient int size;
    int threshold;                     // capacity * loadFactor
    final float loadFactor;
    
    // Basic Node (linked list node)
    static class Node<K,V> implements Map.Entry<K,V> {
        final int hash;
        final K key;
        V value;
        Node<K,V> next;
    }
    
    // TreeNode (red-black tree node, used when bucket has > 8 entries)
    static final class TreeNode<K,V> extends LinkedHashMap.Entry<K,V> {
        TreeNode<K,V> parent;
        TreeNode<K,V> left;
        TreeNode<K,V> right;
        TreeNode<K,V> prev;
        boolean red;
    }
}
```

### Properties

| Property | Value |
|---|---|
| Default capacity | 16 |
| Load factor | 0.75 |
| Allows null key | Yes (one) |
| Allows null values | Yes (multiple) |
| Thread-safe | No |
| Ordering | No guarantee |
| Duplicate keys | No (overwrites value) |

### Enterprise Usage
```java
@Service
public class InMemoryCacheService<K, V> {
    private final Map<K, CacheEntry<V>> cache = new HashMap<>();
    
    public void put(K key, V value, Duration ttl) {
        cache.put(key, new CacheEntry<>(value, Instant.now().plus(ttl)));
    }
    
    public Optional<V> get(K key) {
        CacheEntry<V> entry = cache.get(key);
        if (entry == null || entry.isExpired()) {
            cache.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry.getValue());
    }
}
```

> **Architect's Note:** `InMemoryCacheService` illustrates the API, but it contains three defects that regularly cause production incidents:
> 1. **Thread safety:** a `@Service` is a singleton shared by all request threads; concurrent `put` on a `HashMap` can lose entries or corrupt the table (see Section 7.7 and Chapter 24.3).
> 2. **Unbounded growth:** expired entries are removed only when the same key is read again. Keys that are never read again stay forever -- a slow memory leak.
> 3. **Race between check and remove:** another thread may refresh the entry between `isExpired()` and `remove(key)`, deleting a fresh value.
>
> The production equivalent is a single line of Caffeine, which provides bounds, expiry, thread safety and statistics:
>
> ```java
> Cache<K, V> cache = Caffeine.newBuilder()
>         .maximumSize(10_000)
>         .expireAfterWrite(Duration.ofMinutes(5))
>         .recordStats()
>         .build();
> ```
>
> See Chapter 20 for cache design in depth.

### Deep Theory: HashMap Initial Capacity Calculation

```java
// The CORRECT formula to avoid ANY resizing:
int expectedSize = 1000;
int capacity = (int)(expectedSize / 0.75f) + 1; // = 1334
Map<K,V> map = new HashMap<>(capacity);

// But HashMap rounds UP to the nearest power of 2:
// 1334 -> 2048 (next power of 2)
// So you get capacity=2048, threshold=1536, which comfortably holds 1000

// Java 19+ provides a convenience method:
Map<K,V> map = HashMap.newHashMap(expectedSize); // Does the math for you

// WRONG: Common mistake
Map<K,V> map = new HashMap<>(1000); // Threshold = 750, resizes at 750 entries!
```

**Production Impact:** A HashMap created to hold 10,000 entries with default capacity will resize 10 times (16->32->...->16384). Each resize rehashes ALL entries. Pre-sizing eliminates this completely.

> **Production Insight:** Presizing has a cost on the other side too. The table length is rounded up to a power of two and iteration visits every slot, so a map presized for 1,000,000 entries but holding 100 is slow to iterate, slow to `clear()`, and keeps a ~4 MB table alive (and, on G1, possibly a humongous one). Presize to the **expected** size, not the theoretical maximum. For reference data loaded once at startup, build with `HashMap.newHashMap(n)` and then publish `Map.copyOf(map)` -- the immutable copy is sized exactly and is safe to share across threads. Full sizing math is in Chapter 15.6.


---

## 6.2 LinkedHashMap

### What
`LinkedHashMap` extends `HashMap` and maintains a **doubly-linked list** through all entries, preserving either **insertion order** or **access order**.

### Internal Data Structure
```java
public class LinkedHashMap<K,V> extends HashMap<K,V> implements Map<K,V> {
    
    // Extends HashMap.Node with before/after pointers
    static class Entry<K,V> extends HashMap.Node<K,V> {
        Entry<K,V> before, after; // Doubly-linked list pointers
    }
    
    transient LinkedHashMap.Entry<K,V> head; // Eldest entry
    transient LinkedHashMap.Entry<K,V> tail; // Newest entry
    final boolean accessOrder; // true = access-order, false = insertion-order
}
```

### LRU Cache Using LinkedHashMap
```java
public class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int maxSize;
    
    public LRUCache(int maxSize) {
        super(maxSize, 0.75f, true); // accessOrder = true
        this.maxSize = maxSize;
    }
    
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > maxSize; // Remove oldest when capacity exceeded
    }
}

// Usage in Spring Boot
@Service
public class SessionCacheService {
    private final Map<String, UserSession> sessionCache = 
        Collections.synchronizedMap(new LRUCache<>(1000));
    
    public void createSession(String token, UserSession session) {
        sessionCache.put(token, session);
    }
    
    public Optional<UserSession> getSession(String token) {
        return Optional.ofNullable(sessionCache.get(token));
        // get() moves entry to tail (most recently accessed)
    }
}
```

### Deep Theory: Access-Order LinkedHashMap for Production LRU Caches

```
Key insight: removeEldestEntry() is called AFTER every put() operation.

Flow when accessOrder=true and maxSize=3:

put(A)  -> [A]           removeEldestEntry? size=1 <= 3, no
put(B)  -> [A, B]        removeEldestEntry? size=2 <= 3, no
put(C)  -> [A, B, C]     removeEldestEntry? size=3 <= 3, no
get(A)  -> [B, C, A]     A moves to tail (most recently accessed)
put(D)  -> [C, A, D]     removeEldestEntry? size=4 > 3, YES -> removes B (head)
                          B was least recently accessed
```

**Thread Safety Warning:** LinkedHashMap is NOT thread-safe. Always wrap with `Collections.synchronizedMap()` or use `ConcurrentHashMap` with manual LRU tracking.

> **Architect's Note:** Two clarifications that matter in production. First, with `accessOrder = true`, even `get()` is a **structural modification** (it moves the entry to the tail), so *every* access -- reads included -- must hold the lock; a `ReadWriteLock` does not help because reads also write. Second, "ConcurrentHashMap with manual LRU tracking" is far harder than it sounds (you must keep a concurrent recency order consistent with the map under races). In practice: a synchronized `LinkedHashMap` for small, low-contention caches, and Caffeine for anything on a hot path -- it is concurrent, bounded, and its W-TinyLFU policy usually achieves a better hit rate than pure LRU.


---

## 6.3 TreeMap

### What
`TreeMap` is a **Red-Black Tree** based NavigableMap implementation. Keys are stored in **sorted order** (natural ordering or custom Comparator).

### Time Complexity

| Operation | Time Complexity |
|---|---|
| `put(k, v)` | O(log n) |
| `get(k)` | O(log n) |
| `remove(k)` | O(log n) |
| `containsKey(k)` | O(log n) |
| `firstKey()` / `lastKey()` | O(log n) |
| `floorKey()` / `ceilingKey()` | O(log n) |

### Enterprise Usage
```java
@Service
public class TimeSeriesService {
    
    // TreeMap for time-ordered data with range queries
    private final TreeMap<Instant, MetricValue> metrics = new TreeMap<>();
    
    public void record(Instant timestamp, MetricValue value) {
        metrics.put(timestamp, value);
    }
    
    // Range query - get metrics within time window
    public NavigableMap<Instant, MetricValue> getMetricsInRange(
            Instant from, Instant to) {
        return metrics.subMap(from, true, to, true);
    }
    
    // Get latest metric before a timestamp
    public Map.Entry<Instant, MetricValue> getLatestBefore(Instant timestamp) {
        return metrics.floorEntry(timestamp);
    }
}
```

---

> **Architect's Note:** Production refinements for `TimeSeriesService`:
> - **Concurrency:** `TreeMap` is not thread-safe; if `record` is called from request threads, use `ConcurrentSkipListMap`, which offers the same `NavigableMap` API (`subMap`, `floorEntry`, `headMap`) with lock-free concurrent access.
> - **Unbounded growth:** a time series must have retention. Navigable views make eviction cheap: `metrics.headMap(cutoff).clear()` removes everything older than the cutoff in one call.
> - **Live views:** `subMap(...)` returns a **view** backed by the map, not a copy. Returning it to a controller that serializes it while another thread records new values leads to inconsistent results (or `ConcurrentModificationException` with `TreeMap`). Return `new TreeMap<>(metrics.subMap(...))` or an immutable list of DTOs.
> - **Duplicate timestamps:** two metrics with the same `Instant` overwrite each other. If that is possible, key by `(timestamp, sequence)` or store a list per timestamp.
>
> ```java
> private final ConcurrentNavigableMap<Instant, MetricValue> metrics = new ConcurrentSkipListMap<>();
>
> @Scheduled(fixedRate = 60_000)
> public void enforceRetention() {
>     metrics.headMap(Instant.now().minus(Duration.ofHours(24))).clear();  // O(k log n) for k removed
> }
> ```

> **Architect's Note:** Reach for `TreeMap` when the business question is about ranges or neighbours: "which tariff applies at this timestamp" (`floorEntry`), "which node owns this hash" (`ceilingEntry` on a consistent-hash ring), "events between t1 and t2" (`subMap`). These are O(log n) one-liners that otherwise become error-prone loops. For concurrent access use `ConcurrentSkipListMap`.


---

## 6.4 Hashtable (Legacy)

### What
`Hashtable` is a legacy synchronized Map implementation from Java 1.0. **Do not use in modern code.**

| Feature | HashMap | Hashtable |
|---|---|---|
| Synchronization | Not synchronized | All methods synchronized |
| Null keys | Allows one null key | Does NOT allow null key |
| Null values | Allows null values | Does NOT allow null values |
| Performance | Faster | Slower (sync overhead) |
| Iterator | Fail-fast Iterator | Fail-safe Enumerator + Fail-fast Iterator |
| Extends | AbstractMap | Dictionary (legacy) |
| Introduced | Java 1.2 | Java 1.0 |

---

## 6.5 ConcurrentHashMap

### What
`ConcurrentHashMap` is a **thread-safe** HashMap designed for high concurrency. Unlike `Hashtable`, it does NOT lock the entire map.

### Java 8+ Implementation
```java
// Java 8+ uses CAS (Compare-And-Swap) + synchronized on individual bins
// No more Segment-based locking from Java 7

// Simplified structure
public class ConcurrentHashMap<K,V> extends AbstractMap<K,V>
        implements ConcurrentMap<K,V> {
    
    transient volatile Node<K,V>[] table;
    
    // put operation uses CAS for empty bins, synchronized for occupied bins
    final V putVal(K key, V value, boolean onlyIfAbsent) {
        // 1. Compute hash
        // 2. If bin is empty -> CAS to insert (no lock!)
        // 3. If bin is occupied -> synchronized(bin_head) { insert into chain/tree }
        // 4. If chain length > TREEIFY_THRESHOLD -> convert to tree
    }
}
```

### Key Features
- **No null keys or values** (unlike HashMap)
- **CAS operations** for empty bucket insertion (lock-free)
- **Per-bucket synchronization** for occupied buckets
- **Atomic compound operations**: `putIfAbsent()`, `compute()`, `merge()`

### Enterprise Usage
```java
@Component
public class RateLimiter {
    private final ConcurrentHashMap<String, AtomicInteger> requestCounts = 
        new ConcurrentHashMap<>();
    private final int maxRequestsPerMinute;
    
    public boolean isAllowed(String clientId) {
        AtomicInteger count = requestCounts.computeIfAbsent(
            clientId, k -> new AtomicInteger(0)
        );
        return count.incrementAndGet() <= maxRequestsPerMinute;
    }
    
    @Scheduled(fixedRate = 60000)
    public void resetCounts() {
        requestCounts.clear();
    }
}

// Concurrent cache with atomic compute
@Service
public class MetricsService {
    private final ConcurrentHashMap<String, LongAdder> counters = 
        new ConcurrentHashMap<>();
    
    public void increment(String metricName) {
        counters.computeIfAbsent(metricName, k -> new LongAdder()).increment();
    }
    
    public Map<String, Long> getSnapshot() {
        Map<String, Long> snapshot = new HashMap<>();
        counters.forEach((key, value) -> snapshot.put(key, value.sum()));
        return snapshot;
    }
}
```

> **Production Insight:** The `RateLimiter` above is a correct use of `ConcurrentHashMap` atomics but not a production rate limiter:
> - **Fixed window bursts:** a client can send the full quota at 00:59 and again at 01:00 -- twice the limit within two seconds. Sliding windows or token buckets avoid this.
> - **Unbounded key cardinality:** keys come from clients. An attacker rotating random client ids grows the map until the next `clear()`; between resets it can hold millions of entries. Bound it (Caffeine with `expireAfterAccess`) or key by an authenticated identity.
> - **Per-pod limits:** with 10 replicas, each pod enforces the limit independently, so the effective limit is 10x. Distributed limits belong in the API gateway or a shared store (for example Redis-backed token buckets via Bucket4j).
>
> `MetricsService` shows the right counter pattern: `computeIfAbsent(...).increment()` on a `LongAdder` is lock-free on the hot path and scales under contention far better than `AtomicLong`. In a Spring Boot service, prefer Micrometer counters, which are built on the same idea and are exported to your monitoring system.

### Deep Theory: ConcurrentHashMap Cooperative Resize (Transfer)

```
When ConcurrentHashMap needs to resize:

1. Thread A triggers resize, creates new table (2x capacity)
2. Thread A sets transferIndex = old table length
3. Thread A starts migrating bins from right to left

4. Thread B tries to put() into a bin being migrated
5. Thread B sees ForwardingNode marker in old table
6. Thread B HELPS with migration (steals a chunk of bins)

7. Thread C tries to get() from a migrated bin
8. Thread C follows ForwardingNode to new table (no blocking!)

Result: Resize is parallelized across multiple threads.
Reads NEVER block during resize.
```

**Why ConcurrentHashMap forbids null keys/values:**
```java
// With null values, you can't distinguish between:
map.get("key") == null  // Does key not exist? Or is value null?

// HashMap solves this with containsKey(), but ConcurrentHashMap can't:
// Between containsKey() and get(), another thread might modify the map
// This race condition is unsolvable with null values
// So ConcurrentHashMap simply forbids them
```

### Interview Questions for Map Implementations

**Q: Why is HashMap capacity always a power of 2?**
A: So that `hash & (capacity - 1)` can be used instead of `hash % capacity`. Bitwise AND is a single CPU instruction, while modulo requires division -- about 20x slower. Power-of-2 ensures `capacity - 1` produces a bitmask (e.g., 15 = 0000 1111).

**Q: A HashMap with 10M entries is taking 800MB of memory. How do you optimize?**
A: 1) Pre-size to avoid resize copies. 2) Use primitive-specialized maps (Eclipse Collections IntObjectHashMap). 3) Use DTO/record keys instead of complex objects. 4) Consider off-heap storage (Chronicle Map). 5) Use WeakHashMap if entries can be GC'd. 6) Evaluate if all 10M entries need to be in memory.

> **Architect's Note:** `ConcurrentHashMap` makes each operation atomic, not your algorithm. `get` followed by `put` is still a race; use `compute`, `merge` and `computeIfAbsent`. Keep the functions passed to them short and non-blocking: they run while the bin is locked, and a remote call inside `computeIfAbsent` stalls other keys in that bin. It also rejects `null` keys and values by design, so that `get() == null` unambiguously means "absent" under concurrency.


---

## 6.6 WeakHashMap

### What
A Map implementation with **weak references** for keys. Entries are automatically removed when keys are no longer referenced elsewhere (garbage collected).

### When to Use
- Caches where entries should be garbage collected when keys are no longer in use
- Canonical mapping (identity caches)
- Metadata association with objects whose lifecycle you don't control

```java
// Example: Associating metadata with objects
WeakHashMap<Thread, ThreadMetadata> threadMetadata = new WeakHashMap<>();

Thread t = new Thread(runnable);
threadMetadata.put(t, new ThreadMetadata("worker-1"));

// When thread 't' is no longer referenced and GC'd,
// the entry is automatically removed from the map
```

> **Architect's Note:** `WeakHashMap` is frequently misused as a cache. Its pitfalls: (1) only **keys** are weak -- if the value references the key (directly or indirectly), the entry is never collected; (2) stale entries are expunged only when the map is accessed, so an idle map keeps its values; (3) keys that are interned or otherwise strongly reachable (string literals, enum constants, cached `Integer`s) are never collected; (4) it is not thread-safe, and `Collections.synchronizedMap` around it serializes all access. Use it for *metadata attached to objects whose lifecycle you do not control*; use a bounded cache (Chapter 20) for caching. For per-class metadata, `ClassValue` is the purpose-built, class-loader-safe alternative.


---

## 6.7 IdentityHashMap

### What
Uses **reference equality** (`==`) instead of **object equality** (`equals()`) for comparing keys. Two keys are equal only if they are the exact same object reference.

```java
IdentityHashMap<String, Integer> map = new IdentityHashMap<>();
String s1 = new String("hello");
String s2 = new String("hello");

map.put(s1, 1);
map.put(s2, 2);

System.out.println(map.size()); // 2! (s1 != s2 by reference)
// Regular HashMap would give size = 1
```

### When to Use
- Serialization frameworks (tracking object identity, not equality)
- Object graph traversal (avoiding infinite loops)
- Performance optimization when reference equality is sufficient

---

## 6.8 EnumMap

### What
A specialized Map for **enum keys**, internally using an **array** indexed by enum ordinal values. Extremely fast and memory-efficient.

```java
public enum OrderStatus { PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED }

// EnumMap usage
EnumMap<OrderStatus, List<Order>> ordersByStatus = new EnumMap<>(OrderStatus.class);
for (OrderStatus status : OrderStatus.values()) {
    ordersByStatus.put(status, new ArrayList<>());
}

// Enterprise usage
@Service
public class OrderDashboardService {
    
    public Map<OrderStatus, Long> getOrderStatistics() {
        EnumMap<OrderStatus, Long> stats = new EnumMap<>(OrderStatus.class);
        
        for (OrderStatus status : OrderStatus.values()) {
            stats.put(status, orderRepository.countByStatus(status));
        }
        return stats;
    }
}
```

### Performance
All operations are **O(1)** - direct array access by ordinal index. No hashing needed.

> **Production Insight:** `EnumMap` iterates in **declaration order** of the enum constants, which makes JSON output and reports deterministic -- an advantage over `HashMap` that is easy to overlook. It is also an excellent default for `Collectors.groupingBy` when the key is an enum: `groupingBy(Order::getStatus, () -> new EnumMap<>(OrderStatus.class), counting())`. Note that `getOrderStatistics()` above issues one query per status; a single `GROUP BY status` query mapped into an `EnumMap` is the production version.


---

# Chapter 7: HashMap Internals - The Complete Deep Dive

## 7.1 Hashing Mechanism

### hash() Function
```java
static final int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
}
```

**Why XOR with upper 16 bits?**
The bucket index is computed as: `index = hash & (capacity - 1)`. For small capacities (e.g., 16), only the lower 4 bits matter. The XOR spreads the influence of higher bits to lower bits, reducing collisions.

```
hashCode():    1010 1100 0011 0111 1001 0101 1110 0010
h >>> 16:      0000 0000 0000 0000 1010 1100 0011 0111
XOR result:    1010 1100 0011 0111 0011 1001 1101 0101
                                    ^ Higher bits affect lower bits
```

### Bucket Index Calculation
```java
// index = hash & (n - 1)  where n = table.length (always power of 2)
// This is equivalent to hash % n but FASTER (bitwise AND vs modulo)

// Example with capacity = 16 (n-1 = 15 = 0000 1111)
hash = 0011 1001 1101 0101
n-1  = 0000 0000 0000 1111
AND  = 0000 0000 0000 0101  -> bucket index = 5
```

## 7.2 Bucket Structure

```
HashMap table (array of Node/TreeNode):

Index 0:  null
Index 1:  [K1,V1] -> [K5,V5] -> null          (LinkedList, 2 entries)
Index 2:  null
Index 3:  [K2,V2] -> null                      (LinkedList, 1 entry)
Index 4:  null
Index 5:  [K3,V3] -> [K7,V7] -> ... -> [K15,V15] (TreeNode, >8 entries)
...
Index 15: [K4,V4] -> null
```

## 7.3 put() Operation - Step by Step

```java
map.put("name", "John");
```

**Step 1:** Calculate hash
```java
int hash = hash("name"); // "name".hashCode() ^ ("name".hashCode() >>> 16)
```

**Step 2:** Find bucket index
```java
int index = hash & (table.length - 1);
```

**Step 3:** Check bucket
```java
if (table[index] == null) {
    // Empty bucket - create new Node
    table[index] = new Node<>(hash, "name", "John", null);
} else {
    // Collision - bucket is occupied
    Node<K,V> p = table[index];
    
    // Check if key already exists
    if (p.hash == hash && (p.key == key || key.equals(p.key))) {
        // Key exists - update value
        p.value = "John";
    } else {
        // Key doesn't exist - add to chain
        // If chain is LinkedList -> append to end
        // If chain is TreeNode -> insert into Red-Black tree
        
        // After insertion, check chain length
        if (chainLength >= TREEIFY_THRESHOLD - 1) {  // >= 7
            treeifyBin(table, hash); // Convert to Red-Black tree
        }
    }
}
```

**Step 4:** Check if resize needed
```java
if (++size > threshold) { // threshold = capacity * loadFactor
    resize(); // Double the capacity
}
```

## 7.4 Collision Resolution

### Phase 1: Chaining with LinkedList (length < 8)
```
Bucket[5]: [K1,V1] -> [K2,V2] -> [K3,V3] -> null
           All have same bucket index but different keys
```

### Phase 2: Treeification (length >= 8 AND capacity >= 64)
```
When chain length reaches TREEIFY_THRESHOLD (8):
- If table capacity < MIN_TREEIFY_CAPACITY (64): RESIZE instead
- If table capacity >= 64: Convert LinkedList to Red-Black Tree

Bucket[5]:          [K5]
                   /    \
                [K2]    [K8]
               /   \      \
            [K1]  [K3]   [K9]
```

### Phase 3: Untreeification (length <= 6)
When a tree is reduced to UNTREEIFY_THRESHOLD (6) or fewer nodes (via removal), it's converted back to a LinkedList.

> **Architect's Note:** Treeification is a defense against *bad luck*, not a performance feature. A `TreeNode` is roughly 56 bytes versus 32 for a regular `Node`, and the tree orders colliding keys efficiently only if they are `Comparable` (otherwise it falls back to class-name and identity-hash tie-breaking, and lookups may have to search both subtrees). With a reasonable `hashCode`, the probability of a bin reaching 8 entries at load factor 0.75 is about 0.00000006 -- so if you see many `HashMap$TreeNode` instances in a heap histogram, you have either a poor `hashCode` or someone deliberately sending colliding keys. Chapter 17 covers both diagnosis and hash-flooding defenses.

## 7.5 Load Factor and Rehashing

### Load Factor
```
Load Factor = number_of_entries / number_of_buckets

Default load factor = 0.75f
- At 75% capacity, HashMap resizes
- This is a balance between space and time efficiency

Higher load factor (e.g., 0.9):
  + Less memory usage
  - More collisions, slower lookups

Lower load factor (e.g., 0.5):
  + Fewer collisions, faster lookups
  - More memory usage
```

### Resizing (Rehashing)
```java
// When size > threshold (capacity * loadFactor):
// 1. Create new table with DOUBLE capacity
// 2. Rehash ALL entries into new table
// 3. Because capacity changed, bucket indices change

// Example:
// Old capacity = 16: index = hash & 15  (0000 1111)
// New capacity = 32: index = hash & 31  (0001 1111)

// Clever optimization in Java 8:
// Each entry either stays in same index OR moves to (oldIndex + oldCapacity)
// This is determined by a single bit check: (hash & oldCapacity) == 0 ?
```

### Resize Growth Pattern
```
Capacity:  16 -> 32 -> 64 -> 128 -> 256 -> 512 -> 1024 -> ...
Threshold: 12 -> 24 -> 48 ->  96 -> 192 -> 384 ->  768 -> ...
(at load factor 0.75)
```

> **Production Insight:** Resizing a large map is expensive for the thread doing it: it allocates a table twice the size and re-buckets every entry. In a latency-sensitive service that grows a multi-million-entry map lazily during the first requests, this shows up as p99 spikes and an allocation burst (possibly a humongous allocation in G1). Build big maps at startup, pre-sized, and publish them immutably.


## 7.6 Java 8 Improvements in HashMap

| Feature | Java 7 | Java 8 |
|---|---|---|
| Collision handling | LinkedList only | LinkedList + Red-Black Tree |
| Worst-case get() | O(n) | O(log n) |
| Hash function | Complex (multiple shifts/XORs) | Simplified (single XOR with upper 16 bits) |
| Resize distribution | Rehash all entries | Bit-check optimization (stays or moves) |
| Insertion in chain | Head insertion | Tail insertion |

**Why tail insertion matters:**
- Java 7 (head insertion): Under concurrent resize, can create **infinite loops** in the linked list (circular reference)
- Java 8 (tail insertion): Maintains insertion order within bucket, avoids circular reference issue


## 7.7 Null Key Handling
```java
// HashMap allows ONE null key - it always goes to bucket index 0
static final int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
    // null -> hash = 0 -> bucket index = 0
}
```

### Deep Theory: HashMap Java 7 Infinite Loop Bug

In Java 7, HashMap used **head insertion** during resize. Under concurrent access, this could create a circular linked list:

```
Before resize: bucket[5] -> A -> B -> null

Thread 1 starts resize:     Thread 2 starts resize:
  Reads A.next = B            Reads A.next = B
  Inserts B at head           Inserts B at head  
  Then inserts A at head      Then inserts A at head
  
Result: A.next = B, B.next = A  -- INFINITE LOOP!

Any subsequent get() that hits this bucket hangs the CPU at 100%.
```

**Java 8 fix:** Uses **tail insertion** -- new entries are appended to the end of the chain. This maintains order and prevents circular references. However, HashMap is still NOT thread-safe. Always use ConcurrentHashMap for concurrent access.

> **Production Insight:** The Java 8 fix removed the *resize loop*, but unsynchronized concurrent use of `HashMap` is still undefined behaviour. Observed failures on Java 8-21 include lost updates, `size()` drifting from the real entry count, entries that `get()` cannot find, `ClassCastException` between `Node` and `TreeNode` during treeification, and threads spinning at 100% CPU inside `HashMap$TreeNode` methods. The thread-dump signature -- several `RUNNABLE` threads with identical stacks inside `HashMap` across consecutive dumps -- is distinctive; Chapter 24.3 walks through such an incident.

### Interview Questions for HashMap/TreeMap Internals

**Q: Walk through what happens internally when you call `map.get("hello")` on a HashMap with 1 million entries.**
A: 1) Compute hash: `"hello".hashCode() ^ (hashCode >>> 16)`. 2) Find bucket: `hash & (table.length - 1)`. 3) If bucket is empty, return null. 4) If first node's key matches (by hash AND equals), return its value. 5) If first node is TreeNode, search the Red-Black tree in O(log n). 6) Otherwise, traverse the linked list comparing each node. Total: O(1) average, O(log n) worst case.

**Q: How does ConcurrentHashMap.size() work without locking?**
A: It uses a `baseCount` field updated via CAS plus a `CounterCell[]` array (similar to `LongAdder`). Under contention, each thread increments its own CounterCell, avoiding a bottleneck. `size()` sums `baseCount + all CounterCells`. This is an eventually-consistent count.

---

# Chapter 8: TreeMap, LinkedHashMap, and ConcurrentHashMap Internals

## 8.1 TreeMap Internals - Red-Black Tree

### What is a Red-Black Tree?
A **self-balancing binary search tree** with the following properties:
1. Every node is either **RED** or **BLACK**
2. The **root** is always BLACK
3. Every **null leaf** (NIL) is BLACK
4. If a node is RED, both its children must be BLACK (no two consecutive red nodes)
5. Every path from a node to any descendant NIL has the **same number of black nodes** (black-height)

### Visualization
```
          [40:BLACK]
         /          \
    [20:RED]       [60:RED]
    /      \       /      \
[10:BLK] [30:BLK] [50:BLK] [70:BLK]
```

### Balancing Operations

**Left Rotation:**
```
    x                y
   / \      ->      / \
  a   y           x   c
     / \         / \
    b   c       a   b
```

**Right Rotation:**
```
      y             x
     / \     ->     / \
    x   c         a   y
   / \               / \
  a   b             b   c
```

### TreeMap put() Process
1. If tree is empty -> create root node (BLACK)
2. Traverse tree comparing keys using `compareTo()` or `Comparator`
3. Insert new node as RED leaf
4. Fix violations (recolor and rotate)

### Time Complexity
All operations (get, put, remove) are **O(log n)** guaranteed because the tree height is always ≤ 2·log₂(n+1).

---

> **Architect's Note:** Red-black trees guarantee O(log n), but every level is a dependent pointer load. A `TreeMap` with 1 million entries needs roughly 20-40 node visits per lookup, many of them cache misses, which is why `TreeMap.get` is typically several times slower than `HashMap.get`. Use `TreeMap` when you need **ordering or range queries**, not as a general-purpose map. For read-only sorted data, a sorted array or `List` with `Collections.binarySearch` is more compact and more cache-friendly.

## 8.2 LinkedHashMap Internals

### Insertion Order Tracking
```java
// Each entry has before/after pointers forming a doubly-linked list
// Overlaid on top of the normal HashMap bucket structure

// HashMap structure:
// Bucket[0]: [A] -> [D] -> null
// Bucket[1]: [B] -> null
// Bucket[2]: [C] -> null

// LinkedHashMap adds: head ↔ A ↔ B ↔ C ↔ D ↔ tail (insertion order)
```

### Access Order Mode
```java
// When accessOrder = true:
LinkedHashMap<String, String> map = new LinkedHashMap<>(16, 0.75f, true);
map.put("A", "1"); // Order: A
map.put("B", "2"); // Order: A, B
map.put("C", "3"); // Order: A, B, C

map.get("A");      // Order: B, C, A  (A moved to tail)
map.get("B");      // Order: C, A, B  (B moved to tail)
```

### removeEldestEntry Hook
```java
// Called after every put() operation
protected boolean removeEldestEntry(Map.Entry<K,V> eldest) {
    return false; // Default: never remove
}

// Override for LRU cache behavior:
// return size() > maxCapacity;
```

---

## 8.3 ConcurrentHashMap Internals (Java 8+)

### Architecture
```
ConcurrentHashMap uses fine-grained locking:

table[] (volatile Node array)
  |
  [0] -> null
  [1] -> Node -> Node -> null       (synchronized on first node of bin)
  [2] -> TreeBin -> TreeNodes      (synchronized on TreeBin)
  [3] -> null
  ...
  [n] -> ForwardingNode            (indicates resize in progress)
```

### Concurrency Mechanisms

**1. CAS (Compare-And-Swap) for empty bins:**
```java
// If bucket is empty, use CAS to atomically insert
// No lock needed! This is the fast path
if (casTabAt(tab, i, null, new Node<>(hash, key, value)))
    break;
```

**2. synchronized on bin head for occupied bins:**
```java
// If bucket is occupied, lock only the first node of that bin
synchronized (f) {  // f = first node in bucket
    // Insert into chain or tree
}
// Other buckets remain unlocked - high concurrency!
```

**3. Volatile reads for visibility:**
```java
// table is declared as volatile
transient volatile Node<K,V>[] table;

// Reads use volatile access (Unsafe.getObjectVolatile)
// Ensures visibility of writes across threads
```

### Bulk Operations (Java 8+)
```java
ConcurrentHashMap<String, Long> map = new ConcurrentHashMap<>();

// Parallel forEach
map.forEach(4, // parallelism threshold
    (key, value) -> System.out.println(key + ": " + value)
);

// Parallel search
String result = map.search(4,
    (key, value) -> value > 1000 ? key : null
);

// Parallel reduce
long total = map.reduceValues(4, Long::sum);
```

### ConcurrentHashMap vs Collections.synchronizedMap

| Feature | ConcurrentHashMap | synchronizedMap |
|---|---|---|
| Locking | Per-bin | Entire map |
| Read locking | No locks (volatile reads) | Full lock |
| Concurrency level | High (many threads) | Low (one at a time) |
| Null keys/values | NOT allowed | Depends on wrapped map |
| Iteration | Weakly consistent | Fail-fast |
| Atomic operations | Yes (compute, merge, etc.) | No |
| Performance | Excellent under contention | Poor under contention |

> **Architect's Note:** A precision point for interviews and design reviews: since Java 8, `Collections.synchronizedMap` overrides `putIfAbsent`, `compute`, `computeIfAbsent`, `merge` and friends to run under its mutex, so those individual calls **are** atomic. What it cannot give you is concurrency (one lock for the whole map) or safe iteration -- you must still wrap iteration in `synchronized (map) { ... }`. Separately, `ConcurrentHashMap`'s bulk operations (`forEach`, `search`, `reduce` with a `parallelismThreshold`) run on the shared `ForkJoinPool.commonPool()` when the map is larger than the threshold. In request-handling code, pass `Long.MAX_VALUE` as the threshold to keep them sequential and avoid competing with every parallel stream in the JVM.

> **Production Insight:** `size()` on a `ConcurrentHashMap` sums striped counter cells and is only an estimate while updates are in flight; prefer `mappingCount()` for large maps and never use either as a concurrency guard (`if (map.size() < MAX) map.put(...)` will overshoot). For per-key counters under heavy contention store a `LongAdder` per key via `computeIfAbsent(k, x -> new LongAdder()).increment()`.


---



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
Need random access?         -> ArrayList
Need thread safety?         -> CopyOnWriteArrayList (read-heavy) or synchronizedList
Need queue/deque behavior?  -> ArrayDeque (NOT LinkedList)
Need stable sort order?     -> ArrayList
Legacy code requirement?    -> Vector (avoid if possible)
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
Need fastest operations?           -> EnumSet (if enum type) or HashSet
Need insertion order?              -> LinkedHashSet
Need sorted elements?              -> TreeSet
Need thread safety?                -> CopyOnWriteArraySet (small sets) or 
                                     Collections.synchronizedSet(new HashSet<>())
Need range queries on elements?    -> TreeSet (NavigableSet)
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
General purpose?                    -> HashMap
Need insertion order?               -> LinkedHashMap
Need sorted keys?                   -> TreeMap
Need thread safety?                 -> ConcurrentHashMap
Need LRU cache?                     -> LinkedHashMap (access order)
Need enum keys?                     -> EnumMap
Need auto-cleanup of unused keys?   -> WeakHashMap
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
set.contains(e2); // May return FALSE! (different hashCode -> different bucket)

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
// Adding 10,000 entries triggers multiple resizes: 16->32->64->...->16384

// GOOD: Pre-size based on expected elements
// capacity = expectedSize / loadFactor + 1
Map<String, Object> map = new HashMap<>(expectedSize * 4 / 3 + 1);

// BEST (Java 19+):
Map<String, Object> map = HashMap.newHashMap(expectedSize);

// 3. Use specialized collections for primitives (consider Eclipse Collections, Trove)
// Java collections box primitives: int -> Integer (16 bytes overhead per element)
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
// Input: Stream<Order>  ->  Output: Stream<String>
List<String> customerNames = orders.stream()
    .map(Order::getCustomerName)
    .collect(Collectors.toList());

// flatMap: One-to-many transformation (flattens nested structures)
// Input: Stream<Order>  ->  Output: Stream<OrderItem> (flattened)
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
// ArrayList -> Itr (array-based traversal)
// LinkedList -> ListItr (node-based traversal)
// HashSet -> HashMap.KeyIterator (bucket traversal)
// TreeSet -> TreeMap.KeyIterator (in-order traversal)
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
//   - get(int index) -> for immutable list
//   - get(int index) + set() + add() + remove() -> for mutable list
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

# Chapter 14: Build It Yourself -- Product Inventory Manager

> **Goal:** Build a complete Spring Boot Product Inventory Manager that demonstrates all major collection types in a real application.

## Concept Overview

Before writing code, understand what we are building and why each collection type matters:

| Component | Collection Used | Why This Collection |
|---|---|---|
| Product catalog | `ArrayList<Product>` | Ordered list with fast random access for browsing |
| Unique categories | `HashSet<String>` | Automatically prevents duplicate category names |
| Product lookup cache | `HashMap<String, Product>` | O(1) lookup by product SKU -- instant cache retrieval |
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
- `Spring Web` -> REST controllers (`@RestController`, `@GetMapping`)
- `Spring Data JPA` -> Database access via repositories
- `H2` -> In-memory database for development (no setup needed)
- `Lombok` -> Reduces boilerplate (`@Data`, `@Builder`, `@AllArgsConstructor`)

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
- `@Entity` + `@Table` -> maps Java class to database table
- `@Id` + `@GeneratedValue` -> auto-generated primary key
- `@PrePersist` -> lifecycle callback, runs before save
- `Comparable<Product>` -> enables natural ordering in sorted collections

---

## Step 3: Build the Inventory Service (Using ALL Collection Types)

**Concept:** The service layer contains business logic. Here we use different collections for different data access patterns.

```java
// src/main/java/com/app/service/InventoryService.java
@Service
public class InventoryService {

    // --- Collection 1: ArrayList ---
    // WHY ArrayList: We need an ordered list for product catalog browsing.
    // ArrayList gives O(1) random access, ideal for paginated API responses.
    private final List<Product> catalogCache = new ArrayList<>();

    // --- Collection 2: HashSet ---
    // WHY HashSet: Categories must be unique. HashSet automatically rejects
    // duplicates and provides O(1) lookup for "does this category exist?"
    private final Set<String> categories = new HashSet<>();

    // --- Collection 3: HashMap ---
    // WHY HashMap: We need instant O(1) product lookup by SKU.
    // This is our in-memory cache -- avoids hitting the database for every request.
    private final Map<String, Product> skuCache = new ConcurrentHashMap<>();

    // --- Collection 4: TreeMap ---
    // WHY TreeMap: Keys are automatically sorted. We can do range queries like
    // "find all products between $10 and $50" using subMap() in O(log n).
    private final TreeMap<BigDecimal, List<Product>> priceIndex = new TreeMap<>();

    // --- Collection 5: PriorityQueue ---
    // WHY PriorityQueue: Restock requests must be processed by urgency.
    // PriorityQueue always gives us the highest-priority request first.
    private final PriorityQueue<RestockRequest> restockQueue = new PriorityQueue<>(
        Comparator.comparing(RestockRequest::getPriority)     // Sort by priority (1=highest)
                  .thenComparing(RestockRequest::getRequestedAt)  // Then by time (oldest first)
    );

    // --- Collection 6: LinkedHashMap (LRU Cache) ---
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

    // --- Method using ArrayList + HashSet ---
    public void refreshCatalog() {
        List<Product> allProducts = productRepository.findAll();

        catalogCache.clear();
        catalogCache.addAll(allProducts);                     // ArrayList: ordered catalog

        categories.clear();
        allProducts.forEach(p -> categories.add(p.getCategory()));  // HashSet: unique categories
    }

    // --- Method using HashMap (O(1) lookup) ---
    public Product findBySku(String sku) {
        // Step 1: Check the cache first (O(1) lookup)
        Product cached = skuCache.get(sku);
        if (cached != null) return cached;

        // Step 2: Cache miss -> load from database
        Product product = productRepository.findBySku(sku)
            .orElseThrow(() -> new ProductNotFoundException(sku));

        // Step 3: Store in cache for future lookups
        skuCache.put(sku, product);
        return product;
    }

    // --- Method using TreeMap (range queries) ---
    public List<Product> findByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        // subMap returns all entries where key >= minPrice AND key <= maxPrice
        // This is O(log n) to find the range, then O(k) to iterate results
        return priceIndex.subMap(minPrice, true, maxPrice, true)
            .values()
            .stream()
            .flatMap(Collection::stream)    // Flatten List<List<Product>> to List<Product>
            .collect(Collectors.toList());
    }

    // --- Method using PriorityQueue ---
    public void submitRestockRequest(String sku, int quantity, int priority) {
        RestockRequest request = new RestockRequest(sku, quantity, priority, Instant.now());
        restockQueue.offer(request);   // offer() adds to the correct position by priority
    }

    public RestockRequest processNextRestock() {
        return restockQueue.poll();    // poll() returns and removes the highest-priority request
    }

    // --- Method using Collectors.groupingBy (Java 8 Streams + Map) ---
    public Map<String, Long> getProductCountByCategory() {
        return catalogCache.stream()
            .collect(Collectors.groupingBy(
                Product::getCategory,    // Group by category name
                Collectors.counting()    // Count products in each category
            ));
    }

    // --- Method using Comparator (sorting strategies) ---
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
    url: jdbc:h2:mem:inventorydb      # In-memory database -- data resets on restart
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

## Key Takeaways -- Which Collection When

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



# Chapter 15: Memory Footprint and Object Layout of Collections

> **Goal:** Be able to estimate, before writing a line of code, how many bytes a collection will cost in production -- and to prove the estimate with tools. At architect level, "it is O(1)" is not enough; you must also say "and it costs about 80 bytes per entry, so 20 million entries need about 1.6 GB of old generation".

## 15.1 Why Memory Is an Architecture Concern

### What
Every collection you keep alive longer than a request becomes part of the **live data set** -- the memory that survives garbage collection. The live data set drives:
- **Heap size**, which drives **container memory limits** and therefore **cloud cost**
- **GC pause times and CPU** (more live objects = more marking work, more card scanning)
- **Startup and warm-up time** (loading a 2 GB reference map takes time and allocates aggressively)
- **Failure modes** (OOMKilled pods, `OutOfMemoryError: Java heap space`, GC death spirals)

### Why
Most developers think in elements. The JVM thinks in **objects**, and each object has a header, alignment padding and references. A `HashMap<Long, Long>` does not store 16 bytes per entry (two longs) -- it stores roughly **80+ bytes per entry**, because each entry is three or four separate objects.

### How
Learn the layout rules once (Section 15.2), memorize a small table of per-entry costs (Section 15.4), and verify with JOL and heap histograms (Section 15.5).

## 15.2 Object Layout Fundamentals (HotSpot, 64-bit)

```
+--------------------------------------------------+
| Mark word (8 bytes)                              |  hash code, lock state, GC age
+--------------------------------------------------+
| Class pointer (4 bytes compressed / 8 bytes)     |  which class this object is
+--------------------------------------------------+
| Array length (4 bytes, arrays only)              |
+--------------------------------------------------+
| Fields (primitives and references)               |
+--------------------------------------------------+
| Padding up to a multiple of 8 bytes              |
+--------------------------------------------------+
```

| JVM configuration | Header (object) | Header (array) | Reference size | Typical when |
|---|---|---|---|---|
| Compressed oops + compressed class pointers (default) | 12 bytes | 16 bytes | 4 bytes | Heap below ~32 GB |
| No compressed oops | 12-16 bytes | 16-20 bytes | 8 bytes | Heap of ~32 GB or more, or `-XX:-UseCompressedOops` |
| Compact object headers (JDK 25, `-XX:+UseCompactObjectHeaders`) | 8 bytes | 12 bytes | 4 bytes | Opt-in on recent JDKs |

All numbers in this chapter assume the **default configuration** (12-byte header, 4-byte references, 8-byte alignment). Exact values depend on JVM version and flags -- treat them as approximate and verify with JOL.

### The 32 GB Cliff
With compressed oops, a 32-bit reference is shifted by 3 bits (8-byte alignment), so it can address 2^32 x 8 = 32 GB. Cross that limit and every reference doubles to 8 bytes:

```
Heap -Xmx31g  -> compressed oops ON  -> HashMap.Node = 32 bytes
Heap -Xmx33g  -> compressed oops OFF -> HashMap.Node = 48 bytes (approx.)

Result: a reference-heavy application can hold LESS data at 33 GB than at 31 GB.
```

> **Architect's Note:** If a service needs between 32 GB and ~48 GB of heap, it is usually better to stay at 31 GB and shard, or to move bulk data off-heap, than to cross the compressed-oops boundary. Check with `java -XX:+PrintFlagsFinal -Xmx40g -version | grep UseCompressedOops`.

## 15.3 The Cost of Boxing

Collections store **references**, so primitives are boxed:

| Type | Shallow size | Notes |
|---|---|---|
| `int` in `int[]` | 4 bytes | No object |
| `Integer` | 16 bytes | 12 header + 4 value; values -128..127 are cached by `Integer.valueOf` |
| `long` in `long[]` | 8 bytes | No object |
| `Long` | 24 bytes | 12 header + 8 value + 4 padding; -128..127 cached |
| `Double` | 24 bytes | Never cached |
| `Boolean` | 16 bytes | Only two instances when using `Boolean.valueOf` / autoboxing |
| Reference to any of the above | 4 bytes | Plus the object itself |

```java
// 1,000,000 ints, three ways (approximate, compressed oops)
int[] primitive = new int[1_000_000];               // ~4 MB
Integer[] boxed = new Integer[1_000_000];           // ~4 MB array + up to ~16 MB of Integer objects
List<Integer> list = new ArrayList<>(1_000_000);    // ~4 MB array + ~16 MB Integers + 24 bytes list
```

So `List<Integer>` costs roughly **5x** an `int[]` for large values, and every element access is a pointer dereference to a separately allocated object.

## 15.4 Per-Entry Footprint Reference Table

The table shows the **structural** cost per element/entry, excluding the key and value objects themselves (compressed oops, default load factor).

| Collection | Internal object per entry | Structural bytes per entry (approx.) | Notes |
|---|---|---|---|
| `ArrayList<E>` | none (slot in `Object[]`) | 4 - 6 | Up to 50% slack after growth; `trimToSize()` removes it |
| `ArrayDeque<E>` | none (slot in `Object[]`) | 4 - 8 | Circular array with spare capacity |
| `LinkedList<E>` | `Node` (item, next, prev) = 24 bytes | 24 | Plus no locality (Chapter 16) |
| `HashMap<K,V>` | `Node` (hash, key, value, next) = 32 bytes | 37 - 43 | Table slot 4 bytes / load factor, rounded to power of two |
| `HashSet<E>` | same `HashMap.Node` | 37 - 43 | Value is a shared `PRESENT` object |
| `LinkedHashMap<K,V>` | `Entry` (+ before, after) = 40 bytes | 45 - 51 | Extra 8 bytes for the doubly linked list |
| `TreeMap<K,V>` | `Entry` (key, value, left, right, parent, color) = 40 bytes | 40 | No table, but O(log n) pointer chasing |
| `ConcurrentHashMap<K,V>` | `Node` = 32 bytes | 37 - 43 | Plus counter cells under contention |
| Treeified `HashMap` bin | `TreeNode` = ~56 bytes | ~60 | Only in colliding bins |
| `EnumMap<K,V>` | none | 4 per enum constant | Array indexed by ordinal |
| `EnumSet<E>` (<= 64 constants) | none | 1 bit | Single `long` bitmask |
| fastutil `Int2IntOpenHashMap` | none | ~11 - 21 | Two `int[]` arrays, open addressing |

### Worked Example: 10 Million `Long -> Long` Entries

```
java.util.HashMap<Long, Long>
  HashMap.Node                      32 bytes
  Long key                          24 bytes
  Long value                        24 bytes
  table slot (2^24 slots / 10M)     ~6.7 bytes
  ----------------------------------------------
  Total per entry                   ~87 bytes   -> ~870 MB for 10M entries

fastutil Long2LongOpenHashMap (expected 10M, load factor 0.75)
  key long[2^24] + value long[2^24] = 2 x 134 MB = ~268 MB
  ----------------------------------------------
  Total per entry                   ~27 bytes   -> ~3x smaller, zero per-entry objects
```

### Worked Example: Strings as Keys

Since Java 9 (compact strings), a Latin-1 `String` is a `String` object plus a `byte[]`:

```
String object: 12 header + 4 value ref + 4 hash + 1 coder + 1 hashIsZero = 22 -> 24 bytes
byte[] for 10 ASCII chars: 16 header + 10 data = 26 -> 32 bytes
                                                 ---------
A 10-character SKU string                        ~56 bytes

HashMap<String, ProductDTO> entry with 10-char key:
  Node 32 + table ~6 + String 56 = ~94 bytes BEFORE counting the ProductDTO
```

> **Production Insight:** For maps with millions of short string keys, the keys often cost more than the map structure. Options: intern-like canonicalization of repeated keys (only for low-cardinality values), converting numeric-looking IDs to `long` and using a primitive map, or encoding composite keys into a single `long`.

## 15.5 Measuring Instead of Guessing: JOL and Heap Histograms

### JOL (Java Object Layout)

```xml
<dependency>
    <groupId>org.openjdk.jol</groupId>
    <artifactId>jol-core</artifactId>
    <version>0.17</version>
    <scope>test</scope>
</dependency>
```

```java
import org.openjdk.jol.info.ClassLayout;
import org.openjdk.jol.info.GraphLayout;
import org.openjdk.jol.vm.VM;

public class FootprintProbe {
    public static void main(String[] args) {
        System.out.println(VM.current().details());   // header size, oop mode, alignment

        // Shallow layout of a single class
        System.out.println(ClassLayout.parseClass(Class.forName("java.util.HashMap$Node"))
                                      .toPrintable());

        // Deep (retained) footprint of a populated structure
        Map<Long, Long> map = new HashMap<>();
        for (long i = 0; i < 100_000; i++) map.put(i, i);
        GraphLayout graph = GraphLayout.parseInstance(map);
        System.out.println(graph.toFootprint());       // per-class counts and sizes
        System.out.printf("bytes/entry = %.1f%n", (double) graph.totalSize() / map.size());
    }
}
```

Typical `toFootprint()` output (illustrative, will vary by JDK):

```
java.util.HashMap@...d footprint:
     COUNT       AVG       SUM   DESCRIPTION
         1   1048592   1048592   [Ljava.util.HashMap$Node;
    199872        24   4796928   java.lang.Long
    100000        32   3200000   java.util.HashMap$Node
         1        48        48   java.util.HashMap
    299874             9045568   (total)
```

Note that only ~199,872 `Long` objects exist for 200,000 boxed values: the values 0..127 come from the `Long` cache and are shared between key and value.

> **Architect's Note:** On recent JDKs, JOL may print warnings about attaching to itself or about field offsets. Run it in a unit test or a small scratch module, not in production. It is a design-time tool; the production equivalents are heap histograms and heap dumps.

### Heap Histograms in Production

```bash
# Live-object histogram (triggers a full GC -- use carefully on large heaps)
jcmd <pid> GC.class_histogram | head -30

#  num     #instances         #bytes  class name
#    1:      42000000     1344000000  java.util.HashMap$Node
#    2:      41000000      984000000  java.lang.Long
#    3:             1      268435472  [Ljava.util.HashMap$Node;
```

**Reading it like an architect:** if `HashMap$Node`, `Long`, `Integer` or `String` dominate the top of the histogram, you have a **data-structure problem**, not a "need more heap" problem.

## 15.6 Capacity Planning and Presizing Math

### HashMap / HashSet / LinkedHashMap Rules

```
table length   = smallest power of two >= requested capacity (tableSizeFor)
threshold      = table length x loadFactor (default 0.75)
resize trigger = when size exceeds threshold, table doubles and every entry is re-bucketed
allocation     = table allocated lazily on first put (constructor only records the size)
```

| Code | Table length | Threshold | Holds 1,000 entries without resize? |
|---|---|---|---|
| `new HashMap<>()` | 16 -> grows | 12 -> grows | No: 7 resizes (16 to 2048) |
| `new HashMap<>(1000)` | 1024 | 768 | No: resizes at entry 769 |
| `new HashMap<>(1334)` | 2048 | 1536 | Yes |
| `HashMap.newHashMap(1000)` (Java 19+) | 2048 | 1536 | Yes -- computes ceil(1000 / 0.75) for you |
| `HashSet.newHashSet(1000)` / `LinkedHashMap.newLinkedHashMap(1000)` (Java 19+) | 2048 | 1536 | Yes |

Number of resizes when growing from the default to N entries: about log2(N / 12). For 1 million entries that is ~17 full rehashes, each touching every entry inserted so far.

### ArrayList Rules

```
new ArrayList<>()      -> shares an empty array; first add allocates 10 slots
growth                 -> newCapacity = old + old/2 (1.5x)
new ArrayList<>(n)     -> allocates n slots EAGERLY (unlike HashMap)
resizes 10 -> 1,000,000 elements: ~29 grow operations, ~2M element copies in total
```

### The Opposite Mistake: Over-Presizing

```java
// ANTI-PATTERN: "presize generously" in a hot path
public List<ErrorDTO> validate(Request req) {
    List<ErrorDTO> errors = new ArrayList<>(10_000); // 40 KB allocated EVERY request
    ...                                               // usually 0-3 errors
    return errors;
}
// At 5,000 requests/s that is ~200 MB/s of pure garbage.
```

| Situation | Presize? |
|---|---|
| Size known exactly (converting a list of entities to DTOs) | Yes, exact size |
| Size estimable (rows from a query with LIMIT 500) | Yes, the estimate |
| Usually tiny, occasionally huge | No -- use default, or `List.of()` for the empty case |
| Long-lived map loaded once at startup with N entries | Yes, `HashMap.newHashMap(N)`, then consider `Map.copyOf` |

### Capacity Planning Worksheet

```
Example: in-process product catalog cache

  Entries (N)                      : 2,000,000 products
  Key                              : String SKU, 12 chars          ~56 bytes
  Map structure (HashMap)          : Node + table slot              ~38 bytes
  Value (ProductDTO retained size) : measured with JOL / MAT       ~420 bytes
  ---------------------------------------------------------------------------
  Per entry                                                         ~514 bytes
  Live data                        : 2M x 514                       ~1.0 GB

  Headroom rule of thumb           : keep live data around 30-50% of max heap
  Suggested heap                   : ~2.5 - 3 GB for this cache alone
  Container                        : heap is typically ~60-75% of container memory
                                     (MaxRAMPercentage), plus metaspace, threads,
                                     direct buffers, code cache
```

> **Architect's Note:** Always do this arithmetic in the design review. If the number comes out above a few hundred MB per pod, ask: can it be bounded (Chapter 20), sharded, moved to Redis, stored off-heap, or represented with primitive collections (Chapter 22)? A 1 GB per-pod cache multiplied by 40 pods is 40 GB of RAM you are paying for.

---

# Chapter 16: Collections, Garbage Collection, and CPU Caches

> **Goal:** Understand the second-order costs of collections: what large and long-lived collections do to the garbage collector, and why memory layout often matters more than Big-O.

## 16.1 How Collections Interact with Generational GC

```
Young generation (Eden + Survivors)       Old generation
+----------------------------------+      +-------------------------------------+
| short-lived: request DTO lists,  |      | long-lived: caches, registries,     |
| stream intermediates, temp maps  |      | reference data maps, session maps   |
+----------------------------------+      +-------------------------------------+
         cheap to collect                     expensive to mark, compact, scan
```

| Collection lifetime | GC behaviour | Design implication |
|---|---|---|
| Request-scoped (dies young) | Almost free; young GC only copies survivors | Allocation rate matters, not size |
| Long-lived, rarely mutated | Promoted once, then mostly idle | Ideal for caches and reference data |
| Long-lived, constantly mutated | Every put of a young object into an old map creates an old-to-young reference that GC must track (card table / remembered sets) | Hidden young-GC cost proportional to mutation rate |
| Huge single arrays | May be "humongous" in G1 (Section 16.2) | Presize, chunk, or tune region size |

### The Snapshot-Swap Pattern for Reference Data
Instead of mutating a long-lived map in place, build a new immutable map and swap the reference. Readers never lock, and the old map becomes garbage in one piece.

```java
@Component
public class CurrencyRateRegistry {

    private volatile Map<String, BigDecimal> rates = Map.of();

    @Scheduled(fixedDelay = 60_000)
    public void refresh() {
        List<RateRow> rows = rateClient.fetchAll();
        Map<String, BigDecimal> next = HashMap.newHashMap(rows.size());
        for (RateRow r : rows) next.put(r.currency(), r.rate());
        rates = Map.copyOf(next);          // immutable, safely published via volatile
    }

    public BigDecimal rate(String currency) {
        BigDecimal r = rates.get(currency);   // single volatile read, no lock
        if (r == null) throw new UnknownCurrencyException(currency);
        return r;
    }
}
```

> **Production Insight:** This pattern removes locking, removes partial-update visibility bugs, and gives the GC one large dead object graph instead of a steady trickle of old-to-young references. It costs 2x memory during the swap -- include that in capacity planning.

## 16.2 Humongous Objects in G1

### What
G1 divides the heap into equal regions (1 MB to 32 MB by default ergonomics, chosen as roughly heap / 2048, power of two). Any single object of **half a region or more** is **humongous**: it is allocated directly in contiguous old-generation regions.

| Max heap | Default region size (approx.) | Humongous threshold | `Object[]` slots that become humongous (4-byte refs) |
|---|---|---|---|
| 2 GB | 1 MB | 512 KB | ~131,000 |
| 4 GB | 2 MB | 1 MB | ~262,000 |
| 8 GB | 4 MB | 2 MB | ~524,000 |
| 16 GB | 8 MB | 4 MB | ~1,048,000 |
| 32 GB+ | 16-32 MB | 8-16 MB | millions |

### Why It Hurts Collections
- An `ArrayList` growing to 1 million elements reallocates its backing array at each 1.5x step. Every large intermediate array can be humongous, and each becomes garbage after the next grow.
- A `HashMap` table of 2^18 or more slots (reached at roughly 98,000 entries) is a single humongous array, and **every resize** allocates a new one twice as large.
- Humongous allocations can trigger concurrent cycles early (GC cause `G1 Humongous Allocation`), fragment the heap and, in the worst case, lead to evacuation failures and full GCs.
- Reclaiming humongous objects depends on JDK version and object type (eager reclaim historically focused on primitive arrays); do not assume they die as cheaply as young objects.

### Diagnosis

```bash
# GC logging (JDK 9+ unified logging)
-Xlog:gc*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=10,filesize=50m

# Look for lines such as:
#   Pause Young (Concurrent Start) (G1 Humongous Allocation)
#   Humongous regions: 120->118
```

### Mitigations (in order of preference)
1. **Do not materialize huge collections** -- stream or page (Chapter 19).
2. **Presize** so the array is allocated once at the final size, not 20 times on the way up.
3. **Chunk**: a `List<List<T>>` of 10,000-element chunks keeps every array small.
4. **Primitive arrays** for numeric data (`long[]` reclaims more easily and is 3-5x smaller).
5. **Tune** `-XX:G1HeapRegionSize` (power of two) so typical large arrays fall below half a region -- a last resort that affects the entire heap.

## 16.3 Shallow Heap vs Retained Heap

Heap analyzers (Eclipse MAT, VisualVM, IntelliJ profiler) report two sizes:

```
                 HashMap (shallow 48 bytes, retained 1.2 GB)
                    |
                 Node[] table (shallow 8 MB)
                 /     |      \
            Node     Node     Node  ...  (32 bytes each)
             |  \
           key   value -> ProductDTO -> List<Variant> -> ...
```

- **Shallow heap:** the object itself (the `HashMap` instance is only ~48 bytes).
- **Retained heap:** everything that would be freed if this object became unreachable.
- **Dominator tree:** object X dominates Y if every path from GC roots to Y goes through X. MAT's dominator tree sorted by retained size is the fastest way to find "the one map that holds 70% of the heap".

> **Architect's Note:** In a heap-dump review, start from the dominator tree, find the largest collection, then use "Path to GC Roots (exclude weak/soft references)" to see **who keeps it alive** -- usually a static field, a Spring singleton, a `ThreadLocal`, or an executor queue.

## 16.4 Collections as Memory Leaks

Java has no dangling pointers, so a "leak" means **reachable but useless** objects. Nearly all of them live in collections:

| Leak pattern | Typical code | Fix |
|---|---|---|
| Unbounded cache | `static Map<String, Result> CACHE = new ConcurrentHashMap<>()` | Bounded cache with eviction (Caffeine) |
| Listener / callback registry | `listeners.add(this)` without remove | Explicit unregister, lifecycle hooks, weak listeners |
| `ThreadLocal` holding collections in pooled threads | `ThreadLocal<Map<...>>` never `remove()`d | `try { ... } finally { tl.remove(); }` |
| Unbounded executor queue | `Executors.newFixedThreadPool(n)` under overload | Bounded `ArrayBlockingQueue` + rejection policy |
| Keys from user input | Map keyed by URL, query string, header value | Normalize keys, bound cardinality |
| Metrics with high-cardinality tags | `Tags.of("userId", id)` | Never tag with unbounded values |
| `WeakHashMap` whose values reference keys | value holds the key -> never collected | Do not reference the key from the value |
| Class/ClassLoader keys in app servers | static map keyed by `Class<?>` across redeploys | `ClassValue`, weak keys, clear on undeploy |

## 16.5 CPU Caches: The Real Reason ArrayList Beats LinkedList

### Latency Ladder (approximate, modern x86 server)

| Access | Latency | Relative |
|---|---|---|
| L1 cache hit | ~1 ns | 1x |
| L2 cache hit | ~3-5 ns | ~4x |
| L3 cache hit | ~10-20 ns | ~15x |
| Main memory (DRAM) | ~60-100 ns | ~80x |

A cache line is typically **64 bytes**. Hardware prefetchers detect sequential access and fetch the next lines before you ask.

```
int[] / ArrayList backing array (references are contiguous):
  [r0 r1 r2 ... r15] [r16 ... r31] ...      one cache line = 16 compressed references
   ^ sequential -> prefetcher streams memory ahead of the loop

LinkedList:
  Node@0x1000 -> Node@0x8F40 -> Node@0x2A10 -> Node@0x77C0 ...
   ^ every next pointer is a dependent load: the CPU cannot fetch node k+1
     until node k arrives from memory  ("pointer chasing")
```

### Consequences You Can Use in Design Reviews
1. **`ArrayList.add(index, e)` in the middle is O(n) but fast**: `System.arraycopy` moves contiguous memory at many GB/s. Shifting 10,000 references (~40 KB) takes on the order of a few microseconds.
2. **`LinkedList` insertion is O(1) only once you are at the node** -- and getting there is an O(n) walk of cache misses. In practice ArrayList wins for nearly all list sizes and access patterns.
3. **`ArrayList<Integer>` is also pointer chasing.** The array of references is contiguous but each `Integer` is elsewhere. For numeric hot loops, `int[]` or a primitive collection can be several times faster.
4. **HashMap iteration cost is proportional to capacity + size**, not size alone. A map presized for 1 million entries that holds 50 entries still scans a 1M-slot table on every iteration.
5. **`HashMap.clear()` is O(capacity)** -- it nulls every slot. Reusing a huge map across requests with `clear()` can be slower than allocating a fresh small one.
6. **TreeMap is pointer chasing too** (~log2(n) dependent loads per lookup). For read-mostly sorted data, a sorted array + `Arrays.binarySearch` is far more cache-friendly.

> **Architect's Note:** Big-O tells you how cost **scales**; memory layout tells you the **constant factor**, which can be 10-100x. When two structures have the same complexity, prefer the one with contiguous memory and fewer objects.

---

# Chapter 17: Hashing in Production and Hash Flooding Defense

> **Goal:** Treat `hashCode()` as a performance-critical and security-relevant function, not boilerplate.

## 17.1 What a Production-Grade hashCode Looks Like

| Property | Why it matters | Violation example |
|---|---|---|
| Consistent with `equals` | Otherwise lookups miss | Overriding only `equals` |
| Stable while in a collection | Otherwise "phantom" entries | Hash over mutable fields |
| Well distributed | Otherwise long chains / trees | `return x ^ y;` for points |
| Cheap | Called on every put/get | Hashing a large nested list each call |
| Value-based for value types | Otherwise equal values miss | Default `Object.hashCode()` on a DTO used as a key |

### Distribution Failures That Pass Code Review

```java
// 1. XOR of correlated fields: every point on the diagonal hashes to 0
record Point(int x, int y) {
    @Override public int hashCode() { return x ^ y; }   // (1,1),(2,2),(3,3) -> 0
}

// 2. Low-entropy field only: millions of orders, 5 statuses -> 5 distinct hashes
@Override public int hashCode() { return status.hashCode(); }

// 3. Long.hashCode folds high and low halves: (int)(v ^ (v >>> 32))
//    Keys built as (tenantId << 32 | tenantId) all hash to 0.
long key = ((long) tenantId << 32) | tenantId;

// 4. Values that are always multiples of 1000 (seconds stored as millis) have
//    constant low bits. HashMap mixes high bits into low bits (h ^ h >>> 16),
//    which helps, but hand-written tables using (h & mask) directly suffer.
```

### Good Defaults

```java
// Java 16+ records generate equals/hashCode from all components
public record OrderLineKey(long orderId, int lineNo) { }

// Hand-written, allocation-free composite hash for hot paths
@Override
public int hashCode() {
    int h = Long.hashCode(orderId);
    h = 31 * h + lineNo;
    return h;
}

// Objects.hash(a, b, c) is fine for most code, but it allocates a varargs
// array and boxes primitives; escape analysis often removes this, but not always.
```

> **Architect's Note:** For immutable keys that are hashed millions of times (for example, complex composite keys in a pricing engine), compute the hash once in the constructor and store it in a final field -- exactly what `String` does with its cached `hash`.

## 17.2 Equality Traps That Corrupt Collections

| Type | Trap | Safe approach |
|---|---|---|
| `BigDecimal` | `new BigDecimal("1.0").equals(new BigDecimal("1.00"))` is false (scale differs) but `compareTo` is 0. `HashSet` keeps both, `TreeSet` keeps one | Normalize with `stripTrailingZeros()` or a fixed `setScale`, or key by minor units (`long` cents) |
| `Double` / `Float` | `Double.equals` treats `NaN` as equal to itself and `0.0` as different from `-0.0` -- the opposite of `==` | Avoid floating-point keys; use scaled `long` |
| Arrays | `int[]` / `byte[]` use identity equals and hashCode | Wrap in a class using `Arrays.equals`/`Arrays.hashCode`, or use `List` |
| Case-insensitive strings | `"ID"` and `"id"` are different keys | Normalize with `toLowerCase(Locale.ROOT)` or use `new TreeMap<>(String.CASE_INSENSITIVE_ORDER)` |
| Locale-sensitive normalization | `"TITLE".toLowerCase()` under a Turkish default locale produces a dotless i | Always pass `Locale.ROOT` when normalizing keys |
| JPA entities | Generated id is null before persist | See Section 19.3 |
| `java.net.URL` | `equals`/`hashCode` may perform DNS resolution (blocking, network-dependent) | Use `java.net.URI` as keys |

## 17.3 Hash Flooding (Algorithmic Complexity DoS)

### What
An attacker sends input whose keys all collide, turning O(1) hash operations into O(n), so inserting n keys costs O(n^2) CPU. A request of a few hundred kilobytes can occupy a CPU core for seconds.

### Why It Is Easy Against `String`
`String.hashCode()` is deterministic and documented: `s[0]*31^(n-1) + ... + s[n-1]`. `"Aa"` and `"BB"` both hash to 2112, so any concatenation of k such blocks yields 2^k distinct colliding strings:

```
"AaAa", "AaBB", "BBAa", "BBBB"                     -> same hash
16 blocks -> 65,536 distinct keys with the SAME hashCode
```

### Where Attacker-Controlled Keys Enter Maps

```
HTTP request
  +--> query/form parameters   -> servlet container parameter map
  +--> headers / cookies       -> header maps
  +--> JSON body               -> Map<String, Object> or JsonNode object fields
  +--> multipart field names
  +--> your own code: groupingBy(userSuppliedField), HashSet of user tags, ...
```

### What Java 8 Treeification Does and Does Not Fix

| Key type | Colliding bin behaviour (table >= 64 slots) | Worst-case lookup |
|---|---|---|
| `Comparable` keys of the same class (e.g. `String`) | Red-black tree ordered by hash, then `compareTo` | O(log n) |
| Non-comparable keys with equal hashes | Tree cannot order them; lookups may have to search both subtrees | Can degrade towards O(n) |
| Small table (< 64 slots) | Resizes instead of treeifying | O(n) until resized |

Treeification turns a catastrophe into a slowdown: building trees and comparing long colliding strings still burns CPU. It is a **safety net**, not a defense.

### Defense in Depth

```java
// 1. Limit parameter count and form size at the container edge (embedded Tomcat)
@Bean
WebServerFactoryCustomizer<TomcatServletWebServerFactory> tomcatLimits() {
    return factory -> factory.addConnectorCustomizers(connector -> {
        connector.setMaxParameterCount(1_000);     // check your Tomcat version's default
        connector.setMaxPostSize(2 * 1024 * 1024); // 2 MB form posts
    });
}

// 2. Bound JSON input (Jackson 2.15+)
@Bean
Jackson2ObjectMapperBuilderCustomizer jsonLimits() {
    return builder -> builder.postConfigurer(mapper ->
        mapper.getFactory().setStreamReadConstraints(
            StreamReadConstraints.builder()
                .maxNestingDepth(64)
                .maxStringLength(1_000_000)
                .build()));
}

// 3. Bind to typed DTOs, not Map<String, Object>.
//    A DTO with fixed fields never builds a map keyed by attacker strings.
public record CreateOrderRequest(@NotBlank String customerId,
                                 @Size(max = 200) List<@Valid LineRequest> lines) { }

// 4. For internal maps keyed by untrusted strings at very high volume, derive keys
//    with a secret-seeded hash such as SipHash (Guava: Hashing.sipHash24(k0, k1)),
//    so collisions cannot be precomputed offline.
```

> **Production Insight:** Most hash-flooding incidents look like "CPU at 100%, latency up, no errors, request rate normal". A profiler (JFR or async-profiler) shows time in `String.equals`, `HashMap.putVal` or `HashMap$TreeNode.find`. Whenever CPU rises without a matching rise in request rate, inspect payload shapes and sizes.

## 17.4 Detecting Bad Hashing in a Running System

```bash
# TreeNodes exist only in bins with 8+ collisions on a table of 64+ slots.
# Many of them in a histogram means a weak hashCode (or an attacker) is colliding keys.
jcmd <pid> GC.class_histogram | grep -E 'HashMap\$TreeNode|ConcurrentHashMap\$TreeNode'
```

| Signal | Interpretation |
|---|---|
| A handful of `TreeNode`s | Normal randomness in very large maps |
| Thousands of `TreeNode`s, steady | Poor `hashCode` on some key type -- find the owning map via heap dump |
| `TreeNode` count rising with traffic | Possible hash flooding from request data |
| Profiler hot in `equals` of your key class | Long chains: many keys share a hash |

---

# Chapter 18: Immutability, Defensive Copying, and Sequenced Collections

> **Goal:** Use immutability as an architectural tool for correctness and thread-safety, know the exact semantics of each "unmodifiable" API, and adopt Java 21 sequenced collections correctly.

## 18.1 The Unmodifiable Spectrum

| API | Copy or view? | Nulls allowed? | Reflects later changes to source? | Notes |
|---|---|---|---|---|
| `Collections.unmodifiableList(list)` | View | Yes | **Yes** | Read-only window; the owner can still mutate |
| `List.copyOf(coll)` (Java 10) | Copy | No (NPE) | No | May return the argument itself if it is already an immutable list |
| `List.of(...)` (Java 9) | New | No (NPE) | n/a | Even `contains(null)` throws NPE |
| `Stream.toList()` (Java 16) | New | **Yes** | n/a | Unmodifiable |
| `Collectors.toList()` | New | Yes | n/a | Currently an `ArrayList`; mutability is NOT guaranteed by the spec |
| `Collectors.toUnmodifiableList()` (Java 10) | New | No (NPE) | n/a | |
| `Arrays.asList(array)` | View of the array | Yes | **Yes** (write-through) | Fixed size: `set` works, `add`/`remove` throw |
| Guava `ImmutableList.copyOf` | Copy | No | No | The type in the signature documents immutability |

```java
List<String> source = new ArrayList<>(List.of("a", "b"));

List<String> view = Collections.unmodifiableList(source);
List<String> copy = List.copyOf(source);

source.add("c");
System.out.println(view); // [a, b, c]  -- the view sees the change
System.out.println(copy); // [a, b]     -- a true snapshot
```

### Set.of and Map.of Iteration Order Is Deliberately Randomized

`Set.of` / `Map.of` (and their `copyOf` variants) iterate in an order that is **salted per JVM run**. Code that accidentally depends on that order passes locally and fails in CI or production.

```java
Set<String> roles = Set.of("ADMIN", "USER", "AUDITOR");
String header = String.join(",", roles);  // order differs between JVM runs!

// Deterministic alternatives
List<String> ordered = List.of("ADMIN", "USER", "AUDITOR");
SortedSet<String> sorted = new TreeSet<>(roles);
```

> **Production Insight:** Randomized order breaks snapshot tests, HTTP ETags computed over serialized JSON, cache keys built by joining set elements, and digital signatures over payloads. If output must be stable, use a `List`, a `LinkedHashSet`, or sort explicitly.

## 18.2 Defensive Copying at API Boundaries

### Why
Any collection that crosses an ownership boundary (public API, module boundary, event, cache entry, record) can be mutated by the other side later -- possibly from another thread. Defensive copies make an object's state **owned** and **thread-safe by construction**.

### Records and Value Objects

```java
public record OrderPlacedEvent(String orderId,
                               List<LineItem> items,
                               Map<String, String> attributes) {
    public OrderPlacedEvent {
        Objects.requireNonNull(orderId, "orderId");
        items = List.copyOf(items);            // rejects nulls, takes a snapshot
        attributes = Map.copyOf(attributes);   // cheap if already immutable
    }
}
```

### Aggregates and Entities: Encapsulate, Do Not Expose

```java
public class ShoppingCart {
    private final List<CartLine> lines = new ArrayList<>();

    public List<CartLine> getLines() {
        return Collections.unmodifiableList(lines);   // read-only view, zero copy
    }

    public void addLine(CartLine line) {               // invariants enforced here
        if (lines.size() >= 100) throw new CartFullException();
        lines.add(line);
    }
}
```

| Boundary | Recommended technique | Cost |
|---|---|---|
| Record / value object constructor | `List.copyOf` / `Map.copyOf` | One copy at creation |
| Aggregate getter (owner keeps mutating) | `Collections.unmodifiableList` view | Zero copy, but caller sees future changes |
| Data shared across threads | Immutable copy + `final`/`volatile` reference | One copy per change |
| Hot path with trusted internal callers | Document ownership, skip the copy | None -- but requires discipline |

> **Architect's Note:** Immutability of a collection is **shallow**. `List.copyOf(listOfMutableOrders)` still lets callers mutate each `Order`. Deep immutability requires immutable element types (records with immutable fields). This is a strong argument for modelling value objects as records.

## 18.3 Sequenced Collections (Java 21, JEP 431)

### What
Java 21 adds three interfaces that give every collection with a defined encounter order a uniform API for both ends and a reversed view.

```
                SequencedCollection<E>
               /          |            \
           List<E>     Deque<E>     SequencedSet<E>
                                     /          \
                         LinkedHashSet     SortedSet -> NavigableSet

                SequencedMap<K,V>
                 /             \
         LinkedHashMap        SortedMap -> NavigableMap
```

| Interface | Key methods |
|---|---|
| `SequencedCollection<E>` | `addFirst`, `addLast`, `getFirst`, `getLast`, `removeFirst`, `removeLast`, `reversed()` |
| `SequencedSet<E>` | `reversed()` returning a `SequencedSet` |
| `SequencedMap<K,V>` | `firstEntry`, `lastEntry`, `pollFirstEntry`, `pollLastEntry`, `putFirst`, `putLast`, `reversed`, `sequencedKeySet`, `sequencedValues`, `sequencedEntrySet` |

### Why
Before Java 21, "get the last element" had a different spelling per type: `list.get(list.size() - 1)`, `deque.getLast()`, `sortedSet.last()`, and for `LinkedHashSet` / `LinkedHashMap` there was no direct way at all (you iterated to the end).

### How

```java
List<Order> orders = repository.findRecent();
Order newest = orders.getFirst();          // instead of orders.get(0)
Order oldest = orders.getLast();           // instead of orders.get(orders.size() - 1)

for (Order o : orders.reversed()) { ... }  // reversed VIEW, no copy

LinkedHashMap<String, Instant> recentLogins = new LinkedHashMap<>();
recentLogins.putLast("alice", Instant.now());
Map.Entry<String, Instant> oldestLogin = recentLogins.firstEntry();
recentLogins.pollFirstEntry();             // remove the oldest

LinkedHashSet<String> tags = new LinkedHashSet<>(List.of("b", "c"));
tags.addFirst("a");                        // [a, b, c] -- moves to the front if present

SequencedMap<String, Instant> readOnly = Collections.unmodifiableSequencedMap(recentLogins);
```

### Semantics and Caveats

| Situation | Behaviour |
|---|---|
| `getFirst()` / `getLast()` on an empty collection | `NoSuchElementException` (not `null`) |
| `addFirst` on `ArrayList` | Works, but O(n) -- shifts all elements |
| `putFirst` / `addFirst` on `TreeMap` / `TreeSet` | `UnsupportedOperationException` -- position is defined by the comparator |
| `List.of(...).getFirst()` | Works; mutators throw `UnsupportedOperationException` |
| `reversed()` | Live view; writes through where the source supports it |
| `HashSet` / `HashMap` | Not sequenced -- no defined order |

> **Architect's Note:** Upgrading to Java 21 can surface **compatibility issues**: custom classes that implement both `List` and `Deque` may need to override `reversed()` to resolve the conflicting return types, and code in other JVM languages (notably Kotlin) that called library extension functions named `getFirst()`/`removeFirst()` may now bind to the new JDK methods and then fail with `NoSuchMethodError` when run on an older JDK. Compile and test against the runtime you deploy.

---

# Chapter 19: Collections Across Architecture Layers (JPA, JSON, Pagination)

> **Goal:** Choose and shape collections per layer, avoid the Hibernate collection traps that cause duplicate rows, lost updates and OOMs, and stop loading unbounded result sets into memory.

## 19.1 Collections Per Layer

```
+------------------+   immutable List<Dto>, Page/Slice/Window, never entities,
|  Web / API       |   deterministic order, bounded size
+--------+---------+
         |
+--------v---------+   domain collections encapsulated in aggregates,
|  Service/Domain  |   invariants enforced by methods, records for values
+--------+---------+
         |
+--------v---------+   Hibernate-managed PersistentBag / PersistentSet /
|  Persistence     |   PersistentList -- lazy, session-bound, equality-sensitive
+--------+---------+
         |
+--------v---------+   streams, cursors, batches -- never "load all"
|  Database / IO   |
+------------------+
```

| Layer | Do | Do not |
|---|---|---|
| API (controller) | Return `List<Dto>` built with `Stream.toList()`; paginate; cap page size | Return entities, return unbounded lists, expose a `Set` with unstable order |
| Service | Accept `Collection`/`List` interfaces; return immutable results | Leak mutable internal state; return `null` instead of an empty collection |
| Domain | Encapsulate collections; mutate through behaviour methods | Public setters for collections |
| Persistence | Map associations deliberately (`Set` vs `List` vs `@OrderColumn`) | Replace managed collection instances; rely on eager fetching |
| Messaging | Records with `List.copyOf`; bound message size | Serialize huge collections into one message |

## 19.2 Hibernate Collection Semantics

| Java mapping | Hibernate wrapper | Semantics | Watch out for |
|---|---|---|---|
| `List<T>` without `@OrderColumn` | `PersistentBag` | Unordered, duplicates allowed | Cannot join-fetch two bags in one query (`MultipleBagFetchException`) |
| `List<T>` with `@OrderColumn` | `PersistentList` | Indexed, order persisted | Reordering updates the index column of many rows |
| `Set<T>` | `PersistentSet` | Unique by `equals`/`hashCode` | Needs a correct, stable `equals`/`hashCode` (19.3) |
| `SortedSet<T>` + `@SortNatural`/`@SortComparator` | `PersistentSortedSet` | In-memory sort | Sorted in Java after loading, not in SQL |
| `@OrderBy("createdAt DESC")` | bag or set | SQL `ORDER BY` on load | Order is not maintained for elements added later in memory |
| `@ElementCollection List<T>` (no order column) | `PersistentBag` | Value collection | A change may delete and re-insert ALL rows of the collection |

### Trap 1: Fetching Multiple Bags

```java
// Throws MultipleBagFetchException: two List (bag) associations fetched together
@Query("select o from Order o join fetch o.lines join fetch o.payments where o.id = :id")
Optional<Order> findFull(Long id);
```

Changing both to `Set` makes the exception go away but produces a **Cartesian product** (lines x payments rows). Production-grade options:
1. Fetch one collection per query (Hibernate merges them into the same persistence context).
2. Use `@BatchSize(size = 50)` or `hibernate.default_batch_fetch_size` for lazy collections.
3. Use DTO projections for read models instead of entity graphs.

### Trap 2: Replacing a Managed Collection

```java
// WRONG: replaces Hibernate's PersistentBag with a plain ArrayList.
// With orphanRemoval = true this fails with
// "A collection with cascade=all-delete-orphan was no longer referenced by the owning entity instance"
order.setLines(newLines);

// RIGHT: mutate the managed instance (better still: domain methods addLine/removeLine)
order.getLines().clear();
order.getLines().addAll(newLines);
```

### Trap 3: Lazy Collections Outside the Transaction
`LazyInitializationException` appears when a lazy collection is touched after the session is closed (for example, during JSON serialization in the controller). Enabling `spring.jpa.open-in-view` hides it by keeping a database connection bound for the whole request, which hurts connection-pool capacity under load. Prefer explicit fetch plans (`@EntityGraph`, fetch joins) or DTO projections, and disable `open-in-view` in throughput-sensitive services.

## 19.3 equals and hashCode for JPA Entities

### The Problem

```java
Order order = new Order();                     // id == null
OrderLine line = new OrderLine(order, "SKU-1");
Set<OrderLine> lines = new HashSet<>();
lines.add(line);                               // hashed while id == null (id-based hashCode)

entityManager.persist(line);                   // id assigned -> hashCode changes
lines.contains(line);                          // false -- the entry sits in the wrong bucket
lines.remove(line);                            // false -- orphan is never deleted
```

Lombok `@Data` or `@EqualsAndHashCode` on entities makes it worse: the generated methods include **all fields**, including lazy collections (triggering queries or `LazyInitializationException`) and bidirectional references (`StackOverflowError` from infinite recursion).

### Production Patterns

| Strategy | equals | hashCode | Trade-off |
|---|---|---|---|
| Natural/business key (`@NaturalId`: ISBN, email, SKU) | Compare business key | Hash business key | Best, when an immutable business key exists |
| Generated id | Same class and non-null equal ids | **Constant per class** | Stable across persist; all instances share one bucket -- fine for association-sized sets, poor for huge sets |
| Application-assigned UUID at construction | Compare UUID | Hash UUID | Stable and well distributed; costs a UUID column and index |

```java
@Entity
public class OrderLine {
    @Id @GeneratedValue
    private Long id;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || Hibernate.getClass(this) != Hibernate.getClass(o)) return false;
        OrderLine other = (OrderLine) o;
        return id != null && id.equals(other.getId());   // use the getter: o may be a proxy
    }

    @Override
    public int hashCode() {
        return Hibernate.getClass(this).hashCode();       // constant and proxy-safe
    }
}
```

> **Architect's Note:** Pick one entity equality strategy for the whole codebase, write it into the coding standards, and enforce it with an ArchUnit rule or a review checklist item. Inconsistent entity equality is one of the most common sources of "duplicate child rows" and "orphan not deleted" bugs.

## 19.4 Collections and JSON (Jackson)

| Concern | Behaviour | Recommendation |
|---|---|---|
| Interface types on deserialization | `List` -> `ArrayList`, `Set` -> `HashSet`, `Map` -> `LinkedHashMap` | Fine; copy into immutable types in record constructors |
| Generic type erasure | `readValue(json, List.class)` yields a list of `LinkedHashMap` | Use `new TypeReference<List<OrderDto>>() {}` |
| Non-String map keys | Serialized via a key serializer (often `toString()`) | Use `String`/enum keys in API contracts, or register key (de)serializers |
| `null` vs empty collections | `null` fields appear as `null` | Return empty collections; `@JsonSetter(nulls = Nulls.AS_EMPTY)` on input |
| `HashSet` field order | Unstable across JVMs and versions | Use `List`, `LinkedHashSet`, or sort before serializing |
| Very large lists | Jackson streams output, but the list is already fully in memory | Stream from the source (19.5) |

```java
public record CustomerDto(
        String id,
        @JsonSetter(nulls = Nulls.AS_EMPTY) List<AddressDto> addresses) {

    public CustomerDto {
        addresses = addresses == null ? List.of() : List.copyOf(addresses);  // never null, immutable
    }
}

List<CustomerDto> customers = mapper.readValue(json, new TypeReference<List<CustomerDto>>() { });
```

## 19.5 Stop Loading Everything: Pagination and Streaming

### The Anti-Pattern

```java
@GetMapping("/export")
public List<OrderDto> export() {
    return orderRepository.findAll()                       // 1.2M managed entities
                          .stream().map(mapper::toDto).toList();   // + 1.2M DTOs + JSON buffer
}
```

Memory math: each managed entity also has a **loaded-state snapshot** kept for dirty checking, so 1.2M entities of ~1 KB can need 2-3 GB before the first byte is sent.

### Option A: Offset Pagination (simple, degrades with depth)

`Page<T>` issues an extra `count(*)` query; `Slice<T>` does not. `OFFSET 900000` makes the database read and discard 900,000 rows -- cost grows with page depth, and rows inserted concurrently shift between pages.

### Option B: Keyset (Seek) Pagination (stable and fast at any depth)

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findTop500ByIdGreaterThanOrderByIdAsc(Long lastSeenId);
}

@Transactional(readOnly = true)
public void processAll(Consumer<List<Order>> sink) {
    long lastId = 0L;
    List<Order> batch;
    do {
        batch = orderRepository.findTop500ByIdGreaterThanOrderByIdAsc(lastId);
        if (batch.isEmpty()) break;
        sink.accept(batch);
        lastId = batch.getLast().getId();      // Java 21 SequencedCollection
        entityManager.clear();                 // release the persistence context
    } while (batch.size() == 500);
}
```

Spring Data 3.1+ also offers the `Window<T>` / `ScrollPosition.keyset()` API for the same technique.

### Option C: Database Cursor Streaming

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    @QueryHints(@QueryHint(name = "org.hibernate.fetchSize", value = "500"))
    @Query("select o from Order o where o.status = :status")
    Stream<Order> streamByStatus(OrderStatus status);
}

@Transactional(readOnly = true)
public void exportCsv(OrderStatus status, Writer out) throws IOException {
    try (Stream<Order> orders = orderRepository.streamByStatus(status)) {  // MUST be closed
        Iterator<Order> it = orders.iterator();
        int n = 0;
        while (it.hasNext()) {
            Order o = it.next();
            out.write(toCsvLine(o));
            entityManager.detach(o);                // keep the persistence context flat
            if (++n % 1_000 == 0) out.flush();
        }
    }
}
```

> **Production Insight:** Cursor streaming is driver-specific. The PostgreSQL driver only honours fetch size inside a transaction (autocommit off); MySQL Connector/J needs `useCursorFetch=true` or its special streaming fetch size. Verify with a heap profile that memory stays flat -- otherwise the driver is silently buffering the entire result set.

### Option D: Streaming the HTTP Response

```java
@GetMapping(value = "/orders/export", produces = "application/x-ndjson")
public ResponseEntity<StreamingResponseBody> exportNdjson() {
    StreamingResponseBody body = out -> transactionTemplate.executeWithoutResult(tx -> {
        try (Stream<Order> orders = orderRepository.streamByStatus(OrderStatus.CLOSED)) {
            orders.forEach(o -> writeNdjsonLine(out, mapper.toDto(o)));
        }
    });
    return ResponseEntity.ok(body);
}
```

`StreamingResponseBody` runs on a different thread than the controller method, so `@Transactional` on the controller does not cover it -- open the transaction inside the lambda (here with `TransactionTemplate`).

| Approach | Memory | Consistency | Best for |
|---|---|---|---|
| `findAll()` into a list | O(n) | Snapshot | Small, bounded tables only |
| Offset `Page` / `Slice` | O(page) | Rows can shift between pages | UI pagination with shallow depth |
| Keyset | O(page) | Stable ordering | APIs, infinite scroll, batch jobs |
| Cursor `Stream<T>` | O(fetch size) | Single transaction snapshot | Exports, ETL, reports |
| Spring Batch chunking | O(chunk) | Restartable | Long-running, fault-tolerant jobs |

---

# Chapter 20: Caching Design with Collections

> **Goal:** Recognize that every long-lived `Map` is a cache, and design it with explicit answers for bounds, eviction, expiry, concurrency, stampedes and observability.

## 20.1 The Seven Questions for Any In-Process Cache

| # | Question | If you cannot answer it |
|---|---|---|
| 1 | What is the **maximum** number of entries (or bytes)? | It is a memory leak waiting for traffic |
| 2 | What is evicted when full? (LRU, LFU, size-weighted) | Hit rate is accidental |
| 3 | When does an entry become **stale**? (TTL, refresh, event-driven invalidation) | Users see old data indefinitely |
| 4 | How many threads read and write it? | Data races or lock contention |
| 5 | What happens when 500 requests miss the same key at once? | Cache stampede hits the database |
| 6 | How is it observed? (hit rate, size, evictions, load time) | You cannot tune or alert on it |
| 7 | Is per-pod staleness acceptable across N replicas? | Inconsistent responses behind the load balancer |

## 20.2 LRU with LinkedHashMap: Correct but Limited

```java
public final class LruCache<K, V> {
    private final Map<K, V> map;

    public LruCache(int maxEntries) {
        // accessOrder = true: get() moves the entry to the tail
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > maxEntries;
            }
        };
    }

    public synchronized V get(K key)             { return map.get(key); }
    public synchronized void put(K key, V value) { map.put(key, value); }
    public synchronized int size()               { return map.size(); }
}
```

**Why every method is synchronized, including `get`:** in access-order mode, `get()` is a **structural modification** (it relinks the entry to the tail). Concurrent unsynchronized `get()` calls can corrupt the linked list.

| Strength | Limitation |
|---|---|
| Zero dependencies, ~15 lines | One global lock: throughput collapses under contention |
| Exact LRU semantics | No TTL, no refresh, no stats, no async loading |
| Good for small, low-QPS, single-threaded or per-request caches | LRU is vulnerable to scans: one bulk read evicts the hot set |

## 20.3 Caffeine: The Production Default on the JVM

Caffeine uses a concurrent hash table plus **W-TinyLFU** admission (a frequency sketch decides whether a new entry is worth evicting an existing one). It is scan-resistant, near-lock-free on reads, and supports size, weight, time-based expiry, refresh and statistics.

```java
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager("products", "prices");
        manager.setCaffeine(Caffeine.newBuilder()
                .maximumSize(50_000)                     // bound
                .expireAfterWrite(Duration.ofMinutes(10)) // staleness bound
                .recordStats());                          // hit rate, evictions
        return manager;
    }
}

@Service
public class ProductQueryService {
    @Cacheable(cacheNames = "products", key = "#sku")
    public ProductDto findBySku(String sku) {
        return repository.findBySku(sku).map(mapper::toDto)
                         .orElseThrow(() -> new ProductNotFoundException(sku));
    }
}
```

Equivalent property-based configuration:

```yaml
spring:
  cache:
    type: caffeine
    cache-names: products,prices
    caffeine:
      spec: maximumSize=50000,expireAfterWrite=10m,recordStats
```

### Programmatic LoadingCache with Weights and Refresh

```java
LoadingCache<String, PriceTable> priceTables = Caffeine.newBuilder()
        .maximumWeight(200L * 1024 * 1024)                       // ~200 MB budget
        .weigher((String key, PriceTable t) -> t.estimatedBytes()) // size-aware eviction
        .refreshAfterWrite(Duration.ofMinutes(5))   // serve old value while reloading
        .expireAfterWrite(Duration.ofMinutes(30))   // hard upper bound on staleness
        .recordStats()
        .build(key -> priceClient.load(key));       // one load per key, others wait

CaffeineCacheMetrics.monitor(meterRegistry, priceTables, "priceTables"); // Micrometer
```

| Setting | Meaning | Use when |
|---|---|---|
| `maximumSize(n)` | Bound by entry count | Entries are similar in size |
| `maximumWeight(w)` + `weigher` | Bound by estimated bytes | Entry sizes vary widely |
| `expireAfterWrite(d)` | Entry dies d after creation/update | Data has a freshness SLA |
| `expireAfterAccess(d)` | Entry dies d after last access | Session-like data |
| `refreshAfterWrite(d)` | Reload asynchronously after d; stale value served meanwhile | Hot keys where latency matters more than perfect freshness |
| `recordStats()` | Hit/miss/eviction/load counters | Always in production |

### Choosing a Cache

| Option | Bounded | Eviction | Concurrency | Cross-pod consistency | Verdict |
|---|---|---|---|---|---|
| `HashMap` field in a singleton | No | None | Unsafe | No | Never for shared state |
| `ConcurrentHashMap` | No | None | Excellent | No | Only for naturally bounded key sets (enums, config ids) |
| `LinkedHashMap` LRU (synchronized) | Yes | LRU | Global lock | No | Small/low-QPS use cases |
| Caffeine | Yes | W-TinyLFU, TTL, refresh | Excellent | No | Default for in-process caching |
| Redis / distributed cache | Yes (server-side policy) | Configurable | Network-bound | Yes | Shared state across pods, larger data |
| Caffeine L1 + Redis L2 | Yes | Both | Excellent | Eventually (needs invalidation messages) | High-QPS read paths |

## 20.4 Unbounded Maps: The Most Common Collection Leak

```java
// LEAK: memoization keyed by request parameters
private final Map<String, Report> cache = new ConcurrentHashMap<>();

public Report report(String from, String to, String filter) {
    return cache.computeIfAbsent(from + "|" + to + "|" + filter, k -> build(from, to, filter));
}
```

The key space is `dates x dates x filters` -- effectively unbounded. Heap grows slowly for days, then the pod is OOMKilled at peak traffic. **Rule:** a `ConcurrentHashMap` is a cache only if its key set is bounded by design (enum values, configured tenants, a fixed set of currencies). Otherwise use a bounded cache.

Other disguised unbounded maps:
- Micrometer meters with high-cardinality tags (`userId`, raw URL path) -- the meter registry is a map.
- `String.intern()` or homemade intern pools fed with user input.
- Per-user/per-tenant maps never cleaned up when users or tenants are removed.
- `ThreadLocal<Map<...>>` in thread pools where entries are never cleared.

## 20.5 Cache Stampede and the computeIfAbsent Lock

`ConcurrentHashMap.computeIfAbsent` guarantees the function runs **at most once per key**, which prevents stampedes -- but it does so by holding a lock on the hash bin while the function runs. Slow I/O inside the function blocks every other key that hashes to the same bin.

```java
// RISKY: a 2-second HTTP call while holding a bin lock
map.computeIfAbsent(key, k -> remoteClient.fetch(k));

// BETTER: lock is held only to create a future; the slow work runs outside the lock
private final ConcurrentHashMap<String, CompletableFuture<Rate>> inflight = new ConcurrentHashMap<>();

public CompletableFuture<Rate> rate(String key) {
    CompletableFuture<Rate> f = inflight.computeIfAbsent(key,
            k -> CompletableFuture.supplyAsync(() -> remoteClient.fetch(k), ioExecutor));
    f.whenComplete((v, ex) -> { if (ex != null) inflight.remove(key, f); }); // do not cache failures
    return f;
}
```

Caffeine packages this pattern as `AsyncLoadingCache` (`Caffeine.newBuilder().buildAsync(loader)`), with bounds and expiry added. Prefer it over hand-rolled future maps.

## 20.6 Weak and Soft References Are Not a Caching Strategy

| Tool | What is weak/soft | Pitfall |
|---|---|---|
| `WeakHashMap` | Keys (weak) | Values are strong; a value that references its key prevents collection. String literal keys are never collected. Not thread-safe |
| `SoftReference` values | Values cleared under memory pressure | Clearing happens at GC time, typically when the heap is already stressed; causes GC thrashing and unpredictable hit rates |
| Caffeine `weakKeys()` | Keys compared by identity (`==`) | Surprising for value-type keys like `String` |
| Caffeine `softValues()` | Values soft | Caffeine's own docs recommend `maximumSize`/`maximumWeight` instead |

> **Architect's Note:** Let the cache's **own policy** (size, weight, TTL) control memory. Weak references are for *identity-based metadata* (associating data with objects whose lifecycle you do not control), not for caches of values.

---

# Chapter 21: Concurrency-Aware Collection Choices

> **Goal:** Know precisely what each concurrent collection guarantees, which compound operations are atomic, and how collections behave under virtual threads.

## 21.1 Guarantees at a Glance

| Collection | Thread-safe | Blocking | Ordered | Iteration | Nulls | Typical role |
|---|---|---|---|---|---|---|
| `ConcurrentHashMap` | Yes | No | No | Weakly consistent | No | Shared maps, counters, registries |
| `ConcurrentSkipListMap` / `Set` | Yes | No | Sorted | Weakly consistent | No | Concurrent sorted data, time-ordered indexes |
| `CopyOnWriteArrayList` / `Set` | Yes | No | Insertion | Snapshot | Yes | Rarely changing listener lists |
| `Collections.synchronizedList/Map` | Yes (per call) | Monitor | Wrapped type | Fail-fast; must lock manually | Wrapped type | Legacy adaptation |
| `ConcurrentLinkedQueue` / `Deque` | Yes | No | FIFO | Weakly consistent | No | Non-blocking hand-off |
| `ArrayBlockingQueue` | Yes | Yes | FIFO | Weakly consistent | No | Bounded producer-consumer, backpressure |
| `LinkedBlockingQueue` | Yes | Yes | FIFO | Weakly consistent | No | Optionally bounded; unbounded by default |
| `PriorityBlockingQueue` | Yes | Take only | Priority | Not ordered | No | Unbounded priority work queue |
| `DelayQueue` | Yes | Yes | By delay | Not ordered | No | Scheduled retries, timeouts |
| `LinkedTransferQueue` | Yes | Optional | FIFO | Weakly consistent | No | Direct hand-off with fallback buffering |

## 21.2 What ConcurrentHashMap Makes Atomic -- and What It Does Not

| Operation | Atomic? |
|---|---|
| `get`, `put`, `remove(key)` | Yes, individually |
| `putIfAbsent`, `remove(key, value)`, `replace(key, old, new)` | Yes |
| `compute`, `computeIfAbsent`, `computeIfPresent`, `merge` | Yes, **per key** (function runs under the bin lock) |
| `if (!map.containsKey(k)) map.put(k, v)` | **No** -- check-then-act race |
| Read key A, then write key B based on it | **No** -- no multi-key transactions |
| `size()`, `isEmpty()` | Estimates under concurrent updates |
| Iteration, `forEach`, `toString()` | Weakly consistent: may or may not reflect concurrent updates; never throws CME |

```java
// WRONG: compound value mutation outside the atomic section
List<Event> events = map.computeIfAbsent(userId, k -> new ArrayList<>());
events.add(event);                        // ArrayList mutated concurrently -> data race

// RIGHT: mutate inside compute, or use a thread-safe value
map.compute(userId, (k, list) -> {
    List<Event> next = (list == null) ? new ArrayList<>() : list;
    next.add(event);                      // runs under the bin lock for this key
    return next;
});
// Readers must still not iterate that ArrayList while it is being mutated.
// For read-heavy cases, store immutable lists and replace them in compute().
```

Rules for remapping functions:
1. **Short and side-effect free** -- no I/O, no remote calls, no logging storms.
2. **Never touch the same map** from inside the function (Section 21.3).
3. **Never acquire other locks** that other threads might hold while calling into this map.

## 21.3 The Recursive computeIfAbsent Bug

```java
// Looks elegant. Is broken.
private final Map<Integer, BigInteger> memo = new ConcurrentHashMap<>();

BigInteger fib(int n) {
    if (n <= 1) return BigInteger.valueOf(n);
    return memo.computeIfAbsent(n, k -> fib(k - 1).add(fib(k - 2)));  // modifies memo recursively
}
```

| JDK / map | Behaviour |
|---|---|
| Java 8 `ConcurrentHashMap` | Can spin forever (livelock at 100% CPU) when the recursive call lands in the same bin |
| Java 9+ `ConcurrentHashMap` | Often throws `IllegalStateException: Recursive update`; outcome depends on which bins keys land in |
| Java 9+ `HashMap` | Throws `ConcurrentModificationException` if the function modifies the map |
| Two threads computing keys that depend on each other | Possible **deadlock** (each holds one bin lock and waits for the other) |

Why it is dangerous in production: whether it fails depends on **hash distribution and table size**, so small test inputs pass and production data fails -- often right after a JDK upgrade or capacity change.

```java
// FIX: compute outside, then publish atomically
BigInteger fib(int n) {
    if (n <= 1) return BigInteger.valueOf(n);
    BigInteger cached = memo.get(n);
    if (cached != null) return cached;
    BigInteger value = fib(n - 1).add(fib(n - 2));   // no lock held here
    BigInteger raced = memo.putIfAbsent(n, value);
    return raced != null ? raced : value;
}
```

## 21.4 size() vs mappingCount()

```java
long exact = map.mappingCount();   // long; preferred for large maps
int legacy = map.size();           // int; capped at Integer.MAX_VALUE
```

Both are **estimates** while other threads are updating. Never use them to enforce limits:

```java
// WRONG: two threads both see 999 and both insert -> 1001 entries
if (sessions.size() < 1000) sessions.put(id, session);

// RIGHT: use a real bound -- a Semaphore, or a bounded cache
if (permits.tryAcquire()) { sessions.put(id, session); } else { throw new TooManySessionsException(); }
// ... and permits.release() when a session is removed
```

## 21.5 CopyOnWrite: Do the Math First

Each write copies the whole array. Cost per write = O(n) time **and** n x 4 bytes of garbage.

| List size | Writes/second | Garbage generated |
|---|---|---|
| 20 listeners | 1 | Negligible |
| 10,000 elements | 10 | ~400 KB/s |
| 10,000 elements | 1,000 | ~40 MB/s |
| 100,000 elements | 1,000 | ~400 MB/s plus 100M reference copies/s |

Use `CopyOnWriteArrayList` when: **writes are rare, the list is small, and iteration is frequent** (listeners, interceptors, routing tables). For a concurrent set with frequent writes use `ConcurrentHashMap.newKeySet()`. For frequently updated read-mostly data, use the immutable snapshot swap (Section 16.1).

## 21.6 Bounded Queues Are Backpressure

`Executors.newFixedThreadPool(n)` uses an **unbounded** `LinkedBlockingQueue`. Under overload, tasks pile up in memory until `OutOfMemoryError` -- and latency becomes unbounded long before that.

```java
@Bean(destroyMethod = "shutdown")
public ThreadPoolExecutor reportExecutor(MeterRegistry registry) {
    ThreadPoolExecutor executor = new ThreadPoolExecutor(
            8, 8,                                   // core = max: fixed size
            60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(500),          // BOUNDED: explicit capacity
            new CustomizableThreadFactory("report-"),
            new ThreadPoolExecutor.CallerRunsPolicy()); // backpressure to the caller
    new ExecutorServiceMetrics(executor, "report", Tags.empty()).bindTo(registry); // queue size, active
    return executor;
}
```

| Rejection policy | Effect under overload | When |
|---|---|---|
| `AbortPolicy` (default) | Throws `RejectedExecutionException` | Fail fast; map to HTTP 503/429 |
| `CallerRunsPolicy` | Submitting thread runs the task -- slows producers | Natural backpressure for internal pipelines |
| `DiscardOldestPolicy` | Drops the oldest queued task | Only if stale work is worthless (e.g. UI refresh) |
| `DiscardPolicy` | Silently drops | Almost never -- invisible data loss |

| Queue | Locks | Allocation per element | Notes |
|---|---|---|---|
| `ArrayBlockingQueue` | One lock | None (preallocated array) | Predictable memory; bounded by construction |
| `LinkedBlockingQueue` | Two locks (put/take) | One node per element | Higher throughput under contention; default capacity is `Integer.MAX_VALUE` |

## 21.7 Collections and Virtual Threads (Java 21+)

| Concern | Detail | Recommendation |
|---|---|---|
| Pinning (JDK 21-23) | Blocking while holding a monitor (`synchronized`) pins the virtual thread to its carrier. `Vector`, `Hashtable`, `synchronizedMap`, and `ConcurrentHashMap` bin locks all use `synchronized` | Keep critical sections short and never do I/O inside `compute*`; JDK 24 (JEP 491) removes most pinning |
| `ThreadLocal` caches | Millions of virtual threads x per-thread map = huge memory | Do not cache per thread; use shared bounded caches or `ScopedValue` for context |
| Unbounded concurrency | Virtual threads remove the thread-pool limit, so shared collections see far more concurrent writers | Bound with `Semaphore`; use `ConcurrentHashMap`/`LongAdder` over locks |

> **Architect's Note:** Virtual threads make blocking cheap, not shared state cheap. The collection choices in this chapter matter *more* with virtual threads, because contention that a 200-thread pool used to hide becomes visible at 10,000 concurrent tasks.

---

# Chapter 22: High-Performance Collection Libraries and When to Justify Them

> **Goal:** Know the main alternatives to `java.util`, what problem each solves, and how to justify (or reject) adding one.

## 22.1 Signals That JDK Collections Are the Bottleneck

1. Heap histograms dominated by `Integer`, `Long`, `Double`, `HashMap$Node`.
2. GC allocation rate dominated by boxing in hot loops (visible with JFR allocation profiling or JMH `-prof gc`).
3. Data sets that do not fit comfortably on-heap, or must survive restarts.
4. Latency-critical paths (trading, ad-tech, telemetry ingestion) where GC pauses or allocations are unacceptable.
5. Inter-thread queues showing contention in profiles at millions of messages per second.

If none of these is measured, the answer is almost always **stay with the JDK**.

## 22.2 Library Landscape

| Library | Main strength | Typical use | Trade-offs |
|---|---|---|---|
| **Eclipse Collections** | Primitive collections, rich API (`MutableList`, `Bag`, `Multimap`), memory-efficient `UnifiedMap`/`UnifiedSet`, immutable types | Domain-heavy analytics, large in-memory models | Large API surface; non-JDK types can leak into signatures |
| **fastutil** | Huge set of type-specific primitive maps/lists/sets, big arrays (> 2^31 elements) | Numeric processing, indexes, graph algorithms | Very large jar (can be trimmed); API is low-level |
| **HPPC** | Lean primitive collections | Search engines and similar | Smaller ecosystem |
| **Agrona** | Primitive maps, off-heap buffers, ring buffers, used by Aeron | Low-latency messaging, allocation-free paths | Low-level; designed for experts |
| **JCTools** | Specialized concurrent queues (SPSC, MPSC, MPMC) | High-rate inter-thread hand-off | Must pick the right producer/consumer topology |
| **Chronicle Map** | Off-heap, optionally persisted (memory-mapped) key-value store | Very large maps, IPC between JVMs on one host, restart survival | Serialization costs; sizing configured up front; licensing for some features |
| **Guava** | `ImmutableX`, `Multimap`, `BiMap`, `Table`, `BloomFilter` | General productivity | Not primarily about performance |
| **RoaringBitmap** | Compressed bitmaps of ints | Set operations over millions of ids (filters, segments) | Ints only (and 64-bit variant) |

## 22.3 Examples

```java
// fastutil: counting without boxing
Int2IntOpenHashMap counts = new Int2IntOpenHashMap(1_000_000);
counts.defaultReturnValue(0);
for (int productId : productIds) counts.addTo(productId, 1);
int c = counts.get(42);                      // primitive get, no Integer created

// Eclipse Collections: primitive map + list
MutableIntIntMap stock = new IntIntHashMap();
stock.addToValue(1001, 5);
MutableIntList ids = IntLists.mutable.of(3, 1, 2).sortThis();

// Agrona: primitive keys with an explicit "missing" value instead of null
Long2LongHashMap lastSeen = new Long2LongHashMap(-1L);
lastSeen.put(userId, System.currentTimeMillis());

// Guava BloomFilter: "definitely not present" checks in ~1.2 bytes per element at 1% FPP
BloomFilter<String> seen = BloomFilter.create(
        Funnels.stringFunnel(StandardCharsets.UTF_8), 10_000_000, 0.01);
if (!seen.mightContain(eventId)) { process(event); seen.put(eventId); }
// 10M ids at 1% false positives: ~12 MB, versus several hundred MB for a HashSet<String>

// RoaringBitmap: segment intersection
RoaringBitmap premium = RoaringBitmap.bitmapOf(1, 5, 9, 1_000_000);
RoaringBitmap active = RoaringBitmap.bitmapOf(5, 9, 42);
RoaringBitmap target = RoaringBitmap.and(premium, active);   // {5, 9}
```

> **Production Insight:** A Bloom filter answers "maybe present" or "definitely absent". Use it as a **pre-filter** in front of an exact store (database, cache), never as the source of truth for correctness decisions like payments deduplication.

## 22.4 Justifying a Dependency: Mini ADR Template

```
Title:     Use fastutil primitive maps in the pricing index
Context:   Index holds 40M (int productId -> int priceBand) entries per pod.
           HashMap<Integer,Integer> measured at ~3.1 GB retained (MAT).
           Young GC pauses p99 = 180 ms; pods sized at 8 GB.
Decision:  Replace with Int2IntOpenHashMap behind a PriceIndex interface.
Evidence:  JMH: get() 2.4x faster; JOL: ~0.6 GB retained; GC p99 = 35 ms in load test.
Scope:     fastutil types MUST NOT appear in public APIs or DTOs.
Risks:     Jar size (+~20 MB untrimmed); team familiarity -> wiki page + code owner.
Exit:      Interface allows reverting to JDK maps in one class.
```

| Checklist before adopting | |
|---|---|
| Measured problem (heap dump, JFR, JMH), not intuition | [Y]/[N] |
| Hidden behind your own interface | [Y]/[N] |
| Library types kept out of public APIs, DTOs and persistence models | [Y]/[N] |
| License, maintenance activity and security scanning checked | [Y]/[N] |
| Benchmark kept in the repo to detect regressions | [Y]/[N] |

---

# Chapter 23: Benchmarking Collections with JMH

> **Goal:** Replace "I think X is faster" with a reproducible measurement, and read the results without fooling yourself.

## 23.1 Why Naive Timing Lies

```java
// DO NOT benchmark like this
long start = System.nanoTime();
for (int i = 0; i < 1_000_000; i++) list.contains(i);
System.out.println(System.nanoTime() - start);
```

| Effect | What goes wrong |
|---|---|
| JIT warm-up | The first iterations run in the interpreter; later ones are compiled and 10-100x faster |
| Dead-code elimination | If the result is unused, the JIT may delete the loop entirely |
| Constant folding | Inputs known at compile time get precomputed |
| On-stack replacement | A single long loop is compiled differently from a method called repeatedly |
| GC noise | A collection during the measurement window is attributed to your code |
| Profile pollution | Benchmarking several implementations in one JVM biases the JIT towards the first |

JMH (Java Microbenchmark Harness, from the OpenJDK team) handles warm-up, forking, black-holing results and statistics.

## 23.2 Project Setup

```bash
mvn archetype:generate -DinteractiveMode=false \
  -DarchetypeGroupId=org.openjdk.jmh \
  -DarchetypeArtifactId=jmh-java-benchmark-archetype \
  -DgroupId=com.example.bench -DartifactId=collections-bench -Dversion=1.0

cd collections-bench && mvn clean verify
java -jar target/benchmarks.jar ListIterationBenchmark -prof gc
```

## 23.3 A Realistic Benchmark

```java
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 5, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(value = 2, jvmArgsAppend = {"-Xms2g", "-Xmx2g"})
@State(Scope.Benchmark)
public class ListIterationBenchmark {

    @Param({"1000", "100000", "1000000"})
    int size;

    int[] primitive;
    List<Integer> arrayList;
    List<Integer> linkedList;

    @Setup(Level.Trial)
    public void setUp() {
        primitive = new int[size];
        arrayList = new ArrayList<>(size);
        linkedList = new LinkedList<>();
        Random rnd = new Random(42);                 // fixed seed: reproducible
        for (int i = 0; i < size; i++) {
            int v = rnd.nextInt();
            primitive[i] = v;
            arrayList.add(v);
            linkedList.add(v);
        }
    }

    @Benchmark
    public long sumIntArray() {
        long sum = 0;
        for (int v : primitive) sum += v;
        return sum;                                  // returned value is consumed by JMH
    }

    @Benchmark
    public long sumArrayList() {
        long sum = 0;
        for (Integer v : arrayList) sum += v;
        return sum;
    }

    @Benchmark
    public long sumLinkedList() {
        long sum = 0;
        for (Integer v : linkedList) sum += v;
        return sum;
    }

    @Benchmark
    public void containsViaList(Blackhole bh) {
        bh.consume(arrayList.contains(size / 2));    // Blackhole for multiple results
    }
}
```

## 23.4 Reading the Results

Illustrative output (numbers vary by hardware and JDK; JMH prints a plus-minus sign where this book writes `+-`):

```
Benchmark                              (size)  Mode  Cnt      Score      Error  Units
ListIterationBenchmark.sumIntArray       1000  avgt   10      0.250 +-   0.004  us/op
ListIterationBenchmark.sumArrayList      1000  avgt   10      0.700 +-   0.020  us/op
ListIterationBenchmark.sumLinkedList     1000  avgt   10      1.100 +-   0.050  us/op
ListIterationBenchmark.sumIntArray    1000000  avgt   10    280.000 +-   6.000  us/op
ListIterationBenchmark.sumArrayList   1000000  avgt   10   1400.000 +-  40.000  us/op
ListIterationBenchmark.sumLinkedList  1000000  avgt   10   4800.000 +- 300.000  us/op
```

| Column | Meaning |
|---|---|
| `(size)` | The `@Param` value for this row |
| `Mode avgt` | Average time per operation (lower is better). `thrpt` = operations per time unit (higher is better) |
| `Cnt` | Measurement iterations x forks (5 x 2 = 10) |
| `Score` | Mean result |
| `Error` | Half-width of the 99.9% confidence interval. If two scores' intervals overlap, you have not shown a difference |
| `Units` | Time per op or ops per time |

How to interpret the illustrative numbers above:
- At 1,000 elements everything fits in L1/L2 cache, so differences are modest.
- At 1,000,000 elements the gap widens: `int[]` streams through memory; `ArrayList<Integer>` adds one dereference per element; `LinkedList` adds node pointer chasing **and** element dereferences.
- The large `Error` on `LinkedList` reflects sensitivity to where nodes landed in memory.

### Allocation Profiling with -prof gc

```
ListIterationBenchmark.sumArrayList:gc.alloc.rate.norm   1000000  avgt  10   0.000 +- 0.001   B/op
```

`gc.alloc.rate.norm` (bytes allocated per operation) is often more important than time: an operation that allocates 0 B/op will not add GC pressure in production, no matter how often it runs.

## 23.5 Common Benchmarking Mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Not returning or consuming results | Loop eliminated; impossibly fast scores | Return the value or use `Blackhole` |
| Setup inside `@Benchmark` | Measures allocation of test data | Use `@Setup(Level.Trial)` |
| `@Setup(Level.Invocation)` for nanosecond operations | Timer overhead dominates | Use Trial/Iteration level and larger operations |
| Single fork | Result reflects one lucky JIT profile | `@Fork(2)` or more |
| Benchmark on a laptop on battery | Frequency scaling noise | Dedicated, quiet machine; repeat runs |
| Comparing scores with overlapping errors | False conclusions | Increase iterations or accept "no difference" |
| Micro-optimizing without a production profile | Optimizing code that is 0.1% of CPU | Profile first (JFR / async-profiler), benchmark second |

> **Architect's Note:** Keep benchmarks for critical data structures in the repository (a `bench` module) and run them in CI on a schedule. They document *why* a non-obvious collection choice was made and catch regressions when someone "simplifies" it later.

---

# Chapter 24: Production Incident Case Studies

> **Goal:** Learn the diagnosis workflow for collection-related incidents. Each case follows the same structure: **Symptom -> Diagnosis -> Root cause -> Fix -> Prevention**.

## 24.1 The Diagnostic Toolkit

| Need | Command / tool |
|---|---|
| Heap dump on OOM (always enable) | `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps` |
| Heap dump on demand | `jcmd <pid> GC.heap_dump /dumps/app.hprof` (Spring Boot: `/actuator/heapdump`) |
| Live object histogram | `jcmd <pid> GC.class_histogram` |
| Thread dump | `jcmd <pid> Thread.print` (take 3, ~5 s apart) |
| Flight recording | `jcmd <pid> JFR.start name=diag settings=profile duration=5m filename=/dumps/app.jfr` |
| Leak candidates with GC root paths | `jcmd <pid> JFR.dump name=diag path-to-gc-roots=true filename=/dumps/leak.jfr`, then inspect `jdk.OldObjectSample` events |
| GC behaviour | `-Xlog:gc*:file=/logs/gc.log:time,uptime,level,tags` |
| Heap analysis | Eclipse MAT (dominator tree, leak suspects, OQL), VisualVM, IntelliJ profiler |
| CPU profile | JFR method sampling, async-profiler flame graphs |

```
Investigation flow

  Symptom ---> Is it memory, CPU, latency or correctness?
                 |            |          |             |
          heap dump +   thread dumps   JFR +        logs + reproduce
          histograms    + CPU profile  GC logs      with real data
                 \            |          |             /
                  +-----> Identify the collection <---+
                                 |
                  Who owns it? How does it grow? Who mutates it?
                                 |
                     Fix -> Load test -> Alert -> Document
```

## 24.2 Case 1: The Memoization Map That Ate the Heap

**Symptom:** A reporting service is OOMKilled every 3-4 days. Heap after full GC rises in a straight line. No traffic change.

**Diagnosis:** `jcmd GC.class_histogram` shows `HashMap$Node` and `String` at the top. In MAT, the dominator tree shows one `ConcurrentHashMap` retaining 78% of the heap. Path to GC roots: `ReportService.cache`, a field of a Spring singleton.

**Root cause:** `cache.computeIfAbsent(from + "|" + to + "|" + filter, ...)` -- keys include user-chosen date ranges and free-text filters. Effectively unbounded cardinality.

**Fix:** Caffeine with `maximumWeight` (weigher based on report row count) and `expireAfterWrite(15m)`, `recordStats()`.

**Prevention:** Code-review rule: "No `Map` field in a singleton without a documented bound." Alert on heap-after-GC trend and on cache eviction count dropping to zero.

## 24.3 Case 2: Shared HashMap, Pinned CPUs

**Symptom:** After a release, two pods go to 100% CPU on several cores; requests time out; no exceptions in logs.

**Diagnosis:** Three thread dumps 5 s apart show the same threads `RUNNABLE` inside `java.util.HashMap$TreeNode.find` / `HashMap$TreeNode.balanceInsertion` with identical stacks -- they are not making progress.

**Root cause:** A `HashMap` in a `@Component` was populated lazily from request threads. Concurrent `put`s during resize/treeification corrupted the internal structure (Java 8+ avoids the Java 7 resize loop, but concurrent mutation can still corrupt trees and lose entries).

**Fix:** `ConcurrentHashMap` with `computeIfAbsent`; better, preload at startup into an immutable `Map.copyOf`.

**Prevention:** Static analysis / review rule: non-final or mutable `HashMap`/`ArrayList` fields in singletons require a thread-safety comment. Add a concurrency test using many threads against the component.

## 24.4 Case 3: The Export Endpoint and the GC Death Spiral

**Symptom:** Every night at 02:00 latency for all endpoints jumps to seconds; GC logs show back-to-back full GCs; occasionally `OutOfMemoryError: Java heap space`.

**Diagnosis:** JFR allocation profile points to `OrderExportController.export`; heap dump during the event shows 1.3M `Order` entities in the Hibernate persistence context plus 1.3M DTOs in an `ArrayList`.

**Root cause:** `orderRepository.findAll()` called by a partner's nightly export job.

**Fix:** Cursor streaming with fetch size 500, `entityManager.detach` per row, NDJSON `StreamingResponseBody` (Section 19.5). Memory for the export became flat at ~20 MB.

**Prevention:** Ban `findAll()` without `Pageable` on large tables (ArchUnit rule or custom repository base). Enforce a maximum page size in controllers (`spring.data.web.pageable.max-page-size`).

## 24.5 Case 4: Humongous Allocation Storm

**Symptom:** Batch report service on G1 with 4 GB heap shows frequent `Pause Young (Concurrent Start) (G1 Humongous Allocation)` and some `To-space exhausted` events; throughput drops by 40%.

**Diagnosis:** GC log shows humongous regions spiking during report generation. Allocation profiling shows `Arrays.copyOf` from `ArrayList.grow`.

**Root cause:** Results accumulated in `new ArrayList<>()` growing to 3M elements: each 1.5x growth step above ~262K elements allocated a new humongous `Object[]` (region size 2 MB, threshold 1 MB).

**Fix:** Process in chunks of 10,000 rows written straight to the output; where a full list was truly required, presize from a `count` query.

**Prevention:** GC log dashboards with humongous allocation counts; capacity review for any in-memory list above ~100K elements.

## 24.6 Case 5: The Composite Key With a Bad hashCode

**Symptom:** p99 latency of a pricing API grows from 15 ms to 900 ms as the catalog grows; CPU rises proportionally. Small test environments are fine.

**Diagnosis:** JFR method profiling: 60% of CPU in `PriceKey.equals` and `HashMap$TreeNode.find`. Histogram shows 400K `HashMap$TreeNode` instances.

**Root cause:** `PriceKey.hashCode()` returned `regionId ^ productId`. Region ids and product ids were drawn from overlapping small integer ranges, so many different keys produced the same few hash values. `PriceKey` was not `Comparable`, so treeified bins could not order colliding keys.

**Fix:** Convert `PriceKey` to a record (proper 31-based combination) -- p99 returned to 12 ms.

**Prevention:** Unit test asserting distribution of hash codes over a realistic sample (for example, distinct hash count >= 99% of distinct keys). Prefer records for keys.

## 24.7 Case 6: Orphans That Never Get Deleted

**Symptom:** Users report deleted order lines reappearing. Database shows duplicate line rows for some orders.

**Diagnosis:** `Order.lines` is a `Set<OrderLine>`; `OrderLine` uses Lombok `@EqualsAndHashCode` including the generated `id`. Debugging shows `lines.remove(line)` returning `false` for lines that were added and persisted in the same transaction.

**Root cause:** The hash code changed when the id was assigned on flush, leaving the element in the wrong bucket (Section 19.3).

**Fix:** Id-based `equals` with a constant class-based `hashCode`; removed Lombok equality from all entities.

**Prevention:** ArchUnit rule: classes annotated with `@Entity` must not use `@Data` or `@EqualsAndHashCode`. Integration test: add, flush, remove, flush, assert row count.

## 24.8 Case 7: It Worked on Java 8

**Symptom:** After upgrading from Java 8 to Java 17, a rules engine fails intermittently with `IllegalStateException: Recursive update`.

**Diagnosis:** Stack trace shows `ConcurrentHashMap.computeIfAbsent` re-entered from inside its own mapping function while resolving dependent rules.

**Root cause:** Recursive `computeIfAbsent` (Section 21.3). On Java 8 the same code occasionally hung at 100% CPU, which had been attributed to "infrastructure issues" and fixed by restarts.

**Fix:** Resolve dependencies outside the map, then `putIfAbsent`; added cycle detection for rule graphs.

**Prevention:** Code-review rule: no map access inside `compute*` functions. JDK upgrade test plans should include concurrency and caching code paths, not just compilation.

## 24.9 Case 8: CopyOnWriteArrayList as an In-Flight Registry

**Symptom:** A gateway's young GC frequency triples after adding request tracking; allocation rate reaches ~2 GB/s.

**Diagnosis:** JFR allocation samples show `Arrays.copyOf` in `CopyOnWriteArrayList.add` and `remove`.

**Root cause:** Every request added itself to a `CopyOnWriteArrayList` of in-flight requests (~8,000 elements) and removed itself at completion -- two full array copies per request at 15,000 requests/s.

**Fix:** `ConcurrentHashMap.newKeySet()` keyed by request id; the metric "in-flight count" moved to a `LongAdder`.

**Prevention:** Review rule: copy-on-write collections require a comment stating expected write frequency and size.

## 24.10 Incident Pattern Summary

| Symptom | First tool | Typical collection root cause |
|---|---|---|
| Heap grows linearly over days | Heap dump -> dominator tree | Unbounded map, listener registry, ThreadLocal |
| Sudden OOM at specific times | JFR allocation + heap dump | Loading entire result sets into lists |
| 100% CPU, no errors | Thread dumps, CPU profile | Concurrent `HashMap` mutation, hash collisions, recursive compute |
| Latency grows with data size | CPU profile | Poor `hashCode`, `List.contains` in loops, `LinkedList.get(i)` |
| High allocation rate | JFR / `-prof gc` | Copy-on-write misuse, boxing, over-presized temporary collections |
| Wrong or duplicate data | Logs + targeted tests | Mutable keys, entity equality, `TreeSet` comparator dropping items |

---

# Chapter 25: Architect Decision Matrix and Review Checklist

> **Goal:** A one-stop reference for choosing collections and reviewing collection-heavy code at architect level.

## 25.1 Master Decision Matrix

| Requirement | Default choice | Strong alternative | Avoid |
|---|---|---|---|
| Ordered list, index access | `ArrayList` (presized when known) | `List.of` / `Stream.toList()` for read-only results | `LinkedList`, `Vector` |
| Queue / stack (single thread) | `ArrayDeque` | -- | `Stack`, `LinkedList` |
| Key-value lookup | `HashMap` (`HashMap.newHashMap(n)`) | `EnumMap` for enum keys | `Hashtable` |
| Insertion-ordered map or set | `LinkedHashMap` / `LinkedHashSet` | Sequenced APIs (Java 21) | Relying on `HashMap` order |
| Sorted keys, range queries | `TreeMap` / `TreeSet` | Sorted array + binary search for read-only data | Sorting a list on every request |
| Uniqueness / membership | `HashSet` | `EnumSet`; Bloom filter as a pre-filter | `List.contains` in loops |
| Immutable reference data | `Map.copyOf` / `List.copyOf` behind a `volatile` field | Guava `ImmutableMap` | Mutable shared maps |
| Shared mutable map | `ConcurrentHashMap` | `ConcurrentSkipListMap` when sorted | `synchronizedMap`, plain `HashMap` |
| Concurrent counters | `ConcurrentHashMap<K, LongAdder>` | Micrometer counters | `synchronized` increments |
| Rarely changing listener list | `CopyOnWriteArrayList` | Immutable list + `volatile` | `synchronizedList` iteration without lock |
| Producer-consumer | `ArrayBlockingQueue` (bounded) | `LinkedBlockingQueue(capacity)` | Unbounded queues |
| In-process cache | Caffeine | `LinkedHashMap` LRU for small, low-QPS cases | Unbounded `ConcurrentHashMap` |
| Millions of primitive values | Primitive arrays / fastutil / Eclipse Collections | RoaringBitmap for int sets | `List<Integer>`, `Map<Long, Long>` |
| Huge or restart-surviving data | External store (DB, Redis) | Chronicle Map (off-heap) | Heap above the compressed-oops limit |
| Large result sets | Keyset pagination, cursor streaming | Spring Batch | `findAll()` into a `List` |

## 25.2 Choosing by Non-Functional Requirement

| NFR | Questions to ask | Collection implications |
|---|---|---|
| Latency (p99) | Any O(n) operations on hot paths? Lock contention? GC pauses? | Hash-based lookups, contiguous memory, lock-free reads, bounded sizes |
| Throughput | Allocation per request? Contended locks? | Presizing, primitives, `LongAdder`, avoid copy-on-write under writes |
| Memory | Bytes per entry x entries x pods? | Primitive collections, compact keys, bounded caches, off-heap |
| Correctness | Are keys immutable? Is equality well defined? | Records, defensive copies, consistent entity equality |
| Determinism | Does output order matter (APIs, signatures, tests)? | `List`, `LinkedHashMap`, explicit sorting; never `HashSet`/`Set.of` order |
| Security | Do untrusted inputs become keys or sizes? | Input limits, typed DTOs, bounded collections, keyed hashing |
| Operability | Can we see sizes, hit rates, queue depths? | Micrometer gauges, cache stats, executor metrics |

## 25.3 Code Review Checklist

### API Design
- [ ] Parameters and return types use interfaces (`List`, `Map`, `Set`), not implementations.
- [ ] Methods return empty collections, never `null`.
- [ ] Returned collections are immutable or documented as views; no internal state leaks.
- [ ] Records and events defensively copy collection components (`List.copyOf`).
- [ ] Output order is deterministic where clients, caches, or signatures depend on it.

### Correctness
- [ ] Keys of `HashMap`/`HashSet` are immutable with consistent `equals`/`hashCode` (records preferred).
- [ ] `TreeMap`/`TreeSet` comparators are consistent with equals or include tie-breakers.
- [ ] No `BigDecimal`, floating-point or array keys without normalization.
- [ ] No modification of a collection while iterating it (use `removeIf`, iterators).
- [ ] `subList`, `Arrays.asList`, `keySet()`, `values()` views are not stored beyond their source's lifetime.

### Concurrency
- [ ] Every mutable collection field in a singleton is thread-safe or confined, and documented.
- [ ] Compound operations use atomic methods (`computeIfAbsent`, `merge`), not check-then-act.
- [ ] `compute*` functions are short, do no I/O and do not touch the same map.
- [ ] Copy-on-write collections have a documented low write rate.
- [ ] Executor queues are bounded with an explicit rejection policy.

### Memory and Performance
- [ ] Long-lived maps have a documented bound or use a bounded cache.
- [ ] Capacity estimate (bytes per entry x entries) exists for large structures.
- [ ] Collections are presized when the size is known; not over-presized in hot paths.
- [ ] No `List.contains`/`indexOf` inside loops over large data -- use a `Set`/`Map`.
- [ ] No boxing-heavy collections in hot numeric loops.
- [ ] No unbounded `findAll()` or result lists; pagination or streaming is used.

### Persistence and Serialization
- [ ] Entity collections mapped deliberately (`Set` vs bag vs `@OrderColumn`).
- [ ] Entity equality follows the project standard; no Lombok `@Data` on entities.
- [ ] Managed collections are mutated, never replaced.
- [ ] Entities are not serialized directly to JSON; DTOs are used.
- [ ] Generic collections are deserialized with `TypeReference`.

### Observability
- [ ] Caches record stats and export metrics.
- [ ] Queue depth and executor saturation are monitored.
- [ ] Heap dumps on OOM are enabled and stored somewhere persistent.

## 25.4 Anti-Pattern Catalogue

| Smell | Why it hurts | Fix |
|---|---|---|
| `static Map` used as a cache | Unbounded growth, no expiry | Caffeine with size and TTL |
| `new HashMap<>()` field mutated by request threads | Corruption, lost writes, CPU spin | `ConcurrentHashMap` or immutable snapshot |
| `list.contains(x)` in a loop | O(n^2) | Convert to `HashSet` once |
| `LinkedList` "for fast inserts" | Cache misses, 6x memory per element | `ArrayList` / `ArrayDeque` |
| `Collectors.toMap` without merge function on non-unique keys | `IllegalStateException: Duplicate key` in production data | Supply merge function or use `groupingBy` |
| `Collectors.toMap` with possible null values | `NullPointerException` | Filter nulls or collect manually |
| `parallelStream()` in request handling | Competes for the shared common ForkJoinPool | Sequential streams, or a dedicated executor for real parallel work |
| Returning `Set.of`/`HashSet` to JSON | Non-deterministic output order | `List` or sorted collection |
| `findAll()` on large tables | OOM, GC storms | Keyset pagination or streaming |
| Lombok `@Data` on entities | Broken sets, lazy loading, recursion | Explicit entity equality |
| Unbounded executor queue | OOM under overload, unbounded latency | `ArrayBlockingQueue` + rejection policy |
| Recursive `computeIfAbsent` | Hang, ISE, or deadlock depending on JDK and data | Compute outside, then `putIfAbsent` |

## 25.5 The Ten Rules

1. **Default to `ArrayList`, `HashMap`, `HashSet`, `ArrayDeque`** -- deviate only with a reason you can state.
2. **Every long-lived collection needs a bound.** If you cannot state it, you have a leak.
3. **Keys must be immutable** and have well-distributed, consistent `equals`/`hashCode`.
4. **Expose immutable collections** across boundaries; copy defensively in records.
5. **Never share mutable non-thread-safe collections** between threads; prefer immutable snapshots.
6. **Atomic means per key** in `ConcurrentHashMap`; keep `compute*` functions tiny.
7. **Do the memory math** -- bytes per entry x entries x pods -- before production does it for you.
8. **Stream or page large data**; never load unbounded result sets into lists.
9. **Measure before optimizing** with JFR, heap dumps and JMH; justify every non-JDK collection.
10. **Make collections observable** -- sizes, hit rates, queue depths -- so you see problems before users do.

---



# Chapter 26: Interview Preparation - 150+ Questions with Answers

---

## BEGINNER LEVEL (Questions 1-40)

**Q1. What is the Java Collections Framework?**
The JCF is a unified architecture in `java.util` that provides interfaces (List, Set, Map, Queue), implementations (ArrayList, HashSet, HashMap), and algorithms (sort, search) for storing and manipulating groups of objects.

**Q2. What is the difference between Collection and Collections?**
`Collection` is a root **interface** for List, Set, Queue. `Collections` is a **utility class** with static methods like `sort()`, `synchronizedList()`, `unmodifiableMap()`.

**Q3. What is the difference between Array and ArrayList?**
Arrays are fixed-size, support primitives, and have O(1) access. ArrayList is dynamic, stores objects only (autoboxing for primitives), and provides a rich API.

**Q4. What is the difference between ArrayList and LinkedList?**
ArrayList uses a resizable array (O(1) random access, O(n) insertion). LinkedList uses doubly-linked nodes (O(n) random access, O(1) add/remove at ends).

**Q5. What is the difference between List and Set?**
List allows duplicates and maintains insertion order with index access. Set does not allow duplicates and (in HashSet) does not guarantee order.

**Q6. What is the difference between HashSet and TreeSet?**
HashSet uses hashing (O(1) operations, unordered). TreeSet uses a Red-Black Tree (O(log n) operations, sorted order).

**Q7. What is the difference between HashMap and Hashtable?**
HashMap: not synchronized, allows one null key, extends AbstractMap. Hashtable: synchronized, no null key/value, extends Dictionary (legacy).

**Q8. Why HashMap allows one null key but Hashtable does not?**
HashMap explicitly handles null keys by mapping them to bucket index 0 (`hash(null) = 0`). Hashtable calls `key.hashCode()` directly, which throws NPE on null.

**Q9. What is the default capacity and load factor of HashMap?**
Default capacity is 16, default load factor is 0.75 (resizes at 12 entries).

**Q10. What happens when two keys have the same hashCode in HashMap?**
A collision occurs - both entries go to the same bucket. They are stored in a linked list (or tree if > 8 entries). On `get()`, `equals()` is used to find the correct entry.

**Q11. What is the difference between Comparable and Comparator?**
`Comparable` (in the class itself, `compareTo()`, natural ordering) vs `Comparator` (external, `compare()`, custom ordering). TreeSet/TreeMap use one of these.

**Q12. What is the difference between Iterator and ListIterator?**
Iterator: forward-only, works with any Collection. ListIterator: bidirectional, index-based operations, works only with List.

**Q13. What is the difference between Iterator and Enumeration?**
Iterator: fail-fast, has `remove()`. Enumeration: legacy, no `remove()`, verbose method names (`hasMoreElements()`/`nextElement()`).

**Q14. Can we use null as a key in HashMap?**
Yes, exactly one null key is allowed. It is always stored in bucket 0.

**Q15. Can we use null as a key in TreeMap?**
No (with natural ordering). TreeMap calls `compareTo()` on the key, which throws NPE for null. With a custom Comparator that handles null, it's theoretically possible.

**Q16. What is the difference between poll() and remove() in Queue?**
`remove()` throws `NoSuchElementException` if queue is empty. `poll()` returns `null` if empty.

**Q17. What is the difference between peek() and element() in Queue?**
`element()` throws `NoSuchElementException` if empty. `peek()` returns `null`.

**Q18. How does ArrayList grow internally?**
New capacity = old capacity + (old capacity >> 1), i.e., grows by 50%. Uses `Arrays.copyOf()` which calls `System.arraycopy()`.

**Q19. What is the default size of ArrayList?**
The default capacity is 10 (allocated lazily on first `add()`).

**Q20. What is the difference between synchronized collection and concurrent collection?**
Synchronized collections lock the entire collection per operation. Concurrent collections (ConcurrentHashMap) use fine-grained locking/CAS for better throughput.

**Q21. What is an immutable collection?**
A collection that cannot be modified after creation. `List.of()`, `Set.of()`, `Map.of()` (Java 9+), `Collections.unmodifiableXxx()`.

**Q22. What is the difference between `Collections.unmodifiableList()` and `List.of()`?**
`unmodifiableList()` is a view wrapper - changes to the original list are visible. `List.of()` creates a truly immutable copy.

**Q23. What is `Arrays.asList()`?**
Returns a fixed-size list backed by the array. You can `set()` elements but cannot `add()` or `remove()` (throws `UnsupportedOperationException`).

**Q24. How to convert Array to ArrayList?**
`new ArrayList<>(Arrays.asList(array))` - creates a mutable ArrayList from the array.

**Q25. What is the difference between `remove(int index)` and `remove(Object o)` in List?**
`remove(int)` removes by index, returns the removed element. `remove(Object)` removes the first occurrence, returns boolean.

**Q26. What is the initial capacity and growth of Vector?**
Initial capacity: 10. Growth: doubles (100% increase), unlike ArrayList which grows by 50%.

**Q27. Why is Stack class considered deprecated in practice?**
Stack extends Vector (IS-A violation), inherits synchronized overhead and non-LIFO methods like `add(index, e)`. Use `Deque` (ArrayDeque) instead.

**Q28. What is EnumSet?**
A specialized Set for enum types using a bit vector internally. Extremely fast (O(1) all operations) and memory efficient.

**Q29. What is `IdentityHashMap`?**
A Map that uses reference equality (`==`) instead of `equals()` for key comparison. Used in serialization and graph algorithms.

**Q30. What does `Collections.synchronizedList()` return?**
A wrapper list where every method is synchronized on a mutex object. Iteration still needs external synchronization.

**Q31. Can a Set contain duplicate elements?**
No. If you try to add a duplicate, `add()` returns `false` and the set remains unchanged.

**Q32. What is the difference between `HashMap.put()` and `HashMap.putIfAbsent()`?**
`put()` always inserts/overwrites. `putIfAbsent()` only inserts if the key is absent or mapped to null.

**Q33. How to sort a List in Java?**
`Collections.sort(list)` or `list.sort(comparator)` (Java 8+). Both use TimSort (O(n log n)).

**Q34. What is WeakHashMap?**
A Map with weak-reference keys. Entries are automatically removed when keys are garbage collected. Used for caches.

**Q35. How does LinkedHashSet maintain insertion order?**
It uses LinkedHashMap internally, which maintains a doubly-linked list through entries.

**Q36. Can we add heterogeneous objects to a collection?**
Without generics, yes (stored as Object). With generics, the compiler enforces type safety.

**Q37. What is the `NavigableSet` interface?**
Extends SortedSet with navigation methods: `lower()`, `floor()`, `ceiling()`, `higher()`, `pollFirst()`, `pollLast()`, `descendingSet()`.

**Q38. What is the `NavigableMap` interface?**
Extends SortedMap with navigation methods: `lowerKey()`, `floorKey()`, `ceilingKey()`, `higherKey()`, `pollFirstEntry()`, `pollLastEntry()`.

**Q39. What is `Collections.singletonList()`?**
Returns an immutable list containing only the specified element. Memory efficient for single-element lists.

**Q40. What is the time complexity of `contains()` in ArrayList vs HashSet?**
ArrayList: O(n) linear search. HashSet: O(1) average (hash-based lookup).

---

## INTERMEDIATE LEVEL (Questions 41-80)

**Q41. How does HashSet ensure uniqueness?**
HashSet is backed by HashMap. Elements are stored as keys with a dummy value. When `add(e)` is called, if `map.put(e, PRESENT)` returns a non-null value, it means the element already existed.

**Q42. What happens if we override `equals()` but not `hashCode()`?**
Two logically equal objects may have different hashCodes, placing them in different HashMap buckets. This breaks Set uniqueness and Map key lookup.

**Q43. What is ConcurrentModificationException?**
Thrown by fail-fast iterators when the collection is structurally modified during iteration (except through the iterator's own `remove()` method).

**Q44. How to avoid ConcurrentModificationException?**
Use `Iterator.remove()`, `removeIf()` (Java 8), collect-then-remove pattern, CopyOnWriteArrayList, or ConcurrentHashMap.

**Q45. What is the `Spliterator` interface?**
Introduced in Java 8 for parallel stream processing. It can split a collection into partitions for parallel traversal. Methods: `tryAdvance()`, `trySplit()`, `characteristics()`.

**Q46. How does a PriorityQueue order elements?**
Using a binary min-heap. The head is the smallest element (by natural ordering or Comparator). It is NOT sorted - only the head is guaranteed to be the minimum.

**Q47. What is the difference between PriorityQueue and TreeSet?**
PriorityQueue allows duplicates, provides O(1) `peek()` for min, uses heap. TreeSet has no duplicates, all elements sorted, uses Red-Black Tree.

**Q48. What is `Deque` and when to use it?**
Double-Ended Queue supporting insertion/removal at both ends. Use as Stack (LIFO) or Queue (FIFO). Recommended over `Stack` class.

**Q49. What is the difference between ArrayDeque and LinkedList as a Deque?**
ArrayDeque: array-based circular buffer, better cache locality, less memory. LinkedList: node-based, higher memory overhead, allows null elements.

**Q50. How does LinkedList implement both List and Deque?**
It uses a doubly-linked node structure. `get(index)` traverses nodes (List behavior). `addFirst()`/`addLast()` directly modify head/tail pointers (Deque behavior).

**Q51. What is the `computeIfAbsent()` method?**
If the key has no mapping, computes the value using the provided function and inserts it. Atomic in ConcurrentHashMap.
```java
map.computeIfAbsent("key", k -> expensiveComputation(k));
```

**Q52. What is the `merge()` method in Map?**
If key exists, applies the remapping function to merge values. If absent, inserts the value.
```java
map.merge("key", 1, Integer::sum); // Increment count
```

**Q53. How does `HashMap` handle hash collisions in Java 8 vs Java 7?**
Java 7: Linked list only (O(n) worst case). Java 8: Linked list for ≤8 entries, Red-Black Tree for >8 (O(log n) worst case).

**Q54. What is treeification in HashMap?**
When a bucket's chain length exceeds `TREEIFY_THRESHOLD` (8) AND table capacity ≥ `MIN_TREEIFY_CAPACITY` (64), the linked list is converted to a Red-Black Tree.

**Q55. What is the `TREEIFY_THRESHOLD` in HashMap?**
8. When a bucket has more than 8 entries, the linked list is converted to a tree (if capacity ≥ 64).

**Q56. What is the `UNTREEIFY_THRESHOLD` in HashMap?**
6. When a tree bucket shrinks to 6 or fewer entries, it's converted back to a linked list.

**Q57. Why is HashMap capacity always a power of 2?**
So that `hash & (capacity - 1)` can be used instead of `hash % capacity`. Bitwise AND is significantly faster than modulo.

**Q58. What is the hash() distribution function used in Java 8 HashMap?**
`(h = key.hashCode()) ^ (h >>> 16)`. XORs upper 16 bits with lower 16 bits to spread hash values and reduce collisions for small tables.

**Q59. How does HashMap resize?**
When `size > capacity * loadFactor`, the table doubles in size. Each entry either stays at the same index or moves to `oldIndex + oldCapacity`, determined by `(hash & oldCapacity) == 0`.

**Q60. What is the difference between HashMap and LinkedHashMap?**
LinkedHashMap maintains entry insertion order (or access order) via a doubly-linked list. HashMap has no ordering guarantee.

**Q61. How to implement an LRU Cache in Java?**
Extend `LinkedHashMap` with `accessOrder=true` and override `removeEldestEntry()` to evict when size exceeds capacity.

**Q62. What is `CopyOnWriteArrayList`?**
A thread-safe List where every mutation (add, remove, set) creates a new copy of the internal array. Ideal for read-heavy, write-rare scenarios.

**Q63. What is the difference between `fail-fast` and `fail-safe` iterators?**
Fail-fast: detect concurrent modification via `modCount`, throw CME (ArrayList, HashMap). Fail-safe: work on a copy/snapshot, never throw CME (CopyOnWriteArrayList, ConcurrentHashMap).

**Q64. How does `modCount` track concurrent modification?**
`modCount` is incremented on every structural modification. The iterator saves it as `expectedModCount` and checks equality before each operation.

**Q65. What is the difference between `Comparable` and `Comparator` with examples?**
```java
// Comparable: class implements comparison logic
class Employee implements Comparable<Employee> {
    public int compareTo(Employee o) { return this.name.compareTo(o.name); }
}

// Comparator: external comparison logic
Comparator<Employee> bySalary = Comparator.comparing(Employee::getSalary);
```

**Q66. How to make a collection thread-safe?**
`Collections.synchronizedXxx()`, `ConcurrentHashMap`, `CopyOnWriteArrayList`, `BlockingQueue`, or external synchronization.

**Q67. What is `Collections.unmodifiableList()` and when to use it?**
Returns a read-only view wrapper. Use to return immutable references from APIs, protecting internal state.

**Q68. What is the diamond operator?**
Java 7+ type inference: `List<String> list = new ArrayList<>()` - compiler infers generic type.

**Q69. Can we add elements to an unmodifiable collection?**
No, `add()`/`remove()` throw `UnsupportedOperationException`. But changes to the original collection (for `Collections.unmodifiableXxx()`) are visible.

**Q70. What is the difference between `List.of()` and `Arrays.asList()`?**
`List.of()`: truly immutable, no nulls allowed. `Arrays.asList()`: fixed-size, backed by array, allows set(), allows nulls.

**Q71. How does `TreeMap` maintain sorted order?**
Uses a Red-Black Tree (self-balancing BST). Keys are sorted by natural ordering or a Comparator.

**Q72. What is the `subMap()` method in TreeMap?**
Returns a view of the map whose keys range from `fromKey` to `toKey`.
```java
NavigableMap<String, V> sub = treeMap.subMap("B", true, "F", false);
```

**Q73. What is `EnumMap` and why is it faster than HashMap?**
A Map for enum keys using an internal array indexed by ordinal value. O(1) direct access, no hashing needed.

**Q74. What is the `removeIf()` method?**
Java 8 default method on Collection that removes elements matching a predicate. Safe from CME.
```java
list.removeIf(item -> item.getAge() < 18);
```

**Q75. What are the Java 9+ collection factory methods?**
`List.of()`, `Set.of()`, `Map.of()`, `Map.ofEntries()`. Create immutable collections.

**Q76. What is `Collectors.toUnmodifiableList()`?**
Java 10+ collector that creates an immutable list from stream. Equivalent to `collectingAndThen(toList(), Collections::unmodifiableList)`.

**Q77. How to convert List to Map in Java 8?**
```java
Map<Long, Employee> map = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Function.identity()));
```

**Q78. What is `Collectors.groupingBy()`?**
Groups stream elements by a classifier function, returning `Map<K, List<V>>`.

**Q79. What is `Collectors.partitioningBy()`?**
Special case of grouping that creates exactly two groups (true/false) based on a predicate.

**Q80. What is the difference between `stream()` and `parallelStream()`?**
`stream()`: sequential processing. `parallelStream()`: uses ForkJoinPool for parallel processing. Use parallel only for CPU-intensive operations on large datasets.

---

## ADVANCED LEVEL (Questions 81-130)

**Q81. Explain the complete internal working of HashMap.put().**
1) Compute hash: `(h = key.hashCode()) ^ (h >>> 16)`. 2) Find bucket: `hash & (n-1)`. 3) If empty bucket: create new Node. 4) If occupied: traverse chain - if key found (by hash AND equals), update value; else append new node. 5) If chain length ≥ 8: treeify. 6) If size > threshold: resize (double capacity).

**Q82. Why did Java 8 switch from head insertion to tail insertion in HashMap?**
Head insertion in Java 7 could cause infinite loops under concurrent resize (circular references in linked list). Tail insertion maintains order and avoids this issue.

**Q83. How does ConcurrentHashMap achieve thread safety without locking the entire map?**
Java 8: Empty bins use CAS (lock-free). Occupied bins use `synchronized` on the first node of the bin only. Reads use volatile access (no locks). This provides high concurrency.

**Q84. What is CAS (Compare-And-Swap)?**
An atomic CPU instruction: if current value == expected value, set to new value. ConcurrentHashMap uses CAS for lock-free insertion into empty bins.

**Q85. How does ConcurrentHashMap.size() work?**
Uses a `baseCount` with `CounterCell` array for distributed counting (like `LongAdder`). Avoids single-point contention on a counter variable.

**Q86. What is the difference between `ConcurrentHashMap.putIfAbsent()` and `HashMap.putIfAbsent()`?**
Both have same behavior, but ConcurrentHashMap's is atomic (thread-safe). HashMap's is not atomic under concurrent access.

**Q87. Can ConcurrentHashMap have null keys or values?**
No. Both null key and null value throw `NullPointerException`. This is by design - null would be ambiguous with "key not found".

**Q88. What is a Red-Black Tree? How is it used in HashMap?**
A self-balancing BST with color properties ensuring O(log n) height. In HashMap (Java 8+), when a bucket's chain exceeds 8 entries, it converts from linked list to red-black tree.

**Q89. What are Red-Black Tree rotations?**
Left rotation and right rotation are used to rebalance the tree after insertions/deletions. They change parent-child relationships while maintaining BST properties.

**Q90. How does TreeMap guarantee O(log n) operations?**
TreeMap uses a Red-Black Tree. After every insertion/deletion, the tree self-balances through recoloring and rotations, keeping height ≤ 2·log₂(n+1).

**Q91. What is the difference between `synchronized(map)` and `ConcurrentHashMap`?**
`synchronized(map)`: exclusive lock, only one thread operates at a time. ConcurrentHashMap: per-bin locking + CAS, multiple threads operate concurrently on different bins.

**Q92. What is `ConcurrentSkipListMap`?**
A concurrent, sorted NavigableMap using skip lists. Provides O(log n) operations with thread safety. Use instead of `synchronizedMap(new TreeMap())`.

**Q93. How does `LinkedHashMap` support access-order iteration?**
When `accessOrder=true`, every `get()` or `put()` moves the accessed entry to the tail of the doubly-linked list. Iteration goes head->tail (eldest->newest).

**Q94. What is `WeakHashMap` and when would you use it?**
A Map where keys are held via `WeakReference`. When a key is GC'd, its entry is automatically removed. Used for metadata caches tied to object lifecycle.

**Q95. How does `IdentityHashMap` differ from `HashMap` in collision resolution?**
Uses `System.identityHashCode()` instead of `hashCode()`, and `==` instead of `equals()`. Uses linear probing instead of chaining.

**Q96. What is the difference between `keySet()`, `values()`, and `entrySet()`?**
All three return **views** backed by the map. `keySet()`: Set of keys. `values()`: Collection of values. `entrySet()`: Set of Map.Entry pairs. Changes to views affect the map.

**Q97. What is `Map.Entry`?**
An inner interface of Map representing a key-value pair. Methods: `getKey()`, `getValue()`, `setValue()`.

**Q98. How to iterate over a Map efficiently?**
```java
// Best practice: entrySet() to avoid double lookup
for (Map.Entry<K, V> entry : map.entrySet()) {
    K key = entry.getKey();
    V value = entry.getValue();
}
// Java 8:
map.forEach((key, value) -> { ... });
```

**Q99. What is the `Spliterator.characteristics()` method?**
Returns characteristics of the collection: ORDERED, DISTINCT, SORTED, SIZED, NONNULL, IMMUTABLE, CONCURRENT, SUBSIZED.

**Q100. How does `Collections.sort()` work internally?**
Uses TimSort (hybrid of merge sort and insertion sort). O(n log n) worst case, O(n) best case (nearly sorted data). Stable sort.

**Q101. What is the difference between `Comparator.naturalOrder()` and `Comparator.reverseOrder()`?**
`naturalOrder()`: sorts by the element's `compareTo()`. `reverseOrder()`: reverse of natural order. Both return singleton Comparator instances.

**Q102. Explain `Comparator.comparing()` with `thenComparing()`.**
```java
Comparator<Employee> comp = Comparator.comparing(Employee::getDepartment)
                                      .thenComparing(Employee::getSalary)
                                      .thenComparing(Employee::getName);
```
Chains multiple comparison criteria.

**Q103. What is `Comparator.nullsFirst()` and `nullsLast()`?**
Wraps a Comparator to handle null values: `nullsFirst()` sorts nulls before non-nulls, `nullsLast()` sorts nulls after.

**Q104. How do streams differ from collections?**
Collections store data (eager). Streams process data (lazy, can be infinite). Streams don't mutate source, support parallel processing, and are consumed once.

**Q105. What is a short-circuiting stream operation?**
Operations that don't need to process all elements: `findFirst()`, `findAny()`, `anyMatch()`, `allMatch()`, `noneMatch()`, `limit()`.

**Q106. What is `Collectors.toMap()` merge function?**
When duplicate keys are found, the merge function decides which value to keep:
```java
Collectors.toMap(Employee::getDept, Employee::getName, (e1, e2) -> e1 + ", " + e2)
```

**Q107. How does `parallelStream()` work internally?**
Uses the common ForkJoinPool. The Spliterator splits the source into chunks, each processed by a separate thread. Results are combined.

**Q108. What is `Collectors.collectingAndThen()`?**
Applies a finishing transformation after collection:
```java
Collectors.collectingAndThen(Collectors.toList(), Collections::unmodifiableList)
```

**Q109. How does `Map.compute()` differ from `computeIfAbsent()`?**
`compute()`: always applies the remapping function, even if key exists. `computeIfAbsent()`: only computes if key is absent.

**Q110. What is the difference between `Map.replace()` and `Map.put()`?**
`replace()` only replaces if the key already exists (returns null if not). `put()` always inserts/updates.

**Q111. How does `ArrayDeque` implement a circular buffer?**
Uses an array with `head` and `tail` indices. When indices reach the end, they wrap around using bitwise AND: `index & (length - 1)`.

**Q112. Why are null elements not allowed in ArrayDeque?**
Because `null` is used as a sentinel value by `poll()` and `peek()` to indicate an empty deque.

**Q113. What is the `subList()` method and its pitfalls?**
Returns a view of the original list. Modifications to the subList affect the original. Structural changes to the original invalidate the subList (CME risk).

**Q114. What is `Collections.checkedList()`?**
Returns a type-safe view that checks runtime type of every element added. Prevents heap pollution from raw types.

**Q115. How to create a synchronized Set in Java?**
`Collections.synchronizedSet(new HashSet<>())` or `ConcurrentHashMap.newKeySet()` or `CopyOnWriteArraySet`.

**Q116. What is the time complexity of `TreeMap.subMap()`?**
O(log n) to find boundaries, O(k) to iterate where k is the number of entries in range.

**Q117. How does `PriorityQueue.remove(Object)` work?**
Linear search O(n) to find the element, then sift-down O(log n) to restore heap property. Overall O(n).

**Q118. What are the differences between Queue and Deque?**
Queue: insert at tail, remove from head (FIFO). Deque: insert/remove at both ends. Deque can act as both Queue and Stack.

**Q119. How does `Collections.binarySearch()` work?**
Requires a sorted list. Uses binary search (O(log n) for RandomAccess lists, O(n log n) for linked lists due to traversal).

**Q120. What is the difference between `Iterator.remove()` and `Collection.remove()`?**
`Iterator.remove()` removes the current element safely during iteration (updates modCount). `Collection.remove()` during iteration causes CME.

**Q121. What is the `Set.copyOf()` method?**
Java 10+. Returns an unmodifiable Set containing the elements of the given collection. No nulls allowed.

**Q122. How does `HashMap` handle the case when `hashCode()` returns the same value for all keys?**
All entries go to the same bucket. Pre-Java 8: O(n) linked list traversal. Java 8+: converts to Red-Black Tree after 8 entries -> O(log n).

**Q123. What is the significance of `initialCapacity` in HashMap constructor?**
Pre-sizing avoids repeated resizing. Best practice: set to `(expectedEntries / loadFactor) + 1`.

**Q124. What is `System.identityHashCode()`?**
Returns the default hashCode (memory-based) even if `hashCode()` is overridden. Used by `IdentityHashMap`.

**Q125. How does `LinkedList` optimize `get(index)`?**
It checks if `index < size/2`. If yes, traverses from `first`; otherwise from `last`. Still O(n) but halves the traversal.

**Q126. What are the NavigableMap methods `floorEntry()`, `ceilingEntry()`, `lowerEntry()`, `higherEntry()`?**
`floor`: greatest key ≤ given. `ceiling`: smallest key ≥ given. `lower`: greatest key < given. `higher`: smallest key > given.

**Q127. What is the `Map.ofEntries()` method?**
Java 9+. Creates an immutable Map from `Map.Entry` objects:
```java
Map.ofEntries(Map.entry("A", 1), Map.entry("B", 2));
```

**Q128. How does `Collections.frequency()` work?**
Iterates through the collection, counting elements equal to the specified object. O(n).

**Q129. What is the `Collections.disjoint()` method?**
Returns `true` if two collections have no elements in common. Optimized for Set intersection.

**Q130. How to create a thread-safe Queue?**
`ArrayBlockingQueue`, `LinkedBlockingQueue`, `ConcurrentLinkedQueue`, `PriorityBlockingQueue`.

---

## ARCHITECT LEVEL (Questions 131-155)

**Q131. How would you design a caching layer using Java Collections?**
Use `ConcurrentHashMap` for thread-safe access, `LinkedHashMap` with access order for LRU eviction, wrap with scheduled cleanup for TTL. Consider two-tier cache (L1: ConcurrentHashMap, L2: LinkedHashMap LRU).

**Q132. When would you choose TreeMap over HashMap in a production system?**
When you need sorted key order, range queries (`subMap`, `headMap`, `tailMap`), or navigation methods (`floorKey`, `ceilingKey`). Example: time-series data, price tiers, scheduling.

**Q133. How would you handle a scenario where millions of objects are stored in a HashSet?**
Pre-size capacity, ensure good hashCode distribution, consider memory (each entry ~32-48 bytes), use off-heap solutions for very large sets, consider Bloom filters for membership testing.

**Q134. How does ConcurrentHashMap handle resize (rehashing)?**
Uses a `ForwardingNode` marker. Multiple threads can help with transfer. Bins are migrated incrementally. Reads remain non-blocking during resize.

**Q135. What is the worst-case scenario for HashMap performance?**
All keys hash to the same bucket. Pre-Java 8: O(n) per operation (linked list). Java 8+: O(log n) (tree). Caused by poor `hashCode()` implementation or hash-flooding attacks.

**Q136. How would you prevent hash-flooding DoS attacks?**
Java 8's treeification bounds the worst case per bucket to O(log n) instead of O(n) (most effective when keys are `Comparable`, like `String`). Note that the alternative/randomized String hashing added in Java 7u6 was removed in Java 8, so treeification is the JDK-level defense. At the edge, limit untrusted input: cap request parameters, form fields, headers and JSON object keys (e.g., Tomcat `maxParameterCount`), cap collection sizes built from client data, and rate-limit abusive clients. See Chapter 17.

**Q137. Design a rate limiter using Java Collections.**
Use `ConcurrentHashMap<String, Deque<Instant>>` to track request timestamps per client. On each request, remove expired timestamps and check if count exceeds limit.

**Q138. How would you design an event-driven system using collections?**
Use `CopyOnWriteArrayList` for listener registration, `ConcurrentLinkedQueue` for event queue, `ConcurrentHashMap` for topic-subscriber mapping.

**Q139. When would you use WeakHashMap in production?**
ClassLoader-level caches, storing metadata about objects whose lifecycle you don't control, preventing memory leaks in long-lived caches.

**Q140. How to implement a bounded concurrent collection?**
Use `ArrayBlockingQueue` (fixed capacity, blocks on full), or `LinkedBlockingQueue` with capacity, or custom wrapper with `Semaphore`.

**Q141. What are the memory implications of choosing ArrayList vs LinkedList for 1M elements?**
ArrayList: ~4MB (1M x 4 bytes reference + ~8 bytes array overhead). LinkedList: ~40MB (1M x ~40 bytes per Node). ArrayList is ~10x more memory efficient.

**Q142. How does Java's `TimSort` algorithm work?**
Finds natural runs (ascending/descending), merges them using a merge stack. Optimized for partially sorted data. O(n) best, O(n log n) worst. Stable.

**Q143. How would you process 10 million records using collections efficiently?**
Batch processing with pagination, use parallel streams with appropriate chunk sizes, consider memory-mapped files, use primitive-specialized collections to avoid boxing.

**Q144. What is a `NavigableMap` and give an enterprise use case?**
NavigableMap extends SortedMap with floor/ceiling/lower/higher navigation. Use case: pricing tiers - `floorEntry(quantity)` finds the applicable tier.

**Q145. How to design a distributed cache using local Java Collections?**
Local: ConcurrentHashMap with TTL. Sync: Use message broker (Kafka) for invalidation events. Two-tier: L1 local ConcurrentHashMap + L2 Redis. Consistency via cache-aside or write-through.

**Q146. When is `CopyOnWriteArrayList` inappropriate?**
High write frequency (each write copies entire array), large lists (expensive copies), memory-constrained environments.

**Q147. How would you implement a sliding window algorithm?**
Use `ArrayDeque` as a bounded window. Add to tail, remove from head when window exceeds size. For time-based windows, use `TreeMap<Timestamp, Value>` with `subMap()`.

**Q148. What is the `Phaser`, `CountDownLatch`, `CyclicBarrier` relationship with collections?**
Not collections directly, but used in conjunction: BlockingQueues with latches for producer-consumer, CyclicBarrier for phased processing of batched collections.

**Q149. How would you implement a thread-safe LRU cache?**
```java
// Option 1: synchronized LinkedHashMap
Map<K,V> cache = Collections.synchronizedMap(new LinkedHashMap<>(cap, 0.75f, true) {
    protected boolean removeEldestEntry(Map.Entry<K,V> e) { return size() > cap; }
});
// Option 2: ConcurrentHashMap + Manual LRU tracking
// Option 3: Caffeine library (production-grade)
```

**Q150. How does `AbstractList` use the Template Method pattern?**
It provides implementations of `indexOf`, `lastIndexOf`, `contains`, `iterator`, `subList` in terms of abstract method `get(int index)`. Subclasses only implement `get()` for read-only lists.

**Q151. What is the contract for properly implementing `Comparable`?**
Must be consistent with equals: `(x.compareTo(y) == 0) == x.equals(y)`. Must be transitive. Must be symmetric in sign. Must handle null properly.

**Q152. How would you architect collection usage in a high-throughput microservice?**
Read paths: `ConcurrentHashMap` for caches, `ArrayList` for responses. Write paths: `BlockingQueue` for async processing. Minimize contention with `LongAdder` for counters. Pre-size collections. Use immutable collections for shared data.

**Q153. What are the trade-offs between `ConcurrentHashMap` and `Collections.synchronizedMap()`?**
ConcurrentHashMap: higher throughput, weaker consistency (eventual iteration), no null keys/values, atomic compound ops. SynchronizedMap: simple, strong consistency, allows nulls, poor under contention.

**Q154. How to implement a pub-sub system using Java Collections?**
```java
ConcurrentHashMap<String, CopyOnWriteArrayList<Consumer<Event>>> subscribers;
ConcurrentLinkedQueue<Event> eventQueue;
// Publisher: eventQueue.offer(event)
// Dispatcher: poll from queue, lookup subscribers, call each
```

**Q155. How would you migrate from Hashtable to ConcurrentHashMap in a legacy system?**
1) Replace `new Hashtable<>()` with `new ConcurrentHashMap<>()`. 2) Remove external `synchronized` blocks. 3) Replace compound operations with `computeIfAbsent()`, `merge()`, etc. 4) Handle null key/value differences. 5) Test under concurrent load.

---

# Chapter 27: Coding Exercises and Problems

## Exercise 1: Find Duplicates in a List

```java
public static <T> Set<T> findDuplicates(List<T> list) {
    Set<T> seen = new HashSet<>();
    Set<T> duplicates = new LinkedHashSet<>(); // Preserve order of first duplicate
    
    for (T item : list) {
        if (!seen.add(item)) {
            duplicates.add(item);
        }
    }
    return duplicates;
}

// Java 8 alternative
public static <T> Set<T> findDuplicatesStream(List<T> list) {
    return list.stream()
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
        .entrySet().stream()
        .filter(e -> e.getValue() > 1)
        .map(Map.Entry::getKey)
        .collect(Collectors.toSet());
}

// Usage
List<String> items = Arrays.asList("apple", "banana", "apple", "cherry", "banana", "date");
Set<String> dups = findDuplicates(items); // [apple, banana]
```

## Exercise 2: Frequency Count Using Map

```java
public static <T> Map<T, Long> frequencyCount(List<T> list) {
    return list.stream()
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
}

// Without streams
public static <T> Map<T, Integer> frequencyCountClassic(List<T> list) {
    Map<T, Integer> freq = new LinkedHashMap<>();
    for (T item : list) {
        freq.merge(item, 1, Integer::sum);
    }
    return freq;
}

// Usage
List<String> words = Arrays.asList("java", "spring", "java", "docker", "spring", "java");
Map<String, Long> freq = frequencyCount(words);
// {java=3, spring=2, docker=1}
```

## Exercise 3: Sort Custom Objects

```java
public class Employee implements Comparable<Employee> {
    private String name;
    private String department;
    private double salary;
    
    // Constructor, getters, setters...
    
    @Override
    public int compareTo(Employee o) {
        return this.name.compareTo(o.name);
    }
}

// Multiple sorting strategies
List<Employee> employees = getEmployees();

// Sort by name (natural order)
Collections.sort(employees);

// Sort by salary descending
employees.sort(Comparator.comparing(Employee::getSalary).reversed());

// Sort by department, then salary descending, then name
employees.sort(
    Comparator.comparing(Employee::getDepartment)
              .thenComparing(Employee::getSalary, Comparator.reverseOrder())
              .thenComparing(Employee::getName)
);

// Sort with null handling
employees.sort(
    Comparator.comparing(Employee::getDepartment, 
                         Comparator.nullsLast(Comparator.naturalOrder()))
);
```

## Exercise 4: Convert List to Map

```java
// List of employees to Map<id, Employee>
Map<Long, Employee> empMap = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Function.identity()));

// Handle duplicate keys
Map<String, Employee> byName = employees.stream()
    .collect(Collectors.toMap(
        Employee::getName,
        Function.identity(),
        (existing, replacement) -> existing // Keep first occurrence
    ));

// Collect into specific Map type (TreeMap for sorted keys)
TreeMap<Long, Employee> sorted = employees.stream()
    .collect(Collectors.toMap(
        Employee::getId,
        Function.identity(),
        (e1, e2) -> e1,
        TreeMap::new
    ));
```

## Exercise 5: Group Elements

```java
// Group employees by department
Map<String, List<Employee>> byDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment));

// Group and count
Map<String, Long> countByDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment, Collectors.counting()));

// Group and find max salary per department
Map<String, Optional<Employee>> highestPaid = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.maxBy(Comparator.comparing(Employee::getSalary))
    ));

// Group and sum salaries
Map<String, Double> totalSalary = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.summingDouble(Employee::getSalary)
    ));

// Group by salary range
Map<String, List<Employee>> bySalaryRange = employees.stream()
    .collect(Collectors.groupingBy(emp -> {
        if (emp.getSalary() > 100000) return "HIGH";
        else if (emp.getSalary() > 50000) return "MEDIUM";
        else return "LOW";
    }));
```

## Exercise 6: Find Top N Elements

```java
// Using PriorityQueue (most efficient for large datasets)
public static <T> List<T> topN(List<T> list, int n, Comparator<T> comp) {
    PriorityQueue<T> minHeap = new PriorityQueue<>(n, comp);
    for (T item : list) {
        minHeap.offer(item);
        if (minHeap.size() > n) {
            minHeap.poll();
        }
    }
    List<T> result = new ArrayList<>(minHeap);
    result.sort(comp.reversed());
    return result;
}

// Using streams
List<Employee> top5Paid = employees.stream()
    .sorted(Comparator.comparing(Employee::getSalary).reversed())
    .limit(5)
    .collect(Collectors.toList());
```

## Exercise 7: Implement a Simple Cache

```java
public class SimpleCache<K, V> {
    private final Map<K, CacheEntry<V>> cache;
    private final int maxSize;
    private final Duration defaultTTL;
    
    public SimpleCache(int maxSize, Duration defaultTTL) {
        this.maxSize = maxSize;
        this.defaultTTL = defaultTTL;
        this.cache = Collections.synchronizedMap(
            new LinkedHashMap<>(maxSize, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<K, CacheEntry<V>> eldest) {
                    return size() > SimpleCache.this.maxSize;
                }
            }
        );
    }
    
    public void put(K key, V value) {
        cache.put(key, new CacheEntry<>(value, Instant.now().plus(defaultTTL)));
    }
    
    public Optional<V> get(K key) {
        CacheEntry<V> entry = cache.get(key);
        if (entry == null || entry.isExpired()) {
            cache.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry.getValue());
    }
    
    private static class CacheEntry<V> {
        private final V value;
        private final Instant expiresAt;
        
        CacheEntry(V value, Instant expiresAt) {
            this.value = value;
            this.expiresAt = expiresAt;
        }
        
        boolean isExpired() { return Instant.now().isAfter(expiresAt); }
        V getValue() { return value; }
    }
}
```

## Exercise 8: Word Frequency Counter from Text

```java
public static Map<String, Long> wordFrequency(String text) {
    return Arrays.stream(text.toLowerCase().split("\\W+"))
        .filter(w -> !w.isEmpty())
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
}

// Sorted by frequency (descending)
public static LinkedHashMap<String, Long> topWords(String text, int n) {
    return wordFrequency(text).entrySet().stream()
        .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
        .limit(n)
        .collect(Collectors.toMap(
            Map.Entry::getKey, Map.Entry::getValue,
            (e1, e2) -> e1, LinkedHashMap::new
        ));
}
```

## Exercise 9: Set Operations

```java
public static <T> Set<T> union(Set<T> a, Set<T> b) {
    Set<T> result = new HashSet<>(a);
    result.addAll(b);
    return result;
}

public static <T> Set<T> intersection(Set<T> a, Set<T> b) {
    Set<T> result = new HashSet<>(a);
    result.retainAll(b);
    return result;
}

public static <T> Set<T> difference(Set<T> a, Set<T> b) {
    Set<T> result = new HashSet<>(a);
    result.removeAll(b);
    return result;
}

public static <T> Set<T> symmetricDifference(Set<T> a, Set<T> b) {
    Set<T> result = union(a, b);
    result.removeAll(intersection(a, b));
    return result;
}
```

## Exercise 10: Flatten Nested List and Remove Duplicates

```java
public static <T> List<T> flattenAndDeduplicate(List<List<T>> nested) {
    return nested.stream()
        .flatMap(Collection::stream)
        .distinct()
        .collect(Collectors.toList());
}

// With sorting
public static <T extends Comparable<T>> List<T> flattenDedupSort(List<List<T>> nested) {
    return nested.stream()
        .flatMap(Collection::stream)
        .collect(Collectors.toCollection(TreeSet::new))
        .stream()
        .collect(Collectors.toList());
}
```

---

# Scenario-Based Debugging Questions (Production-Grade)

These questions test your ability to diagnose and fix real-world problems. Interviewers at senior/architect level expect production experience.

---

**Scenario 1: The Memory Leak**

Your Spring Boot application's heap usage grows by 200MB/hour until OOM. Thread dumps show no deadlocks. Heap dump analysis reveals a `HashMap<String, UserSession>` with 5 million entries.

**What happened?**
The session cache never evicts entries. Users log in and create sessions, but sessions are never removed after logout or expiry.

**How to fix?**
1) Use `LinkedHashMap` with `removeEldestEntry()` to cap size
2) Add `@Scheduled` cleanup to remove expired entries
3) Use `WeakHashMap` if sessions should be GC'd when no longer referenced
4) Best: Use Caffeine cache with TTL: `Caffeine.newBuilder().expireAfterWrite(30, MINUTES).maximumSize(10_000).build()`

---

**Scenario 2: The Silent Data Corruption**

Your API returns correct data 99% of the time but occasionally returns wrong results for a specific user. The bug is intermittent and only appears under load.

**What happened?**
A `HashMap` is used as a cache in a singleton `@Service` bean. Multiple threads modify it concurrently. Under concurrent resize, entries can end up in wrong buckets or be lost entirely.

**How to fix?**
Replace `HashMap` with `ConcurrentHashMap`. The bug disappears because ConcurrentHashMap uses per-bin locking and CAS operations.

---

**Scenario 3: The O(n^2) API**

An API endpoint that returns filtered orders takes 200ms with 100 orders but 30 seconds with 10,000 orders. The code:
```java
List<Order> filtered = new ArrayList<>();
for (Order order : allOrders) {
    if (excludedIds.contains(order.getId())) continue; // excludedIds is a List!
    filtered.add(order);
}
```

**What happened?**
`excludedIds` is an `ArrayList`. `contains()` is O(n), called inside a loop = O(n^2).

**How to fix?**
```java
Set<String> excludedSet = new HashSet<>(excludedIds); // O(n) once
for (Order order : allOrders) {
    if (excludedSet.contains(order.getId())) continue; // O(1) per check
    filtered.add(order);
}
```

---

**Scenario 4: The Phantom Duplicates**

Your `HashSet<Employee>` contains duplicate employees with the same `id`. The `equals()` method is correctly overridden.

**What happened?**
`hashCode()` is NOT overridden. Two employees with the same `id` have different default `hashCode()` values (based on memory address), so they end up in different buckets. `equals()` is never even called.

**How to fix?**
Always override BOTH `equals()` and `hashCode()`. Use `@EqualsAndHashCode` (Lombok) or `record` (Java 16+).

---

**Scenario 5: The ConcurrentModificationException in Production**

Logs show `ConcurrentModificationException` at `ArrayList.Itr.checkForComodification`. The stack trace points to a `@Scheduled` method that iterates over a list and removes expired entries.

**What happened?**
The `@Scheduled` method runs on a scheduled thread while HTTP request threads also modify the same ArrayList.

**How to fix?**
Option A: Use `CopyOnWriteArrayList` (if reads >> writes)
Option B: Use `list.removeIf(Entry::isExpired)` (atomic within single thread)
Option C: Use `ConcurrentLinkedQueue` if ordering doesn't matter

---

**Scenario 6: The Infinite Loop**

Your Java 7 application hangs (CPU 100%) periodically under high load. Thread dumps show threads stuck in `HashMap.get()` -> `HashMap$Entry.next`.

**What happened?**
Java 7 HashMap uses head insertion during resize. Two threads simultaneously trigger resize, creating a circular linked list in a bucket. Any `get()` hitting that bucket loops forever.

**How to fix?**
1) Upgrade to Java 8+ (uses tail insertion, no circular reference)
2) Replace `HashMap` with `ConcurrentHashMap`
3) Never use HashMap from multiple threads without synchronization

---

**Scenario 7: The TreeMap ClassCastException**

Your `TreeMap<Object, String>` works for months, then suddenly throws `ClassCastException: String cannot be cast to Integer`.

**What happened?**
The TreeMap uses natural ordering (`Comparable`). When the first entry was a `String`, all subsequent entries must also be `String`. Adding an `Integer` fails because `String.compareTo(Integer)` cannot work.

**How to fix?**
Use generics properly: `TreeMap<String, String>`. TreeMap without generics is a ticking time bomb. Always specify key and value types.

---

**Scenario 8: The Stale Cache**

Your `ConcurrentHashMap` cache returns outdated data. The data was updated in the database 10 minutes ago, but the cache still shows old values.

**What happened?**
ConcurrentHashMap is not a cache -- it has no TTL, no eviction, no refresh. Once you `put()` a value, it stays forever until explicitly removed.

**How to fix?**
```java
// Option A: Scheduled eviction
@Scheduled(fixedRate = 300_000)
public void evictCache() { cache.clear(); }

// Option B: Use a proper cache
LoadingCache<String, Product> cache = Caffeine.newBuilder()
    .expireAfterWrite(5, TimeUnit.MINUTES)
    .maximumSize(1_000)
    .build(key -> productRepository.findById(key));
```

---

**Scenario 9: The UnsupportedOperationException**

Your REST controller returns `List.of(dto1, dto2)`. The downstream service that receives this list tries to sort it and crashes with `UnsupportedOperationException`.

**What happened?**
`List.of()` returns an immutable list. `sort()` modifies the list in-place, which is not allowed.

**How to fix?**
Return `new ArrayList<>(List.of(dto1, dto2))` or use `List.copyOf()` only when you guarantee no mutation. Document in API contract whether returned lists are mutable.

---

**Scenario 10: The PriorityQueue Surprise**

Your task scheduler uses `PriorityQueue<Task>` ordered by priority. When you iterate over the queue to display pending tasks, they appear in random order.

**What happened?**
PriorityQueue does NOT maintain sorted order internally. It only guarantees that `peek()` returns the minimum. The internal array is a min-heap, not a sorted array.

**How to fix?**
```java
// For display: drain into sorted list
List<Task> sorted = new ArrayList<>(priorityQueue);
sorted.sort(Comparator.comparing(Task::getPriority));

// Or use TreeSet if you need both iteration order and uniqueness
NavigableSet<Task> tasks = new TreeSet<>(Comparator.comparing(Task::getPriority)
    .thenComparing(Task::getId));
```

---

# Appendix: Quick Reference Cheat Sheet

## Choosing the Right Collection

```
Need a List?
+-- Need thread safety?
|   +-- Read-heavy -> CopyOnWriteArrayList
|   +-- Write-heavy -> Collections.synchronizedList(new ArrayList<>())
+-- Need random access? -> ArrayList (90% of cases)
+-- Need frequent insert/remove at both ends? -> ArrayDeque
+-- Need to act as Queue too? -> LinkedList

Need a Set?
+-- Need thread safety? -> ConcurrentHashMap.newKeySet()
+-- Need sorted order? -> TreeSet
+-- Need insertion order? -> LinkedHashSet
+-- Enum values? -> EnumSet
+-- Default -> HashSet

Need a Map?
+-- Need thread safety?
|   +-- High concurrency -> ConcurrentHashMap
|   +-- Sorted + concurrent -> ConcurrentSkipListMap
+-- Need sorted keys? -> TreeMap
+-- Need insertion order? -> LinkedHashMap
+-- Need LRU eviction? -> LinkedHashMap (access-order)
+-- Enum keys? -> EnumMap
+-- Auto-cleanup? -> WeakHashMap
+-- Default -> HashMap

Need a Queue?
+-- Need thread safety?
|   +-- Bounded -> ArrayBlockingQueue
|   +-- Unbounded -> ConcurrentLinkedQueue
+-- Need priority ordering? -> PriorityQueue
+-- Need LIFO (Stack)? -> ArrayDeque
+-- Default FIFO -> ArrayDeque
```

---

*End of Guide*

**Document Version:** 1.0  
**Last Updated:** March 2026  
**Topics Covered:** 15 Chapters, 155+ Interview Questions, 10 Coding Exercises  


