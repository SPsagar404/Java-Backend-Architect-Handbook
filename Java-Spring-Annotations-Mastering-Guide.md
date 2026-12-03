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

# Mastering Java & Spring Annotations -- Internals, Categories, and Real-Time Enterprise Usage

---

**Author:** Senior Java Backend Architect
**Target Audience:** Java developers with ~3 years of experience aiming for senior/architect roles
**Stack:** Java 17/21, Spring Boot 3.x (jakarta.*), Hibernate 6, Spring Cloud, Kafka, JUnit 5
**How to use this guide:** Each chapter is one annotation *category*. Every chapter starts with an "At a glance" table (with a memory hook), then explains each annotation as: What -> How it works internally -> Real-time usage -> Key attributes -> Pitfalls. Chapter 27 is a one-stop memory map; Chapter 28 is interview practice.

---

# Table of Contents

- Chapter 1: How Annotations Work
- Chapter 2: Java Built-in Annotations
- Chapter 3: Writing Custom Annotations End-to-End
- Chapter 4: Spring Core and Dependency Injection Annotations
- Chapter 5: Spring Boot and Auto-Configuration Annotations
- Chapter 6: Web and REST Annotations (Spring MVC)
- Chapter 7: Bean Validation Annotations (jakarta.validation)
- Chapter 8: Exception Handling Annotations
- Chapter 9: JPA and Hibernate Mapping Annotations
- Chapter 10: Spring Data Repository Annotations
- Chapter 11: Transaction Annotations
- Chapter 12: Spring Security Annotations
- Chapter 13: AOP Annotations
- Chapter 14: Async and Scheduling Annotations
- Chapter 15: Caching Annotations
- Chapter 16: Application Event Annotations
- Chapter 17: Messaging Annotations (Kafka, RabbitMQ)
- Chapter 18: Spring Cloud and Resilience Annotations
- Chapter 19: Observability Annotations
- Chapter 20: Spring Batch Annotations (Essentials)
- Chapter 21: Lombok - Boilerplate Annotations
- Chapter 22: Jackson - JSON Mapping Annotations
- Chapter 23: OpenAPI / springdoc Annotations
- Chapter 24: Testing Annotations (JUnit 5, Mockito, Spring Test, Testcontainers)
- Chapter 25: Real-Time End-to-End Example -- One Request, Every Annotation
- Chapter 26: Annotation Pitfalls and Production Incidents
- Chapter 27: Memory Map and Cheat Sheet
- Chapter 28: Interview Questions -- Annotations Across the Stack

---

# Chapter 1: How Annotations Work

> **Why this chapter exists:** Most developers use annotations as "magic words" - put `@Transactional` on a method and hope. Senior engineers know *who reads* each annotation, *when* it is read (compile time, class-load time, or runtime), and *what object* actually executes the behavior. Once you understand that model, every annotation in this handbook becomes predictable, including its failure modes.

## At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Retention` | How long the annotation survives (source / class file / runtime) | "Lifespan" |
| `@Target` | Where the annotation may be placed | "Parking zone" |
| `@Documented` | Include the annotation in Javadoc of annotated elements | "Show it in the docs" |
| `@Inherited` | Subclasses inherit a class-level annotation | "Passed to children - classes only" |
| `@Repeatable` | Same annotation may appear more than once | "Allowed twice, stored in a box" |
| `@AliasFor` | Spring: two attributes mean the same thing / override a meta-annotation attribute | "Nickname for an attribute" |

## 1.1 The Metadata Model - Annotations Do Nothing By Themselves

An annotation is **passive metadata** attached to a program element (class, method, field, parameter, type use...). It contains no behavior. Behavior always comes from **some other code that reads the annotation** and reacts to it.

```
                       +-----------------------------+
   @Something    --->  |  Who reads it?              |  ---> behavior
   (just data)         |  - javac                    |
                       |  - annotation processor     |
                       |  - bytecode tool / agent    |
                       |  - reflection at runtime    |
                       +-----------------------------+
```

Under the hood an annotation type is a special interface (`@interface`) that implicitly extends `java.lang.annotation.Annotation`. Its "attributes" are abstract methods whose return types are restricted to: primitives, `String`, `Class<?>`, enums, other annotations, and one-dimensional arrays of those. Attribute values must be **compile-time constants** - you cannot write `@Cacheable(key = someVariable)`.

```java
public @interface RateLimited {
    int permitsPerSecond();              // required (no default)
    String key() default "";             // optional
    TimeUnit unit() default TimeUnit.SECONDS;
}
```

At runtime, `method.getAnnotation(RateLimited.class)` returns a JDK-generated **dynamic proxy** implementing `RateLimited`, backed by the values stored in the class file.

> **Architect's Note:** "Annotations do nothing" is the single most useful sentence for debugging. When `@Async` "doesn't work", the question is never "is the annotation wrong?" but "did the reader run, and did my call go through the object it created?"

## 1.2 Retention - Who Reads Each Level

### @Retention
**Package:** `java.lang.annotation` | **Target:** ANNOTATION_TYPE | **Retention:** RUNTIME

**What:** Declares how long an annotation is kept: in source only, in the `.class` file, or loaded into the JVM and visible via reflection.

**How it works internally:** `javac` reads the policy. `SOURCE` annotations are discarded after compilation. `CLASS` annotations are written to the class file as `RuntimeInvisibleAnnotations` attributes - the JVM ignores them when loading. `RUNTIME` annotations are written as `RuntimeVisibleAnnotations` and are parsed lazily by reflection. If you omit `@Retention`, the default is **CLASS**.

| Policy | Stored in .class? | Visible to reflection? | Typical readers | Examples |
|---|---|---|---|---|
| `SOURCE` | No | No | javac, annotation processors (Lombok, MapStruct), IDEs, linters | `@Override`, `@SuppressWarnings`, Lombok `@Getter`, `@Serial` |
| `CLASS` (default) | Yes | No | Bytecode tools (ASM, ByteBuddy, ProGuard), static analysis (SpotBugs), Java agents | Some `@Nullable` variants, obfuscator hints |
| `RUNTIME` | Yes | Yes | Spring, Hibernate, Jackson, JUnit, Bean Validation - any framework using reflection | `@Component`, `@Entity`, `@Test`, `@JsonProperty` |

**Real-time usage:**
```java
@Retention(RetentionPolicy.RUNTIME)   // Spring must see it at runtime
@Target(ElementType.METHOD)
public @interface Auditable {
    String action();
}
```

**Key attributes:** `value` (a `RetentionPolicy`).

**Pitfalls / Production notes:**
- Forgetting `@Retention(RUNTIME)` on a custom annotation is the #1 "my aspect never fires" bug - default is CLASS, so reflection returns `null`.
- Annotation processors run during compilation, so SOURCE is enough for them (and keeps the runtime class file clean).
- Lombok is not a "normal" processor: it modifies the compiler's AST (uses internal javac APIs), which is why it needs IDE plugins and occasionally breaks on new JDK releases. MapStruct uses the standard API and just *generates new source files*.

## 1.3 Target - Where an Annotation May Be Placed

### @Target
**Package:** `java.lang.annotation` | **Target:** ANNOTATION_TYPE | **Retention:** RUNTIME

**What:** Restricts which program elements the annotation can be applied to; the compiler rejects misuse.

**How it works internally:** Checked by javac only. Without `@Target`, an annotation is allowed on all *declaration* contexts (Java 17+: all declaration contexts; not type-use contexts).

| ElementType | Applies to | Example |
|---|---|---|
| `TYPE` | class, interface, enum, record, annotation | `@Service` |
| `FIELD` | fields, enum constants | `@Value`, `@Autowired` |
| `METHOD` | methods | `@Bean`, `@Transactional` |
| `PARAMETER` | method/constructor parameters | `@Qualifier`, `@RequestParam` |
| `CONSTRUCTOR` | constructors | `@Autowired` |
| `LOCAL_VARIABLE` | local variables | `@SuppressWarnings` |
| `ANNOTATION_TYPE` | other annotations (meta-annotation) | `@Target`, `@AliasFor` users |
| `PACKAGE` | `package-info.java` | `@NonNullApi` |
| `TYPE_PARAMETER` (8) | generic type parameters `<@X T>` | checker frameworks |
| `TYPE_USE` (8) | **any use of a type** | `List<@NonNull String>`, `(@NonNull Order) obj` |
| `MODULE` (9) | `module-info.java` | rarely used |
| `RECORD_COMPONENT` (16) | record header components | validation / Jackson on records |

**Real-time usage:**
```java
@Target({ElementType.TYPE_USE})
@Retention(RetentionPolicy.CLASS)
public @interface Positive {}

// TYPE_USE lets the annotation sit on generic arguments, casts, throws, etc.
Map<@Positive Long, List<@Positive Integer>> stockByWarehouse;
```

**Key attributes:** `value` (`ElementType[]`).

**Pitfalls / Production notes:**
- `TYPE_USE` annotations are what tools like the Checker Framework, NullAway and JSpecify (`@Nullable`) rely on for precise null analysis.
- On records, an annotation without explicit `@Target` propagates to the component, field, accessor and canonical-constructor parameter where applicable. If you restrict `@Target`, it only lands where allowed - surprising for Jackson / validation users.

## 1.4 Documented, Inherited, Repeatable

### @Documented
**Package:** `java.lang.annotation` | **Target:** ANNOTATION_TYPE | **Retention:** RUNTIME

**What:** Marks an annotation type so that its usages appear in the generated Javadoc of annotated elements.

**How it works internally:** Read only by the Javadoc tool. No runtime effect.

**Real-time usage:**
```java
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface PublicApi {}
```

**Pitfalls / Production notes:**
- Use it for annotations that are part of the *contract* (e.g. `@PublicApi`, `@ThreadSafe`); skip it for internal plumbing annotations.

### @Inherited
**Package:** `java.lang.annotation` | **Target:** ANNOTATION_TYPE | **Retention:** RUNTIME

**What:** If a class is annotated, subclasses are treated as annotated too when queried with `Class.getAnnotation()`.

**How it works internally:** `Class.getAnnotation` walks up the **superclass** chain looking for annotations whose type is meta-annotated `@Inherited`.

**Real-time usage:**
```java
@Inherited @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.TYPE)
public @interface TenantAware {}

@TenantAware abstract class BaseOrderService {}
class B2bOrderService extends BaseOrderService {}  // getAnnotation(TenantAware) != null
```

**Pitfalls / Production notes:**
- **Class-only caveat:** it has *no* effect on annotations on interfaces, methods, fields or parameters. An `@Inherited` annotation on an interface is NOT seen on implementing classes; an annotation on an overridden method is NOT seen on the overriding method.
- Spring compensates: `AnnotatedElementUtils.findMergedAnnotation` and `MergedAnnotations` with `SearchStrategy.TYPE_HIERARCHY` search interfaces and overridden methods too. That is why `@Transactional` on an interface method can work with Spring's search, while plain reflection would miss it.

### @Repeatable
**Package:** `java.lang.annotation` | **Target:** ANNOTATION_TYPE | **Retention:** RUNTIME

**What:** Allows the same annotation to be applied multiple times to one element (Java 8+).

**How it works internally:** javac wraps repeated occurrences in a **container annotation** (named in `@Repeatable(value = ...)`). `getAnnotationsByType(X.class)` unwraps the container; `getAnnotation(X.class)` returns `null` when there are 2+ occurrences, because only the container is physically present.

**Real-time usage:**
```java
@Repeatable(RateLimits.class)
@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
public @interface RateLimit { String tier(); int perMinute(); }

@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
public @interface RateLimits { RateLimit[] value(); }

@RateLimit(tier = "FREE", perMinute = 60)
@RateLimit(tier = "PREMIUM", perMinute = 600)
public OrderDto placeOrder(OrderRequest req) { ... }
```

**Key attributes:** `value` - the container annotation class (must have `value()` returning an array of the repeatable type, and compatible retention/target).

**Pitfalls / Production notes:**
- Always read repeatable annotations with `getAnnotationsByType` (or Spring's `MergedAnnotations.stream`), never `getAnnotation`.
- Spring examples: `@PropertySource`, `@ComponentScan`, `@Scheduled` are repeatable.

## 1.5 How Spring Reads Annotations

Spring reads annotations in **two phases**:

1. **Definition phase (no class loading for scanned candidates):** `ClassPathBeanDefinitionScanner` walks the classpath and reads `.class` files with **ASM** (`MetadataReader`/`AnnotationMetadata`) to find `@Component` and friends. `ConfigurationClassPostProcessor` then parses `@Configuration`, `@Bean`, `@Import`, `@ComponentScan`, `@PropertySource`, `@Conditional`.
2. **Instance phase (reflection on loaded classes):** `BeanPostProcessor`s inspect each bean: `AutowiredAnnotationBeanPostProcessor` (`@Autowired`, `@Value`, `@Inject`), `CommonAnnotationBeanPostProcessor` (`@PostConstruct`, `@PreDestroy`, `@Resource`), auto-proxy creators (`@Transactional`, `@Cacheable`, `@Aspect` advice), `AsyncAnnotationBeanPostProcessor` (`@Async`), `ScheduledAnnotationBeanPostProcessor` (`@Scheduled`).

### Meta-annotations and composed annotations

Spring treats an annotation **on an annotation** as if it were present on the element. `@Service` is itself annotated with `@Component`, so a class annotated `@Service` "is" a `@Component`. You can stack this to any depth and combine several annotations into one **composed annotation**.

```java
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Component                      // <-- meta-annotation
public @interface Service {
    @AliasFor(annotation = Component.class)
    String value() default "";
}
```

Plain Java reflection does NOT understand this (`OrderService.class.getAnnotation(Component.class)` returns `null`). Spring's **`MergedAnnotations`** API (Spring 5.2+) does: it builds a view of all directly-present and meta-present annotations, with attribute overrides applied.

```java
MergedAnnotations annotations = MergedAnnotations.from(
        OrderService.class, MergedAnnotations.SearchStrategy.TYPE_HIERARCHY);

boolean isComponent = annotations.isPresent(Component.class);         // true
String beanName = annotations.get(Component.class).getString("value"); // alias-resolved
```

### @AliasFor
**Package:** `org.springframework.core.annotation` | **Target:** METHOD (annotation attributes) | **Retention:** RUNTIME

**What:** Declares that an annotation attribute is an alias of another attribute - either in the same annotation (explicit alias pair) or in a meta-annotation (attribute override).

**How it works internally:** `MergedAnnotations` / `AnnotationUtils.synthesizeAnnotation` create a *synthesized* annotation proxy that returns the same value for both aliased attributes and pushes overridden values down to the meta-annotation. Spring validates alias declarations and throws `AnnotationConfigurationException` on mismatched defaults.

**Real-time usage:**
```java
// Same-annotation alias pair: path and value are interchangeable
public @interface RequestMapping {
    @AliasFor("path")  String[] value() default {};
    @AliasFor("value") String[] path()  default {};
}

// Meta-annotation override: "basePath" feeds RequestMapping.path
@Target(ElementType.TYPE) @Retention(RetentionPolicy.RUNTIME)
@RestController
@RequestMapping
public @interface RestApiController {
    @AliasFor(annotation = RequestMapping.class, attribute = "path")
    String[] basePath() default {};
}
```

**Key attributes:** `value` / `attribute` (aliases of each other - the target attribute name), `annotation` (the meta-annotation type; defaults to the declaring annotation).

**Pitfalls / Production notes:**
- Aliased attributes in a pair must declare the **same default value**.
- Setting both aliases to *different* values in one usage throws at runtime.
- Only Spring-aware lookups honor aliases; plain `getAnnotation` sees raw values.

## 1.6 Proxies - Where Most Annotation Behavior Actually Lives

Annotations like `@Transactional`, `@Async`, `@Cacheable`, `@Retryable`, `@PreAuthorize` and custom `@Aspect` advice are implemented by **wrapping your bean in a proxy**. The container hands the proxy (not your object) to everyone who injects the bean.

```
 Startup (per bean)
 ------------------
  1. Instantiate OrderService (constructor)
  2. Populate (@Autowired, @Value)          <- AutowiredAnnotationBeanPostProcessor
  3. BPP.postProcessBeforeInitialization    <- @PostConstruct runs here (CommonAnnotationBPP)
  4. init (InitializingBean, initMethod)
  5. BPP.postProcessAfterInitialization     <- auto-proxy creator inspects annotations:
                                               @Transactional? @Cacheable? @Async? aspect match?
                                                    |
                                       yes -------- + -------- no
                                        |                       |
                                        v                       v
                  +--------------------------------+      raw OrderService
                  | Proxy (CGLIB subclass or JDK)  |      stored in context
                  |  interceptor chain:            |
                  |   TransactionInterceptor       |
                  |   CacheInterceptor             |
                  |   AsyncExecutionInterceptor    |
                  |        |                       |
                  |        v                       |
                  |   target: OrderService         |
                  +--------------------------------+
                         stored in context, injected everywhere

 Runtime call
 ------------
  CheckoutController --> proxy.placeOrder() --> [begin tx] --> target.placeOrder() --> [commit]
```

**JDK dynamic proxy vs CGLIB**

| | JDK dynamic proxy | CGLIB (ByteBuddy-style subclass) |
|---|---|---|
| Mechanism | `java.lang.reflect.Proxy` implements the bean's interfaces | Generates a runtime **subclass** of the bean class |
| Requires | At least one interface | Non-final class, non-private constructor accessible |
| Injectable as | Interface type only | Interface or concrete class |
| Can't intercept | Methods not on the interface | `final`, `private`, `static` methods |
| Spring Boot default | No | **Yes** (`spring.aop.proxy-target-class=true`) |

### Why self-invocation breaks proxy-based annotations

```java
@Service
public class OrderService {

    public void placeOrders(List<OrderRequest> batch) {
        batch.forEach(this::placeOrder);   // 'this' = raw target, NOT the proxy
    }

    @Transactional
    public void placeOrder(OrderRequest req) { ... }   // no transaction when called above!
}
```

The call `this.placeOrder()` happens *inside* the target, so it never passes through the proxy's interceptor chain. Same for `@Async` (runs synchronously), `@Cacheable` (no caching), `@Retryable` (no retries).

**Fixes, in order of preference:**
1. Move the annotated method to a **separate bean** (`OrderWriter.placeOrder`) - clean and testable.
2. Inject the bean into itself lazily (`@Lazy private final OrderService self;`) or via `ObjectProvider<OrderService>` and call `self.placeOrder(...)`.
3. Use `AopContext.currentProxy()` with `@EnableAspectJAutoProxy(exposeProxy = true)` - works but couples code to AOP.
4. AspectJ compile/load-time weaving (`mode = AdviceMode.ASPECTJ`) - weaves into bytecode, no proxy, self-calls work. Heavier build setup.

> **Architect's Note:** The proxy model also explains why annotations on `private` methods are silently ignored, why `final` classes (including Kotlin classes without the `open`/all-open plugin) cause startup errors, and why two cross-cutting annotations on one method need a defined order (`@Order` on aspects, `order` attribute on `@EnableTransactionManagement`).

## 1.7 Startup Cost of Classpath Scanning

Every `@ComponentScan` package is walked file-by-file; every `.class` is parsed with ASM to check for stereotype annotations; every candidate's `@Conditional`s are evaluated; and every bean goes through all `BeanPostProcessor`s. In a large monolith this is measurable (seconds).

| Lever | Effect |
|---|---|
| Narrow `scanBasePackages` to your root package | Avoids scanning library jars accidentally included in the package tree |
| `spring.main.lazy-initialization=true` | Faster startup, but errors move to first request and first-request latency increases - prefer for dev/test |
| Avoid deep meta-annotation chains on thousands of classes | Merged annotation lookups are cached but not free |
| Spring AOT + GraalVM native image (Boot 3) | Moves scanning, condition evaluation and proxy generation to **build time** |
| CDS / Project Leyden-style class data sharing (`-XX:SharedArchiveFile`, Boot 3.3+ support) | Faster class loading for the JVM itself |
| `spring-context-indexer` | Build-time candidate index; **deprecated since Spring 6.1** in favor of AOT - avoid in new code |

## 1.8 Interview Questions

**Q1. What is the default retention policy and why does it matter?**
`CLASS`. The annotation is in the bytecode but invisible to reflection, so a custom annotation without `@Retention(RUNTIME)` is never seen by Spring aspects.

**Q2. `@Inherited` is on my annotation, I put it on an interface - why doesn't the implementing class "have" it?**
`@Inherited` only works through the superclass chain for class-level annotations. Interfaces, methods and fields are ignored. Spring's `AnnotatedElementUtils.findMergedAnnotation` does search interfaces, which is why Spring features may still work.

**Q3. Why doesn't `@Transactional` work when one method calls another in the same class?**
The behavior lives in a proxy wrapping the bean. An internal `this.method()` call bypasses the proxy. Move the method to another bean or call through the proxy.

**Q4. How does `@Service` count as `@Component` if Java annotations don't inherit?**
Spring scans for meta-annotations: `@Service` is annotated with `@Component`, and Spring's `MergedAnnotations` treats meta-present annotations as present. `@AliasFor` forwards `value` to `Component.value`.

**Q5. JDK proxy or CGLIB in Spring Boot?**
CGLIB by default (`spring.aop.proxy-target-class=true`), so beans can be injected by class type. CGLIB cannot intercept `final`/`private` methods or subclass `final` classes.

---

# Chapter 2: Java Built-in Annotations

> **Why this chapter exists:** These are the annotations the compiler itself understands. They cost nothing at runtime, but they turn silent mistakes into compile errors - which is exactly what you want in a codebase other people will change.

## At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Override` | Compiler verifies a method overrides/implements a supertype method | "Prove it overrides" |
| `@FunctionalInterface` | Compiler verifies exactly one abstract method | "Lambda-ready contract" |
| `@Deprecated` | Marks API as discouraged; `forRemoval` = will be deleted | "Exit sign" |
| `@SuppressWarnings` | Silences specific compiler warnings in a scope | "Mute button - smallest scope" |
| `@SafeVarargs` | Promises a generic varargs method is heap-pollution safe | "I swear the varargs are safe" |
| `@Serial` | Compiler checks serialization members are declared correctly | "Serialization spell-check" |
| `@PostConstruct` / `@PreDestroy` | Lifecycle callbacks after injection / before destruction | "Born / dying hooks" |
| `@Nullable` | Documents that a value may be null | "Might be empty" |

## 2.1 @Override

### @Override
**Package:** `java.lang` | **Target:** METHOD | **Retention:** SOURCE

**What:** Tells the compiler the method must override a superclass method or implement an interface method; otherwise compilation fails.

**How it works internally:** javac checks the method signature against supertypes. Discarded after compilation.

**Real-time usage:**
```java
public record OrderId(String value) {
    @Override
    public String toString() { return "ORD-" + value; }
}

public class Money {
    // Bug caught at compile time: equals(Money) overloads instead of overriding equals(Object)
    @Override
    public boolean equals(Object o) { ... }
    @Override
    public int hashCode() { ... }
}
```

**Pitfalls / Production notes:**
- Always use it. The classic bug is `equals(Order other)` - an overload, so `HashSet` never calls it. `@Override` turns that into a compile error.
- Also catches silent breakage when a superclass/library method is renamed during an upgrade.

## 2.2 @FunctionalInterface

### @FunctionalInterface
**Package:** `java.lang` | **Target:** TYPE | **Retention:** RUNTIME

**What:** Declares that an interface is intended to have exactly one abstract method (a functional interface usable as a lambda target).

**How it works internally:** javac errors if the interface has zero or more than one abstract method. Default methods, static methods and public `Object` methods (`equals`, `toString`) do not count. Any single-abstract-method interface is lambda-compatible even *without* the annotation - the annotation is a guard.

**Real-time usage:**
```java
@FunctionalInterface
public interface DiscountPolicy {
    Money apply(Order order);

    default DiscountPolicy andThen(DiscountPolicy next) {
        return order -> next.apply(order.withTotal(apply(order)));
    }
}

DiscountPolicy festiveSale = order -> order.total().percentOff(10);
```

**Pitfalls / Production notes:**
- Add it to every interface you design for lambdas; it prevents a teammate from adding a second abstract method and breaking every call site.

## 2.3 @Deprecated

### @Deprecated
**Package:** `java.lang` | **Target:** CONSTRUCTOR, FIELD, LOCAL_VARIABLE, METHOD, PACKAGE, MODULE, PARAMETER, TYPE | **Retention:** RUNTIME

**What:** Marks an element as no longer recommended; callers get a compiler warning.

**How it works internally:** javac emits `deprecation` warnings for ordinary deprecation, and stronger `removal` warnings (on by default) when `forRemoval = true`. Retained at runtime so tools like `jdeprscan` and IDEs can report usages.

**Real-time usage:**
```java
public class PaymentClient {

    /**
     * @deprecated Use {@link #charge(ChargeRequest)} - supports idempotency keys.
     */
    @Deprecated(since = "2.4", forRemoval = true)
    public PaymentResult charge(String cardToken, BigDecimal amount) {
        return charge(new ChargeRequest(cardToken, amount, UUID.randomUUID().toString()));
    }

    public PaymentResult charge(ChargeRequest request) { ... }
}
```

**Key attributes:** `since` (String, version when deprecated, Java 9+), `forRemoval` (boolean, default false, Java 9+).

**Pitfalls / Production notes:**
- Pair it with a `@deprecated` Javadoc tag explaining the replacement - the annotation says *that*, the Javadoc says *what instead*.
- In shared libraries, deprecate for at least one release before removal; `forRemoval = true` gives consumers a loud signal.
- `@Deprecated` on a Spring bean method does not stop Spring from calling it; it is purely informational.

## 2.4 @SuppressWarnings

### @SuppressWarnings
**Package:** `java.lang` | **Target:** TYPE, FIELD, METHOD, PARAMETER, CONSTRUCTOR, LOCAL_VARIABLE, MODULE | **Retention:** SOURCE

**What:** Suppresses named compiler warnings inside the annotated element.

**How it works internally:** javac (and IDEs/linters) skip warnings whose key matches. Unknown keys are ignored by javac, which is how IDE-specific keys coexist.

**Common keys:**

| Key | Meaning | Recognized by |
|---|---|---|
| `"unchecked"` | Unchecked generic casts / conversions | javac |
| `"rawtypes"` | Using raw types like `List` instead of `List<T>` | javac |
| `"deprecation"` | Using `@Deprecated` API | javac |
| `"removal"` | Using API deprecated `forRemoval` | javac |
| `"serial"` | Missing `serialVersionUID` etc. | javac |
| `"fallthrough"` | Switch case falls through | javac |
| `"cast"` | Redundant cast | javac |
| `"unused"` | Unused variable/method | IDEs (IntelliJ, Eclipse), not javac |
| `"all"` | Everything | IDE-dependent |
| `"java:S1234"` | Sonar rule id | SonarLint/SonarQube |

**Real-time usage:**
```java
public <T> T readCached(String key, Class<T> type) {
    Object value = cache.get(key);
    @SuppressWarnings("unchecked")          // smallest possible scope: one local variable
    T typed = (T) value;
    return typed;
}
```

**Key attributes:** `value` (`String[]`).

**Pitfalls / Production notes:**
- Apply at the **smallest scope** (a local variable declaration, not the class). A class-level `"unchecked"` hides future real bugs.
- Add a comment explaining *why* the warning is safe.

## 2.5 @SafeVarargs

### @SafeVarargs
**Package:** `java.lang` | **Target:** CONSTRUCTOR, METHOD | **Retention:** RUNTIME

**What:** Asserts that a method with a generic varargs parameter does not perform unsafe operations on it, suppressing "possible heap pollution" warnings at declaration and call sites.

**How it works internally:** Generic varargs `T...` become an `Object[]`-like array whose runtime type may not match `T[]`. javac warns; `@SafeVarargs` tells it you neither store into the array nor leak it. Allowed only on methods that cannot be overridden: `static`, `final`, and (Java 9+) `private` methods, plus constructors.

**Real-time usage:**
```java
public final class Lists {
    @SafeVarargs
    public static <T> List<T> immutableOf(T... items) {
        return List.of(items);              // only reads the array - safe
    }
}
List<OrderStatus> terminal = Lists.immutableOf(OrderStatus.DELIVERED, OrderStatus.CANCELLED);
```

**Pitfalls / Production notes:**
- It is a *promise*, not a check. Returning the varargs array (`return items;`) as `T[]` is the classic unsafe case that causes `ClassCastException` far away.

## 2.6 @Serial

### @Serial
**Package:** `java.io` | **Target:** METHOD, FIELD | **Retention:** SOURCE

**What:** (Java 14+) Marks serialization-related members - `serialVersionUID`, `serialPersistentFields`, `writeObject`, `readObject`, `readObjectNoData`, `writeReplace`, `readResolve` - so the compiler can verify their declarations.

**How it works internally:** With `-Xlint:serial`, javac warns when an `@Serial` member has the wrong signature or is in a class where it is meaningless (e.g. a non-`Serializable` class). These members are invoked reflectively by `ObjectOutputStream`, so a typo otherwise fails silently.

**Real-time usage:**
```java
public class CartSnapshot implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Serial
    private Object readResolve() { return normalize(); }
}
```

**Pitfalls / Production notes:**
- Java serialization is a known security risk; prefer JSON/Protobuf for anything crossing a trust boundary. `@Serial` still matters for legacy session replication and some caches.

## 2.7 Jakarta Common Annotations: @PostConstruct, @PreDestroy, @Nullable

These are not in the JDK (they were removed from it with Java 11 along with `javax.annotation`); they come from **Jakarta Annotations** (`jakarta.annotation-api`), which Spring Boot 3 brings in transitively.

### @PostConstruct
**Package:** `jakarta.annotation` | **Target:** METHOD | **Retention:** RUNTIME

**What:** Marks a no-arg method to run once after dependency injection is complete, before the bean is put into service.

**How it works internally:** Spring's `CommonAnnotationBeanPostProcessor` (via `InitDestroyAnnotationBeanPostProcessor`) finds it and calls it in `postProcessBeforeInitialization` - before `InitializingBean.afterPropertiesSet()` and `@Bean(initMethod)`. It runs on the **raw target, before the proxy exists**.

**Real-time usage:**
```java
@Service
@RequiredArgsConstructor
public class PaymentGatewayRegistry {
    private final List<PaymentGateway> gateways;
    private Map<String, PaymentGateway> byCode;

    @PostConstruct
    void index() {
        byCode = gateways.stream()
                .collect(Collectors.toUnmodifiableMap(PaymentGateway::code, g -> g));
    }
}
```

**Pitfalls / Production notes:**
- `@Transactional` / `@Async` do not apply inside `@PostConstruct` (no proxy yet). For "do work once the app is fully up", use `ApplicationRunner` or `@EventListener(ApplicationReadyEvent.class)`.
- Slow `@PostConstruct` (remote calls, cache warm-up) directly delays startup and readiness probes.
- Must use `jakarta.annotation.PostConstruct` in Boot 3; the old `javax.annotation` one is silently ignored.

### @PreDestroy
**Package:** `jakarta.annotation` | **Target:** METHOD | **Retention:** RUNTIME

**What:** Marks a method to run when the container destroys the bean (context close / graceful shutdown).

**How it works internally:** Registered as a destruction callback by the same post-processor; executed in reverse dependency order during `context.close()`.

**Real-time usage:**
```java
@PreDestroy
void flushPendingEvents() {
    outboxPublisher.flush(Duration.ofSeconds(5));
}
```

**Pitfalls / Production notes:**
- **Not called for prototype-scoped beans** - Spring does not track them after creation.
- Not called on `kill -9` or OOM crashes; never rely on it for correctness, only for best-effort cleanup.
- Combine with `server.shutdown=graceful` and `spring.lifecycle.timeout-per-shutdown-phase` so in-flight requests finish first.

### @Nullable (jakarta / Spring / JSpecify)
**Package:** `jakarta.annotation` (also `org.springframework.lang`, `org.jspecify.annotations`) | **Target:** varies by library | **Retention:** RUNTIME

**What:** Documents that a parameter, return value or field may be `null`.

**How it works internally:** Read by IDEs, static analyzers (NullAway, Error Prone) and some frameworks. Spring uses its own `@Nullable` to decide e.g. that an injection point is optional and that a `@RequestParam` may be absent. Spring Framework 7 / Boot 4 move to **JSpecify** (`org.jspecify.annotations.Nullable`, a `TYPE_USE` annotation) as the recommended choice.

**Real-time usage:**
```java
public Optional<Order> findOrder(String id, @Nullable String tenantId) { ... }
```

**Pitfalls / Production notes:**
- Pick **one** nullability library per codebase and enforce it with a tool; mixing three `@Nullable` types gives you none of the guarantees.
- Prefer `Optional` for return values and non-null by default (`@NonNullApi` / JSpecify `@NullMarked` at package level).

## 2.8 Interview Questions

**Q1. Why is `@Override` SOURCE retention while `@Deprecated` is RUNTIME?**
`@Override` is only a compile-time check. `@Deprecated` must stay in the class file so compilers of *consumers* (who only see your jar) and tools like `jdeprscan` can warn.

**Q2. Is `@FunctionalInterface` required to use a lambda?**
No. Any interface with a single abstract method works. The annotation just makes the compiler enforce the contract.

**Q3. Where can `@SafeVarargs` be used and why?**
On constructors and `static`, `final` or `private` methods - methods that cannot be overridden, so the safety promise cannot be broken by a subclass.

**Q4. My `@PostConstruct` method calls a `@Transactional` method on the same bean - is there a transaction?**
No. It runs on the raw target before the proxy is created and it is a self-invocation anyway. Use `ApplicationReadyEvent` or a separate bean.

**Q5. When is `@PreDestroy` not called?**
For prototype beans, on hard JVM kills (`kill -9`, crash), and if the context is never closed.

---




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



# Chapter 6: Web and REST Annotations (Spring MVC)

## 6.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@RestController` | Controller whose return values are written to the body (JSON) | "@Controller + @ResponseBody" |
| `@Controller` | MVC controller returning views (or `ResponseEntity`) | "Server-side pages" |
| `@RequestMapping` | Base path, method, produces/consumes | "The address" |
| `@GetMapping` ... `@DeleteMapping` | Shortcut per HTTP method | "Verb + path" |
| `@PathVariable` | Value from the URL path `/orders/{id}` | "Which resource" |
| `@RequestParam` | Query string / form field `?status=PAID` | "How to filter" |
| `@RequestBody` | Deserialize JSON body | "The payload" |
| `@RequestHeader` / `@CookieValue` | Header / cookie value | "Metadata of the call" |
| `@RequestPart` | Part of a multipart request (file + JSON) | "Upload" |
| `@ModelAttribute` | Bind form/query params to an object | "Form object" |
| `@ResponseStatus` | Fixed status code | "201 / 204 / 404" |
| `@CrossOrigin` | CORS for a controller/method | "Allow the browser" |
| `@InitBinder` | Customise data binding per controller | "Binding rules" |
| `@HttpExchange` / `@GetExchange` | Declarative HTTP client interface (Spring 6) | "Feign built into Spring" |

### @RestController and @Controller
**Package:** `org.springframework.web.bind.annotation` / `org.springframework.stereotype` | **Target:** TYPE
**What:** `@RestController` = `@Controller` + `@ResponseBody` on every method: return values are converted by `HttpMessageConverter`s (Jackson for JSON) and written to the response body.
**How it works internally:** `RequestMappingHandlerMapping` scans controller beans for mapping annotations at startup and builds a registry of (path, method, produces, consumes, params, headers) -> handler method. Per request, `DispatcherServlet` finds the handler, `HandlerMethodArgumentResolver`s build each parameter (from path, query, body...), the method runs, and `HandlerMethodReturnValueHandler`s write the result.
**Real-time usage:**
```java
@RestController
@RequestMapping(path = "/api/v1/orders", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping("/{orderId}")
    public OrderResponse get(@PathVariable long orderId) {
        return orderService.get(orderId);
    }

    @GetMapping
    public Page<OrderSummary> search(@RequestParam(required = false) OrderStatus status,
                                     @RequestParam(defaultValue = "0") int page,
                                     @RequestParam(defaultValue = "20") @Max(100) int size) {
        return orderService.search(status, PageRequest.of(page, size));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request,
                                                @RequestHeader("Idempotency-Key") String idempotencyKey,
                                                UriComponentsBuilder uri) {
        OrderResponse created = orderService.create(request, idempotencyKey);
        return ResponseEntity.created(uri.path("/api/v1/orders/{id}").build(created.id())).body(created);
    }

    @PatchMapping("/{orderId}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable long orderId) { orderService.cancel(orderId); }
}
```
**Pitfalls / Production notes:**
- Controllers should be thin: validate, translate DTOs, delegate. No transactions or business logic here.
- Never return JPA entities: lazy-loading exceptions, infinite recursion, leaking internal fields. Return DTOs/records.
- Always cap page sizes (`@Max(100)` with `@Validated` on the controller, or `spring.data.web.pageable.max-page-size`).

### @RequestMapping and the method shortcuts
**What:** `@RequestMapping(path, method, params, headers, consumes, produces)`; `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping` are composed shortcuts with the method fixed.
**HTTP semantics to remember:**

| Verb | Use | Idempotent | Typical status |
|---|---|---|---|
| GET | Read | Yes | 200 |
| POST | Create / command | No (make it idempotent with a key) | 201 + Location / 202 |
| PUT | Full replace | Yes | 200 / 204 |
| PATCH | Partial update | Not necessarily | 200 / 204 |
| DELETE | Remove | Yes | 204 |

**Pitfall:** `produces`/`consumes` mismatches give 406/415 -- these are client errors, not bugs; make sure error responses still have a JSON body.

### @PathVariable / @RequestParam / @RequestHeader / @CookieValue
**What:** Bind parts of the request to parameters. Conversion is automatic (`long`, `UUID`, enums, `LocalDate` with `@DateTimeFormat(iso = ISO.DATE)`).
**Key attributes:** `name`/`value`, `required` (default `true`), `defaultValue` (implies not required).
**Pitfalls:**
- Since Spring 6.1, parameter names require compiling with `-parameters` (Boot's Maven/Gradle plugins do this) or explicit names: `@PathVariable("id")`.
- `@RequestParam List<Long> ids` accepts `?ids=1,2,3` or repeated params -- cap the size to avoid huge `IN` queries.
- Treat headers as untrusted input like everything else (a client can send any `X-User-Id`).

### @RequestBody
**What:** Deserialize the body with a message converter (Jackson). Combine with `@Valid` for validation.
**Pitfalls:** Unknown JSON fields fail or are ignored depending on Jackson config (`spring.jackson.deserialization.fail-on-unknown-properties`, default false in Boot). Bound DTOs must not be entities -- mass assignment risk (client sets `role=ADMIN`).

### @RequestPart (multipart)
```java
@PostMapping(path = "/{orderId}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public DocumentRef upload(@PathVariable long orderId,
                          @RequestPart("file") MultipartFile file,
                          @RequestPart("meta") @Valid DocumentMeta meta) { ... }
```
Set `spring.servlet.multipart.max-file-size` / `max-request-size`; stream large files to object storage instead of holding them in memory.

### @ModelAttribute
Binds query/form parameters onto an object -- great for complex search filters: `public Page<OrderSummary> search(@Valid @ModelAttribute OrderFilter filter, Pageable pageable)`.

### @ResponseStatus
On a method: fixed success status (`CREATED`, `NO_CONTENT`). On an exception class: status when that exception escapes (see Chapter 8).

### @CrossOrigin
Per-controller CORS. In real systems configure CORS **centrally** (`WebMvcConfigurer.addCorsMappings` or Spring Security `cors()`), never `@CrossOrigin(origins = "*")` together with credentials.

### @InitBinder
Per-controller binding customisation, e.g. trimming strings or disallowing fields: `binder.setDisallowedFields("id", "role")`.

### @HttpExchange / @GetExchange / @PostExchange (Spring 6 HTTP interfaces)
**Package:** `org.springframework.web.service.annotation`
**What:** Declarative HTTP clients -- like Feign, but built into Spring and backed by `RestClient` or `WebClient`.
```java
@HttpExchange("/api/v1/inventory")
public interface InventoryClient {
    @GetExchange("/{sku}")
    StockLevel stock(@PathVariable String sku);

    @PostExchange("/reservations")
    ReservationId reserve(@RequestBody ReserveRequest request);
}

@Bean
InventoryClient inventoryClient(RestClient.Builder builder) {
    RestClient client = builder.baseUrl("http://inventory-service").build();
    return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client)).build()
                                  .createClient(InventoryClient.class);
}
```
**Production note:** configure connect/read timeouts on the underlying client -- defaults may wait far too long.

## 6.2 Interview Questions

**Q1. `@Controller` vs `@RestController`?** `@RestController` adds `@ResponseBody` to every method, so return values become the response body instead of view names.

**Q2. `@PathVariable` vs `@RequestParam`?** Path variables identify a resource (`/orders/42`); request params filter, sort or paginate (`?status=PAID`).

**Q3. How do you make POST idempotent?** Client sends an `Idempotency-Key` header; the server stores key + result with a unique constraint and returns the stored result on retries.

**Q4. Why not return entities from controllers?** Lazy loading outside the transaction, cyclic references, exposing internal fields, and coupling the API contract to the schema.

---

# Chapter 7: Bean Validation Annotations (jakarta.validation)

## 7.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Valid` | Trigger validation (and cascade into nested objects) | "Check this object" |
| `@Validated` | Spring: enable method validation / choose groups | "Check method parameters" |
| `@NotNull` / `@NotEmpty` / `@NotBlank` | Presence checks | "Null / empty / whitespace" |
| `@Size(min, max)` | Length of String/collection | "How long" |
| `@Min` / `@Max` / `@Positive` / `@DecimalMin` / `@Digits` | Numeric range / precision | "How much" |
| `@Email` / `@Pattern` | Format | "What shape" |
| `@Past` / `@Future` / `@PastOrPresent` / `@FutureOrPresent` | Temporal | "When" |
| `@AssertTrue` | Custom boolean rule method | "Quick cross-field rule" |
| `@Constraint` | Define your own constraint | "Business rule as annotation" |

### The presence trio (remember this table)

| Value | `@NotNull` | `@NotEmpty` | `@NotBlank` |
|---|---|---|---|
| `null` | fail | fail | fail |
| `""` | pass | fail | fail |
| `"   "` | pass | pass | fail |
| `"abc"` | pass | pass | pass |
| Applies to | any type | String, Collection, Map, array | CharSequence only |

### @Valid vs @Validated
**Packages:** `jakarta.validation.Valid` / `org.springframework.validation.annotation.Validated`
**What:** `@Valid` (standard) validates the annotated object and **cascades** into nested fields/elements also marked `@Valid`. `@Validated` (Spring) on a **class** enables *method validation* (constraints on parameters and return values of any Spring bean, via a proxy) and supports **validation groups**.
**How it works internally:** For `@RequestBody @Valid`, MVC's argument resolver calls the validator and throws `MethodArgumentNotValidException`. For `@Validated` beans, `MethodValidationPostProcessor` wraps the bean in a proxy that validates arguments before invoking -- failures throw `ConstraintViolationException` (and in Spring 6.1+ MVC controllers may raise `HandlerMethodValidationException`).
**Real-time usage:**
```java
public record CreateOrderRequest(
        @NotBlank String customerId,
        @NotEmpty @Size(max = 50) List<@Valid OrderLine> lines,      // validate each element
        @Valid @NotNull Address shippingAddress,                      // cascade into nested object
        @Pattern(regexp = "^[A-Z]{3}$") String currency) { }

public record OrderLine(@NotBlank String sku,
                        @Positive @Max(1000) int quantity,
                        @DecimalMin(value = "0.00", inclusive = false) @Digits(integer = 10, fraction = 2) BigDecimal unitPrice) { }

@Service
@Validated
public class RefundService {
    public Refund refund(@NotNull Long orderId, @Positive BigDecimal amount) { ... } // validated by proxy
}
```
**Pitfalls:**
- Forgetting `@Valid` on a nested field or on collection elements -> nested constraints are silently ignored.
- Method validation works only through the proxy (no self-invocation) -- same rule as `@Transactional`.
- Validation is for **input shape**; business invariants (stock available, credit limit) belong in the domain/service and may need the database.

### Validation groups
```java
public interface OnCreate {}  public interface OnUpdate {}

public record ProductDto(@Null(groups = OnCreate.class) @NotNull(groups = OnUpdate.class) Long id,
                         @NotBlank(groups = {OnCreate.class, OnUpdate.class}) String name) { }

@PostMapping  public ProductDto create(@Validated(OnCreate.class) @RequestBody ProductDto dto) { ... }
@PutMapping("/{id}") public ProductDto update(@Validated(OnUpdate.class) @RequestBody ProductDto dto) { ... }
```
Groups are powerful but get confusing fast; separate request records per use case (`CreateProductRequest`, `UpdateProductRequest`) are often clearer.

### Custom constraint with @Constraint
```java
@Documented
@Constraint(validatedBy = SupportedCurrencyValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface SupportedCurrency {
    String message() default "currency {validatedValue} is not supported";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

@Component   // Spring injects dependencies into validators
public class SupportedCurrencyValidator implements ConstraintValidator<SupportedCurrency, String> {
    private final CurrencyRegistry registry;
    public SupportedCurrencyValidator(CurrencyRegistry registry) { this.registry = registry; }
    @Override public boolean isValid(String value, ConstraintValidatorContext ctx) {
        return value == null || registry.isSupported(value);   // null handled by @NotNull separately
    }
}
```
`message`, `groups`, `payload` are **mandatory** attributes of every constraint. Return `true` for `null` so the constraint composes with `@NotNull`.

### Class-level (cross-field) constraint
For rules like "endDate after startDate", put a custom constraint on the **type** and validate the whole object, or use `@AssertTrue` on a method: `@AssertTrue(message = "end must be after start") boolean isRangeValid() { return end.isAfter(start); }`.

## 7.2 Interview Questions

**Q1. `@NotNull` vs `@NotEmpty` vs `@NotBlank`?** See the trio table: null / null+empty / null+empty+whitespace.

**Q2. `@Valid` vs `@Validated`?** `@Valid` is standard and cascades; `@Validated` is Spring, enables method-level validation on beans and supports groups.

**Q3. Why are my nested object constraints not checked?** Missing `@Valid` on the nested field or on the collection element type (`List<@Valid Item>`).

**Q4. Which exception for an invalid `@RequestBody`?** `MethodArgumentNotValidException` (400). For method validation on services: `ConstraintViolationException`.

---

# Chapter 8: Exception Handling Annotations

## 8.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@ExceptionHandler` | Method that handles an exception type | "Catch block for the web layer" |
| `@ControllerAdvice` / `@RestControllerAdvice` | Global handlers for all controllers | "One place for all errors" |
| `@ResponseStatus` (on exception class) | Default status for an exception | "This error means 404" |

### @RestControllerAdvice + @ExceptionHandler with ProblemDetail
**Packages:** `org.springframework.web.bind.annotation`
**What:** `@RestControllerAdvice` (= `@ControllerAdvice` + `@ResponseBody`) declares global `@ExceptionHandler` methods. Spring 6 / Boot 3 supports RFC 9457 `ProblemDetail` responses (`application/problem+json`).
**How it works internally:** `ExceptionHandlerExceptionResolver` looks for a matching `@ExceptionHandler` first in the throwing controller, then in advice beans (ordered by `@Order`), choosing the closest exception type in the hierarchy.
**Real-time usage:**
```java
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    public ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setType(URI.create("https://api.acme.com/errors/order-not-found"));
        pd.setProperty("orderId", ex.getOrderId());
        return pd;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validation(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setTitle("Validation failed");
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
                .map(e -> Map.of("field", e.getField(), "message", String.valueOf(e.getDefaultMessage())))
                .toList());
        return pd;
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ProblemDetail conflict(OptimisticLockingFailureException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Resource was modified concurrently, retry");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail unexpected(Exception ex) {
        log.error("Unhandled error", ex);                         // log full stack once, here
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
    }
}
```
**Pitfalls / Production notes:**
- Never return stack traces or SQL messages to clients (information leakage). Log with a correlation/trace ID and return that ID.
- Exceptions thrown in **filters** (e.g. Spring Security) happen before `DispatcherServlet` and are not handled by `@ControllerAdvice` -- configure `AuthenticationEntryPoint`/`AccessDeniedHandler` separately.
- Enable `spring.mvc.problemdetails.enabled=true` (or extend `ResponseEntityExceptionHandler`) so built-in MVC exceptions also produce `ProblemDetail`.
- Use `@RestControllerAdvice(basePackages = "com.acme.api.public")` when internal and public APIs need different error formats.

### @ResponseStatus on exception classes
```java
@ResponseStatus(HttpStatus.NOT_FOUND)
public class OrderNotFoundException extends RuntimeException { ... }
```
Simple, but it couples domain exceptions to HTTP. In layered architectures keep domain exceptions HTTP-free and map them in the advice.

## 8.2 Interview Questions

**Q1. Local vs global `@ExceptionHandler` -- which wins?** The one in the throwing controller wins over advice classes; among advices, `@Order` decides.

**Q2. Why are Spring Security errors not handled by my `@ControllerAdvice`?** They occur in the filter chain before the dispatcher.

**Q3. What is `ProblemDetail`?** Spring 6's representation of RFC 9457 problem details: `type`, `title`, `status`, `detail`, `instance` + custom properties -- a standard error contract.

---

# Chapter 9: JPA and Hibernate Mapping Annotations

## 9.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Entity` / `@Table` | Class maps to a table | "This is a row" |
| `@Id` / `@GeneratedValue` / `@SequenceGenerator` | Primary key and how it is generated | "Who am I" |
| `@Column` | Column details | "Name, length, nullable" |
| `@Transient` | Not persisted | "Calculated only" |
| `@Enumerated(STRING)` | Store enum by name | "Never ORDINAL" |
| `@Embeddable` / `@Embedded` | Value object inside an entity | "Address inside Customer" |
| `@Version` | Optimistic locking | "Lost-update guard" |
| `@ManyToOne` / `@OneToMany` / `@OneToOne` / `@ManyToMany` | Relationships | "How rows connect" |
| `@JoinColumn` / `@JoinTable` | FK / link table details | "Which column connects" |
| `@MappedSuperclass` / `@Inheritance` | Inheritance strategies | "Shared fields / class hierarchy" |
| `@Convert` / `@Converter` | Custom type mapping | "Money <-> BIGINT" |
| `@CreationTimestamp` / `@UpdateTimestamp` | Hibernate timestamps | "When" |
| `@CreatedDate` / `@LastModifiedBy` + `@EntityListeners` | Spring Data auditing | "When and who" |
| `@NaturalId`, `@BatchSize`, `@Formula`, `@SQLRestriction` | Hibernate extras | "Power tools" |

### @Entity, @Table, @Id, @GeneratedValue, @Column
**Package:** `jakarta.persistence`
**What:** Map a class to a table, its identifier and columns.
**How it works internally:** At bootstrap Hibernate builds a metamodel from these annotations; at runtime the persistence context (first-level cache) tracks managed entities, snapshots their state and at flush generates SQL for the differences (**dirty checking**).
**Real-time usage:**
```java
@Entity
@Table(name = "orders",
       indexes = @Index(name = "ix_orders_customer_created", columnList = "customer_id, created_at"),
       uniqueConstraints = @UniqueConstraint(name = "uk_orders_number", columnNames = "order_number"))
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
    private Long id;

    @Column(name = "order_number", nullable = false, length = 32, updatable = false)
    private String orderNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal total;

    @Version
    private long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();

    @Transient
    private boolean discountApplied;     // not stored

    protected Order() { }                // JPA needs a no-arg constructor

    public void addLine(OrderLine line) { lines.add(line); line.setOrder(this); }   // keep both sides in sync
}
```
**Generation strategy -- remember this:**

| Strategy | How | Batch inserts | Use |
|---|---|---|---|
| `IDENTITY` | DB auto-increment; ID known only after INSERT | **Disabled** by Hibernate | MySQL simple apps |
| `SEQUENCE` (+ `allocationSize`) | Pre-fetch IDs in blocks | Works | PostgreSQL/Oracle, high-volume inserts |
| `UUID` (`GenerationType.UUID`, JPA 3.1) | Generated in app | Works | Distributed IDs; prefer time-ordered UUIDs for index locality |
| `TABLE` | Emulated with a table | Slow | Avoid |

**Pitfalls:**
- `allocationSize` must match the sequence `INCREMENT BY`, otherwise IDs collide or jump.
- `@Column(nullable=false, length=...)` only affects generated DDL; real constraints live in your migration scripts (Flyway/Liquibase). Use `spring.jpa.hibernate.ddl-auto=validate` in production.

### @Enumerated
**Rule:** always `EnumType.STRING`. `ORDINAL` (the default!) stores positions; inserting a new constant in the middle silently re-maps every existing row -- a data-corruption incident waiting to happen.

### @Embeddable / @Embedded / @AttributeOverride
```java
@Embeddable
public record Address(String street, String city, String postalCode, String country) { }  // records supported (Hibernate 6.2+)

@Embedded
@AttributeOverride(name = "city", column = @Column(name = "ship_city"))
private Address shippingAddress;
```
Value objects (Money, Address, DateRange) without their own table -- richer domain model, same row.

### @Version (optimistic locking)
**What:** Hibernate adds `WHERE version = ?` to every UPDATE and increments it. If another transaction changed the row, 0 rows update -> `OptimisticLockException` (Spring: `ObjectOptimisticLockingFailureException`).
**Real use:** inventory, wallet balances, order status transitions under concurrent requests. Map the exception to HTTP 409 or retry the whole transaction (Spring Retry / Resilience4j).
**Pitfall:** retry the **transaction**, not the save call inside it -- the persistence context holds stale state.

### Relationships: @ManyToOne, @OneToMany, @OneToOne, @ManyToMany
**Defaults to memorise:**

| Annotation | Default fetch | Recommended |
|---|---|---|
| `@ManyToOne` | EAGER | Set `LAZY` |
| `@OneToOne` | EAGER | Set `LAZY` (+ `@MapsId` for shared PK) |
| `@OneToMany` | LAZY | Keep LAZY |
| `@ManyToMany` | LAZY | Keep LAZY; prefer an explicit join entity |

**Key attributes:** `mappedBy` (inverse side, no FK owned), `cascade`, `orphanRemoval`, `fetch`, `optional`.
**Pitfalls:**
- EAGER `@ManyToOne` on lists of entities causes **N+1 queries**. Make everything LAZY and fetch what each use case needs with `JOIN FETCH` or `@EntityGraph` (Chapter 10).
- `cascade = ALL` on `@ManyToOne` (child -> parent) can delete parents. Cascade only from aggregate root to children.
- Replacing a collection with `orphanRemoval = true` (`order.setLines(newList)`) throws "A collection with cascade=all-delete-orphan was no longer referenced" -- mutate the existing collection (`clear()` + `addAll`).
- `@ManyToMany` with `List` deletes and reinserts all link rows on change; use `Set` or a join entity with its own columns (quantity, createdAt).
- Bidirectional relationships: always update both sides (helper methods like `addLine`).

### @MappedSuperclass and @Inheritance
- `@MappedSuperclass`: shared columns (`id`, `createdAt`, `version`) in a base class, no table for the base -- the common, simple choice.
- `@Inheritance(strategy = SINGLE_TABLE | JOINED | TABLE_PER_CLASS)`: real polymorphic entities. `SINGLE_TABLE` (+ `@DiscriminatorColumn`) is fastest; `JOINED` is normalised but joins on every read.

### @Convert / @Converter
```java
@Converter(autoApply = true)
public class MoneyConverter implements AttributeConverter<Money, Long> {   // store minor units
    public Long convertToDatabaseColumn(Money m) { return m == null ? null : m.minorUnits(); }
    public Money convertToEntityAttribute(Long v) { return v == null ? null : Money.ofMinor(v); }
}
```
Use for value types, encrypted columns (with care: you cannot query by them), JSON columns.

### Timestamps and auditing
| Option | Annotations | Fills |
|---|---|---|
| Hibernate | `@CreationTimestamp`, `@UpdateTimestamp` | Timestamps |
| Spring Data JPA auditing | `@CreatedDate`, `@LastModifiedDate`, `@CreatedBy`, `@LastModifiedBy` + `@EntityListeners(AuditingEntityListener.class)` + `@EnableJpaAuditing` + an `AuditorAware<String>` bean | Timestamps **and** user |

```java
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class Auditable {
    @CreatedDate @Column(updatable = false) private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    @CreatedBy @Column(updatable = false) private String createdBy;
}
```
Store `Instant` (UTC). Use `TIMESTAMP WITH TIME ZONE` / UTC session time zone (`spring.jpa.properties.hibernate.jdbc.time_zone=UTC`).

### Hibernate power tools
| Annotation | Purpose | Note |
|---|---|---|
| `@NaturalId` | Business key (`orderNumber`, `email`) with cached lookup | Great for `equals`/`hashCode` |
| `@BatchSize(size = 50)` | Load lazy collections for many parents in one `IN` query | Cheap N+1 mitigation; or global `hibernate.default_batch_fetch_size` |
| `@Formula("(select count(*) from order_line l where l.order_id = id)")` | Read-only computed column | Runs on every load |
| `@SQLRestriction("deleted = false")` | Filter rows (soft delete) | Hibernate 6.3+, replaces deprecated `@Where` |
| `@DynamicUpdate` | UPDATE only changed columns | Useful for wide tables |
| `@Immutable` | Read-only entity (views) | Skips dirty checking |

## 9.2 Interview Questions

**Q1. Why is `IDENTITY` bad for batch inserts?** Hibernate must execute each INSERT immediately to learn the ID, so JDBC batching is disabled.

**Q2. Default fetch type of `@ManyToOne`?** EAGER -- set it to LAZY.

**Q3. What does `@Version` do?** Optimistic locking: version check in the UPDATE's WHERE clause; concurrent modification throws an optimistic-lock exception.

**Q4. `@Enumerated(ORDINAL)` risk?** Reordering or inserting enum constants corrupts the meaning of stored data.

**Q5. `mappedBy` meaning?** Marks the inverse side; the other side owns the foreign key and is the one Hibernate uses to write it.

---

# Chapter 10: Spring Data Repository Annotations

## 10.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Query` | Custom JPQL/native query | "Write the SQL yourself" |
| `@Param` | Named parameter binding | ":status" |
| `@Modifying` | UPDATE/DELETE query | "Changes rows, not entities" |
| `@EntityGraph` | Fetch associations in the same query | "N+1 killer" |
| `@Lock` | Pessimistic/optimistic lock mode | "SELECT ... FOR UPDATE" |
| `@QueryHints` | JPA hints (fetch size, timeout, read-only) | "Tuning knobs" |
| `@EnableJpaRepositories` | Configure repository scanning | "Where are the repos" (auto in Boot) |

### @Query / @Param
```java
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Derived query: method name parsed into JPQL
    List<Order> findTop10ByCustomerIdAndStatusOrderByCreatedAtDesc(long customerId, OrderStatus status);

    // JPQL with constructor projection -> no entity loading, no dirty checking
    @Query("""
           select new com.acme.order.OrderSummary(o.id, o.orderNumber, o.status, o.total)
           from Order o where o.customer.id = :customerId and o.createdAt >= :from
           """)
    Page<OrderSummary> findSummaries(@Param("customerId") long customerId,
                                     @Param("from") Instant from, Pageable pageable);

    // Native query for DB-specific features; countQuery needed for pagination
    @Query(value = "select * from orders where status = :status for update skip locked limit :n",
           nativeQuery = true)
    List<Order> claimBatch(@Param("status") String status, @Param("n") int n);
}
```
**Pitfalls:** `JOIN FETCH` + `Pageable` on collections = Hibernate paginates **in memory** (warning HHH90003004) -> fetch IDs page first, then fetch entities by IDs. Native queries bypass entity mappings and are not portable.

### @Modifying
```java
@Modifying(clearAutomatically = true, flushAutomatically = true)
@Query("update Order o set o.status = :to where o.status = :from and o.createdAt < :before")
int expire(@Param("from") OrderStatus from, @Param("to") OrderStatus to, @Param("before") Instant before);
```
Bulk updates skip the persistence context, `@Version` increments, entity listeners and cascades. `clearAutomatically` prevents reading stale managed entities afterwards. Requires a transaction.

### @EntityGraph
```java
@EntityGraph(attributePaths = {"lines", "customer"})
Optional<Order> findWithLinesById(Long id);       // one query with joins instead of 1 + N
```
Use per use case; do not make associations EAGER globally.

### @Lock and @QueryHints
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)                                    // SELECT ... FOR UPDATE
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
Optional<Wallet> findForUpdateById(Long id);

@QueryHints({ @QueryHint(name = org.hibernate.jpa.HibernateHints.HINT_FETCH_SIZE, value = "500"),
              @QueryHint(name = org.hibernate.jpa.HibernateHints.HINT_READ_ONLY, value = "true") })
@Query("select o from Order o where o.createdAt < :before")
Stream<Order> streamOld(@Param("before") Instant before);   // consume inside @Transactional(readOnly = true), close the stream
```
**Choose:** optimistic (`@Version`) for low contention, pessimistic (`@Lock`) for hot rows where retries would be frequent (wallet debits, seat booking). Always set a lock timeout.

## 10.2 Interview Questions

**Q1. Why `@Modifying`?** Tells Spring Data the query is an UPDATE/DELETE so it uses `executeUpdate()`; combine with a transaction and usually `clearAutomatically`.

**Q2. How do you fix N+1?** `JOIN FETCH`, `@EntityGraph`, `@BatchSize`/default batch fetch size, or DTO projections.

**Q3. Pessimistic vs optimistic locking?** Pessimistic locks the row in the DB (`FOR UPDATE`), blocking others; optimistic detects conflicts at commit with a version column and fails one transaction.

---

# Chapter 11: Transaction Annotations

## 11.1 At a Glance

| Annotation / attribute | Purpose | Remember it as |
|---|---|---|
| `@Transactional` | Run method in a transaction (via proxy) | "All or nothing" |
| `propagation` | What to do if a transaction already exists | "Join, new, or refuse" |
| `isolation` | Visibility of concurrent changes | "What can I see" |
| `readOnly` | Hint: no writes | "Faster reads" |
| `timeout` | Max seconds | "Don't hold locks forever" |
| `rollbackFor` / `noRollbackFor` | Which exceptions roll back | "Checked exceptions don't, by default" |
| `@TransactionalEventListener` | Run listener at a transaction phase | "After commit, then notify" |
| `@EnableTransactionManagement` | Enable proxies (auto in Boot) | "Switch" |

### @Transactional
**Package:** `org.springframework.transaction.annotation` (prefer over `jakarta.transaction.Transactional`) | **Target:** TYPE, METHOD
**What:** Declarative transaction demarcation.
**How it works internally:**
```
caller -> [proxy: TransactionInterceptor] -> target method
            1. PlatformTransactionManager.getTransaction(definition)  -> binds a Connection/EntityManager to the thread (ThreadLocal)
            2. invoke target
            3. RuntimeException/Error -> rollback ; otherwise -> commit (flush first)
```
**Real-time usage:**
```java
@Service
@Transactional(readOnly = true)                  // default for the class: reads
@RequiredArgsConstructor
public class OrderService {

    public OrderResponse get(long id) { ... }    // read-only transaction

    @Transactional(timeout = 5, rollbackFor = PaymentDeclinedException.class)  // write method overrides
    public OrderResponse place(CreateOrderRequest req) {
        Order order = orderRepository.save(Order.from(req));
        inventoryService.reserve(order);          // same transaction (REQUIRED)
        events.publishEvent(new OrderPlaced(order.getId()));   // delivered after commit (see below)
        return mapper.toResponse(order);
    }
}
```

**Propagation -- memorise with real uses:**

| Propagation | Behaviour | Real use |
|---|---|---|
| `REQUIRED` (default) | Join existing or create new | 95% of service methods |
| `REQUIRES_NEW` | Suspend current, start a new independent one | Audit/outbox log that must persist even if the caller rolls back |
| `NESTED` | Savepoint within the current (JDBC only) | Partial rollback of a step in a batch |
| `SUPPORTS` | Join if exists, else run without | Rare read helpers |
| `MANDATORY` | Must be called inside one, else exception | Guard repository-like methods |
| `NOT_SUPPORTED` | Suspend; run without transaction | Long non-transactional work |
| `NEVER` | Exception if a transaction exists | Guard against calling remote APIs inside a transaction |

**Isolation:** `READ_COMMITTED` (default in PostgreSQL/Oracle/SQL Server), `REPEATABLE_READ` (MySQL InnoDB default), `SERIALIZABLE`. Use `DEFAULT` unless you have a specific anomaly to prevent; prefer explicit locking (`@Version`, `@Lock`) over raising isolation globally.

**readOnly = true:** Hibernate skips dirty checking and snapshots (less memory/CPU); with routing data sources it can send reads to a replica; some drivers set the connection read-only.

**Pitfalls / Production notes (the famous ones):**
1. **Self-invocation:** `this.place()` from another method of the same bean bypasses the proxy -> no transaction. Move the method to another bean or restructure.
2. **Non-public methods:** proxies only intercept public (Spring 6 also protected/package for CGLIB, but keep them public).
3. **Checked exceptions commit by default.** Add `rollbackFor = Exception.class` or use unchecked exceptions.
4. **Catching the exception inside** the transactional method means no rollback -- and catching it in the caller after an inner `REQUIRED` method marked the transaction rollback-only gives `UnexpectedRollbackException`.
5. **Remote calls inside transactions** hold a DB connection while waiting on the network -> pool exhaustion under load. Call external services before/after, or use the outbox pattern.
6. **REQUIRES_NEW needs a second connection** while the first is held -> with a small pool and many threads, a pool-wide deadlock.
7. `@Transactional` on a `private` method or on a class not managed by Spring does nothing -- no error, no transaction.

### @TransactionalEventListener
```java
@Component
@RequiredArgsConstructor
public class OrderPlacedListener {
    private final KafkaTemplate<String, OrderPlacedEvent> kafka;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)     // default phase
    public void on(OrderPlaced event) {
        kafka.send("order-placed", String.valueOf(event.orderId()), OrderPlacedEvent.from(event));
    }
}
```
Phases: `BEFORE_COMMIT`, `AFTER_COMMIT`, `AFTER_ROLLBACK`, `AFTER_COMPLETION`. Guarantees you never announce an order that was rolled back.
**Pitfall:** if the app crashes between commit and send, the event is lost -> for guaranteed delivery use the **transactional outbox** (write the event row in the same transaction, relay it asynchronously). Inside `AFTER_COMMIT` the transaction is finished; DB writes there need `REQUIRES_NEW`.

## 11.2 Interview Questions

**Q1. How does `@Transactional` work?** A proxy around the bean starts/joins a transaction via the `PlatformTransactionManager`, binds resources to the thread, invokes the method, and commits or rolls back.

**Q2. Why didn't my transaction roll back?** Checked exception, exception swallowed, self-invocation, non-public method, or the bean is not a Spring proxy.

**Q3. When use `REQUIRES_NEW`?** For work that must commit independently of the caller (audit logs, failure records), knowing it uses an extra connection.

**Q4. Why not call external APIs inside a transaction?** It holds DB connections and locks for network latency, can't be rolled back, and causes pool exhaustion under load.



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


# Chapter 21: Lombok - Boilerplate Annotations

> **Why this chapter exists:** Almost every Spring Boot codebase you join uses Lombok. Used well, it removes hundreds of lines of noise. Used carelessly (especially on JPA entities), it causes `StackOverflowError`, broken `HashSet` lookups and accidental lazy-loading storms. A senior engineer knows exactly what each Lombok annotation generates.

## 21.1 How Lombok Works (and Why It Is Different)

Lombok is an **annotation processor** (JSR 269) that runs inside `javac`. Normal annotation processors can only *generate new files*. Lombok goes further: it reaches into the compiler's internal **Abstract Syntax Tree (AST)** and *modifies the class being compiled* - adding methods, constructors and fields before bytecode is written.

```
  Order.java  --->  javac parser  --->  AST  --->  Lombok processor  --->  modified AST  --->  Order.class
  (@Getter)                                      (inserts getId(),                         (getId() is real
                                                  getStatus() nodes)                        bytecode)
```

Key consequences:

- Almost all Lombok annotations have `@Retention(RetentionPolicy.SOURCE)`. They are **gone** from the `.class` file. Reflection cannot see `@Getter` at runtime - it sees only the generated `getX()` methods.
- Lombok is a **compile-time-only** dependency (`<scope>provided</scope>` in Maven, `compileOnly` + `annotationProcessor` in Gradle). Nothing Lombok-related ships in your JAR.
- Your IDE needs the Lombok plugin (built into IntelliJ since 2020.3) or it will show "method not found" errors.
- Because Lombok uses internal `javac` APIs, every new JDK release needs a compatible Lombok version. Upgrading to a new JDK? Upgrade Lombok first.
- Use `delombok` (Maven/Gradle plugin) to see the exact generated code - very useful when debugging.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Getter` / `@Setter` | Generate accessors | "the basics" |
| `@RequiredArgsConstructor` | Constructor for `final` + `@NonNull` fields | "Spring DI constructor" |
| `@AllArgsConstructor` / `@NoArgsConstructor` | All-field / empty constructor | "JPA + framework constructors" |
| `@Data` | Getter + Setter + RequiredArgs + ToString + EqualsAndHashCode | "DTO only, never entity" |
| `@Value` | Immutable class (all `private final`, class `final`) | "Lombok record" |
| `@Builder` | Fluent builder pattern | "many optional fields" |
| `@EqualsAndHashCode` | Generate equals/hashCode | "control identity" |
| `@ToString` | Generate toString | "exclude lazy + cyclic fields" |
| `@Slf4j` | Inject `log` field | "free logger" |
| `@SneakyThrows` | Throw checked exceptions without declaring | "use rarely" |
| `@With` | Copy-with-one-field-changed method | "immutable setter" |
| `@NonNull` | Generated null check | "fail fast on null" |

## 21.2 Accessors and Constructors

### @Getter / @Setter
**Package:** `lombok.Getter`, `lombok.Setter`
**What:** Generate `getX()` / `isX()` (for `boolean`) and `setX(..)` methods, on a field or on the whole class.
**How it works:** Lombok inserts public methods into the AST. `AccessLevel` controls visibility; `AccessLevel.NONE` suppresses generation for one field.
**Real-time usage:**

```java
@Getter
@Setter
@Entity
public class Customer {
    @Id @GeneratedValue
    @Setter(AccessLevel.NONE)        // id is managed by JPA, no public setter
    private Long id;

    private String email;

    @Getter(AccessLevel.PROTECTED)   // internal only
    private String passwordHash;
}
```

**Pitfalls / Production notes:**
- Class-level `@Setter` on a domain object destroys encapsulation; prefer intention-revealing methods (`customer.changeEmail(..)`) for aggregates.
- `@Getter(lazy = true)` exists for expensive cached computations on `private final` fields; it uses double-checked locking.
- A field named `isActive` of type `boolean` gets getter `isActive()` and setter `setActive()` - this confuses Jackson naming. Name it `active`.

### @RequiredArgsConstructor
**Package:** `lombok.RequiredArgsConstructor`
**What:** Generates a constructor taking every `final` field and every `@NonNull` field that is not initialized at declaration.
**How it works:** Lombok collects the "required" fields in declaration order and writes a constructor. Spring 4.3+ autowires a single constructor without `@Autowired`, so this becomes the idiomatic way to do **constructor injection**.
**Real-time usage:**

```java
@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final PaymentClient paymentClient;
    private final ApplicationEventPublisher events;

    // Lombok generates:
    // public OrderService(OrderRepository r, PaymentClient p, ApplicationEventPublisher e) {...}
}
```

**Pitfalls / Production notes:**
- `@Qualifier` on a field is **not** copied to the constructor parameter by default. Add to `lombok.config`:
  `lombok.copyableAnnotations += org.springframework.beans.factory.annotation.Qualifier`
  (the same applies to `@Value` on constructor fields).
- Forgetting `final` silently drops the dependency from the constructor -> `NullPointerException` at runtime. Make "all injected fields are final" a review rule.
- If the class also has a second constructor, Spring cannot pick one automatically; mark the intended one with `@Autowired`.

### @AllArgsConstructor / @NoArgsConstructor
**Package:** `lombok.AllArgsConstructor`, `lombok.NoArgsConstructor`
**What:** Constructor with every non-static field / constructor with no arguments.
**How it works:** `@NoArgsConstructor(force = true)` initializes `final` fields to `0`/`null`/`false`. Both accept `access = AccessLevel.X`.
**Real-time usage:**

```java
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED) // JPA needs it; app code should not use it
@AllArgsConstructor(access = AccessLevel.PRIVATE)  // used only by @Builder
@Builder
public class Product {
    @Id @GeneratedValue private Long id;
    private String sku;
    private BigDecimal price;
}
```

**Pitfalls / Production notes:**
- JPA requires a no-arg constructor that is `public` or `protected`. `protected` keeps it hidden from application code.
- `@AllArgsConstructor` parameter order follows field order. Reordering fields silently swaps two `String` arguments at every call site. Prefer `@Builder` for more than 3-4 fields.

## 21.3 The Composite Annotations

### @Data
**Package:** `lombok.Data`
**What:** Shortcut for `@Getter` + `@Setter` + `@RequiredArgsConstructor` + `@ToString` + `@EqualsAndHashCode`.
**How it works:** All fields participate in `equals`, `hashCode` and `toString`.
**Real-time usage (correct place - a mutable DTO / form object):**

```java
@Data
public class OrderSearchCriteria {
    private String customerId;
    private OrderStatus status;
    private LocalDate from;
    private LocalDate to;
}
```

**Why NOT on JPA entities:**

```java
@Data   // DANGER
@Entity
public class Order {
    @Id @GeneratedValue private Long id;
    @OneToMany(mappedBy = "order") private List<OrderLine> lines;
}

@Data   // DANGER
@Entity
public class OrderLine {
    @Id @GeneratedValue private Long id;
    @ManyToOne(fetch = FetchType.LAZY) private Order order;
}
```

1. **StackOverflowError:** `Order.toString()` prints `lines` -> each `OrderLine.toString()` prints `order` -> infinite recursion. Same for `hashCode()`.
2. **Lazy loading triggered by logging:** `log.debug("{}", order)` initializes the `lines` collection -> extra SQL, or `LazyInitializationException` outside a transaction.
3. **Broken Set membership:** `hashCode()` uses `id`, which is `null` before `persist` and set after. An entity put in a `HashSet` before save cannot be found after save.
4. **Mutable `equals` fields:** any setter call changes the hash code.

**Pitfalls / Production notes:**
- For entities use `@Getter`, selective `@Setter`, `@NoArgsConstructor(access = PROTECTED)` and hand-written or explicitly-included `equals/hashCode`.
- `@Data` on a class with `extends` does not call `super.equals` (a warning is emitted) - see `callSuper` below.

### @Value
**Package:** `lombok.Value`
**What:** Immutable value class: all fields `private final`, class `final`, getters, all-args constructor, `equals/hashCode`, `toString`. No setters.
**How it works:** Equivalent to `@Getter @FieldDefaults(makeFinal = true, level = PRIVATE) @AllArgsConstructor @ToString @EqualsAndHashCode` plus `final` class.
**Real-time usage:**

```java
@Value
public class Money {
    BigDecimal amount;
    Currency currency;

    public Money add(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("currency mismatch");
        return new Money(amount.add(other.amount), currency);
    }
}
```

**Pitfalls / Production notes:**
- Name clash with Spring's `org.springframework.beans.factory.annotation.Value`. Watch your imports - a wrong import compiles but does nothing you expect.
- On Java 17+, a `record` usually replaces `@Value` (see 21.6).

## 21.4 @Builder Family

### @Builder (+ @Builder.Default, toBuilder)
**Package:** `lombok.Builder`
**What:** Generates a static `builder()` method, a nested `XxxBuilder` class with fluent setters and `build()`.
**How it works:** On a class, Lombok generates an all-args constructor (package-private) if none exists and calls it from `build()`. `toBuilder = true` adds an instance method `toBuilder()` pre-filled with current values. `@Builder.Default` keeps a field initializer as the default when the builder does not set it. `@Singular` on a collection generates `item(x)` / `items(coll)` adders and builds an immutable collection.
**Real-time usage:**

```java
@Getter
@Builder(toBuilder = true)
public class NotificationRequest {
    private final String recipient;
    private final String template;
    @Builder.Default
    private final Channel channel = Channel.EMAIL;   // without @Builder.Default -> null!
    @Builder.Default
    private final int maxRetries = 3;
    @Singular
    private final Map<String, String> params;
}

NotificationRequest req = NotificationRequest.builder()
        .recipient("a@b.com")
        .template("order-confirmed")
        .param("orderId", "42")
        .build();

NotificationRequest sms = req.toBuilder().channel(Channel.SMS).build(); // copy + change
```

**Pitfalls / Production notes:**
- The classic bug: `private List<String> tags = new ArrayList<>();` without `@Builder.Default` is **null** when built via the builder. Lombok warns at compile time - do not ignore the warning.
- `@Builder` + JPA entity: also add `@NoArgsConstructor(access = PROTECTED)` and `@AllArgsConstructor(access = PRIVATE)`, because adding `@NoArgsConstructor` alone stops Lombok from generating the all-args constructor the builder needs.
- Jackson cannot deserialize into a builder-only class by default. Use `@Jacksonized` (`lombok.extern.jackson.Jacksonized`) together with `@Builder`.
- A builder does not enforce required fields. Validate in a custom constructor or use Bean Validation.

## 21.5 Identity, Logging and Utilities

### @EqualsAndHashCode (onlyExplicitlyIncluded, callSuper)
**Package:** `lombok.EqualsAndHashCode`
**What:** Generates `equals(Object)`, `hashCode()` and `canEqual(Object)`.
**How it works:** By default all non-static, non-transient fields are used. `onlyExplicitlyIncluded = true` uses only fields marked `@EqualsAndHashCode.Include`; `@EqualsAndHashCode.Exclude` removes a field. `callSuper = true` includes the superclass result.
**Real-time usage:**

```java
@Entity
@Getter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Employee {
    @Id @GeneratedValue private Long id;

    @EqualsAndHashCode.Include
    @NaturalId
    @Column(unique = true, nullable = false, updatable = false)
    private String employeeNumber;   // stable business key -> safe identity

    private String name;             // mutable, excluded
}

@EqualsAndHashCode(callSuper = true)
public class PremiumAccount extends Account {
    private BigDecimal creditLimit;
}
```

**Pitfalls / Production notes:**
- For entities without a natural key, the common hand-written pattern is: `equals` compares non-null `id`, `hashCode` returns `getClass().hashCode()` (constant per class), so hash does not change after persist.
- Hibernate proxies are subclasses; Lombok's generated `equals` compares `getClass()` indirectly via `canEqual`, which can fail for proxy vs real instance. Hand-write `equals` for entities if proxies are compared.
- Forgetting `callSuper = true` on subclasses: two objects with different parent fields compare equal.

### @ToString (exclude / onlyExplicitlyIncluded)
**Package:** `lombok.ToString`
**What:** Generates `toString()`.
**How it works:** `@ToString.Exclude` on a field skips it; `onlyExplicitlyIncluded = true` + `@ToString.Include` makes it opt-in. `callSuper = true` prefixes the parent's `toString`.
**Real-time usage:**

```java
@Entity
@Getter
@ToString(onlyExplicitlyIncluded = true)
public class Order {
    @ToString.Include @Id private Long id;
    @ToString.Include private OrderStatus status;

    @OneToMany(mappedBy = "order")
    private List<OrderLine> lines;     // NOT printed: no lazy load, no cycle

    private String cardToken;          // NOT printed: sensitive
}
```

**Pitfalls / Production notes:**
- Rule for entities: never print associations (`@OneToMany`, `@ManyToOne`, `@ManyToMany`). They cause lazy loading or infinite recursion.
- Never print secrets (passwords, tokens, PII). Logs are often shipped to third-party systems.

### @Slf4j
**Package:** `lombok.extern.slf4j.Slf4j`
**What:** Adds `private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(Xxx.class);`
**How it works:** Pure code generation. Siblings: `@Log4j2`, `@CommonsLog`, `@Log` (java.util.logging), `@XSlf4j`.
**Real-time usage:**

```java
@Slf4j
@Component
public class PaymentWebhookHandler {
    public void handle(WebhookEvent e) {
        log.info("Webhook received type={} id={}", e.type(), e.id()); // parameterized, no string concat
    }
}
```

**Pitfalls / Production notes:**
- Use `{}` placeholders, not concatenation - the message is not built if the level is disabled.
- Field name is `log`; change globally with `lombok.log.fieldName` in `lombok.config`.

### @SneakyThrows
**Package:** `lombok.SneakyThrows`
**What:** Lets a method throw a checked exception without declaring it in `throws`.
**How it works:** Exploits the fact that checked exceptions are a compiler-only rule; Lombok rethrows through a generic trick, so the JVM throws the original checked exception unchanged.
**Real-time usage (acceptable - exception truly impossible):**

```java
@SneakyThrows(NoSuchAlgorithmException.class)
private static MessageDigest sha256() {
    return MessageDigest.getInstance("SHA-256"); // always present on every JVM
}
```

**Pitfalls / Production notes:**
- `@Transactional` rolls back only on unchecked exceptions by default. A sneaky-thrown `IOException` is **checked**, so the transaction **commits**. This is a real production bug pattern.
- Callers cannot `catch (IOException e)` without the compiler complaining that it is never thrown. Prefer wrapping in an unchecked exception (`UncheckedIOException`).
- Keep it for lambdas and genuinely impossible exceptions only.

### @With
**Package:** `lombok.With`
**What:** Generates `withX(value)` that returns a **new** instance with one field changed (or `this` if the value is identical).
**How it works:** Calls the all-args constructor, so it needs one. Works great with `@Value`.
**Real-time usage:**

```java
@Value
@With
public class RetryPolicy {
    int maxAttempts;
    Duration backoff;
}

RetryPolicy aggressive = RetryPolicy.DEFAULT.withMaxAttempts(10);
```

**Pitfalls / Production notes:** each call allocates a new object; chaining 5 `withX` calls creates 5 objects - use `toBuilder()` for multiple changes.

### @NonNull
**Package:** `lombok.NonNull`
**What:** On a parameter or field, generates `if (x == null) throw new NullPointerException("x is marked non-null but is null");`
**How it works:** Check inserted at the start of the method/constructor (and in generated setters/constructors for fields).
**Real-time usage:**

```java
public void reserve(@NonNull String sku, int qty) { ... }
```

**Pitfalls / Production notes:**
- Not the same as `jakarta.validation.constraints.NotNull` (Bean Validation, runtime validation with error messages to the client) or `org.springframework.lang.NonNull` / JSpecify `@NonNull` (static analysis hints only).
- Exception type can be changed with `lombok.nonNull.exceptionType` in `lombok.config`.

## 21.6 Records vs Lombok

| Concern | Java `record` (16+) | Lombok `@Value` | Lombok `@Data` |
|---|---|---|---|
| Mutability | Immutable | Immutable | Mutable |
| Inheritance | Cannot extend a class (implicitly extends `Record`) | Class is final | Can extend |
| Accessor names | `amount()` | `getAmount()` | `getAmount()` |
| Builder | No (write one or use Lombok `@Builder` on record) | `@Builder` | `@Builder` |
| Tooling dependency | None (language feature) | Compile-time plugin | Compile-time plugin |
| JPA entity | **No** (needs no-arg ctor, mutable, non-final) | No | Discouraged |
| Jackson | Supported natively (2.12+) | Supported | Supported |
| `@ConfigurationProperties` | Ideal (constructor binding) | Works | Works (setter binding) |
| Best for | DTOs, events, config, value objects | Pre-17 codebases | Mutable form objects |

> **Architect's Note:** New Java 17+ code: use `record` for DTOs, events, and config; use Lombok for entities (`@Getter`, `@NoArgsConstructor(access = PROTECTED)`), Spring beans (`@RequiredArgsConstructor`, `@Slf4j`) and builders. Lombok's `@Builder` also works on records.

```java
@Builder
public record CreateOrderCommand(String customerId, List<LineItem> items, String couponCode) { }
```

---

# Chapter 22: Jackson - JSON Mapping Annotations

> **Why this chapter exists:** Every REST request and response, every Kafka JSON message and many cache entries pass through Jackson. Knowing these annotations is the difference between a clean API contract and leaking internal fields, breaking clients on a rename, or opening a remote-code-execution hole.

Packages: core annotations live in `com.fasterxml.jackson.annotation` (artifact `jackson-annotations`). Serializer-related ones (`@JsonSerialize`, `@JsonDeserialize`, `@JsonNaming`) live in `com.fasterxml.jackson.databind.annotation`. Spring Boot 3 uses Jackson 2.x. (Jackson 3, used by Spring Boot 4, moves databind to `tools.jackson.*` but keeps the annotation package `com.fasterxml.jackson.annotation`.)

Spring Boot's auto-configured `ObjectMapper` already: registers `JavaTimeModule` (java.time support), disables `WRITE_DATES_AS_TIMESTAMPS`, disables `FAIL_ON_UNKNOWN_PROPERTIES`, and disables `DEFAULT_VIEW_INCLUSION`. Know these defaults - a hand-made `new ObjectMapper()` does **none** of them.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@JsonProperty` | Rename / mark a property | "JSON name" |
| `@JsonIgnore` | Skip a property | "hide field" |
| `@JsonIgnoreProperties` | Skip many / ignore unknown | "tolerant reader" |
| `@JsonInclude` | Omit nulls / empties | "clean payload" |
| `@JsonFormat` | Date / number / enum shape | "date pattern" |
| `@JsonCreator` | Constructor / factory for deserialization | "immutable input" |
| `@JsonAlias` | Accept old names on input | "rename without breaking" |
| `@JsonNaming` | Naming strategy per class | "snake_case class" |
| `@JsonManagedReference` / `@JsonBackReference` | Break parent-child cycle | "forward / back" |
| `@JsonIdentityInfo` | Serialize repeated objects as id | "graph by id" |
| `@JsonTypeInfo` / `@JsonSubTypes` | Polymorphism | "type discriminator" |
| `@JsonView` | Different field sets per endpoint | "projection by view" |
| `@JsonSerialize` / `@JsonDeserialize` | Custom (de)serializer | "escape hatch" |
| `@JsonUnwrapped` | Flatten nested object | "inline object" |
| `@JsonAnySetter` / `@JsonAnyGetter` | Dynamic properties | "extra map" |

## 22.1 Naming, Visibility, Inclusion

### @JsonProperty
**Package:** `com.fasterxml.jackson.annotation.JsonProperty`
**What:** Sets the JSON name of a field/getter/constructor parameter and marks it as a property even if non-public.
**How it works:** Read during introspection of the class; `access = JsonProperty.Access.READ_ONLY` serializes but ignores on input, `WRITE_ONLY` the opposite. `required = true` is honored only for creator (constructor) properties.
**Real-time usage:**

```java
public record UserResponse(
        @JsonProperty("user_id") Long id,
        String email,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password // accepted, never returned
) { }
```

**Pitfalls / Production notes:** renaming a Java field without `@JsonProperty` is a **breaking API change**. Pin public contract names explicitly on externally consumed DTOs.

### @JsonIgnore / @JsonIgnoreProperties
**Package:** `com.fasterxml.jackson.annotation.JsonIgnore`, `...JsonIgnoreProperties`
**What:** `@JsonIgnore` skips one property in both directions. `@JsonIgnoreProperties({"a","b"})` skips several at class level; `ignoreUnknown = true` tolerates unknown incoming properties.
**How it works:** Applied during bean introspection.
**Real-time usage:**

```java
@JsonIgnoreProperties(ignoreUnknown = true)            // partner adds fields -> we do not break
public record PartnerShipmentEvent(String trackingId, String status) { }

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"}) // if you (unwisely) serialize proxies
public class Product {
    @JsonIgnore
    private String internalCostCode;
}
```

**Pitfalls / Production notes:**
- Better than ignoring fields on entities: never serialize entities. Return DTOs.
- `ignoreUnknown` is the "tolerant reader" pattern - essential for consumers of events from other teams.

### @JsonInclude
**Package:** `com.fasterxml.jackson.annotation.JsonInclude`
**What:** Controls when a property is written: `ALWAYS`, `NON_NULL`, `NON_ABSENT` (also skips empty `Optional`), `NON_EMPTY` (also empty strings/collections), `NON_DEFAULT`.
**Real-time usage:**

```java
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(String code, String message, List<FieldError> fieldErrors) { }
```

Global alternative: `spring.jackson.default-property-inclusion=non_null`.

**Pitfalls / Production notes:** some clients distinguish "field missing" from "field is null" (for example JSON Merge Patch). Omitting nulls globally can break PATCH semantics.

### @JsonNaming
**Package:** `com.fasterxml.jackson.databind.annotation.JsonNaming`
**What:** Applies a naming strategy to all properties of a class.
**Real-time usage:**

```java
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record StripeChargeResponse(String id, Long amountCaptured, String balanceTransaction) { }
// -> {"id":..., "amount_captured":..., "balance_transaction":...}
```

Global alternative: `spring.jackson.property-naming-strategy=SNAKE_CASE`.

**Pitfalls / Production notes:** prefer per-class `@JsonNaming` for third-party integration DTOs; a global change affects every API you expose.

## 22.2 Construction and Formats

### @JsonFormat
**Package:** `com.fasterxml.jackson.annotation.JsonFormat`
**What:** Defines shape and pattern for dates, numbers and enums.
**How it works:** `shape = JsonFormat.Shape.STRING`, `pattern = "..."`, `timezone = "UTC"`, `locale`. For `java.time` types it is interpreted by the `JavaTimeModule` (`jackson-datatype-jsr310`).
**Real-time usage:**

```java
public record OrderResponse(
        Long id,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate deliveryDate,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSXXX", timezone = "UTC")
        Instant createdAt,
        @JsonFormat(shape = JsonFormat.Shape.STRING)
        BigDecimal total               // "199.90" instead of 199.9 -> no float rounding in JS clients
) { }
```

**Pitfalls / Production notes:**
- Prefer `Instant` / `OffsetDateTime` in APIs, always in UTC, ISO-8601. Avoid `LocalDateTime` for timestamps - it has no zone and breaks across regions.
- `java.util.Date` with `pattern` but no `timezone` uses Jackson's default timezone (UTC), not the server's - a classic "off by 5.5 hours" bug.
- `Instant` cannot be formatted with a pattern unless `timezone` is given.

### @JsonCreator
**Package:** `com.fasterxml.jackson.annotation.JsonCreator`
**What:** Marks a constructor or static factory to use for deserialization - enabling immutable classes.
**How it works:** Mode `PROPERTIES` maps JSON fields to parameters (names from `@JsonProperty` or `-parameters` compiler flag, which Spring Boot's Maven/Gradle plugins enable). Mode `DELEGATING` passes the whole value to a single argument.
**Real-time usage:**

```java
public final class Sku {
    private final String value;

    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)   // JSON "ABC-123" -> Sku
    public static Sku of(String value) {
        if (!value.matches("[A-Z]{3}-\\d{3}")) throw new IllegalArgumentException("bad sku");
        return new Sku(value);
    }
    private Sku(String v) { this.value = v; }

    @JsonValue                                          // Sku -> "ABC-123"
    public String value() { return value; }
}
```

**Pitfalls / Production notes:** records do not need `@JsonCreator` - Jackson 2.12+ uses the canonical constructor. Validation inside the creator surfaces as `HttpMessageNotReadableException` (400) in Spring MVC.

### @JsonAlias
**Package:** `com.fasterxml.jackson.annotation.JsonAlias`
**What:** Extra accepted names **on input only**.
**Real-time usage:**

```java
public record CustomerRequest(
        @JsonAlias({"mobile", "phone_number"}) String phone   // old clients still work
) { }
```

**Pitfalls / Production notes:** output still uses the primary name. Use for zero-downtime field renames: accept both, emit new, remove alias after clients migrate.

## 22.3 Object Graphs and Cycles

### @JsonManagedReference / @JsonBackReference
**Package:** `com.fasterxml.jackson.annotation`
**What:** Break a bidirectional parent-child cycle. The managed (forward) side is serialized; the back side is omitted and re-linked on deserialization.
**Real-time usage:**

```java
public class Category {
    @JsonManagedReference
    private List<SubCategory> children;
}
public class SubCategory {
    @JsonBackReference
    private Category parent;     // not written to JSON
}
```

### @JsonIdentityInfo
**Package:** `com.fasterxml.jackson.annotation.JsonIdentityInfo`
**What:** First occurrence of an object is written fully; later occurrences are written as just its id. Handles arbitrary graphs, not only parent-child.
**Real-time usage:**

```java
@JsonIdentityInfo(generator = ObjectIdGenerators.PropertyGenerator.class, property = "id")
public class Employee {
    private Long id;
    private String name;
    private Employee manager;
    private List<Employee> reports;
}
```

| | Managed/Back reference | Identity info |
|---|---|---|
| Shape | Parent-child (one direction hidden) | Any graph, any direction |
| JSON output | Clean, child has no parent link | Mix of full objects and bare ids |
| Client friendliness | High | Lower - client must resolve ids |

**Pitfalls / Production notes:** both are symptoms of serializing domain/entity graphs. The architect answer is: map to DTOs shaped for the API and the cycle never exists.

## 22.4 Polymorphism

### @JsonTypeInfo / @JsonSubTypes
**Package:** `com.fasterxml.jackson.annotation`
**What:** Write and read a type discriminator so a field declared as an interface can deserialize into the right subclass.
**How it works:** `use` = how the type is identified (`Id.NAME` logical name, `Id.CLASS` fully qualified class name, `Id.DEDUCTION` inferred from fields). `include` = where it goes (`As.PROPERTY`, `As.EXISTING_PROPERTY`, `As.WRAPPER_OBJECT`...). `@JsonSubTypes` registers the allowed subtypes; `@JsonTypeName` can name a subtype on the subclass.
**Real-time usage:**

```java
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = CardPayment.class, name = "CARD"),
        @JsonSubTypes.Type(value = UpiPayment.class,  name = "UPI")
})
public sealed interface PaymentMethod permits CardPayment, UpiPayment { }

public record CardPayment(String token, String last4) implements PaymentMethod { }
public record UpiPayment(String vpa) implements PaymentMethod { }

// {"type":"UPI","vpa":"user@bank"} -> UpiPayment
```

**Pitfalls / Production notes (security):**
- **Never** use `Id.CLASS` / `Id.MINIMAL_CLASS` or `ObjectMapper.activateDefaultTyping(..)` (formerly `enableDefaultTyping()`) on untrusted input. An attacker sends `{"@class":"some.gadget.Class", ...}` and Jackson instantiates arbitrary classes on your classpath - this is the root of a long list of Jackson deserialization RCE CVEs.
- `Id.NAME` with an explicit `@JsonSubTypes` whitelist is safe: only listed classes can be created.
- If you must use class names (for example internal Redis caches), configure a `PolymorphicTypeValidator` that allow-lists your packages.

## 22.5 Views, Custom Serializers, Flattening, Dynamic Fields

### @JsonView
**Package:** `com.fasterxml.jackson.annotation.JsonView`
**What:** Tag properties with view classes; serialize only properties of the active view.
**How it works:** Spring MVC honors `@JsonView` on a controller method (response) and on a `@RequestBody` parameter.
**Real-time usage:**

```java
public class Views { public interface Summary {} public interface Detail extends Summary {} }

public class ProductDto {
    @JsonView(Views.Summary.class) Long id;
    @JsonView(Views.Summary.class) String name;
    @JsonView(Views.Detail.class)  String description;
    @JsonView(Views.Detail.class)  List<String> images;
}

@GetMapping("/products")
@JsonView(Views.Summary.class)
public List<ProductDto> list() { ... }
```

**Pitfalls / Production notes:** properties without `@JsonView` are excluded when a view is active, because Boot disables `DEFAULT_VIEW_INCLUSION`. Views get hard to maintain beyond 2-3; separate DTOs are often clearer.

### @JsonSerialize / @JsonDeserialize
**Package:** `com.fasterxml.jackson.databind.annotation`
**What:** Plug a custom `JsonSerializer` / `JsonDeserializer` on a field or class.
**Real-time usage:**

```java
public class MaskingSerializer extends JsonSerializer<String> {
    @Override
    public void serialize(String v, JsonGenerator gen, SerializerProvider sp) throws IOException {
        gen.writeString(v == null ? null : "****" + v.substring(Math.max(0, v.length() - 4)));
    }
}

public record AccountResponse(
        @JsonSerialize(using = MaskingSerializer.class) String accountNumber,
        @JsonSerialize(using = ToStringSerializer.class) Long snowflakeId   // JS-safe big ids
) { }
```

**Pitfalls / Production notes:** register cross-cutting serializers globally (a `Module` bean or `@JsonComponent`) instead of repeating field annotations. JavaScript loses precision above 2^53 - send large `Long` ids as strings.

### @JsonUnwrapped
**Package:** `com.fasterxml.jackson.annotation.JsonUnwrapped`
**What:** Inlines the properties of a nested object into the parent JSON. `prefix` / `suffix` attributes avoid clashes.
**Real-time usage:**

```java
public class CustomerDto {
    String name;
    @JsonUnwrapped(prefix = "billing_") Address billing;
}
// {"name":"Ana","billing_city":"Pune","billing_zip":"411001"}
```

**Pitfalls / Production notes:** does not work with polymorphic types or with `@JsonCreator` constructor parameters in older Jackson versions; test round-trips.

### @JsonAnySetter / @JsonAnyGetter
**Package:** `com.fasterxml.jackson.annotation`
**What:** Collect unknown properties into a map on input; write map entries as top-level properties on output.
**Real-time usage:**

```java
public class WebhookPayload {
    private String event;
    private final Map<String, Object> extra = new LinkedHashMap<>();

    public String getEvent() { return event; }
    public void setEvent(String e) { this.event = e; }

    @JsonAnySetter
    public void put(String key, Object value) { extra.put(key, value); }

    @JsonAnyGetter
    public Map<String, Object> getExtra() { return extra; }
}
```

**Pitfalls / Production notes:** great for pass-through proxies and schema-evolving webhooks; do not use it to avoid modeling your own API.

---

# Chapter 23: OpenAPI / springdoc Annotations

> **Why this chapter exists:** API documentation is a contract. springdoc-openapi generates the OpenAPI 3 spec from your Spring MVC code at runtime; the `io.swagger.v3.oas.annotations.*` annotations enrich what it cannot infer.

Setup (Spring Boot 3): dependency `org.springdoc:springdoc-openapi-starter-webmvc-ui` (2.x). Spec at `/v3/api-docs`, UI at `/swagger-ui.html`. springdoc already reads `@RequestMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`, Bean Validation (`@NotNull`, `@Size`, `@Min`...) and Jackson names - annotate only what adds information.

### At a glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Tag` | Group endpoints | "chapter in Swagger UI" |
| `@Operation` | Describe one endpoint | "summary + description" |
| `@ApiResponse(s)` | Document status codes + bodies | "what can come back" |
| `@Parameter` | Describe a parameter | "path/query/header docs" |
| `@Schema` | Describe a model or field | "DTO docs + examples" |
| `@SecurityRequirement` | Endpoint needs auth scheme | "padlock icon" |
| `@Hidden` | Exclude from spec | "internal only" |

### @Tag
**Package:** `io.swagger.v3.oas.annotations.tags.Tag`
**What:** Groups operations under a named section. Put on the controller class.

### @Operation
**Package:** `io.swagger.v3.oas.annotations.Operation`
**What:** `summary`, `description`, `operationId`, `deprecated`, `responses`, `security`, `tags`, `hidden`.

### @ApiResponse / @ApiResponses
**Package:** `io.swagger.v3.oas.annotations.responses.ApiResponse`, `...ApiResponses`
**What:** `responseCode`, `description`, `content = @Content(mediaType = ..., schema = @Schema(implementation = X.class))`. `@ApiResponse` is repeatable (Java 8 repeatable annotation), so `@ApiResponses` is optional.

### @Parameter
**Package:** `io.swagger.v3.oas.annotations.Parameter`
**What:** `name`, `in` (`ParameterIn.PATH`, `QUERY`, `HEADER`, `COOKIE`), `description`, `required`, `example`, `hidden`, `schema`.

### @Schema
**Package:** `io.swagger.v3.oas.annotations.media.Schema`
**What:** Describes a DTO or field: `description`, `example`, `requiredMode` (`Schema.RequiredMode.REQUIRED`), `accessMode` (`READ_ONLY`, `WRITE_ONLY`), `allowableValues`, `format`, `pattern`, `minLength`, `maxLength`, `implementation`, `nullable`.

### @SecurityRequirement (+ @SecurityScheme)
**Package:** `io.swagger.v3.oas.annotations.security.SecurityRequirement`, `...SecurityScheme`
**What:** `@SecurityScheme` declares a scheme once (for example bearer JWT); `@SecurityRequirement(name = "bearerAuth")` applies it to a class or operation.

### @Hidden
**Package:** `io.swagger.v3.oas.annotations.Hidden`
**What:** Excludes a controller, method or parameter from the generated spec.

**Real-time usage (all together):**

```java
@Configuration
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig { }

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Orders", description = "Create and track customer orders")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @Operation(summary = "Get order by id", description = "Returns the order if it belongs to the caller")
    @ApiResponse(responseCode = "200", description = "Order found",
            content = @Content(schema = @Schema(implementation = OrderResponse.class)))
    @ApiResponse(responseCode = "404", description = "Order not found",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/{id}")
    public OrderResponse get(
            @Parameter(description = "Order id", example = "1042") @PathVariable Long id) {
        return orderService.get(id);
    }

    @Hidden
    @PostMapping("/internal/reindex")
    public void reindex() { orderService.reindex(); }
}

@Schema(description = "Request to place an order")
public record CreateOrderRequest(
        @Schema(description = "Customer id", example = "C-881", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String customerId,
        @Schema(description = "Order lines (1 to 50)")  // minItems/maxItems are inferred from @NotEmpty/@Size
        @NotEmpty @Size(max = 50) List<@Valid LineItem> items,
        @Schema(accessMode = Schema.AccessMode.READ_ONLY) String orderNumber
) { }
```

**Pitfalls / Production notes:**
- `@Hidden` hides from docs; it does **not** secure an endpoint. Internal endpoints still need Spring Security rules.
- Disable the UI (and usually the spec) in production unless the API is public: `springdoc.api-docs.enabled=false`, `springdoc.swagger-ui.enabled=false`.
- Spec-first teams generate interfaces from YAML with `openapi-generator`; code-first teams (this chapter) must keep examples realistic and run a contract diff in CI to catch breaking changes.
- Over-annotation makes controllers unreadable. Document the error model once (a shared `ProblemDetail` schema) rather than on every method.




# Chapter 24: Testing Annotations (JUnit 5, Mockito, Spring Test, Testcontainers)

## 24.1 At a Glance

| Annotation | Purpose | Remember it as |
|---|---|---|
| `@Test` | A test method | "Run me" |
| `@BeforeEach` / `@AfterEach` | Per-test setup/teardown | "Around each" |
| `@BeforeAll` / `@AfterAll` | Once per class (static by default) | "Around all" |
| `@DisplayName` / `@Nested` | Readable names / grouped scenarios | "Tests as documentation" |
| `@ParameterizedTest` + `@ValueSource` / `@CsvSource` / `@MethodSource` / `@EnumSource` | Same test, many inputs | "Table-driven tests" |
| `@Disabled` / `@Tag` / `@Timeout` / `@TempDir` | Skip / categorise / time-box / temp folder | "Test controls" |
| `@ExtendWith` | Plug in extensions (Mockito, Spring) | "Add powers" |
| `@Mock` / `@InjectMocks` / `@Spy` / `@Captor` | Mockito test doubles | "Fake, inject, partial, capture" |
| `@SpringBootTest` | Full application context | "Whole app" |
| `@WebMvcTest` / `@DataJpaTest` / `@JsonTest` / `@RestClientTest` | Slice tests | "Only one layer" |
| `@MockitoBean` / `@MockitoSpyBean` | Replace a bean in the context with a mock (Boot 3.4+) | "Mock inside Spring" |
| `@AutoConfigureMockMvc` | MockMvc in a full context | "HTTP without a server" |
| `@TestConfiguration` | Extra beans only for tests | "Test wiring" |
| `@ActiveProfiles` | Activate profiles | "Test profile" |
| `@DynamicPropertySource` | Properties computed at runtime (container ports) | "Dynamic config" |
| `@Sql` | Run SQL scripts before/after | "Seed data" |
| `@DirtiesContext` | Throw away the cached context | "Expensive reset" |
| `@WithMockUser` | Fake authenticated user | "Log in for the test" |
| `@Testcontainers` / `@Container` / `@ServiceConnection` | Real DB/Kafka in Docker | "Real dependencies" |

### JUnit 5 essentials
```java
@DisplayName("Order pricing")
class PricingServiceTest {

    private PricingService pricing;

    @BeforeEach
    void setUp() { pricing = new PricingService(new FixedTaxClient(18), new DefaultDiscountPolicy()); }

    @ParameterizedTest(name = "{0} units at {1} -> {2}")
    @CsvSource({ "1, 100.00, 118.00", "10, 100.00, 1062.00" })    // 10% bulk discount above 5 units
    void calculatesTotal(int qty, BigDecimal price, BigDecimal expected) {
        assertThat(pricing.total(qty, price)).isEqualByComparingTo(expected);
    }

    @Nested
    @DisplayName("when the coupon is expired")
    class ExpiredCoupon {
        @Test
        void rejectsCoupon() {
            assertThatThrownBy(() -> pricing.apply(Coupon.expired()))
                    .isInstanceOf(CouponExpiredException.class);
        }
    }
}
```

### Mockito: @Mock, @InjectMocks, @Spy, @Captor
```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orderRepository;
    @Mock ApplicationEventPublisher events;
    @InjectMocks OrderService orderService;                 // constructor injection of the mocks
    @Captor ArgumentCaptor<OrderPlaced> eventCaptor;

    @Test
    void publishesEventWhenOrderPlaced() {
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        orderService.place(sampleRequest());
        verify(events).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().customerId()).isEqualTo("c-1");
    }
}
```
`MockitoExtension` uses **strict stubs**: unused stubbings fail the test -- keeps tests honest. Prefer pure unit tests (no Spring) for business logic: they run in milliseconds.

### Spring slices -- choose the smallest context

| Need to test | Use | Loads | Speed |
|---|---|---|---|
| Business logic | Plain JUnit + Mockito | Nothing | Fastest |
| Controller mapping, validation, JSON, security rules | `@WebMvcTest(OrderController.class)` | MVC layer only | Fast |
| Repository queries, mappings | `@DataJpaTest` (+ Testcontainers) | JPA + DataSource | Medium |
| JSON (de)serialization | `@JsonTest` | Jackson | Fast |
| HTTP client code | `@RestClientTest` | Client + MockRestServiceServer | Fast |
| End-to-end wiring | `@SpringBootTest` (+ `@AutoConfigureMockMvc` or `webEnvironment = RANDOM_PORT`) | Everything | Slowest |

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orderService;              // Boot 3.4+: replaces deprecated @MockBean

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void rejectsInvalidRequest() throws Exception {
        mvc.perform(post("/api/v1/orders").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", "k-1")
                .content("""
                         {"customerId":"", "lines":[]}
                         """))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.title").value("Validation failed"));
    }
}
```

### Testcontainers with @ServiceConnection (Boot 3.1+)
```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)   // don't swap in H2
@Testcontainers
class OrderRepositoryTest {

    @Container
    @ServiceConnection                                    // Boot wires spring.datasource.* from the container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderRepository repository;

    @Test
    @Sql("/sql/orders-seed.sql")
    void findsSummariesForCustomer() { ... }
}
```
Test against the **same database engine** as production; H2 hides dialect differences (`FOR UPDATE SKIP LOCKED`, JSON columns, sequences).

### Performance of the test suite (architect concern)
- Spring caches application contexts **by configuration**. Each different combination of `@MockitoBean`s, `@ActiveProfiles`, properties or `@Import` creates a new context -> a suite with 40 unique combinations starts Spring 40 times.
- `@DirtiesContext` discards the cache -> avoid; reset state instead (`@Sql` cleanup, `@Transactional` test rollback).
- `@Transactional` on tests rolls back after each test -- but code using `REQUIRES_NEW` or async threads commits outside it, and it can hide lazy-loading bugs. Know what you're testing.
- Standardise on a few base test classes / composed annotations (`@IntegrationTest`) so contexts are shared.

## 24.2 Interview Questions

**Q1. `@SpringBootTest` vs `@WebMvcTest`?** Full context vs MVC slice only (controllers, advice, filters, converters); services must be mocked in the slice.

**Q2. `@Mock` vs `@MockitoBean` (`@MockBean`)?** `@Mock` is a plain Mockito mock for unit tests; `@MockitoBean` replaces a bean inside the Spring context (and changes the context cache key).

**Q3. Why is our test suite slow?** Too many unique Spring contexts (different mock-bean sets, profiles), `@DirtiesContext`, full `@SpringBootTest` where slices or unit tests would do.

---

# Chapter 25: Real-Time End-to-End Example -- One Request, Every Annotation

> **Scenario:** A customer places an order. We follow the request through the Order Service and on to the Notification Service, noting which annotation acts at each step and *when*.

## 25.1 The Flow

```
 [Client] POST /api/v1/orders  (JWT, Idempotency-Key)
    |
    v
 (1) Security filter chain ........ @EnableWebSecurity, SecurityFilterChain (JWT validated)
    |
    v
 (2) OrderController .............. @RestController @RequestMapping @PostMapping
    |                               @Valid @RequestBody (validation -> 400 via @RestControllerAdvice)
    v
 (3) OrderService (proxy chain) ... @PreAuthorize -> @Retryable -> @Transactional -> @Observed
    |      |
    |      +--> InventoryClient ... @HttpExchange / @FeignClient + @CircuitBreaker @Retry @Bulkhead
    |      +--> OrderRepository ... @Entity @Version @OneToMany ; save -> INSERT at flush
    |      +--> publishEvent(OrderPlaced)
    v
 (4) COMMIT
    |
    v
 (5) @TransactionalEventListener(AFTER_COMMIT) -> KafkaTemplate.send("order-placed")
                                                   |
 ============================== Kafka ============|=================================
                                                   v
 (6) Notification Service ......... @KafkaListener @RetryableTopic @DltHandler
                                    -> @Async("notificationExecutor") email sender
 (7) Read side .................... @Cacheable("orders") on GET /orders/{id}
 (8) Housekeeping ................. @Scheduled + @SchedulerLock: expire unpaid orders
 (9) Tests ........................ @WebMvcTest, @DataJpaTest + @ServiceConnection, @SpringBootTest
```

## 25.2 The Code, Layer by Layer

**Configuration (startup)**
```java
@ConfigurationProperties(prefix = "orders")
@Validated
public record OrderProperties(@NotNull Duration paymentTimeout, @Min(1) int maxLinesPerOrder) { }
```

**Web layer**
```java
@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse place(@Valid @RequestBody CreateOrderRequest request,
                               @RequestHeader("Idempotency-Key") String key,
                               @AuthenticationPrincipal Jwt jwt) {
        return orderService.place(jwt.getSubject(), request, key);
    }
}
```

**Service layer -- the proxy chain**
```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orders;
    private final InventoryClient inventory;
    private final ApplicationEventPublisher events;

    @PreAuthorize("hasAuthority('SCOPE_orders:write')")                // 1st: is the caller allowed?
    @Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3)  // 2nd: retry whole tx
    @Transactional                                                     // 3rd: one transaction per attempt
    @Observed(name = "order.place")                                    // metrics + trace span
    public OrderResponse place(String customerId, CreateOrderRequest req, String idempotencyKey) {
        return orders.findByIdempotencyKey(idempotencyKey)             // idempotent POST
                .map(OrderResponse::from)
                .orElseGet(() -> {
                    inventory.reserve(ReserveRequest.from(req));       // remote call: keep it short, has timeouts + CB
                    Order order = orders.save(Order.place(customerId, req, idempotencyKey));
                    events.publishEvent(new OrderPlaced(order.getId(), customerId));
                    return OrderResponse.from(order);
                });
    }
}
```

> **Architect's Note:** The remote `inventory.reserve` call inside the transaction is a deliberate trade-off for readability here. In a high-traffic system you would reserve before opening the transaction, or model the whole flow as a saga (reserve -> place -> compensate on failure), so DB connections are never held during network calls.

**Resilient client**
```java
@Component
@RequiredArgsConstructor
public class InventoryClient {
    private final InventoryHttp http;      // @HttpExchange interface

    @CircuitBreaker(name = "inventory")
    @Retry(name = "inventory")
    @Bulkhead(name = "inventory")
    public void reserve(ReserveRequest request) { http.reserve(request); }
}
```

**Persistence**
```java
@Entity @Table(name = "orders")
public class Order extends Auditable {           // @MappedSuperclass with @CreatedDate etc.
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @Column(unique = true, nullable = false, updatable = false) private String idempotencyKey;
    @Enumerated(EnumType.STRING) private OrderStatus status;
    @Version private long version;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();
}
```

**After commit -> Kafka**
```java
@Component
@RequiredArgsConstructor
public class OrderEventsPublisher {
    private final KafkaTemplate<String, OrderPlacedEvent> kafka;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderPlaced e) {
        kafka.send("order-placed", String.valueOf(e.orderId()), new OrderPlacedEvent(e.orderId(), e.customerId()));
    }
}
```

**Notification Service**
```java
@Component
@RequiredArgsConstructor
public class OrderPlacedConsumer {
    private final EmailService email;

    @RetryableTopic(attempts = "3", backoff = @Backoff(delay = 2000, multiplier = 2))
    @KafkaListener(topics = "order-placed", groupId = "notification-service")
    public void on(OrderPlacedEvent event) { email.sendConfirmation(event); }   // @Async inside EmailService

    @DltHandler
    public void dead(OrderPlacedEvent event) { /* alert + store for manual replay */ }
}
```

**Read side and housekeeping**
```java
@Cacheable(cacheNames = "orders", key = "#id", sync = true)
@Transactional(readOnly = true)
public OrderResponse get(long id) { ... }

@Scheduled(cron = "0 */5 * * * *", zone = "UTC")
@SchedulerLock(name = "expireUnpaidOrders", lockAtMostFor = "PT4M")
public void expireUnpaidOrders() { ... }
```

## 25.3 What Fires When (Memorise This Order)

| Phase | Annotations acting | Mechanism |
|---|---|---|
| Build time | Lombok, MapStruct, configuration processor | Annotation processors |
| Startup | `@SpringBootApplication`, `@Configuration`, `@Bean`, `@ConditionalOn*`, `@ConfigurationProperties` + `@Validated`, `@Entity` metamodel, `@KafkaListener` containers, `@Scheduled` registration | Context refresh, BeanPostProcessors, proxies created |
| Request (filters) | Security filter chain | Servlet filters (before MVC) |
| Request (MVC) | `@RequestMapping`, `@PathVariable`, `@RequestBody`, `@Valid`, `@ExceptionHandler` | DispatcherServlet, argument resolvers |
| Service call | `@PreAuthorize`, `@Retryable`, `@Transactional`, `@Cacheable`, `@CircuitBreaker`, `@Observed`, `@Async` | Proxy interceptor chain (ordered) |
| Persistence | `@Version`, relationship mappings, auditing listeners | Hibernate flush / dirty checking |
| After commit | `@TransactionalEventListener` | Transaction synchronization |
| Async / messaging | `@KafkaListener`, `@RetryableTopic`, `@Async`, `@Scheduled` | Listener containers, executors |

---

# Chapter 26: Annotation Pitfalls and Production Incidents

Each case: **Symptom -> Root cause -> Fix.** These are the bugs that hit real teams repeatedly.

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Data saved partially after an exception | `@Transactional` method called from the same class (self-invocation) -> no proxy, no transaction | Move to another bean / call through the proxy; test rollback behaviour |
| 2 | No rollback on a business failure | Checked exception -> commit by default | `rollbackFor = Exception.class` or use unchecked exceptions |
| 3 | `@Transactional` "doesn't work" on a helper | Method is `private` or class not a Spring bean | Public method on a Spring-managed bean |
| 4 | Email "async" call blocks the request | `@Async` self-invocation or missing `@EnableAsync` | Separate bean + enable async |
| 5 | Pod OOM under traffic spike | `@Async` default executor with unbounded queue | Bounded queue + rejection policy + metrics |
| 6 | Async errors vanish | `@Async void` exceptions not handled | Return `CompletableFuture` or register `AsyncUncaughtExceptionHandler` |
| 7 | Cache never hit | `@Cacheable` self-invocation, or key includes a non-stable parameter | Call via proxy; explicit `key` |
| 8 | `StackOverflowError` / slow `hashCode` on entities | Lombok `@Data` / `@ToString` / `@EqualsAndHashCode` on bidirectional JPA entities | `@Getter`/`@Setter` only; exclude associations; ID-based equals with constant hashCode |
| 9 | Order statuses suddenly wrong after release | `@Enumerated(ORDINAL)` + new enum constant inserted in the middle | `EnumType.STRING`, data migration |
| 10 | 1 request -> 300 SQL queries | EAGER `@ManyToOne` / lazy collections in loops (N+1) | LAZY everywhere + `@EntityGraph` / `JOIN FETCH` / batch fetching |
| 11 | Nightly job ran 3 times, customers emailed 3 times | `@Scheduled` on every replica | ShedLock `@SchedulerLock`, or K8s CronJob |
| 12 | Config value is `null` | `@Value` on a `static` field, or bean created with `new` | Instance field / constructor injection; let Spring create the bean |
| 13 | Feature silently disabled | Missing `@EnableMethodSecurity` / `@EnableScheduling` / `@EnableCaching` / `@EnableAsync` | Add the switch + a test that proves the behaviour (403, cache hit, job run) |
| 14 | Two different instances of a "singleton" | `@Configuration(proxyBeanMethods = false)` and one `@Bean` method calls another | Inject as a method parameter |
| 15 | Weird state after `/actuator/refresh` | `@RefreshScope` bean re-created mid-traffic; references captured elsewhere | Use `@ConfigurationProperties` rebinding or restart pods |
| 16 | CI suite takes 40 minutes | Many unique `@MockitoBean`/profile combinations -> dozens of Spring contexts; `@DirtiesContext` | Shared test configurations, slices, unit tests |
| 17 | Double charge on timeout | `@Retry` / `@Retryable` on a non-idempotent payment call | Idempotency key at the provider; retry only idempotent operations |
| 18 | Event sent for an order that does not exist | Kafka send inside `@Transactional` before commit; transaction later rolled back | `@TransactionalEventListener(AFTER_COMMIT)` or outbox |
| 19 | Validation of nested items ignored | Missing `@Valid` on nested field / `List<@Valid Item>` | Add cascading `@Valid` |
| 20 | Public endpoint exposed admin data | Relied on `@Hidden` (docs) or forgot `@PreAuthorize`; no URL rule | Security rules in `SecurityFilterChain` + method security + tests for 401/403 |

> **Architect's Note:** Notice the pattern: almost half of these are **proxy** problems. Burn this list into memory -- the *proxy family* that silently does nothing on self-invocation, private methods or non-Spring objects is: `@Transactional`, `@Async`, `@Cacheable`/`@CachePut`/`@CacheEvict`, `@Retryable`, `@PreAuthorize`/`@PostAuthorize`, `@Validated` method validation, `@Timed`/`@Observed`, Resilience4j annotations, and your own `@Aspect`-based annotations.

---

# Chapter 27: Memory Map and Cheat Sheet

## 27.1 The Categories (one line each)

| # | Category | Core annotations |
|---|---|---|
| 1 | Java meta | `@Retention` `@Target` `@Documented` `@Inherited` `@Repeatable` |
| 2 | Java built-in | `@Override` `@FunctionalInterface` `@Deprecated` `@SuppressWarnings` `@SafeVarargs` `@Serial` |
| 3 | Lifecycle | `@PostConstruct` `@PreDestroy` |
| 4 | Stereotypes (C-S-R-C) | `@Component` `@Service` `@Repository` `@Controller` `@RestController` |
| 5 | Configuration / DI | `@Configuration` `@Bean` `@Autowired` `@Qualifier` `@Primary` `@Value` `@Scope` `@Lazy` `@Profile` `@Conditional` `@DependsOn` `@Order` `@Import` `@ComponentScan` `@PropertySource` `@Lookup` |
| 6 | Boot | `@SpringBootApplication` `@EnableAutoConfiguration` `@AutoConfiguration` `@ConditionalOnClass/Bean/MissingBean/Property` `@ConfigurationProperties` `@EnableConfigurationProperties` `@ConfigurationPropertiesScan` |
| 7 | Web | `@RequestMapping` `@Get/Post/Put/Patch/DeleteMapping` `@PathVariable` `@RequestParam` `@RequestBody` `@RequestHeader` `@CookieValue` `@RequestPart` `@ModelAttribute` `@ResponseStatus` `@CrossOrigin` `@InitBinder` `@HttpExchange` |
| 8 | Validation | `@Valid` `@Validated` `@NotNull` `@NotEmpty` `@NotBlank` `@Size` `@Min` `@Max` `@Positive` `@DecimalMin` `@Digits` `@Email` `@Pattern` `@Past` `@Future` `@AssertTrue` `@Constraint` |
| 9 | Errors | `@ExceptionHandler` `@ControllerAdvice` `@RestControllerAdvice` |
| 10 | JPA | `@Entity` `@Table` `@Id` `@GeneratedValue` `@SequenceGenerator` `@Column` `@Transient` `@Enumerated` `@Lob` `@Embeddable` `@Embedded` `@Version` `@OneToMany` `@ManyToOne` `@OneToOne` `@ManyToMany` `@JoinColumn` `@JoinTable` `@MappedSuperclass` `@Inheritance` `@Convert` |
| 11 | Hibernate extras | `@CreationTimestamp` `@UpdateTimestamp` `@NaturalId` `@BatchSize` `@Formula` `@SQLRestriction` `@DynamicUpdate` `@Immutable` |
| 12 | Auditing | `@EnableJpaAuditing` `@EntityListeners` `@CreatedDate` `@LastModifiedDate` `@CreatedBy` `@LastModifiedBy` |
| 13 | Spring Data | `@Query` `@Param` `@Modifying` `@EntityGraph` `@Lock` `@QueryHints` `@EnableJpaRepositories` |
| 14 | Transactions | `@Transactional` `@TransactionalEventListener` `@EnableTransactionManagement` |
| 15 | Security | `@EnableWebSecurity` `@EnableMethodSecurity` `@PreAuthorize` `@PostAuthorize` `@PreFilter` `@PostFilter` `@Secured` `@RolesAllowed` `@AuthenticationPrincipal` |
| 16 | AOP | `@Aspect` `@Pointcut` `@Before` `@After` `@AfterReturning` `@AfterThrowing` `@Around` `@EnableAspectJAutoProxy` |
| 17 | Async / scheduling | `@EnableAsync` `@Async` `@EnableScheduling` `@Scheduled` `@SchedulerLock` |
| 18 | Caching | `@EnableCaching` `@Cacheable` `@CachePut` `@CacheEvict` `@Caching` `@CacheConfig` |
| 19 | Events | `@EventListener` `@TransactionalEventListener` |
| 20 | Messaging | `@KafkaListener` `@KafkaHandler` `@RetryableTopic` `@DltHandler` `@Payload` `@Header` `@SendTo` `@RabbitListener` |
| 21 | Cloud / resilience | `@EnableDiscoveryClient` `@LoadBalanced` `@FeignClient` `@EnableFeignClients` `@RefreshScope` `@CircuitBreaker` `@Retry` `@RateLimiter` `@Bulkhead` `@TimeLimiter` `@Retryable` `@Recover` `@Backoff` |
| 22 | Observability | `@Timed` `@Counted` `@Observed` `@Endpoint` `@ReadOperation` `@WriteOperation` |
| 23 | Batch | `@StepScope` `@JobScope` `@BeforeStep` `@AfterStep` |
| 24 | Lombok | `@Getter` `@Setter` `@RequiredArgsConstructor` `@Builder` `@Value` `@Data` `@Slf4j` `@EqualsAndHashCode` `@ToString` |
| 25 | Jackson | `@JsonProperty` `@JsonIgnore` `@JsonIgnoreProperties` `@JsonInclude` `@JsonFormat` `@JsonCreator` `@JsonTypeInfo` `@JsonSubTypes` |
| 26 | OpenAPI | `@Tag` `@Operation` `@ApiResponse` `@Parameter` `@Schema` `@SecurityRequirement` `@Hidden` |
| 27 | Testing | `@Test` `@ParameterizedTest` `@Nested` `@ExtendWith` `@Mock` `@InjectMocks` `@SpringBootTest` `@WebMvcTest` `@DataJpaTest` `@MockitoBean` `@Testcontainers` `@ServiceConnection` `@Sql` `@WithMockUser` |

## 27.2 Memory Hooks

- **C-S-R-C:** Component, Service, Repository, Controller -- all are `@Component`; Repository adds exception translation, Controller adds request mapping.
- **"The proxy family fails on self-calls":** Transactional, Async, Cacheable, Retryable, PreAuthorize, Validated, Timed/Observed, CircuitBreaker, your own aspects.
- **"Presence trio":** NotNull (not null) < NotEmpty (+ not empty) < NotBlank (+ not whitespace).
- **"LAZY by default, except the ...ToOne":** `@ManyToOne` and `@OneToOne` are EAGER by default -- make them LAZY.
- **"STRING, never ORDINAL"** for `@Enumerated`.
- **"Checked commits":** `@Transactional` rolls back only on unchecked exceptions by default.
- **"Rate from start, delay from end":** `fixedRate` vs `fixedDelay`.
- **"Condition before, unless after":** `@Cacheable` attributes.
- **"Retry outside, transaction inside":** each retry attempt needs a fresh transaction.
- **"Every replica runs @Scheduled."**

## 27.3 Which @EnableX Do I Need in Spring Boot?

| Switch | Needed in Boot? |
|---|---|
| `@EnableAutoConfiguration`, `@EnableTransactionManagement`, `@EnableJpaRepositories`, `@EnableWebMvc` | No (auto). Note: adding `@EnableWebMvc` **disables** Boot's MVC auto-config |
| `@EnableWebSecurity` | Applied automatically; add on your config when customising |
| `@EnableMethodSecurity` | **Yes** |
| `@EnableAsync` | **Yes** |
| `@EnableScheduling` | **Yes** |
| `@EnableCaching` | **Yes** |
| `@EnableRetry` (Spring Retry) | **Yes** |
| `@EnableFeignClients` | **Yes** |
| `@EnableJpaAuditing` | **Yes** |
| `@EnableKafka` / `@EnableRabbit` | No (auto with starter) |
| `@EnableBatchProcessing` | No -- adding it turns **off** Boot 3 batch auto-config |
| `@EnableSchedulerLock` (ShedLock) | **Yes** |

## 27.4 Top 40 You Must Know Cold

`@SpringBootApplication`, `@Component`, `@Service`, `@Repository`, `@RestController`, `@Configuration`, `@Bean`, `@Autowired`, `@Qualifier`, `@Primary`, `@Value`, `@ConfigurationProperties`, `@Profile`, `@ConditionalOnProperty`, `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`, `@Valid`, `@Validated`, `@NotBlank`, `@RestControllerAdvice`, `@ExceptionHandler`, `@Entity`, `@Id`, `@GeneratedValue`, `@ManyToOne`, `@OneToMany`, `@Version`, `@Query`, `@Transactional`, `@TransactionalEventListener`, `@PreAuthorize`, `@Async`, `@Scheduled`, `@Cacheable`, `@KafkaListener`, `@CircuitBreaker`.

---

# Chapter 28: Interview Questions -- Annotations Across the Stack

## Beginner

**Q1. What is an annotation?** Metadata attached to code. It does nothing by itself; the compiler, an annotation processor or a framework (via reflection/proxies) reads it and acts.

**Q2. `@Component` vs `@Bean`?** `@Component` on your class (scanning); `@Bean` on a factory method in `@Configuration` (third-party classes, custom construction).

**Q3. `@Controller` vs `@RestController`?** `@RestController` = `@Controller` + `@ResponseBody`.

**Q4. `@PathVariable` vs `@RequestParam`?** Path identifies the resource; query params filter/sort/paginate.

**Q5. `@NotNull` vs `@NotEmpty` vs `@NotBlank`?** Null / null-or-empty / null-or-empty-or-whitespace.

**Q6. What does `@SpringBootApplication` combine?** `@SpringBootConfiguration`, `@EnableAutoConfiguration`, `@ComponentScan`.

**Q7. What is `@Autowired` and why prefer constructors?** Dependency injection; constructors give immutable, explicit, testable dependencies (single constructor needs no `@Autowired`).

**Q8. What does `@Repository` add beyond `@Component`?** Persistence exception translation into `DataAccessException`.

## Intermediate

**Q9. `@Primary` vs `@Qualifier`?** Default at definition vs explicit selection at injection; qualifier wins.

**Q10. `@Value` vs `@ConfigurationProperties`?** Single value with SpEL vs typed, validated groups of properties with relaxed binding.

**Q11. `@Valid` vs `@Validated`?** Standard cascading validation vs Spring method validation + groups.

**Q12. How does `@Transactional` work?** Proxy -> `TransactionInterceptor` -> transaction manager begins/joins, invokes, commits or rolls back on runtime exceptions.

**Q13. Name five reasons a `@Transactional` method does not roll back.** Checked exception, exception caught, self-invocation, non-public method, bean not managed by Spring (or wrong transaction manager).

**Q14. `REQUIRED` vs `REQUIRES_NEW`?** Join vs independent new transaction (extra connection, survives caller rollback).

**Q15. Default fetch types?** `@ManyToOne`/`@OneToOne` EAGER; `@OneToMany`/`@ManyToMany` LAZY.

**Q16. What is `@Version`?** Optimistic locking via a version column checked on update.

**Q17. `@Cacheable` vs `@CachePut` vs `@CacheEvict`?** Read-through (skip on hit) / always run and store / remove.

**Q18. `fixedRate` vs `fixedDelay` vs `cron`?** Start-to-start / end-to-start / calendar expression.

**Q19. What is `@ControllerAdvice`?** Global component for `@ExceptionHandler`, `@InitBinder`, `@ModelAttribute` across controllers.

**Q20. `@EventListener` vs `@TransactionalEventListener`?** Immediate (in publisher's transaction) vs bound to a transaction phase (default after commit).

**Q21. `hasRole` vs `hasAuthority`?** `hasRole('X')` checks `ROLE_X`; `hasAuthority('X')` checks exactly `X`.

**Q22. What does `@Modifying` do?** Marks an update/delete `@Query`; bypasses the persistence context -- use `clearAutomatically`.

**Q23. How do you solve N+1?** `@EntityGraph`, `JOIN FETCH`, batch fetching, DTO projections.

**Q24. `@SpringBootTest` vs slices?** Full context vs one layer (`@WebMvcTest`, `@DataJpaTest`); slices are faster and more focused.

## Advanced / Architect

**Q25. Why do some annotations fail on self-invocation?** They are implemented by proxies; an internal `this.method()` call never goes through the proxy. Fix by splitting beans, injecting self lazily, or AspectJ weaving.

**Q26. JDK dynamic proxy vs CGLIB?** JDK proxies implement interfaces; CGLIB subclasses the class (Boot defaults to CGLIB via `proxyTargetClass=true`). CGLIB cannot proxy `final` classes/methods.

**Q27. In which order do `@Retryable`, `@Transactional` and `@CircuitBreaker` apply, and why does it matter?** Retry should wrap the transaction so each attempt gets a fresh transaction and persistence context; Resilience4j's default order is Retry outer, CircuitBreaker inner. Verify ordering with tests and `@Order`/config.

**Q28. How does Spring Boot auto-configuration decide what to create?** It loads candidates from `AutoConfiguration.imports` and evaluates `@ConditionalOn...` conditions after user configuration; `/actuator/conditions` explains each decision.

**Q29. How would you build a company-wide starter?** `@AutoConfiguration` class + `@ConditionalOnClass/OnMissingBean/OnProperty` + `@ConfigurationProperties` + imports file; users override by defining their own beans.

**Q30. Why is `@Scheduled` dangerous in Kubernetes?** It runs on every replica -> duplicates; use ShedLock, Quartz clustering or K8s CronJobs and make jobs idempotent.

**Q31. Why is `@Async` with defaults risky?** Unbounded queue -> memory growth and hidden latency; lost exceptions for `void`; context (MDC, security, transaction) does not propagate.

**Q32. How do you guarantee an event is published only if the DB commit succeeded -- and never lost?** `@TransactionalEventListener(AFTER_COMMIT)` gives "only if committed"; the outbox pattern gives "never lost".

**Q33. What is the risk of `@Retry` on a payment call?** Duplicate charges if the operation is not idempotent; use provider idempotency keys and retry only safe failures.

**Q34. How do you secure method-level authorization correctly?** `@EnableMethodSecurity`, `@PreAuthorize` with ownership checks in a bean, avoid self-invocation, and test 401/403 paths explicitly.

**Q35. Why not use Lombok `@Data` on JPA entities?** Generated `equals`/`hashCode`/`toString` touch lazy associations (extra queries, `LazyInitializationException`, recursion) and break hash-based collections when IDs change.

**Q36. How do custom annotations get behaviour?** An aspect (`@Around("@annotation(x)")`), a `BeanPostProcessor`, Spring's `MergedAnnotations` lookups, or a compile-time processor.

**Q37. What are composed annotations and `@AliasFor`?** Annotations meta-annotated with others (`@RestController` itself is one); `@AliasFor` maps attributes between them -- Spring resolves them, plain reflection does not.

**Q38. Why does `@MockBean`/`@MockitoBean` slow down test suites?** Each unique set of mocked beans changes the context cache key, forcing new Spring contexts.

**Q39. `@EnableWebMvc` in a Boot app?** It switches off Boot's MVC auto-configuration (message converters, static resources setup); use `WebMvcConfigurer` instead.

**Q40. What would you check in a code review of annotations?** Proxy rules (self-calls, visibility), transaction boundaries and remote calls, fetch types and N+1, enum mapping, validation cascading, security on every endpoint, bounded executors, scheduled jobs in clusters, idempotent retries, cache TTL/keys, and Lombok on entities.


