# Java Backend Interview Questions -- The Confidence Guide

**Covers:** Core Java, Collections, Multithreading, Java 8+, Spring Boot, JPA/Hibernate, Microservices, SQL/Databases, Scenario and Experience questions
**Level:** 3-10+ years (Senior Developer, Lead, Architect)
**Format:** Every answer starts with a **short answer you can say in 20 seconds**, then the details that show depth and, for key topics, the likely **follow-up** question.

---

# Table of Contents

TOC_PLACEHOLDER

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
