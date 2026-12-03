
# Chapter 24: Testing Annotations (JUnit 5, Mockito, Spring Test, Testcontainers)

## 24.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Test` | A test method | "Run me" |
| `@BeforeEach` / `@AfterEach` | Per-test setup/teardown | "Around each" |
| `@BeforeAll` / `@AfterAll` | Once per class (static by default) | "Around all" |
| `@DisplayName` / `@Nested` | Readable names / grouped scenarios | "Tests as documentation" |
| `@ParameterizedTest` + `@ValueSource` / `@CsvSource` / `@MethodSource` / `@EnumSource` | Same test, many inputs | "Table-driven tests" |
| `@Disabled` / `@Tag` / `@Timeout` / `@TempDir` | Skip / categorise / time-box / temp folder | "Test controls" |
| `@ExtendWith` | Plug in extensions (Mockito, Spring) | "Add powers" |
| `@Mock` / `@InjectMocks` / `@Spy` / `@Captor` | Mockito test doubles | "Fake, inject, partial, capture" |
| `@SpringBootTest` | Full application context | "Whole app" |
| `@WebMvcTest` / `@DataJpaTest` / `@JsonTest` / `@RestClientTest` | Slice tests | "Only one layer" |
| `@MockitoBean` / `@MockitoSpyBean` | Replace a bean in the context with a mock (Boot 3.4+) | "Mock inside Spring" |
| `@AutoConfigureMockMvc` | MockMvc in a full context | "HTTP without a server" |
| `@TestConfiguration` | Extra beans only for tests | "Test wiring" |
| `@ActiveProfiles` | Activate profiles | "Test profile" |
| `@DynamicPropertySource` | Properties computed at runtime (container ports) | "Dynamic config" |
| `@Sql` | Run SQL scripts before/after | "Seed data" |
| `@DirtiesContext` | Throw away the cached context | "Expensive reset" |
| `@WithMockUser` | Fake authenticated user | "Log in for the test" |
| `@Testcontainers` / `@Container` / `@ServiceConnection` | Real DB/Kafka in Docker | "Real dependencies" |

### JUnit 5 essentials
```java
@DisplayName("Order pricing")
class PricingServiceTest {

    private PricingService pricing;

    @BeforeEach
    void setUp() { pricing = new PricingService(new FixedTaxClient(18), new DefaultDiscountPolicy()); }

    @ParameterizedTest(name = "{0} units at {1} -> {2}")
    @CsvSource({ "1, 100.00, 118.00", "10, 100.00, 1062.00" })    // 10% bulk discount above 5 units
    void calculatesTotal(int qty, BigDecimal price, BigDecimal expected) {
        assertThat(pricing.total(qty, price)).isEqualByComparingTo(expected);
    }

    @Nested
    @DisplayName("when the coupon is expired")
    class ExpiredCoupon {
        @Test
        void rejectsCoupon() {
            assertThatThrownBy(() -> pricing.apply(Coupon.expired()))
                    .isInstanceOf(CouponExpiredException.class);
        }
    }
}
```

### Mockito: @Mock, @InjectMocks, @Spy, @Captor
```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orderRepository;
    @Mock ApplicationEventPublisher events;
    @InjectMocks OrderService orderService;                 // constructor injection of the mocks
    @Captor ArgumentCaptor<OrderPlaced> eventCaptor;

    @Test
    void publishesEventWhenOrderPlaced() {
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        orderService.place(sampleRequest());
        verify(events).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().customerId()).isEqualTo("c-1");
    }
}
```
`MockitoExtension` uses **strict stubs**: unused stubbings fail the test -- keeps tests honest. Prefer pure unit tests (no Spring) for business logic: they run in milliseconds.

### Spring slices -- choose the smallest context

| Need to test | Use | Loads | Speed |
|---|---|---|---|
| Business logic | Plain JUnit + Mockito | Nothing | Fastest |
| Controller mapping, validation, JSON, security rules | `@WebMvcTest(OrderController.class)` | MVC layer only | Fast |
| Repository queries, mappings | `@DataJpaTest` (+ Testcontainers) | JPA + DataSource | Medium |
| JSON (de)serialization | `@JsonTest` | Jackson | Fast |
| HTTP client code | `@RestClientTest` | Client + MockRestServiceServer | Fast |
| End-to-end wiring | `@SpringBootTest` (+ `@AutoConfigureMockMvc` or `webEnvironment = RANDOM_PORT`) | Everything | Slowest |

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orderService;              // Boot 3.4+: replaces deprecated @MockBean

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void rejectsInvalidRequest() throws Exception {
        mvc.perform(post("/api/v1/orders").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", "k-1")
                .content("""
                         {"customerId":"", "lines":[]}
                         """))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.title").value("Validation failed"));
    }
}
```

### Testcontainers with @ServiceConnection (Boot 3.1+)
```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)   // don't swap in H2
@Testcontainers
class OrderRepositoryTest {

    @Container
    @ServiceConnection                                    // Boot wires spring.datasource.* from the container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderRepository repository;

    @Test
    @Sql("/sql/orders-seed.sql")
    void findsSummariesForCustomer() { ... }
}
```
Test against the **same database engine** as production; H2 hides dialect differences (`FOR UPDATE SKIP LOCKED`, JSON columns, sequences).

### Performance of the test suite (architect concern)
- Spring caches application contexts **by configuration**. Each different combination of `@MockitoBean`s, `@ActiveProfiles`, properties or `@Import` creates a new context -> a suite with 40 unique combinations starts Spring 40 times.
- `@DirtiesContext` discards the cache -> avoid; reset state instead (`@Sql` cleanup, `@Transactional` test rollback).
- `@Transactional` on tests rolls back after each test -- but code using `REQUIRES_NEW` or async threads commits outside it, and it can hide lazy-loading bugs. Know what you're testing.
- Standardise on a few base test classes / composed annotations (`@IntegrationTest`) so contexts are shared.

## 24.2 Interview Questions

**Q1. `@SpringBootTest` vs `@WebMvcTest`?** Full context vs MVC slice only (controllers, advice, filters, converters); services must be mocked in the slice.

**Q2. `@Mock` vs `@MockitoBean` (`@MockBean`)?** `@Mock` is a plain Mockito mock for unit tests; `@MockitoBean` replaces a bean inside the Spring context (and changes the context cache key).

**Q3. Why is our test suite slow?** Too many unique Spring contexts (different mock-bean sets, profiles), `@DirtiesContext`, full `@SpringBootTest` where slices or unit tests would do.

---

# Chapter 25: Real-Time End-to-End Example -- One Request, Every Annotation

> **Scenario:** A customer places an order. We follow the request through the Order Service and on to the Notification Service, noting which annotation acts at each step and *when*.

## 25.1 The Flow

```
 [Client] POST /api/v1/orders  (JWT, Idempotency-Key)
    |
    v
 (1) Security filter chain ........ @EnableWebSecurity, SecurityFilterChain (JWT validated)
    |
    v
 (2) OrderController .............. @RestController @RequestMapping @PostMapping
    |                               @Valid @RequestBody (validation -> 400 via @RestControllerAdvice)
    v
 (3) OrderService (proxy chain) ... @PreAuthorize -> @Retryable -> @Transactional -> @Observed
    |      |
    |      +--> InventoryClient ... @HttpExchange / @FeignClient + @CircuitBreaker @Retry @Bulkhead
    |      +--> OrderRepository ... @Entity @Version @OneToMany ; save -> INSERT at flush
    |      +--> publishEvent(OrderPlaced)
    v
 (4) COMMIT
    |
    v
 (5) @TransactionalEventListener(AFTER_COMMIT) -> KafkaTemplate.send("order-placed")
                                                   |
 ============================== Kafka ============|=================================
                                                   v
 (6) Notification Service ......... @KafkaListener @RetryableTopic @DltHandler
                                    -> @Async("notificationExecutor") email sender
 (7) Read side .................... @Cacheable("orders") on GET /orders/{id}
 (8) Housekeeping ................. @Scheduled + @SchedulerLock: expire unpaid orders
 (9) Tests ........................ @WebMvcTest, @DataJpaTest + @ServiceConnection, @SpringBootTest
```

## 25.2 The Code, Layer by Layer

**Configuration (startup)**
```java
@ConfigurationProperties(prefix = "orders")
@Validated
public record OrderProperties(@NotNull Duration paymentTimeout, @Min(1) int maxLinesPerOrder) { }
```

**Web layer**
```java
@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse place(@Valid @RequestBody CreateOrderRequest request,
                               @RequestHeader("Idempotency-Key") String key,
                               @AuthenticationPrincipal Jwt jwt) {
        return orderService.place(jwt.getSubject(), request, key);
    }
}
```

**Service layer -- the proxy chain**
```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orders;
    private final InventoryClient inventory;
    private final ApplicationEventPublisher events;

    @PreAuthorize("hasAuthority('SCOPE_orders:write')")                // 1st: is the caller allowed?
    @Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3)  // 2nd: retry whole tx
    @Transactional                                                     // 3rd: one transaction per attempt
    @Observed(name = "order.place")                                    // metrics + trace span
    public OrderResponse place(String customerId, CreateOrderRequest req, String idempotencyKey) {
        return orders.findByIdempotencyKey(idempotencyKey)             // idempotent POST
                .map(OrderResponse::from)
                .orElseGet(() -> {
                    inventory.reserve(ReserveRequest.from(req));       // remote call: keep it short, has timeouts + CB
                    Order order = orders.save(Order.place(customerId, req, idempotencyKey));
                    events.publishEvent(new OrderPlaced(order.getId(), customerId));
                    return OrderResponse.from(order);
                });
    }
}
```

> **Architect's Note:** The remote `inventory.reserve` call inside the transaction is a deliberate trade-off for readability here. In a high-traffic system you would reserve before opening the transaction, or model the whole flow as a saga (reserve -> place -> compensate on failure), so DB connections are never held during network calls.

**Resilient client**
```java
@Component
@RequiredArgsConstructor
public class InventoryClient {
    private final InventoryHttp http;      // @HttpExchange interface

    @CircuitBreaker(name = "inventory")
    @Retry(name = "inventory")
    @Bulkhead(name = "inventory")
    public void reserve(ReserveRequest request) { http.reserve(request); }
}
```

**Persistence**
```java
@Entity @Table(name = "orders")
public class Order extends Auditable {           // @MappedSuperclass with @CreatedDate etc.
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @Column(unique = true, nullable = false, updatable = false) private String idempotencyKey;
    @Enumerated(EnumType.STRING) private OrderStatus status;
    @Version private long version;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();
}
```

**After commit -> Kafka**
```java
@Component
@RequiredArgsConstructor
public class OrderEventsPublisher {
    private final KafkaTemplate<String, OrderPlacedEvent> kafka;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderPlaced e) {
        kafka.send("order-placed", String.valueOf(e.orderId()), new OrderPlacedEvent(e.orderId(), e.customerId()));
    }
}
```

**Notification Service**
```java
@Component
@RequiredArgsConstructor
public class OrderPlacedConsumer {
    private final EmailService email;

    @RetryableTopic(attempts = "3", backoff = @Backoff(delay = 2000, multiplier = 2))
    @KafkaListener(topics = "order-placed", groupId = "notification-service")
    public void on(OrderPlacedEvent event) { email.sendConfirmation(event); }   // @Async inside EmailService

    @DltHandler
    public void dead(OrderPlacedEvent event) { /* alert + store for manual replay */ }
}
```

**Read side and housekeeping**
```java
@Cacheable(cacheNames = "orders", key = "#id", sync = true)
@Transactional(readOnly = true)
public OrderResponse get(long id) { ... }

@Scheduled(cron = "0 */5 * * * *", zone = "UTC")
@SchedulerLock(name = "expireUnpaidOrders", lockAtMostFor = "PT4M")
public void expireUnpaidOrders() { ... }
```

## 25.3 What Fires When (Memorise This Order)

| Phase | Annotations acting | Mechanism |
|---|---|---|
| Build time | Lombok, MapStruct, configuration processor | Annotation processors |
| Startup | `@SpringBootApplication`, `@Configuration`, `@Bean`, `@ConditionalOn*`, `@ConfigurationProperties` + `@Validated`, `@Entity` metamodel, `@KafkaListener` containers, `@Scheduled` registration | Context refresh, BeanPostProcessors, proxies created |
| Request (filters) | Security filter chain | Servlet filters (before MVC) |
| Request (MVC) | `@RequestMapping`, `@PathVariable`, `@RequestBody`, `@Valid`, `@ExceptionHandler` | DispatcherServlet, argument resolvers |
| Service call | `@PreAuthorize`, `@Retryable`, `@Transactional`, `@Cacheable`, `@CircuitBreaker`, `@Observed`, `@Async` | Proxy interceptor chain (ordered) |
| Persistence | `@Version`, relationship mappings, auditing listeners | Hibernate flush / dirty checking |
| After commit | `@TransactionalEventListener` | Transaction synchronization |
| Async / messaging | `@KafkaListener`, `@RetryableTopic`, `@Async`, `@Scheduled` | Listener containers, executors |

---

# Chapter 26: Annotation Pitfalls and Production Incidents

Each case: **Symptom -> Root cause -> Fix.** These are the bugs that hit real teams repeatedly.

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Data saved partially after an exception | `@Transactional` method called from the same class (self-invocation) -> no proxy, no transaction | Move to another bean / call through the proxy; test rollback behaviour |
| 2 | No rollback on a business failure | Checked exception -> commit by default | `rollbackFor = Exception.class` or use unchecked exceptions |
| 3 | `@Transactional` "doesn't work" on a helper | Method is `private` or class not a Spring bean | Public method on a Spring-managed bean |
| 4 | Email "async" call blocks the request | `@Async` self-invocation or missing `@EnableAsync` | Separate bean + enable async |
| 5 | Pod OOM under traffic spike | `@Async` default executor with unbounded queue | Bounded queue + rejection policy + metrics |
| 6 | Async errors vanish | `@Async void` exceptions not handled | Return `CompletableFuture` or register `AsyncUncaughtExceptionHandler` |
| 7 | Cache never hit | `@Cacheable` self-invocation, or key includes a non-stable parameter | Call via proxy; explicit `key` |
| 8 | `StackOverflowError` / slow `hashCode` on entities | Lombok `@Data` / `@ToString` / `@EqualsAndHashCode` on bidirectional JPA entities | `@Getter`/`@Setter` only; exclude associations; ID-based equals with constant hashCode |
| 9 | Order statuses suddenly wrong after release | `@Enumerated(ORDINAL)` + new enum constant inserted in the middle | `EnumType.STRING`, data migration |
| 10 | 1 request -> 300 SQL queries | EAGER `@ManyToOne` / lazy collections in loops (N+1) | LAZY everywhere + `@EntityGraph` / `JOIN FETCH` / batch fetching |
| 11 | Nightly job ran 3 times, customers emailed 3 times | `@Scheduled` on every replica | ShedLock `@SchedulerLock`, or K8s CronJob |
| 12 | Config value is `null` | `@Value` on a `static` field, or bean created with `new` | Instance field / constructor injection; let Spring create the bean |
| 13 | Feature silently disabled | Missing `@EnableMethodSecurity` / `@EnableScheduling` / `@EnableCaching` / `@EnableAsync` | Add the switch + a test that proves the behaviour (403, cache hit, job run) |
| 14 | Two different instances of a "singleton" | `@Configuration(proxyBeanMethods = false)` and one `@Bean` method calls another | Inject as a method parameter |
| 15 | Weird state after `/actuator/refresh` | `@RefreshScope` bean re-created mid-traffic; references captured elsewhere | Use `@ConfigurationProperties` rebinding or restart pods |
| 16 | CI suite takes 40 minutes | Many unique `@MockitoBean`/profile combinations -> dozens of Spring contexts; `@DirtiesContext` | Shared test configurations, slices, unit tests |
| 17 | Double charge on timeout | `@Retry` / `@Retryable` on a non-idempotent payment call | Idempotency key at the provider; retry only idempotent operations |
| 18 | Event sent for an order that does not exist | Kafka send inside `@Transactional` before commit; transaction later rolled back | `@TransactionalEventListener(AFTER_COMMIT)` or outbox |
| 19 | Validation of nested items ignored | Missing `@Valid` on nested field / `List<@Valid Item>` | Add cascading `@Valid` |
| 20 | Public endpoint exposed admin data | Relied on `@Hidden` (docs) or forgot `@PreAuthorize`; no URL rule | Security rules in `SecurityFilterChain` + method security + tests for 401/403 |

> **Architect's Note:** Notice the pattern: almost half of these are **proxy** problems. Burn this list into memory -- the *proxy family* that silently does nothing on self-invocation, private methods or non-Spring objects is: `@Transactional`, `@Async`, `@Cacheable`/`@CachePut`/`@CacheEvict`, `@Retryable`, `@PreAuthorize`/`@PostAuthorize`, `@Validated` method validation, `@Timed`/`@Observed`, Resilience4j annotations, and your own `@Aspect`-based annotations.

---

# Chapter 27: Memory Map and Cheat Sheet

## 27.1 The Categories (one line each)

| # | Category | Core annotations |
|---|---|---|
| 1 | Java meta | `@Retention` `@Target` `@Documented` `@Inherited` `@Repeatable` |
| 2 | Java built-in | `@Override` `@FunctionalInterface` `@Deprecated` `@SuppressWarnings` `@SafeVarargs` `@Serial` |
| 3 | Lifecycle | `@PostConstruct` `@PreDestroy` |
| 4 | Stereotypes (C-S-R-C) | `@Component` `@Service` `@Repository` `@Controller` `@RestController` |
| 5 | Configuration / DI | `@Configuration` `@Bean` `@Autowired` `@Qualifier` `@Primary` `@Value` `@Scope` `@Lazy` `@Profile` `@Conditional` `@DependsOn` `@Order` `@Import` `@ComponentScan` `@PropertySource` `@Lookup` |
| 6 | Boot | `@SpringBootApplication` `@EnableAutoConfiguration` `@AutoConfiguration` `@ConditionalOnClass/Bean/MissingBean/Property` `@ConfigurationProperties` `@EnableConfigurationProperties` `@ConfigurationPropertiesScan` |
| 7 | Web | `@RequestMapping` `@Get/Post/Put/Patch/DeleteMapping` `@PathVariable` `@RequestParam` `@RequestBody` `@RequestHeader` `@CookieValue` `@RequestPart` `@ModelAttribute` `@ResponseStatus` `@CrossOrigin` `@InitBinder` `@HttpExchange` |
| 8 | Validation | `@Valid` `@Validated` `@NotNull` `@NotEmpty` `@NotBlank` `@Size` `@Min` `@Max` `@Positive` `@DecimalMin` `@Digits` `@Email` `@Pattern` `@Past` `@Future` `@AssertTrue` `@Constraint` |
| 9 | Errors | `@ExceptionHandler` `@ControllerAdvice` `@RestControllerAdvice` |
| 10 | JPA | `@Entity` `@Table` `@Id` `@GeneratedValue` `@SequenceGenerator` `@Column` `@Transient` `@Enumerated` `@Lob` `@Embeddable` `@Embedded` `@Version` `@OneToMany` `@ManyToOne` `@OneToOne` `@ManyToMany` `@JoinColumn` `@JoinTable` `@MappedSuperclass` `@Inheritance` `@Convert` |
| 11 | Hibernate extras | `@CreationTimestamp` `@UpdateTimestamp` `@NaturalId` `@BatchSize` `@Formula` `@SQLRestriction` `@DynamicUpdate` `@Immutable` |
| 12 | Auditing | `@EnableJpaAuditing` `@EntityListeners` `@CreatedDate` `@LastModifiedDate` `@CreatedBy` `@LastModifiedBy` |
| 13 | Spring Data | `@Query` `@Param` `@Modifying` `@EntityGraph` `@Lock` `@QueryHints` `@EnableJpaRepositories` |
| 14 | Transactions | `@Transactional` `@TransactionalEventListener` `@EnableTransactionManagement` |
| 15 | Security | `@EnableWebSecurity` `@EnableMethodSecurity` `@PreAuthorize` `@PostAuthorize` `@PreFilter` `@PostFilter` `@Secured` `@RolesAllowed` `@AuthenticationPrincipal` |
| 16 | AOP | `@Aspect` `@Pointcut` `@Before` `@After` `@AfterReturning` `@AfterThrowing` `@Around` `@EnableAspectJAutoProxy` |
| 17 | Async / scheduling | `@EnableAsync` `@Async` `@EnableScheduling` `@Scheduled` `@SchedulerLock` |
| 18 | Caching | `@EnableCaching` `@Cacheable` `@CachePut` `@CacheEvict` `@Caching` `@CacheConfig` |
| 19 | Events | `@EventListener` `@TransactionalEventListener` |
| 20 | Messaging | `@KafkaListener` `@KafkaHandler` `@RetryableTopic` `@DltHandler` `@Payload` `@Header` `@SendTo` `@RabbitListener` |
| 21 | Cloud / resilience | `@EnableDiscoveryClient` `@LoadBalanced` `@FeignClient` `@EnableFeignClients` `@RefreshScope` `@CircuitBreaker` `@Retry` `@RateLimiter` `@Bulkhead` `@TimeLimiter` `@Retryable` `@Recover` `@Backoff` |
| 22 | Observability | `@Timed` `@Counted` `@Observed` `@Endpoint` `@ReadOperation` `@WriteOperation` |
| 23 | Batch | `@StepScope` `@JobScope` `@BeforeStep` `@AfterStep` |
| 24 | Lombok | `@Getter` `@Setter` `@RequiredArgsConstructor` `@Builder` `@Value` `@Data` `@Slf4j` `@EqualsAndHashCode` `@ToString` |
| 25 | Jackson | `@JsonProperty` `@JsonIgnore` `@JsonIgnoreProperties` `@JsonInclude` `@JsonFormat` `@JsonCreator` `@JsonTypeInfo` `@JsonSubTypes` |
| 26 | OpenAPI | `@Tag` `@Operation` `@ApiResponse` `@Parameter` `@Schema` `@SecurityRequirement` `@Hidden` |
| 27 | Testing | `@Test` `@ParameterizedTest` `@Nested` `@ExtendWith` `@Mock` `@InjectMocks` `@SpringBootTest` `@WebMvcTest` `@DataJpaTest` `@MockitoBean` `@Testcontainers` `@ServiceConnection` `@Sql` `@WithMockUser` |

## 27.2 Memory Hooks

- **C-S-R-C:** Component, Service, Repository, Controller -- all are `@Component`; Repository adds exception translation, Controller adds request mapping.
- **"The proxy family fails on self-calls":** Transactional, Async, Cacheable, Retryable, PreAuthorize, Validated, Timed/Observed, CircuitBreaker, your own aspects.
- **"Presence trio":** NotNull (not null) < NotEmpty (+ not empty) < NotBlank (+ not whitespace).
- **"LAZY by default, except the ...ToOne":** `@ManyToOne` and `@OneToOne` are EAGER by default -- make them LAZY.
- **"STRING, never ORDINAL"** for `@Enumerated`.
- **"Checked commits":** `@Transactional` rolls back only on unchecked exceptions by default.
- **"Rate from start, delay from end":** `fixedRate` vs `fixedDelay`.
- **"Condition before, unless after":** `@Cacheable` attributes.
- **"Retry outside, transaction inside":** each retry attempt needs a fresh transaction.
- **"Every replica runs @Scheduled."**

## 27.3 Which @EnableX Do I Need in Spring Boot?

| Switch | Needed in Boot? |
|---|---|
| `@EnableAutoConfiguration`, `@EnableTransactionManagement`, `@EnableJpaRepositories`, `@EnableWebMvc` | No (auto). Note: adding `@EnableWebMvc` **disables** Boot's MVC auto-config |
| `@EnableWebSecurity` | Applied automatically; add on your config when customising |
| `@EnableMethodSecurity` | **Yes** |
| `@EnableAsync` | **Yes** |
| `@EnableScheduling` | **Yes** |
| `@EnableCaching` | **Yes** |
| `@EnableRetry` (Spring Retry) | **Yes** |
| `@EnableFeignClients` | **Yes** |
| `@EnableJpaAuditing` | **Yes** |
| `@EnableKafka` / `@EnableRabbit` | No (auto with starter) |
| `@EnableBatchProcessing` | No -- adding it turns **off** Boot 3 batch auto-config |
| `@EnableSchedulerLock` (ShedLock) | **Yes** |

## 27.4 Top 40 You Must Know Cold

`@SpringBootApplication`, `@Component`, `@Service`, `@Repository`, `@RestController`, `@Configuration`, `@Bean`, `@Autowired`, `@Qualifier`, `@Primary`, `@Value`, `@ConfigurationProperties`, `@Profile`, `@ConditionalOnProperty`, `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`, `@Valid`, `@Validated`, `@NotBlank`, `@RestControllerAdvice`, `@ExceptionHandler`, `@Entity`, `@Id`, `@GeneratedValue`, `@ManyToOne`, `@OneToMany`, `@Version`, `@Query`, `@Transactional`, `@TransactionalEventListener`, `@PreAuthorize`, `@Async`, `@Scheduled`, `@Cacheable`, `@KafkaListener`, `@CircuitBreaker`.

---

# Chapter 28: Interview Questions -- Annotations Across the Stack

## Beginner

**Q1. What is an annotation?** Metadata attached to code. It does nothing by itself; the compiler, an annotation processor or a framework (via reflection/proxies) reads it and acts.

**Q2. `@Component` vs `@Bean`?** `@Component` on your class (scanning); `@Bean` on a factory method in `@Configuration` (third-party classes, custom construction).

**Q3. `@Controller` vs `@RestController`?** `@RestController` = `@Controller` + `@ResponseBody`.

**Q4. `@PathVariable` vs `@RequestParam`?** Path identifies the resource; query params filter/sort/paginate.

**Q5. `@NotNull` vs `@NotEmpty` vs `@NotBlank`?** Null / null-or-empty / null-or-empty-or-whitespace.

**Q6. What does `@SpringBootApplication` combine?** `@SpringBootConfiguration`, `@EnableAutoConfiguration`, `@ComponentScan`.

**Q7. What is `@Autowired` and why prefer constructors?** Dependency injection; constructors give immutable, explicit, testable dependencies (single constructor needs no `@Autowired`).

**Q8. What does `@Repository` add beyond `@Component`?** Persistence exception translation into `DataAccessException`.

## Intermediate

**Q9. `@Primary` vs `@Qualifier`?** Default at definition vs explicit selection at injection; qualifier wins.

**Q10. `@Value` vs `@ConfigurationProperties`?** Single value with SpEL vs typed, validated groups of properties with relaxed binding.

**Q11. `@Valid` vs `@Validated`?** Standard cascading validation vs Spring method validation + groups.

**Q12. How does `@Transactional` work?** Proxy -> `TransactionInterceptor` -> transaction manager begins/joins, invokes, commits or rolls back on runtime exceptions.

**Q13. Name five reasons a `@Transactional` method does not roll back.** Checked exception, exception caught, self-invocation, non-public method, bean not managed by Spring (or wrong transaction manager).

**Q14. `REQUIRED` vs `REQUIRES_NEW`?** Join vs independent new transaction (extra connection, survives caller rollback).

**Q15. Default fetch types?** `@ManyToOne`/`@OneToOne` EAGER; `@OneToMany`/`@ManyToMany` LAZY.

**Q16. What is `@Version`?** Optimistic locking via a version column checked on update.

**Q17. `@Cacheable` vs `@CachePut` vs `@CacheEvict`?** Read-through (skip on hit) / always run and store / remove.

**Q18. `fixedRate` vs `fixedDelay` vs `cron`?** Start-to-start / end-to-start / calendar expression.

**Q19. What is `@ControllerAdvice`?** Global component for `@ExceptionHandler`, `@InitBinder`, `@ModelAttribute` across controllers.

**Q20. `@EventListener` vs `@TransactionalEventListener`?** Immediate (in publisher's transaction) vs bound to a transaction phase (default after commit).

**Q21. `hasRole` vs `hasAuthority`?** `hasRole('X')` checks `ROLE_X`; `hasAuthority('X')` checks exactly `X`.

**Q22. What does `@Modifying` do?** Marks an update/delete `@Query`; bypasses the persistence context -- use `clearAutomatically`.

**Q23. How do you solve N+1?** `@EntityGraph`, `JOIN FETCH`, batch fetching, DTO projections.

**Q24. `@SpringBootTest` vs slices?** Full context vs one layer (`@WebMvcTest`, `@DataJpaTest`); slices are faster and more focused.

## Advanced / Architect

**Q25. Why do some annotations fail on self-invocation?** They are implemented by proxies; an internal `this.method()` call never goes through the proxy. Fix by splitting beans, injecting self lazily, or AspectJ weaving.

**Q26. JDK dynamic proxy vs CGLIB?** JDK proxies implement interfaces; CGLIB subclasses the class (Boot defaults to CGLIB via `proxyTargetClass=true`). CGLIB cannot proxy `final` classes/methods.

**Q27. In which order do `@Retryable`, `@Transactional` and `@CircuitBreaker` apply, and why does it matter?** Retry should wrap the transaction so each attempt gets a fresh transaction and persistence context; Resilience4j's default order is Retry outer, CircuitBreaker inner. Verify ordering with tests and `@Order`/config.

**Q28. How does Spring Boot auto-configuration decide what to create?** It loads candidates from `AutoConfiguration.imports` and evaluates `@ConditionalOn...` conditions after user configuration; `/actuator/conditions` explains each decision.

**Q29. How would you build a company-wide starter?** `@AutoConfiguration` class + `@ConditionalOnClass/OnMissingBean/OnProperty` + `@ConfigurationProperties` + imports file; users override by defining their own beans.

**Q30. Why is `@Scheduled` dangerous in Kubernetes?** It runs on every replica -> duplicates; use ShedLock, Quartz clustering or K8s CronJobs and make jobs idempotent.

**Q31. Why is `@Async` with defaults risky?** Unbounded queue -> memory growth and hidden latency; lost exceptions for `void`; context (MDC, security, transaction) does not propagate.

**Q32. How do you guarantee an event is published only if the DB commit succeeded -- and never lost?** `@TransactionalEventListener(AFTER_COMMIT)` gives "only if committed"; the outbox pattern gives "never lost".

**Q33. What is the risk of `@Retry` on a payment call?** Duplicate charges if the operation is not idempotent; use provider idempotency keys and retry only safe failures.

**Q34. How do you secure method-level authorization correctly?** `@EnableMethodSecurity`, `@PreAuthorize` with ownership checks in a bean, avoid self-invocation, and test 401/403 paths explicitly.

**Q35. Why not use Lombok `@Data` on JPA entities?** Generated `equals`/`hashCode`/`toString` touch lazy associations (extra queries, `LazyInitializationException`, recursion) and break hash-based collections when IDs change.

**Q36. How do custom annotations get behaviour?** An aspect (`@Around("@annotation(x)")`), a `BeanPostProcessor`, Spring's `MergedAnnotations` lookups, or a compile-time processor.

**Q37. What are composed annotations and `@AliasFor`?** Annotations meta-annotated with others (`@RestController` itself is one); `@AliasFor` maps attributes between them -- Spring resolves them, plain reflection does not.

**Q38. Why does `@MockBean`/`@MockitoBean` slow down test suites?** Each unique set of mocked beans changes the context cache key, forcing new Spring contexts.

**Q39. `@EnableWebMvc` in a Boot app?** It switches off Boot's MVC auto-configuration (message converters, static resources setup); use `WebMvcConfigurer` instead.

**Q40. What would you check in a code review of annotations?** Proxy rules (self-calls, visibility), transaction boundaries and remote calls, fetch types and N+1, enum mapping, validation cascading, security on every endpoint, bounded executors, scheduled jobs in clusters, idempotent retries, cache TTL/keys, and Lombok on entities.
