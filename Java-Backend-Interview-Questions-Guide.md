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

# Java Backend Interview Questions -- The Confidence Guide

**Covers:** Core Java, Collections, Multithreading, Java 8+, Spring Boot, JPA/Hibernate, Microservices, SQL/Databases, Scenario and Experience questions
**Level:** 3-10+ years (Senior Developer, Lead, Architect)
**Format:** Every answer starts with a **short answer you can say in 20 seconds**, then the details that show depth and, for key topics, the likely **follow-up** question.

---

# Table of Contents

- Chapter 1: How to Answer Like a Senior Engineer
- Chapter 2: Core Java -- Concept Questions (Q1-Q16)
- Chapter 3: Core Java -- Scenario Questions (Q17-Q21)
- Chapter 4: Collections -- Most Asked Questions (Q22-Q28)
- Chapter 5: Multithreading and Concurrency (Q29-Q38)
- Chapter 6: Java 8+ Functional Programming and Streams (Q39-Q45)
- Chapter 7: Spring and Spring Boot -- Concept Questions (Q46-Q58)
- Chapter 8: Spring Boot -- Scenario Questions (Q59-Q64)
- Chapter 9: JPA and Hibernate (Q65-Q72)
- Chapter 10: Microservices -- Concept Questions (Q73-Q87)
- Chapter 11: Microservices -- Scenario and Design Questions (Q88-Q96)
- Chapter 12: Databases and SQL -- Concept Questions (Q97-Q110)
- Chapter 13: SQL -- Most Asked Query Questions (Q111-Q117)
- Chapter 14: Database -- Scenario Questions (Q118-Q123)
- Chapter 15: Experience-Based Questions (With Model Answers) (Q124-Q135)
- Chapter 16: Rapid-Fire Round (One-Line Answers)
- Chapter 17: Final Preparation Checklist

---

# Chapter 1: How to Answer Like a Senior Engineer

## 1.1 The Three Types of Questions

| Type | What they test | Example | How to answer |
|---|---|---|---|
| **Concept** | Do you really understand how it works? | "How does HashMap work?" | Definition -> how it works inside -> where it matters in real code |
| **Scenario** | Can you apply it to a problem? | "API became slow after release. What do you do?" | Clarify -> measure -> hypothesis -> fix -> prevent |
| **Experience** | Have you actually done it? | "Tell me about a production issue you solved." | STAR: Situation, Task, Action, Result (with numbers) |

## 1.2 The Answer Formula for Concept Questions

```
 1. One-line definition          "A HashMap stores key-value pairs in an array of buckets..."
 2. How it works inside          hashing, buckets, collisions, treeify, resize
 3. Real-world usage / pitfall   "In production I saw mutable keys cause lost entries..."
 4. Trade-off or alternative     "For concurrent access I use ConcurrentHashMap because..."
```

Stopping after point 1 sounds junior. Adding points 3 and 4 sounds senior.

## 1.3 The Formula for Scenario Questions

```
 1. Clarify     "Is it slow for all users or some? Since when? Which endpoint?"
 2. Measure     metrics, logs, traces, thread dump, slow query log
 3. Narrow      app vs DB vs network vs downstream
 4. Fix         immediate (rollback/scale/flag) then root cause
 5. Prevent     test, alert, dashboard, runbook
```

Interviewers care more about **your thinking order** than about one magic answer.

## 1.4 STAR for Experience Questions

| Step | Say | Example |
|---|---|---|
| **S**ituation | Context in 1-2 lines | "Our order service handled 2k req/s during sales." |
| **T**ask | Your responsibility | "I owned the checkout latency problem." |
| **A**ction | What **you** did (use "I", be technical) | "I found N+1 queries with Hibernate statistics, added batch fetching, and a Redis cache for prices." |
| **R**esult | Numbers + learning | "p99 dropped from 2.1 s to 280 ms; we added a query-count test to CI." |

**Golden rules:** never say "we" for everything; always give a number; admit what went wrong and what you learned.

## 1.5 When You Do Not Know

Say: *"I have not used X in production, but my understanding is ... and I would verify it by ..."*. Honest reasoning beats a confident wrong answer every time.

---

# Chapter 2: Core Java -- Concept Questions

### Q1. Why is Java called platform independent? What are JDK, JRE and JVM?
**Short:** Java compiles to bytecode, and any OS with a JVM runs that bytecode -- "write once, run anywhere".
- **JVM** loads, verifies and executes bytecode (interpreter + JIT compiler + GC).
- **JRE** = JVM + core libraries (to run programs). Since Java 11 there is no separate JRE download; you build a minimal runtime with `jlink`.
- **JDK** = JRE + tools (`javac`, `jar`, `jcmd`, `jstack`).
- The JVM itself is platform-specific; the bytecode is not.

**Follow-up:** *What does JIT do?* It compiles hot bytecode to native code at runtime, using profiling (inlining, escape analysis). That is why Java services are slower for the first seconds after startup (warm-up).

### Q2. Explain the JVM memory areas.
**Short:** Heap (objects, shared), Stack (per thread: frames, local variables), Metaspace (class metadata), plus PC registers and native stacks.

| Area | Holds | Error when full |
|---|---|---|
| Heap (Young: Eden + Survivors, Old) | Objects, arrays | `OutOfMemoryError: Java heap space` |
| Stack (per thread) | Method frames, primitives, references | `StackOverflowError` (deep recursion) |
| Metaspace (native memory) | Class definitions | `OutOfMemoryError: Metaspace` (class loader leaks) |
| Direct/native memory | NIO buffers, thread stacks | `OOM: Direct buffer memory` / container OOMKilled |

**Real-world:** in containers set `-XX:MaxRAMPercentage=75` so heap + non-heap fit the pod memory limit.

### Q3. How does Garbage Collection work? Which GC would you choose?
**Short:** GC finds objects not reachable from GC roots (stack variables, static fields, active threads) and frees them. Most objects die young, so the heap is split into generations.
- **Minor GC:** cleans Young gen (fast). Survivors are copied; old enough objects are promoted to Old gen.
- **Major/Full GC:** cleans Old gen (slower).
- **G1** (default since Java 9): region-based, pause-time target (`-XX:MaxGCPauseMillis=200`). Good default for most services.
- **ZGC** (generational in Java 21): pauses under ~1 ms even with huge heaps -- for latency-sensitive services.
- **Parallel GC:** maximum throughput for batch jobs, longer pauses.

**Follow-up:** *Can you force GC?* `System.gc()` is only a hint; never rely on it.

### Q4. `==` vs `equals()`? Why must `hashCode()` be overridden with `equals()`?
**Short:** `==` compares references (or primitive values); `equals()` compares logical content. Equal objects **must** have equal hash codes, otherwise hash collections break.
```java
Set<Employee> set = new HashSet<>();
set.add(new Employee(1, "Ravi"));
set.contains(new Employee(1, "Ravi"));   // false if only equals() is overridden - different buckets
```
**Contract:** reflexive, symmetric, transitive, consistent, `x.equals(null) == false`. Equal objects -> same hashCode; same hashCode does **not** mean equal (collisions).

### Q5. Why is String immutable? String vs StringBuilder vs StringBuffer?
**Short:** Immutability gives security (class names, URLs, passwords cannot change after checks), thread safety, safe caching of hashCode, and enables the String pool.
| | Mutable | Thread-safe | Use |
|---|---|---|---|
| `String` | No | Yes (immutable) | Constants, keys |
| `StringBuilder` | Yes | No | Building strings in a method (fastest) |
| `StringBuffer` | Yes | Yes (synchronized) | Legacy; rarely needed |

**Follow-up:** `new String("a")` creates a heap object (plus pool literal if not present); `"a"` uses the pool. Concatenation in a loop -> use `StringBuilder`.

### Q6. How do you create an immutable class?
**Short:** `final` class, `private final` fields, no setters, initialise in constructor, **defensive copies** of mutable fields in and out.
```java
public final class Money {
    private final BigDecimal amount;
    private final List<String> tags;
    public Money(BigDecimal amount, List<String> tags) {
        this.amount = amount;
        this.tags = List.copyOf(tags);           // defensive, unmodifiable copy
    }
    public List<String> tags() { return tags; }  // already unmodifiable
}
```
Since Java 16, `record` gives most of this for free -- but record fields holding mutable lists still need `List.copyOf` in the compact constructor.

### Q7. Checked vs unchecked exceptions? Best practices?
**Short:** Checked (`IOException`) must be declared or handled -- recoverable conditions. Unchecked (`RuntimeException`) are programming or business errors -- not forced.
- Do not catch `Exception` and swallow it. Log once where handled; wrap with cause (`new OrderException("msg", e)`).
- Use try-with-resources for `AutoCloseable`.
- In Spring, `@Transactional` rolls back on **unchecked** exceptions by default, **not** checked ones (use `rollbackFor`).
- `finally` runs even after `return` -- never `return` from `finally` (it hides exceptions).

### Q8. What is the difference between abstract class and interface (Java 8+)?
**Short:** Abstract class = partial implementation with state and constructors, single inheritance. Interface = a capability contract; since Java 8 it can have `default` and `static` methods, since Java 9 `private` methods, but no instance state.
**Use:** interface for "can do" (`Comparable`, `PaymentGateway`), abstract class to share code and state among closely related classes (template method).
**Diamond problem with default methods:** if two interfaces give the same default method, the class **must** override it and can call `A.super.method()`.

### Q9. Explain `final`, `finally`, `finalize`.
`final` -- variable cannot be reassigned / method cannot be overridden / class cannot be extended. `finally` -- block that always runs after try/catch. `finalize()` -- deprecated (Java 9, for removal in 18+) cleanup hook; use try-with-resources or `Cleaner` instead.

### Q10. Is Java pass-by-value or pass-by-reference?
**Short:** Always pass-by-value. For objects, the **value of the reference** is copied: you can change the object's fields, but reassigning the parameter does not affect the caller.

### Q11. What is `static`? Can we override static methods?
Static belongs to the class, not the instance. Static methods are **hidden**, not overridden (resolved at compile time by the reference type). Static blocks run once at class loading. Pitfall: mutable static fields are shared global state -- thread safety and memory leaks.

### Q12. Explain the class loading mechanism.
Loading -> Linking (verify, prepare, resolve) -> Initialization. Loaders: Bootstrap (core classes) -> Platform -> Application. **Parent delegation:** a loader asks its parent first, so nobody can replace `java.lang.String`. Class loader leaks (redeploys in app servers, ThreadLocals) cause Metaspace OOM.

### Q13. What is serialization? What is `serialVersionUID`? Why avoid Java serialization?
Converting an object to bytes. `serialVersionUID` checks class compatibility on deserialize. `transient` fields are skipped. Java native serialization is a known **security risk** (deserialization gadget attacks) and brittle -- for APIs and messages use JSON/Avro/Protobuf.

### Q14. What are generics and type erasure? What is PECS?
Generics give compile-time type safety; at runtime types are erased (`List<String>` and `List<Integer>` are both `List`). **PECS:** Producer `extends`, Consumer `super`.
```java
void copy(List<? extends Number> src, List<? super Number> dst) { dst.addAll(src); }
```

### Q15. What are records, sealed classes, pattern matching and text blocks (Java 14-21)?
- `record Point(int x, int y)` -- immutable data carrier with equals/hashCode/toString.
- `sealed interface Shape permits Circle, Square` -- restricts subclasses; switch can be exhaustive.
- Pattern matching: `if (obj instanceof Order o && o.total() > 100)`, and switch patterns (Java 21):
```java
String describe(Shape s) {
    return switch (s) {
        case Circle c when c.radius() > 10 -> "big circle";
        case Circle c -> "circle";
        case Square sq -> "square " + sq.side();
    };   // no default needed: sealed + exhaustive
}
```
- Text blocks `"""..."""` for multi-line SQL/JSON. Virtual threads in Java 21 (see Chapter 4).

### Q16. What is a memory leak in Java if we have GC?
Objects still **reachable** but no longer needed. Common causes: static collections that only grow, caches without eviction, `ThreadLocal` not removed in thread pools, unclosed resources, listeners never unregistered, inner class holding outer instance. **Find it:** heap dump (`jcmd <pid> GC.heap_dump`) + Eclipse MAT "dominator tree".

---

# Chapter 3: Core Java -- Scenario Questions

### Q17. Your service throws `OutOfMemoryError` in production every few days. How do you investigate?
**Answer flow:**
1. Check **which** OOM: heap, Metaspace, direct memory, or container `OOMKilled` (not a JVM error at all).
2. Ensure `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps` is enabled; collect the dump.
3. Look at GC logs/metrics: does Old gen usage **after each full GC** keep rising? That is a leak (sawtooth with rising floor).
4. Analyse dump in MAT: dominator tree -> biggest retained objects -> path to GC root.
5. Typical findings: unbounded cache (`HashMap` used as cache), huge result set loaded into memory (`findAll()` on a million rows), ThreadLocal leak.
6. Fix + prevention: bounded Caffeine cache with eviction, pagination/streaming, memory alerts.

**Experience line:** *"In one case a report endpoint called `findAll()` on 3 million rows. I changed it to a streamed query with fetch size 1000 and the memory stayed flat."*

### Q18. CPU is at 100% on one pod. What do you do?
`top -H -p <pid>` to find the hot thread ID -> convert to hex -> `jstack <pid>` (or `jcmd Thread.print`) and find that thread. Typical causes: infinite loop, regex catastrophic backtracking, busy-spinning, excessive GC (check GC logs -- high CPU + frequent full GC = memory problem, not CPU problem). Use async-profiler for a flame graph.

### Q19. You see a `HashMap` key "disappear" -- `get()` returns null for a key you put. Why?
The key is **mutable** and its fields used in `hashCode()` changed after insertion -> it now hashes to another bucket. Fix: use immutable keys (String, record, IDs).

### Q20. A `NullPointerException` happens only in production. How do you prevent such bugs?
Helpful NPE messages (Java 14+) show which variable was null. Prevention: validate inputs (`@NotNull`, `Objects.requireNonNull`), return `Optional` for "maybe absent", empty collections instead of null, null-safety annotations + static analysis (SpotBugs, Sonar, NullAway).

### Q21. How would you compare two large lists to find missing records efficiently?
Put one list's keys in a `HashSet` (O(n)), then stream the other list and filter `!set.contains(key)` -- O(n + m) instead of O(n x m). If lists do not fit in memory, sort both and do a merge-style comparison, or push the comparison to the database (`LEFT JOIN ... WHERE b.id IS NULL`).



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



# Chapter 7: Spring and Spring Boot -- Concept Questions

### Q46. What are IoC and Dependency Injection? Why constructor injection?
**Short:** IoC = the container creates and wires objects instead of your code doing `new`. DI is how it gives dependencies to a bean.
Constructor injection is preferred: dependencies can be `final`, the object is never half-built, it is easy to unit test without Spring, and circular dependencies fail fast at startup. Field injection (`@Autowired` on a field) hides dependencies and needs reflection in tests.

### Q47. What does `@SpringBootApplication` do? How does auto-configuration work?
It combines `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan` (from the package of the class downward).
Auto-configuration: Boot reads candidate classes from `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`, and each one applies only if its conditions match: `@ConditionalOnClass` (library on classpath), `@ConditionalOnMissingBean` (you have not defined your own), `@ConditionalOnProperty`. That is why defining your own `DataSource` bean "switches off" Boot's.
**Debug it:** run with `--debug` or `/actuator/conditions` to see the condition report.

### Q48. Bean scopes and lifecycle?
Scopes: `singleton` (default, one per container), `prototype` (new each time), `request`, `session`, `application`.
Lifecycle: instantiate -> inject dependencies -> `*Aware` callbacks -> `BeanPostProcessor` before -> `@PostConstruct` -> after (proxies created here) -> ready -> `@PreDestroy` on shutdown.
**Pitfall:** prototype injected into singleton is created **once**. Use `ObjectProvider<T>` to get a fresh one.

### Q49. Are Spring singleton beans thread-safe?
No. Singleton means one instance, shared by all request threads. Keep beans **stateless** (no mutable instance fields with request data). Use local variables, or thread-safe structures if state is required.

### Q50. `@Component` vs `@Service` vs `@Repository` vs `@Controller` / `@RestController`? `@Bean` vs `@Component`?
All are components detected by scanning. `@Repository` adds exception translation to `DataAccessException`. `@RestController` = `@Controller` + `@ResponseBody`. `@Bean` is used in a `@Configuration` class to register objects you cannot annotate (third-party classes) or need custom construction for.

### Q51. Two beans of the same type -- how does Spring choose?
`NoUniqueBeanDefinitionException` unless you use `@Primary` (default choice), `@Qualifier("name")` (explicit), or inject `List<PaymentGateway>` / `Map<String, PaymentGateway>` to get all (strategy pattern).

### Q52. How does `@Transactional` work? What are its pitfalls?
**Short:** Spring wraps the bean in a proxy; the proxy starts a transaction before the method and commits/rolls back after.
Pitfalls (asked a lot):
1. **Self-invocation:** `this.save()` from inside the same class bypasses the proxy -> no transaction.
2. Only **public** methods are proxied with default settings (Spring 6 also supports protected/package-private for class-based proxies, but keep it public).
3. Rolls back on unchecked exceptions only; for checked use `rollbackFor = Exception.class`.
4. Catching the exception inside the method -> no rollback.
5. Long transactions holding DB connections while calling remote APIs -> pool exhaustion.

**Propagation:** `REQUIRED` (default, join or create), `REQUIRES_NEW` (suspend outer, new independent tx -- e.g. audit log that must survive rollback), `NESTED` (savepoint), `MANDATORY`, `SUPPORTS`, `NOT_SUPPORTED`, `NEVER`.
**Isolation:** `READ_COMMITTED` (common default), `REPEATABLE_READ` (MySQL InnoDB default), `SERIALIZABLE`.
`readOnly = true` -- lets Hibernate skip dirty checking and may route to replicas.

### Q53. How does Spring AOP work? Use cases?
Proxies (JDK dynamic proxy for interfaces, CGLIB subclass otherwise) intercept method calls. Concepts: Aspect, Advice (`@Before`, `@After`, `@Around`), Pointcut (where), Join point (method execution). Uses: transactions, security (`@PreAuthorize`), caching, logging, metrics, retries. Same self-invocation limitation as Q52.

### Q54. Spring Boot profiles and externalised configuration -- order of precedence?
Highest wins (simplified): command-line args > environment variables > `application-{profile}.yml` > `application.yml` > defaults. Use `@ConfigurationProperties` (type-safe, validated with `@Validated`) instead of many `@Value`s. Secrets via environment/vault, never committed.

### Q55. How do you handle exceptions globally in a REST API?
```java
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setProperty("errorCode", "ORDER_NOT_FOUND");
        return pd;                                    // RFC 7807 / 9457 response
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setProperty("fields", ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(FieldError::getField, f -> String.valueOf(f.getDefaultMessage()), (a, b) -> a)));
        return pd;
    }
}
```
Never leak stack traces; log once with trace ID; map business errors to 4xx and unexpected errors to 500.

### Q56. Filter vs Interceptor vs AOP?
| | Level | Sees | Use |
|---|---|---|---|
| Servlet Filter | Before DispatcherServlet | Raw request/response | Security, CORS, correlation ID, compression |
| HandlerInterceptor | Spring MVC | Handler method, model | Auth checks per controller, timing, locale |
| AOP | Any Spring bean method | Method args/return | Transactions, caching, auditing |

### Q57. What is Spring Boot Actuator? What would you expose in production?
Production endpoints: `health` (liveness/readiness), `info`, `metrics`, `prometheus`. Keep `env`, `heapdump`, `threaddump`, `loggers` restricted (separate management port + auth) -- they can leak secrets.

### Q58. How does Spring Security work (high level)? JWT flow?
A chain of servlet filters (`SecurityFilterChain`). For JWT: a bearer token filter extracts the token -> `JwtDecoder` verifies signature/expiry/issuer -> creates `Authentication` with authorities -> stored in `SecurityContextHolder` -> `authorizeHttpRequests` and `@PreAuthorize` check permissions. Stateless: no session, CSRF usually disabled for pure token APIs.

---

# Chapter 8: Spring Boot -- Scenario Questions

### Q59. Your API is slow after a release. Walk me through it.
1. Compare dashboards before/after release: which endpoints, p95/p99, error rate.
2. Open a slow **trace**: is time spent in DB, a downstream call, or the app?
3. DB: enable slow query log / Hibernate statistics -- new N+1? missing index on a new column?
4. App: thread dump -- waiting for Hikari connections? lock contention?
5. Downstream: a new call without timeout?
6. Immediate: rollback or feature flag off. Then fix root cause and add a performance test or query-count assertion.

### Q60. `@Transactional` method saves data but the change is not in the DB. Why?
Check in this order:
1. **No transaction at all:** self-invocation (`this.method()` bypasses the proxy) or the class is not a Spring bean (`new MyService()`).
2. **Rolled back silently:** an inner `REQUIRED` method threw, the transaction was marked rollback-only, the outer method caught the exception -> commit fails with `UnexpectedRollbackException` (check logs).
3. **Wrong transaction manager:** with two data sources, `@Transactional` used the other one (`@Transactional("ordersTxManager")`).
4. **Detached entity:** you changed an object loaded in another transaction and never called `save`/`merge`.
5. **Still uncommitted:** you are reading from another connection/replica before the commit happened.

### Q61. How do you call an external API safely from Spring Boot?
`RestClient`/`WebClient` built from the Spring builder (tracing), connect + read timeouts, Resilience4j circuit breaker + retry (idempotent calls only), fallback, idempotency key for POST, metrics on latency/errors, and contract tests with WireMock.

### Q62. You need to process a 2 GB CSV upload. How?
Do not load in memory. Stream it (`BufferedReader` / Spring Batch `FlatFileItemReader`), process in chunks (e.g. 1000 rows per transaction), JDBC batch inserts, return `202 Accepted` with a job ID, process asynchronously, store progress and errors per row, make restarts resume from the last committed chunk.

### Q63. How do you secure secrets and config across environments?
Same image everywhere; config through environment variables/ConfigMaps/Spring Cloud Config; secrets from Vault/AWS Secrets Manager/K8s Secrets; `@ConfigurationProperties` with validation so wrong config fails at startup; never log config values.

### Q64. Spring Boot app takes 90 s to start in Kubernetes and gets killed. Fix?
Use a **startupProbe** with enough budget; investigate startup (`/actuator/startup`, `spring.main.lazy-initialization` for dev); reduce classpath scanning, avoid heavy work in `@PostConstruct` (warm caches asynchronously), give enough CPU at startup, consider CDS/AOT/CRaC/native image.

---

# Chapter 9: JPA and Hibernate

### Q65. What is the N+1 problem and how do you fix it?
**Short:** One query loads N parents, then one extra query per parent for a lazy relation -> N+1 queries.
Fixes: `JOIN FETCH` in JPQL, `@EntityGraph(attributePaths = "lines")`, `hibernate.default_batch_fetch_size=50` (loads lazy collections in batches with `IN`), or a DTO projection query. Detect with Hibernate statistics or a query-count test.

### Q66. Lazy vs eager loading? What is `LazyInitializationException`?
Lazy = load when accessed (via a proxy), eager = load immediately. Default: `@ManyToOne`/`@OneToOne` are EAGER (change them to LAZY), collections are LAZY. `LazyInitializationException` happens when you touch a lazy relation after the session closed (e.g. in the controller with `open-in-view=false`). Fix: fetch what you need in the service query (fetch join / entity graph / DTO), not by enabling OSIV.

### Q67. Entity states and `persist` vs `merge` vs `save`?
States: transient, managed, detached, removed. `persist` makes a new object managed. `merge` copies a detached object's state onto a managed copy and **returns the copy**. Spring Data `save()` calls `persist` if the entity is new (null ID / version), else `merge` -- which may run an extra SELECT. Managed entities need **no** `save()` -- dirty checking writes changes at flush.

### Q68. First-level vs second-level cache?
First-level = the persistence context, per transaction, always on. Second-level = shared across sessions (Ehcache/Hazelcast/Infinispan), opt-in per entity, good for read-mostly reference data. With multiple instances, invalidation becomes a distributed problem -- many teams prefer explicit Redis caching at the service level.

### Q69. Optimistic vs pessimistic locking?
Optimistic: `@Version` column; update includes `WHERE version = ?`; on conflict -> `OptimisticLockException` -> retry or tell the user. Best for low contention, web apps. Pessimistic: `@Lock(PESSIMISTIC_WRITE)` -> `SELECT ... FOR UPDATE`, blocks others; for high-contention critical rows (stock, wallet balance), with short transactions and lock timeouts.

### Q70. Scenario: inserting 100,000 rows with JPA is very slow. Fix?
Enable `hibernate.jdbc.batch_size=50`, `order_inserts=true`; do not use `IDENTITY` IDs (they disable insert batching) -- use `SEQUENCE` with `allocationSize=50`; flush and clear the persistence context every batch; or bypass JPA with `JdbcTemplate.batchUpdate` / database COPY for bulk loads.

### Q71. How do you paginate correctly with JPA?
`Pageable` with stable sorting (always include a unique column, e.g. `ORDER BY created_at, id`). Never `JOIN FETCH` a collection with pagination (Hibernate paginates in memory -- warning HHH90003004): first query the page of IDs, then fetch details by IDs. For deep pages use **keyset pagination** (`WHERE (created_at, id) < (?, ?) LIMIT 20`) instead of large `OFFSET`.

### Q72. `ddl-auto` in production?
`validate` or `none`. Schema changes go through **Flyway/Liquibase** migrations, reviewed and versioned. `update` can drop nothing but also cannot rename or migrate data safely -- never in production.



# Chapter 10: Microservices -- Concept Questions

### Q73. What are microservices? When would you NOT use them?
**Short:** Small services, each owning one business capability and its own data, deployed independently, communicating over the network.
**Not when:** small team, unclear domain, early-stage product, no CI/CD/monitoring maturity. Then a **modular monolith** is faster and cheaper. Microservices solve **organisational scaling** (many teams) and independent scaling -- they add network failures, eventual consistency and operational cost.

### Q74. How do you decide service boundaries?
By business capability / DDD bounded context: who owns the data, which code changes together, team ownership. One table = one writing service. Warning signs of wrong boundaries: services always deployed together, chatty synchronous calls, shared database.

### Q75. How do services communicate? Sync vs async?
Sync (REST/gRPC) when the caller needs the answer now; async (Kafka/RabbitMQ events) when the work can happen later -- better decoupling and resilience. Rule: *"Can this request succeed if the other service is down for 5 minutes?"* Yes -> async.

### Q76. What does an API Gateway do?
Single entry point: routing, authentication (JWT validation), rate limiting, CORS, TLS termination, request/response transformation, aggregation (BFF). Keep business logic **out** of the gateway. Examples: Spring Cloud Gateway, Kong, AWS API Gateway, NGINX.

### Q77. What is service discovery? Client-side vs server-side?
Services register their instances; callers find healthy instances by name. Client-side: Eureka + Spring Cloud LoadBalancer (client picks the instance). Server-side: Kubernetes Service DNS / load balancer (platform picks). On Kubernetes you normally do **not** need Eureka.

### Q78. Explain the Circuit Breaker pattern.
After too many failures/slow calls to a dependency, stop calling it (OPEN) and fail fast with a fallback; after a wait, allow a few test calls (HALF_OPEN); if they succeed, return to CLOSED. Protects your threads and gives the sick service time to recover. Resilience4j: `failureRateThreshold`, `slidingWindowSize`, `waitDurationInOpenState`, `slowCallDurationThreshold`.

### Q79. How do you handle distributed transactions? Explain Saga.
No 2PC across services. A **saga** = sequence of local transactions; on failure, run **compensating** transactions (refund, release stock). **Choreography** (services react to events) for short flows; **orchestration** (central coordinator with state machine) for longer flows. Order steps so irreversible actions (emails) happen last. Every step idempotent.

### Q80. What is the Transactional Outbox pattern?
Saving to DB and publishing to Kafka cannot be atomic (dual write). Write the event into an `outbox` table **in the same DB transaction**; a relay (poller or Debezium CDC) publishes it. Result: no lost events, but possible duplicates -> idempotent consumers.

### Q81. How do you make a consumer idempotent?
Store processed `eventId` in a table with a unique constraint in the same transaction as the business change; skip duplicates. Or use natural idempotency (`SET status='PAID'`), version checks, or unique business keys.

### Q82. What is CQRS? Event sourcing?
CQRS: separate write model (business rules, normalised) and read model (denormalised, fast queries), often synced by events. Event sourcing: store the **events** as the source of truth; current state = replay. Powerful for audit-heavy domains; complex (schema evolution, snapshots) -- do not use by default.

### Q83. How do you handle security in microservices?
Auth server (Keycloak/Okta/Cognito) issues JWT via OAuth2/OIDC; gateway validates; **every service also validates** (zero trust) as an OAuth2 resource server; service-to-service with client credentials or mTLS; secrets in vault; check object ownership (not just roles).

### Q84. How do you trace a request across services?
Distributed tracing: a trace ID propagated via `traceparent` header (W3C) through HTTP and Kafka headers; Micrometer Tracing / OpenTelemetry -> Tempo/Jaeger/Zipkin; trace ID in every log line (MDC) to jump from trace to logs.

### Q85. Config management across many services?
Spring Cloud Config / Kubernetes ConfigMaps + Secrets; same image, config per environment; refresh strategies (restart pods via rolling update is simplest and safest); feature flags for behaviour changes.

### Q86. How do you version APIs between services?
Prefer **backward-compatible** additive changes (no version bump), tolerant readers (ignore unknown fields), and expand-migrate-contract. For real breaking changes run `/v2` alongside `/v1`, migrate consumers, then retire `/v1`. Verify with consumer-driven contract tests (Pact / Spring Cloud Contract).

### Q87. How do you deploy microservices with zero downtime?
Rolling/canary deploys on Kubernetes, readiness probes, graceful shutdown (`server.shutdown=graceful` + preStop sleep), backward-compatible APIs and DB migrations (expand/contract), feature flags, automatic rollback on error-rate increase.

---

# Chapter 11: Microservices -- Scenario and Design Questions

### Q88. Payment service is down. What happens to order placement in your design?
Good answer: *"Order placement does not call Payment synchronously. Order is saved as PENDING with an outbox event; Payment consumes when it recovers. The user sees 'Payment processing'. If a synchronous call is unavoidable, it has a 2 s timeout, a circuit breaker, and the fallback is to accept the order as pending -- never to pretend payment succeeded."*

### Q89. The customer was charged twice. How could it happen and how do you prevent it?
Causes: client/gateway retry after timeout, duplicate Kafka delivery, user double-clicked. Prevention: **idempotency key** per checkout stored with a unique constraint; idempotent consumer; disable submit button + same key on the client side; reconciliation job comparing with the payment provider.

### Q90. One service is slow and the whole system goes down. Why and how do you fix it?
Cascading failure: callers wait without timeouts, threads/connection pools fill, callers of callers fail. Fix: timeouts on every call, circuit breakers, bulkheads (separate pools), fallbacks, limited retries with backoff + jitter, async messaging for non-critical paths, load shedding at the gateway.

### Q91. How would you migrate a monolith to microservices?
Strangler fig: gateway in front -> extract an edge capability with few dependencies (notifications, search) -> give it its own data (sync via CDC during transition) -> route traffic -> delete old code -> repeat. Add observability and CI/CD first. Use an anti-corruption layer to keep the old model out.

### Q92. How do you get data from 3 services to show on one screen?
Options: API composition in a BFF (parallel calls, timeouts, partial responses), a CQRS read model built from events (fast, eventually consistent), or local copies of rarely-changing data. Choose based on freshness need and load.

### Q93. Kafka consumer lag is increasing. What do you check?
Processing time per message (slow DB call?), errors and retries (poison message blocking a partition?), frequent rebalances (`max.poll.interval.ms` exceeded), number of partitions vs consumers (cannot scale beyond partitions), hot partition from a bad key. Fix the slow step, use DLT for poison messages, tune `max.poll.records`, add partitions + consumers.

### Q94. Design a URL shortener / notification service / rate limiter (system design basics).
Structure any design answer: **requirements** (functional + scale numbers) -> **API** -> **data model** -> **high-level diagram** -> **deep dive** on the hard part -> **scaling, failures, monitoring**.
Example -- Rate limiter: token bucket per API key, stored in Redis (`INCR` + `EXPIRE` or Lua script for atomicity), enforced at the gateway, returns `429` + `Retry-After`; fail-open if Redis is down for non-critical APIs; local in-memory limits as a second layer.

### Q95. How do you ensure data consistency between Order and Inventory?
Each owns its data; consistency through events and a saga: OrderCreated -> Inventory reserves (with `UNIQUE(order_id)` reservation) -> StockReserved/StockRejected -> Order confirms or cancels. Reservations expire if not confirmed. Use optimistic locking or conditional updates (`UPDATE stock SET qty = qty - 2 WHERE sku = ? AND qty >= 2`) to prevent overselling.

### Q96. How do you test microservices?
Unit tests for domain logic, integration tests with Testcontainers (real DB/Kafka), WireMock for downstream HTTP, contract tests between services, a few end-to-end tests for critical journeys, plus resilience/chaos tests in staging.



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



# Chapter 15: Experience-Based Questions (With Model Answers)

These decide **senior vs mid-level**. Prepare 4-5 real stories from your work and adapt them. The model answers below show the **shape** -- replace details with your own true experience.

### Q124. "Tell me about yourself / your current project."
**Structure (90 seconds):** role and years -> domain and system -> your ownership -> tech stack -> one achievement with a number -> why this role.
> "I am a backend engineer with 6 years in Java and Spring Boot, currently at a retail company where I own the order and payment services. The platform has about 25 microservices on Kubernetes, with Kafka for events and PostgreSQL. I designed the checkout saga with the outbox pattern, which removed lost-order incidents completely, and I reduced checkout p99 latency from 1.8 s to 350 ms. I enjoy solving reliability and performance problems, which is why this role interests me."

**Be ready to draw:** the architecture of your project on a whiteboard -- gateway, services, DBs, Kafka topics, cache, and the flow of one main request.

### Q125. "Describe the most difficult production issue you solved."
> **S:** "During a sale, order APIs started timing out and the whole site degraded."
> **T:** "I was on call and owned order-service."
> **A:** "Traces showed requests waiting on a Hikari connection. A thread dump confirmed 200 threads blocked on the pool. The root cause was a new 'loyalty points' call made **inside** a `@Transactional` method -- each request held a DB connection while waiting on a slow external API. I moved the call outside the transaction, added a 500 ms timeout and a circuit breaker, and as an immediate fix we turned the feature flag off."
> **R:** "Recovered in 15 minutes; after the fix p99 was stable under 2x load in a test. I added a rule to our review checklist: no remote calls inside transactions, and an alert on connection-pool pending threads."

### Q126. "Tell me about a design decision you made and its trade-offs."
Talk about something real: choosing Kafka vs REST for a flow, outbox vs direct publish, splitting a service, adding a cache. Always mention: **options considered, why you chose, what you gave up, how you validated it.** Interviewers love: *"We chose eventual consistency, so we had to add a 'pending' state in the UI."*

### Q127. "How did you improve performance of an application?"
Give **measurement first**: "We profiled with ... and found ...". Common real wins: N+1 fix, missing index, caching reference data, batch processing, parallel downstream calls, pagination, reducing payload size, connection pool tuning. End with numbers (latency, throughput, cost).

### Q128. "Tell me about a mistake you made / a failure."
Pick a real, technical one (a migration that locked a table, a missing timeout, a bad cache invalidation). Show: ownership (no blaming), quick mitigation, root-cause fix, **what you changed in the process** so it cannot happen again. Avoid "I work too hard".

### Q129. "How do you handle disagreements with your team or architect?"
> "I bring data rather than opinions -- a small proof of concept or benchmark. We list trade-offs together and agree on decision criteria. If the decision goes the other way, I commit to it fully and we record it in an ADR so it can be revisited with new facts."

### Q130. "How do you review code? What do you look for?"
Correctness and edge cases, transactions and concurrency, error handling and timeouts, security (input validation, authorization, secrets), performance (N+1, unbounded queries), tests, readability and naming, backward compatibility of APIs/DB changes. Be kind and specific; automate style with linters.

### Q131. "How do you ensure quality in your releases?"
Unit + integration tests (Testcontainers) in CI, contract tests, code review, static analysis, feature flags, canary releases with automatic rollback, dashboards and alerts per service, post-release monitoring for 30 minutes.

### Q132. "How do you mentor juniors / lead a team?" (Lead/Architect)
Pair programming on real tasks, clear coding standards, design reviews where juniors present, small ownership areas that grow, regular feedback. Give an example of someone who grew.

### Q133. "How do you estimate and handle tight deadlines?"
Break work into small tasks, estimate with uncertainty, flag risks early, negotiate scope (MVP first) rather than quality, keep stakeholders updated. Example: "We shipped the core flow on time and moved reporting to the next sprint."

### Q134. "Why do you want to leave / why this company?"
Positive and forward-looking: growth, scale, technology, domain. Never criticise the current employer.

### Q135. "Do you have questions for us?" (Always say yes)
- "What does a typical production incident look like here, and how is on-call handled?"
- "How are architecture decisions made and documented?"
- "What would success look like for this role after 6 months?"
- "What is the biggest technical challenge the team faces right now?"

---

# Chapter 16: Rapid-Fire Round (One-Line Answers)

| Question | Answer |
|---|---|
| Default capacity / load factor of HashMap? | 16 / 0.75 |
| When does a HashMap bucket become a tree? | 8+ entries in a bucket and table size >= 64 |
| Can a HashMap have null key? ConcurrentHashMap? | Yes, one / No nulls at all |
| Default GC since Java 9? | G1 |
| `wait()` vs `sleep()`? | `wait` releases the monitor and needs `synchronized`; `sleep` keeps locks |
| `Runnable` vs `Callable`? | Callable returns a value and can throw checked exceptions |
| `submit()` vs `execute()`? | submit returns a Future (exceptions captured in it); execute does not |
| What is a daemon thread? | Background thread that does not keep the JVM alive |
| `Comparable` vs `Comparator` method? | `compareTo(T)` vs `compare(T, T)` |
| What makes a functional interface? | Exactly one abstract method (`@FunctionalInterface` optional) |
| `findFirst` vs `findAny`? | findAny may return any element (faster in parallel) |
| Default bean scope? | Singleton |
| `@RestController` = ? | `@Controller` + `@ResponseBody` |
| Default `@Transactional` propagation? | REQUIRED |
| Default rollback rule? | Unchecked exceptions and Errors |
| `@Valid` vs `@Validated`? | `@Validated` supports validation groups and method validation on classes |
| PUT vs PATCH? | PUT replaces the full resource (idempotent); PATCH partial update |
| 401 vs 403? | 401 not authenticated; 403 authenticated but not allowed |
| 200 vs 201 vs 202 vs 204? | OK / Created / Accepted for async processing / No content |
| Which HTTP methods are idempotent? | GET, PUT, DELETE, HEAD, OPTIONS |
| JPA `getReferenceById` vs `findById`? | Proxy without SQL vs immediate SELECT |
| Default fetch of `@ManyToOne`? | EAGER (change to LAZY) |
| What disables Hibernate insert batching? | `GenerationType.IDENTITY` |
| Kafka ordering guarantee? | Per partition only; same key -> same partition |
| Max active consumers in a group? | Number of partitions |
| CAP theorem in one line? | During a network partition, choose consistency or availability |
| Liveness vs readiness? | Restart if stuck vs send traffic only if ready |
| Clustered index in InnoDB? | The primary key |
| `UNION` vs `UNION ALL`? | UNION removes duplicates (slower); UNION ALL keeps all |
| `COUNT(*)` vs `COUNT(col)`? | All rows vs non-null values of col |
| `CHAR` vs `VARCHAR`? | Fixed length (padded) vs variable length |
| MySQL default isolation? | REPEATABLE READ |
| Optimistic lock exception in JPA? | `OptimisticLockException` (Spring: `ObjectOptimisticLockingFailureException`) |
| Circuit breaker states? | CLOSED, OPEN, HALF_OPEN |
| 12-factor: where does config live? | In the environment |

---

# Chapter 17: Final Preparation Checklist

## 17.1 Topics You Must Be Able to Explain Without Notes

- HashMap internals, ConcurrentHashMap, equals/hashCode contract
- JVM memory, GC basics, OOM investigation
- Thread pools, CompletableFuture, synchronized vs volatile vs atomic, deadlock
- Streams: groupingBy, partitioningBy, flatMap, toMap with merge function
- Spring IoC/DI, bean lifecycle, auto-configuration, `@Transactional` pitfalls, global exception handling
- JPA: N+1, lazy loading, entity states, optimistic locking, batching
- Microservices: boundaries, sync vs async, saga, outbox, idempotency, circuit breaker, gateway, tracing
- SQL: joins, indexes, isolation levels, window functions, Nth highest salary, deadlocks

## 17.2 Your Personal Story Bank (fill these in)

| Story | Use it for |
|---|---|
| A production incident you solved | "Difficult problem", "debugging", "pressure" |
| A performance improvement with numbers | "Optimisation", "impact" |
| A design decision with trade-offs | "Architecture", "leadership" |
| A mistake and what you changed | "Failure", "learning" |
| A disagreement resolved with data | "Teamwork", "conflict" |
| Mentoring someone | "Leadership" (senior/lead roles) |

## 17.3 During the Interview

1. Repeat/clarify the question in one line -- it gives you thinking time.
2. Start with the short answer, then go deeper; watch the interviewer for "enough" signals.
3. Use a real example from your project whenever possible.
4. Mention trade-offs -- it is the clearest signal of seniority.
5. For coding: talk while you code, start simple, then optimise, test with an edge case.
6. If stuck, reason aloud; partial structured thinking scores better than silence.

**Remember:** Interviewers are not looking for someone who knows everything. They are looking for someone who **understands deeply, thinks clearly, and has done real work.** This guide gives you the first two -- your stories give the third.


