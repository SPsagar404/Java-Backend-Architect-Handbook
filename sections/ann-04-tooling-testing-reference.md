# Chapter 21: Lombok - Boilerplate Annotations

> **Why this chapter exists:** Almost every Spring Boot codebase you join uses Lombok. Used well, it removes hundreds of lines of noise. Used carelessly (especially on JPA entities), it causes `StackOverflowError`, broken `HashSet` lookups and accidental lazy-loading storms. A senior engineer knows exactly what each Lombok annotation generates.

## 21.1 How Lombok Works (and Why It Is Different)

Lombok is an **annotation processor** (JSR 269) that runs inside `javac`. Normal annotation processors can only *generate new files*. Lombok goes further: it reaches into the compiler's internal **Abstract Syntax Tree (AST)** and *modifies the class being compiled* - adding methods, constructors and fields before bytecode is written.

```
  Order.java  --->  javac parser  --->  AST  --->  Lombok processor  --->  modified AST  --->  Order.class
  (@Getter)                                      (inserts getId(),                         (getId() is real
                                                  getStatus() nodes)                        bytecode)
```

Key consequences:

- Almost all Lombok annotations have `@Retention(RetentionPolicy.SOURCE)`. They are **gone** from the `.class` file. Reflection cannot see `@Getter` at runtime - it sees only the generated `getX()` methods.
- Lombok is a **compile-time-only** dependency (`<scope>provided</scope>` in Maven, `compileOnly` + `annotationProcessor` in Gradle). Nothing Lombok-related ships in your JAR.
- Your IDE needs the Lombok plugin (built into IntelliJ since 2020.3) or it will show "method not found" errors.
- Because Lombok uses internal `javac` APIs, every new JDK release needs a compatible Lombok version. Upgrading to a new JDK? Upgrade Lombok first.
- Use `delombok` (Maven/Gradle plugin) to see the exact generated code - very useful when debugging.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Getter` / `@Setter` | Generate accessors | "the basics" |
| `@RequiredArgsConstructor` | Constructor for `final` + `@NonNull` fields | "Spring DI constructor" |
| `@AllArgsConstructor` / `@NoArgsConstructor` | All-field / empty constructor | "JPA + framework constructors" |
| `@Data` | Getter + Setter + RequiredArgs + ToString + EqualsAndHashCode | "DTO only, never entity" |
| `@Value` | Immutable class (all `private final`, class `final`) | "Lombok record" |
| `@Builder` | Fluent builder pattern | "many optional fields" |
| `@EqualsAndHashCode` | Generate equals/hashCode | "control identity" |
| `@ToString` | Generate toString | "exclude lazy + cyclic fields" |
| `@Slf4j` | Inject `log` field | "free logger" |
| `@SneakyThrows` | Throw checked exceptions without declaring | "use rarely" |
| `@With` | Copy-with-one-field-changed method | "immutable setter" |
| `@NonNull` | Generated null check | "fail fast on null" |

## 21.2 Accessors and Constructors

### @Getter / @Setter
**Package:** `lombok.Getter`, `lombok.Setter`
**What:** Generate `getX()` / `isX()` (for `boolean`) and `setX(..)` methods, on a field or on the whole class.
**How it works:** Lombok inserts public methods into the AST. `AccessLevel` controls visibility; `AccessLevel.NONE` suppresses generation for one field.
**Real-time usage:**

```java
@Getter
@Setter
@Entity
public class Customer {
    @Id @GeneratedValue
    @Setter(AccessLevel.NONE)        // id is managed by JPA, no public setter
    private Long id;

    private String email;

    @Getter(AccessLevel.PROTECTED)   // internal only
    private String passwordHash;
}
```

**Pitfalls / Production notes:**
- Class-level `@Setter` on a domain object destroys encapsulation; prefer intention-revealing methods (`customer.changeEmail(..)`) for aggregates.
- `@Getter(lazy = true)` exists for expensive cached computations on `private final` fields; it uses double-checked locking.
- A field named `isActive` of type `boolean` gets getter `isActive()` and setter `setActive()` - this confuses Jackson naming. Name it `active`.

### @RequiredArgsConstructor
**Package:** `lombok.RequiredArgsConstructor`
**What:** Generates a constructor taking every `final` field and every `@NonNull` field that is not initialized at declaration.
**How it works:** Lombok collects the "required" fields in declaration order and writes a constructor. Spring 4.3+ autowires a single constructor without `@Autowired`, so this becomes the idiomatic way to do **constructor injection**.
**Real-time usage:**

```java
@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final PaymentClient paymentClient;
    private final ApplicationEventPublisher events;

    // Lombok generates:
    // public OrderService(OrderRepository r, PaymentClient p, ApplicationEventPublisher e) {...}
}
```

**Pitfalls / Production notes:**
- `@Qualifier` on a field is **not** copied to the constructor parameter by default. Add to `lombok.config`:
  `lombok.copyableAnnotations += org.springframework.beans.factory.annotation.Qualifier`
  (the same applies to `@Value` on constructor fields).
- Forgetting `final` silently drops the dependency from the constructor -> `NullPointerException` at runtime. Make "all injected fields are final" a review rule.
- If the class also has a second constructor, Spring cannot pick one automatically; mark the intended one with `@Autowired`.

### @AllArgsConstructor / @NoArgsConstructor
**Package:** `lombok.AllArgsConstructor`, `lombok.NoArgsConstructor`
**What:** Constructor with every non-static field / constructor with no arguments.
**How it works:** `@NoArgsConstructor(force = true)` initializes `final` fields to `0`/`null`/`false`. Both accept `access = AccessLevel.X`.
**Real-time usage:**

```java
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED) // JPA needs it; app code should not use it
@AllArgsConstructor(access = AccessLevel.PRIVATE)  // used only by @Builder
@Builder
public class Product {
    @Id @GeneratedValue private Long id;
    private String sku;
    private BigDecimal price;
}
```

**Pitfalls / Production notes:**
- JPA requires a no-arg constructor that is `public` or `protected`. `protected` keeps it hidden from application code.
- `@AllArgsConstructor` parameter order follows field order. Reordering fields silently swaps two `String` arguments at every call site. Prefer `@Builder` for more than 3-4 fields.

## 21.3 The Composite Annotations

### @Data
**Package:** `lombok.Data`
**What:** Shortcut for `@Getter` + `@Setter` + `@RequiredArgsConstructor` + `@ToString` + `@EqualsAndHashCode`.
**How it works:** All fields participate in `equals`, `hashCode` and `toString`.
**Real-time usage (correct place - a mutable DTO / form object):**

```java
@Data
public class OrderSearchCriteria {
    private String customerId;
    private OrderStatus status;
    private LocalDate from;
    private LocalDate to;
}
```

**Why NOT on JPA entities:**

```java
@Data   // DANGER
@Entity
public class Order {
    @Id @GeneratedValue private Long id;
    @OneToMany(mappedBy = "order") private List<OrderLine> lines;
}

@Data   // DANGER
@Entity
public class OrderLine {
    @Id @GeneratedValue private Long id;
    @ManyToOne(fetch = FetchType.LAZY) private Order order;
}
```

1. **StackOverflowError:** `Order.toString()` prints `lines` -> each `OrderLine.toString()` prints `order` -> infinite recursion. Same for `hashCode()`.
2. **Lazy loading triggered by logging:** `log.debug("{}", order)` initializes the `lines` collection -> extra SQL, or `LazyInitializationException` outside a transaction.
3. **Broken Set membership:** `hashCode()` uses `id`, which is `null` before `persist` and set after. An entity put in a `HashSet` before save cannot be found after save.
4. **Mutable `equals` fields:** any setter call changes the hash code.

**Pitfalls / Production notes:**
- For entities use `@Getter`, selective `@Setter`, `@NoArgsConstructor(access = PROTECTED)` and hand-written or explicitly-included `equals/hashCode`.
- `@Data` on a class with `extends` does not call `super.equals` (a warning is emitted) - see `callSuper` below.

### @Value
**Package:** `lombok.Value`
**What:** Immutable value class: all fields `private final`, class `final`, getters, all-args constructor, `equals/hashCode`, `toString`. No setters.
**How it works:** Equivalent to `@Getter @FieldDefaults(makeFinal = true, level = PRIVATE) @AllArgsConstructor @ToString @EqualsAndHashCode` plus `final` class.
**Real-time usage:**

```java
@Value
public class Money {
    BigDecimal amount;
    Currency currency;

    public Money add(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("currency mismatch");
        return new Money(amount.add(other.amount), currency);
    }
}
```

**Pitfalls / Production notes:**
- Name clash with Spring's `org.springframework.beans.factory.annotation.Value`. Watch your imports - a wrong import compiles but does nothing you expect.
- On Java 17+, a `record` usually replaces `@Value` (see 21.6).

## 21.4 @Builder Family

### @Builder (+ @Builder.Default, toBuilder)
**Package:** `lombok.Builder`
**What:** Generates a static `builder()` method, a nested `XxxBuilder` class with fluent setters and `build()`.
**How it works:** On a class, Lombok generates an all-args constructor (package-private) if none exists and calls it from `build()`. `toBuilder = true` adds an instance method `toBuilder()` pre-filled with current values. `@Builder.Default` keeps a field initializer as the default when the builder does not set it. `@Singular` on a collection generates `item(x)` / `items(coll)` adders and builds an immutable collection.
**Real-time usage:**

```java
@Getter
@Builder(toBuilder = true)
public class NotificationRequest {
    private final String recipient;
    private final String template;
    @Builder.Default
    private final Channel channel = Channel.EMAIL;   // without @Builder.Default -> null!
    @Builder.Default
    private final int maxRetries = 3;
    @Singular
    private final Map<String, String> params;
}

NotificationRequest req = NotificationRequest.builder()
        .recipient("a@b.com")
        .template("order-confirmed")
        .param("orderId", "42")
        .build();

NotificationRequest sms = req.toBuilder().channel(Channel.SMS).build(); // copy + change
```

**Pitfalls / Production notes:**
- The classic bug: `private List<String> tags = new ArrayList<>();` without `@Builder.Default` is **null** when built via the builder. Lombok warns at compile time - do not ignore the warning.
- `@Builder` + JPA entity: also add `@NoArgsConstructor(access = PROTECTED)` and `@AllArgsConstructor(access = PRIVATE)`, because adding `@NoArgsConstructor` alone stops Lombok from generating the all-args constructor the builder needs.
- Jackson cannot deserialize into a builder-only class by default. Use `@Jacksonized` (`lombok.extern.jackson.Jacksonized`) together with `@Builder`.
- A builder does not enforce required fields. Validate in a custom constructor or use Bean Validation.

## 21.5 Identity, Logging and Utilities

### @EqualsAndHashCode (onlyExplicitlyIncluded, callSuper)
**Package:** `lombok.EqualsAndHashCode`
**What:** Generates `equals(Object)`, `hashCode()` and `canEqual(Object)`.
**How it works:** By default all non-static, non-transient fields are used. `onlyExplicitlyIncluded = true` uses only fields marked `@EqualsAndHashCode.Include`; `@EqualsAndHashCode.Exclude` removes a field. `callSuper = true` includes the superclass result.
**Real-time usage:**

```java
@Entity
@Getter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Employee {
    @Id @GeneratedValue private Long id;

    @EqualsAndHashCode.Include
    @NaturalId
    @Column(unique = true, nullable = false, updatable = false)
    private String employeeNumber;   // stable business key -> safe identity

    private String name;             // mutable, excluded
}

@EqualsAndHashCode(callSuper = true)
public class PremiumAccount extends Account {
    private BigDecimal creditLimit;
}
```

**Pitfalls / Production notes:**
- For entities without a natural key, the common hand-written pattern is: `equals` compares non-null `id`, `hashCode` returns `getClass().hashCode()` (constant per class), so hash does not change after persist.
- Hibernate proxies are subclasses; Lombok's generated `equals` compares `getClass()` indirectly via `canEqual`, which can fail for proxy vs real instance. Hand-write `equals` for entities if proxies are compared.
- Forgetting `callSuper = true` on subclasses: two objects with different parent fields compare equal.

### @ToString (exclude / onlyExplicitlyIncluded)
**Package:** `lombok.ToString`
**What:** Generates `toString()`.
**How it works:** `@ToString.Exclude` on a field skips it; `onlyExplicitlyIncluded = true` + `@ToString.Include` makes it opt-in. `callSuper = true` prefixes the parent's `toString`.
**Real-time usage:**

```java
@Entity
@Getter
@ToString(onlyExplicitlyIncluded = true)
public class Order {
    @ToString.Include @Id private Long id;
    @ToString.Include private OrderStatus status;

    @OneToMany(mappedBy = "order")
    private List<OrderLine> lines;     // NOT printed: no lazy load, no cycle

    private String cardToken;          // NOT printed: sensitive
}
```

**Pitfalls / Production notes:**
- Rule for entities: never print associations (`@OneToMany`, `@ManyToOne`, `@ManyToMany`). They cause lazy loading or infinite recursion.
- Never print secrets (passwords, tokens, PII). Logs are often shipped to third-party systems.

### @Slf4j
**Package:** `lombok.extern.slf4j.Slf4j`
**What:** Adds `private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(Xxx.class);`
**How it works:** Pure code generation. Siblings: `@Log4j2`, `@CommonsLog`, `@Log` (java.util.logging), `@XSlf4j`.
**Real-time usage:**

```java
@Slf4j
@Component
public class PaymentWebhookHandler {
    public void handle(WebhookEvent e) {
        log.info("Webhook received type={} id={}", e.type(), e.id()); // parameterized, no string concat
    }
}
```

**Pitfalls / Production notes:**
- Use `{}` placeholders, not concatenation - the message is not built if the level is disabled.
- Field name is `log`; change globally with `lombok.log.fieldName` in `lombok.config`.

### @SneakyThrows
**Package:** `lombok.SneakyThrows`
**What:** Lets a method throw a checked exception without declaring it in `throws`.
**How it works:** Exploits the fact that checked exceptions are a compiler-only rule; Lombok rethrows through a generic trick, so the JVM throws the original checked exception unchanged.
**Real-time usage (acceptable - exception truly impossible):**

```java
@SneakyThrows(NoSuchAlgorithmException.class)
private static MessageDigest sha256() {
    return MessageDigest.getInstance("SHA-256"); // always present on every JVM
}
```

**Pitfalls / Production notes:**
- `@Transactional` rolls back only on unchecked exceptions by default. A sneaky-thrown `IOException` is **checked**, so the transaction **commits**. This is a real production bug pattern.
- Callers cannot `catch (IOException e)` without the compiler complaining that it is never thrown. Prefer wrapping in an unchecked exception (`UncheckedIOException`).
- Keep it for lambdas and genuinely impossible exceptions only.

### @With
**Package:** `lombok.With`
**What:** Generates `withX(value)` that returns a **new** instance with one field changed (or `this` if the value is identical).
**How it works:** Calls the all-args constructor, so it needs one. Works great with `@Value`.
**Real-time usage:**

```java
@Value
@With
public class RetryPolicy {
    int maxAttempts;
    Duration backoff;
}

RetryPolicy aggressive = RetryPolicy.DEFAULT.withMaxAttempts(10);
```

**Pitfalls / Production notes:** each call allocates a new object; chaining 5 `withX` calls creates 5 objects - use `toBuilder()` for multiple changes.

### @NonNull
**Package:** `lombok.NonNull`
**What:** On a parameter or field, generates `if (x == null) throw new NullPointerException("x is marked non-null but is null");`
**How it works:** Check inserted at the start of the method/constructor (and in generated setters/constructors for fields).
**Real-time usage:**

```java
public void reserve(@NonNull String sku, int qty) { ... }
```

**Pitfalls / Production notes:**
- Not the same as `jakarta.validation.constraints.NotNull` (Bean Validation, runtime validation with error messages to the client) or `org.springframework.lang.NonNull` / JSpecify `@NonNull` (static analysis hints only).
- Exception type can be changed with `lombok.nonNull.exceptionType` in `lombok.config`.

## 21.6 Records vs Lombok

| Concern | Java `record` (16+) | Lombok `@Value` | Lombok `@Data` |
|---|---|---|---|
| Mutability | Immutable | Immutable | Mutable |
| Inheritance | Cannot extend a class (implicitly extends `Record`) | Class is final | Can extend |
| Accessor names | `amount()` | `getAmount()` | `getAmount()` |
| Builder | No (write one or use Lombok `@Builder` on record) | `@Builder` | `@Builder` |
| Tooling dependency | None (language feature) | Compile-time plugin | Compile-time plugin |
| JPA entity | **No** (needs no-arg ctor, mutable, non-final) | No | Discouraged |
| Jackson | Supported natively (2.12+) | Supported | Supported |
| `@ConfigurationProperties` | Ideal (constructor binding) | Works | Works (setter binding) |
| Best for | DTOs, events, config, value objects | Pre-17 codebases | Mutable form objects |

> **Architect's Note:** New Java 17+ code: use `record` for DTOs, events, and config; use Lombok for entities (`@Getter`, `@NoArgsConstructor(access = PROTECTED)`), Spring beans (`@RequiredArgsConstructor`, `@Slf4j`) and builders. Lombok's `@Builder` also works on records.

```java
@Builder
public record CreateOrderCommand(String customerId, List<LineItem> items, String couponCode) { }
```

---

# Chapter 22: Jackson - JSON Mapping Annotations

> **Why this chapter exists:** Every REST request and response, every Kafka JSON message and many cache entries pass through Jackson. Knowing these annotations is the difference between a clean API contract and leaking internal fields, breaking clients on a rename, or opening a remote-code-execution hole.

Packages: core annotations live in `com.fasterxml.jackson.annotation` (artifact `jackson-annotations`). Serializer-related ones (`@JsonSerialize`, `@JsonDeserialize`, `@JsonNaming`) live in `com.fasterxml.jackson.databind.annotation`. Spring Boot 3 uses Jackson 2.x. (Jackson 3, used by Spring Boot 4, moves databind to `tools.jackson.*` but keeps the annotation package `com.fasterxml.jackson.annotation`.)

Spring Boot's auto-configured `ObjectMapper` already: registers `JavaTimeModule` (java.time support), disables `WRITE_DATES_AS_TIMESTAMPS`, disables `FAIL_ON_UNKNOWN_PROPERTIES`, and disables `DEFAULT_VIEW_INCLUSION`. Know these defaults - a hand-made `new ObjectMapper()` does **none** of them.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@JsonProperty` | Rename / mark a property | "JSON name" |
| `@JsonIgnore` | Skip a property | "hide field" |
| `@JsonIgnoreProperties` | Skip many / ignore unknown | "tolerant reader" |
| `@JsonInclude` | Omit nulls / empties | "clean payload" |
| `@JsonFormat` | Date / number / enum shape | "date pattern" |
| `@JsonCreator` | Constructor / factory for deserialization | "immutable input" |
| `@JsonAlias` | Accept old names on input | "rename without breaking" |
| `@JsonNaming` | Naming strategy per class | "snake_case class" |
| `@JsonManagedReference` / `@JsonBackReference` | Break parent-child cycle | "forward / back" |
| `@JsonIdentityInfo` | Serialize repeated objects as id | "graph by id" |
| `@JsonTypeInfo` / `@JsonSubTypes` | Polymorphism | "type discriminator" |
| `@JsonView` | Different field sets per endpoint | "projection by view" |
| `@JsonSerialize` / `@JsonDeserialize` | Custom (de)serializer | "escape hatch" |
| `@JsonUnwrapped` | Flatten nested object | "inline object" |
| `@JsonAnySetter` / `@JsonAnyGetter` | Dynamic properties | "extra map" |

## 22.1 Naming, Visibility, Inclusion

### @JsonProperty
**Package:** `com.fasterxml.jackson.annotation.JsonProperty`
**What:** Sets the JSON name of a field/getter/constructor parameter and marks it as a property even if non-public.
**How it works:** Read during introspection of the class; `access = JsonProperty.Access.READ_ONLY` serializes but ignores on input, `WRITE_ONLY` the opposite. `required = true` is honored only for creator (constructor) properties.
**Real-time usage:**

```java
public record UserResponse(
        @JsonProperty("user_id") Long id,
        String email,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password // accepted, never returned
) { }
```

**Pitfalls / Production notes:** renaming a Java field without `@JsonProperty` is a **breaking API change**. Pin public contract names explicitly on externally consumed DTOs.

### @JsonIgnore / @JsonIgnoreProperties
**Package:** `com.fasterxml.jackson.annotation.JsonIgnore`, `...JsonIgnoreProperties`
**What:** `@JsonIgnore` skips one property in both directions. `@JsonIgnoreProperties({"a","b"})` skips several at class level; `ignoreUnknown = true` tolerates unknown incoming properties.
**How it works:** Applied during bean introspection.
**Real-time usage:**

```java
@JsonIgnoreProperties(ignoreUnknown = true)            // partner adds fields -> we do not break
public record PartnerShipmentEvent(String trackingId, String status) { }

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"}) // if you (unwisely) serialize proxies
public class Product {
    @JsonIgnore
    private String internalCostCode;
}
```

**Pitfalls / Production notes:**
- Better than ignoring fields on entities: never serialize entities. Return DTOs.
- `ignoreUnknown` is the "tolerant reader" pattern - essential for consumers of events from other teams.

### @JsonInclude
**Package:** `com.fasterxml.jackson.annotation.JsonInclude`
**What:** Controls when a property is written: `ALWAYS`, `NON_NULL`, `NON_ABSENT` (also skips empty `Optional`), `NON_EMPTY` (also empty strings/collections), `NON_DEFAULT`.
**Real-time usage:**

```java
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(String code, String message, List<FieldError> fieldErrors) { }
```

Global alternative: `spring.jackson.default-property-inclusion=non_null`.

**Pitfalls / Production notes:** some clients distinguish "field missing" from "field is null" (for example JSON Merge Patch). Omitting nulls globally can break PATCH semantics.

### @JsonNaming
**Package:** `com.fasterxml.jackson.databind.annotation.JsonNaming`
**What:** Applies a naming strategy to all properties of a class.
**Real-time usage:**

```java
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record StripeChargeResponse(String id, Long amountCaptured, String balanceTransaction) { }
// -> {"id":..., "amount_captured":..., "balance_transaction":...}
```

Global alternative: `spring.jackson.property-naming-strategy=SNAKE_CASE`.

**Pitfalls / Production notes:** prefer per-class `@JsonNaming` for third-party integration DTOs; a global change affects every API you expose.

## 22.2 Construction and Formats

### @JsonFormat
**Package:** `com.fasterxml.jackson.annotation.JsonFormat`
**What:** Defines shape and pattern for dates, numbers and enums.
**How it works:** `shape = JsonFormat.Shape.STRING`, `pattern = "..."`, `timezone = "UTC"`, `locale`. For `java.time` types it is interpreted by the `JavaTimeModule` (`jackson-datatype-jsr310`).
**Real-time usage:**

```java
public record OrderResponse(
        Long id,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate deliveryDate,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSXXX", timezone = "UTC")
        Instant createdAt,
        @JsonFormat(shape = JsonFormat.Shape.STRING)
        BigDecimal total               // "199.90" instead of 199.9 -> no float rounding in JS clients
) { }
```

**Pitfalls / Production notes:**
- Prefer `Instant` / `OffsetDateTime` in APIs, always in UTC, ISO-8601. Avoid `LocalDateTime` for timestamps - it has no zone and breaks across regions.
- `java.util.Date` with `pattern` but no `timezone` uses Jackson's default timezone (UTC), not the server's - a classic "off by 5.5 hours" bug.
- `Instant` cannot be formatted with a pattern unless `timezone` is given.

### @JsonCreator
**Package:** `com.fasterxml.jackson.annotation.JsonCreator`
**What:** Marks a constructor or static factory to use for deserialization - enabling immutable classes.
**How it works:** Mode `PROPERTIES` maps JSON fields to parameters (names from `@JsonProperty` or `-parameters` compiler flag, which Spring Boot's Maven/Gradle plugins enable). Mode `DELEGATING` passes the whole value to a single argument.
**Real-time usage:**

```java
public final class Sku {
    private final String value;

    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)   // JSON "ABC-123" -> Sku
    public static Sku of(String value) {
        if (!value.matches("[A-Z]{3}-\\d{3}")) throw new IllegalArgumentException("bad sku");
        return new Sku(value);
    }
    private Sku(String v) { this.value = v; }

    @JsonValue                                          // Sku -> "ABC-123"
    public String value() { return value; }
}
```

**Pitfalls / Production notes:** records do not need `@JsonCreator` - Jackson 2.12+ uses the canonical constructor. Validation inside the creator surfaces as `HttpMessageNotReadableException` (400) in Spring MVC.

### @JsonAlias
**Package:** `com.fasterxml.jackson.annotation.JsonAlias`
**What:** Extra accepted names **on input only**.
**Real-time usage:**

```java
public record CustomerRequest(
        @JsonAlias({"mobile", "phone_number"}) String phone   // old clients still work
) { }
```

**Pitfalls / Production notes:** output still uses the primary name. Use for zero-downtime field renames: accept both, emit new, remove alias after clients migrate.

## 22.3 Object Graphs and Cycles

### @JsonManagedReference / @JsonBackReference
**Package:** `com.fasterxml.jackson.annotation`
**What:** Break a bidirectional parent-child cycle. The managed (forward) side is serialized; the back side is omitted and re-linked on deserialization.
**Real-time usage:**

```java
public class Category {
    @JsonManagedReference
    private List<SubCategory> children;
}
public class SubCategory {
    @JsonBackReference
    private Category parent;     // not written to JSON
}
```

### @JsonIdentityInfo
**Package:** `com.fasterxml.jackson.annotation.JsonIdentityInfo`
**What:** First occurrence of an object is written fully; later occurrences are written as just its id. Handles arbitrary graphs, not only parent-child.
**Real-time usage:**

```java
@JsonIdentityInfo(generator = ObjectIdGenerators.PropertyGenerator.class, property = "id")
public class Employee {
    private Long id;
    private String name;
    private Employee manager;
    private List<Employee> reports;
}
```

| | Managed/Back reference | Identity info |
|---|---|---|
| Shape | Parent-child (one direction hidden) | Any graph, any direction |
| JSON output | Clean, child has no parent link | Mix of full objects and bare ids |
| Client friendliness | High | Lower - client must resolve ids |

**Pitfalls / Production notes:** both are symptoms of serializing domain/entity graphs. The architect answer is: map to DTOs shaped for the API and the cycle never exists.

## 22.4 Polymorphism

### @JsonTypeInfo / @JsonSubTypes
**Package:** `com.fasterxml.jackson.annotation`
**What:** Write and read a type discriminator so a field declared as an interface can deserialize into the right subclass.
**How it works:** `use` = how the type is identified (`Id.NAME` logical name, `Id.CLASS` fully qualified class name, `Id.DEDUCTION` inferred from fields). `include` = where it goes (`As.PROPERTY`, `As.EXISTING_PROPERTY`, `As.WRAPPER_OBJECT`...). `@JsonSubTypes` registers the allowed subtypes; `@JsonTypeName` can name a subtype on the subclass.
**Real-time usage:**

```java
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = CardPayment.class, name = "CARD"),
        @JsonSubTypes.Type(value = UpiPayment.class,  name = "UPI")
})
public sealed interface PaymentMethod permits CardPayment, UpiPayment { }

public record CardPayment(String token, String last4) implements PaymentMethod { }
public record UpiPayment(String vpa) implements PaymentMethod { }

// {"type":"UPI","vpa":"user@bank"} -> UpiPayment
```

**Pitfalls / Production notes (security):**
- **Never** use `Id.CLASS` / `Id.MINIMAL_CLASS` or `ObjectMapper.activateDefaultTyping(..)` (formerly `enableDefaultTyping()`) on untrusted input. An attacker sends `{"@class":"some.gadget.Class", ...}` and Jackson instantiates arbitrary classes on your classpath - this is the root of a long list of Jackson deserialization RCE CVEs.
- `Id.NAME` with an explicit `@JsonSubTypes` whitelist is safe: only listed classes can be created.
- If you must use class names (for example internal Redis caches), configure a `PolymorphicTypeValidator` that allow-lists your packages.

## 22.5 Views, Custom Serializers, Flattening, Dynamic Fields

### @JsonView
**Package:** `com.fasterxml.jackson.annotation.JsonView`
**What:** Tag properties with view classes; serialize only properties of the active view.
**How it works:** Spring MVC honors `@JsonView` on a controller method (response) and on a `@RequestBody` parameter.
**Real-time usage:**

```java
public class Views { public interface Summary {} public interface Detail extends Summary {} }

public class ProductDto {
    @JsonView(Views.Summary.class) Long id;
    @JsonView(Views.Summary.class) String name;
    @JsonView(Views.Detail.class)  String description;
    @JsonView(Views.Detail.class)  List<String> images;
}

@GetMapping("/products")
@JsonView(Views.Summary.class)
public List<ProductDto> list() { ... }
```

**Pitfalls / Production notes:** properties without `@JsonView` are excluded when a view is active, because Boot disables `DEFAULT_VIEW_INCLUSION`. Views get hard to maintain beyond 2-3; separate DTOs are often clearer.

### @JsonSerialize / @JsonDeserialize
**Package:** `com.fasterxml.jackson.databind.annotation`
**What:** Plug a custom `JsonSerializer` / `JsonDeserializer` on a field or class.
**Real-time usage:**

```java
public class MaskingSerializer extends JsonSerializer<String> {
    @Override
    public void serialize(String v, JsonGenerator gen, SerializerProvider sp) throws IOException {
        gen.writeString(v == null ? null : "****" + v.substring(Math.max(0, v.length() - 4)));
    }
}

public record AccountResponse(
        @JsonSerialize(using = MaskingSerializer.class) String accountNumber,
        @JsonSerialize(using = ToStringSerializer.class) Long snowflakeId   // JS-safe big ids
) { }
```

**Pitfalls / Production notes:** register cross-cutting serializers globally (a `Module` bean or `@JsonComponent`) instead of repeating field annotations. JavaScript loses precision above 2^53 - send large `Long` ids as strings.

### @JsonUnwrapped
**Package:** `com.fasterxml.jackson.annotation.JsonUnwrapped`
**What:** Inlines the properties of a nested object into the parent JSON. `prefix` / `suffix` attributes avoid clashes.
**Real-time usage:**

```java
public class CustomerDto {
    String name;
    @JsonUnwrapped(prefix = "billing_") Address billing;
}
// {"name":"Ana","billing_city":"Pune","billing_zip":"411001"}
```

**Pitfalls / Production notes:** does not work with polymorphic types or with `@JsonCreator` constructor parameters in older Jackson versions; test round-trips.

### @JsonAnySetter / @JsonAnyGetter
**Package:** `com.fasterxml.jackson.annotation`
**What:** Collect unknown properties into a map on input; write map entries as top-level properties on output.
**Real-time usage:**

```java
public class WebhookPayload {
    private String event;
    private final Map<String, Object> extra = new LinkedHashMap<>();

    public String getEvent() { return event; }
    public void setEvent(String e) { this.event = e; }

    @JsonAnySetter
    public void put(String key, Object value) { extra.put(key, value); }

    @JsonAnyGetter
    public Map<String, Object> getExtra() { return extra; }
}
```

**Pitfalls / Production notes:** great for pass-through proxies and schema-evolving webhooks; do not use it to avoid modeling your own API.

---

# Chapter 23: OpenAPI / springdoc Annotations

> **Why this chapter exists:** API documentation is a contract. springdoc-openapi generates the OpenAPI 3 spec from your Spring MVC code at runtime; the `io.swagger.v3.oas.annotations.*` annotations enrich what it cannot infer.

Setup (Spring Boot 3): dependency `org.springdoc:springdoc-openapi-starter-webmvc-ui` (2.x). Spec at `/v3/api-docs`, UI at `/swagger-ui.html`. springdoc already reads `@RequestMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`, Bean Validation (`@NotNull`, `@Size`, `@Min`...) and Jackson names - annotate only what adds information.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Tag` | Group endpoints | "chapter in Swagger UI" |
| `@Operation` | Describe one endpoint | "summary + description" |
| `@ApiResponse(s)` | Document status codes + bodies | "what can come back" |
| `@Parameter` | Describe a parameter | "path/query/header docs" |
| `@Schema` | Describe a model or field | "DTO docs + examples" |
| `@SecurityRequirement` | Endpoint needs auth scheme | "padlock icon" |
| `@Hidden` | Exclude from spec | "internal only" |

### @Tag
**Package:** `io.swagger.v3.oas.annotations.tags.Tag`
**What:** Groups operations under a named section. Put on the controller class.

### @Operation
**Package:** `io.swagger.v3.oas.annotations.Operation`
**What:** `summary`, `description`, `operationId`, `deprecated`, `responses`, `security`, `tags`, `hidden`.

### @ApiResponse / @ApiResponses
**Package:** `io.swagger.v3.oas.annotations.responses.ApiResponse`, `...ApiResponses`
**What:** `responseCode`, `description`, `content = @Content(mediaType = ..., schema = @Schema(implementation = X.class))`. `@ApiResponse` is repeatable (Java 8 repeatable annotation), so `@ApiResponses` is optional.

### @Parameter
**Package:** `io.swagger.v3.oas.annotations.Parameter`
**What:** `name`, `in` (`ParameterIn.PATH`, `QUERY`, `HEADER`, `COOKIE`), `description`, `required`, `example`, `hidden`, `schema`.

### @Schema
**Package:** `io.swagger.v3.oas.annotations.media.Schema`
**What:** Describes a DTO or field: `description`, `example`, `requiredMode` (`Schema.RequiredMode.REQUIRED`), `accessMode` (`READ_ONLY`, `WRITE_ONLY`), `allowableValues`, `format`, `pattern`, `minLength`, `maxLength`, `implementation`, `nullable`.

### @SecurityRequirement (+ @SecurityScheme)
**Package:** `io.swagger.v3.oas.annotations.security.SecurityRequirement`, `...SecurityScheme`
**What:** `@SecurityScheme` declares a scheme once (for example bearer JWT); `@SecurityRequirement(name = "bearerAuth")` applies it to a class or operation.

### @Hidden
**Package:** `io.swagger.v3.oas.annotations.Hidden`
**What:** Excludes a controller, method or parameter from the generated spec.

**Real-time usage (all together):**

```java
@Configuration
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig { }

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Orders", description = "Create and track customer orders")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @Operation(summary = "Get order by id", description = "Returns the order if it belongs to the caller")
    @ApiResponse(responseCode = "200", description = "Order found",
            content = @Content(schema = @Schema(implementation = OrderResponse.class)))
    @ApiResponse(responseCode = "404", description = "Order not found",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/{id}")
    public OrderResponse get(
            @Parameter(description = "Order id", example = "1042") @PathVariable Long id) {
        return orderService.get(id);
    }

    @Hidden
    @PostMapping("/internal/reindex")
    public void reindex() { orderService.reindex(); }
}

@Schema(description = "Request to place an order")
public record CreateOrderRequest(
        @Schema(description = "Customer id", example = "C-881", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String customerId,
        @Schema(description = "Order lines (1 to 50)")  // minItems/maxItems are inferred from @NotEmpty/@Size
        @NotEmpty @Size(max = 50) List<@Valid LineItem> items,
        @Schema(accessMode = Schema.AccessMode.READ_ONLY) String orderNumber
) { }
```

**Pitfalls / Production notes:**
- `@Hidden` hides from docs; it does **not** secure an endpoint. Internal endpoints still need Spring Security rules.
- Disable the UI (and usually the spec) in production unless the API is public: `springdoc.api-docs.enabled=false`, `springdoc.swagger-ui.enabled=false`.
- Spec-first teams generate interfaces from YAML with `openapi-generator`; code-first teams (this chapter) must keep examples realistic and run a contract diff in CI to catch breaking changes.
- Over-annotation makes controllers unreadable. Document the error model once (a shared `ProblemDetail` schema) rather than on every method.

