
# Chapter 6: Web and REST Annotations (Spring MVC)

## 6.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@RestController` | Controller whose return values are written to the body (JSON) | "@Controller + @ResponseBody" |
| `@Controller` | MVC controller returning views (or `ResponseEntity`) | "Server-side pages" |
| `@RequestMapping` | Base path, method, produces/consumes | "The address" |
| `@GetMapping` ... `@DeleteMapping` | Shortcut per HTTP method | "Verb + path" |
| `@PathVariable` | Value from the URL path `/orders/{id}` | "Which resource" |
| `@RequestParam` | Query string / form field `?status=PAID` | "How to filter" |
| `@RequestBody` | Deserialize JSON body | "The payload" |
| `@RequestHeader` / `@CookieValue` | Header / cookie value | "Metadata of the call" |
| `@RequestPart` | Part of a multipart request (file + JSON) | "Upload" |
| `@ModelAttribute` | Bind form/query params to an object | "Form object" |
| `@ResponseStatus` | Fixed status code | "201 / 204 / 404" |
| `@CrossOrigin` | CORS for a controller/method | "Allow the browser" |
| `@InitBinder` | Customise data binding per controller | "Binding rules" |
| `@HttpExchange` / `@GetExchange` | Declarative HTTP client interface (Spring 6) | "Feign built into Spring" |

### @RestController and @Controller
**Package:** `org.springframework.web.bind.annotation` / `org.springframework.stereotype` | **Target:** TYPE
**What:** `@RestController` = `@Controller` + `@ResponseBody` on every method: return values are converted by `HttpMessageConverter`s (Jackson for JSON) and written to the response body.
**How it works internally:** `RequestMappingHandlerMapping` scans controller beans for mapping annotations at startup and builds a registry of (path, method, produces, consumes, params, headers) -> handler method. Per request, `DispatcherServlet` finds the handler, `HandlerMethodArgumentResolver`s build each parameter (from path, query, body...), the method runs, and `HandlerMethodReturnValueHandler`s write the result.
**Real-time usage:**
```java
@RestController
@RequestMapping(path = "/api/v1/orders", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping("/{orderId}")
    public OrderResponse get(@PathVariable long orderId) {
        return orderService.get(orderId);
    }

    @GetMapping
    public Page<OrderSummary> search(@RequestParam(required = false) OrderStatus status,
                                     @RequestParam(defaultValue = "0") int page,
                                     @RequestParam(defaultValue = "20") @Max(100) int size) {
        return orderService.search(status, PageRequest.of(page, size));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request,
                                                @RequestHeader("Idempotency-Key") String idempotencyKey,
                                                UriComponentsBuilder uri) {
        OrderResponse created = orderService.create(request, idempotencyKey);
        return ResponseEntity.created(uri.path("/api/v1/orders/{id}").build(created.id())).body(created);
    }

    @PatchMapping("/{orderId}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable long orderId) { orderService.cancel(orderId); }
}
```
**Pitfalls / Production notes:**
- Controllers should be thin: validate, translate DTOs, delegate. No transactions or business logic here.
- Never return JPA entities: lazy-loading exceptions, infinite recursion, leaking internal fields. Return DTOs/records.
- Always cap page sizes (`@Max(100)` with `@Validated` on the controller, or `spring.data.web.pageable.max-page-size`).

### @RequestMapping and the method shortcuts
**What:** `@RequestMapping(path, method, params, headers, consumes, produces)`; `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping` are composed shortcuts with the method fixed.
**HTTP semantics to remember:**

| Verb | Use | Idempotent | Typical status |
|---|---|---|---|
| GET | Read | Yes | 200 |
| POST | Create / command | No (make it idempotent with a key) | 201 + Location / 202 |
| PUT | Full replace | Yes | 200 / 204 |
| PATCH | Partial update | Not necessarily | 200 / 204 |
| DELETE | Remove | Yes | 204 |

**Pitfall:** `produces`/`consumes` mismatches give 406/415 -- these are client errors, not bugs; make sure error responses still have a JSON body.

### @PathVariable / @RequestParam / @RequestHeader / @CookieValue
**What:** Bind parts of the request to parameters. Conversion is automatic (`long`, `UUID`, enums, `LocalDate` with `@DateTimeFormat(iso = ISO.DATE)`).
**Key attributes:** `name`/`value`, `required` (default `true`), `defaultValue` (implies not required).
**Pitfalls:**
- Since Spring 6.1, parameter names require compiling with `-parameters` (Boot's Maven/Gradle plugins do this) or explicit names: `@PathVariable("id")`.
- `@RequestParam List<Long> ids` accepts `?ids=1,2,3` or repeated params -- cap the size to avoid huge `IN` queries.
- Treat headers as untrusted input like everything else (a client can send any `X-User-Id`).

### @RequestBody
**What:** Deserialize the body with a message converter (Jackson). Combine with `@Valid` for validation.
**Pitfalls:** Unknown JSON fields fail or are ignored depending on Jackson config (`spring.jackson.deserialization.fail-on-unknown-properties`, default false in Boot). Bound DTOs must not be entities -- mass assignment risk (client sets `role=ADMIN`).

### @RequestPart (multipart)
```java
@PostMapping(path = "/{orderId}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public DocumentRef upload(@PathVariable long orderId,
                          @RequestPart("file") MultipartFile file,
                          @RequestPart("meta") @Valid DocumentMeta meta) { ... }
```
Set `spring.servlet.multipart.max-file-size` / `max-request-size`; stream large files to object storage instead of holding them in memory.

### @ModelAttribute
Binds query/form parameters onto an object -- great for complex search filters: `public Page<OrderSummary> search(@Valid @ModelAttribute OrderFilter filter, Pageable pageable)`.

### @ResponseStatus
On a method: fixed success status (`CREATED`, `NO_CONTENT`). On an exception class: status when that exception escapes (see Chapter 8).

### @CrossOrigin
Per-controller CORS. In real systems configure CORS **centrally** (`WebMvcConfigurer.addCorsMappings` or Spring Security `cors()`), never `@CrossOrigin(origins = "*")` together with credentials.

### @InitBinder
Per-controller binding customisation, e.g. trimming strings or disallowing fields: `binder.setDisallowedFields("id", "role")`.

### @HttpExchange / @GetExchange / @PostExchange (Spring 6 HTTP interfaces)
**Package:** `org.springframework.web.service.annotation`
**What:** Declarative HTTP clients -- like Feign, but built into Spring and backed by `RestClient` or `WebClient`.
```java
@HttpExchange("/api/v1/inventory")
public interface InventoryClient {
    @GetExchange("/{sku}")
    StockLevel stock(@PathVariable String sku);

    @PostExchange("/reservations")
    ReservationId reserve(@RequestBody ReserveRequest request);
}

@Bean
InventoryClient inventoryClient(RestClient.Builder builder) {
    RestClient client = builder.baseUrl("http://inventory-service").build();
    return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client)).build()
                                  .createClient(InventoryClient.class);
}
```
**Production note:** configure connect/read timeouts on the underlying client -- defaults may wait far too long.

## 6.2 Interview Questions

**Q1. `@Controller` vs `@RestController`?** `@RestController` adds `@ResponseBody` to every method, so return values become the response body instead of view names.

**Q2. `@PathVariable` vs `@RequestParam`?** Path variables identify a resource (`/orders/42`); request params filter, sort or paginate (`?status=PAID`).

**Q3. How do you make POST idempotent?** Client sends an `Idempotency-Key` header; the server stores key + result with a unique constraint and returns the stored result on retries.

**Q4. Why not return entities from controllers?** Lazy loading outside the transaction, cyclic references, exposing internal fields, and coupling the API contract to the schema.

---

# Chapter 7: Bean Validation Annotations (jakarta.validation)

## 7.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Valid` | Trigger validation (and cascade into nested objects) | "Check this object" |
| `@Validated` | Spring: enable method validation / choose groups | "Check method parameters" |
| `@NotNull` / `@NotEmpty` / `@NotBlank` | Presence checks | "Null / empty / whitespace" |
| `@Size(min, max)` | Length of String/collection | "How long" |
| `@Min` / `@Max` / `@Positive` / `@DecimalMin` / `@Digits` | Numeric range / precision | "How much" |
| `@Email` / `@Pattern` | Format | "What shape" |
| `@Past` / `@Future` / `@PastOrPresent` / `@FutureOrPresent` | Temporal | "When" |
| `@AssertTrue` | Custom boolean rule method | "Quick cross-field rule" |
| `@Constraint` | Define your own constraint | "Business rule as annotation" |

### The presence trio (remember this table)

| Value | `@NotNull` | `@NotEmpty` | `@NotBlank` |
|---|---|---|---|
| `null` | fail | fail | fail |
| `""` | pass | fail | fail |
| `"   "` | pass | pass | fail |
| `"abc"` | pass | pass | pass |
| Applies to | any type | String, Collection, Map, array | CharSequence only |

### @Valid vs @Validated
**Packages:** `jakarta.validation.Valid` / `org.springframework.validation.annotation.Validated`
**What:** `@Valid` (standard) validates the annotated object and **cascades** into nested fields/elements also marked `@Valid`. `@Validated` (Spring) on a **class** enables *method validation* (constraints on parameters and return values of any Spring bean, via a proxy) and supports **validation groups**.
**How it works internally:** For `@RequestBody @Valid`, MVC's argument resolver calls the validator and throws `MethodArgumentNotValidException`. For `@Validated` beans, `MethodValidationPostProcessor` wraps the bean in a proxy that validates arguments before invoking -- failures throw `ConstraintViolationException` (and in Spring 6.1+ MVC controllers may raise `HandlerMethodValidationException`).
**Real-time usage:**
```java
public record CreateOrderRequest(
        @NotBlank String customerId,
        @NotEmpty @Size(max = 50) List<@Valid OrderLine> lines,      // validate each element
        @Valid @NotNull Address shippingAddress,                      // cascade into nested object
        @Pattern(regexp = "^[A-Z]{3}$") String currency) { }

public record OrderLine(@NotBlank String sku,
                        @Positive @Max(1000) int quantity,
                        @DecimalMin(value = "0.00", inclusive = false) @Digits(integer = 10, fraction = 2) BigDecimal unitPrice) { }

@Service
@Validated
public class RefundService {
    public Refund refund(@NotNull Long orderId, @Positive BigDecimal amount) { ... } // validated by proxy
}
```
**Pitfalls:**
- Forgetting `@Valid` on a nested field or on collection elements -> nested constraints are silently ignored.
- Method validation works only through the proxy (no self-invocation) -- same rule as `@Transactional`.
- Validation is for **input shape**; business invariants (stock available, credit limit) belong in the domain/service and may need the database.

### Validation groups
```java
public interface OnCreate {}  public interface OnUpdate {}

public record ProductDto(@Null(groups = OnCreate.class) @NotNull(groups = OnUpdate.class) Long id,
                         @NotBlank(groups = {OnCreate.class, OnUpdate.class}) String name) { }

@PostMapping  public ProductDto create(@Validated(OnCreate.class) @RequestBody ProductDto dto) { ... }
@PutMapping("/{id}") public ProductDto update(@Validated(OnUpdate.class) @RequestBody ProductDto dto) { ... }
```
Groups are powerful but get confusing fast; separate request records per use case (`CreateProductRequest`, `UpdateProductRequest`) are often clearer.

### Custom constraint with @Constraint
```java
@Documented
@Constraint(validatedBy = SupportedCurrencyValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface SupportedCurrency {
    String message() default "currency {validatedValue} is not supported";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

@Component   // Spring injects dependencies into validators
public class SupportedCurrencyValidator implements ConstraintValidator<SupportedCurrency, String> {
    private final CurrencyRegistry registry;
    public SupportedCurrencyValidator(CurrencyRegistry registry) { this.registry = registry; }
    @Override public boolean isValid(String value, ConstraintValidatorContext ctx) {
        return value == null || registry.isSupported(value);   // null handled by @NotNull separately
    }
}
```
`message`, `groups`, `payload` are **mandatory** attributes of every constraint. Return `true` for `null` so the constraint composes with `@NotNull`.

### Class-level (cross-field) constraint
For rules like "endDate after startDate", put a custom constraint on the **type** and validate the whole object, or use `@AssertTrue` on a method: `@AssertTrue(message = "end must be after start") boolean isRangeValid() { return end.isAfter(start); }`.

## 7.2 Interview Questions

**Q1. `@NotNull` vs `@NotEmpty` vs `@NotBlank`?** See the trio table: null / null+empty / null+empty+whitespace.

**Q2. `@Valid` vs `@Validated`?** `@Valid` is standard and cascades; `@Validated` is Spring, enables method-level validation on beans and supports groups.

**Q3. Why are my nested object constraints not checked?** Missing `@Valid` on the nested field or on the collection element type (`List<@Valid Item>`).

**Q4. Which exception for an invalid `@RequestBody`?** `MethodArgumentNotValidException` (400). For method validation on services: `ConstraintViolationException`.

---

# Chapter 8: Exception Handling Annotations

## 8.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@ExceptionHandler` | Method that handles an exception type | "Catch block for the web layer" |
| `@ControllerAdvice` / `@RestControllerAdvice` | Global handlers for all controllers | "One place for all errors" |
| `@ResponseStatus` (on exception class) | Default status for an exception | "This error means 404" |

### @RestControllerAdvice + @ExceptionHandler with ProblemDetail
**Packages:** `org.springframework.web.bind.annotation`
**What:** `@RestControllerAdvice` (= `@ControllerAdvice` + `@ResponseBody`) declares global `@ExceptionHandler` methods. Spring 6 / Boot 3 supports RFC 9457 `ProblemDetail` responses (`application/problem+json`).
**How it works internally:** `ExceptionHandlerExceptionResolver` looks for a matching `@ExceptionHandler` first in the throwing controller, then in advice beans (ordered by `@Order`), choosing the closest exception type in the hierarchy.
**Real-time usage:**
```java
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    public ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setType(URI.create("https://api.acme.com/errors/order-not-found"));
        pd.setProperty("orderId", ex.getOrderId());
        return pd;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validation(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setTitle("Validation failed");
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
                .map(e -> Map.of("field", e.getField(), "message", String.valueOf(e.getDefaultMessage())))
                .toList());
        return pd;
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ProblemDetail conflict(OptimisticLockingFailureException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Resource was modified concurrently, retry");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail unexpected(Exception ex) {
        log.error("Unhandled error", ex);                         // log full stack once, here
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
    }
}
```
**Pitfalls / Production notes:**
- Never return stack traces or SQL messages to clients (information leakage). Log with a correlation/trace ID and return that ID.
- Exceptions thrown in **filters** (e.g. Spring Security) happen before `DispatcherServlet` and are not handled by `@ControllerAdvice` -- configure `AuthenticationEntryPoint`/`AccessDeniedHandler` separately.
- Enable `spring.mvc.problemdetails.enabled=true` (or extend `ResponseEntityExceptionHandler`) so built-in MVC exceptions also produce `ProblemDetail`.
- Use `@RestControllerAdvice(basePackages = "com.acme.api.public")` when internal and public APIs need different error formats.

### @ResponseStatus on exception classes
```java
@ResponseStatus(HttpStatus.NOT_FOUND)
public class OrderNotFoundException extends RuntimeException { ... }
```
Simple, but it couples domain exceptions to HTTP. In layered architectures keep domain exceptions HTTP-free and map them in the advice.

## 8.2 Interview Questions

**Q1. Local vs global `@ExceptionHandler` -- which wins?** The one in the throwing controller wins over advice classes; among advices, `@Order` decides.

**Q2. Why are Spring Security errors not handled by my `@ControllerAdvice`?** They occur in the filter chain before the dispatcher.

**Q3. What is `ProblemDetail`?** Spring 6's representation of RFC 9457 problem details: `type`, `title`, `status`, `detail`, `instance` + custom properties -- a standard error contract.

---

# Chapter 9: JPA and Hibernate Mapping Annotations

## 9.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Entity` / `@Table` | Class maps to a table | "This is a row" |
| `@Id` / `@GeneratedValue` / `@SequenceGenerator` | Primary key and how it is generated | "Who am I" |
| `@Column` | Column details | "Name, length, nullable" |
| `@Transient` | Not persisted | "Calculated only" |
| `@Enumerated(STRING)` | Store enum by name | "Never ORDINAL" |
| `@Embeddable` / `@Embedded` | Value object inside an entity | "Address inside Customer" |
| `@Version` | Optimistic locking | "Lost-update guard" |
| `@ManyToOne` / `@OneToMany` / `@OneToOne` / `@ManyToMany` | Relationships | "How rows connect" |
| `@JoinColumn` / `@JoinTable` | FK / link table details | "Which column connects" |
| `@MappedSuperclass` / `@Inheritance` | Inheritance strategies | "Shared fields / class hierarchy" |
| `@Convert` / `@Converter` | Custom type mapping | "Money <-> BIGINT" |
| `@CreationTimestamp` / `@UpdateTimestamp` | Hibernate timestamps | "When" |
| `@CreatedDate` / `@LastModifiedBy` + `@EntityListeners` | Spring Data auditing | "When and who" |
| `@NaturalId`, `@BatchSize`, `@Formula`, `@SQLRestriction` | Hibernate extras | "Power tools" |

### @Entity, @Table, @Id, @GeneratedValue, @Column
**Package:** `jakarta.persistence`
**What:** Map a class to a table, its identifier and columns.
**How it works internally:** At bootstrap Hibernate builds a metamodel from these annotations; at runtime the persistence context (first-level cache) tracks managed entities, snapshots their state and at flush generates SQL for the differences (**dirty checking**).
**Real-time usage:**
```java
@Entity
@Table(name = "orders",
       indexes = @Index(name = "ix_orders_customer_created", columnList = "customer_id, created_at"),
       uniqueConstraints = @UniqueConstraint(name = "uk_orders_number", columnNames = "order_number"))
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
    private Long id;

    @Column(name = "order_number", nullable = false, length = 32, updatable = false)
    private String orderNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal total;

    @Version
    private long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();

    @Transient
    private boolean discountApplied;     // not stored

    protected Order() { }                // JPA needs a no-arg constructor

    public void addLine(OrderLine line) { lines.add(line); line.setOrder(this); }   // keep both sides in sync
}
```
**Generation strategy -- remember this:**

| Strategy | How | Batch inserts | Use |
|---|---|---|---|
| `IDENTITY` | DB auto-increment; ID known only after INSERT | **Disabled** by Hibernate | MySQL simple apps |
| `SEQUENCE` (+ `allocationSize`) | Pre-fetch IDs in blocks | Works | PostgreSQL/Oracle, high-volume inserts |
| `UUID` (`GenerationType.UUID`, JPA 3.1) | Generated in app | Works | Distributed IDs; prefer time-ordered UUIDs for index locality |
| `TABLE` | Emulated with a table | Slow | Avoid |

**Pitfalls:**
- `allocationSize` must match the sequence `INCREMENT BY`, otherwise IDs collide or jump.
- `@Column(nullable=false, length=...)` only affects generated DDL; real constraints live in your migration scripts (Flyway/Liquibase). Use `spring.jpa.hibernate.ddl-auto=validate` in production.

### @Enumerated
**Rule:** always `EnumType.STRING`. `ORDINAL` (the default!) stores positions; inserting a new constant in the middle silently re-maps every existing row -- a data-corruption incident waiting to happen.

### @Embeddable / @Embedded / @AttributeOverride
```java
@Embeddable
public record Address(String street, String city, String postalCode, String country) { }  // records supported (Hibernate 6.2+)

@Embedded
@AttributeOverride(name = "city", column = @Column(name = "ship_city"))
private Address shippingAddress;
```
Value objects (Money, Address, DateRange) without their own table -- richer domain model, same row.

### @Version (optimistic locking)
**What:** Hibernate adds `WHERE version = ?` to every UPDATE and increments it. If another transaction changed the row, 0 rows update -> `OptimisticLockException` (Spring: `ObjectOptimisticLockingFailureException`).
**Real use:** inventory, wallet balances, order status transitions under concurrent requests. Map the exception to HTTP 409 or retry the whole transaction (Spring Retry / Resilience4j).
**Pitfall:** retry the **transaction**, not the save call inside it -- the persistence context holds stale state.

### Relationships: @ManyToOne, @OneToMany, @OneToOne, @ManyToMany
**Defaults to memorise:**

| Annotation | Default fetch | Recommended |
|---|---|---|
| `@ManyToOne` | EAGER | Set `LAZY` |
| `@OneToOne` | EAGER | Set `LAZY` (+ `@MapsId` for shared PK) |
| `@OneToMany` | LAZY | Keep LAZY |
| `@ManyToMany` | LAZY | Keep LAZY; prefer an explicit join entity |

**Key attributes:** `mappedBy` (inverse side, no FK owned), `cascade`, `orphanRemoval`, `fetch`, `optional`.
**Pitfalls:**
- EAGER `@ManyToOne` on lists of entities causes **N+1 queries**. Make everything LAZY and fetch what each use case needs with `JOIN FETCH` or `@EntityGraph` (Chapter 10).
- `cascade = ALL` on `@ManyToOne` (child -> parent) can delete parents. Cascade only from aggregate root to children.
- Replacing a collection with `orphanRemoval = true` (`order.setLines(newList)`) throws "A collection with cascade=all-delete-orphan was no longer referenced" -- mutate the existing collection (`clear()` + `addAll`).
- `@ManyToMany` with `List` deletes and reinserts all link rows on change; use `Set` or a join entity with its own columns (quantity, createdAt).
- Bidirectional relationships: always update both sides (helper methods like `addLine`).

### @MappedSuperclass and @Inheritance
- `@MappedSuperclass`: shared columns (`id`, `createdAt`, `version`) in a base class, no table for the base -- the common, simple choice.
- `@Inheritance(strategy = SINGLE_TABLE | JOINED | TABLE_PER_CLASS)`: real polymorphic entities. `SINGLE_TABLE` (+ `@DiscriminatorColumn`) is fastest; `JOINED` is normalised but joins on every read.

### @Convert / @Converter
```java
@Converter(autoApply = true)
public class MoneyConverter implements AttributeConverter<Money, Long> {   // store minor units
    public Long convertToDatabaseColumn(Money m) { return m == null ? null : m.minorUnits(); }
    public Money convertToEntityAttribute(Long v) { return v == null ? null : Money.ofMinor(v); }
}
```
Use for value types, encrypted columns (with care: you cannot query by them), JSON columns.

### Timestamps and auditing
| Option | Annotations | Fills |
|---|---|---|
| Hibernate | `@CreationTimestamp`, `@UpdateTimestamp` | Timestamps |
| Spring Data JPA auditing | `@CreatedDate`, `@LastModifiedDate`, `@CreatedBy`, `@LastModifiedBy` + `@EntityListeners(AuditingEntityListener.class)` + `@EnableJpaAuditing` + an `AuditorAware<String>` bean | Timestamps **and** user |

```java
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class Auditable {
    @CreatedDate @Column(updatable = false) private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    @CreatedBy @Column(updatable = false) private String createdBy;
}
```
Store `Instant` (UTC). Use `TIMESTAMP WITH TIME ZONE` / UTC session time zone (`spring.jpa.properties.hibernate.jdbc.time_zone=UTC`).

### Hibernate power tools
| Annotation | Purpose | Note |
|---|---|---|
| `@NaturalId` | Business key (`orderNumber`, `email`) with cached lookup | Great for `equals`/`hashCode` |
| `@BatchSize(size = 50)` | Load lazy collections for many parents in one `IN` query | Cheap N+1 mitigation; or global `hibernate.default_batch_fetch_size` |
| `@Formula("(select count(*) from order_line l where l.order_id = id)")` | Read-only computed column | Runs on every load |
| `@SQLRestriction("deleted = false")` | Filter rows (soft delete) | Hibernate 6.3+, replaces deprecated `@Where` |
| `@DynamicUpdate` | UPDATE only changed columns | Useful for wide tables |
| `@Immutable` | Read-only entity (views) | Skips dirty checking |

## 9.2 Interview Questions

**Q1. Why is `IDENTITY` bad for batch inserts?** Hibernate must execute each INSERT immediately to learn the ID, so JDBC batching is disabled.

**Q2. Default fetch type of `@ManyToOne`?** EAGER -- set it to LAZY.

**Q3. What does `@Version` do?** Optimistic locking: version check in the UPDATE's WHERE clause; concurrent modification throws an optimistic-lock exception.

**Q4. `@Enumerated(ORDINAL)` risk?** Reordering or inserting enum constants corrupts the meaning of stored data.

**Q5. `mappedBy` meaning?** Marks the inverse side; the other side owns the foreign key and is the one Hibernate uses to write it.

---

# Chapter 10: Spring Data Repository Annotations

## 10.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Query` | Custom JPQL/native query | "Write the SQL yourself" |
| `@Param` | Named parameter binding | ":status" |
| `@Modifying` | UPDATE/DELETE query | "Changes rows, not entities" |
| `@EntityGraph` | Fetch associations in the same query | "N+1 killer" |
| `@Lock` | Pessimistic/optimistic lock mode | "SELECT ... FOR UPDATE" |
| `@QueryHints` | JPA hints (fetch size, timeout, read-only) | "Tuning knobs" |
| `@EnableJpaRepositories` | Configure repository scanning | "Where are the repos" (auto in Boot) |

### @Query / @Param
```java
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Derived query: method name parsed into JPQL
    List<Order> findTop10ByCustomerIdAndStatusOrderByCreatedAtDesc(long customerId, OrderStatus status);

    // JPQL with constructor projection -> no entity loading, no dirty checking
    @Query("""
           select new com.acme.order.OrderSummary(o.id, o.orderNumber, o.status, o.total)
           from Order o where o.customer.id = :customerId and o.createdAt >= :from
           """)
    Page<OrderSummary> findSummaries(@Param("customerId") long customerId,
                                     @Param("from") Instant from, Pageable pageable);

    // Native query for DB-specific features; countQuery needed for pagination
    @Query(value = "select * from orders where status = :status for update skip locked limit :n",
           nativeQuery = true)
    List<Order> claimBatch(@Param("status") String status, @Param("n") int n);
}
```
**Pitfalls:** `JOIN FETCH` + `Pageable` on collections = Hibernate paginates **in memory** (warning HHH90003004) -> fetch IDs page first, then fetch entities by IDs. Native queries bypass entity mappings and are not portable.

### @Modifying
```java
@Modifying(clearAutomatically = true, flushAutomatically = true)
@Query("update Order o set o.status = :to where o.status = :from and o.createdAt < :before")
int expire(@Param("from") OrderStatus from, @Param("to") OrderStatus to, @Param("before") Instant before);
```
Bulk updates skip the persistence context, `@Version` increments, entity listeners and cascades. `clearAutomatically` prevents reading stale managed entities afterwards. Requires a transaction.

### @EntityGraph
```java
@EntityGraph(attributePaths = {"lines", "customer"})
Optional<Order> findWithLinesById(Long id);       // one query with joins instead of 1 + N
```
Use per use case; do not make associations EAGER globally.

### @Lock and @QueryHints
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)                                    // SELECT ... FOR UPDATE
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
Optional<Wallet> findForUpdateById(Long id);

@QueryHints({ @QueryHint(name = org.hibernate.jpa.HibernateHints.HINT_FETCH_SIZE, value = "500"),
              @QueryHint(name = org.hibernate.jpa.HibernateHints.HINT_READ_ONLY, value = "true") })
@Query("select o from Order o where o.createdAt < :before")
Stream<Order> streamOld(@Param("before") Instant before);   // consume inside @Transactional(readOnly = true), close the stream
```
**Choose:** optimistic (`@Version`) for low contention, pessimistic (`@Lock`) for hot rows where retries would be frequent (wallet debits, seat booking). Always set a lock timeout.

## 10.2 Interview Questions

**Q1. Why `@Modifying`?** Tells Spring Data the query is an UPDATE/DELETE so it uses `executeUpdate()`; combine with a transaction and usually `clearAutomatically`.

**Q2. How do you fix N+1?** `JOIN FETCH`, `@EntityGraph`, `@BatchSize`/default batch fetch size, or DTO projections.

**Q3. Pessimistic vs optimistic locking?** Pessimistic locks the row in the DB (`FOR UPDATE`), blocking others; optimistic detects conflicts at commit with a version column and fails one transaction.

---

# Chapter 11: Transaction Annotations

## 11.1 At a Glance

| Annotation / attribute | Purpose | Remember it as |
|---|---|---|
| `@Transactional` | Run method in a transaction (via proxy) | "All or nothing" |
| `propagation` | What to do if a transaction already exists | "Join, new, or refuse" |
| `isolation` | Visibility of concurrent changes | "What can I see" |
| `readOnly` | Hint: no writes | "Faster reads" |
| `timeout` | Max seconds | "Don't hold locks forever" |
| `rollbackFor` / `noRollbackFor` | Which exceptions roll back | "Checked exceptions don't, by default" |
| `@TransactionalEventListener` | Run listener at a transaction phase | "After commit, then notify" |
| `@EnableTransactionManagement` | Enable proxies (auto in Boot) | "Switch" |

### @Transactional
**Package:** `org.springframework.transaction.annotation` (prefer over `jakarta.transaction.Transactional`) | **Target:** TYPE, METHOD
**What:** Declarative transaction demarcation.
**How it works internally:**
```
caller -> [proxy: TransactionInterceptor] -> target method
            1. PlatformTransactionManager.getTransaction(definition)  -> binds a Connection/EntityManager to the thread (ThreadLocal)
            2. invoke target
            3. RuntimeException/Error -> rollback ; otherwise -> commit (flush first)
```
**Real-time usage:**
```java
@Service
@Transactional(readOnly = true)                  // default for the class: reads
@RequiredArgsConstructor
public class OrderService {

    public OrderResponse get(long id) { ... }    // read-only transaction

    @Transactional(timeout = 5, rollbackFor = PaymentDeclinedException.class)  // write method overrides
    public OrderResponse place(CreateOrderRequest req) {
        Order order = orderRepository.save(Order.from(req));
        inventoryService.reserve(order);          // same transaction (REQUIRED)
        events.publishEvent(new OrderPlaced(order.getId()));   // delivered after commit (see below)
        return mapper.toResponse(order);
    }
}
```

**Propagation -- memorise with real uses:**

| Propagation | Behaviour | Real use |
|---|---|---|
| `REQUIRED` (default) | Join existing or create new | 95% of service methods |
| `REQUIRES_NEW` | Suspend current, start a new independent one | Audit/outbox log that must persist even if the caller rolls back |
| `NESTED` | Savepoint within the current (JDBC only) | Partial rollback of a step in a batch |
| `SUPPORTS` | Join if exists, else run without | Rare read helpers |
| `MANDATORY` | Must be called inside one, else exception | Guard repository-like methods |
| `NOT_SUPPORTED` | Suspend; run without transaction | Long non-transactional work |
| `NEVER` | Exception if a transaction exists | Guard against calling remote APIs inside a transaction |

**Isolation:** `READ_COMMITTED` (default in PostgreSQL/Oracle/SQL Server), `REPEATABLE_READ` (MySQL InnoDB default), `SERIALIZABLE`. Use `DEFAULT` unless you have a specific anomaly to prevent; prefer explicit locking (`@Version`, `@Lock`) over raising isolation globally.

**readOnly = true:** Hibernate skips dirty checking and snapshots (less memory/CPU); with routing data sources it can send reads to a replica; some drivers set the connection read-only.

**Pitfalls / Production notes (the famous ones):**
1. **Self-invocation:** `this.place()` from another method of the same bean bypasses the proxy -> no transaction. Move the method to another bean or restructure.
2. **Non-public methods:** proxies only intercept public (Spring 6 also protected/package for CGLIB, but keep them public).
3. **Checked exceptions commit by default.** Add `rollbackFor = Exception.class` or use unchecked exceptions.
4. **Catching the exception inside** the transactional method means no rollback -- and catching it in the caller after an inner `REQUIRED` method marked the transaction rollback-only gives `UnexpectedRollbackException`.
5. **Remote calls inside transactions** hold a DB connection while waiting on the network -> pool exhaustion under load. Call external services before/after, or use the outbox pattern.
6. **REQUIRES_NEW needs a second connection** while the first is held -> with a small pool and many threads, a pool-wide deadlock.
7. `@Transactional` on a `private` method or on a class not managed by Spring does nothing -- no error, no transaction.

### @TransactionalEventListener
```java
@Component
@RequiredArgsConstructor
public class OrderPlacedListener {
    private final KafkaTemplate<String, OrderPlacedEvent> kafka;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)     // default phase
    public void on(OrderPlaced event) {
        kafka.send("order-placed", String.valueOf(event.orderId()), OrderPlacedEvent.from(event));
    }
}
```
Phases: `BEFORE_COMMIT`, `AFTER_COMMIT`, `AFTER_ROLLBACK`, `AFTER_COMPLETION`. Guarantees you never announce an order that was rolled back.
**Pitfall:** if the app crashes between commit and send, the event is lost -> for guaranteed delivery use the **transactional outbox** (write the event row in the same transaction, relay it asynchronously). Inside `AFTER_COMMIT` the transaction is finished; DB writes there need `REQUIRES_NEW`.

## 11.2 Interview Questions

**Q1. How does `@Transactional` work?** A proxy around the bean starts/joins a transaction via the `PlatformTransactionManager`, binds resources to the thread, invokes the method, and commits or rolls back.

**Q2. Why didn't my transaction roll back?** Checked exception, exception swallowed, self-invocation, non-public method, or the bean is not a Spring proxy.

**Q3. When use `REQUIRES_NEW`?** For work that must commit independently of the caller (audit logs, failure records), knowing it uses an extra connection.

**Q4. Why not call external APIs inside a transaction?** It holds DB connections and locks for network latency, can't be rolled back, and causes pool exhaustion under load.
