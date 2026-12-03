
# Chapter 4: Collections -- Most Asked Questions

### Q22. How does HashMap work internally? (Asked in almost every interview)
**Short:** An array of buckets. `hash(key)` picks the bucket; entries in the same bucket form a linked list, which becomes a red-black tree when it gets long.
```
 put("ravi", 10)
   hash = h ^ (h >>> 16)          spread high bits
   index = hash & (n - 1)         n = table size (power of 2)
   bucket empty?   -> new node
   same key found? -> replace value (equals() check)
   else            -> append; if bucket size >= 8 and table >= 64 -> treeify (O(log n))
   size > capacity x 0.75 -> resize (double), entries split into old index or old index + n
```
- Default capacity 16, load factor 0.75. Allows one null key.
- Get/put are O(1) average, O(log n) worst case (Java 8+ trees).
- **Pre-size** when you know the count: `new HashMap<>(expected * 4 / 3 + 1)` (or `HashMap.newHashMap(n)` in Java 19+) to avoid rehashing.

**Follow-up:** *Why power of 2?* So `hash & (n-1)` replaces slow modulo and resize can split buckets cheaply.

### Q23. HashMap vs ConcurrentHashMap vs Hashtable vs synchronizedMap?
| | Thread-safe | Locking | Nulls | Use |
|---|---|---|---|---|
| HashMap | No | -- | 1 null key, null values | Single thread / confined |
| Hashtable | Yes | Whole map | No | Legacy, avoid |
| Collections.synchronizedMap | Yes | Whole map | As backing map | Simple, low contention |
| ConcurrentHashMap | Yes | CAS + per-bin lock (Java 8+) | **No** nulls | High concurrency |

ConcurrentHashMap reads are lock-free; iterators are **weakly consistent** (no `ConcurrentModificationException`). Use `compute`, `merge`, `computeIfAbsent` for atomic updates:
```java
counts.merge(word, 1L, Long::sum);        // atomic; "get then put" is NOT
```

### Q24. ArrayList vs LinkedList -- which and why?
ArrayList almost always: O(1) random access, cache-friendly contiguous memory, amortised O(1) append. LinkedList: O(n) get, each node is a separate object (memory + cache misses). Even "insert in the middle" is usually faster in ArrayList because finding the position in LinkedList is O(n). For queues use `ArrayDeque`.

### Q25. Fail-fast vs fail-safe iterators? How to remove while iterating?
Fail-fast (ArrayList, HashMap) throw `ConcurrentModificationException` when the collection is structurally modified during iteration (`modCount` check). Fail-safe/weakly consistent (CopyOnWriteArrayList, ConcurrentHashMap) iterate over a snapshot or tolerate changes. Remove safely with `iterator.remove()` or `list.removeIf(x -> ...)`.

### Q26. HashSet vs TreeSet vs LinkedHashSet? Comparable vs Comparator?
HashSet (backed by HashMap, no order, O(1)), LinkedHashSet (insertion order), TreeSet (sorted, O(log n), red-black tree). `Comparable` = natural order inside the class (`compareTo`); `Comparator` = external, many orders:
```java
employees.sort(Comparator.comparing(Employee::dept).thenComparing(Employee::salary, Comparator.reverseOrder()));
```
TreeSet/TreeMap use compareTo/compare for **equality** -- inconsistent with equals = "lost" elements.

### Q27. How would you implement an LRU cache?
```java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;
    LruCache(int capacity) { super(16, 0.75f, true); this.capacity = capacity; }  // accessOrder=true
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) { return size() > capacity; }
}
```
Not thread-safe -- in production use **Caffeine** (`maximumSize`, `expireAfterWrite`), which is concurrent and smarter (W-TinyLFU).

### Q28. Scenario: a `HashMap` shared between threads causes wrong counts. Fix?
HashMap is not thread-safe; concurrent puts lose updates (and before Java 8, resize could create an infinite loop). Replace with `ConcurrentHashMap` + `merge`/`LongAdder` values, or confine the map to one thread.

---

# Chapter 5: Multithreading and Concurrency

### Q29. Process vs thread? How do you create threads?
A process has its own memory; threads share the heap of a process but have their own stacks. Create via `Runnable`/`Callable` submitted to an **ExecutorService** (production), not `new Thread()` per task. Java 21: virtual threads (`Executors.newVirtualThreadPerTaskExecutor()`).

### Q30. `synchronized` vs `volatile` vs Atomic classes?
| | Visibility | Atomicity | Blocking |
|---|---|---|---|
| `volatile` | Yes | Only single read/write | No |
| `synchronized` / `Lock` | Yes | Yes (critical section) | Yes |
| `AtomicInteger` / `LongAdder` | Yes | Yes for one variable (CAS) | No |

`count++` on a volatile is **not** atomic (read-modify-write). Use `AtomicInteger`, or `LongAdder` for high-contention counters.

### Q31. What is the Java Memory Model / happens-before?
Rules that guarantee when one thread's write is visible to another: unlock -> later lock of the same monitor; volatile write -> later read; `Thread.start()`; `join()`; final fields after construction; executor submit -> task start. Without happens-before, CPUs and the JIT may reorder or cache values, so a thread may never see an update.

### Q32. `ReentrantLock` vs `synchronized`?
ReentrantLock adds `tryLock(timeout)`, interruptible locking, fairness, and multiple `Condition`s. synchronized is simpler and auto-releases. Since Java 21+ virtual threads, prefer `ReentrantLock` over synchronized in hot paths (synchronized pinned the carrier thread until Java 24 fixed it). Always `unlock()` in `finally`.

### Q33. Explain ThreadPoolExecutor parameters. How do you size a pool?
`corePoolSize`, `maximumPoolSize`, `keepAliveTime`, `workQueue`, `threadFactory`, `rejectionHandler`.
**Order:** core threads -> queue -> extra threads up to max -> reject. With an unbounded queue, max is never used!
**Sizing:** CPU-bound ~ number of cores; I/O-bound ~ `cores x (1 + wait time / compute time)`. Then measure.
```java
new ThreadPoolExecutor(10, 20, 60, SECONDS, new ArrayBlockingQueue<>(500),
        new CustomizableThreadFactory("report-"), new ThreadPoolExecutor.CallerRunsPolicy());
```
**Never** `Executors.newFixedThreadPool` / `newCachedThreadPool` in production for unbounded work: unbounded queue (OOM) / unbounded threads.

### Q34. What is a deadlock? How do you detect and prevent it?
Two threads each hold a lock the other needs. Detect: thread dump shows "Found one Java-level deadlock". Prevent: always lock in the same global order, use `tryLock` with timeout, keep critical sections small, avoid calling external code while holding a lock. Same idea for DB deadlocks (Chapter 10).

### Q35. CompletableFuture -- how do you call three services in parallel and combine?
```java
var ex = Executors.newFixedThreadPool(20);   // dedicated I/O pool, not the common ForkJoinPool
CompletableFuture<User>  u = supplyAsync(() -> userClient.get(id), ex);
CompletableFuture<List<Order>> o = supplyAsync(() -> orderClient.forUser(id), ex)
        .orTimeout(500, MILLISECONDS).exceptionally(t -> List.of());   // degrade gracefully
CompletableFuture<Wallet> w = supplyAsync(() -> walletClient.get(id), ex);
Dashboard d = CompletableFuture.allOf(u, o, w).thenApply(v -> new Dashboard(u.join(), o.join(), w.join())).join();
```
`thenApply` = map, `thenCompose` = flatMap (chain async calls), `thenCombine` = merge two, `exceptionally`/`handle` = error handling. Note: MDC/security context do not propagate automatically to other threads -- use a `TaskDecorator`.

### Q36. What are virtual threads? When do they help?
Lightweight threads (Java 21) managed by the JVM; millions are possible. Blocking I/O unmounts them from the carrier thread. **Helps:** I/O-bound request handling (`spring.threads.virtual.enabled=true`). **Does not help:** CPU-bound work; still limited by DB connection pools; do not pool them; be careful with large `ThreadLocal` usage.

### Q37. Scenario: a scheduled job runs twice when you deploy 3 instances. Fix?
Every instance runs `@Scheduled`. Use a distributed lock (**ShedLock** with a DB/Redis table), a leader election, or move the job to a single-runner platform (Kubernetes CronJob, Quartz cluster mode). Also make the job **idempotent**.

### Q38. Scenario: application hangs, CPU is low. What do you check?
Take 3 thread dumps 10 s apart. Look for threads stuck in the same place: `WAITING` on DB pool (`HikariPool.getConnection`), on HTTP calls without timeout (`SocketInputStream.read`), or on locks (`BLOCKED`). Fix: timeouts, pool sizing, breaking lock cycles.

---

# Chapter 6: Java 8+ Functional Programming and Streams

### Q39. What are functional interfaces and lambdas? Name the core ones.
An interface with exactly one abstract method; a lambda is a short implementation. Core: `Function<T,R>`, `Predicate<T>`, `Consumer<T>`, `Supplier<T>`, `BiFunction`, `UnaryOperator`, `BinaryOperator`. Lambdas capture only **effectively final** local variables.

### Q40. Intermediate vs terminal operations? Are streams lazy?
Intermediate (`filter`, `map`, `sorted`) return a stream and are **lazy**; nothing runs until a terminal op (`collect`, `forEach`, `reduce`, `findFirst`). Short-circuit ops (`findFirst`, `anyMatch`, `limit`) stop early. A stream can be consumed only once.

### Q41. `map` vs `flatMap`?
`map` = one-to-one transform. `flatMap` = one-to-many, then flattens: `orders.stream().flatMap(o -> o.lines().stream())`.

### Q42. Most asked stream coding questions (practise these)
```java
// 1. Group employees by department, count
Map<String, Long> byDept = emps.stream().collect(groupingBy(Employee::dept, counting()));

// 2. Highest-paid employee per department
Map<String, Optional<Employee>> top = emps.stream()
        .collect(groupingBy(Employee::dept, maxBy(comparingDouble(Employee::salary))));

// 3. Second highest salary
Optional<Double> second = emps.stream().map(Employee::salary).distinct()
        .sorted(Comparator.reverseOrder()).skip(1).findFirst();

// 4. Frequency of each character in a string
Map<Character, Long> freq = "programming".chars().mapToObj(c -> (char) c)
        .collect(groupingBy(Function.identity(), LinkedHashMap::new, counting()));

// 5. First non-repeated character
Character firstUnique = freq.entrySet().stream().filter(e -> e.getValue() == 1)
        .map(Map.Entry::getKey).findFirst().orElse(null);

// 6. Find duplicates in a list
Set<Integer> seen = new HashSet<>();
Set<Integer> dups = nums.stream().filter(n -> !seen.add(n)).collect(toSet());

// 7. Partition into even / odd
Map<Boolean, List<Integer>> parts = nums.stream().collect(partitioningBy(n -> n % 2 == 0));

// 8. Average salary per department
Map<String, Double> avg = emps.stream().collect(groupingBy(Employee::dept, averagingDouble(Employee::salary)));

// 9. List to Map (handle duplicate keys!)
Map<Long, Employee> byId = emps.stream().collect(toMap(Employee::id, e -> e, (a, b) -> a));

// 10. Join names, sorted
String names = emps.stream().map(Employee::name).sorted().collect(joining(", ", "[", "]"));
```

### Q43. Optional -- correct and wrong usage?
Use as a **return type** for "may be absent": `repo.findById(id).map(Order::status).orElseThrow(() -> new NotFound(id))`. Do not use for fields, parameters, or collections (return empty list). Avoid `optional.get()` without check. `orElse(expensive())` always evaluates -- use `orElseGet`.

### Q44. Parallel streams -- when to use?
Only for large, CPU-bound, stateless work on easily splittable sources (ArrayList, arrays). They use the shared **common ForkJoinPool** -- blocking I/O inside them starves the whole JVM. In web services, almost never.

### Q45. What changed in interfaces and dates in Java 8?
Default/static interface methods; `java.time` (immutable, thread-safe: `LocalDate`, `Instant`, `ZonedDateTime`, `Duration`) replaces `Date`/`Calendar`/`SimpleDateFormat` (which is **not** thread-safe). Store timestamps in UTC (`Instant`), convert to the user's zone only for display.
