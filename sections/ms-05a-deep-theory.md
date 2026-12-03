
# Part 19: Splitting a System into Services (Decomposition and DDD)

> **In one line:** A good microservice owns one business capability and its data, and can change and deploy without asking other teams. Draw boundaries around **business language and data ownership**, not around technical layers.

Most failed microservice projects did not fail because of Kafka or Kubernetes. They failed because the **boundaries were wrong**. Get the boundaries right and everything else becomes easier.

## 19.1 Simple Picture: Departments in a Company

Think of a company:

- **Sales** owns customer orders. **Warehouse** owns stock. **Accounts** owns invoices and payments.
- Sales does not walk into the warehouse and change the stock register. It **asks** the warehouse ("reserve 2 units") or **tells** it ("order placed").
- Each department has its own files (database). Nobody else writes in them.

A microservice is a department. Its API is the front desk. Its database is the private file cabinet.

```
   WRONG: split by technical layer             RIGHT: split by business capability
 +----------------+                          +---------+  +-----------+  +---------+
 |  UI service    |                          |  Order  |  | Inventory |  | Payment |
 +----------------+                          | API     |  | API       |  | API     |
 | Logic service  |  every feature touches   | logic   |  | logic     |  | logic   |
 +----------------+  all three -> lockstep   | DB      |  | DB        |  | DB      |
 |  DB service    |  deployment              +---------+  +-----------+  +---------+
 +----------------+                          one feature usually touches one service
```

## 19.2 Domain-Driven Design in Five Words

| Term | Simple meaning | Example |
|---|---|---|
| **Domain** | The business area you are solving | E-commerce |
| **Subdomain** | One part of the business | Ordering, Shipping, Billing |
| **Bounded context** | A boundary inside which a word has ONE meaning | "Product" in Catalog (title, images) vs "Product" in Inventory (SKU, quantity, bin) |
| **Aggregate** | A group of objects changed together in one transaction, with one root | `Order` + its `OrderLines`; you always save them together |
| **Ubiquitous language** | The same words used by business people and in code | `placeOrder()`, not `insertOrderRecord()` |

**Rule of thumb:** One bounded context = one microservice (or a few small ones). One aggregate = the biggest thing you change in **one local transaction**.

## 19.3 The Same Word, Different Models

```java
// Catalog service - "Product" means something to show and sell
class Product { String sku; String title; String description; List<String> imageUrls; Money listPrice; }

// Inventory service - "Product" means something you count on a shelf
class StockItem { String sku; int onHand; int reserved; String warehouseCode; }

// Shipping service - "Product" means a box with weight and size
class Parcel { String sku; double weightKg; Dimensions size; boolean fragile; }
```

They share only the **ID (`sku`)**. Trying to build one giant `Product` class shared by everyone is how you get a **distributed monolith**: one change forces five teams to redeploy.

## 19.4 How to Find Boundaries (Practical Checklist)

1. **Event storming:** write business events on sticky notes ("Order Placed", "Payment Captured", "Item Shipped"). Clusters of events that use the same data are candidate services.
2. **Who changes together?** If two pieces of code always change in the same pull request, keep them in the same service.
3. **Who owns the data?** Each table must have exactly **one** owning service that writes to it.
4. **Team size:** one service (or a few) per team of 5-9 people. Conway's Law: your architecture will copy your org chart -- so design both together.
5. **Different scaling or security needs:** Search gets 100x more traffic than Checkout; Payments needs PCI rules. These are good reasons to split.

## 19.5 How Big Should a Service Be?

There is no line count. Use these signals:

| Too big (split it) | Too small (merge it) |
|---|---|
| Many teams commit to it and block each other | Two services always deploy together |
| One part needs 20 pods, the rest needs 2 | Every request calls the other service synchronously |
| Build and test take 40+ minutes | You need a distributed transaction to do a simple update |
| A bug in reports takes down checkout | The "service" is one table with CRUD |

**Remember:** Start with fewer, bigger services (or a **modular monolith**) and split when you feel real pain. Merging services later is much harder than splitting a well-structured module.

## 19.6 Anti-Patterns to Recognise Immediately

| Anti-pattern | What it looks like | Why it hurts | Fix |
|---|---|---|---|
| **Distributed monolith** | Services must be deployed together in a fixed order | All the cost of microservices, none of the benefit | Fix boundaries; use events; version APIs |
| **Shared database** | Order and Inventory services both write the `stock` table | Schema change breaks the other team; hidden coupling | One owner per table; others call the API or keep a copy from events |
| **Chatty services** | One page load makes 40 calls between services | Latency adds up; one slow service slows all | Merge, add a composite API, or cache/replicate data |
| **Entity services** | `CustomerService`, `AddressService`, `PhoneService` as separate CRUD services | Business logic spreads everywhere | Design around capabilities ("Onboarding"), not tables |
| **Shared "common" library with domain classes** | `common-model.jar` with `Order`, used by 10 services | Upgrading it forces everybody to redeploy | Share only technical utilities; copy small DTOs |

## 19.7 The Modular Monolith -- a Respectable Starting Point

```
 one deployable (one JVM, one DB server)
 +------------------------------------------------------------+
 |  ordering module   |  inventory module  |  billing module  |
 |  (own packages,    |  (own schema/      |  (talks only via |
 |   own schema)      |   tables)          |   public API)    |
 +------------------------------------------------------------+
```

- Modules talk only through public interfaces (enforced with ArchUnit or Spring Modulith).
- Each module owns its tables; no cross-module joins.
- When a module really needs to scale separately, you **extract** it -- the boundary already exists.

**Remember:** "Microservices" is a deployment choice. "Good boundaries" is a design choice. You need the second one either way.

---

# Part 20: Service-to-Service Communication -- Deep Theory

> **In one line:** Every network call can be slow, fail, or succeed without you knowing. Choose synchronous calls only when the caller truly needs the answer **now**; use events for everything that can happen a moment later.

## 20.1 The Eight Lies of Distributed Computing

Developers new to microservices silently assume these. All are false:

1. The network is reliable. 2. Latency is zero. 3. Bandwidth is infinite. 4. The network is secure.
5. Topology does not change. 6. There is one administrator. 7. Transport cost is zero. 8. The network is the same everywhere.

**What this means in code:** every remote call needs a **timeout**, a decision about **retry**, and a plan for **"I do not know if it worked"**.

## 20.2 The Three Results of a Remote Call

A local method call either returns or throws. A remote call has a **third** result:

```
 Order Service --- POST /payments ---> Payment Service
        |                                   |
        |   case 1: 200 OK                  |   done, payment taken
        |   case 2: 4xx/5xx error           |   payment NOT taken (usually)
        |   case 3: TIMEOUT                 |   ??? maybe taken, maybe not
```

Case 3 is the dangerous one. If you retry, you may **charge the customer twice**. The cure is **idempotency** (Part 20.5).

## 20.3 Choosing the Style

| Style | How it works | Use when | Avoid when |
|---|---|---|---|
| **REST (HTTP/JSON)** | Request-response, human-readable | Public APIs, simple queries, CRUD | Very high-throughput internal calls |
| **gRPC (HTTP/2 + Protobuf)** | Binary, typed contract, streaming | Low latency internal calls, polyglot teams | Browsers (need gRPC-Web), simple public APIs |
| **Async messaging (Kafka/RabbitMQ)** | Fire an event/command, others react later | Notifications, workflows, data sync, spikes in load | User needs the answer in this same request |
| **GraphQL / BFF** | One endpoint that composes many services for a UI | Mobile/web screens needing data from many services | Service-to-service calls |

**Decision in one question:** *"Can the user's request finish correctly if the other service is down for 5 minutes?"*
- **Yes** -> publish an event (async).
- **No** -> synchronous call with timeout + circuit breaker + fallback.

## 20.4 Timeouts and the Latency Budget

Every request has a total time budget. Downstream calls must fit inside it.

```
 User -> Gateway (budget 2000 ms)
           -> Order Service (budget 1800 ms)
                 -> Inventory   timeout 300 ms
                 -> Pricing     timeout 300 ms
                 -> Payment     timeout 800 ms  (calls the bank)
```

Rules:
- A caller's timeout must be **shorter** than its own caller's timeout. Otherwise the upstream gives up while you are still working (wasted work).
- **Never** use the default (often infinite or 60 s). A hung downstream will block all your threads.
- Set **connect timeout** (small, ~1 s) and **read timeout** (based on the p99 latency of that downstream + margin).

```yaml
spring:
  cloud:
    openfeign:
      client:
        config:
          inventory-service:
            connectTimeout: 1000
            readTimeout: 300
          payment-service:
            connectTimeout: 1000
            readTimeout: 800
```

## 20.5 Idempotency -- Safe Retries

> **Idempotent** = doing it twice has the same effect as doing it once.

- `GET`, `PUT`, `DELETE` are idempotent by design. `POST` is not.
- Make `POST` safe by sending an **Idempotency-Key** that the server remembers.

```java
@PostMapping("/payments")
public ResponseEntity<PaymentResponse> pay(@RequestHeader("Idempotency-Key") String key,
                                           @RequestBody PaymentRequest req) {
    // 1. Already processed? Return the SAME answer again - do not charge twice.
    Optional<PaymentRecord> existing = paymentRepo.findByIdempotencyKey(key);
    if (existing.isPresent()) {
        return ResponseEntity.ok(PaymentResponse.from(existing.get()));
    }
    // 2. First time: process and store the key in the SAME transaction.
    //    A UNIQUE constraint on idempotency_key protects against two parallel retries.
    PaymentRecord record = paymentService.charge(req, key);
    return ResponseEntity.status(HttpStatus.CREATED).body(PaymentResponse.from(record));
}
```

```sql
CREATE TABLE payment (
  id               BIGINT PRIMARY KEY,
  idempotency_key  VARCHAR(64) NOT NULL UNIQUE,   -- the real safety net
  order_id         BIGINT NOT NULL,
  amount           DECIMAL(12,2) NOT NULL,
  status           VARCHAR(20) NOT NULL
);
```

**Remember:** Retries without idempotency are bugs waiting for a slow network.

## 20.6 API Contracts and Backward Compatibility

Services deploy independently, so **old and new versions run at the same time**. Every change must be compatible.

| Safe change (no new version) | Breaking change (needs v2 or migration) |
|---|---|
| Add an optional field to a response | Remove or rename a field |
| Add a new endpoint | Change a field's type (`int` -> `String`) |
| Add an optional request parameter | Make an optional field required |
| Add a new enum value **if** clients ignore unknown values | Change the meaning of a field |

**Tolerant reader rule:** clients must ignore fields they do not know.

```java
@JsonIgnoreProperties(ignoreUnknown = true)   // or spring.jackson.deserialization.fail-on-unknown-properties=false
public record InventoryResponse(String sku, int available) {}
```

**Expand and contract** for breaking changes: (1) add the new field alongside the old one, (2) move all clients to the new field, (3) remove the old field. Three deployments, zero downtime.

## 20.7 Sync Call Chains -- Why They Hurt Availability

If a request needs 5 services in a chain, and each is 99.9% available:

```
 availability = 0.999 x 0.999 x 0.999 x 0.999 x 0.999 = 0.995  (99.5%)
 = about 3.6 hours of downtime a month instead of 43 minutes
```

Latency adds up the same way. Long synchronous chains are the most common performance problem in microservices. Fixes: call in **parallel** where possible, **cache** reference data, **replicate** data via events, or **merge** services that are always called together.

```java
// Parallel fan-out instead of sequential calls
CompletableFuture<Stock>  stock  = CompletableFuture.supplyAsync(() -> inventory.get(sku), ioPool);
CompletableFuture<Price>  price  = CompletableFuture.supplyAsync(() -> pricing.get(sku), ioPool);
CompletableFuture<Rating> rating = CompletableFuture.supplyAsync(() -> reviews.get(sku), ioPool)
                                   .completeOnTimeout(Rating.UNKNOWN, 200, TimeUnit.MILLISECONDS);
ProductPage page = new ProductPage(stock.join(), price.join(), rating.join());  // total ~= slowest, not sum
```

---

# Part 21: Reliable Messaging -- Outbox, Idempotent Consumers, Ordering

> **In one line:** You cannot atomically write to your database **and** publish to Kafka. The **Transactional Outbox** solves the "dual write" problem, and **idempotent consumers** make duplicate messages harmless.

## 21.1 The Dual Write Problem

```java
@Transactional
public void placeOrder(Order order) {
    orderRepository.save(order);                       // 1. DB write
    kafkaTemplate.send("order-events", new OrderPlaced(order));  // 2. Kafka write
}
```

What can go wrong:

| Failure | Result |
|---|---|
| Kafka send succeeds, then DB commit fails | Other services see an order that does not exist |
| DB commits, then the app crashes before send | Order exists, but nobody is told -- no payment, no email |
| Kafka is down | Either the order fails, or you lose the event |

There is **no** transaction that covers both the database and Kafka in a normal setup. (XA/2PC exists but is slow, fragile, and Kafka does not join it.)

## 21.2 The Transactional Outbox Pattern

**Idea:** write the event into an `outbox` table **in the same local DB transaction** as the business data. A separate relay reads the outbox and publishes to Kafka.

```
 +------------------- one DB transaction --------------------+
 |  INSERT INTO orders (...)                                 |
 |  INSERT INTO outbox (aggregate_id, type, payload, ...)    |
 +-----------------------------------------------------------+
                 |
                 v  (relay: polling job OR Debezium CDC reading the DB log)
          Kafka topic "order-events"
                 |
                 v
     Payment / Inventory / Notification consumers
```

```java
@Entity @Table(name = "outbox")
public class OutboxEvent {
    @Id private UUID id;
    private String aggregateType;   // "Order"
    private String aggregateId;     // "42"  -> becomes the Kafka key (ordering per order)
    private String eventType;       // "OrderPlaced"
    @Column(columnDefinition = "json") private String payload;
    private Instant createdAt;
    private Instant publishedAt;    // null = not yet sent (polling relay)
}

@Transactional
public Order placeOrder(CreateOrder cmd) {
    Order order = orderRepository.save(Order.from(cmd));
    outboxRepository.save(OutboxEvent.of("Order", order.getId(), "OrderPlaced", toJson(order)));
    return order;   // both rows commit together - or neither does
}
```

**Polling relay (simple):**

```java
@Scheduled(fixedDelay = 500)
@Transactional
public void relay() {
    List<OutboxEvent> batch = outboxRepository.findTop100ByPublishedAtIsNullOrderByCreatedAt();
    for (OutboxEvent e : batch) {
        kafkaTemplate.send("order-events", e.getAggregateId(), e.getPayload()).join(); // wait for ack
        e.setPublishedAt(Instant.now());
    }
}
```

- If the app crashes after sending but before marking `publishedAt`, the event is sent **again**. So the outbox gives **at-least-once** delivery -> consumers **must** be idempotent.
- With several instances, use `SELECT ... FOR UPDATE SKIP LOCKED` or a leader lock (ShedLock) so two relays do not send the same row at the same time.
- **Debezium (CDC)** reads the database transaction log instead of polling -- lower latency, no polling load, the preferred choice at scale.
- Delete or archive published rows regularly, or the table grows forever.

## 21.3 Delivery Guarantees in Plain Words

| Guarantee | Meaning | Reality |
|---|---|---|
| At-most-once | May lose messages, never duplicates | Fire-and-forget logs/metrics |
| **At-least-once** | Never loses, may duplicate | **The normal choice.** Pair with idempotent consumers |
| Exactly-once | Each message has effect once | Kafka EOS works only for Kafka-to-Kafka (read-process-write). Once you touch an external DB or API, you are back to at-least-once + idempotency |

**Remember:** "Exactly-once processing" in real systems = **at-least-once delivery + idempotent processing**.

## 21.4 The Idempotent Consumer

```java
@KafkaListener(topics = "order-events", groupId = "payment-service")
@Transactional
public void onOrderPlaced(ConsumerRecord<String, String> rec) {
    String eventId = new String(rec.headers().lastHeader("eventId").value());

    // processed_event has PRIMARY KEY (event_id). Insert fails on a duplicate -> skip.
    if (!processedEvents.markProcessed(eventId)) {
        log.info("Duplicate event {} ignored", eventId);
        return;
    }
    paymentService.createPendingPayment(parse(rec.value()));
    // marker row and business change commit in the SAME transaction
}
```

Other ways to be idempotent:
- **Natural idempotency:** `UPDATE order SET status='PAID' WHERE id=42` -- doing it twice is harmless.
- **Version check:** apply the event only if `event.version > entity.version`.
- **Unique business key:** `INSERT` of a payment with `UNIQUE(order_id)` fails the second time.

## 21.5 Ordering -- What Kafka Guarantees and What It Does Not

- Kafka keeps order **only inside one partition**.
- Messages with the **same key** go to the **same partition**.
- So: use the **aggregate ID as the key** (`orderId`). All events of order 42 stay in order; different orders are processed in parallel.

```
 key=order-42  -> partition 3:  OrderPlaced(42) -> OrderPaid(42) -> OrderShipped(42)   in order
 key=order-77  -> partition 1:  OrderPlaced(77) -> OrderCancelled(77)                  in order
 Across partitions: no ordering - and you do not need it.
```

Traps that break ordering:
- Retrying a failed message by sending it to the **end** of the topic (later events overtake it).
- `max.in.flight.requests.per.connection > 1` **without** `enable.idempotence=true` on the producer (default is true since Kafka 3.0).
- Changing the number of partitions (the key now maps to a different partition).

## 21.6 Failures in Consumers: Retry and Dead Letter Topic

```
 order-events --> consumer --fails--> retry 1s --> retry 10s --> retry 60s --> order-events.DLT
                                                                                    |
                                                                       alert + manual/automated replay
```

```java
@Bean
public DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
    var recoverer = new DeadLetterPublishingRecoverer(template);          // sends to <topic>.DLT
    var backoff = new ExponentialBackOffWithMaxRetries(3);
    backoff.setInitialInterval(1_000); backoff.setMultiplier(5.0);
    var handler = new DefaultErrorHandler(recoverer, backoff);
    handler.addNotRetryableExceptions(JsonParseException.class, ValidationException.class); // poison: no point retrying
    return handler;
}
```

- **Transient errors** (DB timeout, downstream 503): retry with backoff.
- **Poison messages** (bad JSON, failed validation): send to the DLT immediately. Retrying forever blocks the whole partition.
- Always **monitor DLT size** and alert on it. A DLT that nobody watches is just a slow way to lose data.

## 21.7 Event Design Rules

| Rule | Why |
|---|---|
| Include `eventId`, `eventType`, `occurredAt`, `aggregateId`, `version` | Dedup, ordering, debugging |
| Past tense names: `OrderPlaced`, not `PlaceOrder` | An event is a fact; a command is a request |
| Prefer **event-carried state** (include the data consumers need) | Consumers do not have to call you back (no hidden sync coupling) |
| But do not dump the whole entity with internal fields | That becomes a contract you can never change |
| Use a schema (Avro/Protobuf/JSON Schema) + Schema Registry with compatibility checks | Stops a producer from breaking all consumers |

---

# Part 22: Sagas in Depth -- Business Transactions Across Services

> **In one line:** A saga is a chain of **local** transactions. If one step fails, you run **compensating** actions to undo the earlier steps -- like cancelling a hotel booking when the flight booking fails.

## 22.1 Why Not One Big Transaction?

Order, Payment and Inventory have separate databases. A single ACID transaction across them needs 2PC, which:
- Locks rows in all three databases while waiting for the slowest one.
- Blocks everything if the coordinator crashes at the wrong moment.
- Is not supported by Kafka, most NoSQL stores, or external APIs (a bank).

So we accept **eventual consistency** and make it safe with sagas.

## 22.2 A Worked Example: Place Order

```
 Step  Service     Local transaction            Compensation (undo)
 ----  ----------  ---------------------------  ------------------------------
 T1    Order       create order (PENDING)       mark order CANCELLED
 T2    Inventory   reserve stock                release reservation
 T3    Payment     charge card                  refund
 T4    Order       mark order CONFIRMED         (none - final step)
```

**Happy path:** T1 -> T2 -> T3 -> T4.
**Payment fails at T3:** run C2 (release stock) -> C1 (cancel order). The customer sees "Payment declined, order cancelled".

**Important:** compensation is a **new business action**, not a database rollback. A refund is a real transaction that appears on the customer's statement. Some things cannot be undone (an email already sent) -- so do those **last**.

## 22.3 Choreography vs Orchestration

```
 CHOREOGRAPHY (everyone listens to events)       ORCHESTRATION (one conductor)
 Order --OrderCreated--> Inventory               +-----------------------+
 Inventory --StockReserved--> Payment            |  Order Saga            |
 Payment --PaymentCompleted--> Order             |  Orchestrator          |
 Payment --PaymentFailed--> Inventory, Order     +-----------------------+
                                                   | cmd: Reserve   ^ reply
                                                   v                |
                                                 Inventory   Payment   Shipping
```

| | Choreography | Orchestration |
|---|---|---|
| Who knows the flow? | Nobody fully -- it is spread across services | The orchestrator, in one place |
| Easy for | 2-4 steps, simple flows | 5+ steps, branches, timeouts |
| Risk | Cyclic dependencies, "who reacts to what?" | Orchestrator becomes a god service if it holds business logic |
| Debugging | Need tracing to see the flow | Read the saga state table |
| Tools | Kafka + listeners | Custom state machine, Temporal, Camunda, Axon |

**Architect's default:** choreography for short flows; orchestration once the flow has more than ~4 steps or needs timeouts and human steps.

## 22.4 Orchestrator as a State Machine

```java
public enum SagaState { STARTED, STOCK_RESERVED, PAID, COMPLETED, COMPENSATING, CANCELLED }

@Entity
public class OrderSaga {
    @Id private Long orderId;
    @Enumerated(EnumType.STRING) private SagaState state;
    private Instant deadline;          // for timeouts
    @Version private long version;     // two replies at once must not both win
}

@Transactional
public void on(StockReserved evt) {
    OrderSaga saga = sagaRepo.findById(evt.orderId()).orElseThrow();
    if (saga.getState() != SagaState.STARTED) return;     // duplicate or late event: ignore
    saga.setState(SagaState.STOCK_RESERVED);
    outbox.send("payment-commands", new ChargePayment(evt.orderId(), evt.amount()));
}

@Transactional
public void on(PaymentFailed evt) {
    OrderSaga saga = sagaRepo.findById(evt.orderId()).orElseThrow();
    saga.setState(SagaState.COMPENSATING);
    outbox.send("inventory-commands", new ReleaseStock(evt.orderId()));
    outbox.send("order-commands",     new CancelOrder(evt.orderId(), "PAYMENT_FAILED"));
}

@Scheduled(fixedDelay = 30_000)
public void timeouts() {    // no reply from Payment for 5 minutes? treat as failure, compensate
    sagaRepo.findByStateInAndDeadlineBefore(List.of(SagaState.STOCK_RESERVED), Instant.now())
            .forEach(s -> on(new PaymentFailed(s.getOrderId(), "TIMEOUT")));
}
```

Key points: state is **persisted**, every step goes through the **outbox**, every handler is **idempotent**, and there is a **timeout** for every wait.

## 22.5 Problems Sagas Create (and the Fixes)

Sagas are **ACD**, not ACID -- there is **no isolation**. Other requests can see half-finished work.

| Problem | Example | Countermeasure |
|---|---|---|
| **Dirty read** | Report counts a PENDING order that will be cancelled | **Semantic lock:** a status field (`PENDING`) that others respect |
| **Lost update** | Saga cancels an order the user just edited | Version checks; reject commands on wrong state |
| **Compensation fails** | Refund API is down | Retry compensation forever (it must eventually succeed) + alert; it must be idempotent |
| **Cannot undo** | Email already sent | Order steps: **compensatable** steps first, the **pivot** (point of no return, e.g. charge card), then **retriable** steps that always succeed (ship, notify) |

**Remember:** Design the status values (`PENDING`, `CONFIRMED`, `CANCELLED`) as carefully as the happy path. They are your isolation.

---

# Part 23: Data Across Services -- Queries, Joins and Consistency

> **In one line:** Each service owns its data, so cross-service "joins" happen in code, in a read model built from events, or not at all. Choose based on how fresh the data must be.

## 23.1 The Four Ways to Get Another Service's Data

| Option | How | Freshness | Coupling | Use for |
|---|---|---|---|---|
| **API call** | Call the owner when you need it | Live | Runtime coupling (owner must be up) | Rare lookups, must-be-current data (balance) |
| **API composition** | A composer calls several services and merges | Live | Same, multiplied | Screens that show data from 2-3 services |
| **Local copy from events** | Subscribe to `CustomerUpdated`, keep a small local table | Seconds behind | Loose | Data you read often but which changes rarely (names, addresses, product titles) |
| **CQRS read model** | A dedicated service builds a query-optimised view from many event streams | Seconds behind | Loose | Search, dashboards, "my orders" with product + shipping info |

## 23.2 Local Copy Example

```java
// Order service keeps only what it needs from Customer service
@Entity @Table(name = "customer_snapshot")
class CustomerSnapshot { @Id Long customerId; String name; String tier; long version; }

@KafkaListener(topics = "customer-events", groupId = "order-service")
@Transactional
public void on(CustomerUpdated e) {
    customerSnapshots.findById(e.customerId())
        .filter(existing -> existing.version >= e.version())   // ignore old/duplicate events
        .ifPresentOrElse(x -> {}, () -> customerSnapshots.save(CustomerSnapshot.from(e)));
}
```

Now Order can show the customer's name and apply tier discounts **even if Customer service is down**.

## 23.3 CQRS Read Model in One Picture

```
  Order svc  --OrderPlaced/Shipped-->  \
  Payment svc --PaymentCaptured----->   >--> Order-History projector --> Elasticsearch / denormalised table
  Shipping svc --ParcelDelivered---->  /                                     |
                                                              GET /my-orders (fast, one query, no joins)
```

- The **write side** stays normalised and protects business rules.
- The **read side** is denormalised, built for one screen, and can be **rebuilt** from events at any time.
- The price: the read side is a little behind. The UI must cope ("Your order is being processed").

## 23.4 Living With Eventual Consistency

Eventual consistency is not a bug; it is a design decision. Make it invisible to the user:

- **Read your own writes:** after the user places an order, return the created order in the response and show it directly, instead of re-reading from the (lagging) read model.
- **Show the state honestly:** "Payment processing..." rather than pretending it is done.
- **Know the lag:** measure consumer lag and alert when it exceeds the business limit (e.g. 30 s).
- **Decide per data item:** account balance = strong consistency (owner's API). Product reviews count = eventual is fine.

## 23.5 Reporting and Analytics

Do **not** let a reporting tool connect to every service's database. Instead:
- Stream events (or CDC) into a **data warehouse/lake** (BigQuery, Snowflake, Redshift).
- Analysts join there freely. Services keep their schema freedom.

**Remember:** "Database per service" is about **who may write and who may depend on the schema** -- not about refusing to share data. Share data through APIs and events.

---

# Part 24: Resilience in Depth -- Stopping Failures From Spreading

> **In one line:** In a distributed system, something is always failing. Resilience means one slow or broken service degrades **one feature**, not the whole platform.

## 24.1 How a Cascading Failure Happens (Step by Step)

```
 1. Payment's DB gets slow: responses take 10 s instead of 100 ms.
 2. Order calls Payment with no timeout. Each request holds a Tomcat thread for 10 s.
 3. Order has 200 threads. At 50 req/s they are all busy in 4 seconds.
 4. Order now cannot answer ANY request - even "list my orders", which never calls Payment.
 5. Gateway calls Order, waits, its threads fill up too.
 6. The whole site is down because one database was slow.
```

Every pattern below breaks one link of this chain.

## 24.2 The Toolkit

| Pattern | Breaks which link | Simple picture |
|---|---|---|
| **Timeout** | Threads waiting forever (2) | "If the shop does not answer in 3 s, hang up" |
| **Retry with backoff + jitter** | Short glitches | "Try again in a moment, but not all at the same moment" |
| **Circuit breaker** | Hammering a sick service (1-2) | Electrical fuse: after many failures, stop calling for a while |
| **Bulkhead** | One dependency eating all threads (3-4) | Ship compartments: a leak floods one room, not the ship |
| **Fallback** | User sees an error | "Recommendations unavailable" -> show bestsellers instead |
| **Rate limiter / load shedding** | Overload | Club bouncer: when full, new people wait outside |

## 24.3 Retries -- Helpful and Dangerous

**Retry storm:** 3 layers each retry 3 times -> one user click can become 3 x 3 x 3 = **27** calls to the sick service, making it sicker.

Rules:
1. Retry only **idempotent** operations (or use idempotency keys).
2. Retry only **transient** errors: timeouts, 503, connection reset. Never 400, 401, 404, 422.
3. Use **exponential backoff + jitter** (random spread) so clients do not retry in sync.
4. Retry at **one** layer (usually the closest to the failing call), not at every layer.
5. Respect a **retry budget** (e.g. retries may add at most 10% extra traffic).

```yaml
resilience4j:
  retry:
    instances:
      inventory:
        maxAttempts: 3                      # 1 call + 2 retries
        waitDuration: 200ms
        enableExponentialBackoff: true
        exponentialBackoffMultiplier: 2
        enableRandomizedWait: true          # jitter
        retryExceptions: [java.io.IOException, java.util.concurrent.TimeoutException]
        ignoreExceptions: [com.shop.BusinessException]
```

## 24.4 Circuit Breaker -- The Three States With Numbers

```
            failure rate >= 50% over last 20 calls
   CLOSED -----------------------------------------> OPEN
   (normal: calls go through)                        (calls fail fast, no network call)
      ^                                                 |
      | test calls succeed                              | after 30 s
      |                                                 v
      +-------------------------------------------- HALF_OPEN
                  test calls fail -> back to OPEN    (allow 5 test calls)
```

```yaml
resilience4j:
  circuitbreaker:
    instances:
      payment:
        slidingWindowType: COUNT_BASED
        slidingWindowSize: 20
        minimumNumberOfCalls: 10            # do not judge on 2 calls
        failureRateThreshold: 50
        slowCallDurationThreshold: 2s       # slow calls count as failures too
        slowCallRateThreshold: 80
        waitDurationInOpenState: 30s
        permittedNumberOfCallsInHalfOpenState: 5
```

**Why it helps both sides:** the caller fails in microseconds (threads are free), and the sick service gets breathing room to recover.

## 24.5 Bulkhead -- Separate Thread Pools per Dependency

```java
@Bulkhead(name = "recommendations", type = Bulkhead.Type.THREADPOOL, fallbackMethod = "noRecs")
public CompletableFuture<List<Product>> recommendations(long userId) {
    return CompletableFuture.completedFuture(recsClient.forUser(userId));
}
private CompletableFuture<List<Product>> noRecs(long userId, Throwable t) {
    return CompletableFuture.completedFuture(catalog.bestsellers());   // degraded but useful
}
```

```yaml
resilience4j.thread-pool-bulkhead.instances.recommendations:
  maxThreadPoolSize: 10
  coreThreadPoolSize: 5
  queueCapacity: 20
```

Even if Recommendations hangs, at most 10 threads (+20 queued) are stuck. Checkout keeps its own threads.

## 24.6 Order of Decorators (Resilience4j)

With annotations, Resilience4j applies them in this order (outermost first):

```
 Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( your call ) ) ) ) )
```

- Retry is outside the circuit breaker: when the breaker is OPEN, the retry quickly sees `CallNotPermittedException`. Configure retry to **ignore** that exception, or you will retry against an open breaker.
- Each retry attempt counts as one call in the breaker's statistics.

## 24.7 Fallbacks -- Good and Bad

| Good fallback | Bad fallback |
|---|---|
| Cached/stale value with a "may be outdated" flag | Silently return an empty list for a payment status |
| Default content (bestsellers instead of personalised) | Pretend a payment succeeded |
| Queue the request and process later ("We will email you") | Call another slow service as fallback (doubles the problem) |
| Fail fast with a clear error for critical operations | Swallow the exception and log nothing |

**Remember:** A fallback must be **cheaper and more reliable** than the original call, and must never lie about money or security.

## 24.8 Load Shedding and Backpressure

When the system is overloaded, it is better to reject **some** requests quickly than to serve **all** requests slowly.
- Gateway rate limit per client/API key (`429 Too Many Requests` + `Retry-After`).
- Bounded queues everywhere; when full, reject. Unbounded queues turn overload into `OutOfMemoryError`.
- Prioritise: shed analytics and recommendations before checkout and login.
- Kafka is natural backpressure: consumers read at their own pace; lag grows, but nothing crashes.
