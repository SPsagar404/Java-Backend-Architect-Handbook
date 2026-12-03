
# Chapter 12: Spring Security Annotations

## 12.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EnableWebSecurity` | Customise the web security filter chain | "Security switch" |
| `@EnableMethodSecurity` | Enable method-level annotations (Boot 3) | "Security on methods" |
| `@PreAuthorize` | SpEL check **before** the method runs | "Can you call this?" |
| `@PostAuthorize` | SpEL check on the **returned** object | "Can you see this result?" |
| `@PreFilter` / `@PostFilter` | Filter collection args / results | "Remove what you can't see" |
| `@Secured` / `@RolesAllowed` | Simple role checks (no SpEL) | "Role list only" |
| `@AuthenticationPrincipal` | Inject the logged-in user | "Who is calling" |
| `@CurrentSecurityContext` | Inject the SecurityContext (or a SpEL part of it) | "Whole context" |

### @EnableWebSecurity + SecurityFilterChain
**Package:** `org.springframework.security.config.annotation.web.configuration`
**What:** Marks the configuration that defines `SecurityFilterChain` beans (URL rules, JWT resource server, CSRF, CORS, session policy). In Boot it is applied automatically when Spring Security is on the classpath; add it on your config class when you customise.
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity                      // prePostEnabled = true by default
public class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())                                    // stateless JWT API
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/products/**").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
            .build();
    }
}
```
**Layering rule:** URL rules for coarse access (who may reach `/admin`), method annotations for business authorisation (may this user cancel *this* order).

### @PreAuthorize / @PostAuthorize
**Package:** `org.springframework.security.access.prepost`
**How it works internally:** `@EnableMethodSecurity` registers an `AuthorizationManagerBeforeMethodInterceptor`; the bean is proxied and the SpEL expression is evaluated with the current `Authentication` and method arguments (`#orderId`) before invoking. Failure -> `AccessDeniedException` (403).
**Real-time usage:**
```java
@Service
public class OrderService {

    @PreAuthorize("hasRole('ADMIN') or @orderSecurity.isOwner(#orderId, authentication)")
    public void cancel(long orderId) { ... }

    @PreAuthorize("hasAuthority('SCOPE_orders:write')")
    public OrderResponse create(CreateOrderRequest req) { ... }

    @PostAuthorize("returnObject.customerId() == authentication.name")
    public OrderResponse get(long orderId) { ... }
}

@Component("orderSecurity")
@RequiredArgsConstructor
public class OrderSecurity {
    private final OrderRepository orders;
    public boolean isOwner(long orderId, Authentication auth) {
        return orders.existsByIdAndCustomerId(orderId, auth.getName());
    }
}
```
**hasRole vs hasAuthority:** `hasRole('ADMIN')` checks authority `ROLE_ADMIN` (prefix added); `hasAuthority('ADMIN')` checks exactly `ADMIN`. JWT scopes become `SCOPE_xxx` authorities by default.
**Pitfalls:**
- Self-invocation bypasses the check (proxy) -- a security hole, not just a bug.
- `@PostAuthorize` runs **after** the method -- side effects already happened; use it only on reads.
- Keep SpEL short; move logic into a named bean (`@orderSecurity`) that is unit-testable.
- Missing `@EnableMethodSecurity` = annotations silently ignored. Write a test that asserts 403.

### @PreFilter / @PostFilter
`@PostFilter("filterObject.ownerId == authentication.name")` removes elements from a returned collection after loading -- fine for small lists, terrible for big ones (load 10k rows to show 10). Push such filters into the query.

### @Secured / @RolesAllowed
`@Secured("ROLE_ADMIN")` (enable with `@EnableMethodSecurity(securedEnabled = true)`) and JSR-250 `@RolesAllowed("ADMIN")` (`jsr250Enabled = true`). Simple role lists, no SpEL.

### @AuthenticationPrincipal / @CurrentSecurityContext
```java
@GetMapping("/me/orders")
public List<OrderSummary> myOrders(@AuthenticationPrincipal Jwt jwt) {
    return orderService.forCustomer(jwt.getSubject());
}
```
Never trust a user ID sent by the client in the body or headers -- take identity from the authenticated principal.

## 12.2 Interview Questions

**Q1. `@EnableGlobalMethodSecurity` vs `@EnableMethodSecurity`?** The latter (Spring Security 5.6+) replaces it, enables pre/post annotations by default and uses `AuthorizationManager`.

**Q2. `hasRole` vs `hasAuthority`?** `hasRole` adds the `ROLE_` prefix.

**Q3. How to check resource ownership?** A bean method referenced from SpEL (`@orderSecurity.isOwner(#id, authentication)`), or domain logic in the service using the authenticated principal.

---

# Chapter 13: AOP Annotations

## 13.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Aspect` | Class containing advice | "Cross-cutting module" |
| `@EnableAspectJAutoProxy` | Enable proxies for aspects (auto in Boot) | "Switch" |
| `@Pointcut` | Named reusable "where" expression | "Where" |
| `@Before` | Run before the method | "Pre-check" |
| `@AfterReturning` | Run after success (access result) | "On success" |
| `@AfterThrowing` | Run after an exception | "On failure" |
| `@After` | Run always (finally) | "Cleanup" |
| `@Around` | Wrap the call, control proceed | "Full control" |
| `@Order` | Order of aspects | "Who wraps whom" |

Memory hook: **"WHERE + WHEN + WHAT"** -- pointcut (where), advice type (when), method body (what).

### @Aspect, @Pointcut and advice types
**Package:** `org.aspectj.lang.annotation` (Spring AOP uses AspectJ annotations, but proxy-based weaving)
**How it works internally:** `AnnotationAwareAspectJAutoProxyCreator` (a `BeanPostProcessor`) checks every bean against all pointcuts; matching beans are wrapped in a JDK or CGLIB proxy with an advice chain. Only **public method calls through the proxy** are intercepted (no field access, no constructors, no self-calls).
**Pointcut designators you need:**

| Designator | Example | Matches |
|---|---|---|
| `execution` | `execution(* com.acme.order.service..*(..))` | Methods by signature/package |
| `within` | `within(@org.springframework.stereotype.Service *)` | All methods in matching types |
| `@annotation` | `@annotation(com.acme.Auditable)` | Methods carrying an annotation |
| `@within` | `@within(com.acme.Monitored)` | Types carrying an annotation |
| `bean` | `bean(*Client)` | Beans by name (Spring-only) |
| `args` | `args(java.util.UUID, ..)` | By argument types |

**Real-time usage:**
```java
@Aspect
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)      // run outside @Transactional (lower = outer)
@Slf4j
public class ServiceLoggingAspect {

    @Pointcut("within(com.acme..service..*)")
    void serviceLayer() {}

    @Pointcut("@annotation(com.acme.common.NoLog)")
    void noLog() {}

    @Around("serviceLayer() && !noLog()")
    public Object around(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            log.debug("{} {} ms", pjp.getSignature().toShortString(), (System.nanoTime() - start) / 1_000_000);
        }
    }

    @AfterThrowing(pointcut = "serviceLayer()", throwing = "ex")
    public void onError(JoinPoint jp, Exception ex) {
        log.warn("Failure in {}: {}", jp.getSignature().toShortString(), ex.toString());
    }
}
```
**Pitfalls / Production notes:**
- `@Around` must call `proceed()` and return its value; forgetting either silently breaks the method.
- Overly broad pointcuts (`execution(* *(..))`) proxy everything -> startup and runtime overhead, surprising behaviour in third-party beans.
- Aspect **order** matters with `@Transactional`, `@Retryable`, `@CircuitBreaker`: a retry must wrap the transaction (retry outside, new transaction each attempt).
- Do not log full arguments blindly (PII, secrets, huge payloads).

## 13.2 Interview Questions

**Q1. Spring AOP vs AspectJ?** Spring AOP uses runtime proxies (method calls on beans only); AspectJ weaves bytecode (compile/load time) and can intercept self-calls, fields, constructors.

**Q2. Why doesn't my aspect run for an internal call?** Self-invocation bypasses the proxy.

**Q3. Difference between `@After` and `@AfterReturning`?** `@After` runs always (like finally); `@AfterReturning` only on normal return and can access the result.

---

# Chapter 14: Async and Scheduling Annotations

## 14.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EnableAsync` | Enable `@Async` proxies | "Switch" |
| `@Async("executorName")` | Run method on another thread | "Fire and continue" |
| `@EnableScheduling` | Enable `@Scheduled` | "Switch" |
| `@Scheduled` | Run periodically / by cron | "Cron in code" |
| `@SchedulerLock` (ShedLock) | Only one replica runs the job | "Cluster-safe cron" |

### @EnableAsync / @Async
**Package:** `org.springframework.scheduling.annotation`
**How it works internally:** `AsyncAnnotationBeanPostProcessor` proxies the bean; the proxy submits the call to a `TaskExecutor` and returns immediately (`void`, `CompletableFuture<T>`).
**Real-time usage:**
```java
@Configuration
@EnableAsync
public class AsyncConfig {
    @Bean("notificationExecutor")
    ThreadPoolTaskExecutor notificationExecutor(TaskDecorator mdcDecorator) {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(8);
        ex.setMaxPoolSize(16);
        ex.setQueueCapacity(500);                                           // BOUNDED
        ex.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
        ex.setThreadNamePrefix("notify-");
        ex.setTaskDecorator(mdcDecorator);                                  // propagate MDC/trace
        ex.setWaitForTasksToCompleteOnShutdown(true);
        ex.setAwaitTerminationSeconds(20);
        return ex;
    }
}

@Service
public class NotificationService {
    @Async("notificationExecutor")
    public CompletableFuture<Void> sendOrderConfirmation(long orderId) { ...; return CompletableFuture.completedFuture(null); }
}
```
**Pitfalls:**
- Self-invocation -> runs synchronously.
- Boot's default `applicationTaskExecutor` has an **unbounded queue** (`spring.task.execution.pool.queue-capacity` defaults to unlimited) -> memory growth under load. Configure capacity or a dedicated executor.
- Exceptions from `void` methods are lost unless you set an `AsyncUncaughtExceptionHandler`; prefer returning `CompletableFuture`.
- `SecurityContext`, MDC and transactions do **not** cross threads automatically (use `TaskDecorator`, `DelegatingSecurityContextAsyncTaskExecutor`).
- With virtual threads (`spring.threads.virtual.enabled=true`, Java 21+), Boot uses virtual threads for `@Async`; limit concurrency to downstream resources with semaphores/bulkheads.

### @EnableScheduling / @Scheduled
**Key attributes:**

| Attribute | Meaning | Example |
|---|---|---|
| `fixedRate` | Start every N (from previous start) | `fixedRateString = "PT30S"` |
| `fixedDelay` | Wait N after previous **end** | `fixedDelayString = "${jobs.sync.delay:PT1M}"` |
| `initialDelay` | Delay first run | `initialDelayString = "PT2M"` |
| `cron` | Cron (sec min hour day month weekday) | `cron = "0 0 2 * * *"` |
| `zone` | Time zone for cron | `zone = "Asia/Kolkata"` |

```java
@Scheduled(cron = "0 */5 * * * *", zone = "UTC")
@SchedulerLock(name = "expirePendingOrders", lockAtMostFor = "PT4M", lockAtLeastFor = "PT30S")
public void expirePendingOrders() {
    orderService.expireOlderThan(Duration.ofMinutes(30));
}
```
**Pitfalls / Production notes:**
- Every replica runs every `@Scheduled` method. With 3 pods your nightly job runs 3 times -> ShedLock (`@EnableSchedulerLock` + DB/Redis lock provider), Quartz cluster mode or a Kubernetes CronJob.
- The default scheduler has **one thread**: a slow job delays all others. Set `spring.task.scheduling.pool.size`.
- Overlapping runs: `fixedRate` jobs that take longer than the rate queue up; prefer `fixedDelay` for "process then wait".
- Make jobs idempotent and chunked; a job killed mid-way by a deployment must be safe to rerun.

## 14.2 Interview Questions

**Q1. `fixedRate` vs `fixedDelay`?** Rate measures from start to start; delay from end to next start.

**Q2. Why did my `@Async` method run synchronously?** Missing `@EnableAsync`, self-invocation, non-public method, or class not a Spring bean.

**Q3. How to avoid duplicate scheduled jobs in Kubernetes?** ShedLock / distributed lock, Quartz clustered, or move the job to a K8s CronJob.

---

# Chapter 15: Caching Annotations

## 15.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EnableCaching` | Enable cache proxies | "Switch" |
| `@Cacheable` | Return cached value or compute and store | "Read-through" |
| `@CachePut` | Always execute and update cache | "Write-through" |
| `@CacheEvict` | Remove entry/entries | "Invalidate" |
| `@Caching` | Combine several cache ops | "Multiple at once" |
| `@CacheConfig` | Class-level defaults (cache names) | "Common settings" |

### @Cacheable / @CachePut / @CacheEvict
**Package:** `org.springframework.cache.annotation`
**How it works internally:** `CacheInterceptor` (proxy) computes a key (default: all parameters via `SimpleKeyGenerator`, or SpEL `key`), checks the `CacheManager` (Caffeine, Redis...), and only invokes the method on a miss.
**Real-time usage:**
```java
@Service
@CacheConfig(cacheNames = "products")
public class ProductQueryService {

    @Cacheable(key = "#id", unless = "#result == null", sync = true)   // sync: one loader per key (stampede)
    public ProductDto findById(long id) { return mapper.toDto(repo.findById(id).orElse(null)); }

    @CachePut(key = "#result.id()")
    @Transactional
    public ProductDto update(UpdateProductCommand cmd) { ... }

    @CacheEvict(key = "#id")
    @Transactional
    public void delete(long id) { ... }

    @CacheEvict(allEntries = true)
    @Scheduled(fixedDelayString = "PT1H")
    public void evictAll() { }
}
```
```yaml
spring:
  cache:
    type: redis                       # or caffeine
    redis:
      time-to-live: 10m
      key-prefix: "product-svc::"
```
**Key attributes:** `cacheNames`, `key` (SpEL), `condition` (evaluated before), `unless` (evaluated after, can use `#result`), `sync`, `beforeInvocation` (evict).
**Pitfalls / Production notes:**
- Self-invocation -> no caching.
- Cache **DTOs**, never JPA entities (lazy proxies, detached state, serialization issues with Redis).
- Always configure TTL and size; Boot's simple `ConcurrentMapCacheManager` is unbounded.
- Cache + transaction: `@CachePut` inside a transaction that later rolls back leaves a wrong value; evicting after commit (`@TransactionalEventListener`) is safer for strong consistency.
- Multi-pod local caches diverge; use Redis or short TTLs for data that must be consistent across instances.

## 15.2 Interview Questions

**Q1. `@Cacheable` vs `@CachePut`?** `@Cacheable` skips the method on a hit; `@CachePut` always runs it and stores the result.

**Q2. `condition` vs `unless`?** `condition` is evaluated before the call (decides whether to use the cache); `unless` after (can veto storing based on `#result`).

**Q3. What is `sync = true`?** Only one thread computes a missing key; others wait -- protects the DB from a cache stampede.

---

# Chapter 16: Application Event Annotations

## 16.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EventListener` | Method handles an application event | "In-process pub/sub" |
| `@TransactionalEventListener` | Listener bound to a transaction phase | "After commit" (Chapter 11) |
| `@Async` on a listener | Handle on another thread | "Don't block the publisher" |
| `@ApplicationModuleListener` (Spring Modulith) | Async + transactional + new transaction | "Module boundary event" |

### @EventListener
**Package:** `org.springframework.context.event`
**What:** Any bean method can listen to any object published via `ApplicationEventPublisher.publishEvent(...)`. Synchronous and in the publisher's thread and transaction by default.
```java
public record OrderPlaced(long orderId, String customerId) { }

@Component
public class LoyaltyPointsListener {
    @EventListener(condition = "#event.customerId() != null")
    @Order(10)
    public void award(OrderPlaced event) { loyaltyService.award(event.customerId(), event.orderId()); }
}

@Component
public class StartupWarmup {
    @EventListener(ApplicationReadyEvent.class)       // app fully started: warm caches, start consumers
    public void warm() { catalogCache.preload(); }
}
```
**Pitfalls:**
- Synchronous listeners share the publisher's transaction: an exception in a listener rolls back the order.
- In-memory events are lost on crash; for cross-service or must-not-lose events use Kafka + outbox.
- Events decouple code but hide control flow -- document who listens to what.

## 16.2 Interview Questions

**Q1. Is `@EventListener` async?** No, unless combined with `@Async` (and `@EnableAsync`).

**Q2. `@EventListener` vs `@TransactionalEventListener`?** The latter waits for a transaction phase (default `AFTER_COMMIT`); the former runs immediately inside the publisher's flow.

---

# Chapter 17: Messaging Annotations (Kafka, RabbitMQ)

## 17.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@KafkaListener` | Consume from topics | "Kafka consumer method" |
| `@KafkaHandler` | Per-payload-type method in a class-level listener | "Overloads by type" |
| `@RetryableTopic` | Non-blocking retries via retry topics | "Retry later, don't block" |
| `@DltHandler` | Handle messages that exhausted retries | "Dead letter" |
| `@Payload` / `@Header` | Bind body / headers | "Body and metadata" |
| `@SendTo` | Reply/forward the return value | "Pipeline step" |
| `@RabbitListener` | Consume from RabbitMQ queues | "Rabbit consumer method" |
| `@EnableKafka` / `@EnableRabbit` | Enable listener infrastructure (auto in Boot) | "Switch" |

### @KafkaListener
**Package:** `org.springframework.kafka.annotation`
**How it works internally:** `KafkaListenerAnnotationBeanPostProcessor` creates a `MessageListenerContainer` per listener (via a container factory). Each container runs `concurrency` consumer threads; each thread polls its assigned partitions, deserializes and calls your method, then commits offsets according to the ack mode.
**Real-time usage:**
```java
@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentEventsListener {

    @RetryableTopic(attempts = "4",
                    backoff = @Backoff(delay = 1000, multiplier = 2.0),
                    exclude = { InvalidPaymentException.class })              // don't retry poison data
    @KafkaListener(topics = "payment-completed", groupId = "order-service", concurrency = "3")
    public void onPaymentCompleted(@Payload PaymentCompleted event,
                                   @Header(KafkaHeaders.RECEIVED_KEY) String orderId,
                                   @Header(KafkaHeaders.RECEIVED_PARTITION) int partition) {
        orderService.markPaid(Long.parseLong(orderId), event.paymentId());    // must be idempotent
    }

    @DltHandler
    public void dlt(PaymentCompleted event, @Header(KafkaHeaders.EXCEPTION_MESSAGE) String error) {
        log.error("Payment event dead-lettered: {} ({})", event, error);
        alerting.raise("payment-dlt", event.paymentId());
    }
}
```
**Pitfalls / Production notes:**
- `concurrency` above the partition count gives idle threads; parallelism = number of partitions.
- Kafka is **at-least-once**: duplicates happen on rebalances and retries -> idempotent consumers (processed-message table with unique key, or upserts).
- Ordering is per partition only: use the entity ID (`orderId`) as message key so events of one order stay ordered. `@RetryableTopic` breaks ordering for retried messages -- don't use it where strict order matters (use blocking retries with `DefaultErrorHandler` instead).
- Slow processing beyond `max.poll.interval.ms` triggers rebalances -> lower `max.poll.records` or hand off work carefully.
- Producing to Kafka inside a DB transaction is not atomic with the DB commit -> outbox pattern.

### @RabbitListener
```java
@RabbitListener(queues = "notifications.email", concurrency = "2-8")
public void handle(EmailRequested msg) { emailSender.send(msg); }
```
Configure a dead-letter exchange on the queue and a bounded retry (`spring.rabbitmq.listener.simple.retry.*`); avoid requeueing poison messages forever.

## 17.2 Interview Questions

**Q1. How do you scale a Kafka consumer?** Increase partitions and `concurrency`/replicas up to the partition count.

**Q2. Blocking vs non-blocking retries?** Blocking retries keep order but stall the partition; `@RetryableTopic` moves failures to retry topics so the partition keeps flowing, at the cost of ordering.

**Q3. How do you guarantee no duplicate processing?** You don't at the broker level -- make consumers idempotent.

---

# Chapter 18: Spring Cloud and Resilience Annotations

## 18.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EnableDiscoveryClient` | Register/discover via Eureka/Consul (auto with starter) | "Find services by name" |
| `@EnableEurekaServer` | Run a Eureka registry | "The phone book" |
| `@LoadBalanced` | Client-side load balancing on RestTemplate/WebClient/RestClient builder | "Call by service name" |
| `@EnableFeignClients` / `@FeignClient` | Declarative HTTP clients | "Interface = HTTP client" |
| `@RefreshScope` | Re-create bean on config refresh | "Hot reload config" |
| `@EnableConfigServer` | Central config server | "Config for all" |
| `@CircuitBreaker` | Stop calling a failing dependency | "Fuse" |
| `@Retry` | Retry transient failures | "Try again" |
| `@RateLimiter` | Limit call rate | "Speed limit" |
| `@Bulkhead` | Limit concurrent calls | "Separate compartments" |
| `@TimeLimiter` | Timeout for async calls | "Stopwatch" |
| `@Retryable` / `@Recover` / `@Backoff` (Spring Retry) | Retry with fallback | "Retry + plan B" |

### @FeignClient
**Package:** `org.springframework.cloud.openfeign`
```java
@SpringBootApplication
@EnableFeignClients
public class OrderServiceApplication { }

@FeignClient(name = "inventory-service", path = "/api/v1/inventory",
             fallbackFactory = InventoryFallbackFactory.class)
public interface InventoryClient {
    @GetMapping("/{sku}")
    StockLevel stock(@PathVariable("sku") String sku);
}
```
```yaml
spring.cloud.openfeign.client.config.inventory-service:
  connect-timeout: 1000
  read-timeout: 2000
```
**Pitfalls:** always set timeouts; a fallback that returns fake data ("in stock") can be worse than an error -- decide per use case. For new code, Spring's `@HttpExchange` (Chapter 6) is a lighter built-in alternative.

### @LoadBalanced
```java
@Bean @LoadBalanced
RestClient.Builder loadBalancedBuilder() { return RestClient.builder(); }
// http://inventory-service/... is resolved through the discovery client
```

### @RefreshScope
Beans in this scope are re-created when `/actuator/refresh` (or a Spring Cloud Bus event) fires. **Surprises:** the bean is a proxy, initialization happens lazily again, and beans holding connections can be rebuilt mid-traffic. `@ConfigurationProperties` beans are rebound on refresh without needing the scope. On Kubernetes, many teams prefer restarting pods on config change.

### Resilience4j: @CircuitBreaker, @Retry, @RateLimiter, @Bulkhead, @TimeLimiter
**Package:** `io.github.resilience4j.*.annotation`
**How it works internally:** Aspects wrap the method; each annotation refers to a named instance configured in YAML. Default aspect order (outermost first): **Retry -> CircuitBreaker -> RateLimiter -> TimeLimiter -> Bulkhead** -- so each retry attempt passes through the circuit breaker.
**Real-time usage:**
```java
@Service
@RequiredArgsConstructor
public class PaymentGatewayClient {

    @CircuitBreaker(name = "paymentGateway", fallbackMethod = "authorizeFallback")
    @Retry(name = "paymentGateway")
    @Bulkhead(name = "paymentGateway")
    public AuthorizationResult authorize(PaymentRequest req) {
        return restClient.post().uri("/authorize").body(req).retrieve().body(AuthorizationResult.class);
    }

    // same parameters + the exception as the last parameter
    private AuthorizationResult authorizeFallback(PaymentRequest req, CallNotPermittedException ex) {
        return AuthorizationResult.pendingReview(req.orderId());       // queue for later, not "approved"
    }
}
```
```yaml
resilience4j:
  circuitbreaker.instances.paymentGateway:
    sliding-window-size: 50
    failure-rate-threshold: 50
    slow-call-duration-threshold: 2s
    wait-duration-in-open-state: 30s
  retry.instances.paymentGateway:
    max-attempts: 3
    wait-duration: 300ms
    enable-exponential-backoff: true
    retry-exceptions: [java.io.IOException, org.springframework.web.client.ResourceAccessException]
  bulkhead.instances.paymentGateway:
    max-concurrent-calls: 20
```
**Pitfalls / Production notes:**
- **Only retry idempotent operations** (or send an idempotency key). Retrying a non-idempotent payment can charge twice.
- Retries multiply load: 3 layers x 3 retries = 27 calls to a struggling service. Retry at one layer, with backoff and jitter.
- `@TimeLimiter` works on async return types (`CompletableFuture`); for sync calls set HTTP client timeouts.
- Fallback methods must be in the same class with a compatible signature, or they are not found.
- Export circuit breaker state metrics and alert on OPEN.

### Spring Retry: @Retryable / @Recover / @Backoff
```java
@EnableRetry @Configuration class RetryConfig { }

@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3,
           backoff = @Backoff(delay = 100, multiplier = 2, random = true))
@Transactional                 // new transaction per attempt because retry proxy wraps the transaction proxy
public void reserveStock(String sku, int qty) { ... }

@Recover
public void reserveStockFailed(ObjectOptimisticLockingFailureException ex, String sku, int qty) {
    throw new StockConflictException(sku);
}
```
Classic use: retrying optimistic-lock conflicts. Ensure the retry interceptor is **outside** the transaction (Spring Retry's default order makes this work when both are on the same method; verify with a test).

## 18.2 Interview Questions

**Q1. Circuit breaker states?** CLOSED (calls flow, failures counted), OPEN (calls rejected immediately), HALF_OPEN (limited trial calls decide to close or reopen).

**Q2. Retry vs circuit breaker?** Retry handles brief transient failures; circuit breaker stops calling a dependency that is consistently failing, protecting both sides.

**Q3. What is a bulkhead?** A concurrency limit per dependency so one slow downstream cannot consume all threads.

---

# Chapter 19: Observability Annotations

## 19.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Timed` | Timer metric for a method | "How long + how many" |
| `@Counted` | Counter metric | "How many" |
| `@Observed` | Micrometer Observation: metrics + trace span | "Measure and trace in one" |
| `@NewSpan` / `@SpanTag` | Create a span / tag it from a parameter | "Trace this" |
| `@Endpoint` + `@ReadOperation` / `@WriteOperation` | Custom actuator endpoint | "Ops API" |

### @Timed / @Counted / @Observed
**Packages:** `io.micrometer.core.annotation` / `io.micrometer.observation.annotation`
**How it works internally:** Aspects (`TimedAspect`, `CountedAspect`, `ObservedAspect`) must be registered as beans (Boot auto-configures them when `management.observations.annotations.enabled=true`, Boot 3.2+; otherwise declare them). They wrap the method and record to the `MeterRegistry` / `ObservationRegistry`.
```java
@Observed(name = "order.place", contextualName = "place-order",
          lowCardinalityKeyValues = {"channel", "web"})
public OrderResponse place(CreateOrderRequest req) { ... }

@Timed(value = "payment.authorize", histogram = true, percentiles = {0.95, 0.99})
public AuthorizationResult authorize(PaymentRequest req) { ... }
```
**Pitfalls:** never put high-cardinality values (orderId, userId) into metric tags -- each unique value creates a new time series and can take down your metrics backend. Put such IDs in traces/logs instead.

### Custom actuator endpoint
```java
@Component
@Endpoint(id = "featureflags")
public class FeatureFlagsEndpoint {
    @ReadOperation  public Map<String, Boolean> flags() { return flags.snapshot(); }
    @WriteOperation public void set(@Selector String name, boolean enabled) { flags.set(name, enabled); }
}
```
Expose via `management.endpoints.web.exposure.include` and **secure it** -- write operations on actuator endpoints are admin functions.

---

# Chapter 20: Spring Batch Annotations (Essentials)

## 20.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@EnableBatchProcessing` | Manual batch infrastructure config | "In Boot 3: only if you want to take over" |
| `@StepScope` / `@JobScope` | Bean created per step/job execution; enables late binding | "Fresh per run" |
| `#{jobParameters['x']}` with `@Value` | Inject runtime job parameters | "Late binding" |
| `@BeforeStep` / `@AfterStep` | Step lifecycle callbacks | "Setup / summary" |

**Boot 3 change to remember:** adding `@EnableBatchProcessing` now makes Boot's batch auto-configuration **back off** (no automatic job launching on startup, no auto-configured infrastructure). Omit it unless you need full manual control.

```java
@Bean
@StepScope
public FlatFileItemReader<PaymentRecord> settlementReader(
        @Value("#{jobParameters['inputFile']}") String inputFile) {      // resolved when the step runs
    return new FlatFileItemReaderBuilder<PaymentRecord>()
            .name("settlementReader")
            .resource(new FileSystemResource(inputFile))
            .delimited().names("txnId", "amount", "currency")
            .targetType(PaymentRecord.class)
            .build();
}
```
**Pitfalls:** step-scoped beans are proxies -- return the concrete type (`FlatFileItemReader`, not `ItemReader`) so `ItemStream` callbacks (open/update/close) are registered and restart state is saved.
