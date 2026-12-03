
# Chapter 19: Capacity Planning and Thread Pool Sizing

> **Why this chapter exists:** Chapters 9 and 16 gave the rule-of-thumb formulas. In production, pool sizes are not guessed - they are *derived* from traffic, latency and downstream limits, then *verified* with load tests and metrics. This chapter shows the math an architect is expected to do on a whiteboard.

## 19.1 Little's Law - The One Formula You Must Know

Little's Law holds for any stable system (arrival rate == departure rate over the long run), regardless of arrival distribution:

```
L = lambda x W

L      = average number of requests IN the system (in flight = threads busy)
lambda = average arrival rate (requests per second)
W      = average time a request spends in the system (seconds)
```

For a thread-per-request server, `L` is literally "how many threads are busy at the same time".

```
Worked example 1 -- How many Tomcat threads do I need?
------------------------------------------------------
Peak traffic          : 1,200 req/s per instance
Average latency (p50) : 80 ms
p99 latency           : 400 ms

Average concurrency   L = 1200 x 0.080 = 96 busy threads
Concurrency at p99    L = 1200 x 0.400 = 480 (if latency degrades for everyone)

Interpretation:
  - 200 threads (Tomcat default) covers steady state with ~2x headroom.
  - If a downstream slows down so every request takes 400 ms, you need 480
    threads -> requests queue in Tomcat's accept backlog -> latency explodes.
  - Adding threads is NOT the fix. The fix is a timeout + bulkhead so a slow
    dependency cannot push W up for every request (see Chapter 20).
```

> **Architect's Note:** Little's Law is the fastest way to sanity-check any thread, connection or queue size in a design review. If someone proposes `maxPoolSize=500` for a service doing 100 req/s at 50 ms, the math says ~5 threads are busy on average - 500 is masking a latency or leak problem, not solving a capacity one.

### Little's Law applied to every resource

The same law applies to *every* bounded resource on the request path. Each one must be sized for its own `lambda x W`:

| Resource | lambda (rate) | W (hold time) | L (required size) |
|---|---|---|---|
| Tomcat worker threads | 1,200 req/s | 80 ms total request time | ~96 |
| HikariCP connections | 1,200 req/s x 2 queries | 6 ms per query + 4 ms tx overhead | 1,200 x 2 x 0.010 = ~24 |
| HTTP client connections to Payment API | 300 req/s | 120 ms | ~36 |
| Kafka consumer threads | 5,000 msg/s | 4 ms per msg | ~20 (bounded by partitions) |

```
Key observation:
  Threads (96) >> DB connections (24).
  That is NORMAL -- a request holds a connection for only part of its life.
  It is also why "pool size = DB pool size" is usually wrong in both directions.
```

## 19.2 CPU-Bound vs IO-Bound Sizing - The Full Formula

Brian Goetz's formula (Java Concurrency in Practice) generalizes the `cores x (1 + W/C)` rule seen in Chapter 16:

```
N_threads = N_cpu x U_cpu x (1 + W / C)

N_cpu = cores available to the JVM (Runtime.availableProcessors(), cgroup aware)
U_cpu = target CPU utilization (0.0 - 1.0), e.g. 0.7 to leave room for GC/JIT
W/C   = ratio of wait time to compute time per task
```

```
Worked example 2 -- Report enrichment pool (IO heavy)
-----------------------------------------------------
Container: 4 vCPU (cgroup limit)
Per task : 15 ms CPU (JSON mapping), 135 ms waiting (2 REST calls)
Target CPU utilization for this pool: 50% (the rest belongs to Tomcat + GC)

N = 4 x 0.5 x (1 + 135/15) = 4 x 0.5 x 10 = 20 threads

Worked example 3 -- Image thumbnail pool (CPU heavy)
----------------------------------------------------
Per task : 40 ms CPU, 2 ms wait
N = 4 x 0.9 x (1 + 2/40) = 3.78 -> 4 threads (== cores)

Throughput ceiling of the CPU pool = threads / service time
  = 4 / 0.042 s = ~95 thumbnails/s per instance.
If the business needs 300/s -> you need ~4 instances, not 12 threads.
```

> **Production Insight:** The formula gives you the *starting point*. Measure `W` and `C` with real tracing data (span durations vs CPU time from JFR), not developer estimates. Engineers routinely underestimate wait time by 3-5x because they test against local mocks.

### The container CPU trap

```
JDK 10+ (and 8u191+) read cgroup CPU limits:
  resources.limits.cpu: "2"   -> availableProcessors() = 2

Consequences most teams miss:
  - ForkJoinPool.commonPool() parallelism = availableProcessors() - 1 = 1
  - With parallelism <= 1, CompletableFuture.supplyAsync(task) WITHOUT an executor
    does not use the common pool at all -- it creates a NEW THREAD PER TASK
    (CompletableFuture.ThreadPerTaskExecutor). Unbounded thread creation in a
    small container is a classic surprise.
  - GC thread counts and JIT compiler threads are derived from the same number.

Override when necessary:
  -XX:ActiveProcessorCount=4
  -Djava.util.concurrent.ForkJoinPool.common.parallelism=8
```

## 19.3 Queue Sizing - Queues Are Latency, Not Capacity

A queue does not add throughput. It converts overload into waiting time.

```
Queueing delay ~= queue_length / throughput

Pool: 20 threads, each task 100 ms -> throughput = 200 tasks/s
Queue capacity 10,000:
  A full queue means the LAST task waits 10,000 / 200 = 50 seconds.
  Your caller timed out after 2 seconds -> 48 seconds of wasted work per task.

Right-size the queue from the latency budget:
  max_queue = throughput x acceptable_queue_wait
            = 200 tasks/s x 0.5 s = 100 tasks
```

> **Architect's Note:** A queue that is bigger than `throughput x caller_timeout` is a *work amplifier*: under overload it guarantees you will spend CPU on requests whose callers have already given up. Size the queue from the deadline, and reject early (Chapter 20) instead.

### Utilization vs latency - why 100% busy is a bad target

For a simple M/M/1-style approximation, waiting time grows as `rho / (1 - rho)` where `rho` is utilization:

| Utilization (rho) | Relative queueing delay | What users feel |
|---|---|---|
| 50% | 1x | Snappy |
| 70% | 2.3x | Fine |
| 80% | 4x | p99 starts to drift |
| 90% | 9x | Visible latency spikes |
| 95% | 19x | Timeouts begin |
| 99% | 99x | Effectively down |

```
Design rule: plan for 60-75% utilization of every bounded resource at peak.
The remaining headroom absorbs bursts, GC pauses, and a slow dependency.
```

## 19.4 The ThreadPoolExecutor Sizing Gotcha (core vs max vs queue)

Recall the dispatch order from Chapter 9: **core -> queue -> max -> reject**. Threads beyond `corePoolSize` are created only when the queue is *full*.

```java
// Looks like "scale from 10 to 100 threads under load". It is NOT.
new ThreadPoolExecutor(10, 100, 60, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(10_000));
// The pool stays at 10 threads until 10,000 tasks are queued.
// Under a moderate burst, latency rises while 90 threads are never created.
```

Production options:

| Goal | Configuration |
|---|---|
| Fixed, predictable pool | `core == max`, small bounded queue sized from latency budget |
| Grow threads before queueing | `core == max` + `allowCoreThreadTimeOut(true)` (threads shrink when idle) |
| Hand-off, no queue (burst = threads) | `SynchronousQueue` + bounded `max` + explicit rejection handling |
| Spring `ThreadPoolTaskExecutor` | Same semantics: `queueCapacity` > 0 means `maxPoolSize` only kicks in when the queue is full |

```java
@Bean(destroyMethod = "shutdown")
public ThreadPoolExecutor enrichmentPool(MeterRegistry registry) {
    int size = 20; // derived in worked example 2
    ThreadPoolExecutor pool = new ThreadPoolExecutor(
            size, size, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100),                // = throughput x 0.5 s
            Thread.ofPlatform().name("enrich-", 0).factory(), // Java 21 naming
            new ThreadPoolExecutor.AbortPolicy());        // fail fast, caller decides
    pool.allowCoreThreadTimeOut(true);                    // shrink when idle
    return pool;
}
```

## 19.5 End-to-End Capacity Worksheet

Use this template in design documents. Every number must be justified.

```
Service: order-api            Instances: 6 (min) / 12 (max HPA)
-------------------------------------------------------------------
Peak RPS (total)           : 6,000     -> per instance @6 pods: 1,000
Latency budget (p99)       : 300 ms    (SLO from API gateway)
Measured p50 / p99         : 60 / 220 ms

Tomcat threads             : L = 1000 x 0.22 = 220 -> max-threads 300
Tomcat accept-count        : 100 (short -- we prefer 503s over long waits)

HikariCP (per instance)    : 1000 req/s x 1.5 queries x 8 ms = 12 -> pool 20
DB side check              : 12 instances x 20 = 240 connections
                             Postgres max_connections = 300 -> OK (with PgBouncer
                             we could go higher; without it, this is the ceiling)

Downstream: pricing-svc    : 400 req/s x 90 ms = 36 -> bulkhead 50, timeout 250 ms
Downstream: inventory-svc  : 600 req/s x 40 ms = 24 -> bulkhead 35, timeout 150 ms

Async pool (notifications) : 200 tasks/s x 120 ms = 24 -> 30 threads, queue 60
                             Rejection -> publish to Kafka retry topic

Headroom at peak           : ~70% utilization on every pool  [Y]
Failure mode check         : pricing at 10x latency -> its bulkhead saturates,
                             orders still served with cached price  [Y]
```

> **Architect's Note:** Always compute the *fleet-wide* total for shared backends. 12 pods x 20 connections looks harmless per pod but becomes 240 connections on one database. Autoscaling the application tier can take the database down - capacity planning must include the HPA max replica count, not the typical count.

---

# Chapter 20: Resilience Patterns: Bulkheads, Backpressure, Timeouts and Cancellation

## 20.1 Bulkheads - Isolating Failure Per Downstream

A ship's bulkhead keeps one flooded compartment from sinking the ship. In a service, a bulkhead keeps one slow dependency from consuming every thread.

```
WITHOUT bulkheads (one shared pool of 200 Tomcat threads)
---------------------------------------------------------
  requests --> [ 200 threads ] --> pricing-svc  (now 10 s latency!)
                               --> inventory-svc (healthy)
                               --> user-svc      (healthy)

  After ~2 seconds: all 200 threads are stuck waiting on pricing-svc.
  Health checks, inventory calls, user calls -> ALL time out.
  One bad dependency = total outage.

WITH bulkheads (per-dependency concurrency limits)
--------------------------------------------------
  requests --> [ Tomcat 200 ] --+--> [pricing   max 50] --> pricing-svc  (slow)
                                +--> [inventory max 35] --> inventory-svc
                                +--> [user      max 30] --> user-svc

  pricing bulkhead fills (50) -> further pricing calls rejected in < 1 ms
  -> fallback (cached price) -> the other 150 threads keep serving traffic.
```

### Two kinds of bulkhead

| Type | Mechanism | Caller thread | Best for |
|---|---|---|---|
| **Semaphore bulkhead** | Counts concurrent calls; rejects when limit reached | Runs on the caller's thread | Synchronous MVC code, virtual threads |
| **Thread-pool bulkhead** | Dedicated `ThreadPoolExecutor` per dependency | Hands work off to the pool | Async composition, need hard timeout via separate thread |

### Resilience4j configuration (Spring Boot 3)

```yaml
resilience4j:
  bulkhead:
    instances:
      pricing:
        max-concurrent-calls: 50
        max-wait-duration: 0ms          # do not queue -- reject immediately
  thread-pool-bulkhead:
    instances:
      inventory:
        core-thread-pool-size: 20
        max-thread-pool-size: 35
        queue-capacity: 10
  timelimiter:
    instances:
      inventory:
        timeout-duration: 150ms
        cancel-running-future: true
```

```java
@Service
@RequiredArgsConstructor
public class PricingClient {

    private final RestClient restClient;
    private final PriceCache priceCache;

    @Bulkhead(name = "pricing", fallbackMethod = "cachedPrice")
    @CircuitBreaker(name = "pricing", fallbackMethod = "cachedPrice")
    public Price currentPrice(String sku) {
        return restClient.get().uri("/prices/{sku}", sku)
                .retrieve().body(Price.class);
    }

    private Price cachedPrice(String sku, Throwable t) {
        // BulkheadFullException, CallNotPermittedException, timeouts...
        return priceCache.lastKnown(sku).orElseThrow(() -> new PriceUnavailable(sku, t));
    }
}
```

> **Architect's Note:** A bulkhead without a timeout only delays the outage - once the 50 permits are held by calls that never return, the dependency is effectively isolated forever. Bulkhead + timeout + circuit breaker work as a unit: the timeout returns permits, the breaker stops you from refilling the bulkhead with doomed calls.

### Sizing a bulkhead

```
bulkhead_size = peak_rate_to_dependency x timeout   (worst case, Little's Law)
             = 400 req/s x 0.25 s = 100   (absolute upper bound)

Pick between "normal" L (400 x 0.09 = 36) and the worst-case bound (100).
50 means: we tolerate ~1.4x normal concurrency before shedding.
```

## 20.2 Backpressure - Saying "No" Early

Backpressure is any mechanism by which a slow consumer slows down (or rejects) a fast producer. Without it, overload turns into memory growth, then GC thrash, then OOM.

```
Backpressure options, from best to worst:
-----------------------------------------
1. Bounded admission at the edge   -> 429/503 with Retry-After (cheap, explicit)
2. Bounded queue + reject          -> caller gets an exception instantly
3. CallerRunsPolicy                -> producer slows down by doing the work itself
4. Blocking put() on full queue    -> producer thread stalls (dangerous on request threads)
5. Unbounded queue                 -> no backpressure; OOM is your rate limiter
```

### Choosing a rejection policy deliberately

| Policy | What it really does | Safe when | Dangerous when |
|---|---|---|---|
| `AbortPolicy` | Throws `RejectedExecutionException` | Caller can fail fast / fallback | Exception is swallowed by `@Async void` methods |
| `CallerRunsPolicy` | Runs task on submitting thread | Producer is a batch/consumer loop that *should* slow down | Producer is a Tomcat or Kafka-poll thread: request latency spikes, `max.poll.interval.ms` exceeded, rebalance storm |
| `DiscardPolicy` | Silently drops | Metrics/telemetry sampling | Any business data |
| `DiscardOldestPolicy` | Drops head of queue | "Latest value wins" (price ticks, cache refresh) | Ordered or must-process work |
| Custom: spill to durable queue | Publishes to Kafka/SQS for later | Work must not be lost | Durable queue is the same failing dependency |

> **Production Insight:** `CallerRunsPolicy` is often recommended as "natural backpressure", and Chapter 9 marks it as the default choice. Treat that as a starting point, not a rule. When the caller is a Tomcat thread, CallerRuns converts a full async pool into slow HTTP responses for *unrelated* endpoints; when the caller is a Kafka listener, it can push poll intervals past `max.poll.interval.ms` and trigger a consumer group rebalance - which makes the backlog worse. Pick the policy based on *who the caller is*.

### Load shedding at the edge with a semaphore

```java
@Component
public class AdmissionControlFilter extends OncePerRequestFilter {

    // Sized from Little's Law: ~1.3x normal concurrency for this instance
    private final Semaphore permits = new Semaphore(260);

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {
        if (!permits.tryAcquire()) {
            res.setStatus(503);
            res.setHeader("Retry-After", "1");
            return;                       // shed in microseconds, no thread held
        }
        try {
            chain.doFilter(req, res);
        } finally {
            permits.release();
        }
    }
}
```

### Backpressure in Kafka consumers

```
Kafka gives you pull-based backpressure for free -- if you do NOT break it.

  poll() -> process batch -> commit -> poll()

Breaking it:
  poll() -> hand records to an async pool -> poll() immediately
  -> the pool's unbounded queue absorbs millions of records -> OOM
  -> offsets committed before processing -> data loss on crash

Keeping it:
  - Process on the listener thread (concurrency <= partition count), OR
  - Hand off to a bounded pool and pause() the container/partitions when the
    pool is saturated; resume() when it drains (Spring Kafka supports
    pausing listener containers and partitions).
  - Tune max.poll.records so (records x per-record time) << max.poll.interval.ms
```

## 20.3 Timeouts and Deadline Propagation

**Every blocking call must have a timeout.** Defaults are frequently infinite or very long:

| Client / Resource | Dangerous default | Set explicitly |
|---|---|---|
| `HttpURLConnection` / `RestTemplate` (simple factory) | Connect/read: infinite (0) | Connect 1-2 s, read = per-endpoint budget |
| JDK `HttpClient` | No request timeout | `HttpClient.newBuilder().connectTimeout(...)`, `HttpRequest.newBuilder().timeout(...)` |
| Spring `RestClient` / `WebClient` | Depends on underlying client | Configure request factory / connector timeouts |
| HikariCP `connectionTimeout` | 30 s | 1-3 s (fail fast when pool exhausted) |
| JDBC statement | No query timeout | `@Transactional(timeout = 5)` or `spring.jpa.properties.jakarta.persistence.query.timeout` |
| `Future.get()` / `join()` | Waits forever | `get(timeout, unit)`, `orTimeout(...)` |
| `Lock.lock()`, `BlockingQueue.put()` | Waits forever | `tryLock(timeout)`, `offer(e, timeout)` |
| Redis (Lettuce) | 60 s command timeout | Tens to hundreds of ms |

### Deadline propagation - timeouts must shrink as you go deeper

```
Client timeout: 2,000 ms
  |
  v
order-api (spent 50 ms) -- remaining budget 1,950 ms
  |-- pricing-svc   (its own timeout: 5,000 ms!)   <- WRONG: outlives the caller
  |-- inventory-svc (timeout: min(remaining, 300 ms))  <- RIGHT
```

Pattern: carry an absolute deadline in the request context and derive every downstream timeout from it.

```java
public record Deadline(Instant at) {

    public static Deadline after(Duration budget) {
        return new Deadline(Instant.now().plus(budget));
    }

    public Duration remaining() {
        Duration left = Duration.between(Instant.now(), at);
        if (left.isNegative() || left.isZero()) {
            throw new DeadlineExceededException("deadline passed at " + at);
        }
        return left;
    }

    /** Never wait longer than the per-call cap OR the remaining end-to-end budget. */
    public Duration cap(Duration perCallMax) {
        Duration left = remaining();
        return left.compareTo(perCallMax) < 0 ? left : perCallMax;
    }
}

// Usage inside a service
Duration t = deadline.cap(Duration.ofMillis(300));
HttpRequest req = HttpRequest.newBuilder(uri).timeout(t).GET().build();
// Propagate to the next hop so it can do the same (header name is a team convention)
// e.g. "X-Request-Deadline: 2026-12-02T10:15:30.120Z"
```

> **Architect's Note:** Retries multiply load *and* time. Three retries with a 1 s timeout under a 2 s caller budget means the last two attempts are pure waste. Retry budgets must be computed against the remaining deadline, use jittered backoff, and be disabled for non-idempotent operations unless an idempotency key is present (Chapter 25).

## 20.4 Cancellation - The Part Everyone Gets Wrong

Java cancellation is **cooperative**. Nothing can forcibly stop a running thread; you can only *ask* it via interruption, and the code must check.

### What interruption actually does

| Thread is currently... | Effect of `thread.interrupt()` |
|---|---|
| In `sleep`, `wait`, `join`, `BlockingQueue.take/poll(timeout)`, `lockInterruptibly`, `Future.get` | Throws `InterruptedException`, clears the flag |
| Blocked on an `InterruptibleChannel` (NIO) | Channel is closed, `ClosedByInterruptException` |
| Blocked in classic `java.net.Socket` read (`SocketInputStream`) | **Nothing** - only the socket timeout or closing the socket unblocks it |
| Blocked entering `synchronized` | **Nothing** - the thread stays `BLOCKED` |
| Running CPU-bound code | **Nothing** - unless the code checks `Thread.currentThread().isInterrupted()` |
| JDBC call in progress | Driver-dependent; usually nothing. Use `Statement.cancel()` / query timeout |

> **Production Insight:** On JDK 21+ when running on a *virtual thread*, the classic `java.net.Socket` APIs are implemented on top of NIO and *are* interruptible. On platform threads they are not. This is one of several subtle behavioural differences you should regression-test when switching thread types.

### `Future.cancel(true)` vs `CompletableFuture.cancel(true)`

```java
// 1. FutureTask (what ExecutorService.submit returns)
Future<Report> f = pool.submit(() -> buildReport());
f.cancel(true);
// -> marks the future cancelled AND interrupts the worker thread if running.
// -> the task stops ONLY if buildReport() reacts to interruption.

// 2. CompletableFuture
CompletableFuture<Report> cf = CompletableFuture.supplyAsync(() -> buildReport(), pool);
cf.cancel(true);
// -> completes cf exceptionally with CancellationException.
// -> mayInterruptIfRunning is IGNORED: the worker thread is NOT interrupted.
// -> buildReport() keeps running to completion, consuming a pool thread.
```

### `orTimeout` does not stop the work

```java
CompletableFuture<Quote> quote = CompletableFuture
        .supplyAsync(() -> slowQuoteService.fetch(id), ioPool)  // takes 30 s
        .orTimeout(500, TimeUnit.MILLISECONDS);
// After 500 ms: quote completes exceptionally with TimeoutException.
// The ioPool thread is STILL blocked in fetch() for the remaining 29.5 s.
// Under load: every request leaves a zombie task -> ioPool saturates -> outage,
// even though every caller "timed out correctly".
```

```
Request timeline under load (pool size 20, 40 req/s, downstream hung):

t=0.0s  20 threads busy (hung), callers get TimeoutException at 0.5 s
t=0.5s  new requests queue behind 20 zombie tasks
t=1.0s  queue full -> RejectedExecutionException for everyone
        Root cause looks like "pool too small". It is actually "timeouts that
        do not release resources".
```

**Fix: bound the underlying operation, not just the future.**

```java
// Option A: timeout at the IO layer (the only thing that truly frees the thread)
HttpRequest req = HttpRequest.newBuilder(uri)
        .timeout(Duration.ofMillis(450))      // socket-level request timeout
        .build();
CompletableFuture<Quote> quote = httpClient
        .sendAsync(req, BodyHandlers.ofString())   // async, no pool thread blocked
        .thenApply(this::parseQuote)
        .orTimeout(500, TimeUnit.MILLISECONDS);    // belt and braces

// Option B: submit as FutureTask so cancellation interrupts the worker
Future<Quote> f = ioPool.submit(() -> slowQuoteService.fetch(id));
try {
    return f.get(500, TimeUnit.MILLISECONDS);
} catch (TimeoutException e) {
    f.cancel(true);       // interrupts the worker -- effective ONLY if fetch()
    throw e;              // is interruptible (NIO, sleep, lockInterruptibly...)
}
```

### Interrupt discipline - rules for library and service code

```
1. Never swallow InterruptedException. Either rethrow it, or restore the flag
   (Thread.currentThread().interrupt()) and exit promptly.
2. Long CPU loops: check Thread.currentThread().isInterrupted() every N iterations.
3. Use interruptible primitives: lockInterruptibly(), poll(timeout), take().
4. Do not catch Exception around blocking calls without re-checking interruption
   (catch (Exception e) also catches InterruptedException and loses it).
5. Pool shutdown relies on this: shutdownNow() == "interrupt every worker".
   Code that ignores interrupts makes graceful shutdown impossible (Chapter 23).
6. Do not reuse interrupted state for business logic ("interrupt means retry").
   Interruption means "stop what you are doing", nothing else.
```

```java
// CPU-bound task that honours cancellation
public long scoreAll(List<Candidate> candidates) {
    long total = 0;
    for (int i = 0; i < candidates.size(); i++) {
        if ((i & 0x3FF) == 0 && Thread.currentThread().isInterrupted()) {  // every 1024
            throw new CancellationException("scoring cancelled at " + i);
        }
        total += score(candidates.get(i));
    }
    return total;
}
```

## 20.5 Fan-Out Patterns With Correct Failure Semantics

`allOf(...).join()` waits for *all* futures even if one has already failed. For request/response fan-out you usually want **fail-fast + cancel siblings** (structured concurrency gives this for free - Chapter 22). With `CompletableFuture`:

```java
public <T> CompletableFuture<List<T>> allOrFailFast(List<CompletableFuture<T>> futures) {
    CompletableFuture<List<T>> result = new CompletableFuture<>();
    // Any failure completes the aggregate immediately
    futures.forEach(f -> f.whenComplete((v, ex) -> {
        if (ex != null) result.completeExceptionally(ex);
    }));
    CompletableFuture.allOf(futures.toArray(CompletableFuture[]::new))
            .thenRun(() -> result.complete(futures.stream().map(CompletableFuture::join).toList()));
    // If the aggregate fails or times out, cancel the rest (marks them done;
    // remember: does not interrupt the underlying work -- use IO timeouts too)
    result.whenComplete((v, ex) -> {
        if (ex != null) futures.forEach(f -> f.cancel(true));
    });
    return result;
}
```

| Fan-out need | Tool |
|---|---|
| All results required, fail fast | `allOrFailFast` helper above, or `StructuredTaskScope` (preview) |
| Best effort, partial results OK | `completeOnTimeout(fallback)` per future + `allOf` |
| First successful answer (hedged request) | `anyOf` + cancel losers; or structured "any successful" joiner |
| Large N (100s of calls) | Bounded concurrency: `Semaphore` or pool sized for the downstream, never "one future per item" on an unbounded executor |

> **Architect's Note:** Hedged requests (send a duplicate after the p95 latency elapses, take whichever returns first) are a powerful tail-latency tool - but they add load exactly when a dependency is struggling. Cap hedging to a small percentage of traffic and only for idempotent reads.

---

# Chapter 21: Context Propagation Across Threads

## 21.1 The Problem

Most cross-cutting infrastructure stores per-request state in `ThreadLocal`s:

| Concern | Stored in | Set by |
|---|---|---|
| Log correlation (`traceId`, `userId`) | SLF4J `MDC` (ThreadLocal map) | Logging filter, Micrometer Tracing |
| Authentication | `SecurityContextHolder` (ThreadLocal strategy by default) | Spring Security filter chain |
| Transactions | `TransactionSynchronizationManager` (ThreadLocals) | `@Transactional` proxy |
| Tracing spans | Micrometer Tracing / OpenTelemetry context | Instrumentation |
| Locale, tenant, request attributes | `LocaleContextHolder`, `RequestContextHolder`, custom | Spring MVC / your filters |

The moment work hops to another thread (`@Async`, `CompletableFuture`, executor, Kafka listener, scheduler), **all of this disappears**:

```
http-nio-8080-exec-7                     async-3
---------------------                    -------
MDC{traceId=ab12, user=42}               MDC{}                 <- logs lose traceId
SecurityContext(user=42)   --submit-->   SecurityContext(empty) <- AccessDenied / NPE
Transaction(tx#981)                      no transaction        <- by design (see 21.4)
```

## 21.2 TaskDecorator - The Spring Way

`ThreadPoolTaskExecutor.setTaskDecorator(...)` wraps every submitted `Runnable`. Capture on the submitting thread, restore on the worker, **always clean up**.

```java
public class ContextCopyingDecorator implements TaskDecorator {

    @Override
    public Runnable decorate(Runnable task) {
        // --- runs on the SUBMITTING thread ---
        Map<String, String> mdc = MDC.getCopyOfContextMap();
        SecurityContext security = SecurityContextHolder.getContext();

        return () -> {
            // --- runs on the WORKER thread ---
            Map<String, String> previousMdc = MDC.getCopyOfContextMap();
            try {
                if (mdc != null) MDC.setContextMap(mdc); else MDC.clear();
                SecurityContextHolder.setContext(security);
                task.run();
            } finally {
                // restore, never leak into the next task on this pooled thread
                if (previousMdc != null) MDC.setContextMap(previousMdc); else MDC.clear();
                SecurityContextHolder.clearContext();
            }
        };
    }
}

@Bean
public ThreadPoolTaskExecutor notificationExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(30);
    ex.setMaxPoolSize(30);
    ex.setQueueCapacity(60);
    ex.setThreadNamePrefix("notify-");
    ex.setTaskDecorator(new ContextCopyingDecorator());
    return ex;
}
```

> **Architect's Note:** Restoring in `finally` matters more than copying. A decorator that copies but never clears turns a missing-context bug into a *wrong-context* bug - user 42's identity or tenant can leak into user 77's task on a reused thread. That is a security incident, not a logging glitch.

## 21.3 Micrometer Context Propagation (Spring Boot 3)

Spring Boot 3 ships the Micrometer **Context Propagation** library, which provides a generic registry of `ThreadLocalAccessor`s (MDC-via-tracing, observation/span, Reactor context, and any custom accessor you register). Spring Framework 6.1 adds `ContextPropagatingTaskDecorator`, which uses it:

```java
@Bean
public ThreadPoolTaskExecutor reportExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    // ... sizing ...
    ex.setTaskDecorator(new ContextPropagatingTaskDecorator()); // Spring 6.1+
    return ex;
}

// For plain JDK executors / CompletableFuture
ExecutorService traced = ContextExecutorService.wrap(
        Executors.newFixedThreadPool(16),
        ContextSnapshot::captureAll);     // io.micrometer.context (API varies by version)
```

```java
// Registering your own ThreadLocal so it rides along automatically
public class TenantAccessor implements ThreadLocalAccessor<String> {
    public static final String KEY = "tenant";
    @Override public Object key()          { return KEY; }
    @Override public String getValue()     { return TenantContext.get(); }
    @Override public void setValue(String v) { TenantContext.set(v); }
    @Override public void setValue()       { TenantContext.clear(); } // reset path
}
// ContextRegistry.getInstance().registerThreadLocalAccessor(new TenantAccessor());
```

> **Production Insight:** Check the exact Context Propagation library version on your classpath before copying snippets - method names on `ContextSnapshot`/`ContextSnapshotFactory` changed across 1.0.x -> 1.1.x. The concept (capture registered accessors, restore in a scope, clear on exit) is stable.

## 21.4 Spring Security Across Threads

| Option | How | Verdict |
|---|---|---|
| `DelegatingSecurityContextAsyncTaskExecutor` / `DelegatingSecurityContextExecutorService` | Wraps the executor, copies context per task | **Preferred** - explicit and pool-safe |
| Custom `TaskDecorator` (above) | Copies + clears | Good when you already decorate for MDC |
| `SecurityContextHolder.MODE_INHERITABLETHREADLOCAL` | Child threads inherit at *creation* time | **Avoid with pools** - threads are created once, then reused for other users |

```java
@Bean
public Executor securedAsyncExecutor(ThreadPoolTaskExecutor delegate) {
    return new DelegatingSecurityContextAsyncTaskExecutor(delegate);
}
```

### Transactions do NOT propagate - and must not

```
@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    auditService.recordAsync(o);    // @Async -> different thread
}
```

* The async method runs **outside** the caller's transaction (it gets its own, or none).
* It may execute **before the caller commits** - it can read stale data or fail on FK constraints.
* If the caller rolls back, the async side effect has already happened.

**Fix:** publish an event and react **after commit**:

```java
@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    events.publishEvent(new OrderPlaced(o.getId()));
}

@Async("notificationExecutor")
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
public void onOrderPlaced(OrderPlaced e) { notifier.send(e.orderId()); }
```

> **Architect's Note:** `AFTER_COMMIT` + `@Async` is still *at-most-once*: if the JVM dies between commit and the async task, the notification is lost. If the side effect is business-critical, use the **transactional outbox** pattern (write the event in the same DB transaction, relay it asynchronously).

## 21.5 ThreadLocal vs InheritableThreadLocal vs ScopedValue

| Aspect | `ThreadLocal` | `InheritableThreadLocal` | `ScopedValue` |
|---|---|---|---|
| Status | Stable | Stable | Preview JDK 21-24; **final in JDK 25** (JEP 506) |
| Mutability | Mutable (`set` anytime) | Mutable | Immutable binding for a bounded scope |
| Lifetime | Until `remove()` or thread death | Same, copied at thread creation | Ends automatically when the scope exits |
| Leak risk in pools | High (forget `remove()`) | High + cross-user leak | None by construction |
| Inheritance | No | Copied to child threads at creation | Inherited by `StructuredTaskScope` forks |
| Cost with 1M virtual threads | One map entry per thread that set it | Copying cost per child | Cheap, shared binding |

```java
// JDK 25 (final). On JDK 21-24 this is preview and needs --enable-preview.
public final class RequestScope {
    public static final ScopedValue<String> TENANT = ScopedValue.newInstance();
}

// Bind for the duration of the request
ScopedValue.where(RequestScope.TENANT, tenantId)
           .run(() -> orderService.handle(request));

// Anywhere below in the call stack (same thread or structured child)
String tenant = RequestScope.TENANT.get();   // NoSuchElementException if unbound
```

> **Architect's Note:** Do not mass-migrate `ThreadLocal` to `ScopedValue` because "virtual threads". `ThreadLocal` works on virtual threads; the problem is *large or numerous* thread-locals (caches, buffers) multiplied by millions of threads. Remove thread-local *caching* first (e.g., `ThreadLocal<SimpleDateFormat>` -> `DateTimeFormatter`), keep context ThreadLocals where frameworks require them, and adopt `ScopedValue` for new code on a JDK where it is final.

---

# Chapter 22: Virtual Threads and Structured Concurrency in Production

Chapter 16.5 introduced the mount/unmount model. This chapter is about operating virtual threads safely at scale.

## 22.1 The Mental Model Shift

```
Platform threads:  threads are SCARCE  -> pool them, size them, queue work.
Virtual threads :  threads are CHEAP   -> never pool them; limit the
                                          RESOURCES they touch instead.

The bottleneck does not disappear -- it moves:
  before: 200 Tomcat threads
  after : 10,000 concurrent virtual threads -> 20 Hikari connections
          -> 9,980 virtual threads parked waiting for a connection
          -> connectionTimeout (30 s default) -> mass SQLTransientConnectionException
```

> **Architect's Note:** Virtual threads remove the *thread* limit, which was silently acting as your concurrency limiter for every downstream. After migrating, you must re-introduce explicit limits (semaphores, bulkheads, connection pools with short `connectionTimeout`) at each scarce resource. Teams that skip this step usually discover it as a database or partner-API outage.

## 22.2 Limiting Concurrency With Semaphores (Not Pools)

```java
@Component
public class PartnerApiClient {

    // Partner contract: max 50 concurrent calls from our whole service instance
    private final Semaphore permits = new Semaphore(50);
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(1)).build();

    public PartnerResponse call(PartnerRequest r) throws InterruptedException {
        if (!permits.tryAcquire(200, TimeUnit.MILLISECONDS)) {   // bounded wait
            throw new BulkheadFullException("partner-api");
        }
        try {
            HttpRequest req = HttpRequest.newBuilder(r.uri())
                    .timeout(Duration.ofMillis(800)).GET().build();
            return parse(http.send(req, BodyHandlers.ofString()));
        } catch (IOException e) {
            throw new PartnerUnavailable(e);
        } finally {
            permits.release();
        }
    }
}
```

A semaphore on a virtual thread parks cheaply (it is built on AQS / `LockSupport.park`), so waiting is not a resource problem - unbounded waiting is a latency problem, hence `tryAcquire` with a timeout.

## 22.3 Pinning - What It Is, Where It Still Happens

A virtual thread is **pinned** when it cannot unmount from its carrier while blocked, so it blocks the carrier (a platform thread from a small `ForkJoinPool`, default parallelism = cores).

| Cause | JDK 21-23 | JDK 24+ (JEP 491) |
|---|---|---|
| Blocking inside `synchronized` block/method | **Pins** | Fixed - virtual thread unmounts |
| `Object.wait()` inside `synchronized` | Pins (carrier compensated temporarily) | Fixed |
| Native method / JNI / foreign function frame on the stack | Pins | Still pins |
| Blocking in a class static initializer | Pins | Still can pin (edge case) |
| `ReentrantLock`, `Semaphore`, j.u.c. queues | Does not pin | Does not pin |

```
What pinning looks like in production (JDK 21, 8 cores -> 8 carriers):
  8 virtual threads enter a synchronized method that does a JDBC call
  -> all 8 carriers pinned for the duration of the query
  -> every other virtual thread in the JVM (thousands) waits for a carrier
  -> throughput collapses to 8 concurrent requests; CPU is near 0%
```

Detecting pinning:

```bash
# JFR event (enabled in default profile; threshold 20 ms by default)
jcmd <pid> JFR.start name=pin settings=profile duration=120s filename=pin.jfr
jfr print --events jdk.VirtualThreadPinned pin.jfr

# JDK 21-23 only (system property removed in JDK 24 together with the fix):
-Djdk.tracePinnedThreads=full     # prints stack traces when a pinned thread blocks
```

Common pinning sources on JDK 21: older JDBC drivers and connection pools with `synchronized` around socket IO, logging appenders with synchronized writes, legacy caches, and your own `synchronized` service methods that call IO. Many libraries (including recent PostgreSQL/MySQL drivers and HikariCP releases) replaced such sections with `ReentrantLock` - keep dependencies current.

> **Production Insight:** If you are on JDK 21 LTS and cannot upgrade to JDK 24+/25 LTS yet, run a JFR pinning soak test before enabling virtual threads, and refactor any `synchronized` that guards blocking IO to `ReentrantLock`. Do **not** blanket-replace every `synchronized` - short, non-blocking critical sections do not cause harmful pinning.

## 22.4 Enabling Virtual Threads in Spring Boot 3.2+

```properties
# Requires Java 21+
spring.threads.virtual.enabled=true

# Virtual threads are daemon threads. If nothing else keeps the JVM alive
# (e.g. a pure scheduler/worker app with no web server), set:
spring.main.keep-alive=true
```

What changes (Boot 3.2+):

| Component | Effect |
|---|---|
| Embedded Tomcat / Jetty | Requests handled on virtual threads |
| `applicationTaskExecutor` (`@Async`, Spring MVC async) | Becomes a `SimpleAsyncTaskExecutor` using virtual threads - **no pool, no queue** |
| Task scheduler (`@Scheduled`) | Uses virtual threads |
| Several messaging integrations (RabbitMQ, Kafka listener containers, etc.) | Configured to use virtual threads where supported - verify per integration and version |
| Your own `@Bean ThreadPoolTaskExecutor` | **Unchanged** - you own it |

```properties
# Re-introduce a limit for @Async work on virtual threads (Boot 3.2+)
spring.task.execution.simple.concurrency-limit=200
```

> **Architect's Note:** Turning on `spring.threads.virtual.enabled` silently changes `@Async` from "bounded pool + bounded queue" to "unbounded concurrency". Any `@Async` method that writes to the DB or calls a partner API is now limited only by the downstream. Audit every `@Async` method and add `concurrency-limit` or explicit semaphores during the migration.

## 22.5 When NOT to Use Virtual Threads

| Situation | Why not | Use instead |
|---|---|---|
| CPU-bound work (crypto, compression, ML scoring) | No benefit; carriers = cores anyway | Bounded platform pool sized to cores |
| Heavy `ThreadLocal` caching (buffers, formatters) | Millions of copies, memory blow-up | Remove caching or pool explicitly |
| Code pinned by native calls in hot paths | Carriers pinned | Platform pool for that call |
| You need a strict concurrency cap *and* queueing semantics | VT executor has neither | `ThreadPoolExecutor`, or VT + `Semaphore` |
| Already-reactive stacks (WebFlux) running fine | Rewrite cost, no gain | Keep reactive |
| JDK 21 with lots of `synchronized` around IO you do not control | Pinning | Upgrade to JDK 24+/25, or wait |

### Migration checklist (platform -> virtual)

```
[ ] JDK version decided (21 LTS with pinning caveats vs 25 LTS)
[ ] JFR pinning soak test under production-like load
[ ] Every downstream has an explicit limit (Hikari max, semaphores, bulkheads)
[ ] Hikari connectionTimeout lowered (fail fast instead of 30 s pileups)
[ ] @Async methods audited; concurrency-limit set
[ ] ThreadLocal caches removed / reviewed
[ ] Thread dumps: team knows to use jcmd Thread.dump_to_file (jstack does not
    list virtual threads)
[ ] Dashboards: replace "busy Tomcat threads" saturation signal with
    in-flight requests, semaphore waiters, connection-pool pending threads
[ ] Rollback switch: property flag, tested
```

## 22.6 Structured Concurrency (Preview)

`StructuredTaskScope` treats a group of concurrent subtasks as one unit of work: subtasks cannot outlive the scope, failure in one can cancel the others, and cancellation/interruption propagates to children. It is a **preview API** (JEP 453 in JDK 21 through JEP 505 in JDK 25, still preview) and **its API changed significantly in JDK 25**, so production adoption requires `--enable-preview` and a tolerance for code changes on upgrade.

```java
// JDK 21-24 shape (preview) -- ShutdownOnFailure policy
Response handle(long userId) throws InterruptedException, ExecutionException {
    try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
        Subtask<User>        user   = scope.fork(() -> userClient.find(userId));
        Subtask<List<Order>> orders = scope.fork(() -> orderClient.recent(userId));

        scope.joinUntil(Instant.now().plusMillis(800)); // deadline for the whole group
        scope.throwIfFailed();                           // first failure -> exception

        return new Response(user.get(), orders.get());
    }   // close(): any still-running subtask is cancelled (interrupted) here
}

// JDK 25 shape (fifth preview) -- static factory + Joiner policies
Response handle25(long userId) throws InterruptedException {
    try (var scope = StructuredTaskScope.open()) {      // default: all must succeed
        var user   = scope.fork(() -> userClient.find(userId));
        var orders = scope.fork(() -> orderClient.recent(userId));
        scope.join();               // throws if any subtask failed; siblings cancelled
        return new Response(user.get(), orders.get());
    }
}
```

Why architects care, even before it is final:

```
CompletableFuture fan-out              Structured concurrency
-----------------------------          ------------------------------
Failure of A does not stop B, C        Failure of A cancels B, C
Caller timeout leaves zombies          Scope exit cancels all children
Thread dump shows unrelated workers    Thread dump shows parent/child tree
Context must be copied manually        ScopedValue bindings inherited by forks
```

> **Architect's Note:** If you cannot run preview features in production (most regulated environments cannot), apply the *discipline* without the API: every fan-out has an owner, a deadline, a fail-fast policy, and cancels its children on exit - the `allOrFailFast` helper in 20.5 plus IO-level timeouts gets you most of the way.

---

# Chapter 23: Graceful Shutdown and Executor Lifecycle

## 23.1 What "Graceful" Means

```
Kubernetes rolling deploy / scale-in for one pod:

 t=0    Pod marked Terminating
        |-- (in parallel) Endpoint removed from Service; kube-proxy / ingress
        |   update propagates over the next few seconds
        |-- preStop hook runs (if defined)
        |-- after preStop: SIGTERM sent to the container's PID 1
 t=?    JVM shutdown hooks run -> Spring context close
        |-- web server stops accepting, finishes in-flight requests
        |-- SmartLifecycle beans stop (consumers, schedulers)
        |-- executors drain (await termination)
        |-- connection pools close
 t=terminationGracePeriodSeconds (default 30 s): SIGKILL -- no more chances
```

The goals, in order: **stop taking new work -> finish or hand back in-flight work -> release resources -> exit before SIGKILL.**

## 23.2 Spring Boot Configuration

```yaml
server:
  shutdown: graceful                  # stop accepting, let in-flight requests finish
spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s   # per SmartLifecycle phase
  task:
    execution:
      shutdown:
        await-termination: true       # applicationTaskExecutor waits for tasks
        await-termination-period: 15s
```

```yaml
# Kubernetes Deployment (excerpt)
spec:
  terminationGracePeriodSeconds: 45     # > preStop + Spring shutdown budget
  containers:
    - name: order-api
      lifecycle:
        preStop:
          exec:
            command: ["sh", "-c", "sleep 8"]   # let endpoint removal propagate
      readinessProbe:
        httpGet: { path: /actuator/health/readiness, port: 8080 }
```

```
Budget check:
  preStop sleep            8 s
  in-flight HTTP drain    <= 20 s (timeout-per-shutdown-phase)
  executor drain          <= 15 s
  ---------------------------------
  worst case ~43 s  <  45 s terminationGracePeriodSeconds   [Y]
```

> **Production Insight:** Without the `preStop` sleep, the pod can receive SIGTERM and stop accepting connections *before* the load balancer stops routing to it, producing a burst of 502/503s on every deploy. The sleep is crude but effective; the exact duration depends on your ingress/service-mesh propagation delay.

## 23.3 Draining Your Own Executors

```java
@Configuration
public class ExecutorLifecycleConfig {

    @Bean
    public ThreadPoolTaskExecutor exportExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(8);
        ex.setMaxPoolSize(8);
        ex.setQueueCapacity(50);
        ex.setThreadNamePrefix("export-");
        ex.setWaitForTasksToCompleteOnShutdown(true);  // shutdown(), not shutdownNow()
        ex.setAwaitTerminationSeconds(15);             // then give up
        return ex;
    }
}
```

For a raw `ExecutorService`, the canonical two-phase shutdown (from the `ExecutorService` Javadoc):

```java
void shutdownAndAwait(ExecutorService pool, Duration grace) {
    pool.shutdown();                                     // 1. stop accepting
    try {
        if (!pool.awaitTermination(grace.toMillis(), TimeUnit.MILLISECONDS)) {
            List<Runnable> dropped = pool.shutdownNow(); // 2. interrupt workers
            log.warn("Forced shutdown, {} queued tasks dropped", dropped.size());
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) {
                log.error("Pool did not terminate -- tasks ignore interruption");
            }
        }
    } catch (InterruptedException e) {
        pool.shutdownNow();
        Thread.currentThread().interrupt();
    }
}
```

> **Production Insight:** Since JDK 19, `ExecutorService` implements `AutoCloseable`; `close()` calls `shutdown()` and waits for termination (interrupting/cancelling only if the waiting thread is itself interrupted). It is ideal for try-with-resources scopes, but on an application-wide bean it can block shutdown *indefinitely* if a task hangs - prefer the bounded two-phase pattern above for long-lived pools.

**What happens to dropped work?** `shutdownNow()` returns the queued tasks it never started. Decide explicitly:

| Work type | On forced shutdown |
|---|---|
| Idempotent, re-derivable (cache warm-up, metrics) | Drop and log count |
| Business work from a durable source (Kafka, SQS, DB outbox) | Do **not** commit/ack until processed; it is redelivered to another instance |
| Business work only in memory (`@Async` from an HTTP request) | **Design smell** - it can always be lost on crash; move to a durable queue |

## 23.4 SmartLifecycle - Ordering Consumers Before Pools

Background consumers (custom queue pollers, schedulers) must stop *before* the executors they feed, and executors must drain *before* the connection pools they use.

```java
@Component
public class OrderQueuePoller implements SmartLifecycle {

    private final ExecutorService workers;
    private volatile boolean running;
    private Thread pollerThread;

    public OrderQueuePoller(@Qualifier("orderWorkers") ExecutorService workers) {
        this.workers = workers;
    }

    @Override public void start() {
        running = true;
        pollerThread = Thread.ofPlatform().name("order-poller").start(this::pollLoop);
    }

    private void pollLoop() {
        while (running && !Thread.currentThread().isInterrupted()) {
            List<OrderMsg> batch = queue.receive(Duration.ofSeconds(1)); // bounded wait
            for (OrderMsg m : batch) {
                workers.execute(() -> handleAndAck(m));  // ack only after success
            }
        }
    }

    @Override public void stop(Runnable callback) {     // async-friendly stop
        running = false;                                  // 1. stop polling
        pollerThread.interrupt();
        Thread.ofPlatform().start(() -> {
            shutdownAndAwait(workers, Duration.ofSeconds(15)); // 2. drain
            callback.run();                                    // 3. signal done
        });
    }

    @Override public void stop() { stop(() -> {}); }
    @Override public boolean isRunning() { return running; }

    // Higher phase = started later, stopped EARLIER.
    @Override public int getPhase() { return Integer.MAX_VALUE - 100; }
}
```

> **Architect's Note:** Shutdown order is a design decision, not a framework accident. Write it down: *ingress -> consumers -> executors -> outbound clients -> connection pools -> telemetry flush*. If telemetry closes first, you lose the logs that explain why shutdown hung.

---

# Chapter 24: Observability and Production Diagnostics

## 24.1 The Four Golden Signals for an Executor

Every pool is a small service. Monitor it like one (USE method: **U**tilization, **S**aturation, **E**rrors):

| Signal | Metric | Why it matters |
|---|---|---|
| Utilization | `active / maxPoolSize` | Sustained > 80% = no headroom |
| Saturation | Queue depth, queue wait time | Leading indicator - rises *before* latency SLO breaks |
| Errors | Rejected tasks, task exceptions | Overload or bug; rejections must never be silent |
| Latency | Task execution time (p50/p99), queue wait time | Separates "slow tasks" from "not enough threads" |

### Micrometer `ExecutorServiceMetrics`

Chapter 9 built gauges by hand. Micrometer has a binder that does it consistently:

```java
@Bean
public ExecutorService pricingPool(MeterRegistry registry) {
    ThreadPoolExecutor raw = new ThreadPoolExecutor(20, 20, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100),
            Thread.ofPlatform().name("pricing-", 0).factory(),
            new ThreadPoolExecutor.AbortPolicy());
    // Returns a wrapped executor that also TIMES each task -- use the returned one!
    return ExecutorServiceMetrics.monitor(registry, raw, "pricing", Tags.of("tier", "io"));
}
```

Meters produced (names as exposed in Prometheus format, e.g. `executor_active_threads`):

| Meter | Meaning |
|---|---|
| `executor.active` | Threads currently running tasks |
| `executor.pool.size` / `executor.pool.max` | Current / maximum pool size |
| `executor.queued` | Tasks waiting in the queue |
| `executor.queue.remaining` | Free queue capacity |
| `executor.completed` | Completed task count (counter) |
| `executor` (timer) | Task execution time |
| `executor.idle` (timer) | Time tasks wait between submission and start (queue wait) |

Spring Boot auto-instruments its own `applicationTaskExecutor`/`taskScheduler` when Actuator is present. Your custom pools need the binder above (or register them as beans of the types Boot instruments).

> **Production Insight:** Rejections are not exported by `ExecutorServiceMetrics`. Wrap your `RejectedExecutionHandler` to increment a counter (`executor.rejected{name=pricing}`) - a rejection counter that is quietly zero because nothing measures it is how "we never drop tasks" myths are born.

### Alert rules that actually page usefully

```
# Saturation -- pool is full AND work is waiting, sustained
executor_active_threads{name="pricing"} / executor_pool_max_threads{name="pricing"} > 0.9
  and executor_queued_tasks{name="pricing"} > 0           for 5m   -> WARN

# Queue wait is eating the latency budget
histogram_quantile(0.99, rate(executor_idle_seconds_bucket{name="pricing"}[5m])) > 0.2
                                                         for 5m   -> PAGE

# Any rejection of business work
increase(executor_rejected_total{name=~"order.*"}[5m]) > 0          -> PAGE

# Stuck pool: busy but not completing (deadlock / hung IO)
executor_active_threads > 0 and rate(executor_completed_tasks_total[5m]) == 0
                                                         for 3m   -> PAGE

# Connection pool starvation (HikariCP via Micrometer)
hikaricp_connections_pending > 0                        for 2m   -> WARN
```

## 24.2 JFR - Always-On Concurrency Telemetry

JDK Flight Recorder has low overhead (typically ~1% with the default profile) and is safe to run continuously in production.

```bash
# Continuous rolling recording from JVM start
-XX:StartFlightRecording=name=always,settings=default,maxage=6h,maxsize=500m,dumponexit=true,filename=/var/log/app/

# On demand during an incident
jcmd <pid> JFR.dump name=always filename=/tmp/incident.jfr
```

| JFR event | Tells you |
|---|---|
| `jdk.JavaMonitorEnter` | Threads blocked entering `synchronized` (with duration, monitor class, owner) |
| `jdk.JavaMonitorWait` | `Object.wait()` durations |
| `jdk.ThreadPark` | `LockSupport.park` - j.u.c. locks, queues, futures |
| `jdk.VirtualThreadPinned` | Virtual thread blocked while pinned (JDK 21+) |
| `jdk.VirtualThreadSubmitFailed` | Could not schedule a virtual thread |
| `jdk.ThreadStart` / `jdk.ThreadEnd` | Thread churn (leak or pool misconfiguration) |
| `jdk.SocketRead` / `jdk.SocketWrite` | Slow IO with remote address (threshold-based) |
| `jdk.ExecutionSample` | CPU sampling (which code burns CPU) |

```bash
jfr summary incident.jfr
jfr print --events jdk.JavaMonitorEnter --stack-depth 20 incident.jfr | less
```

In JDK Mission Control, the **Lock Instances** and **Threads** pages aggregate these events into "which monitor class caused the most blocked time" - usually the fastest path to the culprit.

## 24.3 async-profiler - Wall-Clock and Lock Profiling

CPU profilers only see threads that are *running*. Concurrency problems are about threads that are *waiting*. async-profiler covers both:

```bash
# Wall-clock: where do threads spend TIME (running + waiting), per thread
asprof -e wall -t -d 30 -f wall.html <pid>

# Lock contention: which locks cause waiting, weighted by wait time
asprof -e lock -d 30 -f lock.html <pid>

# CPU (for "high CPU" incidents)
asprof -e cpu -d 30 -f cpu.html <pid>
```

```
Reading a wall-clock flame graph for an HTTP service:
  - Wide frames under SocketInputStream.read / NioSocketImpl.read -> waiting on network
  - Wide frames under HikariPool.getConnection                    -> pool starvation
  - Wide frames under ObjectMonitor / Unsafe.park + your class     -> lock contention
  - Wide frames under your business code with no IO below          -> real CPU work
```

## 24.4 Reading a Thread Dump Systematically (Worked Example)

Chapters 3 and 17 covered thread states and the 5-step method. Here is a realistic, abbreviated dump from an incident, read end to end.

**Symptom:** `order-api` p99 latency jumped from 200 ms to 30 s; CPU at 8%; no errors for the first minute, then a flood of `SQLTransientConnectionException`.

```
"http-nio-8080-exec-187" #212 daemon prio=5 os_prio=0 tid=0x... nid=0x5c3
   java.lang.Thread.State: TIMED_WAITING (parking)
    at jdk.internal.misc.Unsafe.park(Native Method)
    - parking to wait for <0x00000000c1a2b3c8> (a java.util.concurrent.SynchronousQueue$TransferStack)
    at java.util.concurrent.locks.LockSupport.parkNanos(LockSupport.java:269)
    at java.util.concurrent.SynchronousQueue$TransferStack.transfer(...)
    at java.util.concurrent.SynchronousQueue.poll(...)
    at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:...)
    at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:...)
    ...
    at com.acme.order.OrderService.placeOrder(OrderService.java:88)

   ... 190 more threads with the identical stack ...

"order-enrich-4" #301 prio=5 os_prio=0 tid=0x... nid=0x611
   java.lang.Thread.State: TIMED_WAITING (parking)
    at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:...)
    ...
    at com.acme.order.EnrichmentService.loadLoyalty(EnrichmentService.java:41)
    at java.util.concurrent.CompletableFuture$AsyncSupply.run(...)

"http-nio-8080-exec-12" #37 daemon prio=5 os_prio=0 tid=0x... nid=0x2a1
   java.lang.Thread.State: WAITING (parking)
    at jdk.internal.misc.Unsafe.park(Native Method)
    - parking to wait for <0x00000000c7d8e9f0> (a java.util.concurrent.CompletableFuture$Signaller)
    at java.util.concurrent.CompletableFuture.join(...)
    at com.acme.order.OrderService.placeOrder(OrderService.java:95)
    - (this thread holds a JDBC connection: inside @Transactional placeOrder)
```

Step-by-step reading:

```
Step 1 -- Group by stack (not by thread name)
  ~190 threads: http-nio...  -> HikariPool.getConnection       (waiting for a connection)
  ~20 threads : http-nio...  -> CompletableFuture.join          (inside @Transactional!)
  ~20 threads : order-enrich -> HikariPool.getConnection        (waiting for a connection)

Step 2 -- Who holds the scarce resource?
  Hikari pool size = 20. The 20 threads in CompletableFuture.join are inside
  placeOrder's transaction -> each HOLDS one connection.

Step 3 -- What are holders waiting for?
  They wait (join) for enrichment futures running on order-enrich-*.

Step 4 -- What are those waiting for?
  order-enrich-* need a SECOND connection -> pool empty -> wait.

Step 5 -- Close the cycle
  holders wait on enrich -> enrich waits on connection -> connections held by holders
  = resource deadlock across a thread pool and a connection pool.
  jstack reports "no deadlock" because no monitors/ownable synchronizers form
  the cycle -- the cycle goes through a POOL, which the JVM cannot see.

Step 6 -- Confirm across dumps
  Same threads, same stacks in 3 dumps 10 s apart -> stuck, not slow.
```

Root cause and fix are written up as Case Study 3 in Chapter 27.

> **Architect's Note:** The JVM's deadlock detector only sees monitors and `AbstractOwnableSynchronizer`-based locks. Deadlocks through *pools* (thread pools, connection pools, semaphores, rate limiters) are invisible to it and are far more common in enterprise systems. Train teams to look for "N threads holding X while waiting for Y, where Y needs X".

### Virtual-thread-aware dumps

```bash
# jstack / Thread.print do NOT include virtual threads.
jcmd <pid> Thread.dump_to_file -format=json /tmp/threads.json   # JDK 21+
jcmd <pid> Thread.dump_to_file /tmp/threads.txt                  # plain text
```

The JSON dump groups virtual threads by their container (e.g. the executor or structured scope), which keeps 100,000 threads readable.

## 24.5 Lock Contention Diagnosis Playbook

```
Symptom: throughput plateaus as load rises; CPU NOT saturated; latency climbs.

1. Confirm it is contention
   - Thread dumps: many BLOCKED on the same monitor, or WAITING (parking) on the
     same ReentrantLock / AQS instance address
   - JFR: jdk.JavaMonitorEnter total duration grouped by monitor class
   - async-profiler -e lock: top frames

2. Identify the lock and the critical section
   - Monitor class (e.g. java.util.HashMap, a logging appender, your service)
   - What runs inside it? IO inside a lock is the #1 cause.

3. Fix, in order of preference
   a. Move IO / expensive work OUT of the critical section
   b. Remove shared mutable state (immutable snapshot + AtomicReference swap)
   c. Use a concurrent structure (ConcurrentHashMap.compute, LongAdder)
   d. Stripe the lock (N locks keyed by hash(key) % N)
   e. ReadWriteLock / StampedLock if reads dominate and are long enough to matter
   f. Shard state per thread and merge (LongAdder-style)

4. Verify with the same measurement, under the same load
```

Hidden contention points frequently found in real services:

| Hotspot | Why it contends | Fix |
|---|---|---|
| Synchronous logging appender | Single lock around file/console write | Async appender (Logback `AsyncAppender`, Log4j2 async loggers) |
| `SecureRandom` shared instance | Internally synchronized on some providers | Per-thread instances or a non-blocking provider |
| `Collections.synchronizedMap` cache | Global lock | Caffeine / `ConcurrentHashMap` |
| `ConcurrentHashMap.computeIfAbsent` with slow loader | Bin lock held during loader (Chapter 8) | Load outside, `putIfAbsent`; or Caffeine `AsyncLoadingCache` |
| Connection/HTTP pool `getConnection` | Pool exhausted | Size via Little's Law, shorten hold time |
| Class loading / static init under load | Class init lock | Warm up at startup |

---

# Chapter 25: Distributed Concurrency Control

In-JVM locks protect memory inside **one process**. Production services run as **many replicas**. A `synchronized` block in pod A means nothing to pod B.

```
Pod A: synchronized(account) { read balance=100; write 100-80 }
Pod B: synchronized(account) { read balance=100; write 100-50 }
Result: both succeed, balance = 50 or 20, 130 withdrawn from 100.
The JVM lock was correct -- and useless.
```

> **Architect's Note:** As a rule, the *database* is the right place to enforce correctness for shared business state, because it is already the single source of truth and already has a concurrency control engine. Reach for a separate distributed lock service only when the protected resource is *not* in the database.

## 25.1 Optimistic Locking (`@Version`)

```java
@Entity
public class Account {
    @Id private Long id;
    private BigDecimal balance;
    @Version private long version;   // UPDATE ... SET ..., version=v+1 WHERE id=? AND version=v
}

@Service
@RequiredArgsConstructor
public class WithdrawalService {

    private final AccountRepository repo;

    @Retryable(retryFor = ObjectOptimisticLockingFailureException.class,
               maxAttempts = 3, backoff = @Backoff(delay = 20, random = true, maxDelay = 100))
    @Transactional
    public void withdraw(long accountId, BigDecimal amount) {
        Account a = repo.findById(accountId).orElseThrow();
        if (a.getBalance().compareTo(amount) < 0) throw new InsufficientFunds(accountId);
        a.setBalance(a.getBalance().subtract(amount));
        // flush at commit: 0 rows updated -> optimistic lock failure -> retry
    }
}
```

> **Production Insight:** `@Retryable` must wrap the `@Transactional` boundary (retry starts a *new* transaction). If the retry advice runs inside the transaction, every retry reuses the same stale persistence context and fails again. Check advice ordering, or put retry in a separate outer bean.

## 25.2 Pessimistic Locking and `SELECT ... FOR UPDATE`

```java
public interface AccountRepository extends JpaRepository<Account, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)                      // SELECT ... FOR UPDATE
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "2000"))
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findForUpdate(@Param("id") Long id);
}
```

| Aspect | Optimistic (`@Version`) | Pessimistic (`FOR UPDATE`) |
|---|---|---|
| Conflict handling | Detect at commit, retry | Prevent by blocking |
| Best when | Conflicts rare, reads dominate | Conflicts frequent on hot rows |
| Cost under contention | Wasted work + retries | Waiting; risk of DB deadlocks |
| Holds DB resources | No (until write) | Row lock for whole transaction |
| Deadlock risk | None | Yes - lock rows in a consistent order (e.g., ascending ID) |
| Works across services | Yes (version travels with data) | Only within one DB transaction |

> **Architect's Note:** The same deadlock rules from Chapter 13 apply to rows: acquire row locks in a global order, keep transactions short, never call a remote service while holding a row lock. A 2-second partner call inside a `FOR UPDATE` transaction is a 2-second serialization point for that row across your entire fleet.

## 25.3 Work Queues in the Database: `FOR UPDATE SKIP LOCKED`

The classic "N workers poll a jobs table" pattern without double-processing (PostgreSQL 9.5+, MySQL 8.0+, Oracle):

```sql
-- Each worker claims up to 50 jobs that nobody else has locked
WITH next_jobs AS (
    SELECT id FROM outbox_jobs
    WHERE status = 'PENDING' AND run_at <= now()
    ORDER BY run_at
    LIMIT 50
    FOR UPDATE SKIP LOCKED
)
UPDATE outbox_jobs j
SET status = 'IN_PROGRESS', locked_by = :workerId, locked_at = now()
FROM next_jobs
WHERE j.id = next_jobs.id
RETURNING j.*;
```

```
Worker A: locks rows 1-50       Worker B: skips 1-50, locks 51-100
Worker C: skips 1-100, locks 101-150    -> no blocking, no duplicates

Crash safety:
  - If the claim is a short transaction that commits IN_PROGRESS, add a reaper:
    rows IN_PROGRESS with locked_at older than (max processing time) -> PENDING.
  - Processing must be idempotent: a reaped job can run twice.
```

> **Production Insight:** This pattern scales comfortably to thousands of jobs per second on a single primary and removes the need for a separate broker for many outbox/job use cases. Index `(status, run_at)` and keep the claim transaction tiny.

## 25.4 Distributed Locks (Redis / Redisson) and Fencing Tokens

```java
@Service
@RequiredArgsConstructor
public class SettlementJob {

    private final RedissonClient redisson;

    public void settle(String merchantId) throws InterruptedException {
        RLock lock = redisson.getLock("settlement:" + merchantId);
        // wait up to 2 s; no leaseTime -> Redisson watchdog keeps extending the lease
        // while this JVM is alive (default lockWatchdogTimeout 30 s)
        if (!lock.tryLock(2, TimeUnit.SECONDS)) {
            throw new BusyException("settlement in progress: " + merchantId);
        }
        try {
            doSettlement(merchantId);
        } finally {
            if (lock.isHeldByCurrentThread()) lock.unlock();
        }
    }
}
```

### Why a lease-based lock alone is not safe

```
t=0   Client 1 acquires lock (lease 30 s)
t=1   Client 1 enters a 40 s stop-the-world GC pause / network partition
t=31  Lease expires. Client 2 acquires lock, writes to storage.
t=41  Client 1 wakes up, still BELIEVES it holds the lock, writes to storage.
      -> two writers. The lock "worked"; the system is still corrupted.
```

**Fencing token:** the lock service hands out a monotonically increasing number with each acquisition; the *protected resource* rejects writes carrying an older token.

```sql
-- Token obtained at lock acquisition (e.g. Redis INCR on "settlement:token:{merchant}")
UPDATE merchant_settlement
SET    amount = :amount, fence_token = :token
WHERE  merchant_id = :merchantId
  AND  fence_token < :token;        -- stale holder's write affects 0 rows
```

| Mechanism | Guarantees | Use for |
|---|---|---|
| Redis single-node lock (`SET key val NX PX`) / Redisson `RLock` | Efficiency: usually one worker; not safe under pauses/failover | Avoiding duplicate *work* (cache rebuild, report generation) |
| Lock + fencing token checked by the resource | Correctness even with pauses | Protecting data writes |
| DB row lock / `SKIP LOCKED` / unique constraint | Correctness via the DB's own transactions | Most business state |
| Consensus-based (ZooKeeper, etcd leases) | Stronger semantics, still needs fencing for external resources | Leader election, coordination |

> **Architect's Note:** Ask "is this lock for *efficiency* or for *correctness*?" in every design review. Efficiency locks may fail occasionally (you do duplicate work). Correctness locks must be backed by a fencing check or a DB constraint at the resource - otherwise a GC pause turns into data corruption.

## 25.5 Idempotency - The Real Answer to Duplicate Execution

Retries, at-least-once delivery, Kafka rebalances, client double-clicks and failover all produce duplicates. Locks reduce them; **idempotency makes them harmless**.

```java
@Transactional
public PaymentResult charge(String idempotencyKey, ChargeRequest req) {
    // Unique constraint on idempotency_key makes concurrent duplicates race safely:
    int inserted = jdbc.update("""
        INSERT INTO idempotency_keys (idempotency_key, request_hash, status, created_at)
        VALUES (?, ?, 'IN_PROGRESS', now())
        ON CONFLICT (idempotency_key) DO NOTHING
        """, idempotencyKey, hash(req));

    if (inserted == 0) {
        // Someone already processed (or is processing) this key
        return loadStoredResult(idempotencyKey, hash(req)); // 409 if hash differs
    }
    PaymentResult result = gateway.charge(req);   // external side effect
    storeResult(idempotencyKey, result);          // same transaction as status update
    return result;
}
```

```
Concurrency semantics:
  Two pods receive the same key at the same time.
  Both INSERT; the DB unique index serializes them: one inserts, the other gets 0 rows
  (it waits for the first transaction to commit or roll back, then sees the row).
  -> exactly one charge attempt, no Java lock needed.
```

> **Production Insight:** The external call inside the transaction above holds a DB connection for the gateway's latency. For high-volume payment paths, split it: commit the `IN_PROGRESS` row first, call the gateway outside the transaction, then record the result - and handle the "crashed while IN_PROGRESS" state with a reconciliation job that queries the gateway by idempotency key.

## 25.6 `@Scheduled` in a Cluster - ShedLock

`@Scheduled` runs on **every** replica. With 6 pods, the nightly billing job runs 6 times.

```java
@Configuration
@EnableScheduling
@EnableSchedulerLock(defaultLockAtMostFor = "PT10M")
public class SchedulingConfig {

    @Bean
    public LockProvider lockProvider(DataSource dataSource) {
        return new JdbcTemplateLockProvider(
            JdbcTemplateLockProvider.Configuration.builder()
                .withJdbcTemplate(new JdbcTemplate(dataSource))
                .usingDbTime()            // avoid clock skew between pods
                .build());
    }
}

@Component
public class BillingJobs {

    @Scheduled(cron = "0 0 2 * * *", zone = "UTC")
    @SchedulerLock(name = "nightlyBilling", lockAtMostFor = "PT30M", lockAtLeastFor = "PT1M")
    public void nightlyBilling() {
        billingService.runForDate(LocalDate.now(ZoneOffset.UTC).minusDays(1));
    }
}
```

```sql
-- ShedLock table (PostgreSQL)
CREATE TABLE shedlock (
  name       VARCHAR(64)  NOT NULL PRIMARY KEY,
  lock_until TIMESTAMP    NOT NULL,
  locked_at  TIMESTAMP    NOT NULL,
  locked_by  VARCHAR(255) NOT NULL
);
```

| Setting | Meaning | How to choose |
|---|---|---|
| `lockAtMostFor` | Lock auto-expires after this even if the node dies | Comfortably > worst-case job duration; if the job outruns it, a second node may start |
| `lockAtLeastFor` | Hold at least this long | > clock skew + schedule jitter, prevents a fast job running twice on different nodes |

> **Architect's Note:** ShedLock is "at most one at a time", not "exactly once". The job itself must be **idempotent and resumable** (process by date/partition, record progress), because a node can die mid-run and the next trigger - or the lock expiry - will re-run it. For heavy batch work, prefer a real job framework (Spring Batch with a job repository, or a queue + `SKIP LOCKED` workers) over a big `@Scheduled` method.

---

# Chapter 26: Testing Concurrent Code

Concurrency bugs are *probabilistic*: a test that passes 10,000 times can still be wrong. A credible strategy combines several layers.

| Layer | Goal | Tooling |
|---|---|---|
| Design-level | Make code testable without threads | Inject `Executor`, `Clock`; pure functions around shared state |
| Deterministic unit tests | Test logic, not scheduling | `SyncTaskExecutor`, direct executor (`Runnable::run`), latches |
| Async integration tests | Assert eventual outcomes without `sleep` | Awaitility |
| Stress / race tests | Shake out races in *your* code | Many threads + `CountDownLatch` start gate, repeated runs |
| Memory-model tests | Prove visibility/atomicity of low-level primitives | jcstress (OpenJDK) |
| Load / soak tests | Pool sizing, leaks, pinning, saturation | Gatling / k6 / JMeter + JFR + metrics |

## 26.1 Design for Testability: Inject the Executor

```java
@Service
public class InvoiceService {
    private final Executor executor;
    private final Clock clock;

    public InvoiceService(@Qualifier("invoiceExecutor") Executor executor, Clock clock) {
        this.executor = executor;
        this.clock = clock;
    }

    public CompletableFuture<Invoice> generate(Order o) {
        return CompletableFuture.supplyAsync(() -> build(o, Instant.now(clock)), executor);
    }
}

// Unit test: run everything on the test thread -> deterministic, no waiting
@Test
void generatesInvoiceWithIssueDate() {
    Clock fixed = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC);
    InvoiceService svc = new InvoiceService(Runnable::run, fixed);   // direct executor

    Invoice inv = svc.generate(sampleOrder()).join();

    assertThat(inv.issuedAt()).isEqualTo(Instant.parse("2026-01-01T00:00:00Z"));
}
```

> **Architect's Note:** Code that calls `CompletableFuture.supplyAsync(task)` without an executor, `new Thread(...)`, or `Instant.now()` directly is code that *cannot* be tested deterministically. Making executors and clocks injectable is an architectural rule, not a testing nicety.

## 26.2 Awaitility for Async Assertions

```java
@SpringBootTest
class OrderEventFlowIT {

    @Autowired OrderController controller;
    @Autowired NotificationRepository notifications;

    @Test
    void sendsNotificationAfterCommit() {
        long orderId = controller.create(validRequest()).getBody().id();

        await().atMost(Duration.ofSeconds(5))
               .pollInterval(Duration.ofMillis(50))
               .untilAsserted(() ->
                   assertThat(notifications.findByOrderId(orderId)).isPresent());
    }
}
```

Never use `Thread.sleep(2000)` in tests - it is both slow (always waits the full time) and flaky (sometimes 2 s is not enough on a busy CI agent).

## 26.3 Stress Tests With a Start Gate

To maximize interleavings, release all threads at the same instant:

```java
@RepeatedTest(20)
void concurrentWithdrawalsNeverOverdraw() throws Exception {
    Account account = accountWithBalance(1_000);
    int threads = 32;
    ExecutorService pool = Executors.newFixedThreadPool(threads);
    CountDownLatch ready = new CountDownLatch(threads);
    CountDownLatch go = new CountDownLatch(1);
    AtomicInteger succeeded = new AtomicInteger();

    List<Future<?>> futures = new ArrayList<>();
    for (int i = 0; i < threads; i++) {
        futures.add(pool.submit(() -> {
            ready.countDown();
            go.await();                                // all start together
            if (service.tryWithdraw(account.id(), 100)) succeeded.incrementAndGet();
            return null;
        }));
    }
    ready.await();
    go.countDown();
    for (Future<?> f : futures) f.get(10, TimeUnit.SECONDS);  // surface exceptions
    pool.shutdown();

    assertThat(succeeded.get()).isEqualTo(10);                 // 1000 / 100
    assertThat(balanceOf(account.id())).isZero();
}
```

> **Production Insight:** Run stress tests against the *real* database (Testcontainers), not H2 or mocks. Locking semantics (`FOR UPDATE`, isolation levels, `SKIP LOCKED`, unique-constraint waits) differ between engines, and most distributed-concurrency bugs live exactly there.

## 26.4 jcstress - Testing the Memory Model

jcstress (OpenJDK Java Concurrency Stress) runs tiny actor methods concurrently millions of times and reports every observed outcome. Use it for custom lock-free code, publication idioms, and to *teach* the JMM.

```java
@JCStressTest
@Outcome(id = {"1, 2", "2, 1"}, expect = Expect.ACCEPTABLE, desc = "Both increments counted")
@Outcome(id = "1, 1", expect = Expect.ACCEPTABLE_INTERESTING, desc = "Lost update!")
@State
public class UnsafeCounterTest {

    int counter;   // plain int, no synchronization

    @Actor public void actor1(II_Result r) { r.r1 = ++counter; }
    @Actor public void actor2(II_Result r) { r.r2 = ++counter; }
}
// Typical result on multi-core x86: "1, 1" shows up -- e.g. both actors read 0
// and wrote 1. Change counter to AtomicInteger + incrementAndGet() and the only
// observed outcomes become "1, 2" and "2, 1".
```

> **Note:** For the atomic version you would declare `"1, 1"` as `FORBIDDEN`; jcstress then fails the run if a forbidden outcome is ever observed - turning "it seems thread-safe" into evidence.

## 26.5 What to Load-Test Specifically for Concurrency

```
[ ] Saturation: ramp past expected peak until a pool rejects or latency breaks;
    confirm the FIRST thing to break is the one you designed to break (a bulkhead,
    an admission limit) -- not the DB.
[ ] Slow dependency: inject 10x latency into one downstream (WireMock/Toxiproxy);
    confirm other endpoints remain healthy (bulkheads work).
[ ] Soak (4-12 h): thread count, heap, and connection count must be flat.
    Rising thread count = leak; rising heap = unbounded queue or ThreadLocal leak.
[ ] Shutdown under load: SIGTERM mid-test -> zero 5xx beyond the drain window,
    no lost messages.
[ ] Virtual threads: JFR jdk.VirtualThreadPinned during the run.
```

---

# Chapter 27: Production Incident Case Studies

Each case follows the format used in real post-incident reviews: **Symptom -> Diagnosis -> Root cause -> Fix -> Prevention.**

## Case Study 1: Common Pool Starvation From Blocking `CompletableFuture`

**Symptom.** After a release, the product-details API p99 rose from 150 ms to 8 s at moderate traffic. CPU was 15%. Unrelated features using parallel streams (a pricing batch inside the same JVM) also slowed down.

**Diagnosis.**

```
Thread dump: all "ForkJoinPool.commonPool-worker-*" threads (only 3 on a 4-vCPU pod)
  RUNNABLE in NioSocketImpl.read / SocketInputStream.read
  <- RestTemplate.getForObject <- ProductService.lambda$details$0
  <- CompletableFuture$AsyncSupply.run

Tomcat threads: WAITING in CompletableFuture.join
```

**Root cause.** The new code used `CompletableFuture.supplyAsync(() -> restTemplate...)` without an executor. Blocking HTTP calls ran on `ForkJoinPool.commonPool()` whose parallelism is `cores - 1 = 3`. Throughput became `3 / call_latency`. Every other user of the common pool in the JVM (parallel streams, other async code) queued behind them. In a 2-vCPU staging pod the code behaved *differently*: parallelism was 1, so `CompletableFuture` used a thread-per-task executor and the bug was invisible there.

**Fix.**

```java
@Bean(destroyMethod = "shutdown")
public ExecutorService productIoPool(MeterRegistry registry) {
    ThreadPoolExecutor pool = new ThreadPoolExecutor(40, 40, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(200),
            Thread.ofPlatform().name("product-io-", 0).factory(),
            new ThreadPoolExecutor.AbortPolicy());
    return ExecutorServiceMetrics.monitor(registry, pool, "product-io");
}

CompletableFuture.supplyAsync(() -> inventoryClient.get(sku), productIoPool)
        .orTimeout(300, TimeUnit.MILLISECONDS);  // plus client read timeout 250 ms
```

**Prevention.**
- ArchUnit/Checkstyle/Error Prone rule: forbid single-argument `supplyAsync`/`runAsync` in application code.
- Staging must match production CPU limits (behaviour of the common pool depends on core count).
- Dashboard panel for every named pool; the common pool should be nearly idle in a web service.

## Case Study 2: `@Async` With an Unbounded Queue -> OOM

**Symptom.** An order service restarted every few hours with `OutOfMemoryError: Java heap space`. Heap dumps were 3.8 GB; GC logs showed old-gen growing steadily during traffic peaks.

**Diagnosis.**

```
Heap dump dominator tree:
  java.util.concurrent.LinkedBlockingQueue        2.9 GB retained
    -> 1,840,000 x org.springframework...AsyncExecutionInterceptor$$Lambda
       -> each capturing an AuditEvent with the full order payload (~1.5 KB)

Executor: a hand-written ThreadPoolTaskExecutor bean with corePoolSize=4 and
NO queueCapacity -> default Integer.MAX_VALUE -> effectively unbounded.
```

**Root cause.** `@Async("auditExecutor") void audit(...)` called a slow audit HTTP endpoint. Producers (1,500 req/s) outpaced consumers (4 threads x ~15 calls/s = 60/s). Spring's `ThreadPoolTaskExecutor` default `queueCapacity` is `Integer.MAX_VALUE`, and `maxPoolSize` never applies until the queue is full - so the pool never grew and the queue absorbed everything until the heap died. Because the method returned `void`, nobody observed latency or failures.

**Fix.**
- Bounded queue sized from latency budget (`queueCapacity=500`), `core=max=40` sized via Little's Law.
- Rejection handler that publishes the audit event to Kafka (durable) instead of dropping or running on the Tomcat thread.
- Longer term: audit events written to the transactional outbox and shipped asynchronously - no in-memory queue at all.

**Prevention.**
- Rule: every `ThreadPoolTaskExecutor` sets `queueCapacity` explicitly; code review rejects defaults.
- Alert on `executor.queued` growth rate and `executor.queue.remaining` low-water mark.
- `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=...` in every deployment (it is how this was found).

## Case Study 3: HikariCP Pool Deadlock From Nested Connections in Parallel Threads

**Symptom.** Under a promotional traffic spike, `order-api` stopped responding entirely; CPU 8%; after 30 s every request failed with `SQLTransientConnectionException: Connection is not available, request timed out after 30000ms`. Recovery only after restart. (This is the dump analysed in Chapter 24.4.)

**Root cause.**

```java
@Transactional                                           // holds connection #1
public OrderView placeOrder(OrderRequest r) {
    Order o = orderRepo.save(Order.from(r));
    CompletableFuture<Loyalty> loyalty =
        CompletableFuture.supplyAsync(() -> loyaltyRepo.find(r.customerId()), enrichPool);
    // enrichPool thread has NO transaction -> borrows connection #2
    return OrderView.of(o, loyalty.join());              // waits while holding #1
}
```

Each request needs **two** connections at once, acquired in sequence by **two** threads. With pool size 20 and >= 20 concurrent requests, all 20 connections are held by request threads waiting on `join()`, and every enrichment thread waits for a connection that will never be released. A classic resource deadlock that the JVM's deadlock detector cannot see.

**Fix (options).**
1. Do the read inside the same transaction on the same thread (simplest; it was a 3 ms query).
2. If parallelism is truly needed, run it *before* opening the transaction, so no thread holds a connection while waiting for another.
3. Hikari's documented deadlock-avoidance sizing: `pool >= Tn x (Cm - 1) + 1` where `Tn` = max threads and `Cm` = max simultaneous connections per thread/request - a safety net, not a design.
4. `connectionTimeout` lowered to 2 s so the failure is fast and visible, not a 30 s hang.

**Prevention.**
- Rule: no `join()`/`get()` on async work inside `@Transactional` methods.
- Rule: no blocking on a pool from within a task running on a pool that the awaited work depends on (same rule as thread-pool-induced deadlock).
- Alert on `hikaricp_connections_pending > 0` sustained.

## Case Study 4: `ThreadLocal` Leak in Tomcat - Wrong Tenant and Metaspace Growth

**Symptom (two separate effects of one bug).**
1. Rarely, a support ticket: "I saw another company's invoice list for a second." Unreproducible locally.
2. On a legacy WAR deployment with hot redeploys, Metaspace grew after each redeploy until `OutOfMemoryError: Metaspace`. Tomcat logged: *"The web application [...] created a ThreadLocal with key of type [...TenantContext$1] ... but failed to remove it when the web application was stopped."*

**Root cause.**

```java
public final class TenantContext {
    private static final ThreadLocal<String> TENANT = new ThreadLocal<>();
    public static void set(String t) { TENANT.set(t); }
    public static String get() { return TENANT.get(); }
}

// Filter set the tenant but cleared it only on the success path
public void doFilter(...) {
    TenantContext.set(resolveTenant(req));
    chain.doFilter(req, res);
    TenantContext.set(null);        // skipped when chain.doFilter throws
}
```

- On exceptions the value stayed on the pooled Tomcat thread. A later request that did not go through the tenant filter (an error-dispatch path) read the stale tenant -> cross-tenant data exposure.
- The `ThreadLocalMap` entry on long-lived Tomcat threads referenced a value whose class was loaded by the webapp classloader -> the whole old classloader (and all its classes) stayed reachable after redeploy -> Metaspace leak.

**Fix.**

```java
public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
        throws IOException, ServletException {
    TenantContext.set(resolveTenant(req));
    try {
        chain.doFilter(req, res);
    } finally {
        TenantContext.clear();      // ThreadLocal.remove(), not set(null)
    }
}
// and: data access layer FAILS CLOSED when tenant is absent (throws), never
// falls back to "whatever is in the ThreadLocal".
```

**Prevention.**
- Rule: every `ThreadLocal.set` is paired with `remove()` in `finally` - enforced in review and with a static analysis rule.
- Tenant isolation enforced at the data layer too (row-level security / mandatory tenant predicate), so a context bug cannot become a data breach.
- Prefer executable JARs over hot redeploys; each deploy is a fresh JVM.

## Case Study 5: `CallerRunsPolicy` Triggers a Kafka Rebalance Storm

**Symptom.** Consumer lag on `payment-events` grew without bound during a downstream slowdown. Logs repeated *"consumer poll timeout has expired... leaving group"* and constant partition rebalances. Lag continued to grow even after the downstream recovered.

**Root cause.** The listener handed records to a bounded pool with `CallerRunsPolicy`. When the pool filled, the Kafka listener thread itself executed tasks (each up to 3 s). Batches of 500 records x up to 3 s exceeded `max.poll.interval.ms` (5 min) -> the consumer was evicted -> rebalance -> other consumers got the partitions and hit the same condition. Records processed before eviction were re-delivered (offsets not committed), multiplying load.

**Fix.**
- Process on the listener thread (no hand-off), with `concurrency` = partition count and `max.poll.records` lowered so `records x p99 time` stays well under `max.poll.interval.ms`.
- Downstream call protected by timeout + circuit breaker; on open circuit, pause the container and resume later instead of hammering the dependency.
- Idempotent handler keyed by event ID (re-delivery is guaranteed to happen).

**Prevention.** Rejection policy is chosen per caller type (see Chapter 20.2). Alert on consumer group rebalance rate, not just lag.

## Case Study 6: Virtual Threads Turned On, Database Fell Over

**Symptom.** After enabling `spring.threads.virtual.enabled=true` on JDK 21, throughput benchmarks looked great. In production, the first traffic peak caused PostgreSQL CPU to hit 100%, lock waits spiked, and the app returned mass 500s with connection timeouts.

**Root cause.** Previously 200 Tomcat threads implicitly capped concurrency. With virtual threads, ~4,000 requests were in flight. HikariCP (`maximumPoolSize=50`) capped DB connections per pod, but `@Async` work (now on an unbounded `SimpleAsyncTaskExecutor`) and a reporting endpoint hammered the DB with expensive queries; 30 s `connectionTimeout` let thousands of requests pile up, holding memory and client sockets; retries from upstream doubled the load. A few `synchronized` blocks around a legacy JDBC-based cache also pinned carriers, stalling unrelated requests.

**Fix.**
- Admission control (semaphore filter) per pod sized from Little's Law.
- `spring.task.execution.simple.concurrency-limit` for `@Async`; semaphore bulkheads per downstream.
- `connectionTimeout` 2 s; retry budgets upstream.
- Pinned sections refactored to `ReentrantLock`; plan to move to JDK 25 LTS.

**Prevention.** Migration checklist from Chapter 22.5 made mandatory; load test with production-shaped data, not synthetic endpoints that never touch the DB.

---

# Chapter 28: Architect's Decision Matrix and Design Review Checklist

## 28.1 Choosing the Concurrency Model

| Workload | Recommended model (Java 21+) | Notes |
|---|---|---|
| Classic REST/CRUD, IO-heavy, team knows MVC | Spring MVC + virtual threads (JDK 24+/25 ideal) | Add explicit limits at every scarce resource |
| Same, but on JDK 17 | Spring MVC + platform threads, sized via Little's Law | Bulkheads per downstream |
| Fan-out aggregation (BFF / API composition) | `CompletableFuture` on dedicated IO executor, or structured concurrency (preview) | Deadlines + fail-fast + IO timeouts |
| Very high concurrency streaming, backpressure end to end | WebFlux / Reactor (or virtual threads if streaming semantics are not needed) | Reactive pays off when backpressure propagation matters |
| CPU-bound batch / data crunching | Bounded platform pool = cores, or `ForkJoinPool` / parallel streams with a dedicated pool | Never on request threads |
| Background jobs, cluster-wide singletons | Queue (Kafka/SQS) or DB `SKIP LOCKED` workers; `@Scheduled` + ShedLock for light jobs | Idempotent, resumable |
| Event consumption | Kafka listener concurrency = partitions; process on listener thread | Idempotent handlers |
| Hot shared in-memory state | Immutable snapshot + `AtomicReference`, `ConcurrentHashMap`, `LongAdder` | Avoid locks around IO |

## 28.2 Choosing the Primitive

| Need | First choice | Avoid |
|---|---|---|
| Counter under contention | `LongAdder` | `synchronized` counter, `AtomicLong` at very high contention |
| Cache | Caffeine | `synchronizedMap`, hand-rolled `HashMap` + lock |
| Publish config changes | `volatile` / `AtomicReference` to immutable object | Mutating shared objects |
| Limit concurrent calls | `Semaphore` / Resilience4j bulkhead | Sizing thread pools to "act as" limits (breaks with virtual threads) |
| Hand-off between stages | Bounded `BlockingQueue` / bounded executor | Unbounded queues |
| Wait for N tasks | `CompletableFuture.allOf`, `CountDownLatch`, structured scope | `Thread.sleep` polling |
| Mutual exclusion with timeout / interruptibility | `ReentrantLock.tryLock(timeout)` | `synchronized` around IO |
| Cross-instance mutual exclusion | DB constraint / row lock / `SKIP LOCKED`; Redis lock + fencing | JVM locks |
| Per-request context | Framework context + `TaskDecorator`; `ScopedValue` (JDK 25+) | `InheritableThreadLocal` with pools |

## 28.3 Design Review Checklist

Use this list when reviewing any design or PR that introduces concurrency.

```
CAPACITY
[ ] Every pool/limit size is derived (Little's Law / N_cpu x U x (1+W/C)), with the
    numbers written down
[ ] Fleet-wide totals computed for shared backends (pods x pool size <= DB limit),
    including HPA max replicas
[ ] Target utilization at peak <= ~75%

ISOLATION AND OVERLOAD
[ ] Separate executors for CPU-bound, IO-bound and per critical downstream
[ ] No blocking work on ForkJoinPool.commonPool() (no single-arg supplyAsync/runAsync)
[ ] Every queue is bounded and sized from the latency budget
[ ] Rejection policy chosen per caller type; rejections are counted and alerted
[ ] Admission control / load shedding at the edge (429/503 + Retry-After)

TIME
[ ] Every remote call, lock wait, queue offer and future wait has a timeout
[ ] Timeouts shrink with depth (deadline propagation); retries fit the budget
[ ] Timeouts release the underlying resource (IO-level timeout), not only the future
[ ] Cancellation honoured: interrupts not swallowed, CPU loops check interruption

CORRECTNESS
[ ] Shared mutable state identified; each piece has ONE documented guard
[ ] No IO inside synchronized/locked sections
[ ] Lock ordering documented where multiple locks/rows are taken
[ ] No join()/get() inside @Transactional or inside tasks on the pool being awaited
[ ] Cross-instance correctness enforced by DB constraints / fencing, not JVM locks
[ ] Idempotency keys for retried or at-least-once operations

CONTEXT
[ ] MDC/trace/security context propagated via TaskDecorator or wrapper executors
[ ] Every ThreadLocal.set has remove() in finally; no InheritableThreadLocal with pools
[ ] Async side effects after commit use @TransactionalEventListener or an outbox

LIFECYCLE
[ ] Executors are Spring-managed beans (or have explicit shutdown)
[ ] Graceful shutdown budget fits terminationGracePeriodSeconds
[ ] Shutdown order: ingress -> consumers -> executors -> clients -> pools -> telemetry
[ ] In-memory-only work that must not be lost has been moved to a durable queue

VIRTUAL THREADS (if used)
[ ] JDK version and pinning strategy decided; JFR pinning check in load test
[ ] Explicit limits replace the implicit thread-pool limit
[ ] @Async concurrency limit configured
[ ] Thread-local caches removed

OBSERVABILITY
[ ] Named threads for every pool (meaningful in dumps)
[ ] Per-pool metrics: active, queued, queue wait, task time, rejections
[ ] Alerts on saturation and stuck pools, not only on errors
[ ] Continuous JFR recording; runbook for thread dumps / async-profiler

TESTING
[ ] Executors and clocks injectable; deterministic unit tests
[ ] Awaitility instead of sleep; stress tests against the real DB (Testcontainers)
[ ] Slow-dependency, saturation, soak and shutdown-under-load tests in the plan
```

## 28.4 The Architect's Mental Checklist in One Page

```
1. Where are the scarce resources? (threads, connections, partner quotas, CPU)
2. What limits concurrency at each one -- explicitly?
3. What happens when each limit is hit? (reject, queue how long, fallback)
4. How long can anything wait? Who decides? Does the wait free resources?
5. What state is shared -- in memory, across threads, across instances?
6. What happens to in-flight work on crash, deploy, and scale-in?
7. How will I SEE saturation before users do?
8. How will I prove it works -- before production, and in production?
```

> **Architect's Note:** Most concurrency outages in enterprise Java are not exotic memory-model bugs. They are *missing limits, missing timeouts and unbounded queues* - systems that behave perfectly at 60% load and collapse at 110%. If you can answer the eight questions above for every service you own, you are operating at architect level.

---
