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

