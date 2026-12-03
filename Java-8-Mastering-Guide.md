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

# Mastering Java Streams & Functional Programming -- Complete Professional Guide

---

**Author:** Senior Java Backend Architect
**Target Audience:** Java developers with 1--5 years of experience aiming for mastery in functional programming and Java Streams
**Prerequisites:** Core Java, OOP fundamentals, Java Collections basics
**Java Version:** Java 8+ (with modern best practices up to Java 17+)

---

# Table of Contents

1. Introduction to Functional Programming in Java
2. Java Stream API Overview
3. Stream Creation Methods
4. All Intermediate Stream Operations
5. All Terminal Stream Operations
6. Collectors Deep Dive
7. Functional Interfaces (Complete Guide)
8. Method References
9. Comparable vs Comparator (Deep Guide)
10. Advanced Stream Topics
11. Real-World Use Cases
12. Optional Done Right
13. Lambdas Under the Hood
14. Default and Static Interface Methods
15. The java.time API in Production
16. CompletableFuture -- The API-Design View
17. Stream Internals -- Spliterator, Sink Chain and Flags
18. Stream Performance -- With Numbers
19. Exception Handling Strategies in Lambdas
20. Functional Design Patterns for Backend Systems
21. Streams in the Spring Stack -- Data Access, Mapping and Resource Safety
22. Java 9-21 Evolution of the Functional APIs
23. Production Incident Case Studies
24. Architect's Code Review Checklist and Decision Matrix
25. 50+ Coding Interview Problems Using Streams
26. Stream Best Practices
27. Common Interview Questions
28. Practice Section

---

# Part 1: Introduction to Functional Programming in Java

## 1.1 What is Functional Programming?

### Concept Explanation

**Functional Programming (FP)** is a programming paradigm that treats computation as the evaluation of mathematical functions. Instead of changing state and mutating data, FP emphasizes **pure functions**, **immutability**, and **declarative expressions**.

### Core Principles of Functional Programming

| Principle | Description | Java Example |
|---|---|---|
| **Pure Functions** | Same input always produces same output, no side effects | `x -> x * 2` |
| **Immutability** | Data does not change after creation | `List.of(1, 2, 3)` (unmodifiable) |
| **First-Class Functions** | Functions can be passed as arguments and returned | `Function<Integer, Integer> fn = x -> x + 1;` |
| **Higher-Order Functions** | Functions that take or return other functions | `list.stream().map(fn)` |
| **Declarative Style** | Describe WHAT to do, not HOW | `stream.filter().map().collect()` |
| **No Side Effects** | Functions don't modify external state | No global variable mutation |

## 1.2 Why Java Introduced Functional Programming

### The Problem Before Java 8

```
Before Java 8:
  X Verbose anonymous inner classes for simple operations
  X No way to pass behavior (functions) as parameters easily
  X Imperative loops for collection processing
  X No built-in parallel processing for collections
  X Boilerplate code for simple data transformations

After Java 8:
  [ok] Lambda expressions for concise function definitions
  [ok] Functional interfaces (Predicate, Function, Consumer, Supplier)
  [ok] Stream API for declarative data processing
  [ok] Method references for even cleaner code
  [ok] Built-in parallel stream support
```

### Before vs After Java 8

```java
// X BEFORE Java 8: Verbose, imperative
List<String> names = new ArrayList<>();
for (Employee emp : employees) {
    if (emp.getSalary() > 50000) {
        names.add(emp.getName().toUpperCase());
    }
}
Collections.sort(names);

// [ok] AFTER Java 8: Concise, declarative
List<String> names = employees.stream()
    .filter(emp -> emp.getSalary() > 50000)
    .map(emp -> emp.getName().toUpperCase())
    .sorted()
    .collect(Collectors.toList());
```

> **Architect's Note:** Java 8 did not make Java a functional language. It added functional *idioms* to an object-oriented, mutable-by-default platform. In production code the gain is **not** fewer lines. It is that intent ("filter, transform, aggregate") becomes visible and that each step can be tested in isolation. The Java 8 features also form one family: lambdas, functional interfaces, streams, `Optional`, default methods, `java.time` and `CompletableFuture` were all designed together. Parts 12-16 cover the members that are not streams.

## 1.3 Imperative vs Declarative Programming

### Side-by-Side Comparison

| Aspect | Imperative | Declarative (Functional) |
|---|---|---|
| **Focus** | HOW to do it | WHAT to do |
| **State** | Mutable variables | Immutable transformations |
| **Control** | Loops (for, while) | Stream operations (map, filter) |
| **Readability** | Step-by-step instructions | Pipeline of transformations |
| **Parallelism** | Manual thread management | `parallelStream()` built-in |
| **Side Effects** | Common and expected | Minimized or eliminated |

### Example: Find the sum of squares of even numbers

```java
// IMPERATIVE: Tell the computer HOW
int sum = 0;
for (int n : numbers) {
    if (n % 2 == 0) {
        sum += n * n;
    }
}

// DECLARATIVE: Tell the computer WHAT
int sum = numbers.stream()
    .filter(n -> n % 2 == 0)
    .mapToInt(n -> n * n)
    .sum();
```

## 1.4 Key Concepts in Functional Programming

### Lambda Expressions

A **lambda expression** is a concise way to represent an anonymous function.

```java
// Syntax: (parameters) -> expression
// Or:     (parameters) -> { statements; }

// No parameters
Runnable task = () -> System.out.println("Running");

// One parameter (parentheses optional)
Function<String, Integer> length = s -> s.length();

// Multiple parameters
BiFunction<Integer, Integer, Integer> add = (a, b) -> a + b;

// Multiple statements
Comparator<String> comp = (s1, s2) -> {
    int lenDiff = s1.length() - s2.length();
    return lenDiff != 0 ? lenDiff : s1.compareTo(s2);
};
```

### Effectively Final Variables

Lambda expressions can access local variables only if they are **effectively final** (not modified after initialization).

```java
int threshold = 50000;  // Effectively final -- never reassigned

// [ok] Works: threshold is effectively final
employees.stream()
    .filter(e -> e.getSalary() > threshold)
    .collect(Collectors.toList());

// X Compilation error: threshold is modified
// threshold = 60000;
// employees.stream().filter(e -> e.getSalary() > threshold);
```

> **Architect's Note:** "Effectively final" applies to the **variable**, not the object it points to. A lambda can still call `list.add(...)` on a captured `ArrayList`, and this is exactly how race conditions get into parallel streams. Treat captured objects as read-only. For what the compiler generates (`invokedynamic`, capturing vs non-capturing lambdas) and why lambdas leak memory less often than anonymous classes, see **Part 13: Lambdas Under the Hood**.

### Pure vs Impure Functions in a Service Class

```java
// Pure: output depends only on input, no I/O, no mutation -> trivially unit-testable, safe in parallel
static BigDecimal applyDiscount(BigDecimal price, BigDecimal pct) {
    return price.subtract(price.multiply(pct)).setScale(2, RoundingMode.HALF_UP);
}

// Impure: reads the clock and a repository -> keep these at the edges of the pipeline
BigDecimal currentPrice(long productId) {
    Product p = productRepository.findById(productId).orElseThrow();
    return p.isOnSale(Instant.now(clock)) ? applyDiscount(p.price(), p.salePct()) : p.price();
}
```

> **Production Insight:** The practical architecture rule is **"functional core, imperative shell"**. Keep calculations (pricing, validation, mapping, aggregation) pure, and push I/O (DB, HTTP, clock, messaging) to the outer layer. Pure functions do not need mocks in tests, can be replayed with production data during incident analysis, and are safe to run in parallel.

## 1.5 Benefits in Real Systems

| Benefit | How It Helps |
|---|---|
| **Readability** | Pipelines read like English: "filter employees, map to names, collect to list" |
| **Conciseness** | 10 lines of imperative code -> 3 lines with streams |
| **Parallelism** | Switch `stream()` to `parallelStream()` for free parallelism |
| **Composability** | Chain operations easily: filter -> map -> sort -> collect |
| **Testability** | Pure functions are trivially testable |
| **Maintainability** | Declarative code is easier to understand and modify |

> **Architect's Note:** Two rows in this table need a caveat in production. **Parallelism is not "free".** `parallelStream()` runs on the JVM-wide `ForkJoinPool.commonPool()`. In a web service this is usually a liability (see Part 23.1). **Readability** is also gained only up to a point: a 12-step pipeline with nested lambdas is harder to debug than a loop. Benefits you can actually count on are fewer mutable temporaries, better composability, and pure steps that are easy to test.

### Trade-offs at a Glance

| Concern | Functional style helps | Functional style hurts |
|---|---|---|
| Debugging | Small pure steps can be tested in isolation | Stack traces full of `lambda$x$0` and pipeline frames |
| Performance | Laziness and short-circuiting avoid wasted work | Boxing, per-pipeline overhead on tiny collections |
| Error handling | `Optional` / `Result` make failure explicit | Checked exceptions do not fit the standard interfaces |
| Team onboarding | Common vocabulary (map / filter / reduce) | Over-clever one-liners and nested collectors |

## 1.6 Real-World Use Cases

```
1. DATA PROCESSING PIPELINES
   API Response -> Filter invalid -> Transform -> Group -> Return
   Example: Process 10,000 API records, filter nulls, transform to DTOs

2. MICROSERVICE DATA TRANSFORMATION
   Service A Response -> Map to Internal DTO -> Validate -> Persist
   Example: Transform external payment gateway response to internal model

3. REPORTING & ANALYTICS
   Database Results -> Group by category -> Aggregate -> Sort -> Export
   Example: Monthly sales report grouped by region

4. LOG PROCESSING
   Log entries -> Filter by severity -> Extract patterns -> Count occurrences
   Example: Analyze error logs to find most frequent exceptions

5. CONFIGURATION PROCESSING
   Raw configs -> Validate -> Filter active -> Convert to runtime objects
   Example: Process feature flags from config server
```

> **Architect's Note:** For each of these pipelines, ask **where the data lives**. Streams process data that is *already in the JVM heap*. If the source is a database, filtering, grouping and sorting usually belong in SQL (`WHERE`, `GROUP BY`, `ORDER BY ... LIMIT`), and streams should shape the much smaller result. "Load everything, then stream" is the most common cause of OOMs in reporting code (see Part 23.4).

---

# Part 2: Java Stream API Overview

## 2.1 What are Streams?

### Concept Explanation

A **Stream** is a sequence of elements that supports functional-style aggregate operations. It is NOT a data structure -- it does not store data. Instead, it provides a declarative pipeline for processing data from a source (like a collection, array, or I/O channel).

### Streams vs Collections

| Aspect | Collection | Stream |
|---|---|---|
| **Purpose** | Store and manage data | Process and compute data |
| **Storage** | Holds elements in memory | Does NOT store elements |
| **Consumption** | Can be iterated multiple times | Can be consumed ONLY ONCE |
| **Modification** | Elements can be added/removed | Does NOT modify the source |
| **Evaluation** | Eager (immediate) | Lazy (deferred until terminal op) |
| **Size** | Finite | Can be infinite |
| **Iteration** | External (you control loop) | Internal (stream controls iteration) |

### Key Characteristics

```
Stream Characteristics:
  1. NO STORAGE        -> Streams don't store data, they pipeline it
  2. FUNCTIONAL        -> Operations produce results without modifying source
  3. LAZY              -> Intermediate operations are not executed until terminal op
  4. POSSIBLY UNBOUNDED -> Streams can be infinite (Stream.generate, Stream.iterate)
  5. CONSUMABLE        -> A stream can only be traversed once; create a new one to re-traverse
  6. PIPELINE          -> Operations are chained into a pipeline: source -> intermediate -> terminal
```

> **Architect's Note:** Because a stream is **single-use** and may hold resources (files, JDBC cursors), avoid returning `Stream<T>` from service or repository APIs that cross layer boundaries. The caller would not know whether to close it or whether it was already consumed. Return `List<T>`, `Page<T>` or `Slice<T>`. Return a `Stream` only when you deliberately want lazy, resource-backed iteration, and then document that the caller must close it with try-with-resources (see Part 21).

## 2.2 Why Streams are Used

```
Problem: Process a list of 100,000 employees

Without Streams (Imperative):
  Step 1: Loop through all employees
  Step 2: Check salary > 50000 (if statement)
  Step 3: Create name string (string operation)
  Step 4: Add to temporary list
  Step 5: Sort the temporary list
  Step 6: Take first 10
  -> 15+ lines of code, 3 temporary variables, hard to parallelize

With Streams (Declarative):
  employees.stream()
      .filter(e -> e.getSalary() > 50000)
      .map(Employee::getName)
      .sorted()
      .limit(10)
      .collect(Collectors.toList());
  -> 6 lines, no temporary variables, trivially parallelizable
```

## 2.3 Internal vs External Iteration

```
EXTERNAL ITERATION (Traditional):
  You (the programmer) control the iteration:

  for (Employee emp : employees) {     // YOU iterate
      if (emp.getSalary() > 50000) {   // YOU filter
          names.add(emp.getName());     // YOU collect
      }
  }

INTERNAL ITERATION (Streams):
  The Stream API controls the iteration:

  employees.stream()                   // Stream iterates internally
      .filter(e -> e.getSalary() > 50000)  // Stream filters
      .map(Employee::getName)               // Stream maps
      .collect(Collectors.toList());        // Stream collects

  Why Internal Iteration is Better:
  [ok] Stream can optimize iteration order
  [ok] Stream can parallelize automatically
  [ok] Stream can short-circuit (stop early when result is found)
  [ok] Stream can fuse operations (filter + map in single pass)
```

## 2.4 Lazy Evaluation

### How Lazy Evaluation Works

```
Given this pipeline:
  List<String> result = names.stream()     // Source: ["Alice", "Bob", "Charlie", "David"]
      .filter(n -> n.length() > 3)          // Intermediate (LAZY)
      .map(String::toUpperCase)             // Intermediate (LAZY)
      .collect(Collectors.toList());         // Terminal (TRIGGERS execution)

Execution with Lazy Evaluation:
  "Alice"   -> filter(length > 3) -> YES -> map(toUpperCase) -> "ALICE" -> add to result
  "Bob"     -> filter(length > 3) -> NO  -> SKIP (map never called)
  "Charlie" -> filter(length > 3) -> YES -> map(toUpperCase) -> "CHARLIE" -> add to result
  "David"   -> filter(length > 3) -> YES -> map(toUpperCase) -> "DAVID" -> add to result

Key Insight:
  [ok] "Bob" was filtered out -- map() was NEVER called for "Bob"
  [ok] Each element is fully processed through the pipeline before the next element starts
  [ok] Without terminal operation, NOTHING executes
  [ok] This is called "loop fusion" -- multiple operations are combined into a single pass
```

### Demonstrating Laziness

```java
// This does NOTHING -- no terminal operation triggers execution
Stream<String> stream = names.stream()
    .filter(n -> {
        System.out.println("Filtering: " + n);  // Never printed!
        return n.length() > 3;
    })
    .map(n -> {
        System.out.println("Mapping: " + n);    // Never printed!
        return n.toUpperCase();
    });
// No output! Stream operations are lazy.

// NOW add terminal operation -- execution is triggered
List<String> result = stream.collect(Collectors.toList());
// Output:
//   Filtering: Alice
//   Mapping: Alice
//   Filtering: Bob         filtered out, map not called
//   Filtering: Charlie
//   Mapping: Charlie
//   Filtering: David
//   Mapping: David
```

> **Production Insight:** Laziness has a consequence that surprises many teams: **the library is allowed to skip calling your lambdas** when it can compute the result another way. Since Java 9, `list.stream().map(this::audit).count()` returns `list.size()` *without calling `audit`*, because the pipeline is `SIZED` and `map` does not change the count. Code that relied on side effects inside `map`/`peek` broke after JDK upgrades. Rule: **intermediate operations must be side-effect free**. Put the side effects in `forEach` or, better, outside the stream. See Part 17.3.

### Laziness and Deferred Exceptions

```java
Stream<Order> pending = orderRepository.findAll().stream()   // DB query runs HERE (eagerly)
    .filter(o -> o.getStatus() == Status.PENDING)            // nothing runs yet
    .map(this::enrich);                                      // nothing runs yet; enrich may throw

// ... 40 lines later, maybe in another method ...
List<Order> result = pending.toList();   // enrich() exceptions surface HERE, far from where the pipeline was built
```

> **Architect's Note:** Keep the pipeline definition and its terminal operation **in the same method**. A stream passed around half-built defers both execution and exceptions to a place that has no context for them, and the stack trace then points at the terminal operation, not at the business step.

## 2.5 Stream Pipeline Architecture

### Pipeline Structure

```
+------------------+      +------------------------+      +------------------+
|      SOURCE      | ---> |   INTERMEDIATE OPS     | ---> |   TERMINAL OP    |
|                  |      |   (0 or more, LAZY)    |      |   (exactly 1)    |
+------------------+      +------------------------+      +------------------+
|                  |      |                        |      |                  |
| Collection       |      | filter()               |      | collect()        |
| Array            |      | map()                  |      | forEach()        |
| I/O Channel      |      | flatMap()              |      | reduce()         |
| Generator        |      | sorted()               |      | count()          |
|                  |      | distinct()             |      | min() / max()    |
|                  |      | peek()                 |      | findFirst()      |
|                  |      | limit() / skip()       |      | anyMatch()       |
+------------------+      +------------------------+      +------------------+

RULES:
  1. A pipeline must have exactly ONE source
  2. A pipeline may have ZERO or MORE intermediate operations
  3. A pipeline must have exactly ONE terminal operation
  4. Intermediate operations return a new Stream (allowing chaining)
  5. Terminal operations produce a result or side effect (NOT a Stream)
  6. After a terminal operation, the stream is CONSUMED and cannot be reused
```

### Stream Reuse Error

```java
Stream<String> stream = names.stream().filter(n -> n.length() > 3);

// First terminal operation -- OK
List<String> result1 = stream.collect(Collectors.toList());

// Second terminal operation -- IllegalStateException!
// long count = stream.count();  // X Stream already consumed!

// Solution: Create a new stream
long count = names.stream().filter(n -> n.length() > 3).count();
```

```java
// Reusable pipeline DEFINITION: a Supplier<Stream<T>> creates a fresh stream on every call
Supplier<Stream<String>> longNames = () -> names.stream().filter(n -> n.length() > 3);

List<String> list = longNames.get().toList();
long total = longNames.get().count();
```

> **Architect's Note:** If you need *several results from one pass* (count + list + max), do not stream the source several times, especially when it is expensive (a file, a DB cursor, a remote page source). Use one collector that computes everything: `Collectors.teeing` (Java 12), `summarizingInt`, or a custom collector (Part 17.6). A `Supplier<Stream<T>>` re-reads the source on every call, which is fine for in-memory lists and wrong for I/O sources.

---


# Part 3: Stream Creation Methods

## 3.1 Collection.stream()

### Syntax & Explanation

Creates a sequential stream from any `Collection` (List, Set, Queue, etc.).

```java
List<String> names = Arrays.asList("Alice", "Bob", "Charlie");
Stream<String> stream = names.stream();
```

### Real-World Use Case

```java
// Processing a list of orders from database
List<Order> orders = orderRepository.findAll();

List<OrderDTO> activeOrders = orders.stream()
    .filter(order -> order.getStatus() == OrderStatus.ACTIVE)
    .map(order -> new OrderDTO(order.getId(), order.getAmount(), order.getCustomerName()))
    .sorted(Comparator.comparing(OrderDTO::getAmount).reversed())
    .collect(Collectors.toList());
```

> **Interview Tip:** `stream()` is the most commonly used stream creation method. It creates a sequential stream, meaning elements are processed one at a time in encounter order.

> **Architect's Note:** `orderRepository.findAll().stream().filter(...)` is the most common performance anti-pattern in Spring code. `findAll()` loads **every row** into the heap and the persistence context *before* the stream starts, so the filter saves nothing. Push the predicate into the query (derived query, `@Query`, Specification or Querydsl) and stream only the result: `orderRepository.findByStatus(OrderStatus.ACTIVE, pageable)`. Use `stream()` for in-memory shaping, not as a query language.

> **Production Insight:** Modifying the source collection while its stream runs (for example `list.stream().forEach(x -> list.remove(...))`) causes `ConcurrentModificationException` for `ArrayList`/`HashMap` sources, which are *fail-fast*. For concurrent collections (`ConcurrentHashMap`, `CopyOnWriteArrayList`) it silently gives a *weakly consistent* view. Neither is a design: collect first, then modify.

## 3.2 Collection.parallelStream()

### Syntax & Explanation

Creates a parallel stream that can process elements concurrently using the ForkJoinPool.

```java
List<String> names = Arrays.asList("Alice", "Bob", "Charlie");
Stream<String> parallelStream = names.parallelStream();
```

### Real-World Use Case

```java
// Processing large dataset -- CPU-intensive transformation
List<Report> monthlyReports = rawDataList.parallelStream()
    .filter(data -> data.getYear() == 2024)
    .map(data -> generateReport(data))    // CPU-intensive operation
    .collect(Collectors.toList());
```

> **Interview Discussion:** `parallelStream()` uses a shared `ForkJoinPool.commonPool()` by default. Be cautious: it can actually be SLOWER for small datasets or I/O-bound operations due to thread management overhead. The threshold is typically around 10,000+ elements with CPU-intensive operations.

> **Production Insight:** The common pool has `Runtime.availableProcessors() - 1` worker threads, and the calling thread also helps. In containers, `availableProcessors()` follows the cgroup CPU limit (JDK 10+, backported to 8u191). A pod limited to 2 CPUs therefore gets **one** common-pool worker for the entire JVM. You can change the size with `-Djava.util.concurrent.ForkJoinPool.common.parallelism=N`, but that changes behaviour JVM-wide, including for `CompletableFuture.*Async` calls that pass no executor. Size it deliberately, or keep parallel work off the common pool.

## 3.3 Stream.of()

### Syntax & Explanation

Creates a stream from explicitly listed elements.

```java
// Single element
Stream<String> single = Stream.of("Hello");

// Multiple elements
Stream<String> multiple = Stream.of("Alice", "Bob", "Charlie");

// From array
String[] arr = {"A", "B", "C"};
Stream<String> fromArray = Stream.of(arr);
```

### Real-World Use Case

```java
// Combining multiple configuration sources
Stream<String> configSources = Stream.of(
    "application.yml",
    "application-dev.yml",
    "application-local.yml"
);

List<Properties> configs = configSources
    .map(this::loadConfig)
    .filter(Objects::nonNull)
    .collect(Collectors.toList());
```

> **Interview Tip:** `Stream.of()` is useful for creating small, known streams. For empty streams, use `Stream.empty()`. For a single element, `Stream.of(element)` is preferred over creating a list.

## 3.4 Arrays.stream()

### Syntax & Explanation

Creates a stream from an array. Supports both object arrays and primitive arrays.

```java
// Object array
String[] names = {"Alice", "Bob", "Charlie"};
Stream<String> nameStream = Arrays.stream(names);

// Primitive array -- returns IntStream, LongStream, or DoubleStream
int[] numbers = {1, 2, 3, 4, 5};
IntStream intStream = Arrays.stream(numbers);

// Partial array (start inclusive, end exclusive)
IntStream partial = Arrays.stream(numbers, 1, 4);  // [2, 3, 4]
```

### Real-World Use Case

```java
// Processing CSV row data
String[] csvRow = line.split(",");
Map<String, String> rowMap = IntStream.range(0, headers.length)
    .boxed()
    .collect(Collectors.toMap(
        i -> headers[i].trim(),
        i -> i < csvRow.length ? csvRow[i].trim() : ""
    ));
```

> **Interview Discussion:** For primitive arrays, `Arrays.stream()` returns specialized streams (`IntStream`, `LongStream`, `DoubleStream`) which avoid autoboxing overhead and provide additional methods like `sum()`, `average()`.

> **Architect's Note:** The CSV example above is fine for trusted, simple data, but `line.split(",")` is **not a CSV parser**. It breaks on quoted fields (`"Smith, John"`), escaped quotes and embedded newlines, and `split` drops trailing empty strings unless you call `split(",", -1)`. For files from customers or partners, use a real parser (Apache Commons CSV, Jackson `CsvMapper`, OpenCSV) and stream its records. Also note that `Arrays.asList(array)` is a *fixed-size view* backed by the array (`add` throws, `set` writes through), while `Arrays.stream(array)` is a read-only pipeline.

## 3.5 Files.lines()

### Syntax & Explanation

Creates a stream of lines from a file. Each line becomes an element in the stream. The stream is lazy -- lines are read on demand.

```java
// Basic usage (must handle IOException)
try (Stream<String> lines = Files.lines(Paths.get("data.txt"))) {
    lines.filter(line -> !line.isEmpty())
         .map(String::trim)
         .forEach(System.out::println);
}

// With charset
try (Stream<String> lines = Files.lines(Paths.get("data.txt"), StandardCharsets.UTF_8)) {
    long count = lines.count();
}
```

### Real-World Use Case

```java
// Analyzing log files for error patterns
try (Stream<String> logLines = Files.lines(Paths.get("/var/log/app.log"))) {
    Map<String, Long> errorCounts = logLines
        .filter(line -> line.contains("ERROR"))
        .map(line -> line.substring(line.indexOf("ERROR") + 6).split(":")[0].trim())
        .collect(Collectors.groupingBy(
            Function.identity(),
            Collectors.counting()
        ));

    errorCounts.entrySet().stream()
        .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
        .limit(10)
        .forEach(e -> System.out.println(e.getKey() + ": " + e.getValue()));
}
```

> **Interview Tip:** Always use try-with-resources with `Files.lines()` because it opens a file handle. Forgetting to close can cause resource leaks. The stream is lazy, so the entire file is NOT loaded into memory.

> **Production Insight:** Three facts about `Files.lines` that matter in production. (1) It decodes as **UTF-8 by default**. A single invalid byte throws `UncheckedIOException` (wrapping `MalformedInputException`) **in the middle of the terminal operation**, not when the file is opened, so a `catch (IOException)` around `Files.lines(...)` alone does not catch it. (2) The same handle-leak rule applies to `Files.list`, `Files.walk` and `Files.find`. A scheduled job that forgets try-with-resources ends in `Too many open files` after a few days (Part 23.5). (3) Since JDK 9 the stream splits well for parallel processing with UTF-8 / ISO-8859-1 / US-ASCII, because it uses a memory-mapped spliterator. Before JDK 9 it split poorly.

## 3.6 Stream.generate()

### Syntax & Explanation

Creates an infinite stream by repeatedly invoking a `Supplier`. Must be limited with `limit()` to avoid infinite processing.

```java
// Generate infinite stream of random numbers
Stream<Double> randoms = Stream.generate(Math::random);

// Always use limit() with generate()
List<Double> fiveRandoms = Stream.generate(Math::random)
    .limit(5)
    .collect(Collectors.toList());

// Generate UUIDs
List<String> uuids = Stream.generate(() -> UUID.randomUUID().toString())
    .limit(100)
    .collect(Collectors.toList());
```

### Real-World Use Case

```java
// Generating test data for load testing
List<Employee> testEmployees = Stream.generate(() -> new Employee(
        "Emp-" + ThreadLocalRandom.current().nextInt(10000),
        departments[ThreadLocalRandom.current().nextInt(departments.length)],
        30000 + ThreadLocalRandom.current().nextInt(70000)
    ))
    .limit(10000)
    .collect(Collectors.toList());
```

> **Interview Discussion:** `Stream.generate()` creates an **unordered** infinite stream. It has no concept of previous elements. For ordered sequences, use `Stream.iterate()`.

## 3.7 Stream.iterate()

### Syntax & Explanation

Creates an infinite ordered stream by iteratively applying a function to a seed value.

```java
// Java 8: Two-argument iterate (infinite, must limit)
Stream<Integer> powers = Stream.iterate(1, n -> n * 2);
// 1, 2, 4, 8, 16, 32, ...

List<Integer> firstTen = Stream.iterate(1, n -> n * 2)
    .limit(10)
    .collect(Collectors.toList());

// Java 9+: Three-argument iterate (with predicate -- like a for loop)
Stream<Integer> range = Stream.iterate(1, n -> n <= 100, n -> n + 1);
// Equivalent to: for (int n = 1; n <= 100; n++)
```

### Real-World Use Case

```java
// Generating date ranges for a report
List<LocalDate> last30Days = Stream.iterate(
        LocalDate.now(),
        date -> date.isAfter(LocalDate.now().minusDays(30)),
        date -> date.minusDays(1)
    )
    .collect(Collectors.toList());

// Fibonacci sequence
Stream.iterate(new long[]{0, 1}, f -> new long[]{f[1], f[0] + f[1]})
    .limit(20)
    .map(f -> f[0])
    .forEach(System.out::println);
```

> **Interview Tip:** `Stream.iterate()` differs from `Stream.generate()` in that each element depends on the previous one. The Java 9 version with a predicate replaces many `for` loop patterns.

> **Architect's Note:** The date-range example above calls `LocalDate.now()` **on every predicate evaluation**. Around midnight, the boundary can move halfway through the pipeline, and the code cannot be tested deterministically. Capture "today" once from an injected `Clock`, or use `LocalDate.datesUntil` (Java 9):
>
> ```java
> LocalDate today = LocalDate.now(clock);                          // one consistent "now", testable
> List<LocalDate> last30Days = today.minusDays(29).datesUntil(today.plusDays(1)).toList();
> ```
>
> Also: `Stream.generate` and the 2-argument `iterate` are infinite. Put a bounding operation (`limit`, `takeWhile`) **immediately after the source**. A `sorted()` or `collect()` placed before the bound never terminates and ends in `OutOfMemoryError`.

### Stream Creation Summary Table

| Method | Source | Finite/Infinite | Returns | Use Case |
|---|---|---|---|---|
| `collection.stream()` | Collection | Finite | `Stream<T>` | Most common -- process lists/sets |
| `collection.parallelStream()` | Collection | Finite | `Stream<T>` | Large datasets, CPU-bound work |
| `Stream.of(...)` | Explicit values | Finite | `Stream<T>` | Small, known element sets |
| `Arrays.stream(arr)` | Array | Finite | `Stream<T>` / `IntStream` | Process arrays |
| `Files.lines(path)` | File | Finite | `Stream<String>` | File processing, log analysis |
| `Stream.generate(supplier)` | Supplier function | Infinite | `Stream<T>` | Random data, test data generation |
| `Stream.iterate(seed, fn)` | Seed + unary operator | Infinite | `Stream<T>` | Sequences, ranges, progressions |

### Production Properties of Stream Sources

| Source | Must close? | Splits well for parallel? | Production caveat |
|---|---|---|---|
| `ArrayList` / arrays / `List.of` | No | Yes (SIZED, SUBSIZED) | None. This is the best source |
| `HashSet` / `HashMap` views | No | Reasonably | No encounter order: `findFirst`/`limit` are arbitrary |
| `LinkedList`, `Iterator`-based | No | Poorly | Parallel gains are rare |
| `Files.lines` / `list` / `walk` / `find` | **Yes** | `lines`: yes (JDK 9+, common charsets) | File-handle leaks; decoding errors surface mid-stream |
| `BufferedReader.lines()` | Close the **reader** | Poorly | Closing the stream does not close the reader |
| Spring Data `Stream<T>`, `JdbcTemplate.queryForStream` | **Yes** | No (keep sequential) | Needs an open transaction; holds a pooled connection |
| `Stream.generate` / 2-arg `iterate` | No | Poorly | Infinite: bound it immediately |
| `Pattern.splitAsStream`, `String.lines()` (11) | No | Moderately | Cheaper than `split` + `Arrays.stream` for big text |

> **Architect's Note:** If you write a method that **returns** a stream backed by a resource, register the cleanup with `onClose(...)` and state in the Javadoc that callers must use try-with-resources. Otherwise prefer returning a materialized `List` (see Part 21.4).

---

# Part 4: All Intermediate Stream Operations

> **Key Rule:** Intermediate operations are LAZY -- they are not executed until a terminal operation is invoked. They always return a new `Stream`, allowing method chaining.

## 4.1 map()

### What It Does

Transforms each element in the stream by applying a function. The function takes one element and returns one transformed element. The stream size remains the same.

### Method Signature

```java
<R> Stream<R> map(Function<? super T, ? extends R> mapper)
```

### When to Use

- Converting objects from one type to another (Entity -> DTO)
- Extracting a field from objects (Employee -> name)
- Applying a transformation to each element

### When NOT to Use

- When the mapping function returns a collection and you want to flatten it (use `flatMap()`)
- When you just need side effects without transformation (use `forEach()`)

### Time Complexity

O(n) -- applies the function once per element.

### Real-World Example

```java
// Entity to DTO conversion in a REST API service layer
public List<EmployeeDTO> getAllEmployees() {
    return employeeRepository.findAll().stream()
        .map(entity -> new EmployeeDTO(
            entity.getId(),
            entity.getFirstName() + " " + entity.getLastName(),
            entity.getDepartment().getName(),
            entity.getSalary()
        ))
        .collect(Collectors.toList());
}
```

### Code Example

```java
// Transform strings to their lengths
List<Integer> lengths = List.of("Java", "Stream", "API").stream()
    .map(String::length)
    .collect(Collectors.toList());
// Output: [4, 6, 3]

// Convert to uppercase
List<String> upper = List.of("hello", "world").stream()
    .map(String::toUpperCase)
    .collect(Collectors.toList());
// Output: ["HELLO", "WORLD"]
```

> **Interview Question:** *What is the difference between `map()` and `flatMap()`?*
> `map()` performs a one-to-one transformation (each element maps to exactly one result). `flatMap()` performs a one-to-many transformation and flattens the results (each element can map to zero or more results, and the resulting streams are merged into one).

> **Architect's Note:** The entity-to-DTO example above calls `entity.getDepartment().getName()`. If `department` is a lazy JPA association, this runs **one SQL query per employee** (the N+1 problem) inside an innocent-looking `map`. It throws `LazyInitializationException` outside a transaction when `open-in-view` is disabled. Load what the mapping needs with a fetch join or `@EntityGraph`, or use a DTO projection query. Keep mapping functions **pure**: no repository calls, no HTTP calls, no lazy loading (see Part 21.3).

---

## 4.2 flatMap()

### What It Does

Transforms each element into a stream of elements, then **flattens** all the resulting streams into a single stream. Used when each element maps to multiple elements.

### Method Signature

```java
<R> Stream<R> flatMap(Function<? super T, ? extends Stream<? extends R>> mapper)
```

### When to Use

- Flattening nested collections (List of Lists -> single List)
- When `map()` would produce `Stream<Stream<T>>` and you want `Stream<T>`
- Processing nested data structures

### When NOT to Use

- Simple one-to-one transformations (use `map()`)
- When you don't need to flatten (use `map()`)

### Time Complexity

O(n - m) where n is the number of elements and m is the average size of each sub-stream.

### Real-World Example

```java
// Flatten orders from multiple customers
List<Order> allOrders = customers.stream()
    .flatMap(customer -> customer.getOrders().stream())
    .collect(Collectors.toList());

// Extract all tags from blog posts
List<String> allTags = blogPosts.stream()
    .flatMap(post -> post.getTags().stream())
    .distinct()
    .sorted()
    .collect(Collectors.toList());
```

### Code Example

```java
// Flatten nested lists
List<List<Integer>> nested = List.of(
    List.of(1, 2, 3),
    List.of(4, 5),
    List.of(6, 7, 8, 9)
);

List<Integer> flat = nested.stream()
    .flatMap(Collection::stream)
    .collect(Collectors.toList());
// Output: [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Split sentences into words
List<String> sentences = List.of("Hello World", "Java Streams");
List<String> words = sentences.stream()
    .flatMap(sentence -> Arrays.stream(sentence.split(" ")))
    .collect(Collectors.toList());
// Output: ["Hello", "World", "Java", "Streams"]
```

### Visual: map() vs flatMap()

```
map() -- One-to-One:
  [A, B, C]  ->  map(x -> transform(x))  ->  [A', B', C']
  Size stays the same

flatMap() -- One-to-Many (then flatten):
  [A, B]  ->  flatMap(x -> Stream.of(x1, x2))  ->  [A1, A2, B1, B2]
  Size may change

Example:
  map:     ["Hello World", "Java"]  -> map(s -> s.split(" "))    -> [["Hello","World"], ["Java"]]
           Result: Stream<String[]>   NOT what we want!

  flatMap: ["Hello World", "Java"]  -> flatMap(s -> Arrays.stream(s.split(" ")))
           -> ["Hello", "World", "Java"]
           Result: Stream<String>   Flattened! [ok]
```

> **Interview Question:** *Can you explain a scenario where using `map()` would be incorrect and you must use `flatMap()`?*
> When each element maps to a collection. E.g., getting all line items from a list of orders. `map()` would give `Stream<List<LineItem>>`, but `flatMap()` gives `Stream<LineItem>`.

> **Production Insight:** `flatMap` creates one `Stream` object per element. For a small fan-out (0-3 children) over millions of elements, Java 16's `mapMulti` avoids that allocation (Part 22.2). Two more facts: `flatMap` **closes each inner stream** after consuming it, which makes `flatMap(Files::lines)` safe for the inner files. And on **Java 8 only**, `flatMap` ignores short-circuiting: `flatMap(x -> hugeOrInfiniteStream).findFirst()` pushes the whole inner stream (fixed in JDK 10).

---

## 4.3 filter()

### What It Does

Returns a stream containing only the elements that match a given predicate. Elements for which the predicate returns `false` are excluded.

### Method Signature

```java
Stream<T> filter(Predicate<? super T> predicate)
```

### When to Use

- Removing unwanted elements from a dataset
- Applying business rules to exclude records
- Searching for elements matching criteria

### When NOT to Use

- When you need the index of elements (use a traditional loop)
- When filtering logic has side effects (violates functional principles)

### Time Complexity

O(n) -- predicate is evaluated once per element.

### Real-World Example

```java
// Filter active premium customers with outstanding balance
List<Customer> targetCustomers = customerRepository.findAll().stream()
    .filter(Customer::isActive)
    .filter(c -> c.getMembershipType() == MembershipType.PREMIUM)
    .filter(c -> c.getOutstandingBalance().compareTo(BigDecimal.ZERO) > 0)
    .sorted(Comparator.comparing(Customer::getOutstandingBalance).reversed())
    .collect(Collectors.toList());
```

### Code Example

```java
// Filter even numbers
List<Integer> evens = List.of(1, 2, 3, 4, 5, 6).stream()
    .filter(n -> n % 2 == 0)
    .collect(Collectors.toList());
// Output: [2, 4, 6]

// Filter non-null and non-empty strings
List<String> valid = Arrays.asList("Hello", null, "", "World", null).stream()
    .filter(Objects::nonNull)
    .filter(s -> !s.isEmpty())
    .collect(Collectors.toList());
// Output: ["Hello", "World"]

// Chaining multiple filters vs single complex filter
// Option 1: Multiple filters (more readable)
stream.filter(e -> e.getSalary() > 50000)
      .filter(e -> e.getAge() > 25)
      .filter(e -> "IT".equals(e.getDepartment()));

// Option 2: Single combined filter (slightly more performant)
stream.filter(e -> e.getSalary() > 50000 && e.getAge() > 25 && "IT".equals(e.getDepartment()));
```

> **Interview Question:** *Is it better to use multiple `filter()` calls or one combined `filter()`?*
> Multiple filters are more readable and maintainable. A single filter avoids creating intermediate stream objects. For most cases, readability wins. The JVM's loop fusion optimization minimizes the performance difference.

> **Architect's Note:** The filter performance problem that actually shows up in production is **accidental O(n x m)**, not the number of `filter` calls:
>
> ```java
> // X List.contains inside filter: 100k orders x 50k blocked ids = 5 billion comparisons
> orders.stream().filter(o -> blockedCustomerIds.contains(o.customerId()))...
>
> // [ok] Build a HashSet once: O(n + m)
> Set<Long> blocked = new HashSet<>(blockedCustomerIds);
> orders.stream().filter(o -> blocked.contains(o.customerId()))...
> ```
>
> Also order filters by **cost and selectivity**: put the cheap, highly selective predicate first, and the expensive one (regex, crypto, remote lookup) last.

---

## 4.4 distinct()

### What It Does

Returns a stream with duplicate elements removed. Uses `equals()` and `hashCode()` to determine uniqueness.

### Method Signature

```java
Stream<T> distinct()
```

### When to Use

- Removing duplicate entries from data
- Getting unique values from a collection

### When NOT to Use

- When objects don't properly implement `equals()` and `hashCode()`
- When you need to control which duplicate is kept (use `Collectors.toMap()` with merge function)

### Time Complexity

O(n) on average -- uses a `LinkedHashSet` internally.

### Code Example

```java
// Remove duplicate integers
List<Integer> unique = List.of(1, 2, 2, 3, 3, 3, 4).stream()
    .distinct()
    .collect(Collectors.toList());
// Output: [1, 2, 3, 4]

// Get unique departments
List<String> departments = employees.stream()
    .map(Employee::getDepartment)
    .distinct()
    .sorted()
    .collect(Collectors.toList());
```

> **Interview Question:** *What happens if you call `distinct()` on objects that don't override `equals()` and `hashCode()`?*
> It uses the default `Object.equals()` which compares references (memory addresses). Two different objects with the same field values will NOT be considered duplicates. Always override `equals()` and `hashCode()` for custom objects used with `distinct()`.

> **Architect's Note:** `distinct()` keeps every element it has seen in an internal set: its memory is O(number of distinct elements). On an unbounded or very large stream this is a slow memory leak. To deduplicate **by key** (for example the latest event per order id), do not write a stateful `filter` with a shared `Set`, which breaks in parallel and goes stale if reused. Express the rule as a collector:
>
> ```java
> Collection<Event> latestPerOrder = events.stream()
>     .collect(Collectors.toMap(Event::orderId, Function.identity(),
>              BinaryOperator.maxBy(Comparator.comparing(Event::occurredAt)),
>              LinkedHashMap::new))
>     .values();
> ```
>
> For JPA entities, `equals`/`hashCode` based on a generated id behave badly before persist (the id is null). Deduplicate entities by business key, not with `distinct()`.

---

## 4.5 sorted()

### What It Does

Returns a stream with elements sorted. Can use natural ordering or a custom `Comparator`.

### Method Signature

```java
Stream<T> sorted()                          // Natural ordering (Comparable)
Stream<T> sorted(Comparator<? super T> comparator)  // Custom ordering
```

### When to Use

- Ordering results before returning to the client
- Finding top-N elements (combine with `limit()`)
- Preparing data for display

### When NOT to Use

- On infinite streams (will never terminate!)
- When order doesn't matter (unnecessary processing)
- On parallel streams with large datasets (sorting requires synchronization)

### Time Complexity

O(n log n) -- uses a modified merge sort internally.

### Code Example

```java
// Natural ordering
List<String> sorted = List.of("Charlie", "Alice", "Bob").stream()
    .sorted()
    .collect(Collectors.toList());
// Output: [Alice, Bob, Charlie]

// Custom comparator -- sort by salary descending
List<Employee> topPaid = employees.stream()
    .sorted(Comparator.comparing(Employee::getSalary).reversed())
    .limit(5)
    .collect(Collectors.toList());

// Multi-field sorting
List<Employee> sorted = employees.stream()
    .sorted(Comparator.comparing(Employee::getDepartment)
            .thenComparing(Employee::getSalary).reversed()
            .thenComparing(Employee::getName))
    .collect(Collectors.toList());
```

> **Interview Question:** *Can you sort a stream of custom objects without implementing Comparable?*
> Yes, by passing a Comparator to `sorted()`. E.g., `stream.sorted(Comparator.comparing(Employee::getSalary))`. If you use `sorted()` without arguments on objects that don't implement Comparable, you'll get a `ClassCastException`.

> **Architect's Note (watch the `reversed()` placement):** In the multi-field example above, `.thenComparing(Employee::getSalary).reversed()` reverses the **whole comparator built so far**, so departments also come out in descending order. That is rarely what was intended. Reverse only the key that should be descending:
>
> ```java
> Comparator.comparing(Employee::getDepartment)
>           .thenComparing(Employee::getSalary, Comparator.reverseOrder())   // only salary descending
>           .thenComparing(Employee::getName);
> ```
>
> Two more facts. `sorted()` is a **full barrier**: it buffers every element (O(n) memory) before emitting the first one, so `sorted().limit(10)` over a million rows sorts a million rows. Use a bounded-heap collector (Part 17.6) or `ORDER BY ... LIMIT` in SQL. And for ordered streams `sorted()` is **stable**: equal elements keep their encounter order, which allows multi-pass sorting.

---

## 4.6 peek()

### What It Does

Performs an action on each element as it passes through the pipeline, **without modifying the stream**. Primarily used for debugging.

### Method Signature

```java
Stream<T> peek(Consumer<? super T> action)
```

### When to Use

- Debugging stream pipelines (logging element values)
- Adding diagnostic logging in production (sparingly)

### When NOT to Use

- As a replacement for `forEach()` (it's an intermediate operation, not terminal)
- To modify elements (violates the functional contract)
- In production code for business logic (side effects in a pipeline make code harder to reason about)

### Code Example

```java
// Debugging: see what passes through each stage
List<String> result = List.of("one", "two", "three", "four").stream()
    .filter(s -> s.length() > 3)
    .peek(s -> System.out.println("After filter: " + s))
    .map(String::toUpperCase)
    .peek(s -> System.out.println("After map: " + s))
    .collect(Collectors.toList());

// Output:
//   After filter: three
//   After map: THREE
//   After filter: four
//   After map: FOUR
```

> **Interview Question:** *Is `peek()` guaranteed to execute?*
> No! Because streams are lazy, if the terminal operation doesn't consume all elements (e.g., `findFirst()`), `peek()` won't be called for unconsumed elements. Also, the JVM may optimize away `peek()` calls in some scenarios.

> **Production Insight:** More precisely, it is the **stream library**, not the JIT, that skips `peek`. Since Java 9, `list.stream().peek(x -> counter.increment()).count()` never calls the `peek` action, because `count()` can use the known size. Teams that used `peek` to increment Micrometer counters or write audit records saw their metrics drop to zero after a JDK upgrade. `peek` is for debugging only. Do metrics and auditing explicitly.

---

## 4.7 limit()

### What It Does

Returns a stream containing at most the first `n` elements. If the stream has fewer than `n` elements, all elements are returned.

### Method Signature

```java
Stream<T> limit(long maxSize)
```

### When to Use

- Implementing pagination
- Getting top N results
- Truncating infinite streams

### When NOT to Use

- When you need elements from the middle or end (combine with `skip()`)

### Time Complexity

O(n) in the worst case, but short-circuits -- stops processing after `n` elements.

### Code Example

```java
// Get top 3 highest-paid employees
List<Employee> top3 = employees.stream()
    .sorted(Comparator.comparing(Employee::getSalary).reversed())
    .limit(3)
    .collect(Collectors.toList());

// Truncate infinite stream
List<Integer> first10Squares = Stream.iterate(1, n -> n + 1)
    .map(n -> n * n)
    .limit(10)
    .collect(Collectors.toList());
// Output: [1, 4, 9, 16, 25, 36, 49, 64, 81, 100]
```

---

## 4.8 skip()

### What It Does

Returns a stream that skips the first `n` elements. If the stream has fewer than `n` elements, an empty stream is returned.

### Method Signature

```java
Stream<T> skip(long n)
```

### When to Use

- Implementing pagination (combine with `limit()`)
- Skipping header rows in file processing

### When NOT to Use

- With unordered parallel streams (elements skipped are unpredictable)

### Code Example

```java
// Pagination: Page 3, 10 items per page
int page = 3, size = 10;
List<Employee> page3 = employees.stream()
    .skip((long)(page - 1) * size)  // Skip first 20
    .limit(size)                     // Take next 10
    .collect(Collectors.toList());

// Skip header row in CSV processing
try (Stream<String> lines = Files.lines(Paths.get("data.csv"))) {
    List<String[]> data = lines
        .skip(1)  // Skip header row
        .map(line -> line.split(","))
        .collect(Collectors.toList());
}
```

> **Architect's Note:** `skip` + `limit` pagination is correct only for data that is **already in memory**. It is wrong for paging through a database: you load all N rows to show 10, and page 500 costs as much as loading the whole table. Page in the query instead: `Pageable` for small offsets, **keyset pagination** (`WHERE id > :lastId ORDER BY id LIMIT :n`) for deep paging and exports. In parallel streams, `skip` and `limit` on ordered sources are expensive because they must respect encounter order. Call `.unordered()` if any N elements will do.

### Intermediate Operations Summary Table

| Operation | Purpose | Returns | Stateful? | Short-circuits? |
|---|---|---|---|---|
| `map()` | Transform elements | `Stream<R>` | No | No |
| `flatMap()` | Transform & flatten | `Stream<R>` | No | No |
| `filter()` | Keep matching elements | `Stream<T>` | No | No |
| `distinct()` | Remove duplicates | `Stream<T>` | Yes | No |
| `sorted()` | Sort elements | `Stream<T>` | Yes | No |
| `peek()` | Debug/inspect | `Stream<T>` | No | No |
| `limit()` | Truncate stream | `Stream<T>` | Yes | Yes |
| `skip()` | Skip first N | `Stream<T>` | Yes | No |

> **Stateful** operations need to see all elements before producing output (like sorting requires all elements). **Stateless** operations process each element independently.

---

# Part 5: All Terminal Stream Operations

> **Key Rule:** Terminal operations trigger the execution of the entire stream pipeline. After a terminal operation, the stream is consumed and cannot be reused.

## 5.1 forEach()

### Syntax & How It Works

```java
void forEach(Consumer<? super T> action)
```

Performs an action on each element. It does NOT return a value. **Order is not guaranteed** in parallel streams.

### Use Cases

```java
// Print all elements
employees.stream()
    .forEach(e -> System.out.println(e.getName()));

// Using method reference
employees.stream().forEach(System.out::println);

// Sending notifications to each user
activeUsers.stream()
    .filter(User::isSubscribed)
    .forEach(user -> notificationService.send(user, message));
```

### Performance Notes

- `forEach()` is a terminal operation -- it triggers pipeline execution
- For parallel streams, use `forEachOrdered()` if order matters
- Avoid using `forEach()` to add elements to external collections (use `collect()` instead)

### forEachOrdered() for Parallel Streams

```java
// forEach on parallel stream -- order NOT guaranteed
List.of(1, 2, 3, 4, 5).parallelStream()
    .forEach(System.out::print);       // Output: 35214 (random order)

// forEachOrdered on parallel stream -- order IS guaranteed
List.of(1, 2, 3, 4, 5).parallelStream()
    .forEachOrdered(System.out::print); // Output: 12345 (encounter order)
```

> **Architect's Note:** `forEach` with I/O inside is where streams meet transactions and remote systems, and where most production surprises happen:
>
> ```java
> // X One INSERT per element (no JDBC batching), plus one email per user INSIDE the transaction
> @Transactional
> public void onboard(List<NewUser> users) {
>     users.stream().map(User::from).forEach(u -> {
>         userRepository.save(u);
>         emailService.sendWelcome(u);   // sent even if the transaction later rolls back
>     });
> }
>
> // [ok] Batch the writes, then publish an event that is delivered only after commit
> @Transactional
> public void onboard(List<NewUser> users) {
>     List<User> saved = userRepository.saveAll(users.stream().map(User::from).toList());
>     saved.forEach(u -> events.publishEvent(new UserRegistered(u.getId())));
> }
>
> @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
> void sendWelcome(UserRegistered e) { emailService.sendWelcome(e.userId()); }
> ```
>
> (`saveAll` only becomes real JDBC batching with `hibernate.jdbc.batch_size` set and a non-`IDENTITY` id generator.)

## 5.2 collect()

### Syntax & How It Works

```java
<R, A> R collect(Collector<? super T, A, R> collector)
<R> R collect(Supplier<R> supplier, BiConsumer<R, ? super T> accumulator, BiConsumer<R, R> combiner)
```

The most versatile terminal operation. Transforms stream elements into a different form -- typically a collection, string, or aggregated value. Uses the **Mutable Reduction** pattern.

### Use Cases

```java
// Collect to List
List<String> names = stream.collect(Collectors.toList());

// Collect to Set (removes duplicates)
Set<String> uniqueNames = stream.collect(Collectors.toSet());

// Collect to Map
Map<Long, String> idToName = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Employee::getName));

// Collect to String
String csv = names.stream().collect(Collectors.joining(", "));
```

> See **Part 6: Collectors Deep Dive** for comprehensive `collect()` patterns.

## 5.3 reduce()

### Syntax & How It Works

```java
// Variant 1: With identity
T reduce(T identity, BinaryOperator<T> accumulator)

// Variant 2: Without identity (returns Optional)
Optional<T> reduce(BinaryOperator<T> accumulator)

// Variant 3: With identity, accumulator, and combiner (for parallel)
<U> U reduce(U identity, BiFunction<U, ? super T, U> accumulator, BinaryOperator<U> combiner)
```

Combines all elements into a single result by repeatedly applying a binary operation.

### How It Works Internally

```
reduce(0, (a, b) -> a + b)  on  [1, 2, 3, 4]

Step 1: result = 0 (identity)
Step 2: result = 0 + 1 = 1
Step 3: result = 1 + 2 = 3
Step 4: result = 3 + 3 = 6
Step 5: result = 6 + 4 = 10
Final:  10
```

### Use Cases

```java
// Sum of numbers
int sum = List.of(1, 2, 3, 4, 5).stream()
    .reduce(0, Integer::sum);           // 15

// Without identity -- returns Optional (handles empty stream)
Optional<Integer> sum = List.of(1, 2, 3).stream()
    .reduce(Integer::sum);              // Optional[6]

// Find maximum salary
Optional<Integer> maxSalary = employees.stream()
    .map(Employee::getSalary)
    .reduce(Integer::max);

// Concatenate strings
String combined = List.of("Hello", " ", "World").stream()
    .reduce("", String::concat);        // "Hello World"

// Complex reduction: Total revenue
BigDecimal totalRevenue = orders.stream()
    .map(Order::getAmount)
    .reduce(BigDecimal.ZERO, BigDecimal::add);
```

> **Interview Question:** *Difference between `reduce()` and `collect()`?*
> `reduce()` produces an **immutable** result by combining elements (good for sum, min, max, string concat). `collect()` produces a **mutable** result container (good for building collections, StringBuilder). Use `collect()` for mutable reductions (lists, maps) and `reduce()` for value computations.

> **Architect's Note:** `reduce(identity, op)` has two contracts that sequential tests never check: the identity must be **neutral** (`identity op x == x`) and the operator must be **associative**. In a parallel stream the identity is applied once *per split*. `reduce(BigDecimal.TEN, BigDecimal::add)` adds 10 several times, depending on core count (Part 23.8). Also avoid `reduce("", String::concat)` on large inputs: it is O(n^2) because each step copies the string. Use `Collectors.joining()`. And never reduce money as `double`. Use `BigDecimal` with `BigDecimal.ZERO` as the identity, or `long` amounts in minor units (cents or paise).

## 5.4 count()

### Syntax & How It Works

```java
long count()
```

Returns the number of elements in the stream. This is a terminal operation.

```java
long total = employees.stream().count();

long activeCount = employees.stream()
    .filter(Employee::isActive)
    .count();

// Counting unique departments
long deptCount = employees.stream()
    .map(Employee::getDepartment)
    .distinct()
    .count();
```

### Performance Notes

For simple counts on collections, `collection.size()` is O(1) and more efficient than `stream().count()`.

## 5.5 min() and max()

### Syntax & How It Works

```java
Optional<T> min(Comparator<? super T> comparator)
Optional<T> max(Comparator<? super T> comparator)
```

Returns the minimum or maximum element according to the provided comparator. Returns `Optional.empty()` if the stream is empty.

```java
// Find youngest employee
Optional<Employee> youngest = employees.stream()
    .min(Comparator.comparing(Employee::getAge));

// Find highest salary
Optional<Integer> maxSalary = employees.stream()
    .map(Employee::getSalary)
    .max(Comparator.naturalOrder());

// Find longest string
Optional<String> longest = List.of("Java", "Streams", "API").stream()
    .max(Comparator.comparingInt(String::length));
// Output: Optional[Streams]
```

## 5.6 findFirst() and findAny()

### Syntax & How It Works

```java
Optional<T> findFirst()   // Returns first element in encounter order
Optional<T> findAny()     // Returns any element (optimized for parallel)
```

Both are **short-circuiting** terminal operations -- they don't need to process the entire stream.

```java
// Find first employee with salary > 100000
Optional<Employee> first = employees.stream()
    .filter(e -> e.getSalary() > 100000)
    .findFirst();

// findAny is better for parallel streams
Optional<Employee> any = employees.parallelStream()
    .filter(e -> e.getSalary() > 100000)
    .findAny();

// Using with orElse
String name = employees.stream()
    .filter(e -> e.getDepartment().equals("Engineering"))
    .map(Employee::getName)
    .findFirst()
    .orElse("Not Found");
```

> **Interview Question:** *When would you use `findAny()` over `findFirst()`?*
> In parallel streams, `findFirst()` is constrained to return the first element in encounter order, which reduces parallelism. `findAny()` can return whichever element is found first by any thread, providing better parallel performance. In sequential streams, both behave identically.

> **Production Insight:** "First" is only meaningful if the source has an encounter order. `hashSet.stream().filter(...).findFirst()` returns *some* element, and which one can change between JDK versions, when the set's capacity or insertion history differs, or even between JVM runs when the elements use identity-based `hashCode()` (enums, classes that do not override `hashCode`). If the business meaning is "the earliest" or "the highest priority", say so with `min(comparator)` / `max(comparator)` instead of relying on iteration order.

## 5.7 anyMatch(), allMatch(), noneMatch()

### Syntax & How It Works

```java
boolean anyMatch(Predicate<? super T> predicate)   // true if ANY element matches
boolean allMatch(Predicate<? super T> predicate)    // true if ALL elements match
boolean noneMatch(Predicate<? super T> predicate)   // true if NO elements match
```

All three are **short-circuiting** -- they return as soon as the answer is determined.

```java
List<Integer> numbers = List.of(1, 2, 3, 4, 5);

boolean hasEven = numbers.stream().anyMatch(n -> n % 2 == 0);     // true
boolean allPositive = numbers.stream().allMatch(n -> n > 0);       // true
boolean noneNegative = numbers.stream().noneMatch(n -> n < 0);     // true

// Real-world: Check if any order is overdue
boolean hasOverdue = orders.stream()
    .anyMatch(order -> order.getDueDate().isBefore(LocalDate.now())
                    && order.getStatus() != OrderStatus.COMPLETED);

// Check if all employees have valid email
boolean allValid = employees.stream()
    .allMatch(e -> e.getEmail() != null && e.getEmail().contains("@"));
```

### Short-Circuit Behavior

```
anyMatch: stops at FIRST true  -> [false, false, TRUE, ...] -> stops at 3rd element
allMatch: stops at FIRST false -> [true, true, FALSE, ...] -> stops at 3rd element  
noneMatch: stops at FIRST true -> [false, false, TRUE, ...] -> stops at 3rd element
```

> **Architect's Note (vacuous truth):** On an **empty** stream, `allMatch` returns `true` and `noneMatch` returns `true`. Security and validation code gets this wrong in production:
>
> ```java
> // X If the endpoint's required-permission config is missing (empty set), this returns TRUE -> access granted
> boolean allowed = requiredPermissions.stream().allMatch(user.permissions()::contains);
> boolean allApproved = approvals.stream().allMatch(Approval::isApproved);                // no approvals yet -> true
>
> // [ok] Make the empty case explicit
> boolean allApproved = !approvals.isEmpty() && approvals.stream().allMatch(Approval::isApproved);
> ```
>
> For each `allMatch` in a security, approval or validation path, ask in code review: *"what should an empty input mean here?"*

## 5.8 toArray()

### Syntax & How It Works

```java
Object[] toArray()                              // Returns Object[]
<A> A[] toArray(IntFunction<A[]> generator)     // Returns typed array
```

Converts stream elements to an array.

```java
// To Object array
Object[] arr = List.of("A", "B", "C").stream().toArray();

// To typed array (preferred)
String[] names = employees.stream()
    .map(Employee::getName)
    .toArray(String[]::new);

// To int array
int[] numbers = IntStream.rangeClosed(1, 10).toArray();
```

### Terminal Operations Summary Table

| Operation | Returns | Short-Circuit? | Purpose |
|---|---|---|---|
| `forEach()` | `void` | No | Side effects (print, send, save) |
| `collect()` | `R` | No | Accumulate into collection/result |
| `reduce()` | `T` / `Optional<T>` | No | Combine elements into single value |
| `count()` | `long` | No | Count elements |
| `min()` | `Optional<T>` | No | Find minimum element |
| `max()` | `Optional<T>` | No | Find maximum element |
| `findFirst()` | `Optional<T>` | Yes | Find first matching element |
| `findAny()` | `Optional<T>` | Yes | Find any matching element |
| `anyMatch()` | `boolean` | Yes | Check if any element matches |
| `allMatch()` | `boolean` | Yes | Check if all elements match |
| `noneMatch()` | `boolean` | Yes | Check if no elements match |
| `toArray()` | `T[]` | No | Convert to array |

---


# Part 6: Collectors Deep Dive

## 6.1 Collectors.toList()

Collects stream elements into a `List`. The most commonly used collector.

```java
List<String> names = employees.stream()
    .map(Employee::getName)
    .collect(Collectors.toList());

// Java 16+: Shorthand using Stream.toList() -- returns unmodifiable list
List<String> names = employees.stream()
    .map(Employee::getName)
    .toList();
```

> **Architect's Note:** These two are **not** interchangeable. `Collectors.toList()` makes no guarantee about mutability (in practice it returns an `ArrayList`), while `Stream.toList()` returns an **unmodifiable** list. Code that later calls `add`, `sort` or `removeIf` on the result throws `UnsupportedOperationException` after a "harmless" migration (Part 23.7). Pick by intent: `.toList()` by default, `Collectors.toCollection(ArrayList::new)` when the caller will mutate, `Collectors.toUnmodifiableList()` when nulls must be rejected. See Part 22.2.

## 6.2 Collectors.toSet()

Collects into a `Set`, automatically removing duplicates.

```java
Set<String> departments = employees.stream()
    .map(Employee::getDepartment)
    .collect(Collectors.toSet());
// Duplicates removed automatically
```

## 6.3 Collectors.toMap()

Collects into a `Map` with key and value mapping functions.

```java
// Basic: Employee ID -> Employee Name
Map<Long, String> idToName = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Employee::getName));

// With value being the object itself
Map<Long, Employee> idToEmployee = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Function.identity()));

// Handle duplicate keys with merge function
Map<String, Integer> deptToMaxSalary = employees.stream()
    .collect(Collectors.toMap(
        Employee::getDepartment,
        Employee::getSalary,
        Integer::max  // If duplicate key, keep the higher salary
    ));

// Specify map implementation
Map<String, Employee> sortedMap = employees.stream()
    .collect(Collectors.toMap(
        Employee::getName,
        Function.identity(),
        (e1, e2) -> e1,      // Merge function for duplicates
        TreeMap::new           // Use TreeMap for sorted keys
    ));
```

> **Interview Tip:** Without a merge function, `toMap()` throws `IllegalStateException` if duplicate keys exist. Always provide a merge function when keys might not be unique.

> **Production Insight:** `toMap` has three traps that unit tests with clean data never hit:
>
> | Trap | Behaviour | Defence |
> |---|---|---|
> | Duplicate keys | `IllegalStateException: Duplicate key K (attempted merging values A and B)`. On Java 8 the message printed the *value*, not the key, which misled people during incidents | Merge function that encodes a **business rule** (latest wins, sum, fail with all duplicates listed) |
> | Null values | `NullPointerException` even though `HashMap` allows nulls (the collector uses `merge()` or an explicit null check) | Filter nulls, map to `Optional`, or use `collect(HashMap::new, (m, x) -> m.put(k, v), Map::putAll)` |
> | Silent "first wins" merges | `(a, b) -> a` hides data-quality problems for months | Log or count merges, or back the key with a DB unique constraint |
>
> See Part 23.2 and 23.3 for full incident write-ups.

## 6.4 Collectors.groupingBy()

Groups elements by a classifier function. Returns a `Map<K, List<T>>`.

```java
// Group employees by department
Map<String, List<Employee>> byDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment));
// Output: {IT=[emp1, emp2], HR=[emp3], Finance=[emp4, emp5]}

// Group by department and count
Map<String, Long> deptCount = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.counting()
    ));
// Output: {IT=2, HR=1, Finance=2}

// Group by department and get average salary
Map<String, Double> avgSalaryByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.averagingDouble(Employee::getSalary)
    ));

// Group by department, then get names
Map<String, List<String>> namesByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.mapping(Employee::getName, Collectors.toList())
    ));

// Multi-level grouping: Department -> City -> List<Employee>
Map<String, Map<String, List<Employee>>> multiLevel = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.groupingBy(Employee::getCity)
    ));

// Group by department and find max salary employee
Map<String, Optional<Employee>> highestPaid = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.maxBy(Comparator.comparing(Employee::getSalary))
    ));
```

### Real-World Example: Analytics Dashboard

```java
// Group orders by status and calculate total amounts
Map<OrderStatus, BigDecimal> revenueByStatus = orders.stream()
    .collect(Collectors.groupingBy(
        Order::getStatus,
        Collectors.reducing(
            BigDecimal.ZERO,
            Order::getAmount,
            BigDecimal::add
        )
    ));
```

> **Architect's Note:** Points to keep in mind when you use `groupingBy` in production:
> - **Key order is undefined.** The default map is a `HashMap`, so a JSON response or report built from it changes order between runs and JDK versions, and snapshot tests become flaky. Pass a map factory: `groupingBy(k, TreeMap::new, downstream)`, `LinkedHashMap::new`, or `() -> new EnumMap<>(Status.class)` for enum keys (compact and ordered).
> - **Null keys are rejected** with `NullPointerException: element cannot be mapped to a null key`. Map missing categories to an explicit `"UNKNOWN"` key first.
> - **Memory is O(n) with a `toList()` downstream.** If you only need counts or sums, use `counting()`, `summingLong()` or `reducing()` downstream, which keeps O(groups) memory. If the data comes from a database, `GROUP BY` in SQL is better still (Part 23.4).
> - **Parallel streams:** merging per-thread maps is costly. `groupingByConcurrent` writes into one `ConcurrentHashMap` and gives up encounter order, which is usually the better trade-off for large parallel aggregations.

## 6.5 Collectors.partitioningBy()

Splits elements into two groups based on a predicate. Returns `Map<Boolean, List<T>>`.

```java
// Partition employees by salary threshold
Map<Boolean, List<Employee>> partitioned = employees.stream()
    .collect(Collectors.partitioningBy(e -> e.getSalary() > 50000));

List<Employee> highPaid = partitioned.get(true);   // Salary > 50000
List<Employee> lowPaid = partitioned.get(false);    // Salary <= 50000

// Partition with downstream collector
Map<Boolean, Long> counts = employees.stream()
    .collect(Collectors.partitioningBy(
        e -> e.getSalary() > 50000,
        Collectors.counting()
    ));

// Partition even/odd numbers
Map<Boolean, List<Integer>> evenOdd = numbers.stream()
    .collect(Collectors.partitioningBy(n -> n % 2 == 0));
```

> **Interview Tip:** `partitioningBy()` always returns a map with both `true` and `false` keys (even if one group is empty). `groupingBy()` only includes keys that have at least one element.

> **Production Insight:** `partitioningBy` is a natural fit for **bulk-import triage**: one pass splits valid from invalid records, and both groups exist even when empty, so `partitioned.get(false)` never returns null. Be careful with expensive predicates. If validation calls a remote service, the predicate runs once per element, and you will usually want the *reason* for rejection too. In that case, map each record to a `Result` first and partition on it (Part 19.3), so that one validation pass produces both the decision and the error message.

## 6.6 Collectors.joining()

Concatenates stream elements into a single `String`.

```java
// Simple join
String names = List.of("Alice", "Bob", "Charlie").stream()
    .collect(Collectors.joining());
// Output: "AliceBobCharlie"

// Join with delimiter
String csv = List.of("Alice", "Bob", "Charlie").stream()
    .collect(Collectors.joining(", "));
// Output: "Alice, Bob, Charlie"

// Join with delimiter, prefix, and suffix
String json = List.of("Alice", "Bob", "Charlie").stream()
    .collect(Collectors.joining("\", \"", "[\"", "\"]"));
// Output: ["Alice", "Bob", "Charlie"]

// Real-world: Build SQL IN clause
String inClause = ids.stream()
    .map(String::valueOf)
    .collect(Collectors.joining(", ", "SELECT * FROM users WHERE id IN (", ")"));
```

> **Architect's Note (security):** Building SQL with `joining` is acceptable **only** for values that are already numeric and validated, as in the example above (`Long` ids). With strings it is a textbook **SQL injection**. Even with numbers, it defeats statement caching (a different SQL text for every list size) and runs into database limits (Oracle rejects more than 1000 items in an `IN` list). Production approach: bind parameters. Use `WHERE id IN (:ids)` with `NamedParameterJdbcTemplate` or a JPA `@Query`, split large id sets into chunks (`ids.size() / 500` batches), or on PostgreSQL bind an array with `= ANY(?)`. Use `joining` to build *placeholders* (`"?, ?, ?"`), never values.

## 6.7 Collectors.summarizingInt() / summarizingDouble() / summarizingLong()

Provides summary statistics (count, sum, min, max, average) in one pass.

```java
IntSummaryStatistics stats = employees.stream()
    .collect(Collectors.summarizingInt(Employee::getSalary));

System.out.println("Count:   " + stats.getCount());    // 5
System.out.println("Sum:     " + stats.getSum());       // 275000
System.out.println("Min:     " + stats.getMin());       // 35000
System.out.println("Max:     " + stats.getMax());       // 85000
System.out.println("Average: " + stats.getAverage());   // 55000.0

// For double values
DoubleSummaryStatistics doubleStats = products.stream()
    .collect(Collectors.summarizingDouble(Product::getPrice));
```

> **Architect's Note:** `summarizingDouble` is fine for metrics (latency, sizes, scores) and **wrong for money**. Binary floating point cannot represent 0.10 exactly, so the sum of a million prices drifts by cents, and reconciliation with the ledger fails. For monetary aggregates, use `BigDecimal` with `Collectors.reducing(BigDecimal.ZERO, ..., BigDecimal::add)`, a custom collector (see `MoneyStats` in Part 17.6), or `long` minor units with `summarizingLong`. Also note that `IntSummaryStatistics.getSum()` returns a `long` (no int overflow), while `summingInt` returns an `Integer`, which **can overflow** for large totals.

## 6.8 Collectors.mapping()

Adapts a collector to accept elements of a different type by applying a mapping function first.

```java
// Get names grouped by department
Map<String, List<String>> namesByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.mapping(Employee::getName, Collectors.toList())
    ));

// Get comma-separated names by department
Map<String, String> nameStringByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.mapping(
            Employee::getName,
            Collectors.joining(", ")
        )
    ));
```

### Collectors Summary Table

| Collector | Returns | Purpose |
|---|---|---|
| `toList()` | `List<T>` | Collect to list |
| `toSet()` | `Set<T>` | Collect to set (unique elements) |
| `toMap()` | `Map<K,V>` | Collect to key-value map |
| `groupingBy()` | `Map<K, List<T>>` | Group elements by classifier |
| `partitioningBy()` | `Map<Boolean, List<T>>` | Split into two groups |
| `joining()` | `String` | Concatenate elements |
| `summarizingInt()` | `IntSummaryStatistics` | Compute statistics |
| `mapping()` | Depends on downstream | Transform before collecting |
| `counting()` | `Long` | Count elements in group |
| `reducing()` | `T` / `Optional<T>` | Custom reduction |

### Collector Memory Profile (What Stays on the Heap)

| Collector | Retained memory | Note |
|---|---|---|
| `counting()`, `summingLong()`, `summarizingX()`, `reducing()` | O(1) per group | Safe on huge streams |
| `joining()` | O(total characters) | One `StringBuilder`; can still be big |
| `toSet()`, `distinct()` | O(distinct elements) | Hash table overhead of about 32-48 bytes per entry |
| `toList()`, `groupingBy(k)` | O(n): every element retained | The usual OOM source in report jobs |
| `toMap()` | O(keys) | Plus whatever the values reference (entities hold their whole graph) |
| `teeing(a, b, merger)` | Sum of both downstreams | One pass instead of two |

> **Architect's Note:** Before approving a collector in a batch or reporting path, ask "what is n in production, and what does each element reference?" A `groupingBy` over 5M JPA entities retains the entities **and** the Hibernate persistence-context entries for them. Project to small records (`select new ...Dto(...)`) before collecting, or aggregate in SQL.

---

# Part 7: Functional Interfaces (Complete Guide)

> A **Functional Interface** is an interface with exactly ONE abstract method. It can have multiple default and static methods. The `@FunctionalInterface` annotation is optional but recommended.

## 7.1 Predicate<T>

### Definition and Method Signature

```java
@FunctionalInterface
public interface Predicate<T> {
    boolean test(T t);

    // Default methods
    default Predicate<T> and(Predicate<? super T> other);
    default Predicate<T> or(Predicate<? super T> other);
    default Predicate<T> negate();

    // Static method
    static <T> Predicate<T> isEqual(Object targetRef);
}
```

### Where It Is Used

- `Stream.filter(Predicate)`
- `Collection.removeIf(Predicate)`
- `Optional.filter(Predicate)`

### Real Examples

```java
// Simple predicate
Predicate<Integer> isPositive = n -> n > 0;
Predicate<String> isNotEmpty = s -> s != null && !s.isEmpty();

// Combining predicates
Predicate<Employee> isHighPaid = e -> e.getSalary() > 80000;
Predicate<Employee> isIT = e -> "IT".equals(e.getDepartment());
Predicate<Employee> isHighPaidIT = isHighPaid.and(isIT);

// Using in stream
employees.stream()
    .filter(isHighPaidIT)
    .collect(Collectors.toList());

// Negation
Predicate<Employee> isNotIT = isIT.negate();
```

> **Interview Question:** *How do you compose multiple Predicates?*
> Use `.and()`, `.or()`, and `.negate()` for logical AND, OR, and NOT operations. E.g., `predicate1.and(predicate2).or(predicate3)`.

> **Architect's Note:** Named, composable predicates are a lightweight **specification pattern**. Keep them as `static final` constants or factory methods in a dedicated class (`OrderPredicates.isOverdue(clock)`), so that every service applies the same business definition of "overdue". When the same rule must also run in the database, use Spring Data JPA `Specification<T>`, which composes with `and`/`or`/`not` in the same way but compiles to SQL. Do not keep a Java `Predicate` and a SQL `WHERE` clause that silently disagree. Since Java 11, `Predicate.not(String::isBlank)` reads better than `s -> !s.isBlank()`.

## 7.2 Function<T, R>

### Definition and Method Signature

```java
@FunctionalInterface
public interface Function<T, R> {
    R apply(T t);

    default <V> Function<V, R> compose(Function<? super V, ? extends T> before);
    default <V> Function<T, V> andThen(Function<? super R, ? extends V> after);
    static <T> Function<T, T> identity();
}
```

### Where It Is Used

- `Stream.map(Function)`
- `Map.computeIfAbsent(key, Function)`
- `Optional.map(Function)`

### Real Examples

```java
// Transform Employee to DTO
Function<Employee, EmployeeDTO> toDTO = emp -> new EmployeeDTO(
    emp.getId(), emp.getName(), emp.getSalary()
);

// Function composition
Function<String, String> trim = String::trim;
Function<String, String> upperCase = String::toUpperCase;
Function<String, String> trimAndUpper = trim.andThen(upperCase);

String result = trimAndUpper.apply("  hello  ");  // "HELLO"

// Using identity
Map<Long, Employee> map = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Function.identity()));
```

> **Interview Question:** *What does `Function.identity()` do?*
> Returns a function that always returns its input argument unchanged. `Function.identity()` is equivalent to `t -> t`. It's used when you need to pass the element itself as a value (e.g., in `toMap()`).

> **Architect's Note:** `andThen`/`compose` chains are useful for **pipelines of pure transformations** (normalize -> enrich -> round; see Part 20.4). Stop at about 4-5 steps, or when a step needs a name for logging. Beyond that, a small class with named methods reads better and gives readable stack traces. Remember the direction: `f.andThen(g)` = g(f(x)), and `f.compose(g)` = f(g(x)). Mixing the two up silently reorders business steps (for example, tax before discount).

## 7.3 Consumer<T>

### Definition and Method Signature

```java
@FunctionalInterface
public interface Consumer<T> {
    void accept(T t);

    default Consumer<T> andThen(Consumer<? super T> after);
}
```

### Where It Is Used

- `Stream.forEach(Consumer)`
- `Stream.peek(Consumer)`
- `Iterable.forEach(Consumer)`
- `Optional.ifPresent(Consumer)`

### Real Examples

```java
Consumer<Employee> printEmployee = e -> System.out.println(e.getName());
Consumer<Employee> saveToDb = e -> employeeRepository.save(e);
Consumer<Employee> sendEmail = e -> emailService.sendWelcome(e.getEmail());

// Chain consumers
Consumer<Employee> onboard = saveToDb.andThen(sendEmail).andThen(printEmployee);

// Apply to each new employee
newEmployees.forEach(onboard);
```

> **Architect's Note:** The `onboard` chain above shows a **transaction-boundary bug**. If it runs inside `@Transactional`, `sendEmail` fires *before* the transaction commits. If the commit then fails (constraint violation, deadlock), the employee does not exist but has already received a welcome email. Also, if `sendEmail` throws for employee 3, employees 1-2 were already emailed, and the rollback undoes their rows. Rule: **chain only steps that share the same failure semantics.** Move external side effects behind `@TransactionalEventListener(phase = AFTER_COMMIT)` or a transactional outbox table.

## 7.4 Supplier<T>

### Definition and Method Signature

```java
@FunctionalInterface
public interface Supplier<T> {
    T get();
}
```

### Where It Is Used

- `Stream.generate(Supplier)`
- `Optional.orElseGet(Supplier)`
- `Objects.requireNonNull(obj, Supplier<String>)`
- Factory patterns

### Real Examples

```java
// Lazy initialization
Supplier<Connection> connectionSupplier = () -> dataSource.getConnection();
Supplier<LocalDateTime> now = LocalDateTime::now;
Supplier<UUID> idGenerator = UUID::randomUUID;

// Used with Optional (lazy evaluation)
Optional<Employee> emp = findById(id);
Employee result = emp.orElseGet(() -> createDefaultEmployee());
// The default employee is only created if emp is empty

// Stream generation
List<String> ids = Stream.generate(() -> UUID.randomUUID().toString())
    .limit(100)
    .collect(Collectors.toList());
```

> **Interview Question:** *What's the difference between `orElse()` and `orElseGet()`?*
> `orElse(value)` always evaluates the argument (even if Optional has a value). `orElseGet(Supplier)` only evaluates the Supplier if the Optional is empty. Use `orElseGet()` when the default value is expensive to create.

> **Production Insight:** `Supplier` is the standard tool for **deferring work**: lazy defaults, lazy log arguments (Log4j2: `logger.debug("State: {}", () -> expensiveDump())`), and `Objects.requireNonNull(x, () -> "msg " + id)`. Two cautions. A `Supplier<Connection>` like the one above hands out a resource on every `get()`, and the caller must close it, so prefer passing a `DataSource` or a `TransactionTemplate`. A plain `Supplier` is also **not memoized**: each `get()` recomputes. For "compute once, lazily, thread-safely", use a holder class, `ConcurrentHashMap.computeIfAbsent`, or Guava's `Suppliers.memoize`. See Part 12.2 for the `orElse` side-effect incident.

## 7.5 UnaryOperator<T>

### Definition and Method Signature

```java
@FunctionalInterface
public interface UnaryOperator<T> extends Function<T, T> {
    // Inherits apply(T t) from Function
    static <T> UnaryOperator<T> identity();
}
```

A specialized `Function` where input and output types are the same.

### Real Examples

```java
UnaryOperator<String> toUpper = String::toUpperCase;
UnaryOperator<Integer> doubleIt = n -> n * 2;

// Used in Stream.iterate
Stream.iterate(1, n -> n * 2)  // UnaryOperator<Integer>
    .limit(10)
    .forEach(System.out::println);

// List.replaceAll
List<String> names = new ArrayList<>(Arrays.asList("alice", "bob"));
names.replaceAll(String::toUpperCase);  // ["ALICE", "BOB"]
```

## 7.6 BinaryOperator<T>

### Definition and Method Signature

```java
@FunctionalInterface
public interface BinaryOperator<T> extends BiFunction<T, T, T> {
    // Inherits apply(T t1, T t2) from BiFunction
    static <T> BinaryOperator<T> minBy(Comparator<? super T> comparator);
    static <T> BinaryOperator<T> maxBy(Comparator<? super T> comparator);
}
```

A specialized `BiFunction` where both inputs and output are the same type.

### Real Examples

```java
BinaryOperator<Integer> sum = Integer::sum;
BinaryOperator<Integer> max = Integer::max;
BinaryOperator<String> concat = String::concat;

// Used in reduce()
int total = numbers.stream().reduce(0, Integer::sum);

// BinaryOperator.maxBy
BinaryOperator<Employee> highestPaid =
    BinaryOperator.maxBy(Comparator.comparing(Employee::getSalary));
```

### Functional Interfaces Summary Table

| Interface | Method | Input | Output | Used In |
|---|---|---|---|---|
| `Predicate<T>` | `test(T)` | T | boolean | filter, removeIf |
| `Function<T,R>` | `apply(T)` | T | R | map, computeIfAbsent |
| `Consumer<T>` | `accept(T)` | T | void | forEach, peek |
| `Supplier<T>` | `get()` | none | T | generate, orElseGet |
| `UnaryOperator<T>` | `apply(T)` | T | T | iterate, replaceAll |
| `BinaryOperator<T>` | `apply(T,T)` | T, T | T | reduce, merge |

### Primitive Specializations

| Generic | int | long | double |
|---|---|---|---|
| `Predicate<T>` | `IntPredicate` | `LongPredicate` | `DoublePredicate` |
| `Function<T,R>` | `IntFunction<R>` | `LongFunction<R>` | `DoubleFunction<R>` |
| `Consumer<T>` | `IntConsumer` | `LongConsumer` | `DoubleConsumer` |
| `Supplier<T>` | `IntSupplier` | `LongSupplier` | `DoubleSupplier` |
| `UnaryOperator<T>` | `IntUnaryOperator` | `LongUnaryOperator` | `DoubleUnaryOperator` |
| `BinaryOperator<T>` | `IntBinaryOperator` | `LongBinaryOperator` | `DoubleBinaryOperator` |

> These primitive specializations avoid autoboxing overhead and should be used when working with primitive types in performance-sensitive code.

### Custom Functional Interfaces: When the Standard Ones Are Not Enough

```java
// 1. Domain naming: a named type documents intent and gives a single place for Javadoc
@FunctionalInterface
public interface PricingRule {
    Money apply(Order order, Money current);
}

// 2. Checked exceptions: the java.util.function types cannot throw them
@FunctionalInterface
public interface ThrowingFunction<T, R> {
    R apply(T t) throws Exception;
}

// 3. More than two arguments (there is no TriFunction in the JDK)
@FunctionalInterface
public interface TriFunction<A, B, C, R> {
    R apply(A a, B b, C c);
}
```

> **Architect's Note:** Prefer the standard interfaces for **generic plumbing** (utility methods, collectors), because they compose with the JDK (`andThen`, `negate`). Define a **domain functional interface** when the function is part of your published model (`PricingRule`, `RetryPolicy`, `TenantResolver`). The name explains the role, you can add default combinators that make sense in the domain, and you can grep for every implementation. Always annotate it with `@FunctionalInterface`, so that adding a second abstract method later fails at compile time instead of breaking every lambda that implements it.

---

# Part 8: Method References

## 8.1 What Are Method References?

Method references are shorthand for lambdas that call a single existing method. They make code cleaner and more readable.

```
Lambda Expression              ->  Method Reference
(s) -> s.toUpperCase()         ->  String::toUpperCase
(s) -> System.out.println(s)   ->  System.out::println
(s) -> Integer.parseInt(s)     ->  Integer::parseInt
() -> new ArrayList<>()        ->  ArrayList::new
```

## 8.2 Static Method Reference

### Syntax: `ClassName::staticMethod`

```java
// Lambda
Function<String, Integer> parse = s -> Integer.parseInt(s);
// Method reference
Function<String, Integer> parse = Integer::parseInt;

// In streams
List<Integer> numbers = List.of("1", "2", "3").stream()
    .map(Integer::parseInt)
    .collect(Collectors.toList());

// Multiple examples
BinaryOperator<Integer> maxOp = Math::max;
Function<Double, Double> sqrt = Math::sqrt;
```

## 8.3 Instance Method Reference

### Two Forms

**Form 1: `instance::method`** -- Reference to a method of a specific object

```java
PrintStream out = System.out;
Consumer<String> printer = out::println;

employees.stream()
    .map(Employee::getName)
    .forEach(System.out::println);
```

**Form 2: `ClassName::instanceMethod`** -- Reference to an instance method of an arbitrary object

```java
Function<String, String> upper = String::toUpperCase;
Function<String, Integer> length = String::length;

List<String> upperNames = names.stream()
    .map(String::toUpperCase)  // same as: s -> s.toUpperCase()
    .collect(Collectors.toList());

// Comparator using method reference
List<String> sorted = names.stream()
    .sorted(String::compareToIgnoreCase)
    .collect(Collectors.toList());
```

## 8.4 Constructor Reference

### Syntax: `ClassName::new`

```java
// Lambda
Supplier<List<String>> listFactory = () -> new ArrayList<>();
// Constructor reference
Supplier<List<String>> listFactory = ArrayList::new;

// With parameters
Function<String, Employee> empFactory = Employee::new;

// In streams -- creating objects
List<Employee> employees = names.stream()
    .map(Employee::new)               // calls new Employee(name)
    .collect(Collectors.toList());

// Array constructor reference
String[] names = stream.toArray(String[]::new);
```

## 8.5 Method Reference Best Practices

| Guideline | Example |
|---|---|
| Use when lambda calls a single method | `s -> s.length()` -> `String::length` |
| Don't use when lambda has additional logic | Keep `s -> s.length() > 5` as lambda |
| Prefer method references for readability | `Employee::getName` over `e -> e.getName()` |
| Use constructor references for factories | `ArrayList::new` over `() -> new ArrayList<>()` |

### Method Reference Types Summary

| Type | Syntax | Lambda Equivalent | Example |
|---|---|---|---|
| Static method | `ClassName::method` | `(args) -> ClassName.method(args)` | `Integer::parseInt` |
| Instance (bound) | `instance::method` | `(args) -> instance.method(args)` | `System.out::println` |
| Instance (unbound) | `ClassName::method` | `(obj, args) -> obj.method(args)` | `String::toUpperCase` |
| Constructor | `ClassName::new` | `(args) -> new ClassName(args)` | `ArrayList::new` |

> **Architect's Note:** Method references and lambdas differ in a few ways that matter in production:
> - **Evaluation time of the receiver:** `service::process` evaluates (and null-checks) `service` **when the reference is created**. `x -> service.process(x)` reads the variable **at each call**. A bound reference to a null field fails immediately, and a bound reference to a bean that gets replaced later (refresh scope, test doubles) keeps calling the old instance.
> - **Overload ambiguity:** `Files::lines`, `String::valueOf` and `Integer::toString` have several overloads. In generic contexts the compiler may fail with "reference to X is ambiguous". Use an explicit lambda `(Path p) -> Files.lines(p)` in that case.
> - **Readable stack traces:** `this::applyDiscounts` puts a meaningful method name in the stack trace, while a long inline lambda shows up as `lambda$process$7`. Extracting multi-line lambdas into private methods referenced with `this::name` is a good review habit. See Part 13 for how both forms are compiled.

---


# Part 9: Comparable vs Comparator (Deep Guide)

## 9.1 Comparable Interface

### Definition

`Comparable<T>` defines the **natural ordering** of objects. The class itself decides how it should be compared.

```java
public interface Comparable<T> {
    int compareTo(T o);
    // Returns:
    //   negative  -> this < o
    //   zero      -> this == o
    //   positive  -> this > o
}
```

### Implementation Example

```java
public class Employee implements Comparable<Employee> {
    private String name;
    private int salary;
    private int age;

    @Override
    public int compareTo(Employee other) {
        return Integer.compare(this.salary, other.salary);  // Natural order: by salary
    }
}

// Usage -- sorting uses compareTo automatically
List<Employee> sorted = employees.stream()
    .sorted()  // Uses compareTo (natural ordering = by salary)
    .collect(Collectors.toList());

Collections.sort(employees);  // Also uses compareTo
```

> **Architect's Note:** Two `compareTo` bugs regularly reach production:
>
> ```java
> // X Subtraction overflows: compare(Integer.MIN_VALUE, 1) is positive -> corrupt order, and TimSort may throw
> //   "IllegalArgumentException: Comparison method violates its general contract!"
> return this.balance - other.balance;
>
> // [ok] Use the overflow-safe helpers
> return Integer.compare(this.balance, other.balance);   // or Long.compare / Comparator.comparingInt
> ```
>
> **Consistency with `equals`:** `TreeSet`/`TreeMap` use `compareTo` (not `equals`) to detect duplicates. `BigDecimal` is the classic trap: `new BigDecimal("2.0").equals(new BigDecimal("2.00"))` is `false`, but `compareTo` returns `0`. A `HashSet<BigDecimal>` keeps both values and a `TreeSet<BigDecimal>` keeps one. Likewise, ordering employees "by salary" in a `TreeSet` **silently drops** colleagues who earn the same. Use a natural ordering only if it is consistent with `equals`, or add a unique tie-breaker such as the id.

## 9.2 Comparator Interface

### Definition

`Comparator<T>` defines **custom ordering** externally. The comparison logic is separate from the class.

```java
@FunctionalInterface
public interface Comparator<T> {
    int compare(T o1, T o2);

    // Key static/default methods:
    static <T, U extends Comparable<? super U>> Comparator<T>
        comparing(Function<T, U> keyExtractor);
    default Comparator<T> reversed();
    default Comparator<T> thenComparing(Comparator<? super T> other);
    static <T> Comparator<T> naturalOrder();
    static <T> Comparator<T> reverseOrder();
    static <T> Comparator<T> nullsFirst(Comparator<? super T> comparator);
    static <T> Comparator<T> nullsLast(Comparator<? super T> comparator);
}
```

## 9.3 Comparable vs Comparator Differences

| Aspect | Comparable | Comparator |
|---|---|---|
| **Package** | `java.lang` | `java.util` |
| **Method** | `compareTo(T o)` | `compare(T o1, T o2)` |
| **Implementation** | Inside the class being compared | External class or lambda |
| **Ordering** | Defines ONE natural ordering | Defines MULTIPLE custom orderings |
| **Modification** | Requires modifying the original class | No modification needed |
| **Number of orderings** | Only one per class | Unlimited per class |
| **Functional Interface?** | No | Yes |

## 9.4 When to Use Which

| Scenario | Use |
|---|---|
| The class has an obvious, single natural ordering | `Comparable` |
| You need multiple different orderings | `Comparator` |
| The class is from a library (you can't modify it) | `Comparator` |
| Sorting is a primary feature of the domain object | `Comparable` |
| Ad-hoc sorting in specific use cases | `Comparator` |

## 9.5 Custom Sorting Examples

### Sort by Single Field

```java
// By salary ascending
employees.stream()
    .sorted(Comparator.comparing(Employee::getSalary))
    .collect(Collectors.toList());

// By salary descending
employees.stream()
    .sorted(Comparator.comparing(Employee::getSalary).reversed())
    .collect(Collectors.toList());

// By name (case-insensitive)
employees.stream()
    .sorted(Comparator.comparing(Employee::getName, String.CASE_INSENSITIVE_ORDER))
    .collect(Collectors.toList());

// By age ascending (using primitive comparator for performance)
employees.stream()
    .sorted(Comparator.comparingInt(Employee::getAge))
    .collect(Collectors.toList());
```

### Multi-Field Sorting

```java
// Sort by department, then by salary (descending), then by name
Comparator<Employee> multiSort = Comparator
    .comparing(Employee::getDepartment)
    .thenComparing(Employee::getSalary, Comparator.reverseOrder())
    .thenComparing(Employee::getName);

List<Employee> sorted = employees.stream()
    .sorted(multiSort)
    .collect(Collectors.toList());
```

### Handling Nulls

```java
// Nulls first
employees.stream()
    .sorted(Comparator.comparing(Employee::getName,
        Comparator.nullsFirst(Comparator.naturalOrder())))
    .collect(Collectors.toList());

// Nulls last
employees.stream()
    .sorted(Comparator.comparing(Employee::getManager,
        Comparator.nullsLast(Comparator.naturalOrder())))
    .collect(Collectors.toList());
```

> **Production Insight:** `nullsFirst`/`nullsLast` above protect against a null **key** (`getName()` returning null). If the **element itself** can be null, wrap the whole comparator: `Comparator.nullsLast(Comparator.comparing(Employee::getName))`. Two related points: sorting user-visible text with `String`'s natural order sorts by UTF-16 code unit, so `"Zebra"` comes before `"apple"` and accented names land at the end. For UI or report sorting, use `Collator.getInstance(locale)` or `String.CASE_INSENSITIVE_ORDER`. And if the API is paginated, sort in the **database** with the same collation, otherwise page 2 in Java does not continue page 1 from SQL.

### Real-World Example: Complex Employee Sorting

```java
// Sort employees:
// 1. Active employees first, then inactive
// 2. Within each group, by department alphabetically
// 3. Within each department, by salary descending
// 4. If salary is same, by name alphabetically

Comparator<Employee> complexSort = Comparator
    .comparing(Employee::isActive, Comparator.reverseOrder())
    .thenComparing(Employee::getDepartment)
    .thenComparing(Employee::getSalary, Comparator.reverseOrder())
    .thenComparing(Employee::getName);

List<Employee> result = employees.stream()
    .sorted(complexSort)
    .collect(Collectors.toList());
```

> **Architect's Note:** Always end a business sort with a **unique tie-breaker** (`.thenComparing(Employee::getId)`). Without one, equal elements keep whatever order the source had. That order differs between a DB query plan and a cache, so paginated screens show the same row on two pages, and snapshot tests become flaky. Define reusable comparators as `static final` constants (`Employee.BY_SENIORITY`): they are stateless and thread-safe, and naming them documents the business ordering.

---

# Part 10: Advanced Stream Topics

## 10.1 Parallel Streams

### What Are Parallel Streams?

Parallel streams split the data into multiple chunks and process them concurrently using the **ForkJoinPool**. This can significantly improve performance for CPU-intensive operations on large datasets.

```
Sequential Stream:
  [1, 2, 3, 4, 5, 6, 7, 8]
  Thread 1: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8
  Time: 8 units

Parallel Stream (4 cores):
  [1, 2, 3, 4, 5, 6, 7, 8]
  Thread 1: [1, 2]    Thread 2: [3, 4]    Thread 3: [5, 6]    Thread 4: [7, 8]
  Time: ~2 units (4x faster)
```

### Creating Parallel Streams

```java
// From collection
List<Integer> list = List.of(1, 2, 3, 4, 5);
list.parallelStream()
    .filter(n -> n > 2)
    .collect(Collectors.toList());

// Convert sequential to parallel
list.stream()
    .parallel()
    .map(n -> n * 2)
    .collect(Collectors.toList());

// Check if stream is parallel
boolean isParallel = list.parallelStream().isParallel();  // true
```

### When to Use Parallel Streams

| Use Parallel When | Avoid Parallel When |
|---|---|
| Dataset > 10,000 elements | Dataset < 1,000 elements |
| CPU-intensive operations | I/O-bound operations (DB calls, API calls) |
| Independent operations (no shared state) | Operations with side effects |
| Simple, stateless transformations | Order-dependent processing |
| Splittable data sources (ArrayList, arrays) | Hard-to-split sources (LinkedList, Streams) |

### When NOT to Use Parallel Streams

```java
// BAD: Shared mutable state
List<Integer> results = new ArrayList<>();  // NOT thread-safe!
numbers.parallelStream()
    .filter(n -> n > 0)
    .forEach(results::add);  // Race condition! Elements may be lost or duplicated

// GOOD: Use collect instead
List<Integer> results = numbers.parallelStream()
    .filter(n -> n > 0)
    .collect(Collectors.toList());  // Thread-safe

// BAD: I/O-bound operations block ForkJoinPool
users.parallelStream()
    .forEach(user -> sendEmail(user));  // Blocks shared ForkJoinPool threads!

// BAD: Small dataset -- overhead > benefit
List.of(1, 2, 3).parallelStream()
    .map(n -> n * 2)   // Thread management overhead exceeds computation time
    .collect(Collectors.toList());
```

### Custom ForkJoinPool for Parallel Streams

```java
// Use custom pool to avoid blocking the shared ForkJoinPool
ForkJoinPool customPool = new ForkJoinPool(8);
try {
    List<Result> results = customPool.submit(() ->
        largeDataset.parallelStream()
            .map(this::heavyComputation)
            .collect(Collectors.toList())
    ).get();
} finally {
    customPool.shutdown();
}
```

> **Architect's Note:** The "submit a parallel stream to a custom `ForkJoinPool`" trick works because fork/join tasks run in the pool of the thread that forks them. That is an **implementation behaviour, not a documented API contract**. Treat it as a tactical fix. If you use it: (1) create the pool **once** as a managed bean, because creating and shutting down a pool per call costs thread start-up on every request; (2) bound the parallelism; (3) `get()` should have a timeout. For I/O-bound fan-out, the right tool is a bounded executor with `CompletableFuture`, or virtual threads with a `Semaphore` on Java 21. A parallel stream is not the right tool there.

### Production Guidelines for Parallel Streams

| Question | If "no", stay sequential |
|---|---|
| Is the work CPU-bound (no DB, HTTP, file or lock waits)? | I/O blocks the shared common pool |
| Is N x Q (elements x cost per element) above ~10,000? | Fork/join overhead dominates |
| Does the source split well (array, `ArrayList`, range)? | `LinkedList` and iterator sources serialize the splitting |
| Are all lambdas stateless and side-effect free? | Races, lost updates, non-deterministic results |
| Is the code running in a batch/worker context, not a request thread? | Request threads compete for the same common pool |
| Did a benchmark on production-like data show a gain? | Assumed speed-ups are often slow-downs |

> **Production Insight:** Parallel streams make **latency less predictable** even when average throughput improves, because the common pool is shared with every other parallel stream and default-executor `CompletableFuture` in the JVM. In request-serving services, a common team rule is "no `parallelStream()` outside batch packages", enforced with ArchUnit. Part 23.1 walks through the incident that usually motivates it.

## 10.2 Primitive Streams: IntStream, LongStream, DoubleStream

### Why Primitive Streams Exist

```
Problem with Stream<Integer>:
  1. Each int is BOXED into Integer object (autoboxing)
  2. Each Integer is UNBOXED back to int for operations (autounboxing)
  3. Creates garbage objects that need GC
  4. Significant performance overhead for numeric operations

Solution: Primitive Streams
  IntStream, LongStream, DoubleStream
  - Work directly with primitive types
  - No boxing/unboxing
  - Provide specialized numeric methods (sum, average, etc.)
```

### IntStream Methods

```java
// Creating IntStream
IntStream range = IntStream.range(1, 10);          // 1 to 9 (exclusive end)
IntStream rangeClosed = IntStream.rangeClosed(1, 10); // 1 to 10 (inclusive end)
IntStream fromArray = IntStream.of(1, 2, 3, 4, 5);
IntStream fromArray2 = Arrays.stream(new int[]{1, 2, 3});

// Specialized operations
int sum = IntStream.rangeClosed(1, 100).sum();                    // 5050
OptionalDouble avg = IntStream.of(10, 20, 30).average();          // OptionalDouble[20.0]
OptionalInt max = IntStream.of(10, 20, 30).max();                 // OptionalInt[30]
IntSummaryStatistics stats = IntStream.of(10, 20, 30).summaryStatistics();

// Converting between Stream<Integer> and IntStream
List<Integer> list = List.of(1, 2, 3);
IntStream intStream = list.stream().mapToInt(Integer::intValue);  // Stream -> IntStream
Stream<Integer> boxed = intStream.boxed();                         // IntStream -> Stream

// IntStream for character processing
String str = "Hello World";
IntStream chars = str.chars();                                     // IntStream of char values
str.chars()
    .filter(Character::isUpperCase)
    .forEach(c -> System.out.print((char) c));  // "HW"
```

### LongStream and DoubleStream

```java
// LongStream -- for large numeric ranges
long sum = LongStream.rangeClosed(1, 1_000_000_000L).sum();

// DoubleStream -- for floating-point operations
double average = DoubleStream.of(1.5, 2.5, 3.5, 4.5).average().orElse(0.0);

// Converting mapToInt, mapToLong, mapToDouble
double totalSalary = employees.stream()
    .mapToDouble(Employee::getSalary)  // Stream<Employee> -> DoubleStream
    .sum();

// Statistics
DoubleSummaryStatistics stats = employees.stream()
    .mapToDouble(Employee::getSalary)
    .summaryStatistics();
```

### Boxing vs Primitive Streams Performance

| Operation | `Stream<Integer>` | `IntStream` |
|---|---|---|
| Storage | Boxed Integer objects on heap | Primitive int values |
| Memory | ~16 bytes per element | 4 bytes per element |
| Sum | `reduce(0, Integer::sum)` | `sum()` -- built-in |
| Average | Manual calculation needed | `average()` -- built-in |
| Performance | Slower (boxing/unboxing + GC) | Faster (no overhead) |

> **Architect's Note:** The "~16 bytes per element" figure understates the real cost of `List<Integer>`. Each element is a 4-8 byte reference in the list's array **plus** a 16-byte `Integer` object somewhere else on the heap, so iterating means pointer chasing and cache misses. Values from -128 to 127 come from the `Integer` cache. Larger values usually allocate, unless the JIT's escape analysis removes the box. In indicative JMH runs (Part 18), a boxed `Stream<Integer>` sum is about **10x slower** than `IntStream`. Two more traps: `IntStream.sum()` silently **overflows** int (use `asLongStream().sum()` or `mapToLong` for totals), and `average()` returns an `OptionalDouble`, so decide explicitly what the average of nothing is.

## 10.3 Performance Considerations

### Stream Performance Guidelines

```
1. AVOID UNNECESSARY BOXING
   BAD:  list.stream().map(n -> n * 2).reduce(0, Integer::sum)
   GOOD: list.stream().mapToInt(n -> n * 2).sum()

2. PLACE filter() BEFORE map()
   BAD:  stream.map(expensive).filter(simple)     // Maps ALL, then filters
   GOOD: stream.filter(simple).map(expensive)     // Filters first, maps fewer

3. USE SHORT-CIRCUIT OPERATIONS
   BAD:  stream.filter(predicate).count() > 0     // Processes ALL elements
   GOOD: stream.anyMatch(predicate)               // Stops at first match

4. AVOID sorted() ON LARGE STREAMS WITH limit()
   BAD:  stream.sorted().limit(10)                // Sorts ALL, takes 10
   Consider: Use a min-heap/PriorityQueue instead

5. PREFER collect() OVER forEach() + ADD
   BAD:  list = new ArrayList<>(); stream.forEach(list::add)
   GOOD: list = stream.collect(Collectors.toList())
```

> **Architect's Note:** These guidelines are directionally right, but in real services most "stream performance" incidents come from a short list: **loading too much data** (`findAll()` then filter), **N+1 calls hidden in `map()`**, **`List.contains` inside `filter`** (O(n x m)), **boxing in numeric hot paths**, and **parallel streams doing I/O**. The cost of a lambda or of pipeline objects is rarely the problem. Part 18 has a JMH harness and indicative numbers. Ask for a benchmark or a profile (JFR, async-profiler) before accepting a "for performance" rewrite in code review.

---

# Part 11: Real-World Use Cases

## 11.1 Filtering Large Datasets

```java
// E-commerce: Filter products based on multiple criteria
public List<ProductDTO> searchProducts(SearchCriteria criteria) {
    return productRepository.findAll().stream()
        .filter(p -> criteria.getCategory() == null
            || p.getCategory().equals(criteria.getCategory()))
        .filter(p -> criteria.getMinPrice() == null
            || p.getPrice().compareTo(criteria.getMinPrice()) >= 0)
        .filter(p -> criteria.getMaxPrice() == null
            || p.getPrice().compareTo(criteria.getMaxPrice()) <= 0)
        .filter(p -> criteria.isInStock() == null || p.getStock() > 0)
        .sorted(Comparator.comparing(Product::getPrice))
        .skip((long) criteria.getPage() * criteria.getSize())
        .limit(criteria.getSize())
        .map(this::toDTO)
        .collect(Collectors.toList());
}
```

> **Architect's Note (what this looks like at scale):** The example teaches the stream operators well, but as a production search endpoint it is an anti-pattern. `findAll()` loads the **entire product table** on every request. The filtering, sorting and paging then run in Java, and memory and latency grow with the catalogue, not with the page size. The production version pushes the criteria into the query and keeps streams only for DTO mapping:
>
> ```java
> public Page<ProductDTO> searchProducts(SearchCriteria c, Pageable pageable) {
>     Specification<Product> spec = Specification.allOf(
>         ProductSpecs.categoryIs(c.getCategory()),      // each returns null (= no restriction) when the criterion is absent
>         ProductSpecs.priceAtLeast(c.getMinPrice()),
>         ProductSpecs.priceAtMost(c.getMaxPrice()),
>         ProductSpecs.inStockIf(c.isInStock()));
>     return productRepository.findAll(spec, pageable)   // WHERE + ORDER BY + LIMIT/OFFSET in SQL
>         .map(this::toDTO);                              // stream-style mapping on the page only
> }
> ```
>
> (`Specification.allOf` is available from Spring Data JPA 3.0; on older versions chain `Specification.where(a).and(b)`.) Use in-memory stream filtering only when the data set is small and bounded, for example a cached list of 200 reference items.

```java
// Microservice: Transform external API response to internal model
public List<InternalOrder> fetchAndTransformOrders(String customerId) {
    ExternalApiResponse response = externalApi.getOrders(customerId);

    return response.getData().stream()
        .filter(order -> order.getStatus() != null)
        .map(extOrder -> InternalOrder.builder()
            .orderId(extOrder.getId())
            .customerName(extOrder.getCustomer().getFullName())
            .totalAmount(extOrder.getItems().stream()
                .mapToDouble(item -> item.getPrice() * item.getQuantity())
                .sum())
            .itemCount(extOrder.getItems().size())
            .status(mapStatus(extOrder.getStatus()))
            .createdAt(Instant.parse(extOrder.getTimestamp()))
            .build())
        .sorted(Comparator.comparing(InternalOrder::getCreatedAt).reversed())
        .collect(Collectors.toList());
}
```

> **Production Insight:** Integration mappers like this one fail on **partner data**, not on your test fixtures. Review it with these questions:
> - **One bad record fails the whole response.** If `Instant.parse` throws `DateTimeParseException`, or `getCustomer()` is null, all orders are lost. Decide between fail-fast and skip-and-report (Part 19), and count skipped records in a metric.
> - **`double` for money.** `mapToDouble(price * quantity)` accumulates binary rounding errors. Use `BigDecimal` (`price.multiply(BigDecimal.valueOf(qty))` reduced with `BigDecimal::add`).
> - **Timestamps.** Partners often send local times without an offset. `Instant.parse` requires a `Z` or offset (Java 8 accepts only `Z`; offsets are accepted since JDK 12). Parse with `OffsetDateTime.parse` or an explicit formatter plus the partner's agreed `ZoneId` (Part 15).
> - **Anti-corruption layer.** Map external enums with an explicit `switch` that has a default branch for unknown values (`UNKNOWN`), so that a new partner status does not crash your service.

## 11.3 Grouping Database Results

```java
// HR Analytics: Department-wise salary analysis
public Map<String, DepartmentStats> getDepartmentAnalytics() {
    List<Employee> employees = employeeRepository.findAll();

    return employees.stream()
        .collect(Collectors.groupingBy(
            Employee::getDepartment,
            Collectors.collectingAndThen(
                Collectors.toList(),
                emps -> new DepartmentStats(
                    emps.size(),
                    emps.stream().mapToDouble(Employee::getSalary).average().orElse(0),
                    emps.stream().mapToDouble(Employee::getSalary).max().orElse(0),
                    emps.stream().mapToDouble(Employee::getSalary).min().orElse(0),
                    emps.stream().mapToDouble(Employee::getSalary).sum()
                )
            )
        ));
}
```

> **Architect's Note:** This version buffers every employee into per-department lists and then streams each list **four more times**. A single-pass collector gives the same numbers with O(departments) memory:
>
> ```java
> Map<String, DepartmentStats> stats = employees.stream()
>     .collect(Collectors.groupingBy(Employee::getDepartment, TreeMap::new,
>              Collectors.collectingAndThen(
>                  Collectors.summarizingDouble(Employee::getSalary),
>                  s -> new DepartmentStats((int) s.getCount(), s.getAverage(), s.getMax(), s.getMin(), s.getSum()))));
> ```
>
> At scale, the best version is a single SQL query (`SELECT department, COUNT(*), AVG(salary), MAX(salary), MIN(salary), SUM(salary) ... GROUP BY department`) mapped to a DTO projection: the database returns one row per department instead of one per employee.

## 11.4 Analytics Calculations

```java
// Sales analytics: Monthly revenue trends
public Map<YearMonth, BigDecimal> getMonthlyRevenue(List<Order> orders) {
    return orders.stream()
        .filter(o -> o.getStatus() == OrderStatus.COMPLETED)
        .collect(Collectors.groupingBy(
            o -> YearMonth.from(o.getCompletedDate()),
            TreeMap::new,  // Sorted by month
            Collectors.reducing(
                BigDecimal.ZERO,
                Order::getAmount,
                BigDecimal::add
            )
        ));
}

// Top selling products
public List<ProductSalesDTO> getTopSellingProducts(int topN) {
    return orderItemRepository.findAll().stream()
        .collect(Collectors.groupingBy(
            OrderItem::getProductId,
            Collectors.summingLong(OrderItem::getQuantity)
        ))
        .entrySet().stream()
        .sorted(Map.Entry.<Long, Long>comparingByValue().reversed())
        .limit(topN)
        .map(entry -> new ProductSalesDTO(entry.getKey(), entry.getValue()))
        .collect(Collectors.toList());
}
```

> **Production Insight:** `YearMonth.from(o.getCompletedDate())` silently decides **which time zone defines a month**. If `completedDate` is an `Instant` (it should be), you must choose a zone: `YearMonth.from(o.getCompletedAt().atZone(reportingZone))`. An order completed at 23:30 on 31 March in New York is an *April* order in UTC. Finance teams notice this at quarter-end reconciliation. Make the reporting zone an explicit, configured business parameter. The top-sellers query loads **every order line ever written** (`findAll()`): replace it with `SELECT product_id, SUM(quantity) ... GROUP BY product_id ORDER BY 2 DESC LIMIT :n`.

## 11.5 Log Processing

```java
// Process application logs and generate error summary
public Map<String, Long> analyzeErrors(String logFilePath) throws IOException {
    try (Stream<String> lines = Files.lines(Paths.get(logFilePath))) {
        return lines
            .filter(line -> line.contains("ERROR") || line.contains("EXCEPTION"))
            .map(line -> {
                // Extract exception class name
                int idx = line.indexOf("Exception");
                if (idx > 0) {
                    int start = line.lastIndexOf(' ', idx) + 1;
                    return line.substring(start, idx + "Exception".length());
                }
                return "UnknownError";
            })
            .collect(Collectors.groupingBy(
                Function.identity(),
                Collectors.counting()
            ))
            .entrySet().stream()
            .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
            .collect(Collectors.toMap(
                Map.Entry::getKey,
                Map.Entry::getValue,
                (e1, e2) -> e1,
                LinkedHashMap::new  // Preserve sorted order
            ));
    }
}
```

> **Architect's Note:** This is a good example of a pipeline with **bounded memory**: `Files.lines` streams the file lazily, and `groupingBy(..., counting())` keeps one counter per distinct exception type, not one entry per line. Points to harden before running it on multi-GB production logs: (1) precompile any regex as a `static final Pattern`, because `String.split`/`matches` with a regex compile the pattern on each call (except for some single-character patterns); (2) give `Files.lines` an explicit charset and handle `UncheckedIOException` for malformed bytes; (3) for gzip-rotated logs, wrap with `new BufferedReader(new InputStreamReader(new GZIPInputStream(...)))` and stream `reader.lines()` inside try-with-resources on the **reader**. For fleet-wide analysis, this logic belongs in the log platform (ELK, Loki, CloudWatch Insights). Do not ship log files to an application service to analyze them there.

---


# Part 12: Optional Done Right

> `Optional` was added in Java 8 for one narrow purpose: to give a method a way to say "there may be no result" in its **return type**, so the caller cannot forget about it. Most of the trouble with `Optional` in production comes from using it for other jobs.

## 12.1 The Design Contract

```
Optional<T> is:
  [Y] A return type for queries that may legitimately find nothing
  [Y] A small container you chain on straight away (map / filter / orElse...)
  [Y] Value-based: identity, ==, synchronized and identityHashCode are meaningless

Optional<T> is NOT:
  [N] A replacement for every null in the codebase
  [N] Serializable (on purpose) -- it cannot sit in a Serializable DTO or session object
  [N] A field type, a constructor or method parameter, or a collection element
  [N] Free -- every non-empty Optional that escapes is one more heap object
```

### API Design Rules (Team Standard)

| Rule | Bad | Good | Why |
|---|---|---|---|
| Return `Optional` only for single-value lookups | `Optional<List<Order>>` | `List<Order>` (empty list) | An empty collection already means "none". Two ways to say "nothing" doubles the checks. |
| Never return `null` from a method declared to return `Optional` | `return null;` | `return Optional.empty();` | Callers chain straight away; a null Optional throws an NPE in the code meant to stop NPEs. |
| No `Optional` fields | `private Optional<String> middleName;` | `private String middleName;` + `Optional<String> getMiddleName()` | Not Serializable, not handled by JPA, and adds an object per entity. |
| No `Optional` parameters | `void send(Optional<Locale> l)` | Overload: `send()` / `send(Locale l)` | The caller can still pass `null`, so you now have three states instead of two. |
| Do not call `get()` without proving presence | `opt.get()` | `opt.orElseThrow()` (Java 10+) | `get()` hides a `NoSuchElementException`; `orElseThrow()` says what happens. |
| Use the primitive versions in hot paths | `Optional<Integer>` | `OptionalInt` | Avoids boxing. |
| Do not use `isPresent()` + `get()` as a null check | `if (o.isPresent()) x = o.get();` | `o.ifPresent(...)`, `o.map(...)` | Same as a null check, only longer. |

## 12.2 orElse vs orElseGet vs orElseThrow -- The Cost Model

```java
// orElse(): the argument is evaluated EVERY TIME, even when a value is present
User u1 = userRepo.findByEmail(email)
    .orElse(createGuestUser());           // createGuestUser() ALWAYS runs

// orElseGet(): the Supplier runs ONLY when the Optional is empty
User u2 = userRepo.findByEmail(email)
    .orElseGet(this::createGuestUser);    // runs only on a miss

// orElseThrow(): for "must exist" lookups -> becomes a 404 / domain error
User u3 = userRepo.findByEmail(email)
    .orElseThrow(() -> new UserNotFoundException(email));
```

| Method | Default evaluated | Use when | Production risk |
|---|---|---|---|
| `orElse(T)` | Always (eager) | The default is a constant or a cheap existing reference (`""`, `List.of()`, `Money.ZERO`) | Hidden cost or **side effects** if the argument is a method call |
| `orElseGet(Supplier)` | Only if empty (lazy) | The default needs computing, allocates, does I/O or has side effects | Allocates a lambda only if it captures variables |
| `orElseThrow(Supplier)` | Only if empty | Absence is an error at this point | None. This is the most honest option |
| `or(Supplier<Optional>)` (Java 9) | Only if empty | Fallback chain: cache -> DB -> remote | None |

> **Architect's Note:** `orElse(someMethod())` is a classic hidden bug. If `createGuestUser()` *saves* a row, you will save a guest user on every request, including the ones that found a real user. The code review rule is simple: **the argument to `orElse` must be a constant or a variable, never a method call.**

## 12.3 Optional Chaining with JPA Repositories

Spring Data repositories return `Optional<T>` from `findById` and from derived single-result queries. That makes the service layer read as one pipeline.

```java
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByEmailIgnoreCase(String email);   // 0 or 1 row expected
    List<Customer> findByStatus(CustomerStatus status);       // collections: never Optional
}

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository repo;
    private final CustomerMapper mapper;

    @Transactional(readOnly = true)
    public CustomerDto getById(long id) {
        return repo.findById(id)
            .map(mapper::toDto)                                  // map inside the transaction (lazy fields!)
            .orElseThrow(() -> new ResourceNotFoundException("Customer", id));
    }

    @Transactional(readOnly = true)
    public Optional<String> preferredLanguage(long id) {
        return repo.findById(id)
            .map(Customer::getPreferences)                       // may be null -> map turns null into empty
            .map(Preferences::getLanguage)
            .filter(lang -> !lang.isBlank());
    }

    @Transactional
    public CustomerDto upsertByEmail(CreateCustomerCommand cmd) {
        Customer c = repo.findByEmailIgnoreCase(cmd.email())
            .map(existing -> existing.updateFrom(cmd))
            .orElseGet(() -> repo.save(Customer.from(cmd)));     // lazy: insert only on a miss
        return mapper.toDto(c);
    }
}
```

```java
// Controller: turn Optional into HTTP semantics in ONE place
@GetMapping("/customers/{id}/language")
public ResponseEntity<String> language(@PathVariable long id) {
    return customerService.preferredLanguage(id)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.noContent().build());
}
```

> **Production Insight:** A derived query declared as `Optional<Customer> findByEmail(...)` throws `IncorrectResultSizeDataAccessException` if **two** rows match. An `Optional` return type is a promise of "zero or one". Back that promise with a unique constraint in the database, not only in application code.

### Optional in Entities and DTOs

```java
@Entity
public class Customer {
    @Column(name = "middle_name")
    private String middleName;                       // plain nullable column

    public Optional<String> getMiddleName() {        // Optional only at the API boundary
        return Optional.ofNullable(middleName);
    }
}
```

> **Architect's Note:** Use field access (`@Id` on the field) when entity getters return `Optional`. With property access, Hibernate would try to map the `Optional` getter as a column type. In JSON DTOs, use Java records with nullable fields and document nullability with OpenAPI (`@Schema(nullable = true)`). Spring Boot registers Jackson's `Jdk8Module`, so `Optional` fields *serialize*, but they still should not be in your wire contracts.

## 12.4 Optional Anti-Patterns Cheat Sheet

| Anti-pattern | Fix |
|---|---|
| `Optional.of(maybeNull)` | `Optional.ofNullable(maybeNull)`: `of` throws NPE on null |
| `opt.map(x -> x.getY()).orElse(null)` passed onward | Fine at the edge of the system; inside the domain, keep the Optional or use a default |
| `if (opt.isPresent()) { ... } else { ... }` | `opt.ifPresentOrElse(a, b)` (Java 9) or `map(..).orElseGet(..)` |
| `list.stream().map(this::find).filter(Optional::isPresent).map(Optional::get)` | `.flatMap(Optional::stream)` (Java 9) |
| `Optional<Boolean>` | Usually a tri-state enum (`YES / NO / UNKNOWN`) says what you mean |
| Using `Optional` in a hot loop with millions of calls | Return a sentinel or a nullable value and document it; measure first |

---

# Part 13: Lambdas Under the Hood

> Architects get asked "are lambdas just anonymous classes?" The answer is no, and the difference matters for memory, startup time, stack traces and leaks.

## 13.1 What javac Actually Emits

```java
public class PriceService {
    private final BigDecimal vat = new BigDecimal("0.18");

    List<BigDecimal> gross(List<BigDecimal> net) {
        return net.stream()
            .map(p -> p.add(p.multiply(vat)))   // captures 'this' (reads the field vat)
            .toList();
    }
}
```

```
javap -c -p PriceService.class  (simplified)

  java.util.List<BigDecimal> gross(java.util.List<BigDecimal>);
     ...
     invokedynamic #13, 0   // InvokeDynamic #0:apply:(LPriceService;)Ljava/util/function/Function;
     invokeinterface Stream.map:(Ljava/util/function/Function;)Ljava/util/stream/Stream;
     ...

  private java.math.BigDecimal lambda$gross$0(java.math.BigDecimal);   // <- the lambda body
     ...

BootstrapMethods:
  0: invokestatic java/lang/invoke/LambdaMetafactory.metafactory(...)
```

```
How a lambda is linked and run:

  1. COMPILE TIME
     javac moves the lambda body into a private synthetic method:  lambda$gross$0
     (static if it captures nothing from 'this', instance method otherwise)
     and puts an 'invokedynamic' instruction where the lambda appears.

  2. FIRST EXECUTION OF THAT invokedynamic (linkage, once per call site)
     JVM -> bootstrap method LambdaMetafactory.metafactory(...)
         -> creates a hidden class (JDK 15+) that implements Function
         -> returns a CallSite bound to a factory for that class

  3. EVERY LATER EXECUTION
     the CallSite factory runs:
       non-capturing lambda -> returns the SAME cached instance (no allocation)
       capturing lambda     -> new instance holding the captured values
```

## 13.2 Capturing vs Non-Capturing: The Allocation Story

| Lambda | Captures | Allocation per evaluation | Example |
|---|---|---|---|
| Non-capturing | Nothing | **None**: one shared instance | `s -> s.trim()`, `String::length` |
| Captures locals | Copies of effectively-final locals | One small object (often removed by escape analysis) | `e -> e.salary() > threshold` |
| Captures `this` | The enclosing instance | One object that **keeps `this` reachable** | `p -> p.multiply(vat)` (field access) |
| Bound method ref | The receiver, evaluated **at creation** | One object | `service::process`, `System.out::println` |

```java
// Method reference vs lambda: when is the receiver evaluated?
Service svc = null;
Runnable r1 = () -> svc.run();   // compiles (svc is effectively final); NPE happens only when r1.run() is called
Runnable r2 = svc::run;          // NPE RIGHT HERE: the receiver is null-checked when the reference is created
```

> **Architect's Note:** A lambda captures `this` **only if it uses** an instance member. An anonymous inner class has historically held a reference to its enclosing instance whether it used it or not. That is why lambdas registered as listeners or cache loaders cause fewer leaks. But a lambda that touches *any* field pins the whole enclosing object. If you register a lambda from a request-scoped or prototype bean into a singleton cache or event bus, you have built a memory leak. Copy the needed field into a local variable first, so the lambda captures only that value.

## 13.3 Lambda vs Anonymous Inner Class

| Aspect | Anonymous inner class | Lambda |
|---|---|---|
| Class file | `Outer$1.class` on disk, loaded like any class | No class file; hidden class created at link time |
| Meaning of `this` | The anonymous instance | The enclosing instance |
| Can declare state (fields) | Yes | No |
| Can implement interfaces with several abstract methods / abstract classes | Yes | No, only functional interfaces |
| Allocation | New object at every evaluation | Non-capturing: singleton |
| Shadowing local variables | Allowed | Compile error: lambda parameters cannot shadow enclosing locals |
| Stack trace frame | `Outer$1.apply` | `Outer.lambda$method$0` |

## 13.4 Why "Effectively Final"?

Captured locals are **copied** into the lambda object. If the language allowed you to change the original after capture, the lambda would see a stale copy, or, if it ran on another thread, there would be a data race on a stack variable. Java forbids the situation instead of defining confusing behaviour.

```java
// X The "array/Atomic holder" hack compiles but brings back shared mutable state
int[] counter = {0};
orders.parallelStream().forEach(o -> counter[0]++);         // data race: lost updates

AtomicInteger count = new AtomicInteger();
orders.parallelStream().forEach(o -> count.incrementAndGet()); // correct but contended; still a smell

// [ok] Express the reduction instead
long count = orders.parallelStream().filter(Order::isPaid).count();
```

> **Production Insight:** Stack traces from deep pipelines show frames like `lambda$enrich$3` and many `ReferencePipeline$3$1.accept` lines. To keep incidents easy to debug, **extract non-trivial lambdas into named private methods** and pass them as method references (`.map(this::enrichWithPricing)`). The stack trace then names the business step.

## 13.5 Startup and Footprint Considerations

- Each lambda call site is linked lazily, the first time it runs. A service with thousands of lambdas pays a small per-site cost during warm-up. This is visible in serverless or CLI cold starts and does not matter for long-running services.
- Class Data Sharing (AppCDS / CDS archives) and GraalVM native-image move this linkage to build time. Use them if you need fast startup (for example AWS Lambda).
- Serializable lambdas (`(Runnable & Serializable) () -> ...`) are fragile. The serialized form depends on the synthetic method name, which changes when you reorder lambdas in the source. **Never send lambdas over the wire or store them in a session.**

---

# Part 14: Default and Static Interface Methods

> Default methods let the JDK add `stream()`, `forEach()`, `removeIf()`, `Map.computeIfAbsent()` and the `Comparator` combinators to interfaces that had existed for 15 years without breaking every implementation. For an architect, the main use is **evolving a published API** without breaking existing implementations.

## 14.1 Syntax Recap

```java
public interface PaymentGateway {

    PaymentResult charge(ChargeRequest request);              // abstract: the contract

    default PaymentResult chargeWithRetry(ChargeRequest request, int attempts) {   // behaviour shared by all implementations
        RuntimeException last = null;
        for (int i = 0; i < attempts; i++) {
            try { return charge(request); }
            catch (TransientGatewayException e) { last = e; }
        }
        throw last;
    }

    static PaymentGateway noop() {                            // factory; NOT inherited by implementers
        return req -> PaymentResult.skipped(req.id());
    }

    // Java 9+: private helper shared by default methods
    private void audit(String event) { /* ... */ }
}
```

## 14.2 Diamond Resolution Rules

When a class inherits the same method signature from several places, the compiler applies three rules in order:

```
Rule 1: CLASSES WIN
        A method declared in the class or any superclass beats every interface default.

Rule 2: MORE SPECIFIC INTERFACE WINS
        If B extends A and both supply a default, B's version wins.

Rule 3: OTHERWISE: COMPILE ERROR
        The class must override the method and may delegate explicitly with X.super.method().
```

```java
interface Auditable  { default String describe() { return "auditable"; } }
interface Versioned  { default String describe() { return "versioned"; } }

// X Compile error: class Document inherits unrelated defaults for describe()
// class Document implements Auditable, Versioned { }

// [ok] Resolve explicitly
class Document implements Auditable, Versioned {
    @Override
    public String describe() {
        return Auditable.super.describe() + "+" + Versioned.super.describe();
    }
}
```

```
Diamond:                 A.describe() (default)
                         ^            ^
                         |            |
          B extends A (overrides)   C extends A (no override)
                         ^            ^
                         +-----+------+
                               |
                        class D implements B, C
  -> D gets B.describe(): B is more specific than A (Rule 2), and C only re-exposes A's version.
```

### Restrictions Worth Knowing

| Restriction | Reason |
|---|---|
| A default method cannot override `equals`, `hashCode` or `toString` | Rule 1 means `Object`'s versions always win, so such a default could never be called. The compiler rejects it. |
| Default methods cannot be `final` or `synchronized` | Implementers must be able to override them; locking belongs to the implementation. |
| Static interface methods are not inherited | `List.of()` works, `ArrayList.of()` does not compile. This avoids clashes. |
| Interfaces have no instance state | Default methods can only work through other interface methods. |

## 14.3 API Evolution Strategy

```
Evolving a published interface (library, SPI, shared module):

  v1:  interface OrderListener { void onCreated(Order o); }
  v2:  interface OrderListener {
           void onCreated(Order o);
           default void onCancelled(Order o) { }      // new event: implementations from v1 still compile and run
       }
```

| Technique | Use for | Caution |
|---|---|---|
| New default method with no-op or derived behaviour | Adding optional callbacks or convenience methods | Pick a name that existing implementations are unlikely to already have with different semantics |
| Default method that calls existing abstract methods | Convenience APIs (`Comparator.reversed()`, `thenComparing`) | Implementations may have a faster way; document that it can be overridden |
| Static factory on the interface | `Comparator.comparing`, `Map.of`, `PaymentGateway.noop()` | Keep them pure and stateless |
| Replace an "Adapter" abstract class with default methods | Spring 5 deprecated `WebMvcConfigurerAdapter` because `WebMvcConfigurer` now has defaults for every method | Implementers can then extend a different base class |

> **Production Insight:** A default method is a **behaviour change shipped into other people's classes**. In Java 8, `Collections.sort(list)` started to delegate to the new `List.sort()` default method, and `ArrayList.sort` increments `modCount`. Code that sorted a list while iterating over it had worked by accident, and after the JDK upgrade it began throwing `ConcurrentModificationException`. Treat a new default method in a shared library like a new public method on every implementing class: release notes, a minor version bump, and a run of the downstream test suites.

> **Architect's Note:** Do not use default methods to add multiple inheritance of *business logic* across domain types. Interfaces have no state, so the logic ends up reaching for static singletons or calling getters through the interface. Use composition for domain behaviour, and keep default methods for API ergonomics and evolution.

---

# Part 15: The java.time API in Production

> `java.time` (JSR-310) replaced `Date`, `Calendar` and `SimpleDateFormat`. Its types are immutable and thread-safe, and each one models a different idea. Most production time bugs come from picking the **wrong type**, not from using the API wrongly.

## 15.1 Choosing the Right Type

| Type | Represents | Has zone/offset? | Typical use | Avoid for |
|---|---|---|---|---|
| `Instant` | A point on the UTC timeline (nanosecond precision) | Always UTC | Event timestamps, `createdAt`, audit, expiry, logs, Kafka events | Display to users |
| `LocalDate` | A calendar date with no time | No | Birthdays, business dates, invoice date, "valid until 2025-03-31" | Points in time |
| `LocalTime` | A wall-clock time | No | Store opening hours, "send daily digest at 09:00" | Points in time |
| `LocalDateTime` | Date + wall-clock time, **no zone** | No | Future appointments *together with* a separate `ZoneId` column; UI input before the zone is applied | **Timestamps**: it does NOT identify an instant |
| `OffsetDateTime` | Date-time + fixed offset (`+05:30`) | Fixed offset | API payloads (ISO-8601 with offset), JDBC `TIMESTAMP WITH TIME ZONE` | Scheduling future local events (offsets change with DST) |
| `ZonedDateTime` | Date-time + region (`Europe/Paris`) with DST rules | Region rules | Calendar arithmetic in a user's zone; recurring schedules | Persistence (JDBC has no standard mapping) |
| `Duration` | Exact amount of seconds and nanoseconds | - | Timeouts, SLAs, TTLs | "1 month" |
| `Period` | Years, months and days on the calendar | - | Subscriptions, "+1 month" billing | Exact elapsed time |

```
Rule of thumb:
  Something HAPPENED at a moment            -> Instant
  Something WILL happen at a local time     -> LocalDateTime + ZoneId (stored separately)
  A date with no time on it                 -> LocalDate
  Showing time to a human                   -> ZonedDateTime in the user's zone, at the edge only
```

## 15.2 Storing Time in the Database

| Java type | PostgreSQL | MySQL 8 | Notes |
|---|---|---|---|
| `Instant` | `timestamptz` | `TIMESTAMP` / `DATETIME(6)` with a UTC convention | PostgreSQL `timestamptz` stores UTC and converts using the session time zone; it does **not** store the zone |
| `OffsetDateTime` | `timestamptz` | `DATETIME(6)` + convention | JDBC 4.2 standard mapping for `TIMESTAMP WITH TIME ZONE` |
| `LocalDateTime` | `timestamp` | `DATETIME(6)` | Correct only if a zone is stored alongside, or the column is defined as "UTC by convention" |
| `LocalDate` | `date` | `DATE` | Safe |
| `ZoneId` | `varchar(64)` (via `AttributeConverter`) | `VARCHAR(64)` | Store IANA ids (`Asia/Kolkata`), never abbreviations like `IST` (ambiguous) |

```yaml
# application.yml -- make JVM, JDBC and Jackson agree on UTC
spring:
  jpa:
    properties:
      hibernate:
        jdbc:
          time_zone: UTC          # Hibernate binds and reads timestamps as UTC, whatever the JVM default zone
  jackson:
    serialization:
      write-dates-as-timestamps: false   # ISO-8601 strings, not epoch numbers (already the Spring Boot default)
    time-zone: UTC
```

```java
@Entity
@Table(name = "payments")
public class Payment {
    @Id @GeneratedValue private Long id;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;                 // the moment it happened

    @Column(nullable = false)
    private LocalDate valueDate;               // business date, no time

    private LocalDateTime scheduledLocalTime;  // the time the user chose...
    private String scheduledZone;              // ...in this zone: "Europe/London"

    public ZonedDateTime scheduledAt() {
        return scheduledLocalTime.atZone(ZoneId.of(scheduledZone));   // DST rules applied when read
    }
}
```

> **Architect's Note:** For **future** local events (a meeting at 10:00 in London next July), store `LocalDateTime` + `ZoneId`, **not** an `Instant`. Governments change DST rules, and the JDK ships updated tz data (`tzupdater`, JDK updates). If you turned the time into an instant when it was saved, a rule change moves the meeting to 09:00 or 11:00 local time. For **past** events, always store the `Instant`.

### Jackson Configuration

```java
// Spring Boot auto-configures JavaTimeModule. For a hand-built ObjectMapper (e.g. in a library or test):
ObjectMapper mapper = JsonMapper.builder()
    .addModule(new JavaTimeModule())
    .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
    .build();

public record PaymentResponse(
    long id,
    Instant createdAt,                                   // "2025-03-30T01:15:00Z"
    LocalDate valueDate,                                 // "2025-03-30"
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "uuuu-MM-dd'T'HH:mm:ssXXX")
    OffsetDateTime displayTime) { }
```

> **Production Insight:** By default Jackson's `DeserializationFeature.ADJUST_DATES_TO_CONTEXT_TIME_ZONE` is **enabled**. An incoming `OffsetDateTime` of `2025-01-10T10:00+05:30` is therefore normalized to `04:30Z`. The instant is still correct, but the client's original offset is gone. If you need to keep the offset (for example in legal or audit records), disable that feature or store the original string as well.

## 15.3 DST and Calendar Bugs

```java
ZoneId paris = ZoneId.of("Europe/Paris");
// DST starts 2025-03-30 at 02:00 -> clocks jump to 03:00

ZonedDateTime before = ZonedDateTime.of(2025, 3, 29, 12, 0, 0, 0, paris);

before.plusDays(1);    // 2025-03-30T12:00+02:00  -> same wall-clock time (calendar arithmetic)
before.plusHours(24);  // 2025-03-30T13:00+02:00  -> exactly 24h later; wall clock moved by 1h

// Gap: 02:30 does not exist that day -> java.time moves it forward by the length of the gap
ZonedDateTime gap = ZonedDateTime.of(LocalDateTime.of(2025, 3, 30, 2, 30), paris);
// -> 2025-03-30T03:30+02:00

// Overlap (autumn): 02:30 happens twice -> by default the EARLIER offset is used
ZonedDateTime overlap = ZonedDateTime.of(LocalDateTime.of(2025, 10, 26, 2, 30), paris);
overlap.withLaterOffsetAtOverlap();  // pick the second occurrence explicitly
```

| Bug | Symptom | Prevention |
|---|---|---|
| A daily job scheduled at 02:30 local in a zone with DST | Skipped once a year (gap) or run twice (overlap) | Schedule in UTC, or outside 01:00-03:00 local; make jobs idempotent |
| `LocalDateTime.now()` used as a timestamp | Duplicate or out-of-order audit rows after a DST change or between servers in different zones | Use `Instant.now(clock)` |
| `Duration.ofDays(30)` for "one month" | Billing drifts from calendar months | Use `Period.ofMonths(1)` together with `LocalDate` |
| `DateTimeFormatter.ofPattern("YYYY-MM-dd")` | In the last days of December the year prints as next year (`YYYY` = week-based year) | Use `yyyy`, or `uuuu` with `ResolverStyle.STRICT` |
| `LocalDate.now()` on a UTC server for an Indian user at 02:00 IST | "Today" is wrong for 5.5 hours of the day | `LocalDate.now(clock.withZone(userZone))` |
| JVM default zone differs between environments | Tests pass locally, fail in CI or containers | Run with `-Duser.timezone=UTC` and never rely on `ZoneId.systemDefault()` in business logic |

## 15.4 Clock Injection for Testability

Any code that calls `Instant.now()` or `LocalDate.now()` with no arguments cannot be tested deterministically. Inject a `java.time.Clock`.

```java
@Configuration
public class TimeConfig {
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}

@Service
@RequiredArgsConstructor
public class SubscriptionService {
    private final Clock clock;
    private final SubscriptionRepository repo;

    public boolean isExpired(Subscription s) {
        return s.expiresAt().isBefore(Instant.now(clock));
    }

    public LocalDate nextBillingDate(Subscription s, ZoneId customerZone) {
        LocalDate today = LocalDate.now(clock.withZone(customerZone));
        return today.plus(Period.ofMonths(1));
    }
}
```

```java
class SubscriptionServiceTest {

    private final Instant fixedNow = Instant.parse("2025-03-30T00:30:00Z");
    private final Clock clock = Clock.fixed(fixedNow, ZoneOffset.UTC);
    private final SubscriptionService service = new SubscriptionService(clock, mock(SubscriptionRepository.class));

    @Test
    void expiredOneSecondAgo() {
        var sub = new Subscription(fixedNow.minusSeconds(1));
        assertThat(service.isExpired(sub)).isTrue();
    }

    @Test
    void billingDateUsesCustomerLocalDate() {
        // 00:30Z is already 06:00 on 30 March in Asia/Kolkata
        var sub = new Subscription(fixedNow.plusSeconds(86_400 * 30));
        assertThat(service.nextBillingDate(sub, ZoneId.of("Asia/Kolkata")))
            .isEqualTo(LocalDate.of(2025, 4, 30));
    }
}
```

> **Architect's Note:** Add an ArchUnit rule (or a Checkstyle / Error Prone check) that forbids the no-argument `Instant.now()`, `LocalDate.now()`, `LocalDateTime.now()` and `System.currentTimeMillis()` in the domain and service packages. Time then becomes an explicit dependency, just like a repository. This also makes "time travel" tests (expiry, grace periods, month-end) cheap to write.

---

# Part 16: CompletableFuture -- The API-Design View

> `CompletableFuture` also arrived in Java 8 and is designed around the same functional interfaces as streams. This part covers only **how to design APIs with it** and the decisions an architect owns. Thread pools, executors and the full concurrency model are covered in the *Java Multithreading Mastering Guide*.

## 16.1 It Is a Pipeline, Like a Stream

| Stream operation | CompletableFuture equivalent | Meaning |
|---|---|---|
| `map` | `thenApply` | Transform the result |
| `flatMap` | `thenCompose` | Chain another async call that returns a future |
| `forEach` / `peek` | `thenAccept` / `whenComplete` | Side effect on completion |
| Combining two results | `thenCombine` | Join two independent async results |
| `Optional.orElseGet` | `exceptionally` / `handle` | Recover from failure |
| Terminal op | `join()` / `get()` | Block for the result. In a request thread, only at the edge, and with a timeout |

```java
public CompletableFuture<OrderView> loadOrderView(long orderId) {
    CompletableFuture<Order> order =
        CompletableFuture.supplyAsync(() -> orderClient.get(orderId), ioExecutor);

    CompletableFuture<Customer> customer = order
        .thenCompose(o -> CompletableFuture.supplyAsync(() -> customerClient.get(o.customerId()), ioExecutor));

    CompletableFuture<List<Shipment>> shipments =
        CompletableFuture.supplyAsync(() -> shippingClient.byOrder(orderId), ioExecutor)
            .completeOnTimeout(List.of(), 300, TimeUnit.MILLISECONDS);     // Java 9: degrade gracefully

    return order.thenCombine(customer, OrderView::partial)
        .thenCombine(shipments, OrderView::withShipments)
        .orTimeout(2, TimeUnit.SECONDS);                                  // Java 9: hard deadline
}
```

## 16.2 Design Decisions an Architect Owns

| Decision | Recommendation | Why |
|---|---|---|
| Default executor | **Always pass an executor** to `*Async` methods | Without one, `supplyAsync` runs on `ForkJoinPool.commonPool()`, which parallel streams across the whole JVM share. Blocking I/O there starves everyone (see Part 23.1) |
| Return type in interfaces | `CompletionStage<T>` for published APIs, `CompletableFuture<T>` inside a module | Any caller holding a `CompletableFuture` can call `complete()` or `obtrudeValue()` on it, and you cannot stop them. `CompletionStage` exposes only composition |
| Timeouts | Every remote call gets `orTimeout` / `completeOnTimeout` (Java 9+) | A future with no deadline is a resource leak waiting to happen |
| Cancellation | Do not rely on `cancel(true)` | It completes the future exceptionally but does **not** interrupt the running task |
| Exceptions | Unwrap `CompletionException` (from `join`) and `ExecutionException` (from `get`) at one boundary | The real cause is in `getCause()`. Log that, not the wrapper |
| Context propagation | Wrap the executor so it copies MDC, security context and tracing context | `ThreadLocal`-based context is lost when work moves to another thread |
| Java 21 | Consider virtual threads plus plain blocking code before reaching for complex future chains | Simpler stack traces and debugging. Keep futures for fan-out/fan-in and deadlines |

```java
// Unwrap once, at the edge
try {
    return loadOrderView(id).join();
} catch (CompletionException e) {
    Throwable cause = e.getCause();
    if (cause instanceof TimeoutException) throw new GatewayTimeoutException(id);
    if (cause instanceof NotFoundException nf) throw nf;
    throw new UpstreamFailureException(cause);
}
```

> **Architect's Note:** `thenApply` (without *Async*) runs either on the thread that completed the previous stage or, if that stage had already completed, **on the calling thread**. A "cheap" `thenApply` that turns out to call a slow mapper can therefore run on an HTTP client's I/O event-loop thread and stall it. Inside reactive or NIO clients, use the `*Async` variants with an explicit executor for anything that is not trivial.

---

# Part 17: Stream Internals -- Spliterator, Sink Chain and Flags

> To reason about stream performance, laziness and short-circuiting, you need the real execution model. The pipeline is a linked list of **stages**. The terminal operation turns it into a chain of **Sinks** and pushes the elements from a **Spliterator** through that chain.

## 17.1 Building the Pipeline (Nothing Runs Yet)

```java
long n = orders.stream()               // Head          (source stage, holds the Spliterator)
    .filter(Order::isPaid)             // StatelessOp   (flags: NOT_SIZED)
    .map(Order::total)                 // StatelessOp   (flags: NOT_SORTED, NOT_DISTINCT)
    .sorted()                          // StatefulOp    (flags: IS_SORTED) <- a barrier
    .limit(10)                         // StatefulOp    (flags: IS_SHORT_CIRCUIT)
    .count();                          // TerminalOp    -> evaluation starts here
```

```
Stage linked list (built left to right, each stage points to its upstream):

  Head(orders.spliterator)
    <- filter
         <- map
              <- sorted
                   <- limit
                        <- count (terminal)
```

## 17.2 Wrapping Sinks (Right to Left) and Pushing Data (Left to Right)

```java
// The Sink protocol (java.util.stream.Sink, simplified)
interface Sink<T> extends Consumer<T> {
    default void begin(long size) {}             // "get ready, about this many elements (-1 = unknown)"
    void accept(T t);                            // one element
    default void end() {}                        // "no more elements"
    default boolean cancellationRequested() { return false; }   // short-circuit signal
}

// How map() wraps the downstream sink (close to the real JDK code)
Sink<P_OUT> opWrapSink(int flags, Sink<R> downstream) {
    return new Sink.ChainedReference<P_OUT, R>(downstream) {
        @Override public void accept(P_OUT u) {
            downstream.accept(mapper.apply(u));          // a direct call: no intermediate collection
        }
    };
}
```

```
Terminal op calls wrapSink() from the LAST stage back to the FIRST:

  countSink  <- limitSink(countSink) <- sortSink(limitSink) <- mapSink(sortSink) <- filterSink(mapSink)

Then copyInto() drives the source:

  if (pipeline has no short-circuit op)
      sink.begin(size);  spliterator.forEachRemaining(sink);  sink.end();
  else
      sink.begin(size);
      do { } while (!sink.cancellationRequested() && spliterator.tryAdvance(sink));
      sink.end();

Element flow for ONE order:
  spliterator --accept--> filterSink --accept--> mapSink --accept--> sortSink (BUFFERS, stops here)
```

### Why `sorted()` Is a Barrier

```
sortSink.begin(size)   -> allocates a buffer (sized array if SIZED, otherwise an ArrayList)
sortSink.accept(x)     -> buffer.add(x)                  // nothing goes downstream yet
sortSink.end()         -> buffer.sort(comparator);
                          downstream.begin(buffer.size());
                          for each x: if downstream.cancellationRequested() break; downstream.accept(x);
                          downstream.end();
```

Consequences:
- Everything **upstream** of `sorted()` runs over **all** elements before `limit(10)` sees anything. `sorted().limit(10)` is O(n log n) time and O(n) memory, not O(10).
- Short-circuiting **downstream** of the barrier still works: `limit` stops the replay after 10 elements.
- `peek()` placed before `sorted()` logs every element, while `peek()` after it logs at most 10. Logs read in a confusing order when you are debugging.
- `distinct()` is a partial barrier. It keeps a `HashSet` of every element it has seen (memory O(distinct n)), but it passes elements on immediately in sequential mode.

## 17.3 Stream Flags: The Optimizations You Get for Free

Each stage sets or clears flags (`SIZED`, `SORTED`, `DISTINCT`, `ORDERED`, `SHORT_CIRCUIT`). Terminal and stateful ops read them:

| Situation | What the library does |
|---|---|
| `treeSet.stream().sorted()` (natural order) | The source is already `SORTED`, so `sorted()` is a no-op |
| `set.stream().distinct()` | The source is already `DISTINCT`, so `distinct()` is a no-op |
| `list.stream().map(f).count()` (Java 9+) | The pipeline is `SIZED`, so `count()` returns the size **without running `map`** |
| `list.stream().map(f).toArray()` | A `SIZED` pipeline allocates the exact array once |
| `.unordered()` on a parallel stream | Lets `distinct`, `limit` and `findAny` drop encounter-order bookkeeping |

> **Production Insight:** Since Java 9, `list.stream().peek(this::audit).count()` may **never call `audit`**, because the count can be computed from the size. The same applies to `map` with side effects. This is legal: the specification says side effects in behavioural parameters are not guaranteed to run. Code that "worked on Java 8" broke on upgrade. **Never put required side effects in intermediate operations.**

> **Production Insight:** In Java 8, `flatMap` was not lazy with respect to short-circuiting. `Stream.of(1).flatMap(i -> Stream.iterate(0, x -> x + 1)).findFirst()` **never terminates** on Java 8, because the inner stream is pushed completely. JDK 10 fixed this (JDK-8075939). If you still run Java 8 code, do not `flatMap` into large or infinite inner streams and rely on `limit`/`findFirst` to stop early.

## 17.4 Spliterator: The Source Abstraction

```java
public interface Spliterator<T> {
    boolean tryAdvance(Consumer<? super T> action);        // process ONE element, if any
    default void forEachRemaining(Consumer<? super T> action);  // bulk traversal (faster)
    Spliterator<T> trySplit();                             // hand off about half to another thread, or null
    long estimateSize();
    int characteristics();
}
```

| Characteristic | Meaning | Who sets it |
|---|---|---|
| `ORDERED` | Elements have a defined encounter order | `List`, arrays, `LinkedHashSet`, `Stream.iterate` |
| `DISTINCT` | No two elements are `equals` | `Set` sources |
| `SORTED` | Encounter order follows a comparator | `TreeSet`, `SortedMap` key sets |
| `SIZED` | `estimateSize()` is exact | Arrays, `ArrayList`, `HashSet` |
| `SUBSIZED` | Every split part is also `SIZED` | Arrays, `ArrayList`, ranges (not `HashSet`) |
| `NONNULL` | Elements are never null | Concurrent collections, primitive sources |
| `IMMUTABLE` | The source cannot change during traversal | `List.of`, `CopyOnWriteArrayList` |
| `CONCURRENT` | The source may be modified concurrently and safely | `ConcurrentHashMap` views, `ConcurrentLinkedQueue` |

### Source Splitting Quality (Decides Parallel Speed-Up)

| Source | Splits | Parallel suitability |
|---|---|---|
| Arrays, `ArrayList`, `IntStream.range` | O(1) halving by index, exact sizes | Excellent |
| `HashSet`, `HashMap` views | By bucket ranges, sizes estimated | Good |
| `TreeSet`, `TreeMap` | By subtree | Good |
| `LinkedList`, `Iterator`-based, `Stream.iterate`, `BufferedReader.lines()` | Copies batches into arrays (1024, 2048, ...) | Poor |
| `Files.lines()` (JDK 9+, UTF-8 / ISO-8859-1 / US-ASCII) | Memory-mapped, splits on line boundaries | Good |

## 17.5 Writing a Custom Spliterator: Lazily Paged Source

A common production need is to stream an unbounded or remote result set (REST API pages, S3 listings, keyset-paged SQL) **without loading everything at once**.

```java
/** Lazily fetches pages using keyset pagination: next page = rows with id greater than the last seen id. */
public final class KeysetSpliterator<T> extends Spliterators.AbstractSpliterator<T> {

    private final BiFunction<Long, Integer, List<T>> pageFetcher;  // (afterId, limit) -> page
    private final ToLongFunction<T> idExtractor;
    private final int pageSize;

    private Iterator<T> current = Collections.emptyIterator();
    private long lastId = 0L;
    private boolean lastPage = false;

    public KeysetSpliterator(BiFunction<Long, Integer, List<T>> pageFetcher,
                             ToLongFunction<T> idExtractor, int pageSize) {
        super(Long.MAX_VALUE, ORDERED | NONNULL);   // size unknown: no SIZED
        this.pageFetcher = pageFetcher;
        this.idExtractor = idExtractor;
        this.pageSize = pageSize;
    }

    @Override
    public boolean tryAdvance(Consumer<? super T> action) {
        while (!current.hasNext()) {
            if (lastPage) return false;
            List<T> page = pageFetcher.apply(lastId, pageSize);   // I/O happens only when needed
            lastPage = page.size() < pageSize;
            if (page.isEmpty()) return false;
            current = page.iterator();
        }
        T next = current.next();
        lastId = idExtractor.applyAsLong(next);
        action.accept(next);
        return true;
    }

    public static <T> Stream<T> stream(BiFunction<Long, Integer, List<T>> fetcher,
                                       ToLongFunction<T> id, int pageSize) {
        return StreamSupport.stream(new KeysetSpliterator<>(fetcher, id, pageSize), false);
    }
}

// Usage: process 50M invoices with bounded memory; short-circuiting stops fetching pages
long overdue = KeysetSpliterator
    .stream((afterId, limit) -> invoiceClient.fetchAfter(afterId, limit), Invoice::id, 1_000)
    .filter(Invoice::isOverdue)
    .limit(10_000)            // stops pulling pages once 10k are found
    .count();
```

> **Architect's Note:** Use **keyset** pagination (`WHERE id > :lastId ORDER BY id LIMIT :n`), not `OFFSET`, as the source of a stream. With OFFSET, rows inserted or deleted during the scan cause skipped or duplicated records, and every page gets slower (O(offset)). `AbstractSpliterator` gives you a usable `trySplit()` by buffering batches, but remote sources are I/O-bound, so keep these streams **sequential**.

## 17.6 Writing a Custom Collector with `Collector.of`

```java
// Collector<T, A, R>:  T = element type, A = mutable accumulator, R = result
//   supplier()      -> new A                         (called once per thread or segment in parallel)
//   accumulator()   -> (A, T) -> void                (add one element)
//   combiner()      -> (A, A) -> A                   (merge two partial results: parallel only)
//   finisher()      -> A -> R                        (skipped if IDENTITY_FINISH)
//   characteristics -> CONCURRENT, UNORDERED, IDENTITY_FINISH
```

### Example 1: Top-N Without Sorting Everything (O(n log k), O(k) Memory)

```java
public final class MoreCollectors {

    /** Keeps the n greatest elements by cmp. Replaces sorted(cmp.reversed()).limit(n). */
    public static <T> Collector<T, ?, List<T>> topN(int n, Comparator<? super T> cmp) {
        return Collector.<T, PriorityQueue<T>, List<T>>of(
            () -> new PriorityQueue<>(n + 1, cmp),                       // min-heap: smallest of the top-n at the head
            (heap, t) -> { heap.offer(t); if (heap.size() > n) heap.poll(); },
            (left, right) -> {                                           // parallel merge
                for (T t : right) { left.offer(t); if (left.size() > n) left.poll(); }
                return left;
            },
            heap -> {
                List<T> result = new ArrayList<>(heap);
                result.sort(cmp.reversed());
                return result;
            });
    }
}

List<Order> top10 = orders.stream()
    .collect(MoreCollectors.topN(10, Comparator.comparing(Order::total)));
```

### Example 2: Money Statistics in One Pass (BigDecimal-Safe)

```java
public final class MoneyStats {
    private long count;
    private BigDecimal sum = BigDecimal.ZERO;
    private BigDecimal min, max;

    void add(BigDecimal v) {
        count++;
        sum = sum.add(v);
        min = (min == null || v.compareTo(min) < 0) ? v : min;
        max = (max == null || v.compareTo(max) > 0) ? v : max;
    }

    MoneyStats merge(MoneyStats o) {
        if (o.count == 0) return this;
        if (count == 0) return o;
        count += o.count;
        sum = sum.add(o.sum);
        min = min.min(o.min);
        max = max.max(o.max);
        return this;
    }

    public BigDecimal average() {
        return count == 0 ? BigDecimal.ZERO : sum.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_EVEN);
    }

    public static Collector<BigDecimal, MoneyStats, MoneyStats> collector() {
        return Collector.of(MoneyStats::new, MoneyStats::add, MoneyStats::merge,
                            Collector.Characteristics.IDENTITY_FINISH);
    }
}

Map<String, MoneyStats> statsByRegion = orders.stream()
    .collect(Collectors.groupingBy(Order::region,
             Collectors.mapping(Order::total, MoneyStats.collector())));
```

### Collector Contract Checklist

| Requirement | What breaks if violated |
|---|---|
| The combiner must be **associative**, and the supplier must produce an **identity** | Parallel results differ from sequential ones, and the bug shows up only under load |
| Do not declare `CONCURRENT` unless the accumulator is thread-safe *and* the result container is shared | Data races, lost elements |
| Declare `UNORDERED` only if the result does not depend on encounter order | Wrong results for order-sensitive data |
| `IDENTITY_FINISH` only if `A` can be cast to `R` without changes | `ClassCastException` |
| Do not mutate elements inside the accumulator | Hidden coupling between stream and domain state |

---

# Part 18: Stream Performance -- With Numbers

> "Streams are slow" and "streams are free" are both wrong. Below are **indicative** results from a JMH run (JDK 21, 8-core x86 laptop, `-Xmx2g`). Absolute numbers will differ on your hardware. The **ratios** are what to remember, and you should always measure your own workload.

## 18.1 A Proper JMH Benchmark

```java
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@State(Scope.Benchmark)
@Warmup(iterations = 5, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(value = 2, jvmArgs = {"-Xms2g", "-Xmx2g"})
public class SumOfEvenSquaresBenchmark {

    @Param({"100", "10000", "1000000"})
    int size;

    int[] primitives;
    List<Integer> boxed;

    @Setup
    public void setUp() {
        primitives = ThreadLocalRandom.current().ints(size, 0, 1_000).toArray();
        boxed = Arrays.stream(primitives).boxed().toList();
    }

    @Benchmark
    public long forLoop() {
        long sum = 0;
        for (int v : primitives) if ((v & 1) == 0) sum += (long) v * v;
        return sum;                                  // return the result so the JIT cannot remove the work
    }

    @Benchmark
    public long intStream() {
        return Arrays.stream(primitives).filter(v -> (v & 1) == 0).asLongStream().map(v -> v * v).sum();
    }

    @Benchmark
    public long boxedStream() {
        return boxed.stream().filter(v -> v % 2 == 0).map(v -> (long) v * v).reduce(0L, Long::sum);
    }

    @Benchmark
    public long parallelIntStream() {
        return Arrays.stream(primitives).parallel().filter(v -> (v & 1) == 0).asLongStream().map(v -> v * v).sum();
    }
}
```

## 18.2 Indicative Results (Average Time, Lower Is Better)

| Benchmark | n = 100 | n = 10,000 | n = 1,000,000 |
|---|---|---|---|
| `forLoop` (int[]) | ~0.05 us | ~4 us | ~400 us |
| `intStream` | ~0.15 us | ~5 us | ~450 us |
| `boxedStream` (`List<Integer>`) | ~0.4 us | ~30 us | ~4,000 us |
| `parallelIntStream` (8 cores) | ~8 us | ~12 us | ~90 us |

What these numbers show:
1. **The primitive stream comes close to a loop** once n is large enough to amortize pipeline setup. Writing a loop "for speed" over an `IntStream` rarely matters.
2. **Boxing costs about 10x.** That comes from `Integer` allocation, pointer chasing and GC pressure. In practice, the biggest stream performance win is `mapToInt` / `mapToLong`.
3. **Parallel has a fixed cost of several microseconds** for task splitting, fork/join and thread wake-up. It loses badly at small n and wins only for large, splittable, CPU-bound work.
4. For tiny collections (fewer than about 100 elements) on a hot path called millions of times per second, the stream's fixed overhead (pipeline objects, lambda dispatch) is noticeable. This is the one place where a loop clearly wins.

## 18.3 The NQ Model for Parallel Streams

```
Parallel speed-up is plausible when:   N x Q  >  ~10,000
   N = number of elements
   Q = cost per element (roughly "how many simple operations" per element)

   N = 1,000,000,  Q = 1   (x * 2)            -> worth testing parallel
   N = 1,000,     Q = 1                       -> never parallel
   N = 1,000,     Q = 50,000 (crypto hash)    -> parallel can help a lot
   Any N, Q dominated by I/O (HTTP, JDBC)     -> NOT parallel streams: use an executor with bounded concurrency
```

## 18.4 When Loops Win

| Scenario | Why a loop is better |
|---|---|
| Very hot path with tiny collections | Fixed pipeline overhead dominates |
| You need early `return` / `break` from several nested levels | Streams need `anyMatch` gymnastics or exceptions |
| Index-based algorithms (sliding windows, two pointers, DP tables) | Streams have no index |
| Mutating several local accumulators at once | Usually clearer than a custom collector |
| Checked exceptions everywhere in the body | Avoids wrapper noise (Part 19) |

## 18.5 Allocation-Aware Stream Habits

```java
// 1. Collect to a pre-sized structure when the size is known
Map<Long, Customer> byId = customers.stream()
    .collect(Collectors.toMap(Customer::id, Function.identity(),
             (a, b) -> a, () -> new HashMap<>(customers.size() * 4 / 3 + 1)));

// 2. Prefer counting()/summingLong() downstream over toList() + size()
Map<Status, Long> counts = orders.stream()
    .collect(Collectors.groupingBy(Order::status, () -> new EnumMap<>(Status.class), Collectors.counting()));

// 3. Avoid re-streaming the same group several times (see Part 11.3): use one collector pass
Map<String, DoubleSummaryStatistics> stats = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment,
             Collectors.summarizingDouble(Employee::getSalary)));
```

> **Architect's Note:** Treat performance claims in code review the same way you would treat a bug report: ask for a JMH benchmark or a profile (async-profiler, JFR) from a production-like data shape. In most services, stream overhead is lost in the noise next to one database round-trip. The usual real problems are **boxing, accidental O(n^2) (a `contains` on a List inside a filter), and loading too much data**. Stream-versus-loop style is rarely the issue.

---

# Part 19: Exception Handling Strategies in Lambdas

> The `java.util.function` interfaces do not declare checked exceptions. The real design question is not "how do I make it compile?" but **"what should happen to the whole batch when one element fails?"**

## 19.1 First Decide the Failure Semantics

| Semantics | Meaning | Typical use | Technique |
|---|---|---|---|
| **Fail-fast** | The first failure aborts the whole operation | Transactions; anything where partial results are meaningless | Wrap into an unchecked exception and let it propagate |
| **Collect errors** | Process everything, then report all failures | Bulk imports, validation, batch APIs returning a per-item status | `Result`/`Either`/`Try` values, partitioned at the end |
| **Skip and record** | Drop bad items but count and log them | Analytics, log processing, best-effort enrichment | `flatMap` to an empty stream, plus a metric |
| **Fallback value** | Replace a failure with a default | Optional enrichment (missing avatar URL) | `Try.getOrElse`, or a `try/catch` returning the default |

## 19.2 Technique 1: Wrapping Into an Unchecked Exception (Fail-Fast)

```java
@FunctionalInterface
public interface ThrowingFunction<T, R> {
    R apply(T t) throws Exception;

    static <T, R> Function<T, R> unchecked(ThrowingFunction<T, R> f) {
        return t -> {
            try {
                return f.apply(t);
            } catch (IOException e) {
                throw new UncheckedIOException(e);                  // keep the type information for IO
            } catch (RuntimeException e) {
                throw e;                                            // do not double-wrap
            } catch (Exception e) {
                throw new IllegalStateException("Failed to process " + t, e);  // context in the message
            }
        };
    }
}

List<Invoice> invoices = paths.stream()
    .map(ThrowingFunction.unchecked(invoiceParser::parse))   // parse(Path) throws IOException
    .toList();
```

> **Architect's Note:** Some libraries offer "sneaky throw" helpers (lombok `@SneakyThrows`, or generic tricks that rethrow a checked exception without declaring it). They compile, but a checked exception then escapes from a method that does not declare it. `catch (IOException e)` blocks upstream become unreachable in the compiler's eyes, and Spring's `@Transactional` rollback rules (which by default roll back only on unchecked exceptions) see behaviour they did not expect. Allow sneaky throws only at framework edges, never in domain code.

## 19.3 Technique 2: A Result Type (Collect Errors)

```java
// Java 21: sealed interface + records + pattern-matching switch
public sealed interface Result<T> {

    record Ok<T>(T value) implements Result<T> { }
    record Err<T>(String input, Exception error) implements Result<T> { }

    @FunctionalInterface
    interface ThrowingSupplier<T> { T get() throws Exception; }

    static <T> Result<T> attempt(String input, ThrowingSupplier<T> work) {
        try {
            return new Ok<>(work.get());
        } catch (Exception e) {
            return new Err<>(input, e);
        }
    }

    default <R> Result<R> map(Function<? super T, ? extends R> f) {
        return switch (this) {
            case Ok<T> ok   -> new Ok<>(f.apply(ok.value()));
            case Err<T> err -> new Err<>(err.input(), err.error());
        };
    }
}
```

```java
// Bulk CSV import: valid rows are saved, invalid rows are reported back to the user
public ImportReport importCustomers(List<String> csvRows) {
    List<Result<Customer>> results = csvRows.stream()
        .map(row -> Result.attempt(row, () -> customerParser.parse(row)))
        .map(r -> r.map(customerValidator::normalize))
        .toList();

    List<Customer> ok = results.stream()
        .flatMap(r -> r instanceof Result.Ok<Customer> o ? Stream.of(o.value()) : Stream.empty())
        .toList();

    List<ImportError> errors = results.stream()
        .flatMap(r -> r instanceof Result.Err<Customer> e
                ? Stream.of(new ImportError(e.input(), e.error().getMessage()))
                : Stream.empty())
        .toList();

    customerRepository.saveAll(ok);
    return new ImportReport(ok.size(), errors);
}
```

## 19.4 Technique 3: Vavr `Try` / `Either`

If the team already uses Vavr (`io.vavr:vavr`), `Try` and `Either` provide the same model with a rich API:

```java
import io.vavr.control.Try;

List<Try<Invoice>> attempts = paths.stream()
    .map(p -> Try.of(() -> invoiceParser.parse(p))            // CheckedFunction0: may throw checked exceptions
                 .onFailure(e -> log.warn("Unparseable invoice {}", p, e)))
    .toList();

List<Invoice> parsed = attempts.stream()
    .filter(Try::isSuccess)
    .map(Try::get)
    .toList();

// Fallback for one specific exception type, rethrow others
Invoice inv = Try.of(() -> invoiceParser.parse(path))
    .recover(NoSuchFileException.class, e -> Invoice.missing(path))
    .get();
```

| Option | Pros | Cons |
|---|---|---|
| Wrapper to unchecked | Zero dependencies, simple | Fail-fast only; the original type is hidden in the cause |
| Own sealed `Result` | No dependency; exhaustive `switch` on Java 21 | You maintain a small library |
| Vavr `Try` / `Either` | Mature, rich combinators | Extra dependency; the team must learn its idioms; Vavr collections are a different API |
| Plain loop with `try/catch` | Most readable for complex error branches | Not composable |

> **Production Insight:** In a **parallel** stream, the first exception thrown is rethrown to the caller, but the other worker tasks may **keep running** until they notice the cancellation. If elements have side effects (emails, payments), some were already processed when the exception reached you. Make side-effecting batch operations **idempotent**, record per-item status, and do not use parallel streams for them.

---

# Part 20: Functional Design Patterns for Backend Systems

> Lambdas turn many Gang-of-Four patterns into a few lines: a function value replaces a one-method class hierarchy. Use them to remove boilerplate, not to hide control flow.

## 20.1 Strategy: A Map of Functions (or Spring Beans)

```java
public enum PaymentMethod { CARD, UPI, WALLET, BANK_TRANSFER }

@Component
public class FeeCalculator {

    private final Map<PaymentMethod, Function<BigDecimal, BigDecimal>> strategies = new EnumMap<>(Map.of(
        PaymentMethod.CARD,          amt -> amt.multiply(new BigDecimal("0.020")),
        PaymentMethod.UPI,           amt -> BigDecimal.ZERO,
        PaymentMethod.WALLET,        amt -> amt.multiply(new BigDecimal("0.015")),
        PaymentMethod.BANK_TRANSFER, amt -> new BigDecimal("5.00")
    ));

    public BigDecimal fee(PaymentMethod method, BigDecimal amount) {
        return Optional.ofNullable(strategies.get(method))
            .orElseThrow(() -> new UnsupportedPaymentMethodException(method))
            .apply(amount)
            .setScale(2, RoundingMode.HALF_UP);
    }
}
```

```java
// When strategies need dependencies, use beans: Spring injects Map<beanName, bean>
public interface ShippingQuoteProvider {
    Carrier carrier();
    Quote quote(Shipment s);
}

@Service
public class ShippingService {
    private final Map<Carrier, ShippingQuoteProvider> providers;

    public ShippingService(List<ShippingQuoteProvider> all) {
        this.providers = all.stream()
            .collect(Collectors.toMap(ShippingQuoteProvider::carrier, Function.identity(),
                (a, b) -> { throw new IllegalStateException("Two providers for " + a.carrier()); },
                () -> new EnumMap<>(Carrier.class)));
    }
}
```

> **Architect's Note:** The rule of thumb: **lambdas for stateless, one-line policies; beans for strategies that have dependencies, configuration or tests of their own.** Building the map in the constructor with a throwing merge function turns a wiring mistake (two beans for the same key) into a startup failure instead of a wrong price in production.

## 20.2 Decorator: Higher-Order Functions for Cross-Cutting Concerns

```java
public final class Decorators {

    public static <T, R> Function<T, R> logged(String name, Function<T, R> f) {
        return t -> {
            log.debug("{} <- {}", name, t);
            R r = f.apply(t);
            log.debug("{} -> {}", name, r);
            return r;
        };
    }

    public static <T, R> Function<T, R> timed(Timer timer, Function<T, R> f) {
        return t -> timer.record(() -> f.apply(t));        // Micrometer Timer.record(Supplier<T>)
    }

    public static <T, R> Function<T, R> retrying(int maxAttempts, Predicate<Throwable> retryable, Function<T, R> f) {
        return t -> {
            for (int attempt = 1; ; attempt++) {
                try {
                    return f.apply(t);
                } catch (RuntimeException e) {
                    if (attempt >= maxAttempts || !retryable.test(e)) throw e;
                }
            }
        };
    }
}

Function<String, RateQuote> fetchRate =
    Decorators.timed(fxTimer,
        Decorators.retrying(3, e -> e instanceof ResourceAccessException,
            Decorators.logged("fx-rate", fxClient::rateFor)));
```

> **Production Insight:** Hand-rolled decorators are good for small, local concerns. For retries, circuit breakers, bulkheads and rate limits across services, use **Resilience4j**. Its decorators are built the same way (`Decorators.ofSupplier(...).withRetry(...).withCircuitBreaker(...)`), and they come with metrics, configuration and jittered backoff that a hand-written loop lacks.

## 20.3 Chain of Responsibility: First Handler That Answers Wins

```java
// Each resolver may or may not be able to answer
List<Function<HttpRequest, Optional<Tenant>>> tenantResolvers = List.of(
    req -> Optional.ofNullable(req.header("X-Tenant-Id")).map(Tenant::of),
    req -> subdomainOf(req.host()).flatMap(tenantRepo::findBySubdomain),
    req -> jwtClaims(req).map(c -> c.get("tenant")).map(Tenant::of)
);

Tenant tenant = tenantResolvers.stream()
    .map(resolver -> resolver.apply(request))   // lazy: stops at the first non-empty result
    .flatMap(Optional::stream)                  // Java 9
    .findFirst()
    .orElseThrow(() -> new TenantNotResolvedException(request.path()));
```

## 20.4 Pipeline: Composing Processing Steps

```java
List<Function<Order, Order>> steps = List.of(
    pricing::applyListPrices,
    promotions::applyDiscounts,
    tax::applyTaxes,
    rounding::roundTotals
);

Function<Order, Order> pipeline = steps.stream()
    .reduce(Function.identity(), Function::andThen);    // identity.andThen(s1).andThen(s2)...

Order priced = pipeline.apply(draftOrder);
```

Steps can be reordered, feature-flagged (`filter(step -> flags.enabled(step.name()))`) or unit-tested on their own. Each step must **return a new immutable object** (records with `withX` methods), so the whole pipeline stays easy to reason about.

## 20.5 Execute-Around (Template Method Without Inheritance)

Spring is full of this pattern: `TransactionTemplate.execute(status -> ...)`, `JdbcTemplate.query(sql, rowMapper)`, `RestClient` exchange callbacks. Write your own for MDC or tenant context:

```java
public static <T> T withMdc(Map<String, String> context, Supplier<T> work) {
    Map<String, String> previous = MDC.getCopyOfContextMap();
    try {
        context.forEach(MDC::put);
        return work.get();
    } finally {
        if (previous == null) MDC.clear(); else MDC.setContextMap(previous);   // always restore
    }
}

InvoiceResult r = withMdc(Map.of("tenant", tenantId, "batchId", batchId),
                          () -> invoiceService.generate(batch));
```

## 20.6 Validation Rules Engine

```java
public record Violation(String code, String message) { }

@FunctionalInterface
public interface Rule<T> {
    Optional<Violation> check(T target);

    static <T> Rule<T> require(Predicate<? super T> condition, String code, String message) {
        return t -> condition.test(t) ? Optional.empty() : Optional.of(new Violation(code, message));
    }

    default Rule<T> onlyWhen(Predicate<? super T> applies) {
        return t -> applies.test(t) ? check(t) : Optional.empty();
    }
}

@Component
public class OrderRules {

    private final List<Rule<OrderRequest>> rules = List.of(
        Rule.require(o -> !o.lines().isEmpty(),                       "ORD-001", "Order must have at least one line"),
        Rule.require(o -> o.total().signum() > 0,                     "ORD-002", "Total must be positive"),
        Rule.<OrderRequest>require(o -> o.shippingAddress() != null,  "ORD-003", "Shipping address required")
            .onlyWhen(o -> o.deliveryType() == DeliveryType.SHIP),
        Rule.require(o -> o.lines().stream().allMatch(l -> l.quantity() <= 100),
                                                                      "ORD-004", "Max 100 units per line")
    );

    /** Collects ALL violations: the client fixes every problem in one round-trip. */
    public List<Violation> validate(OrderRequest order) {
        return rules.stream()
            .map(rule -> rule.check(order))
            .flatMap(Optional::stream)
            .toList();
    }
}
```

> **Architect's Note:** Keep **structural** validation (non-null, size, format) in Bean Validation annotations on the request DTO. Use a rule list like this for **business** rules that depend on several fields, configuration or reference data. Rules are plain data, so you can load thresholds from configuration, tag rules by country or tenant, and report which rule version rejected a request.

## 20.7 Memoization: and the `computeIfAbsent` Trap

```java
private final Map<String, ExchangeRate> cache = new ConcurrentHashMap<>();

public ExchangeRate rate(String pair) {
    return cache.computeIfAbsent(pair, fxClient::fetch);   // fetched once per key, atomically
}
```

| Pitfall | Effect | Fix |
|---|---|---|
| The mapping function calls `computeIfAbsent` on the **same map** again (recursive memoization, e.g. Fibonacci) | Java 8: possible infinite loop. Java 9+: `IllegalStateException: Recursive update` | Do not recurse inside `computeIfAbsent`; use a separate map or an explicit `get`/`putIfAbsent` |
| Slow I/O inside `computeIfAbsent` | Other writers to the same bin block for the whole remote call | Cache a `CompletableFuture<V>` instead, or use Caffeine (`LoadingCache`) |
| Unbounded map | Memory leak with high-cardinality keys | Caffeine with `maximumSize` / `expireAfterWrite` |

---

# Part 21: Streams in the Spring Stack -- Data Access, Mapping and Resource Safety

## 21.1 Spring Data JPA `Stream<T>` Repository Methods

When a batch job or export must read millions of rows, `findAll()` loads every entity into the heap and the persistence context. A streaming query method keeps a **database cursor** open and hydrates rows as you consume them.

```java
public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    @QueryHints({
        @QueryHint(name = "org.hibernate.fetchSize", value = "1000"),   // rows per network round-trip
        @QueryHint(name = "org.hibernate.readOnly",  value = "true")    // no dirty-checking snapshots
    })
    @Query("select e from AuditEvent e where e.createdAt >= :from order by e.id")
    Stream<AuditEvent> streamCreatedSince(@Param("from") Instant from);
}
```

```java
@Service
@RequiredArgsConstructor
public class AuditExportService {

    private final AuditEventRepository repo;
    private final EntityManager entityManager;

    @Transactional(readOnly = true)                 // REQUIRED: keeps the connection and cursor open
    public long exportCsv(Instant from, OutputStream out) throws IOException {
        long rows = 0;
        try (Stream<AuditEvent> events = repo.streamCreatedSince(from);       // REQUIRED: closes the cursor
             BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8))) {

            Iterator<AuditEvent> it = events.iterator();   // a plain loop lets IOException propagate cleanly
            while (it.hasNext()) {
                AuditEvent e = it.next();
                writer.write(toCsvLine(e));
                writer.newLine();
                entityManager.detach(e);                   // keep the persistence context from growing
                rows++;
            }
        }
        return rows;
    }
}
```

| Rule | What happens if ignored |
|---|---|
| Consume inside a transaction (`@Transactional(readOnly = true)`) | Spring Data throws `InvalidDataAccessApiUsageException`: a streaming query needs a surrounding transaction that keeps the connection open |
| Close the stream (try-with-resources) | The JDBC `ResultSet` and cursor stay open until the transaction ends; with manual transactions this leaks connections |
| Detach or clear periodically | Every hydrated entity stays in the first-level cache, so you get the `findAll()` OOM after all, only more slowly |
| Set a fetch size | The default driver fetch size may be 10 rows (Oracle) or "everything" (MySQL, PostgreSQL outside a transaction) |
| Do not call remote services per row inside the open transaction | The DB connection is held for minutes; the connection pool is exhausted |

### Driver-Specific Behaviour (Know Your Database)

| Database / driver | Cursor streaming behaviour |
|---|---|
| PostgreSQL (pgJDBC) | Honours `fetchSize` **only** when autocommit is off (inside a transaction) and the result set is forward-only. Otherwise the whole result set is buffered in memory |
| MySQL Connector/J | Buffers the whole result by default. Row-by-row streaming needs `fetchSize = Integer.MIN_VALUE`, or `useCursorFetch=true` in the JDBC URL plus a positive fetch size |
| Oracle | Default fetch size is 10: raise it (500-1000) or throughput suffers |

> **Architect's Note:** A streaming query holds **one pooled connection for the whole export**. Ten concurrent exports against a Hikari pool of 10 connections means that normal API traffic gets `Connection is not available, request timed out`. Run exports on a dedicated, bounded executor, preferably against a **read replica** and a separate `DataSource`/pool. For very large or resumable jobs, use keyset-paginated chunks (Spring Batch, or Part 17.5) instead of one long cursor: a crash halfway through then resumes from the last id instead of restarting.

## 21.2 JdbcTemplate Streams and Streaming HTTP Responses

```java
// Spring 5.3+: JdbcTemplate.queryForStream -- the stream MUST be closed
try (Stream<OrderRow> rows = jdbcTemplate.queryForStream(
        "select id, total, status from orders where created_at >= ?",
        (rs, i) -> new OrderRow(rs.getLong(1), rs.getBigDecimal(2), rs.getString(3)),
        Timestamp.from(from))) {
    rows.forEach(writer::write);
}
```

```java
// Streaming a large CSV export over HTTP without buffering it in memory
@GetMapping(value = "/admin/audit/export", produces = "text/csv")
public ResponseEntity<StreamingResponseBody> export(@RequestParam Instant from) {
    StreamingResponseBody body = out -> auditExportService.exportCsv(from, out);  // call through the Spring proxy
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=audit.csv")
        .body(body);
}
```

> **Production Insight:** `StreamingResponseBody` runs on an **async MVC thread** after the controller method has returned. A `@Transactional` on the controller method has therefore already committed and closed the connection. The transaction must start *inside* the body, which here happens through the call to the `@Transactional` service bean. Also set `spring.mvc.async.request-timeout` to a value that fits the export size, and secure and rate-limit the endpoint: it is an easy way to cause denial of service.

## 21.3 Mapping Layers: Entities -> DTOs -> JSON

```java
public record OrderDto(long id, Instant placedAt, BigDecimal total, List<OrderLineDto> lines) { }
public record OrderLineDto(long productId, String productName, int quantity, BigDecimal price) { }

@Transactional(readOnly = true)
public List<OrderDto> ordersForCustomer(long customerId) {
    List<Order> orders = orderRepository.findWithLinesByCustomerId(customerId);   // fetch join / @EntityGraph

    // 1. Collect all foreign ids FIRST (one pass)
    Set<Long> productIds = orders.stream()
        .flatMap(o -> o.getLines().stream())
        .map(OrderLine::getProductId)
        .collect(Collectors.toSet());

    // 2. ONE bulk call instead of one call per line (avoids N+1 over HTTP)
    Map<Long, ProductSummary> products = catalogClient.findByIds(productIds).stream()
        .collect(Collectors.toMap(ProductSummary::id, Function.identity()));

    // 3. Pure, in-memory assembly
    return orders.stream()
        .map(o -> new OrderDto(o.getId(), o.getPlacedAt(), o.getTotal(),
            o.getLines().stream()
                .map(l -> new OrderLineDto(l.getProductId(),
                        Optional.ofNullable(products.get(l.getProductId()))
                                .map(ProductSummary::name).orElse("Unknown product"),
                        l.getQuantity(), l.getPrice()))
                .toList()))
        .toList();
}

// Paging: Spring Data's Page.map keeps the paging metadata
@Transactional(readOnly = true)
public Page<OrderSummaryDto> page(Pageable pageable) {
    return orderRepository.findAll(pageable).map(OrderSummaryDto::from);
}
```

| Guideline | Reason |
|---|---|
| Map to DTOs **inside** the read-only transaction | With `spring.jpa.open-in-view=false` (recommended), touching a lazy association afterwards throws `LazyInitializationException` |
| Never call a repository or remote client inside `.map()` per element | That is N+1 queries or N HTTP calls hidden in a one-liner; collect the ids, bulk-load them, join in memory |
| Use records for DTOs | Immutable, `equals`/`hashCode` for free, and Jackson 2.12+ supports them natively |
| Return `List`/`Page`, never `Stream`, from controllers and service APIs | A `Stream` is tied to resources and a single use; its lifetime does not cross layers cleanly |
| Keep entity -> DTO mapping in one place (MapStruct, or static `from` methods) | Lambdas scattered across controllers drift apart |

## 21.4 Memory and Resource Leaks

| Source | Leak | Fix |
|---|---|---|
| `Files.lines`, `Files.list`, `Files.walk`, `Files.find` | Open file or directory handle until GC finalization, maybe never. Ends in `Too many open files` | try-with-resources |
| `BufferedReader.lines()` | Closing the stream does **not** close the reader | Close the reader (try-with-resources on the reader) |
| Spring Data `Stream<T>`, `JdbcTemplate.queryForStream` | Open cursor and held connection | try-with-resources inside a transaction |
| `Stream.iterate` / `generate` without `limit` / `takeWhile` | Infinite loop; with `sorted()` or `collect()` it ends in OOM | Always bound it; prefer the 3-argument `iterate` (Java 9) |
| `distinct()` on a huge or unbounded stream | The internal `HashSet` keeps every element seen | Deduplicate in the DB, or with a bounded cache / Bloom filter |
| `groupingBy(..., toList())` on millions of rows | Every element is retained in lists | Downstream aggregation (`counting`, `summingLong`), or `GROUP BY` in SQL |
| A lambda capturing `this` stored in a static or singleton structure | The whole enclosing object graph stays reachable | Capture only the needed values; deregister listeners |
| `ThreadLocal` / MDC set inside a parallel stream | Common-pool threads live forever and keep stale context | Do not use thread-bound context in parallel streams; clean up in `finally` |

```java
// X Leaks a directory handle on every scheduler run -> FD exhaustion after a few days
long pending = Files.list(inbox).filter(p -> p.toString().endsWith(".xml")).count();

// [ok] Close the outer stream. flatMap closes each INNER stream after consuming it.
try (Stream<Path> files = Files.list(inbox)) {
    long errorLines = files
        .filter(p -> p.toString().endsWith(".log"))
        .flatMap(ThrowingFunction.unchecked((Path p) -> Files.lines(p)))   // inner streams closed by flatMap
        .filter(line -> line.contains("ERROR"))
        .count();
}

// [ok] A method that RETURNS a resource-backed stream must attach the cleanup with onClose
public Stream<Row> rows(Path csv) throws IOException {
    BufferedReader reader = Files.newBufferedReader(csv, StandardCharsets.UTF_8);
    return reader.lines()
        .skip(1)
        .map(Row::parse)
        .onClose(() -> {
            try { reader.close(); } catch (IOException e) { throw new UncheckedIOException(e); }
        });
}
// The caller's contract (document it in the Javadoc): try (Stream<Row> rows = rows(path)) { ... }
```

> **Production Insight:** `Files.lines` reports a decoding problem (for example a Latin-1 byte in a file read as UTF-8) as an `UncheckedIOException` wrapping `MalformedInputException`. It is thrown **during the terminal operation**, not when the stream is opened. A `try/catch (IOException)` around `Files.lines(...)` alone does not catch it. Catch `UncheckedIOException` around the whole pipeline, or decode with `newBufferedReader` and an explicit `CharsetDecoder` set to `CodingErrorAction.REPLACE`.

---

# Part 22: Java 9-21 Evolution of the Functional APIs

> Most production code now runs on Java 17 or 21. Code written in a "Java 8 style" often misses simpler, safer APIs. This table is what an architect should expect reviewers to know.

## 22.1 What Changed, Version by Version

| Java | Streams / Collectors | Optional / functional | Language features that change stream code |
|---|---|---|---|
| 9 | `takeWhile`, `dropWhile`, `iterate(seed, hasNext, next)`, `Stream.ofNullable`; `Collectors.filtering`, `Collectors.flatMapping` | `Optional.ifPresentOrElse`, `or`, `stream` | `List.of` / `Set.of` / `Map.of`; private interface methods |
| 10 | `Collectors.toUnmodifiableList/Set/Map` | `Optional.orElseThrow()` (no-arg) | `var` for locals; `List.copyOf` |
| 11 | - | `Optional.isEmpty`, `Predicate.not` | `var` in lambda parameters (to add annotations); `String.lines()`, `isBlank()`, `strip()` |
| 12 | `Collectors.teeing` | `CompletableFuture.exceptionallyCompose` etc. | - |
| 16 | `Stream.toList()`, `mapMulti` | - | Records (final), pattern matching for `instanceof` (final) |
| 17 (LTS) | - | - | Sealed classes |
| 21 (LTS) | Sequenced collections: `getFirst()`, `getLast()`, `reversed()` | - | Pattern matching for `switch`, record patterns, virtual threads |
| 22+ | Stream Gatherers (preview in 22, final in 24): custom intermediate operations | - | Unnamed variables `_` (final in 22) |

## 22.2 The Ones That Matter Most

### `Stream.toList()` vs `Collectors.toList()` vs `toUnmodifiableList()`

| | `collect(Collectors.toList())` | `.toList()` (Java 16) | `collect(Collectors.toUnmodifiableList())` (Java 10) |
|---|---|---|---|
| Mutability | **Unspecified** (in practice an `ArrayList`) | Unmodifiable | Unmodifiable |
| Null elements | Allowed | Allowed | **NPE** |
| Typical use | Legacy code that later mutates the list | **Default choice** | When nulls must be rejected |

> **Production Insight:** Changing `collect(Collectors.toList())` to `.toList()` across a codebase (IDE inspections suggest it) is **not** a pure refactor. Any downstream `list.add()`, `list.sort()`, `Collections.shuffle(list)` or `removeIf` now throws `UnsupportedOperationException`, and often only on a rare code path. Search for mutations of the result before migrating, or keep `Collectors.toCollection(ArrayList::new)` where the list is meant to be mutable.

### `takeWhile` / `dropWhile`: Short-Circuiting on Ordered Data

```java
// Log lines are time-ordered: stop reading once past the incident window
try (Stream<String> lines = Files.lines(logFile)) {
    List<String> window = lines
        .dropWhile(l -> timestampOf(l).isBefore(incidentStart))
        .takeWhile(l -> timestampOf(l).isBefore(incidentEnd))   // stops reading the file here
        .toList();
}
```

> Unlike `filter`, these depend on **encounter order**. On an unordered source (a `HashSet`) the result is non-deterministic.

### `Collectors.teeing`: Two Aggregations in One Pass

```java
record PriceRange(BigDecimal min, BigDecimal max) { }

PriceRange range = products.stream()
    .map(Product::price)
    .collect(Collectors.teeing(
        Collectors.minBy(Comparator.naturalOrder()),
        Collectors.maxBy(Comparator.naturalOrder()),
        (min, max) -> new PriceRange(min.orElse(BigDecimal.ZERO), max.orElse(BigDecimal.ZERO))));
```

### `mapMulti`: A Cheaper `flatMap` for Small Fan-Out

```java
// flatMap allocates a Stream per element; mapMulti pushes directly to the downstream consumer
List<OrderLine> lines = orders.stream()
    .<OrderLine>mapMulti((order, downstream) -> {
        for (OrderLine l : order.lines()) {
            if (l.quantity() > 0) downstream.accept(l);
        }
    })
    .toList();
```

### Optional and Functional Additions

```java
user.ifPresentOrElse(this::greet, this::showSignup);                 // Java 9
Optional<Config> cfg = localCache.get(key).or(() -> remote.fetch(key)); // Java 9: lazy fallback Optional
Stream<User> users = ids.stream().map(repo::findById).flatMap(Optional::stream); // Java 9
User u = repo.findById(id).orElseThrow();                            // Java 10: NoSuchElementException
if (result.isEmpty()) { ... }                                         // Java 11
List<String> nonBlank = names.stream().filter(Predicate.not(String::isBlank)).toList();  // Java 11
```

### Records + Sealed Types + Pattern Matching: Data-Oriented Pipelines

```java
public sealed interface PaymentEvent permits Authorized, Captured, Refunded, Failed { }
public record Authorized(String id, BigDecimal amount) implements PaymentEvent { }
public record Captured(String id, BigDecimal amount)   implements PaymentEvent { }
public record Refunded(String id, BigDecimal amount)   implements PaymentEvent { }
public record Failed(String id, String reason)         implements PaymentEvent { }

BigDecimal netSettled = events.stream()
    .map(e -> switch (e) {                                  // exhaustive: no default branch needed
        case Captured(var id, var amount) -> amount;
        case Refunded(var id, var amount) -> amount.negate();
        case Authorized a                 -> BigDecimal.ZERO;
        case Failed f                     -> BigDecimal.ZERO;
    })
    .reduce(BigDecimal.ZERO, BigDecimal::add);
```

> **Architect's Note:** With sealed hierarchies, the compiler checks exhaustiveness. When someone adds `Chargeback` to `PaymentEvent`, every `switch` that does not handle it **fails to compile**, instead of falling silently into a `default` branch. This is the strongest reason to move event-processing pipelines from `instanceof` chains to sealed types and pattern-matching `switch`.

### Sequenced Collections (Java 21)

```java
List<Order> recent = orderRepository.findRecent();
Order newest = recent.getFirst();      // instead of recent.get(0)
Order oldest = recent.getLast();       // instead of recent.get(recent.size() - 1)
List<Order> chronological = recent.reversed();   // a view, no copy

LinkedHashMap<String, Integer> ranking = ...;
Map.Entry<String, Integer> top = ranking.firstEntry();   // LinkedHashMap implements SequencedMap in 21
```

---

# Part 23: Production Incident Case Studies

> Each case follows the same structure used in a blameless post-mortem: **Symptom -> Diagnosis -> Root Cause -> Fix -> Prevention**. They are composites of failures that happen repeatedly in real Spring Boot services.

## 23.1 `parallelStream()` in a Web Request Starves the Common Pool

**Symptom.** After a release, p99 latency of `GET /dashboard` climbs from 300 ms to 12 s during business hours. CPU stays at 25%. Unrelated endpoints that use `CompletableFuture.supplyAsync()` (with no executor) also slow down.

**Diagnosis.**
```
jcmd <pid> Thread.print  (excerpt)

"ForkJoinPool.commonPool-worker-3" #41 daemon WAITING
    at sun.nio.ch.SocketDispatcher.read0(...)
    at ...HttpClient...
    at com.acme.dashboard.WidgetService.lambda$loadWidgets$2(WidgetService.java:57)
    at java.util.stream.ReferencePipeline$3$1.accept(...)
    ...
(all 7 commonPool workers show the same frame; Tomcat threads are blocked in ForkJoinTask.join)
```

**Root cause.**
```java
List<Widget> widgets = widgetIds.parallelStream()
    .map(id -> widgetClient.fetch(id))       // blocking HTTP call, ~200-800 ms
    .toList();
```
`ForkJoinPool.commonPool()` has `availableProcessors - 1` threads (7 on an 8-vCPU pod) and is **shared by the whole JVM**. Two hundred concurrent requests each submitted blocking I/O tasks to 7 threads. Low CPU with high latency is the signature of threads waiting, not computing.

**Fix.**
```java
@Bean(destroyMethod = "shutdown")
ExecutorService widgetExecutor() {
    return Executors.newFixedThreadPool(32, Thread.ofPlatform().name("widget-io-", 0).factory());
    // Java 21 alternative: Executors.newVirtualThreadPerTaskExecutor() + a Semaphore to limit concurrency
}

List<CompletableFuture<Widget>> futures = widgetIds.stream()
    .map(id -> CompletableFuture.supplyAsync(() -> widgetClient.fetch(id), widgetExecutor)
                                .completeOnTimeout(Widget.unavailable(id), 1, TimeUnit.SECONDS))
    .toList();
List<Widget> widgets = futures.stream().map(CompletableFuture::join).toList();
```
The best fix was a **bulk endpoint** (`POST /widgets/batch`), which replaced N calls with one.

**Prevention.** An ArchUnit rule bans `parallelStream()` / `.parallel()` in `..web..`, `..service..` and `..client..` packages. A Sonar rule flags `supplyAsync`/`runAsync` calls without an executor. A Micrometer gauge on the common pool's `getQueuedSubmissionCount()` feeds a dashboard.

## 23.2 `Collectors.toMap` Throws `IllegalStateException` on Production Data

**Symptom.** A nightly pricing sync fails with:
```
java.lang.IllegalStateException: Duplicate key SKU-10042 (attempted merging values Price[...] and Price[...])
```
(On Java 8 the message was the misleading `Duplicate key Price[...]`: it printed the **value**, not the key.)

**Diagnosis.** The code had passed every test. Production data contained two rows for the same SKU: one from a supplier feed and one manual override. The `toMap` call had no merge function.

**Root cause.** A hidden assumption ("SKU is unique in this feed") that neither the database schema nor the code enforced.

**Fix.** Make the business rule explicit:
```java
Map<String, Price> bySku = prices.stream()
    .collect(Collectors.toMap(
        Price::sku,
        Function.identity(),
        BinaryOperator.maxBy(Comparator.comparing(Price::updatedAt))));   // the latest one wins: a business decision

// Or, if duplicates are a data error that must stop the job, report ALL of them, not only the first:
Map<String, List<Price>> grouped = prices.stream().collect(Collectors.groupingBy(Price::sku));
List<String> dupes = grouped.entrySet().stream()
    .filter(e -> e.getValue().size() > 1).map(Map.Entry::getKey).toList();
if (!dupes.isEmpty()) throw new DataQualityException("Duplicate SKUs: " + dupes);
```

**Prevention.** Code review rule: **every `toMap` either has a merge function or a comment stating why the key is unique**, and that uniqueness is backed by a unique constraint. Contract tests use production-shaped data.

## 23.3 NullPointerException From `toMap` With Null Values

**Symptom.** `NullPointerException` thrown from `Collectors.uniqKeysMapAccumulator` (Java 9+) or `HashMap.merge`, from a line where nothing looks null-dereferenced:
```java
Map<Long, String> emailById = users.stream()
    .collect(Collectors.toMap(User::id, User::email));   // some users have no email
```

**Root cause.** `Collectors.toMap` does **not allow null values**, even though `HashMap` does: it uses `merge()` (or an explicit null check), and those reject nulls. `groupingBy` similarly rejects null **keys** ("element cannot be mapped to a null key").

**Fix.**
```java
// Option A: model absence explicitly
Map<Long, Optional<String>> emailById = users.stream()
    .collect(Collectors.toMap(User::id, u -> Optional.ofNullable(u.email())));

// Option B: exclude, if absent entries are meaningless
Map<Long, String> emailById = users.stream()
    .filter(u -> u.email() != null)
    .collect(Collectors.toMap(User::id, User::email));

// Option C: you really need null values -> use the 3-arg collect (plain put allows nulls)
Map<Long, String> emailById = users.stream()
    .collect(HashMap::new, (m, u) -> m.put(u.id(), u.email()), Map::putAll);
```

**Prevention.** Nullable columns map to nullable DTO fields that are clearly marked. Static analysis (NullAway / Error Prone, or JSpecify `@Nullable`) flags method references to nullable getters used as `toMap` value mappers.

## 23.4 `groupingBy` Memory Blow-Up in a Reporting Job

**Symptom.** A monthly revenue report pod is OOM-killed (`exit code 137`) once data passes about 15M order lines. The heap dump shows a `HashMap` holding `ArrayList`s with 15M `OrderLine` entities, plus Hibernate's persistence context.

**Root cause.**
```java
Map<String, List<OrderLine>> byRegion = orderLineRepository.findAll().stream()   // loads EVERYTHING
    .collect(Collectors.groupingBy(OrderLine::getRegion));                      // retains EVERYTHING
Map<String, BigDecimal> revenue = byRegion.entrySet().stream()
    .collect(Collectors.toMap(Map.Entry::getKey,
        e -> e.getValue().stream().map(OrderLine::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add)));
```
Only a sum per region was needed, but the code kept every line object in memory.

**Fix (in order of preference).**
```java
// 1. Push the aggregation into the database: returns about 20 rows instead of 15M
@Query("""
       select new com.acme.report.RegionRevenue(l.region, sum(l.amount))
       from OrderLine l where l.orderDate between :from and :to group by l.region
       """)
List<RegionRevenue> revenueByRegion(LocalDate from, LocalDate to);

// 2. If it must be done in Java: stream + downstream reduction (O(groups) memory, not O(rows))
try (Stream<OrderLine> lines = orderLineRepository.streamByOrderDateBetween(from, to)) {
    Map<String, BigDecimal> revenue = lines.collect(Collectors.groupingBy(
        OrderLine::getRegion,
        Collectors.reducing(BigDecimal.ZERO, OrderLine::getAmount, BigDecimal::add)));
}
```

**Prevention.** Ban `findAll()` without `Pageable` on large tables (an ArchUnit rule or a custom repository base). Code review asks: "is the downstream collector `toList()` really needed?"

## 23.5 "Too Many Open Files" After Several Days of Uptime

**Symptom.** After 4-6 days, the file-ingestion service starts failing with `java.nio.file.FileSystemException: ... Too many open files`. A restart "fixes" it.

**Diagnosis.** `ls /proc/<pid>/fd | wc -l` grows by about 1 per minute. `lsof -p <pid>` shows hundreds of handles to the `/data/inbox` directory.

**Root cause.** A `@Scheduled(fixedDelay = 60000)` method calls `Files.list(inbox).filter(...).count()` without closing the stream. Each call leaks one directory handle. GC may or may not clean them up eventually.

**Fix.** try-with-resources (Part 21.4).

**Prevention.** Enable static analysis that flags unclosed `Files.lines` / `list` / `walk` / `find` streams (for example SonarQube's resource-closing rules or IntelliJ's inspection for unclosed `AutoCloseable` resources). Alert on `process_files_open_files` (Micrometer) above 70% of `process_files_max_files`.

## 23.6 Duplicate Rows Created by `Optional.orElse`

**Symptom.** The `customer_preferences` table has thousands of rows with default values, several per customer, even though a preference row "is only created when missing".

**Root cause.**
```java
Preferences p = prefsRepo.findByCustomerId(id)
    .orElse(prefsRepo.save(Preferences.defaults(id)));   // save() runs on EVERY call
```

**Fix.** Use `orElseGet(() -> prefsRepo.save(Preferences.defaults(id)))`, add a unique constraint on `customer_id`, and clean up the existing duplicates.

**Prevention.** A Sonar/PMD rule or a custom Error Prone check flags `orElse(` with a method-invocation argument. The unique constraint turns the next bug of this kind into an immediate failure instead of silent data corruption.

## 23.7 `UnsupportedOperationException` After a "Harmless" Java 17 Refactor

**Symptom.** Weeks after a large automated refactor (`collect(Collectors.toList())` -> `toList()`), month-end invoicing fails with `UnsupportedOperationException` at `ImmutableCollections$AbstractImmutableList.sort`.

**Root cause.** A rarely executed path sorted, in place, a list returned by a service method. `Stream.toList()` returns an unmodifiable list.

**Fix.** Sort into a new list (`list.stream().sorted(cmp).toList()`), or have that producer return `collect(Collectors.toCollection(ArrayList::new))`.

**Prevention.** Treat returned collections as **read-only by convention** across the codebase, and copy before mutating. Make mass refactors only with mutation searches and full regression runs, including month-end and year-end scenarios.

## 23.8 Wrong Totals Only When Running in Parallel

**Symptom.** A risk-exposure total differs between runs and between environments. It matches the expected value only in unit tests.

**Root cause.**
```java
BigDecimal exposure = positions.parallelStream()
    .map(Position::exposure)
    .reduce(INITIAL_BUFFER, BigDecimal::add);    // identity is NOT an identity: added once per chunk
```
`reduce(identity, op)` requires `identity op x == x`. In parallel, the identity is applied once **per split**, so the buffer was added 4-16 times depending on core count and data size.

**Fix.** `INITIAL_BUFFER.add(positions.stream().map(Position::exposure).reduce(BigDecimal.ZERO, BigDecimal::add))`.

**Prevention.** Property-based tests that compare sequential and parallel results for every reduction, and a review rule: **the identity of `reduce` must be the neutral element** (0 for sum, 1 for product, empty for concatenation).

---

# Part 24: Architect's Code Review Checklist and Decision Matrix

## 24.1 Code Review Checklist for Functional / Stream Code

### Correctness
- [ ] No side effects in `map`, `filter` or `peek` that the business logic depends on (they may be skipped, see Part 17.3)
- [ ] Every `toMap` has a merge function or a documented and enforced uniqueness guarantee
- [ ] `toMap` value mappers cannot return null; `groupingBy` classifiers cannot return null
- [ ] `reduce` identities are true identities, and operators are associative
- [ ] `Optional` is never `null`, never a field or parameter, and `get()` is not used without proof of presence
- [ ] `orElse(...)` arguments are constants or variables, never method calls with cost or side effects
- [ ] Results of `Stream.toList()` / `List.of()` are not mutated downstream
- [ ] `takeWhile`, `dropWhile`, `findFirst`, `limit` and `skip` are used only on sources with a meaningful encounter order

### Resources and Memory
- [ ] `Files.lines/list/walk/find`, `JdbcTemplate.queryForStream` and Spring Data `Stream<T>` calls sit in try-with-resources
- [ ] Streaming repository methods are consumed inside `@Transactional(readOnly = true)`, with a fetch size and periodic `detach`/`clear`
- [ ] No `findAll()` without paging on tables that grow without bound
- [ ] Infinite streams are bounded (`limit`, `takeWhile`, 3-argument `iterate`)
- [ ] `groupingBy(..., toList())` on large inputs is replaced by a downstream aggregation or a SQL `GROUP BY`
- [ ] Lambdas stored in long-lived structures do not capture `this` unnecessarily

### Concurrency
- [ ] No `parallelStream()` in request-handling code or for I/O-bound work
- [ ] Every `CompletableFuture.*Async` call passes an explicit executor and has a timeout
- [ ] No shared mutable state (`ArrayList`, `HashMap`, counters) mutated from inside a stream
- [ ] Context (MDC, security, tenant) is propagated explicitly when work moves to another thread

### Readability and Maintainability
- [ ] Pipelines longer than about 6 operations, or with multi-line lambdas, are split into named methods or named `Predicate`/`Function` variables
- [ ] Method references name business steps (`this::applyDiscounts`), which also improves stack traces
- [ ] No nested streams three levels deep; extract a method or use a loop
- [ ] Error-handling semantics (fail-fast, collect, skip) are a visible decision, not an accident of a wrapper

### Time
- [ ] `Instant` for timestamps; `LocalDateTime` only together with a stored `ZoneId`
- [ ] No no-argument `now()` in business code; a `Clock` is injected
- [ ] Date patterns use `yyyy`/`uuuu`, never `YYYY`, unless the week-based year is intended
- [ ] JVM, JDBC (`hibernate.jdbc.time_zone`) and Jackson agree on UTC

## 24.2 Decision Matrix: Stream vs Loop vs Database vs Other

| Situation | Best tool | Why |
|---|---|---|
| Transform / filter / aggregate an in-memory collection | Sequential stream | Declarative, composable, easy to read |
| Hot path, tiny collections, millions of calls per second | Plain loop | No pipeline overhead |
| Index-based algorithms, complex early exits | Loop | Streams have no index or labelled break |
| Aggregating DB data (sum, count, group) | SQL (`GROUP BY`, window functions) | Moves 20 rows instead of 20M |
| Reading millions of rows for an export | Spring Data `Stream<T>` / `queryForStream` in a read-only transaction, or keyset-paged chunks | Bounded memory |
| Large CPU-bound computation (N x Q > 10k) on splittable data | Parallel stream (in a batch or worker context) | Uses all cores easily |
| Many I/O calls (HTTP, DB) at once | Bounded executor + `CompletableFuture`, or virtual threads (21) | I/O does not belong on the common pool |
| Long-running, restartable, transactional batch | Spring Batch | Chunking, restart, skip/retry policies |
| Unbounded event streams with backpressure | Reactor / Kafka Streams | `java.util.stream` is pull-based, single-use, with no backpressure |

## 24.3 Decision Matrix: Representing "No Value" or Failure

| Situation | Use |
|---|---|
| Lookup that may find nothing (single value) | Return `Optional<T>` |
| Query returning many values | Return an empty `List` / `Page` |
| Absence is a bug or a contract violation | Throw a domain exception (`orElseThrow`) |
| Optional field in a DTO or entity | A nullable field + an `Optional` getter at most |
| Optional input parameter | Method overloading or a parameter object / builder |
| Per-item failures in a batch that must be reported | `Result` / `Either` / `Try` values |
| Primitive optional on a hot path | `OptionalInt` / `OptionalLong` / `OptionalDouble`, or a sentinel |

## 24.4 Decision Matrix: Which Collector

| Need | Collector |
|---|---|
| Immutable list (default) | `.toList()` (Java 16+) |
| A list the caller will mutate | `Collectors.toCollection(ArrayList::new)` |
| Lookup map with a unique key | `toMap(k, v)` + uniqueness guarantee, or `toMap(k, v, merge)` |
| Map with a specific type / order | `toMap(k, v, merge, LinkedHashMap::new / TreeMap::new / () -> new EnumMap<>(E.class))` |
| Count or sum per group | `groupingBy(k, counting())` / `groupingBy(k, summingLong(...))` / `reducing(...)` for BigDecimal |
| Two aggregates in one pass | `Collectors.teeing` (Java 12) |
| Split into exactly two groups | `partitioningBy` |
| Top-N of a large stream | A custom heap-based collector (Part 17.6), not `sorted().limit()` |
| Statistics | `summarizingInt/Long/Double`, or a custom `MoneyStats` for `BigDecimal` |

## 24.5 The Architect's Ten Rules for Functional Java in Production

```
 1. Streams describe WHAT; the database decides HOW MUCH data. Aggregate as close to the data as possible.
 2. Behavioural parameters must be pure. Side effects belong in terminal operations, if anywhere.
 3. Every toMap answers the question "what if the key repeats?"
 4. Optional is a return type. Not a field, not a parameter, not a collection element.
 5. orElse takes constants; orElseGet takes work.
 6. Parallel streams are for CPU-bound batch work on splittable data. Never for I/O, never in request threads.
 7. Every *Async call gets an executor and every remote future gets a timeout.
 8. Anything that opens a resource returns a stream that MUST be closed, so close it with try-with-resources.
 9. Instant for what happened, LocalDateTime + ZoneId for what will happen, an injected Clock for "now".
10. Measure before optimizing: JMH for micro-benchmarks, JFR or async-profiler for production. Boxing and
    loading too much data cost far more than stream-versus-loop style.
```

---


# Part 25: 50+ Coding Interview Problems Using Streams

## Easy Problems

### Problem 1: Find Duplicate Elements in a List

**Problem:** Given a list of integers, find all duplicate elements.

```java
// Brute Force
public List<Integer> findDuplicatesBrute(List<Integer> list) {
    List<Integer> duplicates = new ArrayList<>();
    Set<Integer> seen = new HashSet<>();
    for (int num : list) {
        if (!seen.add(num)) {
            if (!duplicates.contains(num)) duplicates.add(num);
        }
    }
    return duplicates;
}

// Stream Solution
public List<Integer> findDuplicatesStream(List<Integer> list) {
    Set<Integer> seen = new HashSet<>();
    return list.stream()
        .filter(n -> !seen.add(n))  // add() returns false if already present
        .distinct()
        .collect(Collectors.toList());
}

// Alternative: Using groupingBy
public List<Integer> findDuplicatesGrouping(List<Integer> list) {
    return list.stream()
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
        .entrySet().stream()
        .filter(e -> e.getValue() > 1)
        .map(Map.Entry::getKey)
        .collect(Collectors.toList());
}
```

### Problem 2: Find First Non-Repeated Character in a String

**Problem:** Given a string, find the first character that does not repeat.

```java
// Brute Force
public Character firstNonRepeatedBrute(String str) {
    Map<Character, Integer> countMap = new LinkedHashMap<>();
    for (char c : str.toCharArray()) {
        countMap.merge(c, 1, Integer::sum);
    }
    for (Map.Entry<Character, Integer> entry : countMap.entrySet()) {
        if (entry.getValue() == 1) return entry.getKey();
    }
    return null;
}

// Stream Solution
public Character firstNonRepeatedStream(String str) {
    return str.chars()
        .mapToObj(c -> (char) c)
        .collect(Collectors.groupingBy(Function.identity(),
            LinkedHashMap::new, Collectors.counting()))
        .entrySet().stream()
        .filter(e -> e.getValue() == 1)
        .map(Map.Entry::getKey)
        .findFirst()
        .orElse(null);
}
```

### Problem 3: Remove Duplicates from a List

**Problem:** Remove duplicate elements from a list while preserving order.

```java
// Stream Solution
List<Integer> unique = list.stream()
    .distinct()
    .collect(Collectors.toList());
```

### Problem 4: Find the Second Highest Number

**Problem:** Find the second largest number in a list.

```java
// Brute Force
public int secondHighestBrute(List<Integer> list) {
    int first = Integer.MIN_VALUE, second = Integer.MIN_VALUE;
    for (int n : list) {
        if (n > first) { second = first; first = n; }
        else if (n > second && n != first) { second = n; }
    }
    return second;
}

// Stream Solution
public Optional<Integer> secondHighestStream(List<Integer> list) {
    return list.stream()
        .distinct()
        .sorted(Comparator.reverseOrder())
        .skip(1)
        .findFirst();
}
```

### Problem 5: Count Occurrences of Each Character

**Problem:** Given a string, count the frequency of each character.

```java
// Stream Solution
public Map<Character, Long> charFrequency(String str) {
    return str.chars()
        .mapToObj(c -> (char) c)
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
}
```

### Problem 6: Find the Longest String in a List

```java
Optional<String> longest = strings.stream()
    .max(Comparator.comparingInt(String::length));
```

### Problem 7: Convert List of Strings to Uppercase

```java
List<String> upper = strings.stream()
    .map(String::toUpperCase)
    .collect(Collectors.toList());
```

### Problem 8: Find Sum of All Even Numbers

```java
int sum = numbers.stream()
    .filter(n -> n % 2 == 0)
    .mapToInt(Integer::intValue)
    .sum();
```

### Problem 9: Check if All Elements are Positive

```java
boolean allPositive = numbers.stream().allMatch(n -> n > 0);
```

### Problem 10: Flatten a List of Lists

```java
List<Integer> flat = listOfLists.stream()
    .flatMap(Collection::stream)
    .collect(Collectors.toList());
```

## Medium Problems

### Problem 11: Group Employees by Department

```java
// Group and get names per department
Map<String, List<String>> namesByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.mapping(Employee::getName, Collectors.toList())
    ));
```

### Problem 12: Sort a Map by Value

```java
Map<String, Integer> sortedByValue = unsortedMap.entrySet().stream()
    .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        Map.Entry::getValue,
        (e1, e2) -> e1,
        LinkedHashMap::new
    ));
```

### Problem 13: Find Average Salary by Department

```java
Map<String, Double> avgSalary = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.averagingDouble(Employee::getSalary)
    ));
```

### Problem 14: Partition Numbers into Even and Odd

```java
Map<Boolean, List<Integer>> partitioned = numbers.stream()
    .collect(Collectors.partitioningBy(n -> n % 2 == 0));

List<Integer> evens = partitioned.get(true);
List<Integer> odds = partitioned.get(false);
```

### Problem 15: Find Common Elements Between Two Lists

```java
List<Integer> common = list1.stream()
    .filter(list2::contains)
    .distinct()
    .collect(Collectors.toList());

// More efficient with Set
Set<Integer> set2 = new HashSet<>(list2);
List<Integer> common = list1.stream()
    .filter(set2::contains)
    .collect(Collectors.toList());
```

### Problem 16: Convert List to Map (id -> object)

```java
Map<Long, Employee> employeeMap = employees.stream()
    .collect(Collectors.toMap(Employee::getId, Function.identity()));
```

### Problem 17: Find the Most Frequent Element

```java
Optional<Integer> mostFrequent = list.stream()
    .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
    .entrySet().stream()
    .max(Map.Entry.comparingByValue())
    .map(Map.Entry::getKey);
```

### Problem 18: Join List of Strings with Delimiter

```java
String result = List.of("Java", "Streams", "API").stream()
    .collect(Collectors.joining(" - "));
// Output: "Java - Streams - API"
```

### Problem 19: Find Employee with Highest Salary in Each Department

```java
Map<String, Optional<Employee>> highestPaidByDept = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.maxBy(Comparator.comparingDouble(Employee::getSalary))
    ));
```

### Problem 20: Merge Two Maps

```java
Map<String, Integer> merged = Stream.of(map1, map2)
    .flatMap(map -> map.entrySet().stream())
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        Map.Entry::getValue,
        Integer::sum  // Merge function: sum values for duplicate keys
    ));
```

### Problem 21: Find All Palindromes in a List of Strings

```java
List<String> palindromes = strings.stream()
    .filter(s -> s.equals(new StringBuilder(s).reverse().toString()))
    .collect(Collectors.toList());
```

### Problem 22: Create a Frequency Map from a String Array

```java
Map<String, Long> frequency = Arrays.stream(words)
    .collect(Collectors.groupingBy(
        String::toLowerCase,
        Collectors.counting()
    ));
```

### Problem 23: Find Strings Starting with a Specific Letter

```java
List<String> startsWithA = strings.stream()
    .filter(s -> s.startsWith("A"))
    .collect(Collectors.toList());
```

### Problem 24: Find Numbers at Even Indices

```java
List<Integer> evenIndexed = IntStream.range(0, list.size())
    .filter(i -> i % 2 == 0)
    .mapToObj(list::get)
    .collect(Collectors.toList());
```

### Problem 25: Calculate Product of All Elements

```java
int product = numbers.stream()
    .reduce(1, (a, b) -> a * b);
```

### Problem 26: Find Nth Highest Salary

```java
public Optional<Double> nthHighestSalary(List<Employee> employees, int n) {
    return employees.stream()
        .map(Employee::getSalary)
        .distinct()
        .sorted(Comparator.reverseOrder())
        .skip(n - 1)
        .findFirst();
}
```

### Problem 27: Reverse Each Word in a Sentence

```java
String reversed = Arrays.stream(sentence.split(" "))
    .map(word -> new StringBuilder(word).reverse().toString())
    .collect(Collectors.joining(" "));
```

### Problem 28: Find Employees Who Joined in a Specific Year

```java
List<Employee> joined2024 = employees.stream()
    .filter(e -> e.getJoiningDate().getYear() == 2024)
    .sorted(Comparator.comparing(Employee::getJoiningDate))
    .collect(Collectors.toList());
```

### Problem 29: Sum Salary by Department

```java
Map<String, Double> deptSalary = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.summingDouble(Employee::getSalary)
    ));
```

### Problem 30: Find the Kth Smallest Element

```java
public Optional<Integer> kthSmallest(List<Integer> list, int k) {
    return list.stream()
        .distinct()
        .sorted()
        .skip(k - 1)
        .findFirst();
}
```

## Hard Problems

### Problem 31: Find All Pairs That Sum to a Target

```java
public List<int[]> findPairsWithSum(List<Integer> list, int target) {
    Set<Integer> seen = new HashSet<>();
    return list.stream()
        .filter(n -> {
            boolean hasPair = seen.contains(target - n);
            seen.add(n);
            return hasPair;
        })
        .map(n -> new int[]{target - n, n})
        .collect(Collectors.toList());
}
```

### Problem 32: Flatten Deeply Nested List

```java
// Recursive flattening using streams
public <T> Stream<T> flatten(List<?> list) {
    return list.stream()
        .flatMap(item -> item instanceof List
            ? flatten((List<?>) item)
            : Stream.of((T) item));
}

// Usage
List<Integer> flat = flatten(deeplyNested).collect(Collectors.toList());
```

### Problem 33: Group Anagrams Together

```java
Map<String, List<String>> anagrams = words.stream()
    .collect(Collectors.groupingBy(word -> {
        char[] chars = word.toLowerCase().toCharArray();
        Arrays.sort(chars);
        return new String(chars);
    }));
// Input:  ["eat", "tea", "tan", "ate", "nat", "bat"]
// Output: {aet=[eat, tea, ate], ant=[tan, nat], abt=[bat]}
```

### Problem 34: Longest Consecutive Sequence

```java
public int longestConsecutive(List<Integer> nums) {
    Set<Integer> set = new HashSet<>(nums);
    return set.stream()
        .filter(n -> !set.contains(n - 1))  // Start of a sequence
        .mapToInt(n -> {
            int count = 0;
            while (set.contains(n + count)) count++;
            return count;
        })
        .max()
        .orElse(0);
}
```

### Problem 35: Top N Salaries Across All Departments

```java
Map<String, List<Employee>> topNByDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment))
    .entrySet().stream()
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        e -> e.getValue().stream()
            .sorted(Comparator.comparingDouble(Employee::getSalary).reversed())
            .limit(3)
            .collect(Collectors.toList())
    ));
```

### Problem 36: Find the Intersection of Multiple Lists

```java
public <T> List<T> intersection(List<List<T>> lists) {
    return lists.stream()
        .map(HashSet::new)
        .reduce((set1, set2) -> {
            set1.retainAll(set2);
            return set1;
        })
        .map(ArrayList::new)
        .orElse(new ArrayList<>());
}
```

### Problem 37: Matrix Transposition Using Streams

```java
int[][] matrix = {{1,2,3},{4,5,6},{7,8,9}};
int[][] transposed = IntStream.range(0, matrix[0].length)
    .mapToObj(col -> IntStream.range(0, matrix.length)
        .map(row -> matrix[row][col])
        .toArray())
    .toArray(int[][]::new);
```

### Problem 38: Generate Fibonacci Series Using Streams

```java
List<Long> fibonacci = Stream.iterate(new long[]{0, 1}, f -> new long[]{f[1], f[0] + f[1]})
    .limit(20)
    .map(f -> f[0])
    .collect(Collectors.toList());
// Output: [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, ...]
```

### Problem 39: Word Count from File

```java
public Map<String, Long> wordCount(String filePath) throws IOException {
    try (Stream<String> lines = Files.lines(Paths.get(filePath))) {
        return lines
            .flatMap(line -> Arrays.stream(line.split("\\W+")))
            .filter(word -> !word.isEmpty())
            .map(String::toLowerCase)
            .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
    }
}
```

### Problem 40: Find Employees with Duplicate Names

```java
List<String> duplicateNames = employees.stream()
    .collect(Collectors.groupingBy(Employee::getName, Collectors.counting()))
    .entrySet().stream()
    .filter(e -> e.getValue() > 1)
    .map(Map.Entry::getKey)
    .collect(Collectors.toList());
```

### Problem 41: Custom Collector - Collect to ImmutableList

```java
public static <T> Collector<T, ?, List<T>> toImmutableList() {
    return Collectors.collectingAndThen(
        Collectors.toList(),
        Collections::unmodifiableList
    );
}

List<String> immutable = names.stream()
    .filter(n -> n.length() > 3)
    .collect(toImmutableList());
```

### Problem 42: Sliding Window Average

```java
public List<Double> slidingWindowAverage(List<Integer> list, int windowSize) {
    return IntStream.rangeClosed(0, list.size() - windowSize)
        .mapToObj(i -> list.subList(i, i + windowSize).stream()
            .mapToInt(Integer::intValue)
            .average()
            .orElse(0.0))
        .collect(Collectors.toList());
}
```

### Problem 43: Find All Substrings of Length N

```java
List<String> substrings = IntStream.rangeClosed(0, str.length() - n)
    .mapToObj(i -> str.substring(i, i + n))
    .distinct()
    .collect(Collectors.toList());
```

### Problem 44: Zip Two Lists Together

```java
public <A, B> List<Map.Entry<A, B>> zip(List<A> list1, List<B> list2) {
    return IntStream.range(0, Math.min(list1.size(), list2.size()))
        .mapToObj(i -> Map.entry(list1.get(i), list2.get(i)))
        .collect(Collectors.toList());
}
```

### Problem 45: Running Total (Cumulative Sum)

```java
List<Integer> numbers = List.of(1, 2, 3, 4, 5);
List<Integer> runningTotal = new ArrayList<>();
numbers.stream().reduce(0, (sum, n) -> {
    int newSum = sum + n;
    runningTotal.add(newSum);
    return newSum;
});
// Output: [1, 3, 6, 10, 15]
```

### Problem 46: Find the Longest Common Prefix

```java
public String longestCommonPrefix(List<String> strings) {
    return strings.stream()
        .reduce((s1, s2) -> {
            int minLen = Math.min(s1.length(), s2.length());
            int i = 0;
            while (i < minLen && s1.charAt(i) == s2.charAt(i)) i++;
            return s1.substring(0, i);
        })
        .orElse("");
}
```

### Problem 47: Convert Nested Map to Flat Map

```java
Map<String, Map<String, Integer>> nested = // ...
Map<String, Integer> flat = nested.entrySet().stream()
    .flatMap(outer -> outer.getValue().entrySet().stream()
        .map(inner -> Map.entry(
            outer.getKey() + "." + inner.getKey(),
            inner.getValue()
        )))
    .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
```

### Problem 48: Prime Number Check and Filtering

```java
Predicate<Integer> isPrime = n -> n > 1 &&
    IntStream.rangeClosed(2, (int) Math.sqrt(n))
        .noneMatch(i -> n % i == 0);

List<Integer> primes = IntStream.rangeClosed(2, 100)
    .filter(n -> isPrime.test(n))
    .boxed()
    .collect(Collectors.toList());
```

### Problem 49: Cartesian Product of Two Lists

```java
List<String> cartesian = list1.stream()
    .flatMap(a -> list2.stream().map(b -> a + "-" + b))
    .collect(Collectors.toList());
// [1,2] x [A,B] -> [1-A, 1-B, 2-A, 2-B]
```

### Problem 50: Complex Employee Report

```java
// Generate a report: Department -> {average salary, employee count, names}
Map<String, Map<String, Object>> report = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment))
    .entrySet().stream()
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        e -> {
            List<Employee> deptEmps = e.getValue();
            Map<String, Object> stats = new LinkedHashMap<>();
            stats.put("count", deptEmps.size());
            stats.put("avgSalary", deptEmps.stream()
                .mapToDouble(Employee::getSalary).average().orElse(0));
            stats.put("maxSalary", deptEmps.stream()
                .mapToDouble(Employee::getSalary).max().orElse(0));
            stats.put("employees", deptEmps.stream()
                .map(Employee::getName).collect(Collectors.joining(", ")));
            return stats;
        }
    ));
```

### Problem 51: Find Missing Numbers in a Range

```java
Set<Integer> existing = new HashSet<>(list);
List<Integer> missing = IntStream.rangeClosed(1, 100)
    .filter(n -> !existing.contains(n))
    .boxed()
    .collect(Collectors.toList());
```

### Problem 52: Character with Maximum Occurrences

```java
Optional<Map.Entry<Character, Long>> maxChar = str.chars()
    .mapToObj(c -> (char) c)
    .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
    .entrySet().stream()
    .max(Map.Entry.comparingByValue());
```

---

# Part 26: Stream Best Practices

## 26.1 When NOT to Use Streams

```
DO NOT use streams when:
  1. Simple operations -- a for loop is clearer for simple iterations
  2. Performance-critical code -- streams add overhead for small datasets
  3. You need index-based access -- streams don't support indexing
  4. You need to modify the source -- streams are for read-only processing
  5. Complex stateful operations -- state management in streams leads to bugs
  6. Exception handling is required -- checked exceptions in lambdas are messy
```

### Example: When a For Loop is Better

```java
// Stream -- overcomplicated for this simple case
boolean found = list.stream().anyMatch(item -> item.equals(target));

// Simple contains -- clearer
boolean found = list.contains(target);

// Stream -- poor for indexed operations
IntStream.range(0, list.size())
    .forEach(i -> list.set(i, list.get(i) * 2));

// For loop -- clearer and more natural
for (int i = 0; i < list.size(); i++) {
    list.set(i, list.get(i) * 2);
}
```

## 26.2 Readability Considerations

```java
// BAD: Dense, unreadable stream
var r = emps.stream().filter(e->e.getS()>50000&&e.getD().equals("IT")).map(e->e.getN()).sorted().limit(5).collect(Collectors.toList());

// GOOD: Well-formatted, readable stream
List<String> topITEmployees = employees.stream()
    .filter(emp -> emp.getSalary() > 50000)
    .filter(emp -> "IT".equals(emp.getDepartment()))
    .map(Employee::getName)
    .sorted()
    .limit(5)
    .collect(Collectors.toList());

// GOOD: Extract complex predicates
Predicate<Employee> isHighPaidIT = emp ->
    emp.getSalary() > 50000 && "IT".equals(emp.getDepartment());

List<String> topITEmployees = employees.stream()
    .filter(isHighPaidIT)
    .map(Employee::getName)
    .sorted()
    .limit(5)
    .collect(Collectors.toList());
```

## 26.3 Performance Pitfalls

| Pitfall | Problem | Solution |
|---|---|---|
| Unnecessary boxing | `Stream<Integer>` instead of `IntStream` | Use `mapToInt()`, `IntStream.range()` |
| Sorting before filtering | Sorts entire dataset unnecessarily | Place `filter()` before `sorted()` |
| Using `stream().count()` for size | Creates a stream just to count | Use `collection.size()` |
| `forEach` for accumulation | Not thread-safe, not functional | Use `collect()` |
| Not closing resource streams | Memory/resource leak with `Files.lines()` | Always use try-with-resources |
| Overusing parallel streams | Thread overhead > computation benefit | Only for large CPU-bound work |

## 26.4 Debugging Streams

```java
// Technique 1: Use peek() for logging
List<String> result = employees.stream()
    .peek(e -> log.debug("Before filter: {}", e))
    .filter(e -> e.getSalary() > 50000)
    .peek(e -> log.debug("After filter: {}", e))
    .map(Employee::getName)
    .peek(n -> log.debug("After map: {}", n))
    .collect(Collectors.toList());

// Technique 2: Break pipeline into steps
Stream<Employee> filtered = employees.stream()
    .filter(e -> e.getSalary() > 50000);

Stream<String> mapped = filtered.map(Employee::getName);

List<String> result = mapped.collect(Collectors.toList());

// Technique 3: Use IDE debugger (IntelliJ's Stream Debugger)
// IntelliJ IDEA: Run -> Debug, then click "Trace Current Stream Chain"
```

---

# Part 27: Common Interview Questions

## Q1: What is lazy evaluation in Java Streams?

**Answer:** Lazy evaluation means intermediate operations (like `filter()`, `map()`, `sorted()`) are NOT executed immediately when called. They are only executed when a terminal operation (like `collect()`, `forEach()`, `count()`) is invoked. This allows the stream pipeline to optimize execution -- for example, if `findFirst()` is the terminal operation, the stream stops processing after finding the first matching element rather than processing the entire collection.

## Q2: Difference between `map()` and `flatMap()`?

**Answer:**
- `map()`: One-to-one transformation. Each element maps to exactly one result. `Stream<T>` -> `Stream<R>`.
- `flatMap()`: One-to-many transformation + flattening. Each element maps to a stream of zero or more results, and all resulting streams are merged into one. `Stream<T>` -> `Stream<R>` (flattened).

Example: If you have a list of sentences and want individual words, `map(s -> s.split(" "))` gives `Stream<String[]>`, while `flatMap(s -> Arrays.stream(s.split(" ")))` gives `Stream<String>`.

## Q3: Difference between `findFirst()` and `findAny()`?

**Answer:**
- `findFirst()`: Always returns the first element in encounter order. In parallel streams, it constrains processing to maintain order, reducing parallelism.
- `findAny()`: Returns any element, whichever is found first. In parallel streams, it can return whichever element any thread finds first, providing better performance.
- In sequential streams, both behave identically.

## Q4: Difference between `reduce()` and `collect()`?

**Answer:**
- `reduce()`: Immutable reduction. Combines elements by replacing the accumulator (good for sum, product, concatenation).
- `collect()`: Mutable reduction. Accumulates into a mutable container like `ArrayList`, `StringBuilder`, `HashMap`.
- Use `reduce()` for computing single values. Use `collect()` for building collections or complex results.

## Q5: Difference between `stream()` and `parallelStream()`?

**Answer:**
- `stream()`: Sequential processing. Elements are processed one at a time in a single thread.
- `parallelStream()`: Parallel processing. Data is split into chunks and processed concurrently using the ForkJoinPool.
- `parallelStream()` is NOT always faster -- it adds thread management overhead. Use it only for large datasets (>10K elements) with CPU-intensive operations.

## Q6: Can a stream be reused?

**Answer:** No. Once a terminal operation is called on a stream, it is consumed and cannot be reused. Attempting to reuse it throws `IllegalStateException`. To process the same data again, create a new stream from the source.

## Q7: What is the difference between intermediate and terminal operations?

**Answer:**
- **Intermediate operations**: Return a new `Stream`, are lazy (not executed until terminal), and can be chained. Examples: `filter()`, `map()`, `sorted()`.
- **Terminal operations**: Trigger pipeline execution, produce a result or side effect, and consume the stream. Examples: `collect()`, `forEach()`, `reduce()`.

## Q8: What are stateful vs stateless operations?

**Answer:**
- **Stateless**: Process each element independently -- `filter()`, `map()`, `flatMap()`, `peek()`.
- **Stateful**: Need to see all elements or maintain state -- `sorted()`, `distinct()`, `limit()`, `skip()`.
- Stateful operations can be less efficient in parallel streams because they may require synchronization.

## Q9: How does `Optional` relate to streams?

**Answer:** Several terminal operations return `Optional` to safely handle potentially empty results: `findFirst()`, `findAny()`, `min()`, `max()`, `reduce()` (without identity). `Optional` forces the caller to handle the absence of a value, preventing `NullPointerException`.

## Q10: What is short-circuit evaluation in streams?

**Answer:** Some operations don't need to process all elements:
- `findFirst()`, `findAny()`: Stop after finding one match
- `anyMatch()`: Stops at first `true`
- `allMatch()`: Stops at first `false`
- `noneMatch()`: Stops at first `true`
- `limit(n)`: Stops after n elements

This optimization is especially valuable on large or infinite streams.

## Q11: How to handle checked exceptions in streams?

**Answer:** Lambdas in streams don't support checked exceptions directly. Solutions:
1. Wrap in try-catch inside the lambda
2. Create a wrapper method that converts checked to unchecked exceptions
3. Use a utility function

```java
// Wrapper approach
private <T, R> Function<T, R> wrap(ThrowingFunction<T, R> fn) {
    return t -> {
        try { return fn.apply(t); }
        catch (Exception e) { throw new RuntimeException(e); }
    };
}

list.stream().map(wrap(this::methodThatThrows)).collect(Collectors.toList());
```

## Q12: What is the difference between `Collection.stream()` and `Stream.of()`?

**Answer:**
- `Collection.stream()`: Creates a stream from an existing collection (List, Set, etc.)
- `Stream.of()`: Creates a stream from explicitly provided elements or an array
- Both create sequential streams; the source differs.

---

# Part 28: Practice Section

## 30 Additional Coding Problems (Without Solutions)

Solve these problems using Java Streams to test your mastery.

### Easy

1. Given a list of integers, find the maximum value.
2. Given a list of strings, filter those that contain a specific substring.
3. Given a list of integers, find the count of numbers greater than a given threshold.
4. Given a list of employee objects, find the names of employees in a specific department.
5. Convert a list of integers to a comma-separated string.
6. Given a list of strings, find the shortest string.
7. Given two lists of integers, find elements present in the first but not in the second.
8. Square each element in a list and collect to a new list.
9. Given a list of strings, remove all null and empty values.
10. Find the sum of digits of a number using streams.

### Medium

11. Given a list of transactions, find total transaction amount per customer.
12. Find the top 3 most expensive products from a product list.
13. Given a list of sentences, find the total word count.
14. Generate a list of the first 50 prime numbers using streams.
15. Given a map of student names to grades, find students with grades above 90.
16. Given a list of orders, group by month and calculate total revenue per month.
17. Implement a case-insensitive distinct operation on a list of strings.
18. Given a list of employees, find the department with the highest average salary.
19. Create a stream pipeline that reads a CSV file, parses it, filters by a column value, and writes matching rows to a new file.
20. Given a list of strings, find the most common starting letter.

### Hard

21. Implement a custom `Collector` that collects elements into an unmodifiable `Map`.
22. Given a list of integers, find all sub-arrays of length K that have an average greater than a threshold.
23. Given a tree structure represented as nested objects, flatten it into a list using streams.
24. Implement a parallel stream-based solution to count word frequencies in multiple files simultaneously.
25. Create a stream-based solution for the "Top K Frequent Elements" problem.
26. Implement a lazy paginator that fetches and processes records in chunks using streams.
27. Given a list of JSON strings, parse them, validate, transform, and group by a field -- all using streams.
28. Create a custom spliterator for iterating a binary tree in-order as a stream.
29. Implement a stream-based solution for detecting cyclic dependencies in a directed graph.
30. Build a data pipeline that reads from multiple sources (files, database, API), merges, deduplicates, transforms, and writes to a unified output -- using streams.

---

# Appendix: Quick Reference Card

## Stream Pipeline

```
Source -> [filter -> map -> sorted -> ...] -> Terminal Operation -> Result
         \___ Intermediate (LAZY) ___/     \____ EAGER ____/
```

## Most Used Patterns

```java
// Filter + Map + Collect
list.stream().filter(predicate).map(function).collect(Collectors.toList());

// Group By
list.stream().collect(Collectors.groupingBy(classifier));

// Sort + Limit (Top N)
list.stream().sorted(comparator.reversed()).limit(n).collect(Collectors.toList());

// Reduce (Aggregate)
list.stream().mapToInt(mapper).sum();

// Any/All/None Match
list.stream().anyMatch(predicate);

// Find First
list.stream().filter(predicate).findFirst().orElse(defaultValue);
```

## Key Rules

| Rule | Explanation |
|---|---|
| Streams are lazy | Intermediate ops execute only when terminal op is called |
| Streams are consumable | A stream can be used only ONCE |
| Don't modify source | Stream operations should not modify the source collection |
| filter before map | Reduces elements to transform, improving performance |
| Use primitive streams | `IntStream`, `LongStream` avoid boxing overhead |
| Close resource streams | Use try-with-resources for `Files.lines()` |
| Avoid side effects | Keep stream operations pure and functional |

---

*End of Guide -- Mastering Java Streams and Functional Programming*


