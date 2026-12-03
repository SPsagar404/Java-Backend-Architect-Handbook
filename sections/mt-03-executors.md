
# Chapter 9: Executor Framework

### What is the Executor Framework?
The **Executor Framework** (introduced in Java 5, `java.util.concurrent` package) is a higher-level replacement for manually creating and managing threads. It decouples **task submission** from **task execution**, allowing you to focus on WHAT to run, not HOW to run it.

### Why the Executor Framework Exists
Before Java 5, every concurrent operation required manually creating `Thread` objects. This leads to three critical problems in production:

| Problem | Impact |
|---|---|
| **Resource waste** | Each thread costs ~1MB memory + ~1ms creation time |
| **No bound on concurrency** | 10,000 requests = 10,000 threads = OOM crash |
| **No task queuing** | When all threads are busy, new tasks are simply lost |
| **No lifecycle management** | No graceful shutdown, thread leak on exceptions |

### Design Pattern: Thread Pool Pattern
The Executor Framework implements the **Thread Pool** pattern — a fixed set of worker threads are created once, and tasks are submitted to a queue. Workers pull tasks from the queue and execute them.

```
Architecture:

Client Code                      Executor Framework
┌─────────────┐              ┌───────────────────────────────┐
│  Task 1     │ ─submit→ │  BlockingQueue         │
│  Task 2     │ ─submit→ │  [Task1][Task2][Task3]  │
│  Task 3     │ ─submit→ │            │               │
└─────────────┘              │  Worker-1  ←─takes task  │
                              │  Worker-2  ←─takes task  │
                              │  Worker-3  (idle)        │
                              └───────────────────────────────┘
```

### When to Use Executor Framework
- **Always** use it instead of raw `new Thread()` in production code
- When you need to bound concurrency (fixed number of threads)
- When tasks should be queued and processed in order
- When you need graceful shutdown capabilities

### When NOT to Use
- Simple one-off background tasks — consider `CompletableFuture.runAsync()` (uses ForkJoinPool internally)
- Reactive systems — use Project Reactor or RxJava instead
- If using Spring Boot, prefer `@Async` annotation with a configured `TaskExecutor`

## 9.1 Why Thread Pools?

Creating raw threads for every task is expensive and dangerous:

```
Problem with raw threads:
1. Thread creation: ~1ms + ~1MB memory per thread
2. 10,000 concurrent requests = 10,000 threads = ~10GB memory → OOM
3. OS thread limit: ~10,000-30,000 threads per process
4. Context switching overhead grows with thread count
5. No control over concurrency level

Solution: Thread Pools
- Reuse a fixed set of threads
- Queue excess tasks
- Bound concurrency
- Manage lifecycle
```

## 9.2 ThreadPoolExecutor Architecture

### Understanding the Constructor Parameters
The `ThreadPoolExecutor` is the core implementation behind all thread pools. Understanding its 7 parameters is essential for production tuning:

```java
public ThreadPoolExecutor(
    int corePoolSize,        // Threads always kept alive
    int maximumPoolSize,     // Max threads under heavy load
    long keepAliveTime,      // How long idle non-core threads survive
    TimeUnit unit,
    BlockingQueue<Runnable> workQueue,   // Queue for waiting tasks
    ThreadFactory threadFactory,         // Custom thread naming
    RejectedExecutionHandler handler    // What to do when queue is full
)
```

### Step-by-Step: How Tasks Are Dispatched
When you submit a task, the ThreadPoolExecutor follows this exact decision tree:
```
New task arrives:
    │
    ├─ Active threads < corePoolSize?
    │   YES → Create new thread, execute task immediately
    │   NO ↓
    │
    ├─ Work queue has space?
    │   YES → Add task to queue (existing threads will pick it up)
    │   NO ↓
    │
    ├─ Active threads < maximumPoolSize?
    │   YES → Create new thread (temporary, expires after keepAliveTime)
    │   NO ↓
    │
    └─ Execute RejectedExecutionHandler
        ├─ AbortPolicy (default): throws RejectedExecutionException
        ├─ CallerRunsPolicy: caller thread executes the task
        ├─ DiscardPolicy: silently drops the task
        └─ DiscardOldestPolicy: drops oldest queued task, retries
```

> **Architect's Note:** The order "core -> queue -> max" surprises almost every team: threads beyond `corePoolSize` are created **only when the queue is full**. A pool configured as `core=10, max=100, queue=10_000` behaves like a 10-thread pool with a 10,000-deep waiting room - under a moderate burst, latency climbs while 90 threads are never created. If you want the pool to grow before tasks wait, use `core == max` (optionally with `allowCoreThreadTimeOut(true)` so idle threads still shrink), or a small queue. Chapter 19.4 shows sizing options.

## 9.3 Thread Pool Types (Executors Factory Methods)

### Choosing the Right Thread Pool Type

| Thread Pool | Core Threads | Max Threads | Queue | Best For |
|---|---|---|---|---|
| `FixedThreadPool` | n | n | Unbounded | Predictable, steady workload |
| `CachedThreadPool` | 0 | ∞ | SynchronousQueue | Bursty, short-lived tasks |
| `SingleThreadExecutor` | 1 | 1 | Unbounded | Sequential tasks |
| `ScheduledThreadPool` | n | n | DelayedWorkQueue | Timed/periodic tasks |

> **Production Warning:** Never use `Executors.newFixedThreadPool()` or `newCachedThreadPool()` in production without understanding their dangers. Both can cause OOM — one via unbounded queues, the other via unbounded thread creation. Always create `ThreadPoolExecutor` directly with bounded queues.

### FixedThreadPool
```java
// Fixed number of threads, unbounded queue
ExecutorService fixed = Executors.newFixedThreadPool(10);

// Internal: new ThreadPoolExecutor(10, 10, 0L, TimeUnit.MILLISECONDS,
//                                  new LinkedBlockingQueue<Runnable>());

// Use when: Predictable, steady workload
// Danger: Unbounded queue can cause OOM if tasks accumulate!
```

### CachedThreadPool
```java
// Creates threads as needed, reuses idle threads, removes after 60s idle
ExecutorService cached = Executors.newCachedThreadPool();

// Internal: new ThreadPoolExecutor(0, Integer.MAX_VALUE, 60L, TimeUnit.SECONDS,
//                                  new SynchronousQueue<Runnable>());

// Use when: Many short-lived tasks with variable load
// Danger: Can create unlimited threads → OOM under burst traffic!
```

### SingleThreadExecutor
```java
// Single thread, unbounded queue, guarantees sequential execution
ExecutorService single = Executors.newSingleThreadExecutor();

// Use when: Tasks must execute in order (event logging, file writing)
// If thread dies, a new one is created automatically
```

> **Architect's Note: per-key ordering without a global bottleneck.** Real systems rarely need *global* ordering; they need ordering **per entity** (all events for order 42 in sequence, different orders in parallel). One single-thread executor serializes everything; a pool loses ordering. The standard answer is a set of single-thread lanes selected by key hash - the same idea as Kafka partitions:

```java
public final class KeyOrderedExecutor implements AutoCloseable {
    private final ExecutorService[] lanes;

    public KeyOrderedExecutor(int laneCount, int queuePerLane, String name) {
        lanes = new ExecutorService[laneCount];
        for (int i = 0; i < laneCount; i++) {
            lanes[i] = new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS,
                    new ArrayBlockingQueue<>(queuePerLane),            // bounded per lane
                    Thread.ofPlatform().name(name + "-lane-" + i).factory(),
                    new ThreadPoolExecutor.AbortPolicy());
        }
    }

    public CompletableFuture<Void> submit(Object key, Runnable task) {
        int lane = Math.floorMod(key.hashCode(), lanes.length);
        return CompletableFuture.runAsync(task, lanes[lane]);  // same key -> same lane
    }

    @Override public void close() {
        for (ExecutorService lane : lanes) lane.shutdown();
        // await termination with a bounded timeout in real code (Chapter 23)
    }
}
```

```
Properties and trade-offs:
  [Y] Events for the same key execute strictly in submission order
  [Y] Different keys run in parallel (up to laneCount)
  [N] A hot key (or a slow task) stalls every other key hashed to its lane
      (head-of-line blocking) -> monitor per-lane queue depth
  [N] Changing laneCount re-maps keys: drain all lanes before resizing
  [N] Ordering only within one JVM -- across replicas you need partitioned input
      (e.g. Kafka keyed by entity ID)
```

### ScheduledThreadPool
```java
ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(5);

// One-time delayed execution
scheduler.schedule(() -> sendReminder(), 30, TimeUnit.MINUTES);

// Fixed-rate: execute every N seconds (regardless of task duration)
scheduler.scheduleAtFixedRate(() -> collectMetrics(), 0, 10, TimeUnit.SECONDS);

// Fixed-delay: wait N seconds AFTER previous execution completes
scheduler.scheduleWithFixedDelay(() -> syncData(), 0, 30, TimeUnit.SECONDS);
```

> **Production Insight:** If a periodic task scheduled with `scheduleAtFixedRate` or `scheduleWithFixedDelay` throws an exception, **all subsequent executions are silently suppressed** - the job simply stops running, and nothing is logged unless you inspect the returned `ScheduledFuture`. Wrap every periodic task body in `try { ... } catch (Exception e) { log + metric }`. Also, `ScheduledThreadPoolExecutor` uses an unbounded delay queue and a fixed core size: long-running tasks delay other scheduled tasks, so keep scheduled bodies short and hand heavy work to a separate bounded executor.

## 9.4 Production Thread Pool Configuration

```java
@Configuration
public class ExecutorConfig {
    
    @Bean("ioExecutor")
    public ExecutorService ioExecutor() {
        int coreCount = Runtime.getRuntime().availableProcessors();
        return new ThreadPoolExecutor(
            coreCount * 2,              // IO tasks: 2x cores
            coreCount * 4,              // Max under burst
            60L, TimeUnit.SECONDS,
            new LinkedBlockingQueue<>(500),  // Bounded queue!
            new ThreadFactory() {
                private final AtomicInteger count = new AtomicInteger(0);
                public Thread newThread(Runnable r) {
                    Thread t = new Thread(r, "io-worker-" + count.incrementAndGet());
                    t.setDaemon(true);
                    return t;
                }
            },
            new ThreadPoolExecutor.CallerRunsPolicy() // Backpressure
        );
    }
    
    @Bean("cpuExecutor")
    public ExecutorService cpuExecutor() {
        int coreCount = Runtime.getRuntime().availableProcessors();
        return new ThreadPoolExecutor(
            coreCount,                  // CPU tasks: exactly cores
            coreCount,                  // No extra threads for CPU work
            0L, TimeUnit.SECONDS,
            new LinkedBlockingQueue<>(100),
            r -> {
                Thread t = new Thread(r, "cpu-worker-" + Thread.activeCount());
                t.setDaemon(true);
                return t;
            },
            new ThreadPoolExecutor.AbortPolicy()
        );
    }
    
    // Graceful shutdown on application stop
    @PreDestroy
    public void shutdown() {
        ioExecutor().shutdown();
        cpuExecutor().shutdown();
        try {
            if (!ioExecutor().awaitTermination(30, TimeUnit.SECONDS)) {
                ioExecutor().shutdownNow();
            }
        } catch (InterruptedException e) {
            ioExecutor().shutdownNow();
        }
    }
}
```

> **Architect's Note:** A few production details worth knowing about this configuration:
> - Spring **infers a destroy method** for `@Bean` methods: if the returned object has a public `close()` or `shutdown()` method, Spring calls it on context close. For an `ExecutorService` that means `shutdown()` (or on JDK 19+, potentially `close()`, which *waits* for tasks) is already called for you - make the behaviour explicit with `@Bean(destroyMethod = "...")` or a `SmartLifecycle` so you control the drain timeout (Chapter 23).
> - The `@PreDestroy` above awaits only `ioExecutor`; `cpuExecutor` is shut down but never awaited, and `Thread.currentThread().interrupt()` is not restored in the catch block.
> - Thread names built from `Thread.activeCount()` are not unique and can repeat; use a per-factory `AtomicInteger` or `Thread.ofPlatform().name("cpu-worker-", 0).factory()` (Java 21).
> - Prefer Spring's `ThreadPoolTaskExecutor` for application pools: it integrates with the context lifecycle, `TaskDecorator` (context propagation, Chapter 21) and Actuator metrics.

### Thread Pool Sizing Guidelines

| Workload | Formula | Rationale |
|---|---|---|
| **CPU-bound** | `cores` | More threads = more context switching, no benefit |
| **IO-bound** | `cores × 2` to `cores × 10` | Threads are mostly waiting on IO |
| **Mixed** | `cores × (1 + wait_time/compute_time)` | Balance CPU usage |
| **Web server** | `100-400` (Tomcat default: 200) | Most time waiting on DB/network |

> **Architect's Note:** These formulas are starting points. In production, derive sizes from measured traffic with Little's Law (`threads in use = arrival rate x time per task`), add headroom so peak utilization stays around 60-75%, and then check the *downstream*: a 200-thread pool in front of a 20-connection database pool simply moves the queue into HikariCP. Chapter 19 walks through complete worked examples.

### Rejection Policies — What Happens When Pool and Queue Are Full

```
All 4 Built-in Rejection Policies:
──────────────────────────────────

1. AbortPolicy (DEFAULT)
   → Throws RejectedExecutionException
   → Use when: task loss is unacceptable, caller must know about failure
   → Problem: can crash caller if not caught

2. CallerRunsPolicy
   → The submitting thread runs the task itself
   → Use when: natural backpressure is desired
   → Effect: slows down the caller, prevents task loss
   → ⭐ RECOMMENDED for most production systems

3. DiscardPolicy
   → Silently drops the task
   → Use when: task is expendable (metrics, analytics)
   → Problem: silent data loss — hard to debug

4. DiscardOldestPolicy
   → Drops the oldest task in the queue, retries current task
   → Use when: latest data matters most (real-time updates)
   → Problem: may discard important long-waiting tasks
```

```java
// Custom rejection handler for production (log + metrics)
public class MonitoredRejectionPolicy implements RejectedExecutionHandler {
    private final LongAdder rejectedCount = new LongAdder();
    
    @Override
    public void rejectedExecution(Runnable r, ThreadPoolExecutor executor) {
        rejectedCount.increment();
        log.warn("Task rejected! Pool: {} active, Queue: {} pending",
            executor.getActiveCount(), executor.getQueue().size());
        
        if (!executor.isShutdown()) {
            // CallerRunsPolicy as fallback — natural backpressure
            r.run();
        }
    }
    
    public long getRejectedCount() { return rejectedCount.sum(); }
}
```

> **Production Insight:** "CallerRunsPolicy is recommended" depends entirely on *who the caller is*. If the submitter is a batch loop, slowing it down is exactly right. If the submitter is a Tomcat request thread, a full pool turns into slow responses on unrelated endpoints; if it is a Kafka listener thread, long caller-run tasks can exceed `max.poll.interval.ms` and trigger a consumer-group rebalance storm (Chapter 27, Case Study 5). Also beware `@Async` methods returning `void`: with `AbortPolicy`, the `RejectedExecutionException` is thrown to the caller of the proxy - make sure something catches, counts and alerts on it.

### Thread Pool Monitoring with Micrometer (Production Essential)

```java
@Configuration
public class ThreadPoolMetrics {

    @Bean
    public MeterBinder threadPoolMetrics(@Qualifier("ioExecutor") ThreadPoolExecutor pool) {
        return registry -> {
            Gauge.builder("threadpool.active", pool, ThreadPoolExecutor::getActiveCount)
                 .tag("pool", "io").register(registry);
            Gauge.builder("threadpool.queue.size", pool, e -> e.getQueue().size())
                 .tag("pool", "io").register(registry);
            Gauge.builder("threadpool.pool.size", pool, ThreadPoolExecutor::getPoolSize)
                 .tag("pool", "io").register(registry);
            FunctionCounter.builder("threadpool.completed", pool,
                 ThreadPoolExecutor::getCompletedTaskCount)
                 .tag("pool", "io").register(registry);
        };
    }
}

// Key Alerts to Set:
// ├─ queue.size > 80% of capacity → pool exhaustion approaching
// ├─ active == maxPoolSize for > 1 min → pool fully loaded
// ├─ rejected count increasing → pool is undersized or has a leak
// └─ completed task rate dropping → possible deadlock or slow tasks
```

> **Production Insight:** Instead of hand-written gauges, Micrometer's `ExecutorServiceMetrics.monitor(registry, executor, "io")` registers a consistent set of meters (`executor.active`, `executor.queued`, `executor.pool.size`, `executor.completed`, plus `executor` and `executor.idle` timers for execution time and queue wait). Use the *returned* wrapped executor so task timing is captured. The single most useful signal is queue wait time (`executor.idle`): it rises before latency SLOs break and tells you whether the problem is "not enough threads" or "tasks got slower" (Chapter 24).

### Virtual Threads (Java 21+) and the Future of Executors

```java
// Traditional thread pool for IO:
ExecutorService ioPool = Executors.newFixedThreadPool(200);  // 200 OS threads

// Virtual thread executor (Java 21+):
ExecutorService virtualPool = Executors.newVirtualThreadPerTaskExecutor();
// Creates a NEW virtual thread for EACH task — millions possible
// No need to size the pool — virtual threads are cheap (~KB each)

// Spring Boot 3.2+ with virtual threads:
// application.properties:
//   spring.threads.virtual.enabled=true
// All Tomcat threads + @Async threads become virtual threads automatically!
```

```
When to switch to virtual threads:
  ✓ IO-bound workloads (REST calls, DB queries, file IO)
  ✓ High-concurrency servers (>1000 concurrent requests)
  ✗ CPU-bound workloads (still need platform thread pools)
  ✗ Code using synchronized heavily (virtual threads pin to carrier)
     → Migrate synchronized → ReentrantLock before using virtual threads
```

> **Architect's Note:** Two qualifications to the checklist above. First, pinning inside `synchronized` was removed in **JDK 24** (JEP 491); on JDK 21-23 it is real, on 24+ it is mostly gone (native frames still pin). Second, "no need to size the pool" is true for *threads* but dangerous for *resources*: a platform pool of 200 was silently limiting concurrent DB queries and partner calls to 200. With a virtual-thread-per-task executor, that limit disappears, so every scarce downstream needs an explicit limit (connection pool with short timeout, `Semaphore`, bulkhead). See Chapter 22.

---

# Chapter 10: CompletableFuture (Java 8+)

## 10.1 What is CompletableFuture?

`CompletableFuture<T>` is a **non-blocking**, **composable**, **chainable** framework for asynchronous programming. It represents a future result that can be completed manually or by a computation.

### Why CompletableFuture Over Future
The old `Future` interface (Java 5) was very limited:

| Limitation of Future | CompletableFuture Solution |
|---|---|
| `get()` blocks the calling thread | `thenApply()`, `thenAccept()` — non-blocking callbacks |
| Cannot chain operations | `thenCompose()`, `thenCombine()` — fluent chaining |
| No exception handling | `exceptionally()`, `handle()` — inline error handling |
| Cannot combine multiple futures | `allOf()`, `anyOf()` — parallel orchestration |
| No manual completion | `complete()`, `completeExceptionally()` |

### When to Use CompletableFuture
- Calling multiple microservices in parallel and combining results
- Non-blocking API responses (reactive-style programming)
- Any scenario where you need to chain async operations

### When NOT to Use
- Simple fire-and-forget tasks — use `@Async` in Spring Boot
- CPU-bound parallel processing on large datasets — use parallel streams or Fork/Join
- Streaming data processing — use Project Reactor or Kafka Streams

### Step-by-Step Execution Flow
```
1. supplyAsync(() -> callServiceA())  → Task submitted to ForkJoinPool
2. .thenApply(result -> transform(result))  → Callback registered (NOT executed yet)
3. .thenCompose(data -> callServiceB(data))  → Another async callback registered
4. .exceptionally(ex -> fallback())  → Error handler registered

Execution happens ONLY when the pool thread processes Step 1.
Steps 2-4 are chained as callbacks — they execute automatically when Step 1 completes.
```

### Design Pattern: Pipeline / Chain of Responsibility
CompletableFuture implements the **Pipeline pattern** — data flows through a chain of transformations, with each stage potentially asynchronous.

### Key API Mental Model
| Method | Analogy | Returns |
|---|---|---|
| `thenApply()` | `map()` in Streams | `CompletableFuture<U>` |
| `thenCompose()` | `flatMap()` in Streams | `CompletableFuture<U>` |
| `thenCombine()` | Joining two parallel paths | `CompletableFuture<V>` |
| `thenAccept()` | `forEach()` in Streams | `CompletableFuture<Void>` |
| `allOf()` | `Promise.all()` in JavaScript | `CompletableFuture<Void>` |
| `anyOf()` | `Promise.race()` in JavaScript | `CompletableFuture<Object>` |

## 10.2 Creating CompletableFutures

### supplyAsync – Returns a value
```java
// Uses ForkJoinPool.commonPool() by default
CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> {
    // Runs in ForkJoinPool thread
    return callExternalApi();
});

// With custom executor
CompletableFuture<String> future = CompletableFuture.supplyAsync(
    () -> callExternalApi(),
    customExecutor  // Better for IO-bound tasks!
);
```

### runAsync – No return value
```java
CompletableFuture<Void> future = CompletableFuture.runAsync(() -> {
    sendNotification(user);
});
```

> **Architect's Note:** Treat the single-argument `supplyAsync(supplier)` / `runAsync(runnable)` as banned in application code. The default executor is `ForkJoinPool.commonPool()` (parallelism `cores - 1`), shared with parallel streams and every library in the JVM; blocking work there starves everyone. Worse, the behaviour depends on the container size: when common-pool parallelism is 1 or less (e.g. a 2-vCPU pod), `CompletableFuture` falls back to creating **a new thread per task**. The same code therefore starves on 4 cores and creates unbounded threads on 2. Enforce an explicit executor with a static-analysis rule (ArchUnit, Error Prone, Sonar).

## 10.3 Transformation and Chaining

### thenApply – Transform result (like map)
```java
CompletableFuture<String> nameFuture = 
    CompletableFuture.supplyAsync(() -> getUserById(123))  // User
        .thenApply(user -> user.getFirstName() + " " + user.getLastName()); // String

// Chain: supplyAsync → User → thenApply → String
```

### thenCompose – Chaining async operations (like flatMap)
```java
// When each step returns a CompletableFuture
CompletableFuture<OrderDetails> detailsFuture = 
    CompletableFuture.supplyAsync(() -> getOrderId(request))     // String
        .thenCompose(orderId -> 
            CompletableFuture.supplyAsync(() -> fetchOrder(orderId)))  // Order
        .thenCompose(order -> 
            CompletableFuture.supplyAsync(() -> enrichWithDetails(order))); // OrderDetails

// thenApply vs thenCompose:
// thenApply:   f(T) → U              (synchronous transformation)
// thenCompose: f(T) → CompletableFuture<U>  (asynchronous chaining)
```

### thenCombine – Combine two independent futures
```java
CompletableFuture<UserProfile> profileFuture = 
    CompletableFuture.supplyAsync(() -> userService.getProfile(userId));
CompletableFuture<List<Order>> ordersFuture = 
    CompletableFuture.supplyAsync(() -> orderService.getOrders(userId));

CompletableFuture<DashboardDTO> dashboardFuture = profileFuture
    .thenCombine(ordersFuture, (profile, orders) -> 
        new DashboardDTO(profile, orders));
```

## 10.4 Combining Multiple Futures

### allOf – Wait for ALL to complete
```java
CompletableFuture<UserProfile> userFuture = 
    CompletableFuture.supplyAsync(() -> userService.getProfile(userId), ioExecutor);
CompletableFuture<List<Order>> ordersFuture = 
    CompletableFuture.supplyAsync(() -> orderService.getRecent(userId), ioExecutor);
CompletableFuture<WalletBalance> walletFuture = 
    CompletableFuture.supplyAsync(() -> walletService.getBalance(userId), ioExecutor);

// Wait for ALL to complete
CompletableFuture<Void> allComplete = CompletableFuture.allOf(
    userFuture, ordersFuture, walletFuture
);

// After all complete, build the response
DashboardDTO dashboard = allComplete.thenApply(v -> new DashboardDTO(
    userFuture.join(),     // Already completed, non-blocking
    ordersFuture.join(),
    walletFuture.join()
)).join();
```

### anyOf – Wait for FIRST to complete
```java
// Call multiple mirrors, use the fastest response
CompletableFuture<Object> fastest = CompletableFuture.anyOf(
    CompletableFuture.supplyAsync(() -> callMirror1()),
    CompletableFuture.supplyAsync(() -> callMirror2()),
    CompletableFuture.supplyAsync(() -> callMirror3())
);

String result = (String) fastest.join(); // Fastest mirror wins
```

> **Architect's Note:** Know the failure semantics of both combinators. `allOf` completes only when **every** future has completed - if one fails after 50 ms and another hangs for 30 s, you learn about the failure after 30 s. For request paths you usually want fail-fast plus cancellation of siblings (Chapter 20.5). `anyOf` completes with the first future to complete **either way** - including the first *failure* - so a mirror that fails fast beats a healthy mirror that answers in 80 ms. If you want "first successful", build it explicitly and cancel the losers.

## 10.5 Exception Handling

### exceptionally – Handle exceptions
```java
CompletableFuture<UserProfile> resilientFuture = 
    CompletableFuture.supplyAsync(() -> userService.getProfile(userId))
        .exceptionally(ex -> {
            log.error("Failed to fetch profile", ex);
            return UserProfile.defaultProfile(); // Fallback
        });
```

### handle – Handle result OR exception
```java
CompletableFuture<ApiResponse> responseFuture = 
    CompletableFuture.supplyAsync(() -> callExternalApi())
        .handle((result, exception) -> {
            if (exception != null) {
                return ApiResponse.error(exception.getMessage());
            }
            return ApiResponse.success(result);
        });
```

### whenComplete – Side-effect after completion (no transformation)
```java
CompletableFuture.supplyAsync(() -> processPayment(order))
    .whenComplete((result, exception) -> {
        if (exception != null) {
            alertService.sendAlert("Payment failed: " + exception);
        } else {
            metricsService.recordPayment(result);
        }
    });
```

> **Production Insight:** In dependent stages, the exception you receive is usually **wrapped in a `CompletionException`** (and `join()` throws `CompletionException`, while `get()` throws `ExecutionException`). Code such as `exceptionally(ex -> ex instanceof TimeoutException ? fallback : rethrow)` silently fails to match because `ex` is a `CompletionException` whose *cause* is the `TimeoutException`. Unwrap before deciding:
>
> ```java
> static Throwable unwrap(Throwable t) {
>     while ((t instanceof CompletionException || t instanceof ExecutionException)
>             && t.getCause() != null) {
>         t = t.getCause();
>     }
>     return t;
> }
> ```
>
> Also note that `whenComplete` does **not** recover: the returned future still completes exceptionally. Use `handle` or `exceptionally` when you mean to substitute a value.

## 10.6 Full Production Example: Microservice Aggregation

```java
@Service
public class OrderAggregationService {
    
    @Autowired @Qualifier("ioExecutor")
    private ExecutorService ioExecutor;
    
    public CompletableFuture<OrderDetailsResponse> getOrderDetails(Long orderId) {
        
        // Step 1: Fetch order (required)
        CompletableFuture<Order> orderFuture = CompletableFuture
            .supplyAsync(() -> orderService.findById(orderId), ioExecutor);
        
        // Step 2: In parallel, fetch customer AND payment details
        CompletableFuture<Customer> customerFuture = orderFuture
            .thenComposeAsync(order -> CompletableFuture
                .supplyAsync(() -> customerService.findById(order.getCustomerId()), ioExecutor));
        
        CompletableFuture<List<Payment>> paymentsFuture = CompletableFuture
            .supplyAsync(() -> paymentService.findByOrderId(orderId), ioExecutor);
        
        CompletableFuture<ShippingInfo> shippingFuture = CompletableFuture
            .supplyAsync(() -> shippingService.getStatus(orderId), ioExecutor)
            .exceptionally(ex -> ShippingInfo.unknown()); // Graceful fallback
        
        // Step 3: Combine all results
        return CompletableFuture.allOf(orderFuture, customerFuture, paymentsFuture, shippingFuture)
            .thenApply(v -> OrderDetailsResponse.builder()
                .order(orderFuture.join())
                .customer(customerFuture.join())
                .payments(paymentsFuture.join())
                .shipping(shippingFuture.join())
                .build())
            .exceptionally(ex -> {
                log.error("Failed to build order details for {}", orderId, ex);
                throw new OrderDetailsException("Failed to aggregate order details", ex);
            });
    }
}
```

### CompletableFuture Timeout Handling (Java 9+)

```java
// orTimeout — throws TimeoutException if not completed within duration
CompletableFuture<ApiResponse> response = CompletableFuture
    .supplyAsync(() -> callSlowApi(), ioExecutor)
    .orTimeout(5, TimeUnit.SECONDS);  // Throws TimeoutException after 5s

// completeOnTimeout — provides a default value on timeout
CompletableFuture<ApiResponse> response = CompletableFuture
    .supplyAsync(() -> callSlowApi(), ioExecutor)
    .completeOnTimeout(ApiResponse.defaultValue(), 5, TimeUnit.SECONDS);

// Production pattern: timeout + fallback + logging
CompletableFuture<UserProfile> profile = CompletableFuture
    .supplyAsync(() -> userService.getProfile(userId), ioExecutor)
    .completeOnTimeout(UserProfile.anonymous(), 3, TimeUnit.SECONDS)
    .whenComplete((result, ex) -> {
        if (ex != null) {
            log.warn("Profile fetch failed for user {}: {}", userId, ex.getMessage());
            metrics.counter("profile.fetch.failure").increment();
        }
    });
```

> **Architect's Note:** `orTimeout` and `completeOnTimeout` complete the *future*; they do **not** stop the *work*. The task keeps running on `ioExecutor`, holding a thread (and perhaps a DB connection) until the underlying call returns. Under a hung dependency, every timed-out request leaves a zombie task behind, the pool saturates, and the outage looks like "pool too small". Also, `cancel(true)` on a `CompletableFuture` ignores the interrupt flag and does not interrupt the worker. Always pair future-level timeouts with **IO-level timeouts** (HTTP client request timeout, JDBC query timeout) that actually release the thread. Note too that in the production pattern above, `completeOnTimeout` substitutes a value *before* `whenComplete`, so the timeout case is never logged as a failure - record timeouts explicitly if you need to see them. Details in Chapter 20.4.

### CompletableFuture Anti-Patterns

```java
// ❌ ANTI-PATTERN 1: Using join()/get() inside a CompletableFuture chain
CompletableFuture.supplyAsync(() -> {
    String result = otherFuture.join();  // BLOCKS the ForkJoinPool thread!
    return process(result);
});
// FIX: Use thenCompose() to chain dependent futures

// ❌ ANTI-PATTERN 2: Using common pool for IO-bound tasks
CompletableFuture.supplyAsync(() -> dbQuery());  // Blocks FJP common pool!
// FIX: Always pass custom executor for IO tasks
CompletableFuture.supplyAsync(() -> dbQuery(), ioExecutor);

// ❌ ANTI-PATTERN 3: Ignoring exceptions
CompletableFuture.supplyAsync(() -> riskyOperation())
    .thenApply(r -> transform(r));  // Exception is silently swallowed!
// FIX: Always add exception handling
    .exceptionally(ex -> {
        log.error("Operation failed", ex);
        return fallbackValue();
    });

// ❌ ANTI-PATTERN 4: Not understanding *Async variants
thenApply(fn)       // Runs fn on SAME thread that completed the previous stage
thenApplyAsync(fn)  // Runs fn on ForkJoinPool.commonPool()
thenApplyAsync(fn, executor)  // Runs fn on custom executor ← PREFER THIS
// In production, always use the *Async variant with a custom executor
// to avoid unpredictable thread behavior
```

> **Architect's Note:** Precisely: a non-async stage (`thenApply`, `thenAccept`, ...) runs on whichever thread *completes* the previous stage - or, if the previous stage is already complete when you attach it, **on the thread that attaches it** (often your request thread). That is usually fine for cheap transformations and it avoids a thread hop. The danger is attaching expensive or blocking callbacks to futures completed by special threads: an HTTP client's selector thread, a Netty event loop, or the scheduler thread that fires `orTimeout`. Blocking there stalls every other connection or timeout in the JVM. Rule: cheap pure transformations -> non-async variant; anything that blocks or is CPU-heavy -> `*Async(fn, executor)`.

---

# Chapter 11: Fork/Join Framework

## 11.1 What is Fork/Join?

The Fork/Join framework (Java 7+) is designed for **divide-and-conquer** parallelism. It breaks a large task into smaller subtasks, executes them in parallel, and combines the results.

### Why Fork/Join Over Regular Thread Pools
Regular thread pools work well for independent tasks. But when a task needs to **recursively split itself** into subtasks and then **combine results**, a regular thread pool deadlocks — parent tasks block waiting for child results, but child tasks are stuck in the queue.

Fork/Join solves this with the **work-stealing algorithm** — idle threads steal work from busy threads' queues, preventing deadlock and maximizing CPU utilization.

### When to Use Fork/Join
- **Large array/collection processing** — summing, sorting, searching
- **Recursive divide-and-conquer** algorithms (merge sort, quicksort)
- CPU-intensive computations that can be split evenly

### When NOT to Use Fork/Join
- **IO-bound tasks** — blocked threads waste the pool
- **Small datasets** — splitting overhead exceeds parallel benefit
- **Uneven task sizes** — one large subtask blocks everything
- In most cases, **parallel streams** are simpler and use Fork/Join internally

### Architecture
```
ForkJoinPool
│
├─ RecursiveTask<V>  → returns a value (like Callable)
└─ RecursiveAction   → no return value (like Runnable)

Each worker thread has its own deque (double-ended queue):
- Takes tasks from the HEAD of its own deque
- Steals tasks from the TAIL of other threads' deques
```

### Core Components
- **ForkJoinPool** — Specialized thread pool with work-stealing
- **RecursiveTask\<V\>** — Fork/join task that returns a result
- **RecursiveAction** — Fork/join task with no result (void)
- **Work Stealing** — Idle threads steal tasks from busy threads' queues

### Work-Stealing Algorithm
```
Thread 1 queue:  [Task-A] [Task-B] [Task-C]     ← Takes from head
Thread 2 queue:  [Task-D]                        ← Done with its tasks
Thread 3 queue:  [Task-E] [Task-F] [Task-G]

Work Stealing:
Thread 2 is idle → steals Task-G from Thread 3's tail

Thread 1 queue:  [Task-A] [Task-B] [Task-C]
Thread 2 queue:  [Task-G]                        ← Stolen from Thread 3!
Thread 3 queue:  [Task-E] [Task-F]               ← Task-G removed from tail
```

> **Architect's Note:** `ForkJoinPool.commonPool()` is a JVM-wide shared resource: parallel streams, default `CompletableFuture` async stages, some library internals and (indirectly) other teams' code all use it. In a web service it should be treated like the CPU itself - reserved for short, non-blocking, CPU-bound work. If a module needs Fork/Join for heavy computation, give it a dedicated `ForkJoinPool` with an explicit parallelism and lifecycle, so that a large batch computation cannot add latency to unrelated request handling.

## 11.2 RecursiveTask Example: Parallel Sum

```java
public class ParallelSumTask extends RecursiveTask<Long> {
    private static final int THRESHOLD = 10_000;
    private final long[] array;
    private final int start;
    private final int end;
    
    public ParallelSumTask(long[] array, int start, int end) {
        this.array = array;
        this.start = start;
        this.end = end;
    }
    
    @Override
    protected Long compute() {
        int length = end - start;
        
        // Base case: small enough to compute directly
        if (length <= THRESHOLD) {
            long sum = 0;
            for (int i = start; i < end; i++) {
                sum += array[i];
            }
            return sum;
        }
        
        // Divide: split into two subtasks
        int mid = start + length / 2;
        ParallelSumTask leftTask = new ParallelSumTask(array, start, mid);
        ParallelSumTask rightTask = new ParallelSumTask(array, mid, end);
        
        leftTask.fork();    // Submit left task to ForkJoinPool
        Long rightResult = rightTask.compute();  // Compute right in current thread
        Long leftResult = leftTask.join();       // Wait for left result
        
        // Combine results
        return leftResult + rightResult;
    }
}

// Usage
long[] data = new long[10_000_000]; // 10 million elements
Arrays.fill(data, 1L);

ForkJoinPool pool = new ForkJoinPool(); // Default: cores threads
Long result = pool.invoke(new ParallelSumTask(data, 0, data.length));
System.out.println("Sum: " + result); // 10,000,000
```

## 11.3 RecursiveAction Example: Parallel File Processing

```java
public class FileProcessorAction extends RecursiveAction {
    private static final int THRESHOLD = 10;
    private final List<File> files;
    
    public FileProcessorAction(List<File> files) {
        this.files = files;
    }
    
    @Override
    protected void compute() {
        if (files.size() <= THRESHOLD) {
            // Process files sequentially
            for (File file : files) {
                processFile(file);
            }
        } else {
            int mid = files.size() / 2;
            FileProcessorAction left = new FileProcessorAction(files.subList(0, mid));
            FileProcessorAction right = new FileProcessorAction(files.subList(mid, files.size()));
            invokeAll(left, right);  // Fork both, wait for both
        }
    }
    
    private void processFile(File file) {
        // Parse, transform, index, etc.
        log.info("Processing {} on {}", file.getName(), Thread.currentThread().getName());
    }
}
```

---

# Chapter 12: Parallel Streams

### What are Parallel Streams?
Parallel Streams allow you to process collections using **multiple threads automatically** with a single API change: `.stream()` → `.parallelStream()`. Under the hood, parallel streams use the **Fork/Join framework** to split, process, and combine data.

### Why Parallel Streams Exist
Parallel streams make data parallelism accessible without manually managing threads, pools, or synchronization. They are ideal for **data-parallel** operations where the same transformation is applied to every element independently.

### How Parallel Streams Work Internally
```
1. The stream source provides a Spliterator
2. The Spliterator splits the data into roughly equal chunks
3. Each chunk is wrapped in a ForkJoinTask
4. Tasks are submitted to ForkJoinPool.commonPool()
5. Worker threads process chunks independently
6. Results are combined using the Collector's combiner function

   Source:     [1, 2, 3, 4, 5, 6, 7, 8]
   Split:      [1,2,3,4]   [5,6,7,8]
   Split:      [1,2][3,4]  [5,6][7,8]
   Process:     T-1  T-2    T-3  T-4
   Combine:       10          26
   Final:            36
```

> **Critical Warning:** Parallel streams use `ForkJoinPool.commonPool()`, which is shared by the **entire JVM**. If your parallel stream blocks (e.g., on I/O), it starves ALL other parallel streams in the application.

### Decision Guide: When to Use Parallel Streams
| Condition | Use Parallel? | Why |
|---|---|---|
| Dataset > 100K elements AND CPU-bound | **Yes** | Meaningful speedup |
| Dataset < 10K elements | **No** | Split/merge overhead > benefit |
| I/O operations (REST, DB) | **No** | Blocks shared pool |
| Order-dependent logic | **Caution** | May break ordering |
| Shared mutable state | **NEVER** | Race conditions |
| ArrayList source | **Yes** | Good random-access splitting |
| LinkedList source | **No** | Poor splitting (sequential only) |

## 12.1 stream() vs parallelStream()

```java
List<Order> orders = orderRepository.findAll(); // 100,000 orders

// Sequential stream — single thread
long count = orders.stream()
    .filter(o -> o.getAmount() > 100)
    .count();

// Parallel stream — uses ForkJoinPool.commonPool()
long count = orders.parallelStream()
    .filter(o -> o.getAmount() > 100)
    .count();
```

## 12.2 How Parallel Streams Work

```
parallelStream() internally:
1. Spliterator splits the source into chunks
2. Each chunk is submitted to ForkJoinPool.commonPool()
3. Each thread processes its chunk independently
4. Results are combined using the collector's combiner

Data:  [1, 2, 3, 4, 5, 6, 7, 8]
       ↓ split
[1, 2, 3, 4]    [5, 6, 7, 8]
  ↓ split          ↓ split
[1,2] [3,4]    [5,6] [7,8]
  ↓     ↓        ↓     ↓
 T-1   T-2      T-3   T-4    ← Each thread processes its chunk
  ↓     ↓        ↓     ↓
 3      7       11     15     ← Partial results
  ↓     ↓        ↓     ↓
    10              26        ← Combiner merges results
         ↓
         36                   ← Final result
```

## 12.3 When to Use Parallel Streams

### ✅ Good Candidates
```java
// 1. CPU-heavy computation on large datasets
List<Double> results = largeDataset.parallelStream()
    .map(data -> performHeavyCalculation(data)) // CPU-bound
    .collect(Collectors.toList());

// 2. Embarrassingly parallel operations (no shared state)
long total = sales.parallelStream()
    .mapToDouble(Sale::getAmount)
    .sum();
```

### ❌ When NOT to Use
```java
// 1. Small datasets — overhead > benefit
List<String> small = List.of("a", "b", "c");
small.parallelStream().map(String::toUpperCase); // SLOWER than sequential!

// 2. IO-bound operations — blocks ForkJoinPool threads
orders.parallelStream()
    .map(order -> restTemplate.getForObject(url, Response.class)) // BAD!
    .collect(Collectors.toList());
// Blocks commonPool threads, starving other parallel streams!

// 3. Ordered operations where order matters
// parallelStream may not maintain encounter order for unordered sources

// 4. Operations with shared mutable state
List<String> results = new ArrayList<>(); // NOT thread-safe!
data.parallelStream()
    .map(this::transform)
    .forEach(results::add); // RACE CONDITION!

// FIX: Use collect() instead
List<String> results = data.parallelStream()
    .map(this::transform)
    .collect(Collectors.toList()); // Thread-safe collector
```

## 12.4 Custom ForkJoinPool for Parallel Streams
```java
// Don't pollute the common pool with IO-bound tasks
ForkJoinPool customPool = new ForkJoinPool(20); // 20 threads for IO

List<ApiResponse> results = customPool.submit(() -> 
    urls.parallelStream()
        .map(url -> callApi(url))
        .collect(Collectors.toList())
).get();

customPool.shutdown();
```

> **Architect's Note:** Running a parallel stream inside `customPool.submit(...)` works because stream tasks fork into the pool of the calling worker thread - but this is an **implementation behaviour, not a documented contract** of the Stream API. It is acceptable for CPU-bound work with a long-lived, shared custom pool. It is a poor fit for IO: creating a pool per call (as above) costs thread creation every time, and the parallelism of a stream over IO is still governed by Fork/Join splitting, not by your downstream's capacity. For IO fan-out, use an executor sized for the downstream (or virtual threads plus a `Semaphore`) and plain `CompletableFuture`s.
>
> In request-serving code, parallel streams are rarely a win at all: 200 concurrent requests each running a parallel stream compete for the same `cores - 1` common-pool workers, so per-request latency barely improves while tail latency becomes unpredictable. Reserve parallel streams for batch jobs and offline computation.

### Guidelines

| Scenario | Use Parallel? | Reason |
|---|---|---|
| < 10,000 elements | No | Split/merge overhead exceeds benefit |
| CPU-bound, >100K elements | **Yes** | Significant speedup |
| IO-bound (REST/DB) | **No** | Blocks common pool |
| Ordered output critical | Caution | May need `forEachOrdered()` |
| Shared mutable state | **No** | Race conditions |
| ArrayList source | **Yes** | Good spliterator (random access) |
| LinkedList source | **No** | Poor spliterator (sequential access) |

### The N×Q Model for Parallel Stream Decisions

Doug Lea (creator of `java.util.concurrent`) proposed the **N×Q > 10,000** rule:

```
N = number of elements
Q = cost of each operation (in CPU cycles)

Use parallel stream ONLY when N × Q > 10,000

Examples:
  10 elements × filter (Q=10)     = 100        → SEQUENTIAL
  1,000 elements × sort (Q=100)   = 100,000    → PARALLEL ✓
  100,000 elements × map (Q=5)    = 500,000    → PARALLEL ✓
  50 elements × ML inference (Q=10,000) = 500K  → PARALLEL ✓

How to estimate Q:
  • Simple filter/map: Q ≈ 1-10
  • String operations: Q ≈ 10-100
  • Parsing/serialization: Q ≈ 100-1,000
  • Complex computations: Q ≈ 1,000-100,000
```

### Source Data Structure Spliterator Quality

```
Data Source Spliterator Quality (affects parallel stream performance):
─────────────────────────────────────────────────────────────────────

Excellent spliterators (split evenly, random access):
  • ArrayList, arrays → split in O(1) at midpoint
  • IntStream.range()  → split in O(1)
  • TreeMap, HashSet   → reasonable splitting

Poor spliterators (sequential access only):
  • LinkedList         → must traverse to find midpoint O(n)
  • Stream.iterate()   → cannot split at all (processes sequentially)
  • BufferedReader.lines() → poor splitting
  • Custom Iterators   → depends on implementation

If you have a custom data source:
  Implement your own Spliterator for optimal parallel performance.
```

```java
// Custom Spliterator example for a time-series database
public class TimeSeriesSpliterator implements Spliterator<DataPoint> {
    private final DataPoint[] data;
    private int current;
    private int end;
    
    @Override
    public Spliterator<DataPoint> trySplit() {
        int mid = (current + end) >>> 1;  // Split in half
        if (mid == current) return null;  // Too small to split
        TimeSeriesSpliterator prefix = new TimeSeriesSpliterator(data, current, mid);
        current = mid;
        return prefix;
    }
    
    @Override
    public long estimateSize() { return end - current; }
    
    @Override
    public int characteristics() {
        return SIZED | SUBSIZED | ORDERED | NONNULL | IMMUTABLE;
    }
    
    @Override
    public boolean tryAdvance(Consumer<? super DataPoint> action) {
        if (current < end) {
            action.accept(data[current++]);
            return true;
        }
        return false;
    }
}

// Usage: create a parallel stream from custom spliterator
Stream<DataPoint> parallelTimeSeries = StreamSupport.stream(
    new TimeSeriesSpliterator(data, 0, data.length), true  // true = parallel
);
```

### Fork/Join: Threshold Selection Guidelines

Choosing the right threshold (when to stop splitting and process sequentially) is critical for Fork/Join performance:

```
Threshold Selection Rules of Thumb:
───────────────────────────────────

1. Start with: threshold = N / (parallelism × 4)
   where N = total elements, parallelism = available cores
   Example: 1,000,000 elements on 8 cores → threshold ≈ 31,250

2. Benchmark with different thresholds:
   Too high:  not enough parallelism (few tasks, some cores idle)
   Too low:   too many tasks (overhead of forking exceeds computation)
   Sweet spot: tasks take 100μs to 10ms each

3. Consider the cost of your computation:
   Cheap operations (sum, filter): threshold = 10,000 - 100,000
   Expensive operations (crypto, ML): threshold = 10 - 100

4. ManagedBlocker for blocking inside ForkJoinPool:
   If your task MUST block (e.g., waiting for IO), use ManagedBlocker
   to tell the pool to create a compensation thread.
```

```java
// ManagedBlocker: safely block inside ForkJoinPool
ForkJoinPool.managedBlock(new ForkJoinPool.ManagedBlocker() {
    private boolean done = false;
    
    @Override
    public boolean block() throws InterruptedException {
        // This blocks — but ForkJoinPool knows and can compensate
        result = blockingApiCall();
        done = true;
        return true;
    }
    
    @Override
    public boolean isReleasable() {
        return done;
    }
});
// ForkJoinPool creates a temporary compensation thread so other
// tasks don't starve while this task blocks.
```

---
