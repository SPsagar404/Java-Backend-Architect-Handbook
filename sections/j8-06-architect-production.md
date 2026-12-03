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
