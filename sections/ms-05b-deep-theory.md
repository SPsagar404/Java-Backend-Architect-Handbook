
# Part 25: Security in Depth -- Zero Trust Between Services

> **In one line:** Check the user at the edge, but **never trust the internal network**. Every service verifies the token it receives, services prove their own identity to each other, and secrets never live in code.

## 25.1 Edge Security vs Zero Trust

```
 OLD "castle" model                          ZERO TRUST model
 Gateway checks JWT, then                    Gateway checks JWT AND every service
 internal calls are trusted                  validates the token again (cheap: local
 -> one hacked pod can call                  signature check with cached public keys)
    anything inside                          + service identity via mTLS
```

**Why validate again inside?** An attacker who gets into one pod (vulnerable library, leaked credentials) can call any internal API directly, bypassing the gateway.

## 25.2 Two Kinds of Identity

| Who is calling? | Mechanism | Example |
|---|---|---|
| **The user** (on whose behalf) | User's JWT access token, propagated downstream | "Ravi wants to see order 42" |
| **The service** (which program) | OAuth2 **client credentials** token or **mTLS** certificate | "This request really comes from order-service" |

Often you need both: Payment checks that the caller is `order-service` **and** that the user owns the order.

## 25.3 Validating JWT in Every Service (Resource Server)

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/realms/shop   # keys fetched from JWKS and cached
          audiences: order-service                            # reject tokens meant for other APIs (Boot 3.2+)
```

```java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(a -> a
            .requestMatchers("/actuator/health/**").permitAll()
            .requestMatchers(HttpMethod.GET, "/orders/**").hasAuthority("SCOPE_orders.read")
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(AbstractHttpConfigurer::disable)     // stateless API with bearer tokens
        .build();
}
```

Validation is **local** (signature + `exp` + `iss` + `aud`) -- no call to the auth server per request.

## 25.4 Propagating the User Token

```java
@Bean
RequestInterceptor bearerTokenRelay() {      // Feign: forward the caller's token
    return template -> {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwt) {
            template.header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.getToken().getTokenValue());
        }
    };
}
```

- Works for synchronous calls. For **events**, there is no live user token -- put the `userId`/tenant in the event payload, and let the consumer act with its **own** service identity.
- For long chains, consider **token exchange** (RFC 8693): swap the user's token for a narrower one meant only for the next service.

## 25.5 Service-to-Service: Client Credentials

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          inventory-client:
            provider: shop-auth
            client-id: order-service
            client-secret: ${ORDER_SERVICE_CLIENT_SECRET}   # from a secret store, never in Git
            authorization-grant-type: client_credentials
            scope: inventory.reserve
        provider:
          shop-auth:
            token-uri: https://auth.example.com/realms/shop/protocol/openid-connect/token
```

Spring caches the token and refreshes it before it expires. The inventory service checks `SCOPE_inventory.reserve`.

## 25.6 mTLS and Service Mesh

- **mTLS (mutual TLS):** both sides present certificates. Traffic is encrypted **and** each side knows exactly who the other is.
- A **service mesh** (Istio, Linkerd) does mTLS automatically in a sidecar/ambient proxy, rotates certificates, and lets you write policies like *"only order-service may call payment-service on POST /payments"*.
- Rule of thumb: many services + many teams + compliance needs -> mesh is worth it. Five services -> client credentials + network policies are enough.

## 25.7 Secrets and Other Must-Haves

| Area | Do | Do not |
|---|---|---|
| Secrets | Vault / AWS Secrets Manager / K8s Secrets with encryption at rest, injected at runtime, rotated | Passwords in `application.yml`, Git, Docker images, logs |
| Network | Kubernetes NetworkPolicies: deny all, allow only needed paths | Every pod can reach every database |
| Input | Validate at every service (`@Valid`), not only at the gateway | Trust data because "it came from inside" |
| Logs | Mask tokens, card numbers, personal data | Log full request bodies and headers |
| Dependencies | Scan images and libraries in CI (Trivy, OWASP DC, Dependabot) | Base images from 3 years ago |
| Authorization | Check object ownership (user may read **their** order 42 only) | Check only "is logged in" (IDOR bugs) |

**Remember:** Authentication tells you **who**. Authorization (including ownership checks) tells you **what they may touch**. Most real breaches are authorization bugs.

---

# Part 26: Observability in Depth -- Seeing Inside a Distributed System

> **In one line:** When a request crosses 8 services, you need **one trace ID** linking all logs, **metrics** to see that something is wrong, and **traces** to see where. Then **SLOs** tell you when it actually matters.

## 26.1 The Three Signals and the Questions They Answer

| Signal | Question | Tool examples |
|---|---|---|
| **Metrics** | *Is* something wrong? How bad? Since when? | Micrometer -> Prometheus -> Grafana |
| **Traces** | *Where* is it slow or failing? | Micrometer Tracing / OpenTelemetry -> Tempo, Jaeger, Zipkin |
| **Logs** | *Why* did this specific request fail? | Logback JSON -> Loki / ELK |

Workflow in an incident: **alert (metric) -> find a slow trace -> jump to the logs of that trace ID**.

## 26.2 How Trace Context Travels

```
 Gateway                Order                   Payment
 traceId=abc            traceId=abc             traceId=abc
 spanId=1               spanId=2 (parent 1)     spanId=3 (parent 2)
    | -- HTTP header: traceparent: 00-abc...-0000000000000001-01 -->|
                           | -- Kafka header: traceparent ... ---> consumer continues trace abc
```

- Spring Boot 3 with `micrometer-tracing-bridge-otel` adds the W3C `traceparent` header automatically to `RestTemplate`/`RestClient`/`WebClient`/Feign/Kafka **if** you build clients from the Spring-managed builders (not `new RestTemplate()`).
- Trace and span IDs are put into the logging MDC, so every log line carries them.

```yaml
management:
  tracing:
    sampling:
      probability: 0.1          # 10% in production; 1.0 in dev
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces
logging:
  pattern:
    level: "%5p [${spring.application.name:},%X{traceId:-},%X{spanId:-}]"
```

## 26.3 What to Measure: RED and USE

**RED -- for every service and endpoint (the user's view):**
- **R**ate: requests per second.
- **E**rrors: failed requests per second (or %).
- **D**uration: latency as **percentiles** (p50, p95, p99), never only the average.

**USE -- for every resource (the machine's view):**
- **U**tilisation (CPU %, pool usage), **S**aturation (queue length, pending threads), **E**rrors.

Plus the special microservice metrics: **Kafka consumer lag**, **circuit breaker state**, **DB connection pool pending threads**, **JVM GC pause time**.

**Why percentiles?** An average of 100 ms can hide that 1% of users wait 8 seconds. Those 1% are often your biggest customers (big carts = slow queries).

## 26.4 SLI, SLO, SLA and Error Budgets

| Term | Simple meaning | Example |
|---|---|---|
| **SLI** (indicator) | A number you measure | % of checkout requests that succeed in < 500 ms |
| **SLO** (objective) | The target for that number (internal) | 99.9% over 30 days |
| **SLA** (agreement) | A promise to customers with penalties | 99.5%, or credits are paid |
| **Error budget** | 100% - SLO = how much failure you may "spend" | 0.1% of 30 days = **43 minutes** |

**How teams use it:** if the error budget is healthy, ship features fast. If it is burned, freeze risky releases and fix reliability. It turns "be more reliable" arguments into numbers.

**Alert on symptoms, not causes:** page a human when the SLO is burning fast ("checkout error rate 5% for 5 min"), not when CPU is 80% (which may be fine).

## 26.5 Structured Logging Rules

```json
{"ts":"2026-03-14T10:22:31.120Z","level":"ERROR","service":"payment-service","traceId":"4bf92f3577b34da6",
 "spanId":"00f067aa0ba902b7","orderId":"42","event":"payment_declined","reason":"INSUFFICIENT_FUNDS","latencyMs":312}
```

- JSON logs (Spring Boot 3.4+ supports `logging.structured.format.console=ecs` or `logstash` out of the box).
- Log **events with IDs** (orderId, userId hash), not sentences you cannot search.
- One ERROR per failure, at the place where it is **handled** -- not at every layer (log-and-rethrow creates 5 copies).
- Never log secrets, tokens, full card numbers or personal data.

## 26.6 Health Checks That Do Not Lie

```yaml
management:
  endpoint:
    health:
      probes:
        enabled: true          # /actuator/health/liveness and /actuator/health/readiness
      group:
        readiness:
          include: readinessState, db     # ready only if my own DB works
```

- **Liveness** = "is the process stuck?" Must **not** check databases or other services. If the DB is down, restarting all pods will not fix it -- and it causes a restart storm.
- **Readiness** = "can I serve traffic right now?" May check **your own** critical dependencies (your DB). Do **not** include other microservices -- one sick service would make every caller "not ready" (cascading outage via health checks).

---

# Part 27: Deployment and Release -- Shipping Without Downtime

> **In one line:** Every service must start fast, stop gracefully, and be releasable on its own. Deploying (putting code in production) and releasing (users see it) should be separate steps.

## 27.1 The Twelve-Factor Ideas That Matter Most

| Factor | In practice |
|---|---|
| Config in the environment | Same image for dev/test/prod; settings via env vars / ConfigMaps / Config Server |
| Stateless processes | No HTTP sessions or files on local disk; state in DB/Redis/S3 |
| Disposability | Fast startup, graceful shutdown; pods can be killed any time |
| Dev/prod parity | Same DB engine and Kafka in tests (Testcontainers) |
| Logs as streams | Write to stdout; the platform collects them |
| Backing services as resources | DB/Kafka URL is just config; switch without code change |

## 27.2 Kubernetes Probes and Graceful Shutdown

```yaml
spec:
  terminationGracePeriodSeconds: 45
  containers:
  - name: order-service
    image: registry/order-service:1.14.2          # immutable tag, never :latest
    resources:
      requests: { cpu: "500m", memory: "768Mi" }
      limits:   { memory: "768Mi" }               # memory limit = request; CPU limit often omitted to avoid throttling
    env:
    - name: JAVA_TOOL_OPTIONS
      value: "-XX:MaxRAMPercentage=75"            # heap sized from container memory
    startupProbe:
      httpGet: { path: /actuator/health/liveness, port: 8080 }
      failureThreshold: 30
      periodSeconds: 2                            # up to 60 s to start before liveness kicks in
    livenessProbe:
      httpGet: { path: /actuator/health/liveness, port: 8080 }
      periodSeconds: 10
    readinessProbe:
      httpGet: { path: /actuator/health/readiness, port: 8080 }
      periodSeconds: 5
    lifecycle:
      preStop:
        exec: { command: ["sh", "-c", "sleep 10"] } # let load balancers stop sending traffic first
```

```yaml
server:
  shutdown: graceful                  # stop accepting, finish in-flight requests
spring:
  lifecycle:
    timeout-per-shutdown-phase: 30s
```

**What happens on a rolling update:**

```
 1. New pod starts -> startupProbe passes -> readiness passes -> receives traffic
 2. Old pod gets SIGTERM after preStop sleep (endpoints already removed)
 3. Spring stops accepting new requests, finishes in-flight ones, closes Kafka consumers & pools
 4. Pod exits before terminationGracePeriodSeconds -> zero failed requests
```

Without `preStop` + graceful shutdown you get a burst of 502s on every deployment.

## 27.3 Release Strategies

| Strategy | How | Rollback | Best for |
|---|---|---|---|
| **Rolling** | Replace pods a few at a time | Roll forward/back, minutes | Default for most services |
| **Blue-green** | Run full new version beside old; switch traffic at once | Instant switch back | Big changes, needs 2x capacity |
| **Canary** | Send 1% -> 10% -> 50% -> 100% of traffic to new version, watching metrics | Stop and shift back | High-traffic, risky services |
| **Feature flags** | Code is deployed but hidden; turn on per user/percentage | Flip the flag off | Separating deploy from release, A/B tests |

## 27.4 Database Changes With Zero Downtime (Expand / Contract)

During a rolling update, **old and new code run together** against the **same** database. So a migration must work for both versions.

Renaming column `name` to `full_name`:

```
 Release 1 (expand):   ADD COLUMN full_name; app writes BOTH columns, reads old one
                       backfill full_name for existing rows (in batches)
 Release 2 (migrate):  app reads full_name, still writes both
 Release 3 (contract): app stops using name; later: DROP COLUMN name
```

**Never** in one release: rename a column, drop a column still read by the running version, or add a `NOT NULL` column without a default.

## 27.5 CI/CD Pipeline per Service

```
 commit -> build + unit tests -> contract tests -> image build -> image scan
        -> deploy to test env -> integration/smoke tests -> deploy canary to prod
        -> automatic metric check (errors, latency) -> full rollout   (or auto-rollback)
```

- One pipeline **per service**; one repo per service or a monorepo with path-based triggers.
- If deploying service A requires deploying B at the same time, that is a **coupling bug** -- fix it with backward-compatible contracts.

---

# Part 28: Scaling and Performance Across Services

> **In one line:** Scale out stateless services horizontally, protect the shared bottlenecks (databases, connection pools, hot partitions), and remember that every extra pod also opens more DB connections.

## 28.1 Where the Bottleneck Usually Is

```
 Users -> Gateway -> Services (easy to scale: add pods) -> DATABASE (hard to scale)
                                                            ^ almost always the real limit
```

Adding pods to a service whose database is at 100% CPU makes things **worse** (more connections, more contention).

## 28.2 Connection Pool Math (A Classic Production Incident)

```
 order-service: 30 pods x HikariCP maximumPoolSize 20 = 600 connections
 PostgreSQL max_connections = 500                       -> new pods fail to start / errors at peak
```

- Total connections = pods x pool size. Plan it **per database**.
- Smaller pools are usually faster: start near `(cores x 2) + effective spindles` on the DB side, divided across pods.
- Use **PgBouncer / RDS Proxy** when you have many pods.
- HPA `maxReplicas` must respect this limit.

## 28.3 Autoscaling Basics

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 3                 # at least 3 for availability across zones
  maxReplicas: 20                # bounded by DB connections!
  metrics:
  - type: Resource
    resource: { name: cpu, target: { type: Utilization, averageUtilization: 65 } }
```

- CPU works for request-driven services. For Kafka consumers, scale on **consumer lag** (KEDA).
- Consumers cannot scale beyond the **number of partitions** -- 12 partitions = at most 12 active consumers in a group.
- JVM warm-up: new pods are slow for the first seconds (JIT). Scale **before** the peak, or use CDS/AppCDS, CRaC or GraalVM native for faster startup.

## 28.4 Caching Layers

```
 Browser cache -> CDN -> Gateway cache -> Service local cache (Caffeine) -> Redis -> Database
 fastest, least fresh  .........................................................  slowest, freshest
```

| Problem | What happens | Fix |
|---|---|---|
| **Cache stampede** | Hot key expires; 1000 requests hit the DB at once | Lock/single-flight per key, early refresh, jittered TTL |
| **Stale data** | Price changed, cache still old | Evict on `PriceChanged` event; short TTL for volatile data |
| **Hot key** | One key gets 50% of traffic; one Redis node melts | Local L1 cache in front of Redis; replicate the key |
| **Cache penetration** | Requests for IDs that do not exist always miss | Cache the "not found" result briefly; Bloom filter |

## 28.5 Hot Partitions and Hot Rows

- Kafka key = `merchantId`, and one merchant produces 40% of events -> one partition and one consumer overloaded. Fix: better key (e.g. `merchantId + orderId`) if per-merchant ordering is not needed.
- One row updated by every request (a global counter, a popular product's stock) -> lock contention. Fix: shard the counter, batch updates, or use Redis `INCR` and sync later.

## 28.6 Performance Checklist

- Parallel calls instead of sequential (Part 20.7).
- Pagination everywhere -- no endpoint returns unbounded lists.
- Compress large responses; avoid giant JSON payloads between services.
- Use async processing for slow work (PDF generation, emails): accept, return `202 Accepted`, notify when done.
- Virtual threads (Java 21, `spring.threads.virtual.enabled=true`) help I/O-bound services handle more concurrent calls -- but they do **not** add database connections. The pool is still the limit.

---

# Part 29: Testing Microservices

> **In one line:** Test each service thoroughly **alone**, verify the **contracts** between services automatically, and keep end-to-end tests few and focused on critical journeys.

## 29.1 The Test Pyramid for Microservices

```
               /\        End-to-end (few: login, checkout, payment)
              /  \       slow, flaky, expensive
             /----\
            /      \     Contract tests (every API and event between services)
           /--------\
          /          \   Component/integration (one service + real DB/Kafka via Testcontainers)
         /------------\
        /              \ Unit tests (domain logic, many, milliseconds)
       /----------------\
```

## 29.2 Integration Test With Real Infrastructure

```java
@SpringBootTest
@Testcontainers
class OrderFlowIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16-alpine");
    @Container @ServiceConnection
    static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("apache/kafka:3.8.0"));

    @Autowired OrderService orderService;
    @Autowired OutboxRepository outbox;

    @Test
    void placingOrderWritesOutboxEventInSameTransaction() {
        Order order = orderService.placeOrder(new CreateOrder(7L, List.of(new Line("SKU-1", 2))));
        assertThat(outbox.findByAggregateId(order.getId().toString()))
            .extracting(OutboxEvent::getEventType).containsExactly("OrderPlaced");
    }
}
```

Downstream HTTP services are replaced with **WireMock** stubs, including slow and failing responses, to test timeouts and circuit breakers.

## 29.3 Consumer-Driven Contract Tests

**Problem:** Payment team renames `amount` to `totalAmount`. Their tests pass. Order service breaks in production.

**Solution:** the **consumer** (Order) writes down what it expects; the **provider** (Payment) runs those expectations in its build.

```
 Order team writes contract:  "POST /payments returns 201 with fields id, status"
        |  published to Pact Broker / stored as Spring Cloud Contract stubs
        v
 Payment CI verifies the contract against the real Payment API -> build fails before the bad deploy
```

Tools: **Pact** (polyglot, broker, "can-i-deploy" check) or **Spring Cloud Contract** (JVM, generates WireMock stubs for consumers). Do the same for **events** (message contracts / schema registry compatibility checks).

## 29.4 Testing Resilience

- Unit-test fallbacks by forcing the breaker open.
- Use WireMock delays to prove timeouts are set.
- In staging, **chaos testing**: kill pods, add latency (Toxiproxy, Chaos Mesh), and confirm alerts fire and users are protected.

**Remember:** If you have never seen your circuit breaker open in a test, you do not know that it works.

---

# Part 30: Migrating From a Monolith -- Step by Step

> **In one line:** Never rewrite everything at once. Grow new services around the monolith (**Strangler Fig**), move one capability at a time, and protect the new model from the old one with an **Anti-Corruption Layer**.

## 30.1 The Strangler Fig Process

```
 Phase 1                  Phase 2                         Phase 3
 [Gateway/Proxy]          [Gateway]                        [Gateway]
       |                   /       \                        /   |    \
 [ Monolith ]       [Monolith]  [Notification svc]   [Order] [Notif] [Billing]
                    (minus notifications)             monolith retired
```

1. Put a **proxy/gateway** in front of the monolith (no behaviour change).
2. Pick a capability with **few dependencies and clear value** (notifications, search, reporting are classic first picks).
3. Build the new service; route that traffic to it at the gateway.
4. Move its **data**: new service owns its tables; sync from the monolith via CDC during transition.
5. Remove the old code from the monolith. Repeat.

## 30.2 Data Is the Hard Part

```
 Step A: new service reads its own copy, kept in sync from monolith DB via CDC (Debezium)
 Step B: new service becomes the writer; monolith reads via API or receives events back
 Step C: monolith tables for that capability are dropped
```

Avoid long periods where **both** sides write the same data -- that is where inconsistencies are born.

## 30.3 Anti-Corruption Layer (ACL)

The monolith has a messy model (`CUST_MSTR`, status codes `'A'`, `'X'`, `'9'`). Do not let it leak into your clean new service:

```java
// Translator lives at the edge of the new service
class LegacyCustomerAdapter implements CustomerPort {
    public Customer findById(CustomerId id) {
        LegacyCustRecord r = legacyClient.getCustMstr(id.value());
        return new Customer(id, r.custNm().trim(), mapStatus(r.stsCd()));
    }
    private CustomerStatus mapStatus(String code) {
        return switch (code) { case "A" -> ACTIVE; case "X" -> CLOSED; default -> SUSPENDED; };
    }
}
```

## 30.4 Migration Mistakes

| Mistake | Better |
|---|---|
| Big-bang rewrite ("v2 in 18 months") | Incremental, value delivered every few weeks |
| Extracting the most tangled core first | Start at the edges, gain experience |
| New services still share the monolith DB | Give each its own schema from day one |
| No observability before splitting | Add tracing/metrics first -- you will need them to debug |
| Splitting before the team can operate it | CI/CD, monitoring and on-call ready first |

---

# Part 31: Production Troubleshooting Playbook

> **In one line:** Most microservice incidents repeat a small set of patterns. Recognise the symptom, check the likely cause, apply the known fix.

| Symptom | Likely cause | How to confirm | Fix |
|---|---|---|---|
| Whole service slow, CPU low | Threads blocked on a slow downstream / DB pool exhausted | Thread dump; `hikaricp_connections_pending`; trace shows long downstream span | Timeouts, bulkhead, circuit breaker; fix slow query |
| 502/503 burst on every deployment | No graceful shutdown / readiness | Errors correlate with rollout times | `server.shutdown=graceful`, `preStop` sleep, readiness probe |
| Pods restart in a loop under load | Liveness probe checks DB, or too short timeouts during GC | `kubectl describe pod` shows liveness failures | Liveness must not check dependencies; raise probe timeout |
| `OOMKilled` | Heap + metaspace + threads + direct buffers > container limit | Pod events; JVM native memory tracking | `MaxRAMPercentage=75`, right-size limits, fix leaks |
| Duplicate emails / double charges | At-least-once delivery without idempotency; client retries | Same eventId/key processed twice in logs | Idempotent consumer, idempotency keys, unique constraints |
| Data missing in other service | Dual write (DB ok, event lost) | Order exists, no event in topic | Transactional outbox / CDC |
| Kafka consumer lag keeps growing | Slow processing, rebalancing loop, too few partitions | Lag metrics; logs show frequent rebalances | Faster processing, tune `max.poll.records`/`max.poll.interval.ms`, more partitions + consumers |
| Events processed out of order | Wrong key / retry topic reordering | Compare event versions | Key by aggregate ID; version checks in consumer |
| One user action = thousands of downstream calls | Retry storm across layers | Request rate on sick service spikes during incident | Retry at one layer, backoff + jitter, retry budget, circuit breakers |
| "Works in one pod, fails in another" | Local state (in-memory cache, session, file) | Behaviour depends on which pod serves | Make stateless; shared cache; sticky sessions only as last resort |
| Sudden 401s across services | Auth server key rotation; clock skew; wrong audience | JWT validation logs (`kid` not found, `exp`) | JWKS caching with refresh; NTP; correct `aud` config |
| DB "too many connections" after scale-out | Pods x pool size > DB limit | Count pods x `maximumPoolSize` | Smaller pools, proxy (PgBouncer/RDS Proxy), cap HPA |

**Incident golden rules:** stop the bleeding first (rollback, scale, feature-flag off, open breaker), find the root cause later; write a blameless post-mortem with concrete follow-ups.

---

# Part 32: Architect's Decision Sheet and Quick Revision

## 32.1 Decision Sheet

| Question | Default answer | Choose the alternative when |
|---|---|---|
| Microservices or monolith? | **Modular monolith** first | Many teams, different scaling/compliance needs, proven boundaries |
| Sync or async? | **Async events** for anything that can wait | The user needs the result in this request |
| REST or gRPC internally? | **REST** | High throughput / low latency / streaming between internal services |
| Choreography or orchestration? | **Choreography** for <= 4 steps | Longer flows, timeouts, branches, human steps |
| Share data how? | **Events + local copy** | Must be live and exact (balance) -> API call |
| Outbox: polling or CDC? | **Polling** to start | High volume / low latency -> Debezium CDC |
| Delivery guarantee? | **At-least-once + idempotent consumer** | Never "trust exactly-once" across external systems |
| Service discovery? | **Kubernetes DNS** on K8s | Not on K8s -> Eureka/Consul |
| Service mesh? | **No** for small systems | Many services, mTLS everywhere, traffic policies, compliance |
| Release strategy? | **Rolling + feature flags** | High risk -> canary; big switch -> blue-green |
| API versioning? | **Additive changes, no version bump** | Real breaking change -> `/v2` side by side, migrate, retire |

## 32.2 Microservices in 30 Lines

1. A service = one business capability + its own data + its own deploy pipeline.
2. Draw boundaries with business language (bounded contexts), not technical layers.
3. One table has exactly one writer service. No shared databases.
4. Start with a modular monolith; extract when real pain appears.
5. The network fails: every remote call needs a timeout.
6. A timeout means "unknown result" -- make operations idempotent before retrying.
7. Retry only transient errors, with backoff + jitter, at one layer only.
8. Circuit breaker: CLOSED -> OPEN (fail fast) -> HALF_OPEN (test) -> CLOSED.
9. Bulkheads isolate thread pools so one dependency cannot take all threads.
10. Fallbacks must be cheaper than the original call and never lie about money.
11. Long sync call chains multiply latency and divide availability.
12. Prefer events for anything that can happen a moment later.
13. Never write DB + Kafka directly -- use the transactional outbox (or CDC).
14. Real-world delivery is at-least-once; consumers must be idempotent.
15. Kafka orders messages per partition; key by aggregate ID.
16. Poison messages go to a dead letter topic; monitor it.
17. Sagas replace distributed transactions: local steps + compensations.
18. Saga order: compensatable steps, then the pivot, then retriable steps.
19. Sagas have no isolation -- use status fields (semantic locks) and version checks.
20. Cross-service queries: API composition, local copies from events, or CQRS read models.
21. Eventual consistency must be designed into the UX ("processing...").
22. APIs evolve additively; clients ignore unknown fields; expand -> migrate -> contract.
23. Validate JWT in every service; use client credentials or mTLS for service identity.
24. Check object ownership, not just login. Secrets live in a vault, never in Git.
25. Observability = metrics (is it broken) + traces (where) + logs (why), linked by trace ID.
26. Measure RED per service, use percentiles, alert on SLO burn, not CPU.
27. Liveness never checks dependencies; readiness checks only your own critical ones.
28. Graceful shutdown + preStop + readiness = zero-downtime deployments.
29. Pods x pool size must fit the database; the DB is usually the real bottleneck.
30. Contract tests catch breaking API changes before production; keep E2E tests few.
