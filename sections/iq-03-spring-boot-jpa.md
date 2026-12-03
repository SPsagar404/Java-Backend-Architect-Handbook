
# Chapter 7: Spring and Spring Boot -- Concept Questions

### Q46. What are IoC and Dependency Injection? Why constructor injection?
**Short:** IoC = the container creates and wires objects instead of your code doing `new`. DI is how it gives dependencies to a bean.
Constructor injection is preferred: dependencies can be `final`, the object is never half-built, it is easy to unit test without Spring, and circular dependencies fail fast at startup. Field injection (`@Autowired` on a field) hides dependencies and needs reflection in tests.

### Q47. What does `@SpringBootApplication` do? How does auto-configuration work?
It combines `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan` (from the package of the class downward).
Auto-configuration: Boot reads candidate classes from `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`, and each one applies only if its conditions match: `@ConditionalOnClass` (library on classpath), `@ConditionalOnMissingBean` (you have not defined your own), `@ConditionalOnProperty`. That is why defining your own `DataSource` bean "switches off" Boot's.
**Debug it:** run with `--debug` or `/actuator/conditions` to see the condition report.

### Q48. Bean scopes and lifecycle?
Scopes: `singleton` (default, one per container), `prototype` (new each time), `request`, `session`, `application`.
Lifecycle: instantiate -> inject dependencies -> `*Aware` callbacks -> `BeanPostProcessor` before -> `@PostConstruct` -> after (proxies created here) -> ready -> `@PreDestroy` on shutdown.
**Pitfall:** prototype injected into singleton is created **once**. Use `ObjectProvider<T>` to get a fresh one.

### Q49. Are Spring singleton beans thread-safe?
No. Singleton means one instance, shared by all request threads. Keep beans **stateless** (no mutable instance fields with request data). Use local variables, or thread-safe structures if state is required.

### Q50. `@Component` vs `@Service` vs `@Repository` vs `@Controller` / `@RestController`? `@Bean` vs `@Component`?
All are components detected by scanning. `@Repository` adds exception translation to `DataAccessException`. `@RestController` = `@Controller` + `@ResponseBody`. `@Bean` is used in a `@Configuration` class to register objects you cannot annotate (third-party classes) or need custom construction for.

### Q51. Two beans of the same type -- how does Spring choose?
`NoUniqueBeanDefinitionException` unless you use `@Primary` (default choice), `@Qualifier("name")` (explicit), or inject `List<PaymentGateway>` / `Map<String, PaymentGateway>` to get all (strategy pattern).

### Q52. How does `@Transactional` work? What are its pitfalls?
**Short:** Spring wraps the bean in a proxy; the proxy starts a transaction before the method and commits/rolls back after.
Pitfalls (asked a lot):
1. **Self-invocation:** `this.save()` from inside the same class bypasses the proxy -> no transaction.
2. Only **public** methods are proxied with default settings (Spring 6 also supports protected/package-private for class-based proxies, but keep it public).
3. Rolls back on unchecked exceptions only; for checked use `rollbackFor = Exception.class`.
4. Catching the exception inside the method -> no rollback.
5. Long transactions holding DB connections while calling remote APIs -> pool exhaustion.

**Propagation:** `REQUIRED` (default, join or create), `REQUIRES_NEW` (suspend outer, new independent tx -- e.g. audit log that must survive rollback), `NESTED` (savepoint), `MANDATORY`, `SUPPORTS`, `NOT_SUPPORTED`, `NEVER`.
**Isolation:** `READ_COMMITTED` (common default), `REPEATABLE_READ` (MySQL InnoDB default), `SERIALIZABLE`.
`readOnly = true` -- lets Hibernate skip dirty checking and may route to replicas.

### Q53. How does Spring AOP work? Use cases?
Proxies (JDK dynamic proxy for interfaces, CGLIB subclass otherwise) intercept method calls. Concepts: Aspect, Advice (`@Before`, `@After`, `@Around`), Pointcut (where), Join point (method execution). Uses: transactions, security (`@PreAuthorize`), caching, logging, metrics, retries. Same self-invocation limitation as Q52.

### Q54. Spring Boot profiles and externalised configuration -- order of precedence?
Highest wins (simplified): command-line args > environment variables > `application-{profile}.yml` > `application.yml` > defaults. Use `@ConfigurationProperties` (type-safe, validated with `@Validated`) instead of many `@Value`s. Secrets via environment/vault, never committed.

### Q55. How do you handle exceptions globally in a REST API?
```java
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setProperty("errorCode", "ORDER_NOT_FOUND");
        return pd;                                    // RFC 7807 / 9457 response
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setProperty("fields", ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(FieldError::getField, f -> String.valueOf(f.getDefaultMessage()), (a, b) -> a)));
        return pd;
    }
}
```
Never leak stack traces; log once with trace ID; map business errors to 4xx and unexpected errors to 500.

### Q56. Filter vs Interceptor vs AOP?
| | Level | Sees | Use |
|---|---|---|---|
| Servlet Filter | Before DispatcherServlet | Raw request/response | Security, CORS, correlation ID, compression |
| HandlerInterceptor | Spring MVC | Handler method, model | Auth checks per controller, timing, locale |
| AOP | Any Spring bean method | Method args/return | Transactions, caching, auditing |

### Q57. What is Spring Boot Actuator? What would you expose in production?
Production endpoints: `health` (liveness/readiness), `info`, `metrics`, `prometheus`. Keep `env`, `heapdump`, `threaddump`, `loggers` restricted (separate management port + auth) -- they can leak secrets.

### Q58. How does Spring Security work (high level)? JWT flow?
A chain of servlet filters (`SecurityFilterChain`). For JWT: a bearer token filter extracts the token -> `JwtDecoder` verifies signature/expiry/issuer -> creates `Authentication` with authorities -> stored in `SecurityContextHolder` -> `authorizeHttpRequests` and `@PreAuthorize` check permissions. Stateless: no session, CSRF usually disabled for pure token APIs.

---

# Chapter 8: Spring Boot -- Scenario Questions

### Q59. Your API is slow after a release. Walk me through it.
1. Compare dashboards before/after release: which endpoints, p95/p99, error rate.
2. Open a slow **trace**: is time spent in DB, a downstream call, or the app?
3. DB: enable slow query log / Hibernate statistics -- new N+1? missing index on a new column?
4. App: thread dump -- waiting for Hikari connections? lock contention?
5. Downstream: a new call without timeout?
6. Immediate: rollback or feature flag off. Then fix root cause and add a performance test or query-count assertion.

### Q60. `@Transactional` method saves data but the change is not in the DB. Why?
Check in this order:
1. **No transaction at all:** self-invocation (`this.method()` bypasses the proxy) or the class is not a Spring bean (`new MyService()`).
2. **Rolled back silently:** an inner `REQUIRED` method threw, the transaction was marked rollback-only, the outer method caught the exception -> commit fails with `UnexpectedRollbackException` (check logs).
3. **Wrong transaction manager:** with two data sources, `@Transactional` used the other one (`@Transactional("ordersTxManager")`).
4. **Detached entity:** you changed an object loaded in another transaction and never called `save`/`merge`.
5. **Still uncommitted:** you are reading from another connection/replica before the commit happened.

### Q61. How do you call an external API safely from Spring Boot?
`RestClient`/`WebClient` built from the Spring builder (tracing), connect + read timeouts, Resilience4j circuit breaker + retry (idempotent calls only), fallback, idempotency key for POST, metrics on latency/errors, and contract tests with WireMock.

### Q62. You need to process a 2 GB CSV upload. How?
Do not load in memory. Stream it (`BufferedReader` / Spring Batch `FlatFileItemReader`), process in chunks (e.g. 1000 rows per transaction), JDBC batch inserts, return `202 Accepted` with a job ID, process asynchronously, store progress and errors per row, make restarts resume from the last committed chunk.

### Q63. How do you secure secrets and config across environments?
Same image everywhere; config through environment variables/ConfigMaps/Spring Cloud Config; secrets from Vault/AWS Secrets Manager/K8s Secrets; `@ConfigurationProperties` with validation so wrong config fails at startup; never log config values.

### Q64. Spring Boot app takes 90 s to start in Kubernetes and gets killed. Fix?
Use a **startupProbe** with enough budget; investigate startup (`/actuator/startup`, `spring.main.lazy-initialization` for dev); reduce classpath scanning, avoid heavy work in `@PostConstruct` (warm caches asynchronously), give enough CPU at startup, consider CDS/AOT/CRaC/native image.

---

# Chapter 9: JPA and Hibernate

### Q65. What is the N+1 problem and how do you fix it?
**Short:** One query loads N parents, then one extra query per parent for a lazy relation -> N+1 queries.
Fixes: `JOIN FETCH` in JPQL, `@EntityGraph(attributePaths = "lines")`, `hibernate.default_batch_fetch_size=50` (loads lazy collections in batches with `IN`), or a DTO projection query. Detect with Hibernate statistics or a query-count test.

### Q66. Lazy vs eager loading? What is `LazyInitializationException`?
Lazy = load when accessed (via a proxy), eager = load immediately. Default: `@ManyToOne`/`@OneToOne` are EAGER (change them to LAZY), collections are LAZY. `LazyInitializationException` happens when you touch a lazy relation after the session closed (e.g. in the controller with `open-in-view=false`). Fix: fetch what you need in the service query (fetch join / entity graph / DTO), not by enabling OSIV.

### Q67. Entity states and `persist` vs `merge` vs `save`?
States: transient, managed, detached, removed. `persist` makes a new object managed. `merge` copies a detached object's state onto a managed copy and **returns the copy**. Spring Data `save()` calls `persist` if the entity is new (null ID / version), else `merge` -- which may run an extra SELECT. Managed entities need **no** `save()` -- dirty checking writes changes at flush.

### Q68. First-level vs second-level cache?
First-level = the persistence context, per transaction, always on. Second-level = shared across sessions (Ehcache/Hazelcast/Infinispan), opt-in per entity, good for read-mostly reference data. With multiple instances, invalidation becomes a distributed problem -- many teams prefer explicit Redis caching at the service level.

### Q69. Optimistic vs pessimistic locking?
Optimistic: `@Version` column; update includes `WHERE version = ?`; on conflict -> `OptimisticLockException` -> retry or tell the user. Best for low contention, web apps. Pessimistic: `@Lock(PESSIMISTIC_WRITE)` -> `SELECT ... FOR UPDATE`, blocks others; for high-contention critical rows (stock, wallet balance), with short transactions and lock timeouts.

### Q70. Scenario: inserting 100,000 rows with JPA is very slow. Fix?
Enable `hibernate.jdbc.batch_size=50`, `order_inserts=true`; do not use `IDENTITY` IDs (they disable insert batching) -- use `SEQUENCE` with `allocationSize=50`; flush and clear the persistence context every batch; or bypass JPA with `JdbcTemplate.batchUpdate` / database COPY for bulk loads.

### Q71. How do you paginate correctly with JPA?
`Pageable` with stable sorting (always include a unique column, e.g. `ORDER BY created_at, id`). Never `JOIN FETCH` a collection with pagination (Hibernate paginates in memory -- warning HHH90003004): first query the page of IDs, then fetch details by IDs. For deep pages use **keyset pagination** (`WHERE (created_at, id) < (?, ?) LIMIT 20`) instead of large `OFFSET`.

### Q72. `ddl-auto` in production?
`validate` or `none`. Schema changes go through **Flyway/Liquibase** migrations, reviewed and versioned. `update` can drop nothing but also cannot rename or migrate data safely -- never in production.
