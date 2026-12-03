---
pdf_options:
  format: A4
  margin:
    top: 12mm
    bottom: 12mm
    left: 11mm
    right: 11mm
  printBackground: true
---

<style>
body { font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 9.5pt; line-height: 1.42; color: #1f2328; }
p, ul, ol { margin: 4px 0 6px; }
li { margin: 1px 0; }
h1 { color: #1a237e; border-bottom: 2px solid #1a237e; padding-bottom: 4px; margin: 18px 0 8px; font-size: 17pt; break-after: avoid; }
h2 { color: #283593; margin: 14px 0 6px; font-size: 13pt; break-after: avoid; }
h3 { color: #3949ab; margin: 10px 0 4px; font-size: 11pt; break-after: avoid; }
h4 { color: #5c6bc0; margin: 8px 0 3px; font-size: 10pt; break-after: avoid; }
code { font-family: 'Consolas', 'Courier New', monospace; font-size: 8.2pt; }
pre { background: #f6f8fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 6px 9px; margin: 6px 0; overflow-x: auto; font-size: 8pt; line-height: 1.3; white-space: pre-wrap; }
pre code { font-family: 'Consolas', 'Courier New', monospace; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 8.6pt; }
th { background: #1a237e; color: white; padding: 4px 7px; text-align: left; }
td { border: 1px solid #e0e0e0; padding: 3px 7px; vertical-align: top; }
tr { break-inside: avoid; }
tr:nth-child(even) { background: #f5f5f5; }
blockquote { border-left: 4px solid #ff9800; background: #fff3e0; padding: 4px 12px; margin: 6px 0; }
hr { border: 0; border-top: 1px solid #ddd; margin: 8px 0; }
pre, .markdown-body pre { padding: 6px 9px !important; margin: 6px 0 !important; border-radius: 4px !important; }
pre code, pre code.hljs, .hljs { padding: 0 !important; background: transparent !important; font-size: 8pt !important; }
:not(pre) > code { padding: 0 3px !important; font-size: 8.2pt !important; }
table th, table td { padding: 3px 7px !important; }
.markdown-body, body { max-width: none !important; }
</style>

# Mastering Hibernate ORM & Spring Data JPA -- Internals, Architecture, and Enterprise Usage Guide

---

**Author:** Senior Java Architect
**Target Audience:** Java developers with 3+ years of experience aiming for senior/architect-level roles
**Prerequisites:** Core Java, Spring Boot, SQL fundamentals, JDBC basics

---

# Table of Contents

1. Introduction to ORM
2. What is Hibernate
3. Hibernate Core Architecture
4. Entity Mapping
5. Hibernate Entity Lifecycle
6. Associations in Hibernate
7. Fetching Strategies
8. Hibernate Query Methods
9. Transaction Management
10. Spring Data JPA Introduction
11. Spring Data JPA Architecture
12. Spring Data JPA Repositories
13. Query Methods in Spring Data JPA
14. Custom Queries
15. Pagination and Sorting
16. Spring Data JPA Specifications
17. Performance Optimization
18. Hibernate Caching
19. Common Performance Problems
20. Real Production Scenario
21. Microservices Data Strategy
22. Build It Yourself -- User Management with JPA
23. Persistence Context -- The Heart of Hibernate
24. persist, merge, save -- Saving Entities Correctly
25. Proxies and Lazy Loading -- How It Really Works
26. Identifiers, equals() and hashCode()
27. Writing Data Fast -- Batching and Bulk Work
28. Locking and Concurrency -- Stopping Lost Updates
29. Fetching Mastery -- Getting Exactly the Data You Need
30. Inheritance Mapping -- Which Strategy and What SQL You Get
31. Useful Modern Hibernate Features
32. Running Hibernate in Production
33. Common Hibernate Exceptions -- What They Mean and How to Fix
34. Quick Revision -- Hibernate in 30 Lines
35. Design Patterns Used
36. Best Practices
37. Interview Questions (100+)
38. Coding Exercises (20)

---

# Part 1: Introduction to ORM

## 1.1 What is ORM (Object Relational Mapping)?

**ORM** is a programming technique that maps objects in an object-oriented language (Java) to rows in a relational database. Instead of writing raw SQL and manually mapping ResultSets to Java objects, ORM frameworks handle this automatically.

### Deep Theory: Why ORM Was Invented

**The Core Problem:** In the early 2000s, enterprise Java projects spent 30-40% of development time writing boilerplate JDBC code. Every entity required manual SQL strings, ResultSet-to-Object mapping, connection lifecycle management, and transaction handling. A single missed `close()` call on a Connection could leak database connections and crash the production server within hours.

**What ORM does internally:**
1. **Metadata scanning** -- At startup, Hibernate reads all `@Entity` annotations, builds an internal "metamodel" mapping each Java class to its database table, each field to its column
2. **SQL generation** -- When you call `persist(user)`, Hibernate consults its metamodel and the configured Dialect to generate the correct INSERT SQL for your specific database
3. **State tracking** -- Hibernate takes a "snapshot" of every loaded entity. On `flush()`/`commit()`, it compares current field values against the snapshot and generates UPDATE SQL only for changed columns
4. **Connection management** -- Hibernate obtains connections from HikariCP, executes SQL, and returns connections to the pool automatically

```
Without ORM (Raw JDBC):
Java Object  -->  Manual SQL  -->  ResultSet  -->  Manual Mapping  -->  Java Object

With ORM (Hibernate):
Java Object  <-->  ORM Framework  <-->  Database
              (automatic mapping)
```

### Real-World Impact: Why This Matters in Production

| Scenario | Without ORM (JDBC) | With ORM (Hibernate) |
|---|---|---|
| **E-commerce: Add a new field** | Change SQL in 15+ DAO methods | Add one field + annotation |
| **Banking: Switch Oracle to PostgreSQL** | Rewrite all SQL queries | Change one Dialect property |
| **Healthcare: Audit compliance** | Manually track every field change | `@EntityListeners` + Envers |
| **Microservices: 20 entities** | 20 DAO classes x 5 methods = 100+ methods | 20 interfaces, zero implementations |

### Manual JDBC Example (What ORM Eliminates)
```java
// WITHOUT ORM -- Manual, error-prone, tedious
public User findById(Long id) {
    Connection conn = dataSource.getConnection();
    PreparedStatement ps = conn.prepareStatement(
        "SELECT id, name, email, created_at FROM users WHERE id = ?");
    ps.setLong(1, id);
    ResultSet rs = ps.executeQuery();

    User user = null;
    if (rs.next()) {
        user = new User();
        user.setId(rs.getLong("id"));
        user.setName(rs.getString("name"));
        user.setEmail(rs.getString("email"));
        user.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());
    }
    rs.close(); ps.close(); conn.close();
    return user;
}

// WITH ORM (Hibernate/JPA) -- Clean, type-safe, automatic
public User findById(Long id) {
    return entityManager.find(User.class, id); // That's it!
}
```

### Production Bug That ORM Prevents

**Connection Leak Scenario (JDBC):**
```java
// BUG: If ps.executeQuery() throws, conn is NEVER closed
public User findById(Long id) {
    Connection conn = dataSource.getConnection();
    PreparedStatement ps = conn.prepareStatement("SELECT ...");
    ResultSet rs = ps.executeQuery(); // Exception here -> conn leaked!
    // ... mapping code
    conn.close(); // Never reached
}
// After 20 connections leak, HikariCP pool exhausted -> entire app hangs!
```
With Hibernate, connection lifecycle is managed entirely by the framework. You never open, close, or leak connections.

### When NOT to Use ORM

| Scenario | Use Instead |
|---|---|
| Complex reporting with window functions, CTEs | Native SQL or database views |
| Bulk loading millions of rows | JDBC batch or database COPY command |
| Simple CRUD with 2-3 tables | Spring Data JDBC (lighter weight) |
| NoSQL databases (MongoDB, Cassandra) | Spring Data MongoDB/Cassandra |

## 1.2 Object Model vs Relational Model

### Deep Theory: The Two Worlds

The object model is designed for **behavior** (methods, encapsulation, polymorphism). The relational model is designed for **data integrity** (normalization, constraints, set-based operations). ORM bridges these fundamentally different paradigms.

| Aspect | Object Model (Java) | Relational Model (SQL) |
|---|---|---|
| **Structure** | Classes with fields and methods | Tables with columns |
| **Identity** | Object reference (`==`, `.equals()`) | Primary key |
| **Relationships** | References (composition, inheritance) | Foreign keys, join tables |
| **Inheritance** | Class hierarchy (extends) | No native support |
| **Encapsulation** | Private fields + methods | All columns exposed |
| **Navigation** | `user.getOrders().get(0).getItems()` | JOIN queries |
| **Collections** | `List<Order>`, `Set<Item>` | Separate tables |

### How Senior Architects Think About This

**In Java:** You think in terms of object graphs -- a `Customer` HAS a `List<Order>`, each `Order` HAS a `List<OrderItem>`, each `OrderItem` REFERENCES a `Product`. Navigation is natural: `customer.getOrders().get(0).getItems().get(0).getProduct().getName()`.

**In SQL:** There is no "navigation." To get the same data, you write a 4-table JOIN query. The database has no concept of an "object graph" -- it only knows about rows, columns, and set-based operations.

**Hibernate's job** is to translate between these two mental models transparently, so developers think in objects while the database stores in tables.

## 1.3 Object-Relational Impedance Mismatch

The fundamental conflict between how data is represented in objects vs tables:

| Mismatch Area | Problem | ORM Solution |
|---|---|---|
| **Granularity** | Object can have fine-grained types (Address, Money) | `@Embeddable` maps value objects |
| **Inheritance** | Java has class hierarchies; SQL has no inheritance | `@Inheritance` strategies (SINGLE_TABLE, JOINED, TABLE_PER_CLASS) |
| **Identity** | Java: reference equality vs `.equals()` | `@Id` maps to primary key |
| **Associations** | Java: object references; SQL: foreign keys | `@ManyToOne`, `@OneToMany` map relationships |
| **Data Navigation** | Java: traverse object graph; SQL: explicit JOINs | Lazy loading, fetch strategies |

### Deep Dive: Why Impedance Mismatch Causes Production Bugs

**Granularity Mismatch Example:**
In Java, a `Money` value object has amount + currency. In SQL, this is just two columns. If you use raw JDBC, you must manually combine/split these everywhere. With `@Embeddable`, Hibernate handles this seamlessly.

**Inheritance Mismatch Example:**
In Java, `CreditCardPayment extends Payment` is natural. In SQL, there's NO inheritance. You must choose: one table with NULL columns (SINGLE_TABLE), separate tables with JOINs (JOINED), or completely separate tables (TABLE_PER_CLASS). Each has performance tradeoffs that senior developers must understand.

**Navigation Mismatch Example:**
In Java, `order.getCustomer().getAddress().getCity()` traverses the object graph, potentially triggering 3 separate SQL queries (LazyInitializationException risk). In SQL, you'd write a single JOIN query. This mismatch is the root cause of the N+1 problem.

## 1.4 Problems ORM Solves

### Data Mapping
```java
// ORM maps this automatically:
@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;                    // -> id BIGINT PRIMARY KEY

    @Column(nullable = false)
    private String name;                // -> name VARCHAR(255) NOT NULL

    @Column(unique = true)
    private String email;               // -> email VARCHAR(255) UNIQUE

    @Enumerated(EnumType.STRING)
    private UserStatus status;          // -> status VARCHAR(255)

    private LocalDateTime createdAt;    // -> created_at TIMESTAMP
}
```

### Identity Management
```java
// ORM guarantees: same DB row = same Java object within a session
User u1 = entityManager.find(User.class, 1L);
User u2 = entityManager.find(User.class, 1L);
assert u1 == u2; // TRUE -- same object reference (1st level cache)
```

**Why This Matters in Production:** Without identity guarantee, you might load the same user twice, modify one copy, and lose changes from the other copy. Hibernate's first-level cache prevents this data inconsistency.

### Transaction Handling
```java
// ORM + Spring manages transactions declaratively
@Transactional
public void transferFunds(Long fromId, Long toId, BigDecimal amount) {
    Account from = accountRepository.findById(fromId).orElseThrow();
    Account to = accountRepository.findById(toId).orElseThrow();
    from.debit(amount);
    to.credit(amount);
    // Auto-committed on success, auto-rolled back on exception
}
```

### Dirty Checking (Automatic Change Detection)
```java
@Transactional
public void updateUserEmail(Long userId, String newEmail) {
    User user = userRepository.findById(userId).orElseThrow();
    user.setEmail(newEmail);
    // NO save() call needed! Hibernate detects the change automatically.
    // At commit time, Hibernate compares current state vs loaded snapshot
    // and generates: UPDATE users SET email = ? WHERE id = ?
}
```

**How Dirty Checking Works Internally:**
```
1. findById(1L) -> Hibernate loads User from DB, stores a COPY (snapshot) in Persistence Context
2. user.setEmail("new@email.com") -> Only the live object changes, snapshot untouched
3. Transaction commit triggers flush()
4. Hibernate compares: live.email ("new@email.com") vs snapshot.email ("old@email.com")
5. Difference detected -> generates UPDATE SQL for ONLY the changed field
6. SQL executed, snapshot updated
```

### Interview Questions for Part 1

**Q: What is the object-relational impedance mismatch?**
A: It's the fundamental conflict between Java's object model (inheritance, encapsulation, object graph navigation) and SQL's relational model (tables, foreign keys, set-based operations). ORM frameworks like Hibernate bridge this gap by automatically translating between the two paradigms.

**Q: When would you choose raw JDBC over Hibernate?**
A: For bulk data loading (millions of rows), complex analytics with window functions/CTEs, or when absolute query control is needed for performance-critical paths. In practice, most enterprise apps use Hibernate for 90% of operations and native queries for the remaining 10%.

---

# Part 2: What is Hibernate

## 2.1 What is Hibernate?

**Hibernate** is the most popular ORM framework for Java. It implements the **JPA (Java Persistence API)** specification and provides additional features beyond the standard.

| Aspect | Details |
|---|---|
| **Type** | ORM framework |
| **Implements** | JPA 3.1 (Jakarta Persistence) |
| **Created by** | Gavin King (2001) |
| **Current version** | Hibernate 6.x |
| **License** | LGPL (open source) |

### Deep Theory: JPA vs Hibernate -- The Critical Distinction

**JPA is an interface (specification).** It defines annotations (`@Entity`, `@Id`, `@ManyToOne`) and APIs (`EntityManager`, `Query`) but contains ZERO implementation code. Think of JPA as a Java interface.

**Hibernate is the implementation.** When you call `entityManager.persist(user)`, the actual code that generates SQL, manages the cache, and talks to JDBC is Hibernate's code.

**Why this matters in production:**
- Your code should depend on JPA interfaces (`EntityManager`, `@Entity`), NOT Hibernate-specific classes
- This allows you to theoretically swap Hibernate for EclipseLink or OpenJPA (though this rarely happens in practice)
- Spring Boot auto-configures Hibernate as the default JPA provider

```
Your Code --> JPA API (javax/jakarta.persistence) --> Hibernate Implementation --> JDBC --> Database
```

**Hibernate 6.x Key Changes:**
- Migrated from `javax.persistence` to `jakarta.persistence` (Jakarta EE namespace)
- New Semantic Query Model (SQM) replaces the old AST-based query parser
- Improved type system with better SQL type inference
- Built-in support for Java Records as DTOs

### Why Hibernate Became Popular

1. **Eliminates boilerplate** -- No manual SQL, ResultSet mapping, connection management
2. **Database portability** -- Switch from MySQL to PostgreSQL without changing code
3. **Automatic schema generation** -- Create/update tables from entity classes
4. **Caching** -- Built-in first-level cache, pluggable second-level cache
5. **Lazy loading** -- Load associated data only when accessed
6. **Dirty checking** -- Automatically detects and persists state changes

### How Spring Boot Auto-Configures Hibernate

When you add `spring-boot-starter-data-jpa` to your project, Spring Boot automatically:

```
1. Detects Hibernate on classpath (it ships with the starter)
2. Creates HikariCP DataSource from application.yml properties
3. Creates LocalContainerEntityManagerFactoryBean
4. Scans for @Entity classes in your base package
5. Builds SessionFactory (wrapped as EntityManagerFactory)
6. Creates PlatformTransactionManager (JpaTransactionManager)
7. Registers Spring Data JPA repositories
```

**Result:** Zero manual Hibernate configuration needed. You just write entities and repositories.

## 2.2 How Hibernate Works Internally

```
+---------------------------------------------+
|           Java Application                   |
|  (Entities, Services, Repositories)          |
+---------------------------------------------+
         |  persist()  find()  merge()
         v
+---------------------------------------------+
|         Hibernate ORM Layer                  |
|  +------------+  +-------------+             |
|  | Session    |  | Transaction |             |
|  | Factory    |  | Manager     |             |
|  +------------+  +-------------+             |
|  +------------+  +-------------+             |
|  | 1st Level  |  | Query       |             |
|  | Cache      |  | Translator  |             |
|  +------------+  +-------------+             |
|  +------------+                              |
|  | Dialect    | (MySQL, PostgreSQL, Oracle)   |
|  +------------+                              |
+---------------------------------------------+
         |  SQL statements
         v
+---------------------------------------------+
|              JDBC Driver                     |
+---------------------------------------------+
         |
         v
+---------------------------------------------+
|        Relational Database                   |
|   (MySQL, PostgreSQL, Oracle, H2)            |
+---------------------------------------------+
```

### Internal Flow: Saving an Entity
```
1. Application calls entityManager.persist(user)
2. Hibernate assigns ID (via strategy)
3. Entity added to Persistence Context (1st level cache)
4. Entity marked as "dirty" (new)
5. On transaction commit / flush:
   a. Hibernate generates INSERT SQL using Dialect
   b. SQL sent to JDBC driver
   c. JDBC executes against database
   d. Entity state changed to "persistent"
```

### Deep Dive: What Happens Inside persist()

```
entityManager.persist(user)
  |
  v
SessionImpl.persist(user)
  |
  v
ActionQueue.addAction(EntityInsertAction)
  |-- Entity added to Persistence Context (IdentityMap)
  |-- Snapshot of entity state captured
  |-- ID generated (depends on strategy):
  |     IDENTITY -> Must execute INSERT immediately to get auto-generated ID
  |     SEQUENCE -> Pre-allocates IDs from sequence (batch-friendly)
  |     UUID     -> Generated in Java, no DB call needed
  |
  v
On flush() / commit():
  |
  v
ActionQueue.executeActions()
  |-- Sorts actions by entity type (for batching)
  |-- Generates SQL via Dialect
  |-- Executes via PreparedStatement (JDBC)
  |-- Updates entity state to MANAGED
```

**Why IDENTITY disables batch inserts:** With `GenerationType.IDENTITY`, Hibernate must execute an INSERT immediately upon `persist()` to retrieve the auto-generated ID from the database. This breaks batching because each INSERT must be executed individually. Use `SEQUENCE` with `allocationSize=50` for batch-friendly ID generation.

### Monolithic vs Microservices: Hibernate Configuration

| Aspect | Monolithic | Microservices |
|---|---|---|
| **SessionFactory** | One per application | One per service |
| **Database** | Single shared database | Database per service |
| **Transactions** | Single `@Transactional` spans all tables | Each service manages its own transactions |
| **Entity relationships** | Full JPA relationships across all entities | NO cross-service entity relationships |
| **Data consistency** | ACID (single DB transaction) | Eventual consistency (Saga pattern) |

### Interview Questions for Part 2

**Q: What is the difference between JPA and Hibernate?**
A: JPA is a specification (set of interfaces and annotations). Hibernate is an implementation that provides the actual code behind those interfaces. Your application code should depend on JPA interfaces, while Spring Boot configures Hibernate as the JPA provider behind the scenes.

**Q: Why does GenerationType.IDENTITY disable batch inserts?**
A: Because IDENTITY relies on database auto-increment. Hibernate must execute each INSERT individually to retrieve the generated ID. With SEQUENCE, Hibernate can pre-allocate a block of IDs (allocationSize=50) and batch 50 INSERTs in a single JDBC call.

---

# Part 3: Hibernate Core Architecture

## 3.1 SessionFactory

**What:** A heavyweight, thread-safe, immutable factory for creating Sessions. Built once at application startup from configuration.

**Why:** Creating database connections is expensive. SessionFactory pre-configures mappings, caches, and connection pools.

**When:** One per database per application (singleton).

### Deep Theory: What SessionFactory Contains Internally

When Hibernate builds a SessionFactory at startup, it performs expensive one-time initialization:

```
SessionFactory contains:
  |
  +-- Entity Metamodel (compiled @Entity mappings)
  |     Each entity class -> table name, column mappings, relationship graph
  |
  +-- Named Query Cache (pre-compiled @NamedQuery / @Query definitions)
  |     Queries validated at startup (fail-fast if JPQL has errors)
  |
  +-- Connection Pool Reference (HikariCP DataSource)
  |     Manages physical database connections
  |
  +-- Second-Level Cache Configuration (if enabled)
  |     Cache regions per entity type
  |
  +-- Dialect Instance
  |     Database-specific SQL generation rules
  |
  +-- Type Registry
        Java type -> SQL type mappings
```

**Production Impact:** Because SessionFactory is so expensive to build (parses all entities, validates all named queries, connects to database), it should NEVER be created per-request. A misconfigured Spring application that accidentally creates multiple SessionFactories will consume excessive memory and slow startup dramatically.

**How to detect:** If your Spring Boot app takes 30+ seconds to start, check for multiple `EntityManagerFactory` beans or duplicate `@EntityScan` configurations.

```java
// Spring Boot auto-configures this -- you rarely create it manually
// But understanding it is critical for interviews

// Manual creation (non-Spring):
Configuration config = new Configuration()
    .configure("hibernate.cfg.xml")
    .addAnnotatedClass(User.class);
SessionFactory factory = config.buildSessionFactory();

// In Spring Boot: auto-configured as EntityManagerFactory
@Autowired
private EntityManagerFactory entityManagerFactory;
// EntityManagerFactory wraps SessionFactory (JPA standard interface)
```

### Production Scenario: Multiple DataSources

In a monolithic app that reads from a primary DB and a legacy DB:
```java
// Primary SessionFactory
@Primary
@Bean
public LocalContainerEntityManagerFactoryBean primaryEMF(DataSource primaryDS) {
    // ... configured for primary database
}

// Legacy SessionFactory
@Bean
public LocalContainerEntityManagerFactoryBean legacyEMF(DataSource legacyDS) {
    // ... configured for legacy read-only database
}
// Each SessionFactory = separate persistence unit = separate 1st/2nd level caches
```

## 3.2 Session (EntityManager)

**What:** A lightweight, short-lived, non-thread-safe object representing a unit of work. Wraps a JDBC connection. **JPA equivalent: EntityManager.**

**Why:** Provides the API for CRUD operations and serves as the first-level cache (persistence context).

**When:** One per request/transaction (request-scoped in web applications).

### Deep Theory: Why Session is NOT Thread-Safe

The Session maintains an internal `IdentityMap` (the first-level cache) that maps entity IDs to object references. This map is NOT synchronized. If two threads share a Session:
- Thread A loads User(id=1), puts it in the IdentityMap
- Thread B loads User(id=1), gets Thread A's reference
- Thread A modifies User.name = "Alice"
- Thread B reads User.name -- sees "Alice" (corrupted data!)

**Spring Boot's solution:** Spring wraps the EntityManager in a thread-bound proxy. Each HTTP request thread gets its own EntityManager via `@PersistenceContext`.

```java
@PersistenceContext
private EntityManager em; // This is a PROXY, not the actual EntityManager
// Spring creates a real EntityManager per thread from the SessionFactory
```

### Deep Dive: The Persistence Context

The Persistence Context is the "heart" of Hibernate. It is a Map inside each Session:

```
Persistence Context (inside Session):
  Key: EntityKey(type=User.class, id=1)  ->  Value: User@abc (Java object reference)
  Key: EntityKey(type=User.class, id=2)  ->  Value: User@def
  Key: EntityKey(type=Order.class, id=5) ->  Value: Order@ghi

Also stores:
  - Entity snapshots (loaded state for dirty checking)
  - Pending actions queue (INSERT, UPDATE, DELETE)
  - Collection entries (lazy proxy references)
```

```java
// Session operations
Session session = sessionFactory.openSession();

// JPA equivalent (what Spring uses)
EntityManager em = entityManagerFactory.createEntityManager();

// CRUD operations
em.persist(user);              // INSERT
User u = em.find(User.class, 1L);  // SELECT by ID
em.merge(user);                // UPDATE
em.remove(user);               // DELETE
```

### Production Problem: Bloated Persistence Context

**Scenario:** A batch job loads 100,000 entities for processing:
```java
// BAD: Persistence Context grows to 100K entities -> OutOfMemoryError
@Transactional
public void processAll() {
    List<User> users = userRepository.findAll(); // 100K entities loaded!
    users.forEach(u -> u.setProcessed(true));
    // At flush: Hibernate dirty-checks ALL 100K entities -> extremely slow
}

// GOOD: Process in batches, clear persistence context periodically
@Transactional
public void processAll() {
    int page = 0;
    Page<User> batch;
    do {
        batch = userRepository.findAll(PageRequest.of(page, 500));
        batch.forEach(u -> u.setProcessed(true));
        entityManager.flush();  // Execute pending UPDATEs
        entityManager.clear();  // Clear 1st level cache -> free memory
        page++;
    } while (batch.hasNext());
}
```

## 3.3 Transaction

**What:** Wraps a database transaction. Ensures ACID properties.

### Deep Theory: How @Transactional Works Under the Hood

```
1. Spring creates a CGLIB proxy around your @Service class
2. When a @Transactional method is called from OUTSIDE the class:
   a. Proxy intercepts the method call
   b. TransactionInterceptor obtains a Connection from HikariCP
   c. Sets auto-commit = false on the Connection
   d. Binds Connection to current thread (ThreadLocal)
   e. Calls your actual method
   f. On success: Connection.commit()
   g. On RuntimeException: Connection.rollback()
   h. Returns Connection to pool
```

**Critical Gotcha -- Self-Invocation:**
```java
@Service
public class OrderService {
    
    @Transactional
    public void placeOrder(OrderRequest req) {
        // ...
        this.logAudit(req); // BUG! Self-invocation bypasses proxy!
    }
    
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logAudit(OrderRequest req) {
        // This does NOT run in a new transaction!
        // The proxy is bypassed when calling methods within the same class.
    }
}

// Fix: Inject self or extract to a separate class
@Autowired private OrderService self; // Inject proxy reference
self.logAudit(req); // Now goes through the proxy -> new transaction
```

```java
// Manual transaction (non-Spring)
Session session = sessionFactory.openSession();
Transaction tx = session.beginTransaction();
try {
    session.persist(user);
    tx.commit();
} catch (Exception e) {
    tx.rollback();
    throw e;
} finally {
    session.close();
}

// Spring manages this with @Transactional -- much cleaner!
@Transactional
public void createUser(User user) {
    entityManager.persist(user); // Auto-commit or rollback
}
```

## 3.4 Hibernate Dialect

**What:** Translates HQL/JPQL to database-specific SQL.

### Deep Theory: Why Dialects Exist

Different databases implement SQL differently:
- **Pagination:** MySQL uses `LIMIT 10 OFFSET 20`, Oracle uses `FETCH FIRST 10 ROWS ONLY`, SQL Server uses `TOP 10`
- **ID Generation:** PostgreSQL has `SEQUENCE`, MySQL uses `AUTO_INCREMENT`
- **Data Types:** PostgreSQL has `TEXT`, `JSONB`, `UUID`; MySQL uses `LONGTEXT`, `JSON`
- **Locking:** PostgreSQL uses `SELECT ... FOR UPDATE SKIP LOCKED`, Oracle syntax differs

The Hibernate Dialect translates your database-agnostic JPQL into the correct SQL for your target database. This is how you achieve **database portability** -- the same Java code runs on any supported database.

**Production Scenario -- Database Migration:**
A healthcare company migrates from Oracle to PostgreSQL to save licensing costs. With Hibernate, the migration involves:
1. Change `database-platform` in `application.yml`
2. Update JDBC URL and driver
3. Test all native queries (which are NOT portable)
4. Run Flyway migrations to recreate schema

NO changes to entity classes, repositories, or service logic.

| Database | Dialect Class |
|---|---|
| MySQL 8 | `org.hibernate.dialect.MySQLDialect` |
| PostgreSQL | `org.hibernate.dialect.PostgreSQLDialect` |
| Oracle | `org.hibernate.dialect.OracleDialect` |
| H2 | `org.hibernate.dialect.H2Dialect` |
| SQL Server | `org.hibernate.dialect.SQLServerDialect` |

```yaml
# application.yml
spring:
  jpa:
    database-platform: org.hibernate.dialect.PostgreSQLDialect
    properties:
      hibernate:
        format_sql: true
        show_sql: true
```

### Interview Questions for Part 3

**Q: What is the difference between SessionFactory and Session?**
A: SessionFactory is heavyweight, thread-safe, created once at startup (singleton). It holds compiled entity mappings, caches, and connection pool config. Session is lightweight, non-thread-safe, created per-request/transaction. Session IS the persistence context (first-level cache) and wraps a JDBC connection.

**Q: Why is Session NOT thread-safe? How does Spring handle this?**
A: Session maintains an unsynchronized IdentityMap. Spring injects a thread-bound proxy via `@PersistenceContext`. Each HTTP request thread gets its own real EntityManager, ensuring thread isolation.

**Q: What happens if you accidentally create two SessionFactory instances?**
A: You get double memory consumption (two metamodels, two caches), potential data inconsistency (entity loaded in SessionFactory-1 is invisible to SessionFactory-2's cache), and slow startup. This is a common misconfiguration bug.

---

# Part 4: Entity Mapping

## 4.1 Basic Annotations

### Deep Theory: What Makes a Valid @Entity

Hibernate requires specific conditions for an `@Entity` class:
1. Must be a **top-level class** or a `static` inner class (non-static inner classes can't be instantiated via reflection)
2. Must have a **no-argument constructor** (can be `protected` -- Hibernate uses reflection)
3. Must NOT be `final` (Hibernate creates CGLIB proxies for lazy loading)
4. Must have an `@Id` field (every entity needs a primary key)
5. Should implement `Serializable` if used in second-level cache or distributed sessions

**Production Bug -- Final Entity:**
```java
@Entity
public final class Product { ... } // BUG! Hibernate cannot create lazy proxy
// Result: LazyInitializationException or forced EAGER loading
```

### @Entity
Marks a Java class as a persistent entity mapped to a database table.
```java
@Entity // Required -- tells Hibernate "this is a database table"
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name; // Maps to column "name" by default
}
```

### @Table
Customizes the table name and constraints.
```java
@Entity
@Table(
    name = "products",
    schema = "ecommerce",
    uniqueConstraints = @UniqueConstraint(columnNames = {"sku", "region"}),
    indexes = @Index(name = "idx_product_name", columnList = "name")
)
public class Product { ... }
```

**Why @Index matters in production:** Without database indexes on frequently queried columns, SELECT queries scan the entire table. A table with 10 million rows and no index on `name` takes 2-5 seconds per query. With an index: < 5 milliseconds.

### @Id and @GeneratedValue

| Strategy | Description | Database | Use When |
|---|---|---|---|
| `IDENTITY` | Auto-increment column | MySQL, PostgreSQL | Single DB, simple apps |
| `SEQUENCE` | Database sequence | PostgreSQL, Oracle | High-performance batch inserts |
| `TABLE` | Uses a separate table | All | Portable but slow |
| `UUID` | UUID generation | All | Distributed systems |
| `AUTO` | Hibernate picks best | Varies | Default (not recommended) |

### Deep Dive: Why SEQUENCE is Superior for Performance

```
IDENTITY strategy:
  persist(user1) -> INSERT INTO users ... (must execute NOW to get ID) -> id=1
  persist(user2) -> INSERT INTO users ... (must execute NOW to get ID) -> id=2
  persist(user3) -> INSERT INTO users ... (must execute NOW to get ID) -> id=3
  Result: 3 individual INSERT statements (no batching possible)

SEQUENCE strategy (allocationSize=50):
  persist(user1) -> SELECT nextval('user_seq') -> returns 1 (allocates IDs 1-50)
  persist(user2) -> Uses pre-allocated ID 2 (no DB call!)
  persist(user3) -> Uses pre-allocated ID 3 (no DB call!)
  ... on flush:
  Result: Single batch INSERT for all 3 users (JDBC batching enabled!)
```

**Performance numbers:** Inserting 10,000 entities:
- IDENTITY: ~10,000 individual INSERTs = 8-12 seconds
- SEQUENCE (allocationSize=50): ~200 batch INSERTs = 0.5-1 second (10x faster)

```java
// IDENTITY (MySQL, PostgreSQL auto-increment)
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;

// SEQUENCE (PostgreSQL, Oracle -- preferred for performance)
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE,
    generator = "product_seq")
@SequenceGenerator(name = "product_seq",
    sequenceName = "product_sequence",
    allocationSize = 50) // Pre-allocate 50 IDs -- huge performance gain
private Long id;

// UUID (distributed systems)
@Id
@GeneratedValue(strategy = GenerationType.UUID)
private UUID id;
```

**When to use UUID:** In microservices where multiple services insert into their own databases, and IDs must be globally unique. UUID eliminates the need for a centralized sequence. Tradeoff: UUIDs are 128-bit (larger index), and random UUIDs cause B-tree fragmentation. Use ordered UUIDs (UUIDv7) to mitigate.

### @Column
```java
@Column(
    name = "product_name",    // Column name (default: field name)
    nullable = false,         // NOT NULL constraint
    unique = true,            // UNIQUE constraint
    length = 150,             // VARCHAR length (default 255)
    precision = 10,           // Decimal precision
    scale = 2,                // Decimal scale
    columnDefinition = "TEXT" // Raw SQL column definition
)
private String name;
```

## 4.2 Composite Keys

### When to Use Composite Keys

**Use composite keys when:** The business domain naturally identifies entities by multiple columns (e.g., a student's enrollment is identified by student_id + course_id). Common in legacy databases and many-to-many join tables with extra attributes.

**Architect's preference:** Most modern systems use a surrogate `@Id Long id` instead. Composite keys complicate queries, caching, and JPA/Spring Data integration.

```java
// Method 1: @EmbeddedId
@Embeddable
public class OrderItemId implements Serializable {
    private Long orderId;
    private Long productId;

    // Constructors, equals(), hashCode() -- REQUIRED
}

@Entity
public class OrderItem {
    @EmbeddedId
    private OrderItemId id;

    private int quantity;
    private BigDecimal price;
}

// Method 2: @IdClass
@Entity
@IdClass(OrderItemId.class)
public class OrderItem {
    @Id private Long orderId;
    @Id private Long productId;
    private int quantity;
}
```

**Critical: equals() and hashCode() are REQUIRED.** Hibernate uses these for identity checking in the persistence context. If missing, two entities with the same composite key will be treated as different objects, causing data inconsistency.

## 4.3 Embedded Objects (Value Objects)

### Deep Theory: Value Objects in Domain-Driven Design

An `@Embeddable` represents a **value object** -- something that has no identity of its own. An Address is not an independent entity; it exists only as part of a Customer. It has no lifecycle of its own and no primary key.

**Architect's Rule:** If it has NO independent identity, use `@Embeddable`. If it has its own lifecycle and is referenced by multiple entities, use `@Entity` with `@OneToOne`.

```java
@Embeddable
public class Address {
    private String street;
    private String city;
    private String state;

    @Column(length = 10)
    private String zipCode;
}

@Entity
public class Customer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;

    @Embedded
    @AttributeOverrides({
        @AttributeOverride(name = "street",
            column = @Column(name = "billing_street")),
        @AttributeOverride(name = "city",
            column = @Column(name = "billing_city"))
    })
    private Address billingAddress;

    @Embedded
    @AttributeOverrides({
        @AttributeOverride(name = "street",
            column = @Column(name = "shipping_street")),
        @AttributeOverride(name = "city",
            column = @Column(name = "shipping_city"))
    })
    private Address shippingAddress;
}
// Result: ONE table "customer" with columns:
// id, name, billing_street, billing_city, ..., shipping_street, shipping_city
```

**Real-World Usage:** E-commerce systems commonly embed `Money` (amount + currency), `DateRange` (start + end), and `GeoLocation` (lat + lng) as value objects.

## 4.4 Enums and Temporal Types

### Deep Theory: EnumType.ORDINAL vs EnumType.STRING

**NEVER use `EnumType.ORDINAL` in production!** Ordinal stores the enum's position (0, 1, 2...). If someone reorders the enum constants or adds a new value between existing ones, ALL existing data becomes corrupt.

```java
// DANGEROUS: ordinal values
public enum Status { ACTIVE, INACTIVE, SUSPENDED }
// ACTIVE=0, INACTIVE=1, SUSPENDED=2

// Someone adds a new status:
public enum Status { ACTIVE, PENDING, INACTIVE, SUSPENDED }
// Now: ACTIVE=0, PENDING=1, INACTIVE=2, SUSPENDED=3
// All rows with ordinal=1 (which were INACTIVE) now map to PENDING! DATA CORRUPTION!
```

**Always use `EnumType.STRING`** -- stores the enum name as text. Immune to reordering.

```java
@Entity
public class Employee {

    @Enumerated(EnumType.STRING) // Store "ACTIVE", not 0
    private EmployeeStatus status;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

### Interview Questions for Part 4

**Q: Why should you NEVER use EnumType.ORDINAL?**
A: Because it stores the enum's positional index (0, 1, 2). If someone reorders the enum or inserts a new constant, all existing database values silently map to wrong enum constants, causing data corruption that's extremely difficult to detect and fix.

**Q: Why does SEQUENCE strategy outperform IDENTITY for batch inserts?**
A: SEQUENCE pre-allocates a block of IDs (e.g., 50) in a single DB call, allowing Hibernate to assign IDs in-memory and batch multiple INSERTs in a single JDBC call. IDENTITY requires an individual INSERT per entity to retrieve the auto-generated ID.

---

# Part 5: Hibernate Entity Lifecycle

## 5.1 Entity States

### Deep Theory: Why Entity States Matter

Understanding entity states is the single most important concept for debugging Hibernate issues in production. Every "mysterious" bug -- unexpected UPDATEs, missing data, `LazyInitializationException`, stale data -- traces back to the entity being in the wrong state.

**The key insight:** Hibernate only tracks changes to **Persistent** entities. If your entity is Transient or Detached, modifications are silently ignored. This is the #1 source of "my save isn't working" bugs.

```
                  new Entity()
                      |
                      v
               +-------------+
               |  TRANSIENT  |   Not managed, no ID, not in DB
               +-------------+
                      |
                persist()
                      |
                      v
               +-------------+
               | PERSISTENT  |   Managed by Session, has ID, in DB
               +-------------+   Changes auto-detected (dirty checking)
                 |         |
        detach()/close()   remove()
                 |         |
                 v         v
          +----------+  +---------+
          | DETACHED |  | REMOVED |
          +----------+  +---------+
               |              Not managed, scheduled for DELETE
          merge()
               |
               v
          +-------------+
          | PERSISTENT  |   Re-attached to new Session
          +-------------+
```

## 5.2 State Transitions with Code

```java
// TRANSIENT -> New object, not yet associated with Session
User user = new User("John", "john@email.com");
// user is TRANSIENT -- Hibernate doesn't know about it

// TRANSIENT -> PERSISTENT
entityManager.persist(user);
// user is now PERSISTENT -- managed by the persistence context
// Hibernate tracks all changes to this object

// PERSISTENT -- Dirty Checking
user.setEmail("john.updated@email.com");
// NO explicit save/update needed!
// Hibernate detects the change and generates UPDATE on flush/commit

// PERSISTENT -> DETACHED
entityManager.detach(user);
// or: entityManager.close()
// user is DETACHED -- no longer managed
user.setName("Jane"); // This change will NOT be auto-persisted

// DETACHED -> PERSISTENT (re-attach)
User managed = entityManager.merge(user);
// 'managed' is PERSISTENT; 'user' is still DETACHED
// Use the returned reference!

// PERSISTENT -> REMOVED
entityManager.remove(managed);
// Entity scheduled for DELETE on flush/commit
```

### Production Bug: merge() Returns a NEW Reference

```java
// COMMON BUG:
User detached = getDetachedUser();
entityManager.merge(detached);
detached.setName("Updated"); // BUG! 'detached' is still DETACHED!

// CORRECT:
User managed = entityManager.merge(detached);
managed.setName("Updated"); // 'managed' is PERSISTENT -- change tracked!
```

### Deep Dive: How Dirty Checking Works Internally

```
1. When entity is loaded (find/query), Hibernate stores a SNAPSHOT:
   snapshot = { name: "John", email: "john@email.com", status: "ACTIVE" }
   
2. Your code modifies the entity:
   user.setEmail("john.new@email.com")
   
3. On flush(), Hibernate compares EVERY field:
   current.name == snapshot.name?  YES -> skip
   current.email == snapshot.email? NO  -> mark dirty
   current.status == snapshot.status? YES -> skip
   
4. Only dirty fields generate SQL:
   UPDATE users SET email = 'john.new@email.com' WHERE id = 1
   (NOT: UPDATE users SET name='John', email='john.new@email.com', status='ACTIVE' WHERE id = 1)
```

**Performance concern:** Dirty checking compares ALL fields of ALL persistent entities on every flush. With 10,000 entities in the persistence context, each having 20 fields, that's 200,000 comparisons per flush. This is why `@Transactional(readOnly = true)` is a performance optimization -- it tells Hibernate to skip dirty checking entirely.

**@DynamicUpdate:** By default, Hibernate generates UPDATE statements with ALL columns (for statement caching efficiency). Use `@DynamicUpdate` on entities with many columns to generate UPDATEs with only changed columns, reducing database I/O.

## 5.3 Important Details

| State | In Session? | Has ID? | In DB? | Changes Tracked? |
|---|---|---|---|---|
| **Transient** | No | No | No | No |
| **Persistent** | Yes | Yes | Yes (or pending INSERT) | Yes (dirty checking) |
| **Detached** | No | Yes | Yes | No |
| **Removed** | Yes | Yes | Yes (pending DELETE) | No |

### FlushMode: When Does Hibernate Execute SQL?

| FlushMode | Behavior | Use Case |
|---|---|---|
| `AUTO` (default) | Flush before queries and on commit | Most applications |
| `COMMIT` | Flush only on commit | Performance optimization when queries don't depend on pending changes |
| `MANUAL` | Flush only when explicitly called | Full control (advanced) |

**Production Tip:** If you're executing a JPQL `SELECT` and Hibernate flushes pending INSERTs before it (to ensure query consistency), this AUTO flush can be unexpectedly slow. Use `readOnly = true` for pure read transactions to avoid unnecessary flushes.

### Interview Questions for Part 5

**Q: What happens if you call entityManager.merge() and then modify the ORIGINAL (not returned) reference?**
A: The original object remains DETACHED. Only the returned reference is PERSISTENT. Modifying the original has no effect on the database. This is a very common bug.

**Q: Why does @Transactional(readOnly=true) improve performance?**
A: Three reasons: (1) Hibernate skips dirty checking on all loaded entities (no snapshot comparison), (2) Hibernate may skip entity snapshots entirely (less memory), (3) Spring may route the query to a database read replica.

---

# Part 6: Associations in Hibernate

### Deep Theory: How Hibernate Maps Relationships to SQL

Hibernate translates Java object references into SQL foreign keys and join tables. Understanding the SQL generated by each annotation is critical for debugging performance issues.

**Architect's Rule:** Always think in terms of SQL first, then map to JPA annotations. If you don't know what SQL will be generated, you'll create N+1 problems, unnecessary JOINs, and cascade disasters.

## 6.1 @ManyToOne (Most Common)

### Why @ManyToOne is the Most Important Annotation

In most enterprise systems, 80% of relationships are @ManyToOne. An Order belongs to a Customer. A Product belongs to a Category. An Employee belongs to a Department. Understanding this annotation deeply is essential.

```java
@Entity
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY) // LAZY is best practice!
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    private BigDecimal totalAmount;
}
// DB: orders table has customer_id FK column
```

**What Hibernate generates:**
```sql
CREATE TABLE orders (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    customer_id BIGINT NOT NULL,
    total_amount DECIMAL(19,2),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

**Critical: Always set `fetch = FetchType.LAZY` on @ManyToOne!**
The JPA default for @ManyToOne is EAGER. This means EVERY time you load an Order, Hibernate also loads the Customer via a JOIN, even if you never access `order.getCustomer()`. In a list of 1000 orders, this generates 1000 unnecessary Customer loads.

## 6.2 @OneToMany (Inverse Side)

### Deep Theory: The Inverse Side Does NOT Control the Relationship

The inverse side (`mappedBy`) is a mirror. It tells Hibernate "the relationship is already mapped by the other side." Changes to the inverse side's collection are IGNORED by Hibernate for persistence purposes.

```java
// THIS DOES NOT WORK:
Customer customer = new Customer();
customer.getOrders().add(new Order()); // Order has NO customer reference
entityManager.persist(customer);
// Result: Order is saved with customer_id = NULL!

// THIS WORKS:
Order order = new Order();
order.setCustomer(customer); // SET THE OWNING SIDE
entityManager.persist(order);
// Result: Order is saved with correct customer_id FK
```

**Best Practice: Always use helper methods** to keep both sides in sync:

```java
@Entity
public class Customer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;

    @OneToMany(mappedBy = "customer", // Inverse side -- no FK column here
               cascade = CascadeType.ALL,
               orphanRemoval = true)
    private List<Order> orders = new ArrayList<>();

    // Helper methods to maintain bidirectional consistency
    public void addOrder(Order order) {
        orders.add(order);
        order.setCustomer(this);
    }

    public void removeOrder(Order order) {
        orders.remove(order);
        order.setCustomer(null);
    }
}
```

## 6.3 @OneToOne

### Production Warning: @OneToOne Lazy Loading Trap

`@OneToOne` with `mappedBy` (inverse side) **cannot be lazy-loaded** by default! Hibernate cannot determine whether the related entity exists without querying the database. It must either load the entity (EAGER) or use bytecode enhancement.

```java
@Entity
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", unique = true)
    private UserProfile profile;
}

@Entity
public class UserProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(mappedBy = "profile") // WARNING: Cannot be lazy on the inverse side!
    private User user;

    private String bio;
    private String avatarUrl;
}
```

**Fix for inverse @OneToOne lazy loading:**
- Use `@MapsId` instead (share the primary key)
- Use bytecode enhancement (`hibernate.enhance_lazy_loading=true`)
- Or accept EAGER loading on the inverse side

## 6.4 @ManyToMany

### Architect's Warning: Avoid @ManyToMany in Production

In real enterprise systems, pure `@ManyToMany` is almost never the right choice. The join table inevitably needs extra columns (enrollment_date, grade, status). You should use an explicit join entity instead.

```java
@Entity
public class Student {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToMany
    @JoinTable(
        name = "student_courses",
        joinColumns = @JoinColumn(name = "student_id"),
        inverseJoinColumns = @JoinColumn(name = "course_id")
    )
    private Set<Course> courses = new HashSet<>();
}

@Entity
public class Course {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToMany(mappedBy = "courses")
    private Set<Student> students = new HashSet<>();
}
```

**Why Set instead of List for @ManyToMany:** Using `List` with @ManyToMany causes Hibernate to delete ALL rows in the join table and re-insert them every time the collection is modified. Using `Set` allows Hibernate to add/remove individual rows. This is a critical performance difference with large datasets.

**Better approach with explicit join entity:**
```java
@Entity
public class Enrollment {
    @EmbeddedId
    private EnrollmentId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("studentId")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("courseId")
    private Course course;

    private LocalDate enrolledDate;
    private String grade;
}
```

## 6.5 Cascade Types

| Cascade Type | Effect | When to Use |
|---|---|---|
| `PERSIST` | Save child when parent is saved | Parent-child relationships |
| `MERGE` | Update child when parent is updated | Almost always with PERSIST |
| `REMOVE` | Delete child when parent is deleted | Owned relationships |
| `REFRESH` | Refresh child when parent is refreshed | Rare |
| `DETACH` | Detach child when parent is detached | Rare |
| `ALL` | All of the above | Strong parent-child ownership |

### Production Danger: CascadeType.ALL Can Delete Your Data

```java
// DANGEROUS: CascadeType.ALL includes REMOVE
@ManyToOne(cascade = CascadeType.ALL) // NEVER cascade on @ManyToOne!
@JoinColumn(name = "department_id")
private Department department;

// If you delete an Employee, CascadeType.ALL cascades REMOVE to Department
// which deletes the Department AND all other employees in it!
```

**Rule:** NEVER use `cascade` on `@ManyToOne`. Only cascade from parent to child (OneToMany), never from child to parent.

## 6.6 Owning Side vs Inverse Side

| Concept | Owning Side | Inverse Side |
|---|---|---|
| **Has the FK** | Yes (JoinColumn) | No |
| **Controls relationship** | Yes | No -- uses `mappedBy` |
| **Annotation** | `@JoinColumn` | `mappedBy = "fieldName"` |
| **Example** | `Order.customer` (has customer_id FK) | `Customer.orders` (no FK) |

**Rule:** The side with the foreign key is always the owning side. In `@ManyToOne`, the "Many" side always owns.

### Interview Questions for Part 6

**Q: What happens if you add an Order to Customer.orders but don't set Order.customer?**
A: The order is saved with `customer_id = NULL` because only the owning side (Order.customer) controls the foreign key. Changes to the inverse side (Customer.orders) are ignored for SQL generation.

**Q: Why should you avoid @ManyToMany with List?**
A: Because Hibernate deletes ALL rows in the join table and re-inserts them on any modification. Using Set allows individual row add/remove operations, which is dramatically more efficient.

**Q: Can @OneToOne with mappedBy be lazy-loaded?**
A: No, not by default. Hibernate can't determine if the related entity exists without a query. Solutions: use @MapsId (shared primary key), bytecode enhancement, or accept EAGER loading on the inverse side.

---

# Part 7: Fetching Strategies

### Deep Theory: Why Fetching Strategy is the #1 Performance Decision

Every Hibernate performance problem in production traces back to incorrect fetching. Loading too much data (EAGER) wastes memory and bandwidth. Loading too little (LAZY without planning) causes the N+1 problem. The architect's job is to choose the right strategy for each use case.

**Architect's Rule:** Define entity associations as LAZY, then selectively fetch eagerly per-query using JOIN FETCH or @EntityGraph. NEVER use `FetchType.EAGER` on the entity definition.

## 7.1 Lazy vs Eager Loading

### Lazy Loading (Default for Collections)
```java
@OneToMany(mappedBy = "customer", fetch = FetchType.LAZY)
private List<Order> orders;
// SQL: Only loads Customer. Orders loaded ONLY when accessed.
// SELECT * FROM customers WHERE id = ?
// ... later when customer.getOrders() is called:
// SELECT * FROM orders WHERE customer_id = ?
```

### How Lazy Loading Works Internally

When you define a LAZY association, Hibernate doesn't load the data. Instead, it creates a **proxy object** (or PersistentCollection for collections). The proxy looks like a real object but contains no data. When you call a method on it (e.g., `orders.size()`), Hibernate intercepts the call, executes the SELECT, and populates the data.

```
customer.getOrders() returns:
  PersistentBag (Hibernate proxy collection)
  |-- initialized = false
  |-- session = Session@xyz (reference to current session)
  
customer.getOrders().size() triggers:
  1. Proxy detects it's not initialized
  2. Checks if Session is still open (if NOT -> LazyInitializationException!)
  3. Executes: SELECT * FROM orders WHERE customer_id = ?
  4. Populates the collection
  5. Sets initialized = true
  6. Returns actual size
```

### Eager Loading
```java
@ManyToOne(fetch = FetchType.EAGER)
private Customer customer;
// SQL: Loads Customer AND related data immediately via JOIN
// SELECT c.*, o.* FROM customers c JOIN orders o ON ...
```

### Defaults

| Association | Default Fetch Type |
|---|---|
| `@ManyToOne` | EAGER |
| `@OneToOne` | EAGER |
| `@OneToMany` | LAZY |
| `@ManyToMany` | LAZY |

**Best Practice:** Always set `@ManyToOne(fetch = FetchType.LAZY)` and `@OneToOne(fetch = FetchType.LAZY)`. Override defaults.

## 7.2 The N+1 Query Problem

The most common Hibernate performance problem in production.

### Root Cause Analysis

The N+1 problem occurs when:
1. You load a list of parent entities (1 query)
2. For each parent, Hibernate lazily loads a child collection (N queries)
3. Total: 1 + N queries

**Why it's dangerous:** With 100 customers, you get 101 queries. With 10,000 customers, you get 10,001 queries. Each query has network round-trip overhead (1-5ms). 10,001 queries x 2ms = 20 seconds just in network latency!

```java
// N+1 Problem Example:
List<Customer> customers = customerRepository.findAll();
// Query 1: SELECT * FROM customers  (returns 100 customers)

for (Customer c : customers) {
    System.out.println(c.getOrders().size());
    // Query 2: SELECT * FROM orders WHERE customer_id = 1
    // Query 3: SELECT * FROM orders WHERE customer_id = 2
    // ...
    // Query 101: SELECT * FROM orders WHERE customer_id = 100
}
// TOTAL: 1 + 100 = 101 queries! Extremely slow!
```

### Solution 1: JOIN FETCH (JPQL)
```java
@Query("SELECT c FROM Customer c JOIN FETCH c.orders")
List<Customer> findAllWithOrders();
// Single query: SELECT c.*, o.* FROM customers c JOIN orders o ON ...
```

**Warning -- Cartesian Product Problem:** If you JOIN FETCH two collections simultaneously, you get a Cartesian product. Customer with 5 orders and 3 addresses = 15 result rows per customer!

```java
// BAD: Cartesian product (MultipleBagFetchException with Lists)
@Query("SELECT c FROM Customer c JOIN FETCH c.orders JOIN FETCH c.addresses")
List<Customer> findAllWithOrdersAndAddresses(); // EXCEPTION!

// Fix: Use Set instead of List for one collection, OR fetch in separate queries
```

### Solution 2: @EntityGraph
```java
@EntityGraph(attributePaths = {"orders"})
List<Customer> findAll();
// Generates LEFT JOIN FETCH automatically
```

### Solution 3: @BatchSize
```java
@OneToMany(mappedBy = "customer")
@BatchSize(size = 25)
private List<Order> orders;
// Instead of 100 queries, fires 4 queries (100/25 = 4 batches):
// SELECT * FROM orders WHERE customer_id IN (1,2,3,...,25)
// SELECT * FROM orders WHERE customer_id IN (26,27,...,50)
// ...
```

**When to use @BatchSize:** When you can't use JOIN FETCH (e.g., pagination with JOIN FETCH fails because Hibernate applies LIMIT in-memory). @BatchSize works correctly with pagination.

### How to Detect N+1 in Production

```yaml
# Enable Hibernate statistics
spring:
  jpa:
    properties:
      hibernate:
        generate_statistics: true
# Check logs for:
# Session Metrics { 101 JDBC statements prepared }
# If statement count is much higher than expected, you have N+1!
```

### Interview Questions for Part 7

**Q: What causes the N+1 problem?**
A: Loading N parent entities in one query, then lazily loading a child collection for each parent triggers N additional queries. Total = 1 + N. Fix with JOIN FETCH, @EntityGraph, or @BatchSize.

**Q: Why can't you use JOIN FETCH with pagination?**
A: When you JOIN FETCH a collection and use Pageable, Hibernate can't apply SQL LIMIT/OFFSET correctly (each parent has multiple rows from the JOIN). Hibernate falls back to in-memory pagination, loading ALL data first. Use @BatchSize or DTO projections instead.

---

# Part 8: Hibernate Query Methods

### Deep Theory: How Hibernate Translates Queries

Hibernate provides three query languages. Understanding when to use each and what SQL they generate is crucial:

```
JPQL/HQL Query String
   |  (parsed by Hibernate Query Parser / SQM in Hibernate 6)
   v
SQL Abstract Syntax Tree (AST)
   |  (Dialect applies DB-specific rules)
   v
Native SQL String -> JDBC PreparedStatement -> Database
```

## 8.1 HQL (Hibernate Query Language)

```java
// HQL operates on ENTITIES, not tables
// Hibernate-specific (not portable to other JPA providers)

// Select
List<User> users = session.createQuery(
    "FROM User u WHERE u.status = :status", User.class)
    .setParameter("status", UserStatus.ACTIVE)
    .getResultList();

// Update
int updated = session.createQuery(
    "UPDATE User u SET u.status = :newStatus WHERE u.lastLogin < :cutoff")
    .setParameter("newStatus", UserStatus.INACTIVE)
    .setParameter("cutoff", LocalDateTime.now().minusDays(90))
    .executeUpdate();
```

### Production Tip: Bulk UPDATE Bypasses Persistence Context

When you use HQL/JPQL `UPDATE` or `DELETE`, Hibernate executes SQL directly without updating the persistence context. Entities in memory become stale!

```java
@Transactional
public void deactivateUsers() {
    entityManager.createQuery("UPDATE User u SET u.status = 'INACTIVE' WHERE ...")
        .executeUpdate();
    entityManager.clear(); // CRITICAL! Without this, cached entities still show old status
}
```

## 8.2 JPQL (Java Persistence Query Language)

```java
// JPQL is the JPA standard -- portable across ORM providers
// Very similar to HQL

@Query("SELECT u FROM User u WHERE u.email LIKE %:domain")
List<User> findByEmailDomain(@Param("domain") String domain);

@Query("SELECT NEW com.app.dto.UserSummaryDTO(u.id, u.name, u.email) " +
       "FROM User u WHERE u.status = :status")
List<UserSummaryDTO> findUserSummaries(@Param("status") UserStatus status);

// Aggregations
@Query("SELECT u.department, COUNT(u), AVG(u.salary) " +
       "FROM User u GROUP BY u.department")
List<Object[]> getDepartmentStats();
```

### Best Practice: Use DTO Projections for Read-Only Queries

Loading full entities for display-only purposes wastes resources:
- Loads ALL columns (including large TEXT/BLOB fields)
- Creates entity snapshots (memory overhead for dirty checking)
- Loads EAGER associations unnecessarily

DTO projections skip ALL of this overhead.

## 8.3 Native SQL

```java
// Use actual SQL -- not portable, but supports DB-specific features
@Query(value = "SELECT * FROM users WHERE email LIKE %?1 " +
               "ORDER BY created_at DESC LIMIT 10",
       nativeQuery = true)
List<User> findRecentByEmailDomain(String domain);

// With result mapping
@Query(value = "SELECT u.id, u.name, COUNT(o.id) as order_count " +
               "FROM users u LEFT JOIN orders o ON u.id = o.user_id " +
               "GROUP BY u.id, u.name",
       nativeQuery = true)
List<Object[]> getUserOrderCounts();
```

### When to Use Native SQL in Production

| Use Case | Why Native SQL |
|---|---|
| Window functions | `ROW_NUMBER() OVER(PARTITION BY ...)` not supported in JPQL |
| Common Table Expressions (CTEs) | `WITH ... AS (...)` not in JPQL |
| Full-text search | PostgreSQL `tsvector`, MySQL `MATCH AGAINST` |
| Database-specific JSON | PostgreSQL `jsonb_extract_path_text` |
| Performance-critical queries | Hand-optimized SQL with query hints |

## 8.4 Comparison

| Feature | HQL | JPQL | Native SQL |
|---|---|---|---|
| **Standard** | Hibernate-specific | JPA standard | Database-specific |
| **Operates on** | Entities | Entities | Tables |
| **Portability** | Hibernate only | Any JPA provider | Not portable |
| **DB functions** | Some | Limited | Full support |
| **Complex queries** | Good | Good | Best |
| **Use when** | Hibernate features needed | Default choice | Complex/optimized SQL |

### Interview Questions for Part 8

**Q: What is the difference between HQL and JPQL?**
A: HQL is Hibernate-specific and supports Hibernate extensions. JPQL is the JPA standard, portable across JPA providers. In practice, most developers use JPQL via `@Query` in Spring Data repositories.

**Q: Why do bulk HQL UPDATE/DELETE statements cause stale data?**
A: Because they execute SQL directly, bypassing the persistence context. Entities cached in the first-level cache still reflect old state. Fix: call `entityManager.clear()` or use `@Modifying(clearAutomatically = true)`.

---



# Part 9: Transaction Management

### What is Transaction Management in Spring?
Spring's `@Transactional` annotation provides **declarative transaction management** -- you annotate a method, and Spring automatically wraps it in a database transaction. No manual `begin/commit/rollback` code needed.

### Why @Transactional Over Manual Transactions
| Manual Transaction | @Transactional |
|---|---|
| 10+ lines of try/catch/finally | Single annotation |
| Easy to forget rollback | Automatic rollback on exceptions |
| Scattered across codebase | Clean separation of concerns |
| Hard to test | Mockable, testable |

### Step-by-Step: How @Transactional Works Internally
```
1. Spring creates a proxy around the @Service class
2. When a @Transactional method is called:
   a. Proxy intercepts the call
   b. Opens a new transaction (or joins existing)
   c. Calls the actual method
   d. If method succeeds -> COMMIT
   e. If RuntimeException is thrown -> ROLLBACK
   f. If checked exception is thrown -> COMMIT (by default!)
```

> **Critical Gotcha:** @Transactional does NOT work on `private` methods or when calling a @Transactional method from within the **same class** (self-invocation bypasses the proxy).

### Deep Theory: Checked vs Unchecked Exception Rollback

This catches even experienced developers off guard:

```java
// RuntimeException (unchecked) -> ROLLS BACK (expected)
@Transactional
public void method1() {
    userRepository.save(user);
    throw new RuntimeException("Error!"); // Transaction ROLLED BACK
}

// Checked Exception -> COMMITS! (unexpected!)
@Transactional
public void method2() throws IOException {
    userRepository.save(user);
    throw new IOException("Error!"); // Transaction COMMITTED! User is saved!
}

// Fix: Explicitly rollback for checked exceptions
@Transactional(rollbackFor = Exception.class) // Rolls back for ANY exception
public void method3() throws IOException {
    userRepository.save(user);
    throw new IOException("Error!"); // Now ROLLED BACK correctly
}
```

**Best Practice:** Always use `@Transactional(rollbackFor = Exception.class)` in production code.

## 9.1 ACID Properties

| Property | Meaning | Example |
|---|---|---|
| **Atomicity** | All or nothing -- entire transaction succeeds or rolls back | Transfer $100: debit AND credit must both succeed |
| **Consistency** | Database moves from one valid state to another | Balance never goes negative if constraint exists |
| **Isolation** | Concurrent transactions don't interfere | Two users buying last item -- only one succeeds |
| **Durability** | Committed data survives crashes | After commit, data persists even if server restarts |

### Real-World ACID Scenario: Banking Transfer

```java
@Transactional(rollbackFor = Exception.class)
public void transfer(Long fromId, Long toId, BigDecimal amount) {
    Account from = accountRepo.findById(fromId)
        .orElseThrow(() -> new AccountNotFoundException(fromId));
    Account to = accountRepo.findById(toId)
        .orElseThrow(() -> new AccountNotFoundException(toId));
    
    from.debit(amount);   // Atomicity: if this succeeds but credit fails...
    to.credit(amount);    // ...both are rolled back (all or nothing)
    // Isolation: concurrent transfer uses @Version (optimistic lock)
    // Durability: once committed, even a server crash won't lose the data
}
```

## 9.2 Spring @Transactional

### When to Use @Transactional
- **Service layer methods** that modify data (INSERT, UPDATE, DELETE)
- **Multi-step operations** where all steps must succeed or fail together
- Methods that read data and need **snapshot consistency** (`readOnly = true`)

### When NOT to Use @Transactional
- **Controller methods** -- transactions should be scoped at the service layer
- **Very long-running operations** -- holding a transaction for minutes blocks database resources
- **External API calls** within a transaction -- the API call cannot be rolled back

### Production Anti-Pattern: Calling External APIs Inside a Transaction

```java
// BAD: External API call inside transaction
@Transactional
public void processOrder(OrderRequest req) {
    Order order = orderRepo.save(new Order(req));
    paymentGateway.charge(req.getPaymentInfo()); // Takes 2-5 seconds!
    // Transaction holds DB connection for 5+ seconds -> connection pool exhaustion!
}

// GOOD: Separate transaction from external call
public void processOrder(OrderRequest req) {
    Order order = createOrder(req);              // @Transactional (fast)
    PaymentResult result = paymentGateway.charge(req); // No transaction
    updateOrderPayment(order.getId(), result);   // @Transactional (fast)
}
```

```java
@Service
public class OrderService {

    @Transactional // Wraps method in a database transaction
    public Order placeOrder(OrderRequest request) {
        // 1. Validate inventory
        Product product = productRepository.findById(request.getProductId())
            .orElseThrow(() -> new ProductNotFoundException(request.getProductId()));

        if (product.getStock() < request.getQuantity()) {
            throw new InsufficientStockException();
        }

        // 2. Reduce stock
        product.setStock(product.getStock() - request.getQuantity());

        // 3. Create order
        Order order = new Order();
        order.setProduct(product);
        order.setQuantity(request.getQuantity());
        order.setTotalPrice(product.getPrice()
            .multiply(BigDecimal.valueOf(request.getQuantity())));

        // 4. Save and return
        return orderRepository.save(order);
        // If ANY step throws an exception, ALL changes are rolled back
    }
}
```

## 9.3 Transaction Propagation

### What is Transaction Propagation?
Propagation defines what happens when a @Transactional method calls another @Transactional method. Should they share the same transaction? Create a new one? Throw an error?

### Why This Matters in Production
Consider: An order placement method calls an audit logging method. If the order fails and rolls back, should the audit log also roll back? Usually NO -- you want the audit log to persist. This is where `REQUIRES_NEW` propagation saves you.

| Propagation | Behavior | Use Case |
|---|---|---|
| `REQUIRED` (default) | Join existing or create new | Most service methods |
| `REQUIRES_NEW` | Always create new (suspend existing) | Audit logging that must persist even if parent fails |
| `SUPPORTS` | Join existing or run non-transactional | Read-only queries |
| `NOT_SUPPORTED` | Suspend existing, run non-transactional | Non-critical operations |
| `MANDATORY` | Must have existing, throw if none | Methods that should never be called directly |
| `NEVER` | Throw if transaction exists | Methods that must not run in a transaction |
| `NESTED` | Create savepoint within existing | Partial rollbacks |

### Deep Dive: REQUIRES_NEW vs NESTED

```java
// REQUIRES_NEW: Completely separate transaction
// If inner fails, outer can still commit
@Transactional
public void placeOrder(OrderRequest req) {
    Order order = orderRepo.save(new Order(req));
    try {
        notificationService.sendEmail(order); // REQUIRES_NEW
    } catch (Exception e) {
        log.error("Email failed, but order is still saved");
    }
}

// NESTED: Savepoint within SAME transaction
// If nested rolls back, outer can continue
// But if outer rolls back, ALL nested changes also roll back
@Transactional
public void importBatch(List<Record> records) {
    for (Record r : records) {
        try {
            processRecord(r); // NESTED: savepoint per record
        } catch (Exception e) {
            log.error("Record {} failed, skipping", r.getId());
        }
    }
}
```

```java
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void logAuditEvent(String action, String details) {
    // This runs in its OWN transaction
    // Even if the calling method rolls back, audit log is preserved
    AuditLog log = new AuditLog(action, details, Instant.now());
    auditRepository.save(log);
}
```

## 9.4 Isolation Levels

### Deep Theory: What Each Isolation Problem Looks Like

**Dirty Read:** Transaction A reads uncommitted data from Transaction B. If B rolls back, A has read data that never existed.

**Non-Repeatable Read:** Transaction A reads a row, Transaction B modifies it and commits. A reads again and gets different values.

**Phantom Read:** Transaction A counts rows matching a condition. Transaction B inserts a new matching row. A counts again and gets a different count.

| Level | Dirty Read | Non-Repeatable Read | Phantom Read | Performance |
|---|---|---|---|---|
| **READ_UNCOMMITTED** | Yes | Yes | Yes | Fastest |
| **READ_COMMITTED** | No | Yes | Yes | Good (PostgreSQL default) |
| **REPEATABLE_READ** | No | No | Yes | Medium (MySQL default) |
| **SERIALIZABLE** | No | No | No | Slowest |

```java
@Transactional(isolation = Isolation.READ_COMMITTED)
public BigDecimal getAccountBalance(Long accountId) { ... }
```

**Production Rule:** Use your database's default isolation level unless you have a specific reason to change. Use `@Version` (optimistic locking) instead of SERIALIZABLE for concurrency control.

## 9.5 Read-Only Transactions

```java
@Transactional(readOnly = true) // Performance optimization
public List<User> getAllActiveUsers() {
    return userRepository.findByStatus(UserStatus.ACTIVE);
    // Hibernate skips dirty checking -- faster!
    // Spring may route to read replica if configured
}
```

### Deep Theory: Three Benefits of readOnly = true

1. **Hibernate optimization:** Skips dirty checking entirely (no entity snapshots stored, no field-by-field comparison at flush)
2. **Database optimization:** Some databases optimize read-only connections (PostgreSQL can avoid WAL overhead)
3. **Read replica routing:** Spring can route readOnly transactions to a database read replica using `AbstractRoutingDataSource`, reducing load on the primary

### Interview Questions for Part 9

**Q: Why does @Transactional NOT rollback on checked exceptions by default?**
A: By Spring design, checked exceptions are considered "recoverable" and don't trigger rollback. Use `@Transactional(rollbackFor = Exception.class)` to override.

**Q: What happens if you call a @Transactional method from within the same class?**
A: The proxy is bypassed (self-invocation), so the second method runs without its own transaction. Fix: inject the bean into itself or extract to a separate service.

**Q: When would you use REQUIRES_NEW propagation?**
A: For operations that must succeed independently, such as audit logging, notification tracking, or metrics. Even if the business operation rolls back, the audit log persists.

---

# Part 10: Spring Data JPA Introduction

## 10.1 What is Spring Data JPA?

**Spring Data JPA** is an abstraction layer on top of JPA/Hibernate that eliminates boilerplate repository code. You define an interface, and Spring generates the implementation at runtime.

### Why Spring Data JPA Exists
Without Spring Data JPA, every entity requires a repository class with 5+ methods of repetitive code (find, save, delete, update, count). Spring Data JPA generates these implementations **automatically** from just an interface declaration.

### Design Patterns Used
| Pattern | Where Used |
|---|---|
| **Repository Pattern** | Each interface represents a data access object for one entity |
| **Proxy Pattern** | Spring creates a runtime proxy implementing the interface |
| **Template Method** | `SimpleJpaRepository` provides default implementations |
| **Strategy Pattern** | Query derivation strategies (method name, @Query, native) |

```java
// WITHOUT Spring Data JPA -- manual repository
@Repository
public class UserRepositoryImpl {

    @PersistenceContext
    private EntityManager em;

    public User findById(Long id) {
        return em.find(User.class, id);
    }

    public List<User> findByStatus(UserStatus status) {
        return em.createQuery(
            "SELECT u FROM User u WHERE u.status = :status", User.class)
            .setParameter("status", status)
            .getResultList();
    }

    public User save(User user) {
        if (user.getId() == null) {
            em.persist(user);
            return user;
        }
        return em.merge(user);
    }

    public void delete(User user) {
        em.remove(em.contains(user) ? user : em.merge(user));
    }

    public List<User> findAll() {
        return em.createQuery("SELECT u FROM User u", User.class)
            .getResultList();
    }
}

// WITH Spring Data JPA -- just an interface!
public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByStatus(UserStatus status);
    // That's it! Spring generates everything else automatically.
}
```

## 10.2 How Spring Data JPA Works

1. You define an interface extending `JpaRepository`
2. Spring Boot scans for repository interfaces at startup
3. Spring Data creates a **proxy** implementation at runtime
4. The proxy delegates to `SimpleJpaRepository` (default implementation)
5. `SimpleJpaRepository` uses `EntityManager` internally

### Deep Dive: What SimpleJpaRepository Does Internally

```java
// This is what Spring generates FOR YOU:
public class SimpleJpaRepository<T, ID> implements JpaRepository<T, ID> {
    
    private final EntityManager em;
    
    @Transactional
    public <S extends T> S save(S entity) {
        if (isNew(entity)) {
            em.persist(entity);   // New entity -> INSERT
            return entity;
        } else {
            return em.merge(entity); // Existing entity -> UPDATE
        }
    }
    
    // isNew() checks: is entity.getId() == null?
    // If yes -> persist(). If no -> merge().
    // This is why @GeneratedValue matters!
}
```

**Production Gotcha -- save() on Entity with Preset ID:**
If you set the ID manually before calling `save()`, Spring thinks the entity already exists and calls `merge()` instead of `persist()`. This triggers a SELECT to check if the entity exists, then an INSERT -- resulting in 2 queries instead of 1. Fix: implement `Persistable<ID>` interface.

### Interview Questions for Part 10

**Q: How does Spring Data JPA decide whether to call persist() or merge() in save()?**
A: It checks `isNew()` which by default checks if the entity's `@Id` field is null. Null ID means new entity -> persist(). Non-null ID means existing -> merge(). Override this by implementing `Persistable<ID>`.

---

# Part 11: Spring Data JPA Architecture

## 11.1 Architecture Diagram

```
+---------------------------------------------------------------+
|                      Spring Boot Application                   |
|                                                                |
|  +------------------+                                          |
|  |   Controller     |  @RestController                         |
|  |   (REST API)     |  Handles HTTP requests                   |
|  +--------+---------+                                          |
|           |                                                    |
|           v                                                    |
|  +------------------+                                          |
|  |    Service        |  @Service @Transactional                |
|  |   (Business       |  Business logic and                     |
|  |    Logic)         |  transaction boundaries                 |
|  +--------+---------+                                          |
|           |                                                    |
|           v                                                    |
|  +------------------+                                          |
|  |   Repository     |  JpaRepository interface                 |
|  |   (Data Access)  |  Auto-generated implementation           |
|  +--------+---------+                                          |
|           |                                                    |
|           v                                                    |
|  +------------------+                                          |
|  | SimpleJpaRepo    |  Spring Data's default implementation    |
|  | (Generated Proxy)|  Uses EntityManager internally           |
|  +--------+---------+                                          |
|           |                                                    |
|           v                                                    |
|  +------------------+  +-------------------+                   |
|  | EntityManager    |  | Hibernate Session |                   |
|  | (JPA Standard)   |  | (Implementation)  |                   |
|  +--------+---------+  +-------------------+                   |
|           |                                                    |
|           v                                                    |
|  +------------------+                                          |
|  |   JDBC / HikariCP|  Connection pooling                     |
|  +--------+---------+                                          |
|           |                                                    |
|           v                                                    |
|  +------------------+                                          |
|  |   Database       |  PostgreSQL, MySQL, Oracle               |
|  +------------------+                                          |
+---------------------------------------------------------------+
```

## 11.2 The Stack

| Layer | Technology | Role |
|---|---|---|
| API | Spring MVC / WebFlux | REST endpoints |
| Service | Spring @Service | Business logic, transactions |
| Repository | Spring Data JPA | Data access abstraction |
| ORM | Hibernate 6 | Object-relational mapping |
| Connection Pool | HikariCP | JDBC connection management |
| Database | PostgreSQL/MySQL | Data storage |

### Deep Dive: Request Lifecycle Through the Stack

```
GET /api/users/1
  |
  v
Controller: userService.getUser(1)
  |
  v
Spring AOP Proxy intercepts @Transactional
  -> Obtains Connection from HikariCP pool
  -> Sets autocommit = false
  -> Binds Connection to ThreadLocal
  |
  v
Service calls userRepository.findById(1)
  |
  v
Spring Data proxy delegates to SimpleJpaRepository.findById()
  -> Calls entityManager.find(User.class, 1)
  |
  v
Hibernate checks 1st level cache (Persistence Context)
  -> Cache MISS -> generates SQL via Dialect
  -> SELECT u.* FROM users u WHERE u.id = ?
  |
  v
JDBC PreparedStatement executes on physical Connection
  -> ResultSet returned
  -> Hibernate maps to User entity
  -> Stores in Persistence Context (1st level cache)
  |
  v
Service returns UserDTO
  -> AOP Proxy calls Connection.commit()
  -> Connection returned to HikariCP pool
  |
  v
Controller returns ResponseEntity<UserDTO> as JSON
```

---

# Part 12: Spring Data JPA Repositories

## 12.1 Repository Hierarchy

```
Repository (Marker interface)
    |
CrudRepository (CRUD operations)
    |
ListCrudRepository (List-returning CRUD)
    |
PagingAndSortingRepository (+ Pagination, Sorting)
    |
JpaRepository (+ JPA-specific: flush, batch, example queries)
```

## 12.2 CrudRepository

```java
// Provides basic CRUD
public interface CrudRepository<T, ID> extends Repository<T, ID> {
    <S extends T> S save(S entity);
    Optional<T> findById(ID id);
    boolean existsById(ID id);
    Iterable<T> findAll();
    long count();
    void deleteById(ID id);
    void delete(T entity);
}
```

## 12.3 JpaRepository (Recommended)

```java
// Extends CrudRepository + adds JPA features
public interface JpaRepository<T, ID> extends
        ListCrudRepository<T, ID>,
        ListPagingAndSortingRepository<T, ID>,
        QueryByExampleExecutor<T> {

    void flush();
    <S extends T> S saveAndFlush(S entity);
    void deleteAllInBatch();
    List<T> findAll(Sort sort);
    Page<T> findAll(Pageable pageable);
}

// Usage:
public interface ProductRepository extends JpaRepository<Product, Long> {
    // Inherits: save, findById, findAll, count, delete,
    //           flush, saveAndFlush, pagination, sorting, etc.
}
```

## 12.4 When to Use Which

| Repository | Use When |
|---|---|
| `CrudRepository` | Simple CRUD, no pagination needed |
| `PagingAndSortingRepository` | Need pagination but no JPA features |
| `JpaRepository` | Default choice for Spring Boot apps |

### Interview Questions for Part 12

**Q: What is the difference between CrudRepository and JpaRepository?**
A: JpaRepository extends CrudRepository and adds JPA-specific methods: `flush()`, `saveAndFlush()`, `deleteAllInBatch()`, and full pagination support. Always use JpaRepository in Spring Boot.

**Q: Why does deleteAllInBatch() exist alongside deleteAll()?**
A: `deleteAll()` loads all entities first, then deletes each one individually (N queries). `deleteAllInBatch()` executes a single `DELETE FROM table` SQL (1 query). For large tables, batch is orders of magnitude faster.

---

# Part 13: Query Methods in Spring Data JPA

### Three Ways to Define Queries in Spring Data JPA
Spring Data JPA provides three strategies for creating queries, from simplest to most powerful:

| Strategy | When to Use | Example |
|---|---|---|
| **Derived query (method name)** | Simple conditions (1-3 fields) | `findByName(String name)` |
| **@Query (JPQL)** | Complex queries, joins, aggregations | `@Query("SELECT u FROM User u WHERE...")` |
| **Native query** | Database-specific features, complex analytics | `@Query(value = "SELECT...", nativeQuery = true)` |

> **Rule of Thumb:** Start with derived queries. Move to @Query when method names become unreadable (more than 3 conditions). Use native queries only when you need database-specific syntax.

### Deep Theory: How Spring Data Derives Queries From Method Names

At startup, Spring Data parses each method name into tokens:

```
findByStatusAndRoleOrderByNameAsc
  |       |     |      |      |
  v       v     v      v      v
 find   Status  And   Role   OrderBy Name Asc
  |       |           |      |
  v       v           v      v
SELECT  WHERE status= AND role=  ORDER BY name ASC

Generated JPQL:
SELECT u FROM User u WHERE u.status = ?1 AND u.role = ?2 ORDER BY u.name ASC
```

**If Spring Data cannot parse the method name, the application fails to start** (fail-fast). This is actually a feature -- it catches query typos at startup rather than at runtime.

## 13.1 Method Name Query Derivation

### How It Works
Spring Data parses method names and generates JPQL automatically. The method name IS the query -- Spring breaks it into parts:

```java
public interface UserRepository extends JpaRepository<User, Long> {

    // SELECT u FROM User u WHERE u.name = ?1
    List<User> findByName(String name);

    // SELECT u FROM User u WHERE u.email = ?1
    Optional<User> findByEmail(String email);

    // SELECT u FROM User u WHERE u.status = ?1 AND u.role = ?2
    List<User> findByStatusAndRole(UserStatus status, Role role);

    // SELECT u FROM User u WHERE u.name LIKE %?1%
    List<User> findByNameContaining(String keyword);

    // SELECT u FROM User u WHERE u.age BETWEEN ?1 AND ?2
    List<User> findByAgeBetween(int min, int max);

    // SELECT u FROM User u WHERE u.status IN ?1
    List<User> findByStatusIn(Collection<UserStatus> statuses);

    // SELECT u FROM User u WHERE u.deletedAt IS NULL
    List<User> findByDeletedAtIsNull();

    // SELECT u FROM User u ORDER BY u.createdAt DESC
    List<User> findAllByOrderByCreatedAtDesc();

    // COUNT
    long countByStatus(UserStatus status);

    // EXISTS
    boolean existsByEmail(String email);

    // DELETE
    void deleteByStatus(UserStatus status);

    // LIMIT
    List<User> findTop10ByOrderByCreatedAtDesc();
    Optional<User> findFirstByOrderByCreatedAtDesc();
}
```

## 13.2 Query Keywords Reference

| Keyword | SQL Equivalent | Example |
|---|---|---|
| `And` | AND | `findByNameAndEmail` |
| `Or` | OR | `findByNameOrEmail` |
| `Between` | BETWEEN | `findByAgeBetween` |
| `LessThan` | < | `findByAgeLessThan` |
| `GreaterThan` | > | `findByAgeGreaterThan` |
| `Like` | LIKE | `findByNameLike` |
| `Containing` | LIKE %...% | `findByNameContaining` |
| `StartingWith` | LIKE ...% | `findByNameStartingWith` |
| `In` | IN (...) | `findByStatusIn` |
| `IsNull` | IS NULL | `findByDeletedAtIsNull` |
| `IsNotNull` | IS NOT NULL | `findByEmailIsNotNull` |
| `OrderBy` | ORDER BY | `findByStatusOrderByNameAsc` |
| `Not` | <> | `findByStatusNot` |
| `True` / `False` | = true/false | `findByActiveTrue` |

---

# Part 14: Custom Queries

### Deep Theory: Why @Query Exists

Derived query methods work great for 1-3 conditions. But when you need JOINs, GROUP BY, subqueries, or when the method name becomes `findByStatusAndRoleAndDepartmentAndSalaryGreaterThanAndCreatedAtAfter`, it's time for `@Query`. The query is validated at startup -- if you have a JPQL syntax error, the application fails to start.

## 14.1 @Query with JPQL

```java
public interface OrderRepository extends JpaRepository<Order, Long> {

    // JPQL -- uses entity names, not table names
    @Query("SELECT o FROM Order o WHERE o.customer.id = :customerId " +
           "AND o.status = :status ORDER BY o.createdAt DESC")
    List<Order> findCustomerOrdersByStatus(
        @Param("customerId") Long customerId,
        @Param("status") OrderStatus status);

    // Projection -- return DTO instead of entity
    @Query("SELECT NEW com.app.dto.OrderSummary(o.id, o.totalAmount, " +
           "o.status, o.createdAt) FROM Order o " +
           "WHERE o.customer.id = :customerId")
    List<OrderSummary> findOrderSummaries(@Param("customerId") Long customerId);

    // Aggregation
    @Query("SELECT o.status, COUNT(o), SUM(o.totalAmount) " +
           "FROM Order o GROUP BY o.status")
    List<Object[]> getOrderStatistics();

    // Update query
    @Modifying
    @Transactional
    @Query("UPDATE Order o SET o.status = :newStatus " +
           "WHERE o.status = :oldStatus AND o.createdAt < :cutoff")
    int bulkUpdateStatus(@Param("oldStatus") OrderStatus oldStatus,
                         @Param("newStatus") OrderStatus newStatus,
                         @Param("cutoff") LocalDateTime cutoff);
}
```

### Production Warning: @Modifying Requires clearAutomatically

When you use `@Modifying` with `@Query` for UPDATE/DELETE, the persistence context is NOT automatically cleared. Entities loaded before the bulk operation still show old values!

```java
@Modifying(clearAutomatically = true) // CRITICAL: clear stale cache
@Transactional
@Query("UPDATE Order o SET o.status = :newStatus WHERE ...")
int bulkUpdateStatus(...);
```

## 14.2 Native Queries

```java
// When you need database-specific features
@Query(value = "SELECT * FROM orders WHERE total_amount > :min " +
               "ORDER BY created_at DESC LIMIT :limit",
       nativeQuery = true)
List<Order> findExpensiveRecentOrders(@Param("min") BigDecimal min,
                                      @Param("limit") int limit);

// Complex analytics
@Query(value = """
    SELECT DATE(o.created_at) as order_date,
           COUNT(*) as total_orders,
           SUM(o.total_amount) as revenue
    FROM orders o
    WHERE o.created_at >= :startDate
    GROUP BY DATE(o.created_at)
    ORDER BY order_date
    """, nativeQuery = true)
List<Object[]> getDailyRevenue(@Param("startDate") LocalDate startDate);
```

---

# Part 15: Pagination and Sorting

### Deep Theory: Why Pagination is Non-Negotiable in Production

Without pagination, `findAll()` on a table with 1 million rows loads ALL rows into memory -> OutOfMemoryError, or at minimum, a 30-second response time. Every list endpoint in production MUST be paginated.

**Pagination generates TWO SQL queries:**
1. `SELECT ... LIMIT 20 OFFSET 40` (fetch the page data)
2. `SELECT COUNT(*) FROM ...` (total count for pagination metadata)

The COUNT query can be expensive on large tables. For infinite-scroll UIs, use `Slice<T>` instead of `Page<T>` to skip the count query.

## 15.1 Pageable

```java
// Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    Page<Product> findByCategory(String category, Pageable pageable);
}

// Service
@Transactional(readOnly = true)
public Page<ProductDTO> getProducts(String category, int page, int size) {
    Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());
    Page<Product> products = productRepository.findByCategory(category, pageable);
    return products.map(this::toDTO); // Map entity to DTO
}

// Controller
@GetMapping("/api/products")
public Page<ProductDTO> listProducts(
        @RequestParam(defaultValue = "") String category,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(defaultValue = "name,asc") String[] sort) {

    Sort sortObj = Sort.by(Sort.Direction.fromString(sort[1]), sort[0]);
    return productService.getProducts(category, page, size);
}
```

## 15.2 Page Response

```json
{
  "content": [ ... ],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 20,
    "sort": { "sorted": true, "orders": [{"property": "name", "direction": "ASC"}] }
  },
  "totalElements": 156,
  "totalPages": 8,
  "last": false,
  "first": true,
  "numberOfElements": 20
}
```

## 15.3 Sorting

```java
// Multiple sort criteria
Sort sort = Sort.by(
    Sort.Order.desc("priority"),
    Sort.Order.asc("name")
);
List<Product> sorted = productRepository.findAll(sort);
```

---

# Part 16: Spring Data JPA Specifications

### What are Specifications?
Specifications allow you to build **dynamic, composable queries** at runtime. Instead of writing separate repository methods for every possible filter combination, you create reusable building blocks that can be combined with AND/OR.

### Why Specifications Over Multiple Repository Methods
Imagine a product search page with 6 optional filters (category, price range, keyword, brand, rating, availability). Without Specifications, you'd need 2⁶ = 64 repository methods for every possible combination. With Specifications, you need just 6 reusable building blocks.

### When to Use Specifications
- **Search/filter pages** with multiple optional criteria
- **Admin dashboards** where users combine filters dynamically
- When query conditions are known only at runtime

### When NOT to Use Specifications
- Simple, fixed queries -- use derived query methods instead
- Complex analytics -- use native queries or views
- When there are only 1-2 filter conditions

### Design Pattern: Specification Pattern (Domain-Driven Design)
This implements the **Specification pattern** from DDD -- each specification encapsulates a single business rule that can be combined with `and()`, `or()`, `not()`.

## 16.1 Dynamic Queries with Specifications

```java
// Repository must extend JpaSpecificationExecutor
public interface ProductRepository extends JpaRepository<Product, Long>,
        JpaSpecificationExecutor<Product> {
}

// Specification class
public class ProductSpecifications {

    public static Specification<Product> hasCategory(String category) {
        return (root, query, cb) ->
            category == null ? null :
            cb.equal(root.get("category"), category);
    }

    public static Specification<Product> priceBetween(
            BigDecimal min, BigDecimal max) {
        return (root, query, cb) -> {
            if (min == null && max == null) return null;
            if (min != null && max != null)
                return cb.between(root.get("price"), min, max);
            if (min != null)
                return cb.greaterThanOrEqualTo(root.get("price"), min);
            return cb.lessThanOrEqualTo(root.get("price"), max);
        };
    }

    public static Specification<Product> nameContains(String keyword) {
        return (root, query, cb) ->
            keyword == null ? null :
            cb.like(cb.lower(root.get("name")),
                    "%" + keyword.toLowerCase() + "%");
    }

    public static Specification<Product> isActive() {
        return (root, query, cb) ->
            cb.equal(root.get("active"), true);
    }
}

// Service -- compose specifications dynamically
@Transactional(readOnly = true)
public Page<Product> searchProducts(ProductSearchRequest req, Pageable pageable) {
    Specification<Product> spec = Specification
        .where(ProductSpecifications.isActive())
        .and(ProductSpecifications.hasCategory(req.getCategory()))
        .and(ProductSpecifications.priceBetween(req.getMinPrice(), req.getMaxPrice()))
        .and(ProductSpecifications.nameContains(req.getKeyword()));

    return productRepository.findAll(spec, pageable);
}
```

### Performance Tip: Avoid N+1 with Specifications

Specifications generate JPQL that can trigger N+1 if the matched entities have LAZY associations that you access later. Combine Specifications with `@EntityGraph` or a custom `Specification` that adds a `JOIN FETCH`:

```java
public static Specification<Product> fetchCategory() {
    return (root, query, cb) -> {
        if (query.getResultType() != Long.class) { // Skip for COUNT queries
            root.fetch("category", JoinType.LEFT);
        }
        return null;
    };
}
```

### Interview Questions for Part 16

**Q: When should you use Specifications vs derived query methods?**
A: Use Specifications when you have dynamic, optional filters that combine at runtime (search pages with multiple checkboxes). Use derived methods for fixed, simple queries.

**Q: Can you combine Specifications with pagination?**
A: Yes. Pass both `Specification<T>` and `Pageable` to `repository.findAll(spec, pageable)`. The Specification handles WHERE clauses, Pageable handles LIMIT/OFFSET/ORDER BY.

---



# Part 17: Performance Optimization

### Deep Theory: The Three Pillars of Hibernate Performance

Every Hibernate performance problem falls into one of three categories:
1. **Too many queries** (N+1 problem) -- Fix with JOIN FETCH, @EntityGraph, @BatchSize
2. **Too much data** (loading full entities when only 3 columns needed) -- Fix with DTO projections
3. **Too long transactions** (holding DB connection for seconds) -- Fix by separating external calls

Mastering these three areas eliminates 95% of Hibernate performance issues.

## 17.1 Batch Fetching

```java
// application.yml
spring:
  jpa:
    properties:
      hibernate:
        default_batch_fetch_size: 25
        jdbc:
          batch_size: 50
        order_inserts: true
        order_updates: true
```

```java
// Entity-level batch size
@Entity
public class Customer {
    @OneToMany(mappedBy = "customer")
    @BatchSize(size = 25) // Fetch orders in batches of 25
    private List<Order> orders;
}
// Instead of N queries, generates: SELECT * FROM orders WHERE customer_id IN (?,?,?,...,?)
```

## 17.2 Connection Pooling (HikariCP)

### Deep Theory: Why Connection Pool Sizing Matters

Opening a database connection takes 20-50ms (TCP handshake, SSL negotiation, authentication). HikariCP pre-creates connections so they're ready instantly.

**Formula for pool size:** `connections = (core_count * 2) + effective_spindle_count`
For a 4-core server with SSD: `(4 * 2) + 1 = 9` connections max. Most apps work well with 10-20.

**Warning:** Setting pool size too high HURTS performance. With 100 connections, the database spends more time context-switching between connections than executing queries.

```yaml
spring:
  datasource:
    hikari:
      maximum-pool-size: 20        # Max connections
      minimum-idle: 5              # Min idle connections
      idle-timeout: 300000         # 5 min idle timeout
      connection-timeout: 20000    # 20 sec connection timeout
      max-lifetime: 1800000        # 30 min max connection lifetime
      leak-detection-threshold: 60000  # Detect connection leaks
```

**Production Tip -- leak-detection-threshold:** If a connection is checked out for longer than this threshold (60s), HikariCP logs a warning with the stack trace showing WHERE the connection was borrowed. This is invaluable for finding long-running transactions.

## 17.3 DTO Projections (Avoid Fetching Full Entities)

### Deep Theory: Why DTO Projections are Critical

Loading a full entity triggers:
1. ALL columns selected (including large TEXT/BLOB)
2. Entity snapshot created (400 bytes per entity for dirty checking)
3. Entity stored in persistence context (memory)
4. All EAGER associations loaded (more queries)

A DTO projection avoids ALL of this overhead.

| Projection Type | Performance | Type Safety | Use When |
|---|---|---|---|
| Interface-based | Good | Compile-time | Simple projections |
| Class-based (record) | Best | Compile-time | Complex projections |
| Tuple / Object[] | Best | No | Quick analytics |

```java
// Interface-based projection
public interface UserSummary {
    Long getId();
    String getName();
    String getEmail();
}

public interface UserRepository extends JpaRepository<User, Long> {
    List<UserSummary> findByStatus(UserStatus status);
    // Generates: SELECT u.id, u.name, u.email FROM users u WHERE u.status = ?
    // NOT: SELECT * FROM users ... (avoids loading unnecessary columns)
}

// Class-based projection (DTO) -- best performance
public record UserDTO(Long id, String name, String email) {}

@Query("SELECT new com.app.dto.UserDTO(u.id, u.name, u.email) " +
       "FROM User u WHERE u.status = :status")
List<UserDTO> findUserDTOs(@Param("status") UserStatus status);
```

## 17.4 Bulk Operations

```java
// BAD: Loading and saving one by one
for (Long id : userIds) {
    User user = userRepository.findById(id).get();
    user.setStatus(UserStatus.INACTIVE);
    userRepository.save(user); // N SELECT + N UPDATE queries!
}

// GOOD: Bulk update with @Query
@Modifying
@Transactional
@Query("UPDATE User u SET u.status = :status WHERE u.id IN :ids")
int bulkUpdateStatus(@Param("ids") List<Long> ids,
                     @Param("status") UserStatus status);
// Single UPDATE query regardless of list size
```

### Interview Questions for Part 17

**Q: How do you decide between interface-based and class-based DTO projections?**
A: Interface-based projections are simpler to write but slightly slower (Spring creates proxies). Class-based (records) are fastest because Hibernate creates objects directly. Use records for performance-critical paths.

**Q: What is the formula for HikariCP pool size?**
A: `(core_count * 2) + spindle_count`. For a 4-core server with SSD: ~9 connections. Setting pool size too high causes database context-switching overhead and actually degrades performance.

---

# Part 18: Hibernate Caching

### Deep Theory: Cache Lookup Flow

When you call `entityManager.find(User.class, 1L)`, Hibernate searches caches in order:

```
find(User.class, 1L)
  |
  v
1st Level Cache (Persistence Context) -- ALWAYS checked first
  |-- FOUND? Return immediately (same object reference)
  |-- NOT FOUND?
  v
2nd Level Cache (if enabled) -- Shared across sessions
  |-- FOUND? Hydrate entity from cached data, add to 1st level cache
  |-- NOT FOUND?
  v
Database Query -- SELECT * FROM users WHERE id = 1
  |-- Result mapped to entity
  |-- Stored in 1st level cache
  |-- Stored in 2nd level cache (if enabled for this entity)
  |-- Returned to caller
```

## 18.1 First-Level Cache (Session Cache)

**What:** Built-in, always-on cache within each Hibernate Session (EntityManager).

**Scope:** Per session (per transaction in Spring).

**How it works:**
```java
@Transactional
public void demonstrateFirstLevelCache() {
    // Query 1: Hits database
    User u1 = userRepository.findById(1L).get();
    // SQL: SELECT * FROM users WHERE id = 1

    // Query 2: Returns from cache -- NO database hit!
    User u2 = userRepository.findById(1L).get();
    // No SQL executed!

    assert u1 == u2; // Same object reference (identity guarantee)
}
```

## 18.2 Second-Level Cache

**What:** Shared cache across all Sessions. Optional, must be configured.

**Scope:** SessionFactory-level (application-wide).

```
+---------------------------------+
|     Application (Multiple       |
|     Concurrent Requests)        |
+---------------------------------+
   |          |           |
   v          v           v
+------+  +------+    +------+
|Sess 1|  |Sess 2|    |Sess 3|  <-- Each has own 1st level cache
+------+  +------+    +------+
     \       |        /
      +------+-------+
      | 2nd Level     |  <-- Shared across ALL sessions
      | Cache         |
      | (EhCache/     |
      |  Redis/       |
      |  Hazelcast)   |
      +-------+-------+
              |
              v
      +-------+-------+
      |   Database     |
      +---------------+
```

### Configuration

```xml
<!-- pom.xml -->
<dependency>
    <groupId>org.hibernate.orm</groupId>
    <artifactId>hibernate-jcache</artifactId>
</dependency>
<dependency>
    <groupId>org.ehcache</groupId>
    <artifactId>ehcache</artifactId>
</dependency>
```

```yaml
# application.yml
spring:
  jpa:
    properties:
      hibernate:
        cache:
          use_second_level_cache: true
          region.factory_class: jcache
        javax:
          cache:
            provider: org.ehcache.jsr107.EhcacheCachingProvider
```

```java
@Entity
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private BigDecimal price;
}
// Now Product entities are cached in 2nd level cache
// Subsequent findById() calls return from cache, not DB
```

### Cache Strategies

| Strategy | Description | Use When |
|---|---|---|
| `READ_ONLY` | Never changes after creation | Reference data, countries, currencies |
| `READ_WRITE` | Reads and updates | Most entities |
| `NONSTRICT_READ_WRITE` | Eventual consistency | Data where slight staleness is OK |
| `TRANSACTIONAL` | Full transaction support | JTA environments |

## 18.3 Query Cache

```yaml
spring:
  jpa:
    properties:
      hibernate:
        cache:
          use_query_cache: true
```

```java
@QueryHints(@QueryHint(name = "org.hibernate.cacheable", value = "true"))
List<Product> findByCategory(String category);
// Results of this query are cached
// Invalidated when any Product entity changes
```

### Production Warning: Query Cache Invalidation Trap

The query cache invalidates ALL cached queries for an entity type whenever ANY entity of that type is inserted, updated, or deleted. If you have a frequently-updated `Product` table, caching `findByCategory` is pointless -- the cache is invalidated on every product update.

**Use query cache ONLY for:** Rarely-changed reference data (countries, currencies, configuration values).

### Interview Questions for Part 18

**Q: What is the difference between 1st and 2nd level cache?**
A: 1st level cache is per-session, always-on, and guarantees object identity (same ID = same reference). 2nd level cache is shared across all sessions, optional, and must be explicitly configured per entity.

**Q: When should you NOT use the query cache?**
A: When the underlying entity table is frequently updated. The query cache invalidates ALL cached queries for an entity type on any INSERT/UPDATE/DELETE, making it counterproductive for actively modified tables.

---

# Part 19: Common Performance Problems

## 19.1 N+1 Query Problem

**Problem:** Loading a list of entities, then lazy-loading a relationship for each one.

```java
// This generates 1 + N queries:
List<Customer> customers = customerRepository.findAll(); // 1 query
for (Customer c : customers) {
    c.getOrders().size(); // N queries (one per customer)
}
```

**Solutions:**

| Solution | Method | Query Count |
|---|---|---|
| JOIN FETCH | `@Query("SELECT c FROM Customer c JOIN FETCH c.orders")` | 1 |
| @EntityGraph | `@EntityGraph(attributePaths = {"orders"})` | 1 |
| @BatchSize | `@BatchSize(size = 25)` on collection | N/25 |
| DTO Projection | Select only needed columns | 1 |

## 19.2 Lazy Loading Exceptions

**Problem:** `LazyInitializationException` when accessing lazy-loaded data outside Session.

```java
// BAD: Session is closed when controller tries to access orders
@GetMapping("/customers/{id}")
public Customer getCustomer(@PathVariable Long id) {
    Customer c = customerService.findById(id); // Session closes after service
    c.getOrders().size(); // LazyInitializationException!
}
```

**Solutions:**
```java
// Solution 1: Fetch eagerly in the query (BEST)
@Query("SELECT c FROM Customer c JOIN FETCH c.orders WHERE c.id = :id")
Customer findByIdWithOrders(@Param("id") Long id);

// Solution 2: @Transactional on the service method
@Transactional(readOnly = true)
public CustomerDTO getCustomerWithOrders(Long id) {
    Customer c = customerRepository.findById(id).orElseThrow();
    return new CustomerDTO(c, c.getOrders()); // Access while session is open
}

// Solution 3: EntityGraph
@EntityGraph(attributePaths = {"orders"})
Optional<Customer> findById(Long id);
```

### Production Warning: NEVER Use Open Session in View

`spring.jpa.open-in-view=true` (Spring Boot default!) keeps the Hibernate Session open through the entire HTTP request, including view rendering. This prevents LazyInitializationException but:
- Holds database connections for the entire request duration
- Leads to N+1 queries in controllers/templates
- Causes connection pool exhaustion under load

**Always disable it:** `spring.jpa.open-in-view=false`

## 19.3 Slow Queries

**Diagnosis:**
```yaml
spring:
  jpa:
    properties:
      hibernate:
        generate_statistics: true  # Log query statistics
        format_sql: true
    show-sql: true

logging:
  level:
    org.hibernate.SQL: DEBUG
    org.hibernate.orm.jdbc.bind: TRACE  # Show parameter values
```

**Solutions:**
- Add database indexes for frequently queried columns
- Use DTO projections instead of full entities
- Add `@BatchSize` for collections
- Use pagination for large result sets
- Avoid `SELECT *` via projections

## 19.4 Memory Issues

```java
// BAD: Loading 1 million entities into memory
List<User> all = userRepository.findAll(); // OutOfMemoryError!

// GOOD: Process in pages
int page = 0;
Page<User> batch;
do {
    batch = userRepository.findAll(PageRequest.of(page, 500));
    batch.getContent().forEach(this::processUser);
    entityManager.clear(); // Clear persistence context to free memory
    page++;
} while (batch.hasNext());
```

### Interview Questions for Part 19

**Q: What causes LazyInitializationException?**
A: Accessing a LAZY association after the Hibernate Session/EntityManager has been closed. The proxy can't execute the SQL to load data. Fix: use JOIN FETCH, @EntityGraph, or ensure access happens within a @Transactional method.

**Q: Should you enable spring.jpa.open-in-view?**
A: No. It holds database connections for the entire HTTP request including view rendering, leading to connection pool exhaustion. Always disable it and use JOIN FETCH or @EntityGraph instead.

---

# Part 20: Real Production Scenario

## 20.1 User Management System

### Architecture
```
+-----------+     +-------------+     +--------------+     +----------+
|  Client   | --> | Controller  | --> |   Service    | --> |Repository|
| (React)   |     | (REST API)  |     | (@Transact.) |     | (JPA)    |
+-----------+     +-------------+     +--------------+     +----------+
                                                                |
                                                                v
                                                          +----------+
                                                          | Database |
                                                          |PostgreSQL|
                                                          +----------+
```

### Entity
```java
@Entity
@Table(name = "users",
    indexes = @Index(name = "idx_user_email", columnList = "email"))
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE,
        generator = "user_seq")
    @SequenceGenerator(name = "user_seq",
        sequenceName = "user_sequence", allocationSize = 50)
    private Long id;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status = UserStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    @Embedded
    private Address address;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL,
               orphanRemoval = true)
    private List<UserSession> sessions = new ArrayList<>();

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

### Repository
```java
public interface UserRepository extends JpaRepository<User, Long>,
        JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.status = :status")
    Page<User> findByStatus(@Param("status") UserStatus status,
                            Pageable pageable);

    @EntityGraph(attributePaths = {"sessions"})
    Optional<User> findWithSessionsById(Long id);

    @Modifying
    @Query("UPDATE User u SET u.status = 'INACTIVE' " +
           "WHERE u.updatedAt < :cutoff AND u.status = 'ACTIVE'")
    int deactivateInactiveUsers(@Param("cutoff") LocalDateTime cutoff);

    @Query("SELECT new com.app.dto.UserSummaryDTO(u.id, u.firstName, " +
           "u.lastName, u.email, u.status) FROM User u")
    Page<UserSummaryDTO> findAllSummaries(Pageable pageable);
}
```

### Service
```java
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserDTO createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateEmailException(request.getEmail());
        }

        User user = new User();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());

        User saved = userRepository.save(user);
        return UserDTO.from(saved);
    }

    @Transactional(readOnly = true)
    public Page<UserSummaryDTO> listUsers(int page, int size) {
        return userRepository.findAllSummaries(
            PageRequest.of(page, size, Sort.by("createdAt").descending()));
    }

    @Transactional
    public UserDTO updateUser(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException(id));
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        // Dirty checking auto-saves changes on commit
        return UserDTO.from(user);
    }
}
```

### Controller
```java
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping
    public ResponseEntity<UserDTO> createUser(@Valid @RequestBody CreateUserRequest req) {
        UserDTO user = userService.createUser(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(user);
    }

    @GetMapping
    public Page<UserSummaryDTO> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return userService.listUsers(page, size);
    }

    @PutMapping("/{id}")
    public UserDTO updateUser(@PathVariable Long id,
                              @Valid @RequestBody UpdateUserRequest req) {
        return userService.updateUser(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
```

---

# Part 21: Microservices Data Strategy

## 21.1 Database Per Service Pattern

```
+------------------+    +------------------+    +------------------+
|  User Service    |    |  Order Service   |    | Payment Service  |
|  +-----------+   |    |  +-----------+   |    |  +-----------+   |
|  | Spring    |   |    |  | Spring    |   |    |  | Spring    |   |
|  | Data JPA  |   |    |  | Data JPA  |   |    |  | Data JPA  |   |
|  +-----------+   |    |  +-----------+   |    |  +-----------+   |
|       |          |    |       |          |    |       |          |
|  +-----------+   |    |  +-----------+   |    |  +-----------+   |
|  | User DB   |   |    |  | Order DB  |   |    |  | Payment DB|   |
|  | PostgreSQL|   |    |  | MySQL     |   |    |  | PostgreSQL|   |
|  +-----------+   |    |  +-----------+   |    |  +-----------+   |
+------------------+    +------------------+    +------------------+
```

### Key Rules:
1. Each service owns its database -- no direct cross-service DB access
2. Services communicate via APIs or events, never via shared DB
3. Each service has its own `application.yml` with its own datasource
4. **NO @ManyToOne or @OneToMany across service boundaries** -- use IDs and API calls

### Deep Theory: Why Database Per Service

Sharing a database between services creates **tight coupling**:
- Schema changes in one service break another
- One service's slow query blocks another's connections
- You can't independently scale or deploy services
- Transaction boundaries become unclear

## 21.2 Saga Pattern (Distributed Transactions)

```
Order Saga (Place Order):

1. Order Service: Create order (PENDING)
         |
         v
2. Payment Service: Reserve payment
         |
    Success? ----No----> Compensate: Cancel order
         |
        Yes
         |
         v
3. Inventory Service: Reserve stock
         |
    Success? ----No----> Compensate: Refund payment, Cancel order
         |
        Yes
         |
         v
4. Order Service: Confirm order (CONFIRMED)
```

```java
// Orchestration-based Saga
@Service
public class OrderSagaOrchestrator {

    @Transactional
    public OrderResult placeOrder(OrderRequest request) {
        // Step 1: Create order
        Order order = orderService.create(request);

        try {
            // Step 2: Reserve payment
            PaymentResult payment = paymentClient.reserve(
                order.getId(), order.getTotalAmount());

            // Step 3: Reserve inventory
            InventoryResult inventory = inventoryClient.reserve(
                order.getItems());

            // Step 4: Confirm
            order.confirm();
            return OrderResult.success(order);

        } catch (PaymentException e) {
            order.cancel("Payment failed");
            throw e;
        } catch (InventoryException e) {
            paymentClient.refund(order.getId()); // Compensate
            order.cancel("Inventory unavailable");
            throw e;
        }
    }
}
```

## 21.3 Eventual Consistency with Events

```java
// Order Service publishes event after saving
@Transactional
public Order createOrder(OrderRequest request) {
    Order order = orderRepository.save(new Order(request));

    // Publish event via Kafka
    kafkaTemplate.send("order-events",
        new OrderCreatedEvent(order.getId(), order.getCustomerId(),
            order.getTotalAmount()));

    return order;
}

// Inventory Service consumes event
@KafkaListener(topics = "order-events")
public void handleOrderCreated(OrderCreatedEvent event) {
    inventoryService.reserveStock(event.getOrderId(), event.getItems());
}
```

### Deep Theory: The Outbox Pattern (Reliable Events)

The code above has a critical flaw: if `orderRepository.save()` succeeds but `kafkaTemplate.send()` fails, you have an order in the DB but no event published. The **Outbox Pattern** fixes this:

```java
@Transactional
public Order createOrder(OrderRequest request) {
    Order order = orderRepository.save(new Order(request));
    // Save event to outbox table IN THE SAME TRANSACTION
    outboxRepository.save(new OutboxEvent("OrderCreated", order.getId()));
    return order;
    // A separate poller reads outbox table and publishes to Kafka
    // This guarantees: if order is saved, event is also saved (same TX)
}
```

### Interview Questions for Part 21

**Q: Why can't you use @ManyToOne across microservices?**
A: Because each service has its own database. JPA relationships require both tables to be in the same database. Cross-service data access uses REST APIs or events.

**Q: What is the Saga pattern?**
A: A sequence of local transactions across services, where each step either succeeds or triggers compensating actions to undo previous steps. Used instead of distributed transactions in microservices.

---

# Part 22: Build It Yourself -- User Management with JPA

> **Goal:** Build a Spring Boot User Management REST API using Hibernate/JPA, covering entities, repositories, service layer, and performance optimization.

## Concept Overview

| Layer | Technology | Purpose |
|---|---|---|
| Entity | `@Entity`, `@Table`, `@ManyToOne` | Maps Java objects to database tables |
| Repository | `JpaRepository`, `@Query` | Data access without writing SQL |
| Service | `@Transactional`, dirty checking | Business logic with automatic transaction management |
| DTO | Record classes | Decouple API from internal entities |

---

## Step 1: Define Entities with Relationships

**Concept:** Each `@Entity` class maps to a database table. Relationships use `@ManyToOne` (owning side with FK) and `@OneToMany` (inverse side).

```java
@Entity
@Table(name = "users",
    indexes = @Index(name = "idx_user_email", columnList = "email"))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, unique = true)
    private String email;

    @Enumerated(EnumType.STRING)
    private UserStatus status = UserStatus.ACTIVE;

    @Embedded                                  // Value object stored in same table
    private Address address;

    @OneToMany(mappedBy = "user",              // Inverse side -- no FK here
               cascade = CascadeType.ALL,
               orphanRemoval = true)
    private List<Order> orders = new ArrayList<>();

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() { createdAt = LocalDateTime.now(); }

    // Helper method for bidirectional consistency
    public void addOrder(Order order) {
        orders.add(order);
        order.setUser(this);
    }
}
```

---

## Step 2: Create the Repository

**Concept:** `JpaRepository` gives you CRUD + paging for free. Custom queries use `@Query` (JPQL) or derived method names.

```java
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);          // Derived query -- Spring generates SQL

    boolean existsByEmail(String email);               // EXISTS query -- efficient

    @Query("SELECT u FROM User u WHERE u.status = :status")
    Page<User> findByStatus(@Param("status") UserStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"orders"})           // Fetch orders eagerly (avoids N+1)
    Optional<User> findWithOrdersById(Long id);

    @Modifying @Transactional
    @Query("UPDATE User u SET u.status = 'INACTIVE' WHERE u.createdAt < :cutoff")
    int deactivateOldUsers(@Param("cutoff") LocalDateTime cutoff);
}
```

---

## Step 3: Build the Service Layer

**Concept:** `@Transactional` manages database transactions. Dirty checking automatically saves changes to persistent entities -- no explicit `save()` needed for updates.

```java
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public UserDTO createUser(CreateUserRequest req) {
        if (userRepository.existsByEmail(req.email())) {
            throw new DuplicateEmailException(req.email());
        }
        User user = User.builder()
            .firstName(req.firstName())
            .email(req.email())
            .build();
        return UserDTO.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)       // Read-only = no dirty checking overhead
    public Page<UserDTO> listUsers(int page, int size) {
        return userRepository.findAll(PageRequest.of(page, size))
            .map(UserDTO::from);
    }

    @Transactional
    public UserDTO updateUser(Long id, UpdateUserRequest req) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException(id));
        user.setFirstName(req.firstName());
        // NO save() needed -- dirty checking auto-persists on commit
        return UserDTO.from(user);
    }
}
```

---

## Step 4: Performance Optimization

```yaml
spring:
  jpa:
    properties:
      hibernate:
        default_batch_fetch_size: 25     # Batch-fetch lazy collections
        jdbc:
          batch_size: 50                  # Batch INSERTs/UPDATEs
        order_inserts: true               # Group INSERTs by entity type
        order_updates: true
    show-sql: true                        # See generated SQL
```

---

## Key Takeaways

| Concept | Remember |
|---|---|
| `@ManyToOne(fetch = LAZY)` | Always set LAZY -- override EAGER defaults |
| `mappedBy` | Inverse side has NO FK column -- it's a mirror |
| Dirty checking | Persistent entities auto-save on transaction commit |
| `@EntityGraph` | Solve N+1 by fetching associations in a single query |
| `@Transactional(readOnly = true)` | Better performance for read operations |
| DTO projections | Don't expose entities directly -- use DTOs |

---



# Part 23: Persistence Context -- The Heart of Hibernate

> **In one line:** The persistence context is a "working memory" that holds every entity you loaded or saved in the current transaction, remembers how each one looked when it arrived, and at the end writes only the differences to the database.

If you understand this one Part well, 80% of "strange" Hibernate behaviour becomes obvious.

## 23.1 What It Is (Simple Picture)

Think of the persistence context as a **shopping cart with a photo of every item**:

- When you load an entity, Hibernate puts it in the cart **and takes a photo** (a snapshot of its field values).
- You change the object in Java -- no SQL yet.
- At checkout (flush/commit), Hibernate compares each item with its photo. Anything different becomes an `UPDATE`.

```
 Transaction starts
      |
      v
 +----------------------------- Persistence Context ------------------------------+
 |  Key (Entity type + ID)      Entity object (what you change)   Snapshot (photo) |
 |  Order#42                    status = PAID                      status = NEW     |  <- dirty
 |  Customer#7                  name = "Ravi"                      name = "Ravi"    |  <- clean
 +---------------------------------------------------------------------------------+
      |
   flush()  -> compares object vs snapshot -> UPDATE orders SET status='PAID' WHERE id=42
      |
 Transaction commits
```

In Spring, one persistence context normally lives for **one transaction** (one `@Transactional` method call, including the methods it calls).

## 23.2 Guarantee 1: One Row = One Java Object (Identity)

Inside one persistence context, loading the same row twice gives you **the same object**, and the second time no SQL is executed.

```java
@Transactional
public void identityDemo() {
    Order a = orderRepository.findById(42L).orElseThrow();   // SELECT ... WHERE id = 42
    Order b = orderRepository.findById(42L).orElseThrow();   // no SQL - taken from the context
    System.out.println(a == b);                              // true
}
```

**Why it matters:**
- You never have two different versions of the same row in one transaction -- no confusion about "which copy is correct".
- It is also called the **first-level cache**. It is not a shared cache: it disappears when the transaction ends, and other users never see it.

**Remember:** `findById` by ID uses the context. A JPQL query (`findByOrderNumber`) still goes to the database -- but if the row is already in the context, Hibernate returns the existing object (your unsaved changes win over the database values).

## 23.3 Guarantee 2: Automatic Dirty Checking

You do not call `save()` to update a managed entity. Changing it is enough.

```java
@Transactional
public void markPaid(long orderId) {
    Order order = orderRepository.findById(orderId).orElseThrow();
    order.setStatus(OrderStatus.PAID);
    // no save() needed
}   // commit -> flush -> UPDATE orders SET status='PAID', version=4 WHERE id=? AND version=3
```

**How it works:** at flush, Hibernate loops through every managed entity and compares each field with the snapshot.

**Consequences you must know:**

| Fact | Effect in real life |
|---|---|
| Every managed entity is compared at flush | Loading 50,000 entities in one transaction makes flush slow and uses a lot of memory |
| Snapshots double the memory | A big read in a write transaction costs about 2x memory |
| Changes are saved even if you "didn't mean to" | Calling `order.setStatus(...)` just to build a response DTO will update the database! |
| `@Transactional(readOnly = true)` | Hibernate skips snapshots and dirty checking -- faster and safer for reads |

**Remember:** "Managed + changed = UPDATE." To prevent accidental updates, use read-only transactions for reads and map to DTOs instead of changing entities.

## 23.4 Write-Behind: SQL Is Delayed Until Flush

When you call `persist()` or change an entity, Hibernate does **not** run SQL immediately. It queues the work and runs it at **flush**. This is called *write-behind*.

```java
@Transactional
public void writeBehindDemo() {
    Product p = new Product("SKU-1", "Phone");
    entityManager.persist(p);          // (with SEQUENCE ids) no INSERT yet, only the ID is assigned
    p.setName("Smart Phone");          // still no SQL
    // ... more work ...
}   // flush: ONE insert with name='Smart Phone' (not insert + update)
```

**Benefits:** fewer SQL statements, JDBC batching, locks held for a shorter time.

**When does flush happen?**

| Trigger | Example |
|---|---|
| Before commit | End of the `@Transactional` method |
| Before a query that may need the pending changes (FlushMode AUTO, the default) | You persist an Order and then run `select count(o) from Order o` -- Hibernate flushes first so the count is correct |
| Before a native SQL query (in JPA mode) | `@Query(nativeQuery = true)` |
| Manual | `entityManager.flush()` / `repository.saveAndFlush()` |

**Exception surprise:** because SQL runs at flush, a unique-constraint error from `save()` often appears **later** -- at the next query or at commit -- not on the `save()` line. If you need to catch it at a specific point, call `flush()` there.

## 23.5 The Order Hibernate Executes SQL (Action Queue)

At flush, Hibernate does not run statements in the order you wrote them. It groups them: **inserts first, then updates, then collection changes, and deletes last**.

**Classic bug this causes:**

```java
@Transactional
public void replaceCoupon(String code) {
    couponRepository.deleteByCode(code);          // you expect DELETE first
    couponRepository.save(new Coupon(code));      // then INSERT
}
// Real order at flush: INSERT coupon(code) ... -> unique constraint violation (old row still exists)
//                      DELETE would have come after
```

**Fix:** call `couponRepository.flush()` after the delete, or update the existing row instead of delete + insert.

**Remember:** "Inserts first, deletes last."

## 23.6 Flush Modes

| Mode | Meaning | Use |
|---|---|---|
| `AUTO` (default) | Flush before commit and before queries that might be affected | Normal applications |
| `COMMIT` | Flush only at commit | Long read-heavy logic where you know queries do not depend on pending changes |
| `MANUAL` (Hibernate) | Only when you call `flush()` | Read-only / special batch processing |

## 23.7 Clearing and Detaching

- `entityManager.detach(entity)` -- stop tracking one entity.
- `entityManager.clear()` -- stop tracking **all** entities (the context becomes empty).

Real use: processing many rows in one transaction.

```java
@Transactional
public void recalculateAllPrices() {
    int page = 0;
    Slice<Product> slice;
    do {
        slice = productRepository.findAllBy(PageRequest.of(page++, 500));
        slice.forEach(Product::recalculatePrice);
        entityManager.flush();     // write this chunk
        entityManager.clear();     // forget it -> memory stays flat
    } while (slice.hasNext());
}
```

> **Production Insight:** Without `clear()`, a job that touches 1,000,000 rows keeps 1,000,000 entities plus snapshots in memory, and every flush re-checks all of them -- the job gets slower and slower and finally fails with `OutOfMemoryError`.

## 23.8 Quick Self-Check

1. You load an entity, change it, and never call `save()`. Is it updated? -> **Yes**, if it is managed and the transaction commits.
2. Why does a duplicate-key error appear at commit and not at `save()`? -> Write-behind; SQL runs at flush.
3. Why is `readOnly = true` faster? -> No snapshots, no dirty checking (and flush mode is set to manual).

---

# Part 24: persist, merge, save -- Saving Entities Correctly

> **In one line:** `persist` makes a **new** object managed; `merge` copies a **detached** object's data onto a managed copy and returns that copy; Spring Data `save()` decides which one to call.

## 24.1 The Four Situations

| Your object | What it is | Correct action |
|---|---|---|
| `new Order(...)`, never saved | Transient | `persist()` (or `save()`) |
| Loaded in this transaction | Managed | Just change it -- nothing to call |
| Loaded in an earlier transaction / came from JSON | Detached | `merge()` -- or better, load + copy fields |
| Scheduled for delete | Removed | -- |

## 24.2 persist()

```java
Order order = new Order("ORD-1");
entityManager.persist(order);     // order itself becomes managed
order.setNote("gift");            // tracked -> included in the INSERT
```

- Works only on new objects. Calling it on a detached object (with an ID) throws **"detached entity passed to persist"**.
- Returns `void` -- the object you passed **is** the managed one.

## 24.3 merge() -- The Most Misunderstood Method

```java
Order detached = ...;                         // e.g. built from a request body, id = 42
Order managed = entityManager.merge(detached);
// Hibernate: SELECT order 42 (if not in context), copy ALL fields from detached onto it
managed.setNote("x");     // tracked
detached.setNote("y");    // NOT tracked - detached object stays detached!
```

**Key points in simple words:**
1. `merge` **returns a different object**. Always continue with the returned one.
2. It copies **every** field, including `null`s. If your detached object came from a partial JSON body, `merge` will overwrite real data with `null`.
3. It usually costs an extra `SELECT`.

## 24.4 How Spring Data `save()` Works

```java
public <S extends T> S save(S entity) {                 // simplified SimpleJpaRepository
    if (entityInformation.isNew(entity)) {
        entityManager.persist(entity);
        return entity;
    } else {
        return entityManager.merge(entity);
    }
}
```

`isNew` is true when the ID is `null` (or `0` for primitive IDs), or -- if the entity has a `@Version` of a wrapper type -- when the version is `null`.

**Surprise:** if you assign IDs yourself (for example a UUID set in the constructor), `isNew` is **false**, so `save()` calls `merge` -> an extra `SELECT` before every insert. Fix: add a `@Version Long version` field (null means new) or implement `Persistable<ID>`.

```java
@Entity
public class Payment implements Persistable<UUID> {
    @Id private UUID id = UuidCreator.getTimeOrderedEpoch();   // app-assigned, e.g. UUIDv7 library
    @Transient private boolean isNew = true;

    @Override public UUID getId() { return id; }
    @Override public boolean isNew() { return isNew; }

    @PostLoad @PostPersist
    void markNotNew() { this.isNew = false; }
}
```

## 24.5 The Right Way to Update from a REST Request

**Avoid:** mapping the request JSON straight into an entity and calling `save()` (merge overwrites fields, and clients could set fields they should not, like `status` or `customerId`).

**Do:** load -> change only allowed fields -> let dirty checking write.

```java
@Transactional
public OrderResponse updateAddress(long orderId, UpdateAddressRequest req) {
    Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new OrderNotFoundException(orderId));
    order.changeShippingAddress(req.toAddress());     // domain method with rules (e.g. not after SHIPPED)
    return OrderResponse.from(order);                 // no save() call needed
}
```

**Remember:** "Load, change, commit." Use `merge` only when you really have a detached entity graph to reattach.

## 24.6 getReference / getReferenceById -- Linking Without Loading

When you only need a relationship (a foreign key), you do not need to load the other row.

```java
@Transactional
public void addReview(long productId, String text) {
    Product productRef = productRepository.getReferenceById(productId);  // proxy, NO select
    reviewRepository.save(new Review(productRef, text));                 // INSERT review(product_id = ?)
}
```

`findById` = "SELECT now". `getReferenceById` = "give me a placeholder with this ID". If the row does not exist, you get an error only when the proxy is used (or a foreign-key error at insert).

---

# Part 25: Proxies and Lazy Loading -- How It Really Works

> **In one line:** For LAZY relationships, Hibernate gives you a **stand-in object (proxy)** or an **empty collection wrapper**; the real data is loaded from the database the first time you touch it -- but only while the persistence context is still open.

## 25.1 What a Proxy Is

```java
Order order = orderRepository.findById(42L).orElseThrow();
Customer c = order.getCustomer();           // @ManyToOne(fetch = LAZY)
System.out.println(c.getClass());           // class Customer$HibernateProxy$Xyz  <- a subclass
c.getId();                                  // no SQL - the proxy already knows the ID
c.getName();                                // SELECT * FROM customer WHERE id = 7  <- loaded now
```

```
 order.customer ---> [ Customer PROXY | id = 7 | target = null ]
                                  |
                        first call to getName()
                                  v
                    SELECT ... FROM customer WHERE id = 7
                                  |
                     [ Customer PROXY | id = 7 | target = real Customer ]
```

For collections (`@OneToMany`), Hibernate uses its own collection classes (`PersistentBag`, `PersistentSet`). The list object exists, but its contents load on the first `size()`, iteration or `get()`.

## 25.2 LazyInitializationException -- Why It Happens

```java
@Transactional(readOnly = true)
public Order find(long id) { return orderRepository.findById(id).orElseThrow(); }

// controller, outside the transaction:
Order order = orderService.find(42L);
order.getLines().size();   // LazyInitializationException: could not initialize proxy - no Session
```

The transaction ended, so the persistence context (and its DB connection) is gone. The proxy cannot load data anymore.

## 25.3 Five Fixes -- Best First

| Fix | How | When |
|---|---|---|
| 1. Return DTOs from the service | Map inside the transaction | **Default choice** -- the API never sees entities |
| 2. Fetch what you need in the query | `JOIN FETCH`, `@EntityGraph` | When the use case needs the relationship |
| 3. DTO projection query | `select new ...Dto(...)` | Read-only screens, lists, reports |
| 4. `Hibernate.initialize(order.getLines())` inside the transaction | Explicit load | Rare, special cases |
| 5. Open Session in View (OSIV) | Keep context open during the whole web request | **Avoid in production** (see below) |

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    @Query("select o from Order o join fetch o.lines where o.id = :id")
    Optional<Order> findWithLines(@Param("id") long id);
}

@Transactional(readOnly = true)
public OrderDetailsDto details(long id) {
    Order order = orderRepository.findWithLines(id).orElseThrow();
    return OrderDetailsDto.from(order);       // all needed data copied while the context is open
}
```

## 25.4 Open Session in View (spring.jpa.open-in-view)

Spring Boot sets `spring.jpa.open-in-view=true` by default and prints a warning at startup. With it on, the persistence context stays open until the HTTP response is written, so lazy loading "just works" in controllers and Jackson serialization.

**Why architects turn it off:**
- A DB connection can be held for the **whole request**, including slow serialization and network writes -> connection pool exhaustion under load.
- Lazy loads during JSON serialization create hidden N+1 queries that nobody sees in the service code.
- It hides design problems instead of fixing them.

```yaml
spring:
  jpa:
    open-in-view: false     # recommended; fix the fetch plans in the service layer instead
```

## 25.5 Proxy Gotchas

| Gotcha | Example | Safe way |
|---|---|---|
| `getClass()` comparison | `a.getClass() == b.getClass()` is false for proxy vs real | Use `Hibernate.getClass(obj)` or `instanceof` |
| `instanceof` with inheritance | A `Payment` proxy is not `instanceof CardPayment` even if the row is a card payment | `Hibernate.unproxy(obj)` before checking |
| `final` classes/methods | Hibernate cannot subclass them -> proxies disabled, relationships load eagerly or fail | Do not make entities or their getters `final` |
| Field access in `equals` | `other.name` reads the proxy's empty field | Use getters in `equals` |
| Checking without loading | `Hibernate.isInitialized(order.getLines())` | Useful in mappers and logs |

---

# Part 26: Identifiers, equals() and hashCode()

> **In one line:** Choose ID generation for performance (SEQUENCE with batching), and write `equals`/`hashCode` so they never change while the entity is in a `Set`.

## 26.1 ID Generation in Simple Words

| Strategy | Who creates the ID, and when | Good | Bad |
|---|---|---|---|
| `IDENTITY` | Database, during INSERT | Simple, MySQL-friendly | Hibernate must insert immediately -> **no JDBC batching** |
| `SEQUENCE` | Database sequence, before INSERT | Batching works; with `allocationSize = 50` one DB call gives 50 IDs | Needs a database with sequences (PostgreSQL, Oracle, SQL Server, MariaDB 10.3+) |
| `UUID` | Application | No DB round trip, safe across services | 16 bytes; random UUIDv4 spreads index inserts all over the B-tree -> slower inserts. Prefer time-ordered UUIDv7 |
| `TABLE` | A table imitating a sequence | Works everywhere | Slow, lock contention -- avoid |

```java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
@SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
private Long id;
// SQL: CREATE SEQUENCE order_seq START WITH 1 INCREMENT BY 50;   <- must match allocationSize
```

**How `allocationSize = 50` works (pooled optimizer):** Hibernate calls the sequence once, gets a value, and hands out the next 50 IDs from memory. 10,000 inserts -> about 200 sequence calls instead of 10,000. IDs may have gaps after restarts -- that is normal and harmless.

## 26.2 Why equals/hashCode Is Hard for Entities

Rules of `HashSet`: an object's `hashCode` must not change while it is inside the set.

**The trap:** an entity with a generated ID has `id = null` before saving and `id = 101` after saving.

```java
Set<OrderLine> lines = new HashSet<>();
OrderLine line = new OrderLine("SKU-1", 2);   // id = null
lines.add(line);                              // stored in bucket for hash(null)
entityManager.persist(line);                  // id becomes 101 -> hashCode changes
lines.contains(line);                         // FALSE - looks in the wrong bucket
```

## 26.3 Three Safe Options

| Option | equals | hashCode | Use when |
|---|---|---|---|
| A. Business key (natural ID) | Compare unique, immutable business field (`orderNumber`, `isbn`, `email`) | `Objects.hash(businessKey)` | A stable unique business key exists -- best choice |
| B. Generated ID + constant hash | `id != null && id.equals(other.getId())` | `getClass().hashCode()` (constant) | No business key |
| C. Do not override | Object identity | Object identity | Entities never put in Sets across contexts, never compared after reload |

```java
@Entity
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @NaturalId @Column(nullable = false, unique = true, updatable = false) private String sku;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Product other)) return false;     // instanceof works with proxies
        return sku != null && sku.equals(other.getSku());    // getter, not field (proxy safe)
    }

    @Override
    public int hashCode() { return Objects.hash(sku); }
}
```

**Never** use Lombok `@Data` or `@EqualsAndHashCode` with all fields on entities: it includes mutable fields and lazy relationships (extra SQL, `LazyInitializationException`, infinite recursion on bidirectional links).

---

# Part 27: Writing Data Fast -- Batching and Bulk Work

> **In one line:** Hibernate can send many INSERTs/UPDATEs in one network round trip (JDBC batching), but only if you switch it on, use SEQUENCE IDs, and flush/clear in chunks.

## 27.1 The Problem

Saving 10,000 rows one by one = 10,000 network round trips. At 1 ms each, that is 10 seconds of pure waiting.

## 27.2 Switch On JDBC Batching

```yaml
spring:
  jpa:
    properties:
      hibernate:
        jdbc:
          batch_size: 50          # group up to 50 statements per round trip
        order_inserts: true       # group inserts of the same table together
        order_updates: true       # same for updates
```

```
 Without batching:  INSERT ... (1 trip)  INSERT ... (1 trip)  x 10,000
 With batching:     [INSERT ... x 50] (1 trip)                x 200
```

**Batching does NOT work with `IDENTITY` IDs** -- Hibernate needs the generated ID immediately after each INSERT. Use `SEQUENCE`.

For PostgreSQL, adding `reWriteBatchedInserts=true` to the JDBC URL lets the driver rewrite a batch into a multi-row INSERT -- often another large speed-up. MySQL has `rewriteBatchedStatements=true`.

## 27.3 Chunk + Flush + Clear

```java
@Transactional
public void importProducts(List<ProductCsvRow> rows) {
    int i = 0;
    for (ProductCsvRow row : rows) {
        entityManager.persist(Product.from(row));
        if (++i % 50 == 0) {           // same number as batch_size
            entityManager.flush();     // send the batch
            entityManager.clear();     // free memory
        }
    }
}
```

`saveAll(list)` alone is not enough for big imports: it still keeps everything in the persistence context until commit. For very large files, use Spring Batch (chunk transactions, restart, skip/retry).

## 27.4 Bulk Statements -- One SQL for Many Rows

```java
@Modifying(clearAutomatically = true)
@Query("update Order o set o.status = 'EXPIRED' where o.status = 'PENDING' and o.createdAt < :cutoff")
int expireOld(@Param("cutoff") Instant cutoff);
```

One SQL statement instead of loading thousands of entities. **But:** it skips dirty checking, `@Version` increments, entity listeners/auditing, cascades and the second-level cache. Use it for simple status changes and cleanup, not for logic that depends on entity behaviour.

## 27.5 StatelessSession for Huge Jobs

`StatelessSession` (Hibernate API) has **no** persistence context: no first-level cache, no dirty checking, no cascades, no lazy loading -- every call is a direct SQL operation. Good for ETL/migration jobs with millions of rows.

```java
try (StatelessSession session = entityManagerFactory.unwrap(SessionFactory.class).openStatelessSession()) {
    Transaction tx = session.beginTransaction();
    rows.forEach(r -> session.insert(Product.from(r)));
    tx.commit();
}
```

## 27.6 Choosing the Right Tool

| Job | Use |
|---|---|
| Normal business write (1-100 entities) | Regular entities + dirty checking |
| Import 10k-1M rows | Batching + flush/clear in chunks, or Spring Batch |
| Change one column on many rows | `@Modifying` bulk JPQL |
| Millions of rows, no business logic | `StatelessSession` or plain JDBC `batchUpdate` |

---

# Part 28: Locking and Concurrency -- Stopping Lost Updates

> **In one line:** When two users change the same row at the same time, one change can silently overwrite the other. Optimistic locking detects it; pessimistic locking prevents it.

## 28.1 The Lost Update Problem (Real Example)

Stock of product SKU-1 is 10. Two customers buy at the same moment.

```
 Time   Request A (buys 3)                  Request B (buys 4)
 t1     read stock = 10
 t2                                         read stock = 10
 t3     write stock = 10 - 3 = 7
 t4                                         write stock = 10 - 4 = 6     <- A's update LOST
 Final: 6   (correct answer: 3)
```

No error, no log -- just wrong data. This happens in every system with concurrent writes.

## 28.2 Optimistic Locking with @Version (Default Choice)

```java
@Entity
public class Stock {
    @Id private String sku;
    private int quantity;
    @Version private long version;
}
```

```
 t3  A: UPDATE stock SET quantity=7, version=6 WHERE sku='SKU-1' AND version=5   -> 1 row updated
 t4  B: UPDATE stock SET quantity=6, version=6 WHERE sku='SKU-1' AND version=5   -> 0 rows updated
     Hibernate sees 0 rows -> throws OptimisticLockException
     (Spring: ObjectOptimisticLockingFailureException)
```

What to do with the exception:
- **Retry the whole transaction** (reload fresh data and apply the change again) -- good for automatic operations like stock reservation.
- **Return HTTP 409 Conflict** -- good when a human edited a form ("someone else changed this order, please reload").

```java
@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3,
           backoff = @Backoff(delay = 50, random = true))
@Transactional
public void reserve(String sku, int qty) {
    Stock stock = stockRepository.findById(sku).orElseThrow();
    stock.decrease(qty);          // throws if not enough stock
}
```

**Why "optimistic":** it assumes conflicts are rare, takes no DB locks, and only checks at write time. Cheap and scalable.

## 28.3 Pessimistic Locking -- Lock the Row While You Work

```java
public interface WalletRepository extends JpaRepository<Wallet, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)                           // SELECT ... FOR UPDATE
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "2000"))
    @Query("select w from Wallet w where w.id = :id")
    Optional<Wallet> lockById(@Param("id") long id);
}

@Transactional
public void debit(long walletId, BigDecimal amount) {
    Wallet wallet = walletRepository.lockById(walletId).orElseThrow();  // other debits WAIT here
    wallet.debit(amount);
}   // commit releases the lock
```

| Lock mode | SQL (typical) | Meaning |
|---|---|---|
| `PESSIMISTIC_READ` | `FOR SHARE` | Others can read-lock, nobody can write |
| `PESSIMISTIC_WRITE` | `FOR UPDATE` | Exclusive -- others wait |
| `PESSIMISTIC_FORCE_INCREMENT` | `FOR UPDATE` + version++ | Lock and bump version |
| `OPTIMISTIC_FORCE_INCREMENT` | version++ at commit | Mark parent changed when only children changed |

## 28.4 Which One to Choose?

| Situation | Choose | Why |
|---|---|---|
| Conflicts are rare (profile edit, order update) | Optimistic | No locks, best throughput |
| Conflicts are frequent on a hot row (wallet balance, ticket seat, inventory of a flash-sale item) | Pessimistic | Retries would be constant; waiting is cheaper |
| Human edits a form for minutes | Optimistic (send `version` to the client and back) | Never hold DB locks while a human thinks |
| Worker pool picks jobs from a table | `FOR UPDATE SKIP LOCKED` (native query) | Each worker takes different rows, no waiting |
| Simple counters | Atomic SQL: `update ... set qty = qty - :n where sku = :s and qty >= :n` | One statement, no read-modify-write race |

## 28.5 Deadlocks in Simple Words

Two transactions each lock one row and then wait for the other's row -> the database kills one of them. **Prevention:** always lock rows in the same order (for a transfer, lock the smaller account ID first), keep transactions short, and set lock timeouts.

```java
@Transactional
public void transfer(long fromId, long toId, BigDecimal amount) {
    long first = Math.min(fromId, toId), second = Math.max(fromId, toId);
    Wallet a = walletRepository.lockById(first).orElseThrow();      // always smaller id first
    Wallet b = walletRepository.lockById(second).orElseThrow();
    Wallet from = (a.getId() == fromId) ? a : b;
    Wallet to   = (from == a) ? b : a;
    from.debit(amount);
    to.credit(amount);
}
```

**Remember:** "Optimistic = detect at the end. Pessimistic = block at the start. Always set a timeout. Always lock in the same order."



# Part 29: Fetching Mastery -- Getting Exactly the Data You Need

> **In one line:** Map every relationship as LAZY, then decide **per use case** what to load -- with JOIN FETCH, an entity graph, batch fetching, or a DTO projection.

## 29.1 The Golden Rule

Fetching is a decision of the **query**, not of the **mapping**. If you put `EAGER` on the mapping, every query in the whole application pays for it forever -- even screens that never show that data.

```java
@ManyToOne(fetch = FetchType.LAZY)        // ALWAYS for ...ToOne (default is EAGER!)
@JoinColumn(name = "customer_id")
private Customer customer;

@OneToMany(mappedBy = "order")            // LAZY by default -- keep it
private Set<OrderLine> lines = new HashSet<>();
```

## 29.2 The Toolbox

| Tool | What it does | SQL shape | Best for |
|---|---|---|---|
| `JOIN FETCH` in JPQL | Load parent + relationship in one query | 1 query with JOIN | Detail screens of one or few entities |
| `@EntityGraph(attributePaths = ...)` | Same, declared on a repository method | 1 query with LEFT JOIN | Reusing derived query methods |
| `@BatchSize` / `hibernate.default_batch_fetch_size` | Load lazy relationships for many parents at once | 1 + N/size queries with `IN (...)` | Lists where some parents need children |
| DTO projection | Select only needed columns into a record | 1 query, few columns | Read-only lists, reports, APIs |
| `Hibernate.initialize()` | Force-load inside the transaction | Extra query | Rare cases |

## 29.3 JOIN FETCH vs Normal JOIN

```java
// Normal join: used for FILTERING only. o.lines is NOT loaded.
@Query("select o from Order o join o.lines l where l.sku = :sku")
List<Order> findContainingSku(@Param("sku") String sku);

// Join fetch: loads o.lines into each Order in the same query.
@Query("select distinct o from Order o join fetch o.lines where o.customer.id = :customerId")
List<Order> findWithLines(@Param("customerId") long customerId);
```

In Hibernate 6, duplicate parents from a fetch join are removed automatically; `distinct` is still harmless and makes intent clear.

## 29.4 Trap 1: MultipleBagFetchException

```java
// Order has List<OrderLine> lines and List<Payment> payments (both are "bags" = List without order column)
@Query("select o from Order o join fetch o.lines join fetch o.payments where o.id = :id")
// -> MultipleBagFetchException: cannot simultaneously fetch multiple bags
```

**Why:** fetching two collections in one SQL creates a **cartesian product** (5 lines x 4 payments = 20 rows). Hibernate cannot tell the duplicates apart for `List` collections, so it refuses.

**Fixes:**
1. Fetch one collection per query (Hibernate fills the second one in the same persistence context):
```java
@Transactional(readOnly = true)
public Order loadFull(long id) {
    Order order = orderRepository.findWithLines(id);      // query 1: join fetch lines
    orderRepository.findWithPayments(id);                 // query 2: join fetch payments, same Order object
    return order;
}
```
2. Use `Set` instead of `List` -- the exception disappears, but the cartesian product (and its cost) remains. Prefer option 1 for big collections.

## 29.5 Trap 2: Pagination + JOIN FETCH of a Collection

```java
@Query("select o from Order o join fetch o.lines")
Page<Order> findAllWithLines(Pageable pageable);
// WARNING HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory
```

**What happens:** the database cannot "LIMIT 20 orders" when each order is several rows, so Hibernate loads **all** matching rows and paginates in Java memory. With 1 million orders this is an outage.

**Fix -- the two-query pattern:**
```java
@Query("select o.id from Order o where o.status = :status")
Page<Long> findIds(@Param("status") OrderStatus status, Pageable pageable);          // query 1: page of IDs

@Query("select distinct o from Order o join fetch o.lines where o.id in :ids")
List<Order> findWithLinesByIds(@Param("ids") List<Long> ids);                       // query 2: full data

public Page<Order> page(OrderStatus status, Pageable pageable) {
    Page<Long> ids = orderRepository.findIds(status, pageable);
    List<Order> orders = orderRepository.findWithLinesByIds(ids.getContent());
    return new PageImpl<>(orders, pageable, ids.getTotalElements());   // re-sort orders to match id order if needed
}
```

You can make Hibernate fail fast instead of paginating in memory: `hibernate.query.fail_on_pagination_over_collection_fetch=true`.

## 29.6 Batch Fetching -- The Easy N+1 Reducer

```yaml
spring.jpa.properties.hibernate.default_batch_fetch_size: 50
```

```
 Without:  SELECT orders (20 rows)  +  20 x SELECT lines WHERE order_id = ?      = 21 queries
 With:     SELECT orders (20 rows)  +   1 x SELECT lines WHERE order_id IN (20 ids) = 2 queries
```

It is a safe global default for most applications -- it does not change results, only the number of queries.

## 29.7 DTO Projections -- The Fastest Read

```java
public record OrderSummary(long id, String orderNumber, OrderStatus status, BigDecimal total, String customerName) { }

@Query("""
       select new com.acme.order.OrderSummary(o.id, o.orderNumber, o.status, o.total, c.name)
       from Order o join o.customer c
       where o.createdAt >= :from
       order by o.createdAt desc
       """)
Page<OrderSummary> summaries(@Param("from") Instant from, Pageable pageable);
```

Why it is fast: only 5 columns, no entity objects, no snapshots, no dirty checking, no lazy-loading traps. **Use entities when you will change data; use DTO projections when you only show data.**

| Projection type | Example | Note |
|---|---|---|
| Class/record (constructor expression) | `select new ...Dto(...)` | Type-safe, fastest |
| Interface-based (Spring Data) | `interface OrderView { String getOrderNumber(); }` | Simple; open projections with SpEL load full entities -- avoid |
| Tuple | `List<Tuple>` | Dynamic queries |

---

# Part 30: Inheritance Mapping -- Which Strategy and What SQL You Get

> **In one line:** If you need polymorphic queries, use `SINGLE_TABLE` for speed or `JOINED` for clean tables; if you only want to share fields, use `@MappedSuperclass`.

**Example domain:** `Payment` with subtypes `CardPayment` (cardLast4) and `UpiPayment` (upiId).

## 30.1 @MappedSuperclass -- Shared Fields Only

```java
@MappedSuperclass
public abstract class BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) protected Long id;
    @Version protected long version;
    protected Instant createdAt;
}
@Entity public class Customer extends BaseEntity { ... }   // table customer has id, version, created_at
```

No table for `BaseEntity`, and you cannot query "all BaseEntities". Most common and simplest.

## 30.2 SINGLE_TABLE (default)

```java
@Entity
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "payment_type")
public abstract class Payment { @Id Long id; BigDecimal amount; }

@Entity @DiscriminatorValue("CARD") public class CardPayment extends Payment { String cardLast4; }
@Entity @DiscriminatorValue("UPI")  public class UpiPayment  extends Payment { String upiId; }
```
```
 payment: id | payment_type | amount | card_last4 | upi_id
          1  | CARD         | 500    | 4242       | null
          2  | UPI          | 200    | null       | ravi@upi
```
SQL for `select p from Payment p`: one simple `SELECT` from one table -- fastest. Downside: subtype columns must be nullable.

## 30.3 JOINED

```java
@Inheritance(strategy = InheritanceType.JOINED)
```
```
 payment(id, amount)   card_payment(id FK, card_last4)   upi_payment(id FK, upi_id)
```
Clean, normalised tables with NOT NULL constraints. Polymorphic queries need `LEFT JOIN` to every subtype table -- slower as the hierarchy grows.

## 30.4 TABLE_PER_CLASS

Each concrete class has its own full table. Polymorphic queries use `UNION ALL` across tables, and `IDENTITY` IDs are not allowed. Rarely the right choice.

## 30.5 Decision Table

| Need | Choose |
|---|---|
| Only share common columns | `@MappedSuperclass` |
| Polymorphic queries, few subtype fields, performance first | `SINGLE_TABLE` |
| Polymorphic queries, many subtype fields, strict NOT NULL constraints | `JOINED` |
| Subtypes almost never queried together | Separate entities (no inheritance) |

> **Architect's Note:** Deep inheritance hierarchies in entities age badly. Often a single entity with a `type` enum plus an `@Embedded` details object, or composition, is simpler to evolve and query.

---

# Part 31: Useful Modern Hibernate Features

## 31.1 JSON Columns (Hibernate 6)

```java
@Entity
public class Product {
    @Id Long id;

    @JdbcTypeCode(SqlTypes.JSON)            // stored as json/jsonb in PostgreSQL, JSON in MySQL
    @Column(columnDefinition = "jsonb")
    private Map<String, String> attributes;  // {"color":"black","ram":"8GB"}
}
```
Good for flexible, rarely-filtered attributes. If you filter or join on a field often, make it a real column.

## 31.2 Soft Delete

```java
@Entity
@SoftDelete                                  // Hibernate 6.4+: delete() sets a flag instead of deleting
public class Customer { ... }
```
Older approach (still common): a `deleted` boolean column + `@SQLDelete(sql = "update customer set deleted = true where id = ?")` + `@SQLRestriction("deleted = false")`.

**Remember:** unique constraints still see soft-deleted rows (re-registering the same email fails) -- use partial unique indexes (`WHERE deleted = false`) in PostgreSQL.

## 31.3 Auditing History with Envers

```java
@Entity
@Audited                                      // hibernate-envers dependency
public class Price { @Id Long id; BigDecimal amount; }
```
Every change writes a row to `price_aud` with a revision number. Query history with `AuditReader`. Great for "who changed the price and when". For simple "created/updated by" fields, Spring Data auditing (`@CreatedDate`, `@LastModifiedBy`) is enough.

## 31.4 Filters

```java
@Entity
@FilterDef(name = "tenant", parameters = @ParamDef(name = "tenantId", type = String.class))
@Filter(name = "tenant", condition = "tenant_id = :tenantId")
public class Invoice { ... }

session.enableFilter("tenant").setParameter("tenantId", currentTenant());
```
Applies an extra `WHERE` automatically to queries for that entity -- used for multi-tenancy or "active only" views. Filters are not applied to `find()` by ID; do not rely on them alone for security.

## 31.5 Multi-Tenancy Options

| Model | How | Isolation | Cost |
|---|---|---|---|
| Shared table + `tenant_id` column | Filter / `@TenantId` (Hibernate 6) | Logical | Cheapest, easiest to operate |
| Schema per tenant | `MultiTenantConnectionProvider` switches schema | Better | More migrations to run |
| Database per tenant | Route DataSource per tenant | Strongest | Most expensive |

## 31.6 Immutable and Read-Only Entities

`@Immutable` on an entity (for example mapped to a database view) tells Hibernate it never changes: no dirty checking, updates ignored. Great for reporting views.

---

# Part 32: Running Hibernate in Production

## 32.1 Schema Management

| `spring.jpa.hibernate.ddl-auto` | Meaning | Where |
|---|---|---|
| `create` / `create-drop` | Drop and create tables | Tests only |
| `update` | Try to alter tables to match entities | **Never in production** (cannot rename, may lose data, no history) |
| `validate` | Fail startup if entities and tables do not match | **Production** |
| `none` | Do nothing | Production with migrations |

Use **Flyway or Liquibase** for every schema change: versioned SQL files, reviewed like code, applied the same way in every environment.

```
src/main/resources/db/migration/
  V1__create_orders.sql
  V2__add_order_status_index.sql
  V3__add_customer_email_unique.sql
```

## 32.2 See What Hibernate Is Doing

```yaml
logging:
  level:
    org.hibernate.SQL: debug                 # the SQL statements
    org.hibernate.orm.jdbc.bind: trace       # bound parameter values (Hibernate 6) - not in prod, may log PII
spring:
  jpa:
    properties:
      hibernate:
        generate_statistics: true            # query counts, cache hits, flush counts (dev/test)
        log_slow_query: 200                  # slow-query log in ms (Hibernate 6.2+)
```

In tests, **assert the number of queries** for key endpoints (for example with a datasource-proxy based library). An accidental N+1 then fails the build instead of production.

## 32.3 Connection Pool (HikariCP) Basics

- Pool size is usually **small**: start around 10-20 per instance and measure. More connections than the database can serve makes everything slower.
- Total connections = pool size x number of pods. 20 pods x 30 = 600 connections can overload a database.
- Set `connection-timeout` (how long a request waits for a connection) so overload fails fast instead of piling up.
- Long transactions and OSIV keep connections busy -- the real cause of most "pool exhausted" incidents.

## 32.4 Production Checklist

- [ ] `ddl-auto=validate`, migrations with Flyway/Liquibase
- [ ] `open-in-view=false`
- [ ] All `...ToOne` relationships `LAZY`
- [ ] `default_batch_fetch_size` set; JDBC batching on with `SEQUENCE` IDs
- [ ] `@Version` on entities edited concurrently
- [ ] `@Enumerated(EnumType.STRING)`
- [ ] Read methods `@Transactional(readOnly = true)`; DTO projections for lists
- [ ] No remote calls inside transactions
- [ ] Indexes for every foreign key and frequent filter column
- [ ] Query count tests for critical endpoints; slow-query logging on

---

# Part 33: Common Hibernate Exceptions -- What They Mean and How to Fix

| Exception / message | What it means in simple words | Usual fix |
|---|---|---|
| `LazyInitializationException: could not initialize proxy - no Session` | You touched a lazy relationship after the transaction ended | Fetch it in the query or map to a DTO inside the transaction |
| `MultipleBagFetchException` | You JOIN FETCHed two `List` collections in one query | Separate queries, or `Set` |
| `PersistentObjectException: detached entity passed to persist` | `persist()` on an object that already has an ID | `merge()`, or load and update; check cascade on relationships |
| `TransientPropertyValueException: object references an unsaved transient instance` | You saved an entity pointing to a related object that was never saved | Save the related object first, or add `cascade = PERSIST` from the parent |
| `NonUniqueObjectException` | Two different Java objects for the same row in one context | Use the managed instance; `merge()` instead of re-attaching |
| `OptimisticLockException` / `ObjectOptimisticLockingFailureException` / `StaleObjectStateException` | Someone else updated the row after you read it | Retry the transaction or return 409 |
| `IncorrectResultSizeDataAccessException` / `NonUniqueResultException` | Query for one result returned several rows | Fix the query/unique constraint; return `List` |
| `DataIntegrityViolationException` | Database constraint failed (unique, not null, FK) | Validate earlier; map duplicates to 409; check flush order |
| `InvalidDataAccessApiUsageException: Executing an update/delete query` | `@Modifying` query without a transaction | Add `@Transactional` |
| `HHH90003004 ... applying in memory` (warning) | Pagination with a collection fetch | Two-query pattern (Part 29.5) |
| `SchemaManagementException` at startup (validate) | Entity does not match the table | Write/fix the migration |
| `QuerySyntaxException` / `UnknownEntityException` | JPQL uses table names or wrong entity/field names | JPQL uses **entity and field names**, not table and column names |
| `A collection with cascade="all-delete-orphan" was no longer referenced` | You replaced a collection that has `orphanRemoval` | Modify the existing collection (`clear()` + `addAll()`) |

---

# Part 34: Quick Revision -- Hibernate in 30 Lines

1. **Persistence context** = per-transaction working memory: one object per row, snapshots, dirty checking.
2. **Managed + changed = UPDATE** at flush. No `save()` needed.
3. **Write-behind:** SQL runs at flush (before commit, before affected queries, or manually).
4. **Flush order:** inserts -> updates -> collection changes -> deletes.
5. **readOnly = true:** no snapshots, no dirty checking -> faster, safer reads.
6. **persist** = new object becomes managed; **merge** = copy onto a managed copy and *return it*.
7. **save()** = persist if new (null ID / null version) else merge.
8. **Update from REST:** load, change allowed fields, commit. Avoid merging request bodies.
9. **getReferenceById** = foreign key without SELECT.
10. **LAZY everywhere**; `...ToOne` defaults to EAGER -- change it.
11. **Fetch per use case:** JOIN FETCH, `@EntityGraph`, batch fetching, DTO projections.
12. **LazyInitializationException** = touching lazy data after the transaction; fix the query, not with OSIV.
13. **open-in-view=false** in production.
14. **Never fetch two Lists together** (MultipleBagFetchException).
15. **Never paginate a collection fetch** -- page IDs first, then fetch.
16. **SEQUENCE + allocationSize** for batching; **IDENTITY disables batching**.
17. **Batching** needs `batch_size`, `order_inserts`, flush+clear every N rows.
18. **Bulk `@Modifying` updates** skip versioning, listeners and cascades.
19. **equals/hashCode:** business key, or ID equality with constant hashCode. No Lombok `@Data`.
20. **Proxies:** no `final`, use getters, `Hibernate.getClass/unproxy`.
21. **Lost update** is real -- use `@Version` by default.
22. **Optimistic** = detect at write (retry or 409). **Pessimistic** = `FOR UPDATE` with timeout for hot rows.
23. **Lock in a fixed order** to avoid deadlocks.
24. **`@Enumerated(STRING)`** always.
25. **Inheritance:** `@MappedSuperclass` to share fields; `SINGLE_TABLE` for fast polymorphism; `JOINED` for strict schemas.
26. **JSON columns:** `@JdbcTypeCode(SqlTypes.JSON)`; real columns for things you filter on.
27. **Soft delete:** `@SoftDelete` (6.4+) or flag + `@SQLRestriction`; mind unique constraints.
28. **ddl-auto=validate** + Flyway/Liquibase.
29. **Log SQL in dev, count queries in tests**, slow-query log in prod.
30. **No remote calls inside transactions**; keep transactions short.



# Part 35: Design Patterns Used

## 35.1 Repository Pattern

**What:** Encapsulates data access logic behind an interface, providing a collection-like API.

**Why:** Decouples business logic from data access. Enables testing with mock repositories.

```java
// The Repository Pattern is built into Spring Data JPA
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerId(Long customerId);
}

// Service depends on interface, not implementation
@Service
public class OrderService {
    private final OrderRepository orderRepository; // Interface!

    public List<Order> getCustomerOrders(Long customerId) {
        return orderRepository.findByCustomerId(customerId);
    }
}

// In tests: use mock
@MockBean
private OrderRepository orderRepository;
```

## 35.2 DAO Pattern (Data Access Object)

**What:** Similar to Repository but closer to the persistence mechanism. Often wraps EntityManager directly.

**When:** When Spring Data JPA's auto-generated methods are insufficient.

```java
@Repository
public class CustomOrderDao {

    @PersistenceContext
    private EntityManager em;

    public List<Order> findByComplexCriteria(OrderSearchCriteria criteria) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Order> cq = cb.createQuery(Order.class);
        Root<Order> root = cq.from(Order.class);
        List<Predicate> predicates = new ArrayList<>();
        // Build dynamic query...
        return em.createQuery(cq).getResultList();
    }
}
```

## 35.3 Specification Pattern

**What:** Encapsulates query criteria into reusable, composable objects.

**When:** Dynamic filtering (search pages, dashboards).

```java
// Already covered in Part 16 -- Specifications are composable:
Specification<Product> spec = Specification
    .where(hasCategory("Electronics"))
    .and(priceBetween(100, 500))
    .and(nameContains("phone"));
productRepository.findAll(spec, pageable);
```

## 35.4 Unit of Work Pattern

**What:** Tracks all changes during a business transaction and persists them as a single unit.

**How Hibernate implements it:** The Session/EntityManager IS the Unit of Work. It tracks all persistent entities and flushes changes on commit.

**Internal Mechanism:**
```
Unit of Work maintains:
  1. IdentityMap -- tracks all loaded entities by type + ID
  2. EntitySnapshots -- original state for dirty checking
  3. ActionQueue -- pending INSERT/UPDATE/DELETE actions
  4. CollectionEntries -- tracks collection modifications
  
On flush():
  1. Dirty check ALL entities (compare current vs snapshot)
  2. Sort actions (INSERTs first, DELETEs last for FK integrity)
  3. Generate SQL via Dialect
  4. Execute batch JDBC operations
  5. Update snapshots to current state
```

```java
@Transactional // Defines the Unit of Work boundary
public void processOrder(OrderRequest request) {
    // All changes within this method are tracked
    Order order = new Order(request);
    entityManager.persist(order);      // Tracked

    Customer customer = customerRepo.findById(request.getCustomerId()).get();
    customer.incrementOrderCount();    // Tracked (dirty checking)

    Inventory inv = inventoryRepo.findByProductId(request.getProductId());
    inv.decrementStock(request.getQuantity()); // Tracked

    // At @Transactional boundary: ALL changes flushed in single transaction
    // INSERT order + UPDATE customer + UPDATE inventory
}
```

## 35.5 Identity Map Pattern

**What:** Ensures that within a single Unit of Work (Session), each database row is represented by exactly ONE Java object. Loading User(id=1) twice returns the same object reference.

**Why it matters:** Without Identity Map, two different objects could represent the same row, leading to conflicting updates.

```java
@Transactional
public void demo() {
    User u1 = userRepo.findById(1L).get();
    User u2 = userRepo.findById(1L).get();
    
    assert u1 == u2; // TRUE! Same object reference (Identity Map)
    
    u1.setName("Alice");
    System.out.println(u2.getName()); // "Alice" -- same object!
}
```

---

# Part 36: Best Practices

## 36.1 Entity Design

### Deep Theory: Why equals/hashCode Must Use Business Key

Hibernate uses `equals()` and `hashCode()` for Set operations, merge detection, and second-level cache lookups. Using `@Id` for equals/hashCode is broken because:
- Before `persist()`, id is `null` -- entities can't be in Sets
- After `persist()`, id changes from null to a value -- hashCode changes, breaking HashMap contract

**Rule:** Use a stable business key (email, ISBN, SSN) or a UUID assigned in the constructor.

```java
// 1. Always override equals() and hashCode() using business key
@Entity
public class User {
    @Id @GeneratedValue
    private Long id;

    @Column(unique = true, nullable = false)
    private String email; // Business key

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof User)) return false;
        User user = (User) o;
        return email != null && email.equals(user.email);
    }

    @Override
    public int hashCode() {
        return Objects.hash(email); // Based on business key, NOT id
    }
}

// 2. Use LAZY fetch by default
@ManyToOne(fetch = FetchType.LAZY) // Override EAGER default!
private Customer customer;

// 3. Use Set instead of List for ManyToMany (avoids delete-all + re-insert)
@ManyToMany
private Set<Role> roles = new HashSet<>();

// 4. Add helper methods for bidirectional relationships
public void addOrder(Order order) {
    orders.add(order);
    order.setCustomer(this);
}

// 5. Use @PrePersist and @PreUpdate for audit fields
@PrePersist void onCreate() { createdAt = Instant.now(); }
@PreUpdate void onUpdate() { updatedAt = Instant.now(); }
```

## 36.2 Transaction Boundaries

```java
// 1. Keep transactions SHORT -- only in service layer
@Service
public class UserService {
    @Transactional // HERE -- not in controller or repository
    public void updateUser(Long id, UpdateRequest req) { ... }
}

// 2. Use readOnly for queries (performance boost)
@Transactional(readOnly = true)
public List<UserDTO> searchUsers(SearchCriteria criteria) { ... }

// 3. Avoid calling external APIs inside transactions
@Transactional
public void processPayment(PaymentRequest req) {
    Order order = orderRepo.findById(req.getOrderId()).get();
    // DON'T call external payment API here -- holds DB connection!
}

// BETTER:
public void processPayment(PaymentRequest req) {
    Order order = loadOrder(req.getOrderId()); // @Transactional(readOnly=true)
    PaymentResult result = paymentApi.charge(req); // No transaction
    updateOrderStatus(order.getId(), result); // @Transactional
}
```

## 36.3 Avoiding LazyInitializationException

```java
// Rule: Access all lazy data WITHIN the @Transactional boundary

// Option 1: JOIN FETCH in repository
@Query("SELECT c FROM Customer c JOIN FETCH c.orders WHERE c.id = :id")
Customer findWithOrders(@Param("id") Long id);

// Option 2: @EntityGraph
@EntityGraph(attributePaths = {"orders", "orders.items"})
Optional<Customer> findById(Long id);

// Option 3: Map to DTO inside transaction
@Transactional(readOnly = true)
public CustomerDTO getCustomer(Long id) {
    Customer c = customerRepo.findById(id).orElseThrow();
    return new CustomerDTO(c.getName(), c.getOrders().size()); // Access here!
}
```

## 36.4 Query Writing Rules

1. **Never use `SELECT *` in production** -- use DTO projections
2. **Add indexes** for columns used in WHERE, JOIN, ORDER BY
3. **Paginate large results** -- never return unbounded lists
4. **Use @BatchSize** for collections to prevent N+1
5. **Use bulk operations** (@Modifying @Query) for mass updates
6. **Monitor slow queries** with `hibernate.generate_statistics: true`

---

# Part 37: Interview Questions (100+)

## Hibernate Fundamentals (Q1-Q25)

**Q1. What is ORM and why do we need it?**
ORM maps Java objects to database tables automatically, eliminating manual JDBC code, ResultSet mapping, and SQL string building. It solves the object-relational impedance mismatch.

**Q2. What is the difference between JPA and Hibernate?**
JPA is a specification (interface/standard). Hibernate is an implementation of JPA. JPA defines annotations like `@Entity`, `@Id`; Hibernate provides the actual code that makes them work.

**Q3. What is a SessionFactory?**
A heavyweight, thread-safe, immutable factory created once at startup. It holds compiled mappings, caches, and connection pool configuration. One SessionFactory per database.

**Q4. What is a Session/EntityManager?**
A lightweight, short-lived, non-thread-safe object that wraps a JDBC connection. It provides the API for CRUD operations and serves as the first-level cache.

**Q5. Explain the Hibernate entity lifecycle.**
Four states: Transient (new, not managed), Persistent (managed by Session, changes auto-tracked), Detached (was persistent, Session closed), Removed (scheduled for deletion).

**Q6. What is dirty checking?**
Hibernate automatically detects changes to persistent entities by comparing current state to a snapshot taken when the entity was loaded. Modified entities generate UPDATE SQL on flush.

**Q7. What is the first-level cache?**
The Session-level cache. Within a Session, the same entity (by ID) is always the same Java object. Second `findById()` returns the cached instance, not a new DB query.

**Q8. What is the second-level cache?**
A SessionFactory-level cache shared across all Sessions. Requires configuration (EhCache, Hazelcast). Caches entity data beyond individual Sessions.

**Q9. What is the difference between `persist()` and `save()`?**
`persist()` is JPA standard -- makes entity persistent, may not return ID immediately. `save()` is Hibernate-specific -- returns the generated ID immediately.

**Q10. What is the difference between `merge()` and `update()`?**
`merge()` copies detached entity state to a new persistent instance (returns the managed copy). `update()` reattaches the detached entity itself (Hibernate-specific, can throw if another instance with same ID is in Session).

**Q11. What is `@GeneratedValue` strategy SEQUENCE vs IDENTITY?**
SEQUENCE uses a database sequence object, allowing batch inserts (Hibernate pre-allocates IDs). IDENTITY uses auto-increment columns but disables batch inserts because Hibernate must execute INSERT to get the ID.

**Q12. What is an @Embeddable?**
A value object that maps to columns in the parent entity's table (no separate table). Example: Address embedded in Customer table.

**Q13. What is the difference between @Embedded and @OneToOne?**
@Embedded stores data in the same table (value object, no identity). @OneToOne uses a separate table with foreign key (has its own identity/lifecycle).

**Q14. What is cascade in Hibernate?**
Cascade propagates operations from parent to child. CascadeType.PERSIST cascades save, REMOVE cascades delete, ALL cascades everything.

**Q15. What is orphanRemoval?**
When a child entity is removed from the parent's collection, it is automatically deleted from the database. Different from CASCADE.REMOVE which only deletes children when the parent is deleted.

**Q16. Explain owning side vs inverse side.**
The owning side has the foreign key column (@JoinColumn). The inverse side uses `mappedBy`. Only changes to the owning side are persisted to the database.

**Q17. What is FetchType.LAZY vs EAGER?**
LAZY loads associated data only when accessed (proxy). EAGER loads immediately via JOIN. LAZY is preferred for performance.

**Q18. What is the N+1 problem?**
Loading N entities and then lazily loading a relationship for each generates 1 + N queries. Solved with JOIN FETCH, @EntityGraph, or @BatchSize.

**Q19. What is HQL vs JPQL?**
HQL is Hibernate-specific query language. JPQL is the JPA standard. Both operate on entities (not tables). JPQL is portable across JPA providers.

**Q20. When would you use native SQL?**
For database-specific features (window functions, CTEs, full-text search), complex queries that are difficult in JPQL, or performance-critical queries.

**Q21. What is @NamedQuery?**
Pre-compiled JPQL queries defined on entity classes. Validated at startup, cached, and reusable. Replaced by @Query in Spring Data JPA.

**Q22. What is optimistic vs pessimistic locking?**
Optimistic: uses @Version column, detects conflicts at commit time. Pessimistic: locks database rows using SELECT FOR UPDATE, prevents concurrent access.

**Q23. What is the @Version annotation?**
Implements optimistic locking. Hibernate checks the version column on UPDATE; if it changed since read, throws OptimisticLockException.

**Q24. What is a Hibernate Dialect?**
Translates HQL/JPQL to database-specific SQL. Different databases have different SQL syntax (LIMIT vs ROWNUM, sequences vs auto-increment).

**Q25. What is `spring.jpa.hibernate.ddl-auto`?**
Controls schema generation: `none` (no action), `validate` (check schema), `update` (alter tables), `create` (drop and create), `create-drop` (create on startup, drop on shutdown). Production should use `validate` or `none`.

## Spring Data JPA Questions (Q26-Q50)

**Q26. What is Spring Data JPA?**
An abstraction layer on top of JPA that generates repository implementations from interfaces at runtime, eliminating boilerplate data access code.

**Q27. What is the difference between CrudRepository and JpaRepository?**
JpaRepository extends CrudRepository and adds JPA-specific methods: `flush()`, `saveAndFlush()`, `deleteAllInBatch()`, and supports pagination and sorting.

**Q28. How does query method derivation work?**
Spring Data parses method names and generates JPQL. `findByEmailAndStatus(String email, Status status)` becomes `SELECT u FROM User u WHERE u.email = ?1 AND u.status = ?2`.

**Q29. What is the @Query annotation?**
Defines custom JPQL or native SQL queries on repository methods when method name derivation is insufficient.

**Q30. What is @Modifying?**
Required on @Query methods that modify data (UPDATE, DELETE). Must be used with @Transactional.

**Q31. How does pagination work?**
Pass `Pageable` parameter to repository method. Returns `Page<T>` with content, total count, page info. `PageRequest.of(page, size, sort)` creates Pageable.

**Q32. What is a Specification?**
A reusable query predicate. Implements `Specification<T>` interface. Composable with `.and()`, `.or()`. Requires `JpaSpecificationExecutor`.

**Q33. What is an @EntityGraph?**
Defines which associations to fetch eagerly for a specific query, overriding default fetch types. Prevents N+1 without JOIN FETCH in query string.

**Q34. What is a DTO projection?**
Selecting only specific columns into a DTO instead of full entity. Reduces data transfer and avoids loading unnecessary relationships.

**Q35. What is the difference between interface and class projections?**
Interface projections: Spring generates proxy implementing getter methods. Class projections: constructor-based, JPQL `SELECT NEW`.

**Q36. How to handle soft deletes?**
Use `@SQLDelete` and `@Where` annotations or manually add `deletedAt` column with global filter.

**Q37. What is Auditing in Spring Data JPA?**
Auto-populating `createdBy`, `createdDate`, `lastModifiedBy`, `lastModifiedDate` using `@EnableJpaAuditing` and `@CreatedDate`, `@LastModifiedDate` annotations.

**Q38. What is @Transactional(readOnly = true)?**
Tells Hibernate to skip dirty checking for entities loaded in this transaction, improving performance. May also route to read replicas.

**Q39. What happens if @Transactional is on a private method?**
It does NOT work. Spring AOP creates proxies for public methods only. @Transactional on private methods is silently ignored.

**Q40. What is the Open Session in View pattern?**
Keeps the Hibernate Session open until the view is rendered (controller returns response). Prevents LazyInitializationException but can cause N+1 queries in views. `spring.jpa.open-in-view=false` to disable (recommended).

**Q41. How to implement custom repository methods?**
Create a custom interface + implementation class. Spring Data merges it with the auto-generated implementation.

**Q42. What is QueryByExample?**
Creates queries from entity instances. `productRepository.findAll(Example.of(probe))` where probe is a partially filled entity.

**Q43. How to use multiple data sources?**
Configure separate DataSource, EntityManagerFactory, and TransactionManager beans. Use `@EnableJpaRepositories(basePackages, entityManagerFactoryRef)` per datasource.

**Q44. What is @Param in @Query?**
Binds method parameters to named query parameters: `@Query("... WHERE u.email = :email") User findByEmail(@Param("email") String email)`.

**Q45. What is saveAndFlush() vs save()?**
`save()` persists but may delay SQL until transaction commit. `saveAndFlush()` immediately executes SQL, useful when you need the generated ID right away.

**Q46. How to call stored procedures?**
Use `@Procedure` annotation or `@NamedStoredProcedureQuery` on the entity.

**Q47. What is @Lock in Spring Data JPA?**
Applies pessimistic or optimistic lock mode to a query: `@Lock(LockModeType.PESSIMISTIC_WRITE)`.

**Q48. How to handle database migrations?**
Use Flyway or Liquibase. Never use `ddl-auto: update` in production. Version all schema changes as migration scripts.

**Q49. What is the difference between findById and getById?**
`findById()` returns `Optional<T>`, immediately executes SELECT. `getReferenceById()` returns a lazy proxy, throws EntityNotFoundException on access if not found.

**Q50. How to test repositories?**
Use `@DataJpaTest` with embedded H2. It auto-configures an in-memory database, scans for entities and repositories, wraps tests in transactions that rollback.

## Performance and Architecture Questions (Q51-Q75)

**Q51. How to solve the N+1 problem?**
Four solutions: JOIN FETCH in JPQL, @EntityGraph, @BatchSize on collections, DTO projections that avoid relationships entirely.

**Q52. How to optimize batch inserts?**
Use SEQUENCE strategy (not IDENTITY), set `hibernate.jdbc.batch_size=50`, enable `order_inserts=true`, flush and clear EntityManager periodically.

**Q53. What is connection pool sizing best practice?**
Formula: connections = (core_count * 2) + disk_spindles. For most apps, 10-20 connections with HikariCP.

**Q54. How to detect slow queries?**
Enable `hibernate.generate_statistics=true` and `show_sql=true`. Use slow query logging in the database. Monitor with APM tools.

**Q55. What is the difference between JPQL JOIN and JOIN FETCH?**
JOIN filters results but doesn't load the association. JOIN FETCH loads the association into the entity (initializes the lazy proxy).

**Q56. When to use native queries?**
Database-specific functions, window functions, CTEs, full-text search, performance-critical queries, complex aggregations.

**Q57. How to handle large result sets?**
Use pagination (Pageable), streaming (Stream<T>), or ScrollableResults. Never load millions of entities into memory.

**Q58. What is the impact of CascadeType.ALL?**
Cascades all operations including REMOVE. Can cause unexpected deletions. Use specific cascades (PERSIST, MERGE) unless parent truly owns child lifecycle.

**Q59. How to prevent LazyInitializationException?**
Fetch data within @Transactional, use JOIN FETCH, use @EntityGraph, map to DTO inside service layer, or disable Open Session in View.

**Q60. What is database indexing strategy for JPA?**
Index columns used in WHERE, JOIN, and ORDER BY clauses. Use `@Index` on `@Table` or manage via Flyway/Liquibase migrations.

**Q61. How to implement multi-tenancy?**
Database per tenant (separate datasources), Schema per tenant (schema switching), or Discriminator column (shared table with tenant_id filter).

**Q62. What is OSIV (Open Session in View) and why disable it?**
Keeps Session open through controller response rendering. Causes lazy queries in view layer (N+1 risk). Disable with `spring.jpa.open-in-view=false`.

**Q63. How to handle concurrent updates?**
Use @Version for optimistic locking. Handle OptimisticLockException with retry logic in service layer.

**Q64. What is the difference between first and second level cache?**
L1: per Session, automatic, cannot be disabled. L2: per SessionFactory, shared, configurable, requires explicit opt-in per entity.

**Q65. How to monitor Hibernate in production?**
Enable statistics, export metrics to Prometheus/Grafana (via Micrometer), log slow queries, monitor connection pool metrics (HikariCP).

**Q66. What is @DynamicUpdate?**
Generates UPDATE SQL with only changed columns, not all columns. Useful for tables with many columns.

**Q67. What is @NaturalId?**
Marks a business key (like email, SSN). Hibernate provides a cache-friendly lookup by natural ID.

**Q68. How to handle inheritance in JPA?**
Three strategies: SINGLE_TABLE (one table, discriminator column), JOINED (table per class with JOIN), TABLE_PER_CLASS (separate tables, no JOIN).

**Q69. When to use SINGLE_TABLE vs JOINED inheritance?**
SINGLE_TABLE: best performance (no JOINs), nullable columns. JOINED: normalized, no nulls, but slower due to JOINs.

**Q70. What is @MappedSuperclass vs @Inheritance?**
@MappedSuperclass: shares fields but no polymorphic queries. @Inheritance: full polymorphism with `FROM BaseEntity` queries.

**Q71. How to implement soft delete with JPA?**
Add `deletedAt` column, override delete with `@SQLDelete(sql = "UPDATE ... SET deleted_at = NOW()")`, filter with `@Where(clause = "deleted_at IS NULL")`.

**Q72. What is EntityManager.flush()?**
Synchronizes persistence context with database (executes pending SQL) WITHOUT committing the transaction. Useful before native queries.

**Q73. What is the difference between em.persist() and repo.save()?**
`persist()` is JPA standard, only works on new entities. `save()` calls `persist()` for new or `merge()` for existing (based on ID presence).

**Q74. How to handle time zones in JPA?**
Store as `Instant` or `OffsetDateTime` in UTC. Configure JVM timezone: `-Duser.timezone=UTC`. Use `@Column(columnDefinition = "TIMESTAMP WITH TIME ZONE")`.

**Q75. What is the best entity equals/hashCode strategy?**
Use business key (email, ISBN), never the generated ID (changes from null to value on persist). If no business key, use UUID set in constructor.

## Architect-Level Questions (Q76-Q100)

**Q76. Design a multi-tenant SaaS persistence layer.**
Use discriminator-based tenancy with `tenant_id` column. Implement Hibernate filter to automatically add `WHERE tenant_id = ?`. Use `ThreadLocal` to store current tenant.

**Q77. How to handle database migrations in CI/CD?**
Flyway migration scripts versioned in Git. CI pipeline runs `flyway:migrate` before deployment. Rollback scripts for each migration. Never use `ddl-auto`.

**Q78. Design read/write splitting with JPA.**
Configure two datasources (primary for writes, replica for reads). Use `@Transactional(readOnly = true)` to route to replica. Implement `AbstractRoutingDataSource`.

**Q79. How to implement CQRS with JPA?**
Write model: full entities with JPA for commands. Read model: DTO projections or separate read-optimized views. Optionally synchronize via events.

**Q80. Design an audit logging system with JPA.**
Use Hibernate Envers or custom `@EntityListeners` with `@PrePersist`, `@PreUpdate`, `@PreRemove`. Store audit trail in separate audit tables.

**Q81. How to handle schema evolution in microservices?**
Each service owns its schema. Use backward-compatible migrations (add columns, never remove). Blue-green deployment with migration windows.

**Q82. Design a high-performance bulk import system.**
Stateless Session, JDBC batch inserts, disable auto-commit, clear persistence context every N rows, use database COPY command for massive imports.

**Q83. How to implement event sourcing with JPA?**
Store events as entities in an events table. Rebuild state by replaying events. Use `@DomainEvents` in Spring Data for publishing.

**Q84. How to handle distributed caching with Hibernate L2?**
Use Hazelcast or Redis as L2 cache provider. Configure cache regions per entity. Handle cache invalidation across cluster nodes.

**Q85. Design a full-text search with JPA.**
Use Hibernate Search (Lucene/Elasticsearch integration) or native database full-text indexes with native queries.

**Q86. How to profile and optimize a slow JPA application?**
Enable Hibernate statistics, identify N+1 queries, check for missing indexes, analyze query plans (EXPLAIN), add DTO projections, configure batch fetching.

**Q87. Design a versioned API with different entity shapes.**
Use DTO projection per API version. Keep entity stable; vary DTOs. Version endpoints: `/api/v1/users`, `/api/v2/users`.

**Q88. How to handle eventual consistency between services?**
Outbox pattern: write event to outbox table in same transaction, background process publishes to Kafka. Consumer is idempotent.

**Q89. When would you NOT use an ORM?**
Extreme performance requirements, complex reporting (use raw SQL/views), simple CRUD with few entities (use Spring JDBC), NoSQL databases.

**Q90. Design a data archival strategy with JPA.**
Partition tables by date. Batch job moves old data to archive tables. Use separate entity mappings for archive. Maintain foreign key integrity.

**Q91. How to handle database connection issues gracefully?**
HikariCP connection validation, circuit breaker pattern (Resilience4j), retry with exponential backoff, health checks for database connectivity.

**Q92. Design the persistence layer for an e-commerce platform.**
User, Product, Order, OrderItem, Payment, Address entities. Aggregate root pattern (Order is aggregate root for OrderItems). Optimistic locking on inventory. Event-driven stock updates.

**Q93. How to implement row-level security with JPA?**
Hibernate `@Filter` with `@FilterDef`. Enable filter per Session with tenant/user context. Or use database-level row-level security (PostgreSQL RLS).

**Q94. What is the Outbox Pattern?**
Write domain event to an outbox table within the same transaction as the business operation. A separate process reads the outbox and publishes to message broker. Guarantees at-least-once delivery.

**Q95. How to handle large BLOB/CLOB data?**
Use `@Lob` with lazy loading. Store large files in object storage (S3), save only reference in DB. Use streaming for large reads.

**Q96. Design a polymorphic search across entity types.**
Use SINGLE_TABLE inheritance with discriminator. Query base entity with Specifications. Or use Elasticsearch for cross-entity search.

**Q97. How to implement database sharding with JPA?**
Custom `AbstractRoutingDataSource` that routes based on shard key. Each shard has own EntityManagerFactory. Application manages shard selection.

**Q98. What is the Unit of Work pattern in Hibernate?**
The Session IS the Unit of Work. It tracks all entity changes (inserts, updates, deletes) and flushes them as a batch in a single transaction on commit.

**Q99. How to implement the Specification pattern for complex filters?**
Create reusable Specification classes. Compose with `.and()`, `.or()`. Support dynamic filter UI. Test each specification independently.

**Q100. Design a reporting system that doesn't impact OLTP performance.**
Use read replica for reports. Materialize views for complex aggregations. Use Spring Batch for scheduled report generation. DTO projections for lightweight queries.

**Q101. What is the difference between Spring Data JPA and Spring Data JDBC?**
JPA: full ORM, lazy loading, caching, entity lifecycle. JDBC: no ORM, no lazy loading, no session cache. JDBC is simpler but less powerful.

**Q102. How to handle database transactions across multiple repositories?**
One @Transactional on the service method wraps all repository calls in a single transaction. Don't put @Transactional on repositories.

**Q103. What is the N+1 problem in aggregations?**
Loading aggregate data by iterating entities instead of using GROUP BY queries. Solution: use @Query with aggregation functions or native SQL.

---

# Part 38: Coding Exercises (20)

## Exercise 1: Basic Entity with Auditing
```java
@Entity
@EntityListeners(AuditingEntityListener.class)
public class Article {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @CreatedBy
    @Column(updatable = false)
    private String createdBy;
}
```

## Exercise 2: Composite Key Entity
```java
@Embeddable
public class EnrollmentId implements Serializable {
    private Long studentId;
    private Long courseId;
    // equals() and hashCode()
}

@Entity
public class Enrollment {
    @EmbeddedId
    private EnrollmentId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("studentId")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("courseId")
    private Course course;

    private LocalDate enrolledDate;
    private String grade;
}
```

## Exercise 3: OneToMany with Cascade and OrphanRemoval
```java
@Entity
public class ShoppingCart {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToMany(mappedBy = "cart", cascade = CascadeType.ALL,
               orphanRemoval = true)
    private List<CartItem> items = new ArrayList<>();

    public void addItem(Product product, int quantity) {
        CartItem item = new CartItem(this, product, quantity);
        items.add(item);
    }

    public void removeItem(CartItem item) {
        items.remove(item);
        item.setCart(null);
    }
}
```

## Exercise 4: Inheritance Mapping (SINGLE_TABLE)
```java
@Entity
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "payment_type")
public abstract class Payment {
    @Id @GeneratedValue private Long id;
    private BigDecimal amount;
    private LocalDateTime paidAt;
}

@Entity
@DiscriminatorValue("CREDIT_CARD")
public class CreditCardPayment extends Payment {
    private String cardNumber;
    private String expiryDate;
}

@Entity
@DiscriminatorValue("BANK_TRANSFER")
public class BankTransferPayment extends Payment {
    private String bankCode;
    private String accountNumber;
}
```

## Exercise 5: Query Method Derivation
```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findByDepartmentAndStatusOrderBySalaryDesc(
        String department, EmployeeStatus status);

    Optional<Employee> findFirstByDepartmentOrderBySalaryDesc(
        String department); // Highest paid in department

    long countByDepartment(String department);
    boolean existsByEmail(String email);
    List<Employee> findTop5ByOrderBySalaryDesc(); // Top 5 earners
}
```

## Exercise 6: Custom @Query with DTO Projection
```java
public record DepartmentStats(
    String department, long employeeCount, BigDecimal avgSalary) {}

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    @Query("SELECT new com.app.dto.DepartmentStats(" +
           "e.department, COUNT(e), AVG(e.salary)) " +
           "FROM Employee e GROUP BY e.department " +
           "ORDER BY AVG(e.salary) DESC")
    List<DepartmentStats> getDepartmentStatistics();
}
```

## Exercise 7: Pagination with Specification
```java
@Service
public class EmployeeSearchService {

    @Autowired private EmployeeRepository repo;

    public Page<Employee> search(String name, String dept,
                                  BigDecimal minSalary, Pageable pageable) {
        Specification<Employee> spec = Specification.where(null);
        if (name != null) spec = spec.and(nameContains(name));
        if (dept != null) spec = spec.and(inDepartment(dept));
        if (minSalary != null) spec = spec.and(salaryGreaterThan(minSalary));
        return repo.findAll(spec, pageable);
    }

    private Specification<Employee> nameContains(String name) {
        return (r, q, cb) -> cb.like(cb.lower(r.get("name")),
            "%" + name.toLowerCase() + "%");
    }

    private Specification<Employee> inDepartment(String dept) {
        return (r, q, cb) -> cb.equal(r.get("department"), dept);
    }

    private Specification<Employee> salaryGreaterThan(BigDecimal min) {
        return (r, q, cb) -> cb.greaterThanOrEqualTo(r.get("salary"), min);
    }
}
```

## Exercise 8: Optimistic Locking
```java
@Entity
public class InventoryItem {
    @Id private Long id;
    private String productName;
    private int quantity;

    @Version
    private Long version; // Optimistic lock column

    public void decrementStock(int amount) {
        if (quantity < amount)
            throw new InsufficientStockException();
        this.quantity -= amount;
    }
}

@Service
public class InventoryService {
    @Transactional
    @Retryable(value = OptimisticLockException.class, maxAttempts = 3)
    public void reserveStock(Long itemId, int amount) {
        InventoryItem item = repo.findById(itemId).orElseThrow();
        item.decrementStock(amount);
        // If another thread updated concurrently, version mismatch
        // throws OptimisticLockException -> retry
    }
}
```

## Exercise 9: Entity Lifecycle Callbacks
```java
@Entity
public class Order {
    @Id @GeneratedValue private Long id;
    private BigDecimal amount;
    private String status;

    @PrePersist  void prePersist()  { log.info("About to INSERT order"); }
    @PostPersist void postPersist() { log.info("INSERTed order id={}", id); }
    @PreUpdate   void preUpdate()   { log.info("About to UPDATE order {}", id); }
    @PostUpdate  void postUpdate()  { log.info("UPDATEd order {}", id); }
    @PreRemove   void preRemove()   { log.info("About to DELETE order {}", id); }
    @PostRemove  void postRemove()  { log.info("DELETEd order {}", id); }
    @PostLoad    void postLoad()    { log.info("LOADed order {}", id); }
}
```

## Exercise 10: Bulk Update with @Modifying
```java
public interface UserRepository extends JpaRepository<User, Long> {
    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("UPDATE User u SET u.status = 'INACTIVE' " +
           "WHERE u.lastLoginAt < :cutoff")
    int deactivateInactiveUsers(@Param("cutoff") LocalDateTime cutoff);
}
```

## Exercise 11: ManyToMany with Extra Columns
```java
// When join table needs extra columns, use an entity instead of @ManyToMany
@Entity
public class ProjectAssignment {
    @EmbeddedId
    private ProjectAssignmentId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("employeeId")
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("projectId")
    private Project project;

    private String role;          // Extra column
    private LocalDate assignedDate; // Extra column
}
```

## Exercise 12: Custom Repository Implementation
```java
public interface UserRepositoryCustom {
    List<User> findUsersWithComplexCriteria(UserSearchCriteria criteria);
}

@Repository
public class UserRepositoryCustomImpl implements UserRepositoryCustom {
    @PersistenceContext
    private EntityManager em;

    @Override
    public List<User> findUsersWithComplexCriteria(UserSearchCriteria c) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<User> query = cb.createQuery(User.class);
        Root<User> root = query.from(User.class);

        List<Predicate> predicates = new ArrayList<>();
        if (c.getName() != null)
            predicates.add(cb.like(root.get("name"), "%" + c.getName() + "%"));
        if (c.getMinAge() != null)
            predicates.add(cb.ge(root.get("age"), c.getMinAge()));

        query.where(predicates.toArray(new Predicate[0]));
        return em.createQuery(query).getResultList();
    }
}

// Combine with Spring Data
public interface UserRepository extends JpaRepository<User, Long>,
                                         UserRepositoryCustom { }
```

## Exercise 13: Interface-Based Projection
```java
public interface UserSummary {
    Long getId();
    String getFullName();
    String getEmail();

    @Value("#{target.firstName + ' ' + target.lastName}")
    String getDisplayName(); // Computed from entity fields
}

public interface UserRepository extends JpaRepository<User, Long> {
    List<UserSummary> findByStatus(UserStatus status);
}
```

## Exercise 14: Soft Delete
```java
@Entity
@SQLDelete(sql = "UPDATE products SET deleted_at = NOW() WHERE id = ?")
@Where(clause = "deleted_at IS NULL")
public class Product {
    @Id @GeneratedValue private Long id;
    private String name;
    private LocalDateTime deletedAt;
}
// productRepository.deleteById(1L);
// Executes: UPDATE products SET deleted_at = NOW() WHERE id = 1
// productRepository.findAll();
// Executes: SELECT * FROM products WHERE deleted_at IS NULL
```

## Exercise 15: EntityGraph for Selective Fetching
```java
@Entity
@NamedEntityGraph(name = "Customer.withOrdersAndItems",
    attributeNodes = {
        @NamedAttributeNode(value = "orders",
            subgraph = "orders-items")
    },
    subgraphs = {
        @NamedSubgraph(name = "orders-items",
            attributeNodes = @NamedAttributeNode("items"))
    })
public class Customer { ... }

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    @EntityGraph("Customer.withOrdersAndItems")
    Optional<Customer> findById(Long id);
}
```

## Exercise 16: Stored Procedure Call
```java
public interface ReportRepository extends JpaRepository<Report, Long> {

    @Procedure(name = "generate_monthly_report")
    void generateMonthlyReport(@Param("month") int month,
                                @Param("year") int year);
}
```

## Exercise 17: Multiple DataSources
```java
@Configuration
@EnableJpaRepositories(
    basePackages = "com.app.primary.repository",
    entityManagerFactoryRef = "primaryEntityManagerFactory",
    transactionManagerRef = "primaryTransactionManager")
public class PrimaryDataSourceConfig {

    @Primary
    @Bean
    @ConfigurationProperties("spring.datasource.primary")
    public DataSource primaryDataSource() {
        return DataSourceBuilder.create().build();
    }
}
```

## Exercise 18: Query by Example
```java
@Transactional(readOnly = true)
public List<Product> searchByExample(String name, String category) {
    Product probe = new Product();
    probe.setName(name);
    probe.setCategory(category);

    ExampleMatcher matcher = ExampleMatcher.matching()
        .withIgnoreCase()
        .withStringMatcher(ExampleMatcher.StringMatcher.CONTAINING)
        .withIgnoreNullValues();

    return productRepository.findAll(Example.of(probe, matcher));
}
```

## Exercise 19: Batch Processing with JPA
```java
@Transactional
public void batchInsert(List<Employee> employees) {
    for (int i = 0; i < employees.size(); i++) {
        entityManager.persist(employees.get(i));
        if (i % 50 == 0) { // Flush every 50
            entityManager.flush();
            entityManager.clear(); // Free memory
        }
    }
}
```

## Exercise 20: Testing Repository with @DataJpaTest
```java
@DataJpaTest
class UserRepositoryTest {

    @Autowired private UserRepository userRepository;
    @Autowired private TestEntityManager entityManager;

    @Test
    void shouldFindByEmail() {
        User user = new User("John", "john@test.com");
        entityManager.persistAndFlush(user);

        Optional<User> found = userRepository.findByEmail("john@test.com");

        assertThat(found).isPresent();
        assertThat(found.get().getName()).isEqualTo("John");
    }

    @Test
    void shouldReturnEmptyForNonExistentEmail() {
        Optional<User> found = userRepository.findByEmail("x@test.com");
        assertThat(found).isEmpty();
    }

    @Test
    void shouldPaginateResults() {
        for (int i = 0; i < 25; i++) {
            entityManager.persist(new User("User" + i, "u" + i + "@test.com"));
        }
        entityManager.flush();

        Page<User> page = userRepository.findAll(PageRequest.of(0, 10));

        assertThat(page.getContent()).hasSize(10);
        assertThat(page.getTotalElements()).isEqualTo(25);
        assertThat(page.getTotalPages()).isEqualTo(3);
    }
}
```

---

## Scenario-Based Debugging Questions (S1-S10)

**S1. Your app generates 500 SQL queries for a single API call. How do you diagnose and fix this?**
Diagnosis: Enable `hibernate.generate_statistics=true`. The log shows query count per session. Root cause is almost always N+1. Fix: identify which lazy collection is triggering queries, add JOIN FETCH or @EntityGraph for that specific endpoint.

**S2. Users report that updates are "not saving" intermittently. What could cause this?**
Possible causes: (1) Entity is detached (accessed outside @Transactional boundary), (2) Self-invocation -- @Transactional method called from same class, (3) merge() used but original reference modified instead of returned reference, (4) @Transactional(readOnly=true) accidentally applied to a write method.

**S3. Your batch job processes 100K records and runs out of memory. How to fix?**
Process in pages (500 at a time), call `entityManager.flush()` and `entityManager.clear()` after each page. Consider using StatelessSession for pure bulk operations. Monitor heap usage with `-Xmx` and GC logs.

**S4. After adding a new enum value, production data starts showing wrong statuses. What happened?**
The entity uses `@Enumerated(EnumType.ORDINAL)`. Adding or reordering enum values shifts ordinal positions, corrupting all existing data. Fix: migrate to `EnumType.STRING` and run a data migration script.

**S5. Your application takes 45 seconds to start. What Hibernate-related issues could cause this?**
Possible causes: (1) Multiple SessionFactory instances being created, (2) `ddl-auto: update` scanning and altering large schemas, (3) Thousands of @NamedQuery validations, (4) Entity scanning across too many packages. Check: duplicate @EntityScan, multiple persistence units.

**S6. Connection pool exhaustion occurs under load. What do you investigate?**
Check: (1) Long-running transactions (external API calls inside @Transactional), (2) Missing @Transactional causing separate connection per repository call, (3) Leak detection not configured, (4) Pool size too small for concurrent request count. Enable `hikari.leak-detection-threshold=30000`.

**S7. Two users buying the last item both succeed, and inventory goes negative. How to prevent this?**
Add `@Version` field to Inventory entity (optimistic locking). The second user's UPDATE fails because version changed. Wrap in `@Retryable` with `OptimisticLockException`. For critical inventory, consider pessimistic locking: `@Lock(LockModeType.PESSIMISTIC_WRITE)`.

**S8. A developer reports that deleteAll() on a table with 1 million rows takes 10 minutes. How to optimize?**
`deleteAll()` loads ALL entities first, then deletes one by one (1M SELECT + 1M DELETE). Use `deleteAllInBatch()` which executes a single `DELETE FROM table` SQL. For conditional deletes, use `@Modifying @Query("DELETE FROM Entity WHERE ...")` bulk operation.

**S9. Customer reports seeing another customer's data. How could Hibernate cause this?**
A shared Session across threads (non-thread-safe). Or Open Session in View with thread pool recycling. Or second-level cache returning stale/incorrect data after a cache invalidation failure. Check thread safety of EntityManager injection and OSIV settings.

**S10. After migrating from MySQL to PostgreSQL, some queries fail with syntax errors. What went wrong?**
Native queries use MySQL-specific syntax (LIMIT without OFFSET, backtick identifiers, GROUP_CONCAT). JPQL queries are portable, native queries are NOT. Identify all `nativeQuery = true` methods and verify PostgreSQL compatibility. Also check Dialect configuration in application.yml.

---

*End of Guide*

**Document Version:** 2.0 (Enhanced Edition)
**Last Updated:** March 2026
**Topics Covered:** 25 Parts, 103+ Interview Questions, 10 Scenario-Based Debugging Questions, 20 Coding Exercises


