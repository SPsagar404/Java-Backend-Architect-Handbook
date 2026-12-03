
# Chapter 3: Writing Custom Annotations End-to-End

> **Why this chapter exists:** Every senior codebase eventually has its own annotations: `@Auditable`, `@RateLimited`, `@Idempotent`, `@TenantScoped`. Knowing how to build one -- and when *not* to -- is what separates using a framework from designing one.

## 3.1 At a Glance

| Building block | Purpose | Remember it as |
|---|---|---|
| `@interface` + `@Retention(RUNTIME)` + `@Target` | Declare the marker and its attributes | "The label" |
| `@Aspect` + `@Around("@annotation(x)")` | Behaviour that runs when the label is present | "The worker" |
| Meta-annotation (annotation on an annotation) | Compose several annotations into one | "The bundle" |
| `AnnotatedElementUtils` / `MergedAnnotations` | Read annotations incl. meta-annotations and `@AliasFor` | "The reader" |
| Annotation processor (`javax.annotation.processing`) | Generate code / validate at compile time | "The compiler plugin" |

## 3.2 The Recipe

```
1. Declare      @Retention(RUNTIME) @Target(METHOD) public @interface Auditable { String action(); }
2. Annotate     @Auditable(action = "ORDER_CANCEL") public void cancel(...)
3. Interpret    @Aspect bean with @Around("@annotation(auditable)") -> runs through the Spring proxy
4. Test         unit test the aspect + an integration test that proves the proxy is applied
```

Without step 3 an annotation does **nothing**. Annotations are passive metadata; some code (compiler, processor, framework, aspect) must read them.

## 3.3 Example 1: @Auditable -- Business Audit Trail

```java
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface Auditable {
    String action();                         // required attribute (no default)
    boolean includeArgs() default false;     // optional attribute
}
```

```java
@Aspect
@Component
@RequiredArgsConstructor
public class AuditAspect {

    private final AuditRepository auditRepository;

    @AfterReturning(pointcut = "@annotation(auditable)", returning = "result")
    public void audit(JoinPoint jp, Auditable auditable, Object result) {
        String user = Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
                .map(Authentication::getName).orElse("system");
        String details = auditable.includeArgs() ? Arrays.toString(jp.getArgs()) : null;
        auditRepository.save(new AuditEvent(auditable.action(), user, details, Instant.now()));
    }
}
```

```java
@Service
public class OrderService {
    @Auditable(action = "ORDER_CANCEL")
    @Transactional
    public void cancel(long orderId) { ... }
}
```

**Production notes:**
- Binding `@annotation(auditable)` to a parameter gives type-safe access to attributes -- no reflection in your code.
- Decide if audit must be in the **same transaction** as the business change (then save inside it, order the aspect inside `@Transactional`) or must survive rollback (then use `REQUIRES_NEW` or an async event). This is a business decision, not a technical one.
- `includeArgs` can leak PII into the audit table -- mask sensitive fields.

## 3.4 Example 2: @RateLimited with @Around

```java
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface RateLimited {
    int permitsPerSecond();
    String key() default "";      // SpEL, e.g. "#customerId"
}

@Aspect
@Component
public class RateLimitAspect {
    private final ConcurrentHashMap<String, RateLimiter> limiters = new ConcurrentHashMap<>(); // Guava RateLimiter

    @Around("@annotation(rl)")
    public Object limit(ProceedingJoinPoint pjp, RateLimited rl) throws Throwable {
        String key = pjp.getSignature().toShortString();
        RateLimiter limiter = limiters.computeIfAbsent(key, k -> RateLimiter.create(rl.permitsPerSecond()));
        if (!limiter.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        }
        return pjp.proceed();     // MUST call proceed() or the method never runs
    }
}
```

> **Architect's Note:** An in-memory limiter limits *per pod*. With 5 replicas the effective limit is 5x. For a cluster-wide limit use Redis (Bucket4j + Redis, Resilience4j with a shared store) or the API gateway. Custom annotations are great for *declaring intent*; the enforcement mechanism must match the deployment topology.

## 3.5 Example 3: @LogExecutionTime

```java
@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
public @interface LogExecutionTime { long warnAboveMs() default 500; }

@Aspect @Component @Slf4j
public class ExecutionTimeAspect {
    @Around("@annotation(cfg)")
    public Object time(ProceedingJoinPoint pjp, LogExecutionTime cfg) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            if (ms > cfg.warnAboveMs()) log.warn("{} took {} ms", pjp.getSignature().toShortString(), ms);
        }
    }
}
```

In production prefer Micrometer `@Timed` / `@Observed` (Chapter 19) -- you get histograms, percentiles and tracing for free. Write your own only for things Micrometer does not do.

## 3.6 Example 4: Composed (Meta) Annotations

```java
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@RestController
@RequestMapping(produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("isAuthenticated()")
public @interface SecuredApi {
    @AliasFor(annotation = RequestMapping.class, attribute = "path")
    String[] value() default {};
}

@SecuredApi("/api/v1/orders")        // = @RestController + @RequestMapping(...) + @PreAuthorize(...)
public class OrderController { ... }
```

**Why it works:** Spring reads annotations with `MergedAnnotations`, which walks meta-annotations and honours `@AliasFor`. Plain `Method.getAnnotation()` (pure Java reflection) does **not** see meta-annotations -- that is why Spring provides `AnnotatedElementUtils.findMergedAnnotation(...)`.

**When to compose:** the same 3+ annotations repeat on dozens of classes and represent one team convention (`@SecuredApi`, `@IntegrationTest`, `@DomainService`). **When not:** to save one line -- it hides behaviour from readers.

## 3.7 Reading Annotations Yourself

```java
// Pure Java: direct annotations only
Auditable a = method.getAnnotation(Auditable.class);

// Spring: direct + meta + @AliasFor + inherited from interfaces/superclasses
Auditable merged = AnnotatedElementUtils.findMergedAnnotation(method, Auditable.class);
boolean secured = AnnotatedElementUtils.hasAnnotation(OrderController.class, PreAuthorize.class);

// Spring: find all beans with a class-level annotation at startup
Map<String, Object> handlers = applicationContext.getBeansWithAnnotation(PaymentHandlerFor.class);
```

Classic real use: a **strategy registry** built at startup from `@PaymentHandlerFor(PaymentType.UPI)` beans into an `EnumMap<PaymentType, PaymentHandler>` -- no `if/else` chain, new payment types are added by adding a class.

## 3.8 Compile-Time Annotation Processors (Overview)

| Processor | Annotation examples | What it generates / checks |
|---|---|---|
| Lombok | `@Getter`, `@Builder` | Modifies the AST: getters, builders, constructors |
| MapStruct | `@Mapper`, `@Mapping` | Type-safe DTO <-> entity mappers (no reflection at runtime) |
| Hibernate JPA Metamodel | `@Entity` | `Order_` classes for type-safe Criteria queries |
| Spring Boot configuration processor | `@ConfigurationProperties` | `spring-configuration-metadata.json` for IDE autocomplete |
| Immutables / AutoValue | `@Value.Immutable` | Immutable value classes |

They run inside `javac` (SOURCE or CLASS retention is enough), cost nothing at runtime, and fail the **build** instead of the application -- the safest place to fail.

## 3.9 Interview Questions

**Q1. I created `@Auditable` but nothing happens. Why?** Either retention is not `RUNTIME`, no aspect/processor reads it, the aspect is not a bean, the call is a self-invocation (bypasses the proxy), or the method is `private`/`final`.

**Q2. Pure Java reflection vs Spring annotation utilities?** Reflection sees only directly present (and `@Inherited` class-level) annotations; Spring's `MergedAnnotations` also resolves meta-annotations, `@AliasFor` and interface/superclass declarations.

**Q3. When would you prefer an annotation processor over an aspect?** When the work can be done at compile time (code generation, validation of usage) -- zero runtime cost and failures surface at build time.

**Q4. Can annotation attributes be dynamic?** No -- values must be compile-time constants (primitives, String, Class, enums, annotations, or arrays of those). For dynamic values use SpEL strings evaluated by your aspect (`key = "#customerId"`) or property placeholders.

---

# Chapter 4: Spring Core and Dependency Injection Annotations

## 4.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Component` | Generic Spring-managed bean | "Spring, own this class" |
| `@Service` | Business-logic bean (semantic) | "Where the rules live" |
| `@Repository` | Data-access bean + exception translation | "DB errors become Spring errors" |
| `@Controller` / `@RestController` | Web layer bean | "Door to the outside" |
| `@Configuration` | Class of `@Bean` factory methods | "The wiring diagram" |
| `@Bean` | Register a third-party/complex object | "I build it, you manage it" |
| `@Autowired` | Inject a dependency | "Give me one" |
| `@Qualifier` | Pick a bean by name | "Not any -- THAT one" |
| `@Primary` | Default when several match | "The usual choice" |
| `@Value` | Inject a property / SpEL | "One setting" |
| `@Scope` | Bean lifetime | "How many, how long" |
| `@Lazy` | Create on first use | "Not until needed" |
| `@Profile` | Bean only in some environments | "dev-only / prod-only" |
| `@Conditional` | Bean only if a condition matches | "Only if..." |
| `@DependsOn` | Force init order | "After that one" |
| `@Order` / `@Priority` | Ordering in lists/chains | "Who goes first" |
| `@Import` / `@ComponentScan` / `@PropertySource` | Bring in config, classes, property files | "Where to look" |
| `@Lookup` | Fresh prototype from a singleton | "New one every call" |

Memory hook for stereotypes: **C-S-R-C** = Component, Service, Repository, Controller -- all are `@Component` underneath.

### @Component / @Service / @Controller
**Package:** `org.springframework.stereotype` | **Target:** TYPE
**What:** Mark a class for classpath scanning; Spring creates one instance (singleton by default) and manages its lifecycle. `@Service` and `@Controller` are meta-annotated with `@Component` and add meaning (and for `@Controller`, request-mapping detection).
**How it works internally:** `ClassPathBeanDefinitionScanner` reads class files under the scanned packages (ASM, without loading classes), registers a `BeanDefinition` for every class carrying `@Component` (directly or as a meta-annotation), then the container instantiates them, injects dependencies and runs `BeanPostProcessor`s (which may wrap them in proxies).
**Real-time usage:**
```java
@Service
@RequiredArgsConstructor           // constructor injection via Lombok
public class PricingService {
    private final TaxClient taxClient;
    private final DiscountPolicy discountPolicy;
    public Money price(Cart cart) { ... }
}
```
**Pitfalls / Production notes:**
- Beans are **singletons shared by all request threads** -- no mutable per-request state in fields.
- Scanning outside the main application package does not happen by default; classes in `com.acme.shared` are silently missing unless scanned or imported.
- Prefer one constructor with `final` fields: immutable, testable without Spring, and circular dependencies fail fast at startup.

### @Repository
**Package:** `org.springframework.stereotype` | **Target:** TYPE
**What:** Marks a DAO; enables **persistence exception translation**.
**How it works internally:** `PersistenceExceptionTranslationPostProcessor` proxies `@Repository` beans; vendor exceptions (`SQLException`, Hibernate `ConstraintViolationException`) are converted into Spring's `DataAccessException` hierarchy (`DataIntegrityViolationException`, `OptimisticLockingFailureException` ...).
**Real-time usage:** Spring Data interfaces (`interface OrderRepository extends JpaRepository<Order, Long>`) get this automatically -- the annotation is optional on them. Put it on hand-written JDBC/`EntityManager` DAOs.
**Pitfalls:** Catch `DataIntegrityViolationException` (not vendor types) to map duplicate keys to HTTP 409 -- that keeps service code database-agnostic.

### @Configuration and @Bean
**Package:** `org.springframework.context.annotation` | **Target:** TYPE / METHOD
**What:** `@Configuration` classes contain `@Bean` methods whose return values become beans. Used for third-party classes you cannot annotate (`RestClient`, `ObjectMapper`, `ThreadPoolTaskExecutor`, `KafkaTemplate`).
**How it works internally:** By default (`proxyBeanMethods = true`) Spring subclasses the configuration class with CGLIB so that calling one `@Bean` method from another returns the **same** singleton instead of creating a new object. With `proxyBeanMethods = false` ("lite mode") there is no subclass: faster startup, but inter-bean method calls create new instances.
**Real-time usage:**
```java
@Configuration(proxyBeanMethods = false)
public class HttpClientsConfig {

    @Bean
    RestClient inventoryClient(RestClient.Builder builder, InventoryProperties props) {
        return builder.baseUrl(props.baseUrl())
                      .requestFactory(timeouts(props))
                      .build();
    }

    @Bean(destroyMethod = "shutdown")
    ExecutorService reportExecutor() {
        return Executors.newFixedThreadPool(4);
    }
}
```
**Key attributes:** `@Bean(name, initMethod, destroyMethod, autowireCandidate)`.
**Pitfalls:** In lite mode, inject dependencies as **method parameters** (as above) instead of calling other `@Bean` methods. `@Bean` methods in a class that is *not* `@Configuration` are always lite mode.

### @Autowired
**Package:** `org.springframework.beans.factory.annotation` | **Target:** CONSTRUCTOR, METHOD, FIELD, PARAMETER
**What:** Inject a matching bean by type.
**How it works internally:** `AutowiredAnnotationBeanPostProcessor` resolves dependencies by type, then narrows by `@Qualifier`, `@Primary`, `@Priority` and finally parameter name. A class with a **single constructor** needs no `@Autowired` at all (Spring 4.3+).
**Real-time usage:**
```java
@Service
public class CheckoutService {
    private final PaymentGateway gateway;
    private final List<FraudRule> fraudRules;          // ALL beans of the type, ordered by @Order
    private final Map<String, NotificationSender> senders; // bean name -> bean

    public CheckoutService(PaymentGateway gateway, List<FraudRule> fraudRules,
                           Map<String, NotificationSender> senders) { ... }
}
```
**Pitfalls:**
- Field injection (`@Autowired private X x;`) hides dependencies, prevents `final`, and requires Spring (or reflection) in unit tests. Use constructor injection.
- `required = false` or `Optional<X>` / `ObjectProvider<X>` for optional dependencies.
- `NoUniqueBeanDefinitionException` = two candidates -> add `@Primary` or `@Qualifier`.

### @Qualifier and @Primary
**Package:** `org.springframework.beans.factory.annotation` / `org.springframework.context.annotation`
**What:** `@Primary` marks the default bean when several of the same type exist; `@Qualifier("name")` selects a specific one at the injection point. Qualifier wins over Primary.
**Real-time usage:**
```java
@Bean @Primary
DataSource writeDataSource() { ... }

@Bean @Qualifier("readReplica")
DataSource readDataSource() { ... }

public ReportService(@Qualifier("readReplica") DataSource ds) { ... }   // reports hit the replica
```
**Pitfalls:** String qualifiers break silently on rename; for important distinctions create a custom qualifier annotation (`@ReadReplica` meta-annotated with `@Qualifier`).

### @Value
**Package:** `org.springframework.beans.factory.annotation` | **Target:** FIELD, METHOD, PARAMETER
**What:** Inject a single property (`${...}`) or SpEL expression (`#{...}`).
**Real-time usage:**
```java
public InvoiceService(@Value("${invoice.due-days:30}") int dueDays,             // default 30
                      @Value("${invoice.allowed-currencies}") List<String> currencies, // comma-separated
                      @Value("#{${invoice.limits}}") Map<String, Integer> limits) { ... }  // SpEL map
```
**Pitfalls:**
- Does not work on `static` fields (always `null`) -- a classic bug.
- Missing property without a default fails startup (good); a default hides misconfiguration (decide consciously).
- More than 3-4 related `@Value`s -> use a typed `@ConfigurationProperties` class (Chapter 5).

### @Scope
**Package:** `org.springframework.context.annotation` | **Target:** TYPE, METHOD
**What:** Bean lifetime: `singleton` (default, one per context), `prototype` (new on every injection/lookup), `request`, `session`, `application` (web).
**How it works internally:** Injecting a shorter-lived bean into a singleton requires a **scoped proxy** (`proxyMode = ScopedProxyMode.TARGET_CLASS`): the singleton holds a proxy that resolves the real instance per request.
**Real-time usage:**
```java
@Component
@Scope(value = WebApplicationContext.SCOPE_REQUEST, proxyMode = ScopedProxyMode.TARGET_CLASS)
public class RequestContext { private String tenantId; private String correlationId; ... }
```
**Pitfalls:** A prototype injected into a singleton is created **once** -- it is effectively a singleton. Use `ObjectProvider<T>.getObject()` or `@Lookup` to get a fresh one. Spring does not call destroy callbacks on prototypes.

### @Lazy
**What:** Create the bean on first use instead of at startup; on an injection point, injects a lazy-resolution proxy.
**Real use:** Rarely needed heavy beans (report engines), breaking an unavoidable circular dependency, `spring.main.lazy-initialization=true` for faster local startup.
**Pitfall:** Lazy beans move failures from startup to the first request -- in production you usually want to **fail fast** at startup.

### @Profile
**What:** Register a bean only when a profile is active (`spring.profiles.active=prod`). Supports expressions: `@Profile("!prod")`, `@Profile("aws & prod")`.
**Real-time usage:**
```java
@Bean @Profile("local")
PaymentGateway fakeGateway() { return new FakeGateway(); }

@Bean @Profile("!local")
PaymentGateway stripeGateway(StripeProperties p) { return new StripeGateway(p); }
```
**Pitfall:** Too many profiles create untested combinations. Prefer properties for *values* and profiles only for *different beans*.

### @Conditional
**What:** Register a bean only if a `Condition` implementation returns true. Spring Boot's `@ConditionalOn...` family (Chapter 5) is built on it.

### @DependsOn, @Order, @Priority
| Annotation | Use | Note |
|---|---|---|
| `@DependsOn("flywayInitializer")` | Force creation order when the dependency is not injected (e.g. cache warmer after migrations) | A smell if overused -- prefer real injection |
| `@Order(1)` | Order of beans in an injected `List`, of aspects, filters, `@ControllerAdvice` | Lower value = higher priority |
| `@Priority` (jakarta) | Like `@Order`, also used to pick among candidates | |

### @Import, @ComponentScan, @PropertySource
- `@Import(SecurityConfig.class)` -- pull in configuration explicitly (used by `@Enable...` annotations internally).
- `@ComponentScan(basePackages = "com.acme")` -- widen/narrow scanning (included in `@SpringBootApplication`).
- `@PropertySource("classpath:partners.properties")` -- load an extra `.properties` file (not YAML by default). In Boot, prefer `spring.config.import`.

### @Lookup
**What:** On an abstract or concrete method, Spring overrides it (CGLIB) to return a fresh bean from the container each call -- the classic "prototype inside singleton" solution.

## 4.2 Interview Questions

**Q1. `@Component` vs `@Bean`?** `@Component` is on your own class and discovered by scanning; `@Bean` is a factory method in `@Configuration`, used for third-party classes or when construction needs logic.

**Q2. Why constructor injection?** Immutability (`final`), all dependencies visible, testable with `new`, fails fast on circular dependencies.

**Q3. `@Primary` vs `@Qualifier`?** `@Primary` sets a default at the definition site; `@Qualifier` selects at the injection site and wins.

**Q4. What does `proxyBeanMethods = false` change?** No CGLIB subclass of the config class: faster startup, but calling one `@Bean` method from another creates a new instance instead of returning the singleton.

**Q5. Why is a prototype bean inside a singleton not "new" each time?** Injection happens once when the singleton is created. Use `ObjectProvider`, `@Lookup` or a scoped proxy.

---

# Chapter 5: Spring Boot and Auto-Configuration Annotations

## 5.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@SpringBootApplication` | Entry point = config + auto-config + scan | "Three in one" |
| `@EnableAutoConfiguration` | Turn on auto-configuration | "Boot, configure what you find" |
| `@AutoConfiguration` | Mark an auto-configuration class (Boot 2.7+) | "A starter's brain" |
| `@ConditionalOnClass` / `OnMissingClass` | Only if a class is (not) on the classpath | "Is the library there?" |
| `@ConditionalOnBean` / `OnMissingBean` | Only if a bean does (not) exist | "Back off if user defined one" |
| `@ConditionalOnProperty` | Only if a property has a value | "Feature flag" |
| `@ConditionalOnWebApplication` | Only in a web app | "Web only" |
| `@ConfigurationProperties` | Bind a group of properties to a typed object | "Settings as a class" |
| `@EnableConfigurationProperties` / `@ConfigurationPropertiesScan` | Register properties classes | "Make it a bean" |
| `@Validated` | Validate the bound properties at startup | "Fail fast on bad config" |

### @SpringBootApplication
**Package:** `org.springframework.boot.autoconfigure` | **Target:** TYPE
**What:** Composed annotation = `@SpringBootConfiguration` (a `@Configuration`) + `@EnableAutoConfiguration` + `@ComponentScan` (from the annotated class's package downwards).
**Real-time usage:**
```java
@SpringBootApplication
@ConfigurationPropertiesScan          // register all @ConfigurationProperties records in this package tree
public class OrderServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }
}
```
**Key attributes:** `exclude = { DataSourceAutoConfiguration.class }`, `scanBasePackages`.
**Pitfalls:** Put the main class in the **root package** (`com.acme.order`), otherwise sibling packages are not scanned. Do not pile `@EnableX` annotations on the main class -- `@WebMvcTest` and other slices load it and inherit them; keep them in separate `@Configuration` classes.

### @EnableAutoConfiguration and @AutoConfiguration
**What:** Boot loads candidate configuration classes listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` of every JAR (Boot 3; older Boot used `spring.factories`). Each candidate is guarded by `@ConditionalOn...` so it only applies when relevant.
**How it works internally:** `AutoConfigurationImportSelector` reads the imports files, filters them with fast condition checks, then registers the survivors **after** your own beans -- which is why `@ConditionalOnMissingBean` lets your bean win.
**Debugging:** run with `--debug` or open `/actuator/conditions` to see the **condition evaluation report** (positive and negative matches with reasons).

### @ConditionalOn... family
**Package:** `org.springframework.boot.autoconfigure.condition`
| Annotation | Example | Typical use |
|---|---|---|
| `@ConditionalOnClass(RedisTemplate.class)` | Library present | Configure only if dependency is added |
| `@ConditionalOnMissingBean` | User did not define one | Provide a default that users can override |
| `@ConditionalOnBean(DataSource.class)` | Another bean exists | Build on top of it |
| `@ConditionalOnProperty(prefix = "feature.loyalty", name = "enabled", havingValue = "true", matchIfMissing = false)` | Property set | Feature toggles, optional integrations |
| `@ConditionalOnWebApplication(type = SERVLET)` | Web app | MVC-only beans |
| `@ConditionalOnExpression` | SpEL | Complex rules (use sparingly) |
| `@ConditionalOnCloudPlatform(KUBERNETES)` | Running on K8s | Platform-specific beans |

**Real-time usage:** a shared company starter:
```java
@AutoConfiguration
@ConditionalOnClass(RestClient.class)
@EnableConfigurationProperties(AuditClientProperties.class)
public class AuditClientAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean                      // services may override it
    @ConditionalOnProperty(prefix = "acme.audit", name = "enabled", havingValue = "true", matchIfMissing = true)
    AuditClient auditClient(RestClient.Builder builder, AuditClientProperties props) {
        return new HttpAuditClient(builder.baseUrl(props.url()).build());
    }
}
// META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports:
// com.acme.audit.AuditClientAutoConfiguration
```
**Pitfall:** `@ConditionalOnBean` in *regular* `@Configuration` classes is order-dependent and unreliable; use it in auto-configurations, which run after user configuration.

### @ConfigurationProperties
**Package:** `org.springframework.boot.context.properties` | **Target:** TYPE, METHOD
**What:** Bind a hierarchy of properties (`payment.gateway.*`) to a typed, validated object.
**How it works internally:** `ConfigurationPropertiesBindingPostProcessor` uses the `Binder`, which supports **relaxed binding** (`timeout-ms`, `timeoutMs`, `PAYMENT_GATEWAY_TIMEOUTMS` env var all map to the same field), type conversion (`Duration` from `5s`, `DataSize` from `10MB`), lists and maps. Records and single-constructor classes use **constructor binding** (immutable).
**Real-time usage:**
```java
@Validated
@ConfigurationProperties(prefix = "payment.gateway")
public record PaymentGatewayProperties(
        @NotBlank String baseUrl,
        @NotNull Duration connectTimeout,
        @DefaultValue("3") @Min(0) int maxRetries,
        Map<String, String> merchantIds) { }
```
```yaml
payment:
  gateway:
    base-url: https://pay.example.com
    connect-timeout: 2s
    merchant-ids:
      INR: m-123
      USD: m-456
```
**Key companions:** `@EnableConfigurationProperties(X.class)` or `@ConfigurationPropertiesScan`; `@DefaultValue` for record defaults; `spring-boot-configuration-processor` for IDE autocompletion.
**Pitfalls:** Without `@Validated`, a typo in YAML silently leaves `null` -> NPE at the first request. With it, the app refuses to start -- what you want in production.

### @ConfigurationProperties vs @Value

| Aspect | `@ConfigurationProperties` | `@Value` |
|---|---|---|
| Granularity | Group of related settings | One setting |
| Type safety / IDE support | Strong (metadata) | Weak (strings) |
| Relaxed binding | Full | Limited |
| Validation | `@Validated` + Bean Validation | No |
| SpEL | No | Yes |
| Immutability | Records / constructor binding | Constructor parameter only |
| Use when | Configuring a component or integration | A single flag or simple value |

## 5.2 Interview Questions

**Q1. What does `@SpringBootApplication` contain?** `@SpringBootConfiguration`, `@EnableAutoConfiguration`, `@ComponentScan`.

**Q2. How does Boot decide to create a `DataSource`?** `DataSourceAutoConfiguration` is listed in the imports file and guarded by `@ConditionalOnClass` (JDBC classes present), `@ConditionalOnMissingBean` (you did not define one) and properties; `/actuator/conditions` shows why it did or did not apply.

**Q3. How do you override an auto-configured bean?** Define your own bean of the same type; `@ConditionalOnMissingBean` makes Boot back off. Or exclude the auto-configuration.

**Q4. Why records for configuration properties?** Immutable, constructor-bound, concise, and combined with `@Validated` they fail fast at startup.
