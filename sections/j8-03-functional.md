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
