
# Chapter 15: Experience-Based Questions (With Model Answers)

These decide **senior vs mid-level**. Prepare 4-5 real stories from your work and adapt them. The model answers below show the **shape** -- replace details with your own true experience.

### Q124. "Tell me about yourself / your current project."
**Structure (90 seconds):** role and years -> domain and system -> your ownership -> tech stack -> one achievement with a number -> why this role.
> "I am a backend engineer with 6 years in Java and Spring Boot, currently at a retail company where I own the order and payment services. The platform has about 25 microservices on Kubernetes, with Kafka for events and PostgreSQL. I designed the checkout saga with the outbox pattern, which removed lost-order incidents completely, and I reduced checkout p99 latency from 1.8 s to 350 ms. I enjoy solving reliability and performance problems, which is why this role interests me."

**Be ready to draw:** the architecture of your project on a whiteboard -- gateway, services, DBs, Kafka topics, cache, and the flow of one main request.

### Q125. "Describe the most difficult production issue you solved."
> **S:** "During a sale, order APIs started timing out and the whole site degraded."
> **T:** "I was on call and owned order-service."
> **A:** "Traces showed requests waiting on a Hikari connection. A thread dump confirmed 200 threads blocked on the pool. The root cause was a new 'loyalty points' call made **inside** a `@Transactional` method -- each request held a DB connection while waiting on a slow external API. I moved the call outside the transaction, added a 500 ms timeout and a circuit breaker, and as an immediate fix we turned the feature flag off."
> **R:** "Recovered in 15 minutes; after the fix p99 was stable under 2x load in a test. I added a rule to our review checklist: no remote calls inside transactions, and an alert on connection-pool pending threads."

### Q126. "Tell me about a design decision you made and its trade-offs."
Talk about something real: choosing Kafka vs REST for a flow, outbox vs direct publish, splitting a service, adding a cache. Always mention: **options considered, why you chose, what you gave up, how you validated it.** Interviewers love: *"We chose eventual consistency, so we had to add a 'pending' state in the UI."*

### Q127. "How did you improve performance of an application?"
Give **measurement first**: "We profiled with ... and found ...". Common real wins: N+1 fix, missing index, caching reference data, batch processing, parallel downstream calls, pagination, reducing payload size, connection pool tuning. End with numbers (latency, throughput, cost).

### Q128. "Tell me about a mistake you made / a failure."
Pick a real, technical one (a migration that locked a table, a missing timeout, a bad cache invalidation). Show: ownership (no blaming), quick mitigation, root-cause fix, **what you changed in the process** so it cannot happen again. Avoid "I work too hard".

### Q129. "How do you handle disagreements with your team or architect?"
> "I bring data rather than opinions -- a small proof of concept or benchmark. We list trade-offs together and agree on decision criteria. If the decision goes the other way, I commit to it fully and we record it in an ADR so it can be revisited with new facts."

### Q130. "How do you review code? What do you look for?"
Correctness and edge cases, transactions and concurrency, error handling and timeouts, security (input validation, authorization, secrets), performance (N+1, unbounded queries), tests, readability and naming, backward compatibility of APIs/DB changes. Be kind and specific; automate style with linters.

### Q131. "How do you ensure quality in your releases?"
Unit + integration tests (Testcontainers) in CI, contract tests, code review, static analysis, feature flags, canary releases with automatic rollback, dashboards and alerts per service, post-release monitoring for 30 minutes.

### Q132. "How do you mentor juniors / lead a team?" (Lead/Architect)
Pair programming on real tasks, clear coding standards, design reviews where juniors present, small ownership areas that grow, regular feedback. Give an example of someone who grew.

### Q133. "How do you estimate and handle tight deadlines?"
Break work into small tasks, estimate with uncertainty, flag risks early, negotiate scope (MVP first) rather than quality, keep stakeholders updated. Example: "We shipped the core flow on time and moved reporting to the next sprint."

### Q134. "Why do you want to leave / why this company?"
Positive and forward-looking: growth, scale, technology, domain. Never criticise the current employer.

### Q135. "Do you have questions for us?" (Always say yes)
- "What does a typical production incident look like here, and how is on-call handled?"
- "How are architecture decisions made and documented?"
- "What would success look like for this role after 6 months?"
- "What is the biggest technical challenge the team faces right now?"

---

# Chapter 16: Rapid-Fire Round (One-Line Answers)

| Question | Answer |
|---|---|
| Default capacity / load factor of HashMap? | 16 / 0.75 |
| When does a HashMap bucket become a tree? | 8+ entries in a bucket and table size >= 64 |
| Can a HashMap have null key? ConcurrentHashMap? | Yes, one / No nulls at all |
| Default GC since Java 9? | G1 |
| `wait()` vs `sleep()`? | `wait` releases the monitor and needs `synchronized`; `sleep` keeps locks |
| `Runnable` vs `Callable`? | Callable returns a value and can throw checked exceptions |
| `submit()` vs `execute()`? | submit returns a Future (exceptions captured in it); execute does not |
| What is a daemon thread? | Background thread that does not keep the JVM alive |
| `Comparable` vs `Comparator` method? | `compareTo(T)` vs `compare(T, T)` |
| What makes a functional interface? | Exactly one abstract method (`@FunctionalInterface` optional) |
| `findFirst` vs `findAny`? | findAny may return any element (faster in parallel) |
| Default bean scope? | Singleton |
| `@RestController` = ? | `@Controller` + `@ResponseBody` |
| Default `@Transactional` propagation? | REQUIRED |
| Default rollback rule? | Unchecked exceptions and Errors |
| `@Valid` vs `@Validated`? | `@Validated` supports validation groups and method validation on classes |
| PUT vs PATCH? | PUT replaces the full resource (idempotent); PATCH partial update |
| 401 vs 403? | 401 not authenticated; 403 authenticated but not allowed |
| 200 vs 201 vs 202 vs 204? | OK / Created / Accepted for async processing / No content |
| Which HTTP methods are idempotent? | GET, PUT, DELETE, HEAD, OPTIONS |
| JPA `getReferenceById` vs `findById`? | Proxy without SQL vs immediate SELECT |
| Default fetch of `@ManyToOne`? | EAGER (change to LAZY) |
| What disables Hibernate insert batching? | `GenerationType.IDENTITY` |
| Kafka ordering guarantee? | Per partition only; same key -> same partition |
| Max active consumers in a group? | Number of partitions |
| CAP theorem in one line? | During a network partition, choose consistency or availability |
| Liveness vs readiness? | Restart if stuck vs send traffic only if ready |
| Clustered index in InnoDB? | The primary key |
| `UNION` vs `UNION ALL`? | UNION removes duplicates (slower); UNION ALL keeps all |
| `COUNT(*)` vs `COUNT(col)`? | All rows vs non-null values of col |
| `CHAR` vs `VARCHAR`? | Fixed length (padded) vs variable length |
| MySQL default isolation? | REPEATABLE READ |
| Optimistic lock exception in JPA? | `OptimisticLockException` (Spring: `ObjectOptimisticLockingFailureException`) |
| Circuit breaker states? | CLOSED, OPEN, HALF_OPEN |
| 12-factor: where does config live? | In the environment |

---

# Chapter 17: Final Preparation Checklist

## 17.1 Topics You Must Be Able to Explain Without Notes

- HashMap internals, ConcurrentHashMap, equals/hashCode contract
- JVM memory, GC basics, OOM investigation
- Thread pools, CompletableFuture, synchronized vs volatile vs atomic, deadlock
- Streams: groupingBy, partitioningBy, flatMap, toMap with merge function
- Spring IoC/DI, bean lifecycle, auto-configuration, `@Transactional` pitfalls, global exception handling
- JPA: N+1, lazy loading, entity states, optimistic locking, batching
- Microservices: boundaries, sync vs async, saga, outbox, idempotency, circuit breaker, gateway, tracing
- SQL: joins, indexes, isolation levels, window functions, Nth highest salary, deadlocks

## 17.2 Your Personal Story Bank (fill these in)

| Story | Use it for |
|---|---|
| A production incident you solved | "Difficult problem", "debugging", "pressure" |
| A performance improvement with numbers | "Optimisation", "impact" |
| A design decision with trade-offs | "Architecture", "leadership" |
| A mistake and what you changed | "Failure", "learning" |
| A disagreement resolved with data | "Teamwork", "conflict" |
| Mentoring someone | "Leadership" (senior/lead roles) |

## 17.3 During the Interview

1. Repeat/clarify the question in one line -- it gives you thinking time.
2. Start with the short answer, then go deeper; watch the interviewer for "enough" signals.
3. Use a real example from your project whenever possible.
4. Mention trade-offs -- it is the clearest signal of seniority.
5. For coding: talk while you code, start simple, then optimise, test with an edge case.
6. If stuck, reason aloud; partial structured thinking scores better than silence.

**Remember:** Interviewers are not looking for someone who knows everything. They are looking for someone who **understands deeply, thinks clearly, and has done real work.** This guide gives you the first two -- your stories give the third.
