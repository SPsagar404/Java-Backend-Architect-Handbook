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
