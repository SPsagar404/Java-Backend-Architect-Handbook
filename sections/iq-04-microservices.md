
# Chapter 10: Microservices -- Concept Questions

### Q73. What are microservices? When would you NOT use them?
**Short:** Small services, each owning one business capability and its own data, deployed independently, communicating over the network.
**Not when:** small team, unclear domain, early-stage product, no CI/CD/monitoring maturity. Then a **modular monolith** is faster and cheaper. Microservices solve **organisational scaling** (many teams) and independent scaling -- they add network failures, eventual consistency and operational cost.

### Q74. How do you decide service boundaries?
By business capability / DDD bounded context: who owns the data, which code changes together, team ownership. One table = one writing service. Warning signs of wrong boundaries: services always deployed together, chatty synchronous calls, shared database.

### Q75. How do services communicate? Sync vs async?
Sync (REST/gRPC) when the caller needs the answer now; async (Kafka/RabbitMQ events) when the work can happen later -- better decoupling and resilience. Rule: *"Can this request succeed if the other service is down for 5 minutes?"* Yes -> async.

### Q76. What does an API Gateway do?
Single entry point: routing, authentication (JWT validation), rate limiting, CORS, TLS termination, request/response transformation, aggregation (BFF). Keep business logic **out** of the gateway. Examples: Spring Cloud Gateway, Kong, AWS API Gateway, NGINX.

### Q77. What is service discovery? Client-side vs server-side?
Services register their instances; callers find healthy instances by name. Client-side: Eureka + Spring Cloud LoadBalancer (client picks the instance). Server-side: Kubernetes Service DNS / load balancer (platform picks). On Kubernetes you normally do **not** need Eureka.

### Q78. Explain the Circuit Breaker pattern.
After too many failures/slow calls to a dependency, stop calling it (OPEN) and fail fast with a fallback; after a wait, allow a few test calls (HALF_OPEN); if they succeed, return to CLOSED. Protects your threads and gives the sick service time to recover. Resilience4j: `failureRateThreshold`, `slidingWindowSize`, `waitDurationInOpenState`, `slowCallDurationThreshold`.

### Q79. How do you handle distributed transactions? Explain Saga.
No 2PC across services. A **saga** = sequence of local transactions; on failure, run **compensating** transactions (refund, release stock). **Choreography** (services react to events) for short flows; **orchestration** (central coordinator with state machine) for longer flows. Order steps so irreversible actions (emails) happen last. Every step idempotent.

### Q80. What is the Transactional Outbox pattern?
Saving to DB and publishing to Kafka cannot be atomic (dual write). Write the event into an `outbox` table **in the same DB transaction**; a relay (poller or Debezium CDC) publishes it. Result: no lost events, but possible duplicates -> idempotent consumers.

### Q81. How do you make a consumer idempotent?
Store processed `eventId` in a table with a unique constraint in the same transaction as the business change; skip duplicates. Or use natural idempotency (`SET status='PAID'`), version checks, or unique business keys.

### Q82. What is CQRS? Event sourcing?
CQRS: separate write model (business rules, normalised) and read model (denormalised, fast queries), often synced by events. Event sourcing: store the **events** as the source of truth; current state = replay. Powerful for audit-heavy domains; complex (schema evolution, snapshots) -- do not use by default.

### Q83. How do you handle security in microservices?
Auth server (Keycloak/Okta/Cognito) issues JWT via OAuth2/OIDC; gateway validates; **every service also validates** (zero trust) as an OAuth2 resource server; service-to-service with client credentials or mTLS; secrets in vault; check object ownership (not just roles).

### Q84. How do you trace a request across services?
Distributed tracing: a trace ID propagated via `traceparent` header (W3C) through HTTP and Kafka headers; Micrometer Tracing / OpenTelemetry -> Tempo/Jaeger/Zipkin; trace ID in every log line (MDC) to jump from trace to logs.

### Q85. Config management across many services?
Spring Cloud Config / Kubernetes ConfigMaps + Secrets; same image, config per environment; refresh strategies (restart pods via rolling update is simplest and safest); feature flags for behaviour changes.

### Q86. How do you version APIs between services?
Prefer **backward-compatible** additive changes (no version bump), tolerant readers (ignore unknown fields), and expand-migrate-contract. For real breaking changes run `/v2` alongside `/v1`, migrate consumers, then retire `/v1`. Verify with consumer-driven contract tests (Pact / Spring Cloud Contract).

### Q87. How do you deploy microservices with zero downtime?
Rolling/canary deploys on Kubernetes, readiness probes, graceful shutdown (`server.shutdown=graceful` + preStop sleep), backward-compatible APIs and DB migrations (expand/contract), feature flags, automatic rollback on error-rate increase.

---

# Chapter 11: Microservices -- Scenario and Design Questions

### Q88. Payment service is down. What happens to order placement in your design?
Good answer: *"Order placement does not call Payment synchronously. Order is saved as PENDING with an outbox event; Payment consumes when it recovers. The user sees 'Payment processing'. If a synchronous call is unavoidable, it has a 2 s timeout, a circuit breaker, and the fallback is to accept the order as pending -- never to pretend payment succeeded."*

### Q89. The customer was charged twice. How could it happen and how do you prevent it?
Causes: client/gateway retry after timeout, duplicate Kafka delivery, user double-clicked. Prevention: **idempotency key** per checkout stored with a unique constraint; idempotent consumer; disable submit button + same key on the client side; reconciliation job comparing with the payment provider.

### Q90. One service is slow and the whole system goes down. Why and how do you fix it?
Cascading failure: callers wait without timeouts, threads/connection pools fill, callers of callers fail. Fix: timeouts on every call, circuit breakers, bulkheads (separate pools), fallbacks, limited retries with backoff + jitter, async messaging for non-critical paths, load shedding at the gateway.

### Q91. How would you migrate a monolith to microservices?
Strangler fig: gateway in front -> extract an edge capability with few dependencies (notifications, search) -> give it its own data (sync via CDC during transition) -> route traffic -> delete old code -> repeat. Add observability and CI/CD first. Use an anti-corruption layer to keep the old model out.

### Q92. How do you get data from 3 services to show on one screen?
Options: API composition in a BFF (parallel calls, timeouts, partial responses), a CQRS read model built from events (fast, eventually consistent), or local copies of rarely-changing data. Choose based on freshness need and load.

### Q93. Kafka consumer lag is increasing. What do you check?
Processing time per message (slow DB call?), errors and retries (poison message blocking a partition?), frequent rebalances (`max.poll.interval.ms` exceeded), number of partitions vs consumers (cannot scale beyond partitions), hot partition from a bad key. Fix the slow step, use DLT for poison messages, tune `max.poll.records`, add partitions + consumers.

### Q94. Design a URL shortener / notification service / rate limiter (system design basics).
Structure any design answer: **requirements** (functional + scale numbers) -> **API** -> **data model** -> **high-level diagram** -> **deep dive** on the hard part -> **scaling, failures, monitoring**.
Example -- Rate limiter: token bucket per API key, stored in Redis (`INCR` + `EXPIRE` or Lua script for atomicity), enforced at the gateway, returns `429` + `Retry-After`; fail-open if Redis is down for non-critical APIs; local in-memory limits as a second layer.

### Q95. How do you ensure data consistency between Order and Inventory?
Each owns its data; consistency through events and a saga: OrderCreated -> Inventory reserves (with `UNIQUE(order_id)` reservation) -> StockReserved/StockRejected -> Order confirms or cancels. Reservations expire if not confirmed. Use optimistic locking or conditional updates (`UPDATE stock SET qty = qty - 2 WHERE sku = ? AND qty >= 2`) to prevent overselling.

### Q96. How do you test microservices?
Unit tests for domain logic, integration tests with Testcontainers (real DB/Kafka), WireMock for downstream HTTP, contract tests between services, a few end-to-end tests for critical journeys, plus resilience/chaos tests in staging.
