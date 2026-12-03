
# Chapter 15: Memory Footprint and Object Layout of Collections

> **Goal:** Be able to estimate, before writing a line of code, how many bytes a collection will cost in production -- and to prove the estimate with tools. At architect level, "it is O(1)" is not enough; you must also say "and it costs about 80 bytes per entry, so 20 million entries need about 1.6 GB of old generation".

## 15.1 Why Memory Is an Architecture Concern

### What
Every collection you keep alive longer than a request becomes part of the **live data set** -- the memory that survives garbage collection. The live data set drives:
- **Heap size**, which drives **container memory limits** and therefore **cloud cost**
- **GC pause times and CPU** (more live objects = more marking work, more card scanning)
- **Startup and warm-up time** (loading a 2 GB reference map takes time and allocates aggressively)
- **Failure modes** (OOMKilled pods, `OutOfMemoryError: Java heap space`, GC death spirals)

### Why
Most developers think in elements. The JVM thinks in **objects**, and each object has a header, alignment padding and references. A `HashMap<Long, Long>` does not store 16 bytes per entry (two longs) -- it stores roughly **80+ bytes per entry**, because each entry is three or four separate objects.

### How
Learn the layout rules once (Section 15.2), memorize a small table of per-entry costs (Section 15.4), and verify with JOL and heap histograms (Section 15.5).

## 15.2 Object Layout Fundamentals (HotSpot, 64-bit)

```
+--------------------------------------------------+
| Mark word (8 bytes)                              |  hash code, lock state, GC age
+--------------------------------------------------+
| Class pointer (4 bytes compressed / 8 bytes)     |  which class this object is
+--------------------------------------------------+
| Array length (4 bytes, arrays only)              |
+--------------------------------------------------+
| Fields (primitives and references)               |
+--------------------------------------------------+
| Padding up to a multiple of 8 bytes              |
+--------------------------------------------------+
```

| JVM configuration | Header (object) | Header (array) | Reference size | Typical when |
|---|---|---|---|---|
| Compressed oops + compressed class pointers (default) | 12 bytes | 16 bytes | 4 bytes | Heap below ~32 GB |
| No compressed oops | 12-16 bytes | 16-20 bytes | 8 bytes | Heap of ~32 GB or more, or `-XX:-UseCompressedOops` |
| Compact object headers (JDK 25, `-XX:+UseCompactObjectHeaders`) | 8 bytes | 12 bytes | 4 bytes | Opt-in on recent JDKs |

All numbers in this chapter assume the **default configuration** (12-byte header, 4-byte references, 8-byte alignment). Exact values depend on JVM version and flags -- treat them as approximate and verify with JOL.

### The 32 GB Cliff
With compressed oops, a 32-bit reference is shifted by 3 bits (8-byte alignment), so it can address 2^32 x 8 = 32 GB. Cross that limit and every reference doubles to 8 bytes:

```
Heap -Xmx31g  -> compressed oops ON  -> HashMap.Node = 32 bytes
Heap -Xmx33g  -> compressed oops OFF -> HashMap.Node = 48 bytes (approx.)

Result: a reference-heavy application can hold LESS data at 33 GB than at 31 GB.
```

> **Architect's Note:** If a service needs between 32 GB and ~48 GB of heap, it is usually better to stay at 31 GB and shard, or to move bulk data off-heap, than to cross the compressed-oops boundary. Check with `java -XX:+PrintFlagsFinal -Xmx40g -version | grep UseCompressedOops`.

## 15.3 The Cost of Boxing

Collections store **references**, so primitives are boxed:

| Type | Shallow size | Notes |
|---|---|---|
| `int` in `int[]` | 4 bytes | No object |
| `Integer` | 16 bytes | 12 header + 4 value; values -128..127 are cached by `Integer.valueOf` |
| `long` in `long[]` | 8 bytes | No object |
| `Long` | 24 bytes | 12 header + 8 value + 4 padding; -128..127 cached |
| `Double` | 24 bytes | Never cached |
| `Boolean` | 16 bytes | Only two instances when using `Boolean.valueOf` / autoboxing |
| Reference to any of the above | 4 bytes | Plus the object itself |

```java
// 1,000,000 ints, three ways (approximate, compressed oops)
int[] primitive = new int[1_000_000];               // ~4 MB
Integer[] boxed = new Integer[1_000_000];           // ~4 MB array + up to ~16 MB of Integer objects
List<Integer> list = new ArrayList<>(1_000_000);    // ~4 MB array + ~16 MB Integers + 24 bytes list
```

So `List<Integer>` costs roughly **5x** an `int[]` for large values, and every element access is a pointer dereference to a separately allocated object.

## 15.4 Per-Entry Footprint Reference Table

The table shows the **structural** cost per element/entry, excluding the key and value objects themselves (compressed oops, default load factor).

| Collection | Internal object per entry | Structural bytes per entry (approx.) | Notes |
|---|---|---|---|
| `ArrayList<E>` | none (slot in `Object[]`) | 4 - 6 | Up to 50% slack after growth; `trimToSize()` removes it |
| `ArrayDeque<E>` | none (slot in `Object[]`) | 4 - 8 | Circular array with spare capacity |
| `LinkedList<E>` | `Node` (item, next, prev) = 24 bytes | 24 | Plus no locality (Chapter 16) |
| `HashMap<K,V>` | `Node` (hash, key, value, next) = 32 bytes | 37 - 43 | Table slot 4 bytes / load factor, rounded to power of two |
| `HashSet<E>` | same `HashMap.Node` | 37 - 43 | Value is a shared `PRESENT` object |
| `LinkedHashMap<K,V>` | `Entry` (+ before, after) = 40 bytes | 45 - 51 | Extra 8 bytes for the doubly linked list |
| `TreeMap<K,V>` | `Entry` (key, value, left, right, parent, color) = 40 bytes | 40 | No table, but O(log n) pointer chasing |
| `ConcurrentHashMap<K,V>` | `Node` = 32 bytes | 37 - 43 | Plus counter cells under contention |
| Treeified `HashMap` bin | `TreeNode` = ~56 bytes | ~60 | Only in colliding bins |
| `EnumMap<K,V>` | none | 4 per enum constant | Array indexed by ordinal |
| `EnumSet<E>` (<= 64 constants) | none | 1 bit | Single `long` bitmask |
| fastutil `Int2IntOpenHashMap` | none | ~11 - 21 | Two `int[]` arrays, open addressing |

### Worked Example: 10 Million `Long -> Long` Entries

```
java.util.HashMap<Long, Long>
  HashMap.Node                      32 bytes
  Long key                          24 bytes
  Long value                        24 bytes
  table slot (2^24 slots / 10M)     ~6.7 bytes
  ----------------------------------------------
  Total per entry                   ~87 bytes   -> ~870 MB for 10M entries

fastutil Long2LongOpenHashMap (expected 10M, load factor 0.75)
  key long[2^24] + value long[2^24] = 2 x 134 MB = ~268 MB
  ----------------------------------------------
  Total per entry                   ~27 bytes   -> ~3x smaller, zero per-entry objects
```

### Worked Example: Strings as Keys

Since Java 9 (compact strings), a Latin-1 `String` is a `String` object plus a `byte[]`:

```
String object: 12 header + 4 value ref + 4 hash + 1 coder + 1 hashIsZero = 22 -> 24 bytes
byte[] for 10 ASCII chars: 16 header + 10 data = 26 -> 32 bytes
                                                 ---------
A 10-character SKU string                        ~56 bytes

HashMap<String, ProductDTO> entry with 10-char key:
  Node 32 + table ~6 + String 56 = ~94 bytes BEFORE counting the ProductDTO
```

> **Production Insight:** For maps with millions of short string keys, the keys often cost more than the map structure. Options: intern-like canonicalization of repeated keys (only for low-cardinality values), converting numeric-looking IDs to `long` and using a primitive map, or encoding composite keys into a single `long`.

## 15.5 Measuring Instead of Guessing: JOL and Heap Histograms

### JOL (Java Object Layout)

```xml
<dependency>
    <groupId>org.openjdk.jol</groupId>
    <artifactId>jol-core</artifactId>
    <version>0.17</version>
    <scope>test</scope>
</dependency>
```

```java
import org.openjdk.jol.info.ClassLayout;
import org.openjdk.jol.info.GraphLayout;
import org.openjdk.jol.vm.VM;

public class FootprintProbe {
    public static void main(String[] args) {
        System.out.println(VM.current().details());   // header size, oop mode, alignment

        // Shallow layout of a single class
        System.out.println(ClassLayout.parseClass(Class.forName("java.util.HashMap$Node"))
                                      .toPrintable());

        // Deep (retained) footprint of a populated structure
        Map<Long, Long> map = new HashMap<>();
        for (long i = 0; i < 100_000; i++) map.put(i, i);
        GraphLayout graph = GraphLayout.parseInstance(map);
        System.out.println(graph.toFootprint());       // per-class counts and sizes
        System.out.printf("bytes/entry = %.1f%n", (double) graph.totalSize() / map.size());
    }
}
```

Typical `toFootprint()` output (illustrative, will vary by JDK):

```
java.util.HashMap@...d footprint:
     COUNT       AVG       SUM   DESCRIPTION
         1   1048592   1048592   [Ljava.util.HashMap$Node;
    199872        24   4796928   java.lang.Long
    100000        32   3200000   java.util.HashMap$Node
         1        48        48   java.util.HashMap
    299874             9045568   (total)
```

Note that only ~199,872 `Long` objects exist for 200,000 boxed values: the values 0..127 come from the `Long` cache and are shared between key and value.

> **Architect's Note:** On recent JDKs, JOL may print warnings about attaching to itself or about field offsets. Run it in a unit test or a small scratch module, not in production. It is a design-time tool; the production equivalents are heap histograms and heap dumps.

### Heap Histograms in Production

```bash
# Live-object histogram (triggers a full GC -- use carefully on large heaps)
jcmd <pid> GC.class_histogram | head -30

#  num     #instances         #bytes  class name
#    1:      42000000     1344000000  java.util.HashMap$Node
#    2:      41000000      984000000  java.lang.Long
#    3:             1      268435472  [Ljava.util.HashMap$Node;
```

**Reading it like an architect:** if `HashMap$Node`, `Long`, `Integer` or `String` dominate the top of the histogram, you have a **data-structure problem**, not a "need more heap" problem.

## 15.6 Capacity Planning and Presizing Math

### HashMap / HashSet / LinkedHashMap Rules

```
table length   = smallest power of two >= requested capacity (tableSizeFor)
threshold      = table length x loadFactor (default 0.75)
resize trigger = when size exceeds threshold, table doubles and every entry is re-bucketed
allocation     = table allocated lazily on first put (constructor only records the size)
```

| Code | Table length | Threshold | Holds 1,000 entries without resize? |
|---|---|---|---|
| `new HashMap<>()` | 16 -> grows | 12 -> grows | No: 7 resizes (16 to 2048) |
| `new HashMap<>(1000)` | 1024 | 768 | No: resizes at entry 769 |
| `new HashMap<>(1334)` | 2048 | 1536 | Yes |
| `HashMap.newHashMap(1000)` (Java 19+) | 2048 | 1536 | Yes -- computes ceil(1000 / 0.75) for you |
| `HashSet.newHashSet(1000)` / `LinkedHashMap.newLinkedHashMap(1000)` (Java 19+) | 2048 | 1536 | Yes |

Number of resizes when growing from the default to N entries: about log2(N / 12). For 1 million entries that is ~17 full rehashes, each touching every entry inserted so far.

### ArrayList Rules

```
new ArrayList<>()      -> shares an empty array; first add allocates 10 slots
growth                 -> newCapacity = old + old/2 (1.5x)
new ArrayList<>(n)     -> allocates n slots EAGERLY (unlike HashMap)
resizes 10 -> 1,000,000 elements: ~29 grow operations, ~2M element copies in total
```

### The Opposite Mistake: Over-Presizing

```java
// ANTI-PATTERN: "presize generously" in a hot path
public List<ErrorDTO> validate(Request req) {
    List<ErrorDTO> errors = new ArrayList<>(10_000); // 40 KB allocated EVERY request
    ...                                               // usually 0-3 errors
    return errors;
}
// At 5,000 requests/s that is ~200 MB/s of pure garbage.
```

| Situation | Presize? |
|---|---|
| Size known exactly (converting a list of entities to DTOs) | Yes, exact size |
| Size estimable (rows from a query with LIMIT 500) | Yes, the estimate |
| Usually tiny, occasionally huge | No -- use default, or `List.of()` for the empty case |
| Long-lived map loaded once at startup with N entries | Yes, `HashMap.newHashMap(N)`, then consider `Map.copyOf` |

### Capacity Planning Worksheet

```
Example: in-process product catalog cache

  Entries (N)                      : 2,000,000 products
  Key                              : String SKU, 12 chars          ~56 bytes
  Map structure (HashMap)          : Node + table slot              ~38 bytes
  Value (ProductDTO retained size) : measured with JOL / MAT       ~420 bytes
  ---------------------------------------------------------------------------
  Per entry                                                         ~514 bytes
  Live data                        : 2M x 514                       ~1.0 GB

  Headroom rule of thumb           : keep live data around 30-50% of max heap
  Suggested heap                   : ~2.5 - 3 GB for this cache alone
  Container                        : heap is typically ~60-75% of container memory
                                     (MaxRAMPercentage), plus metaspace, threads,
                                     direct buffers, code cache
```

> **Architect's Note:** Always do this arithmetic in the design review. If the number comes out above a few hundred MB per pod, ask: can it be bounded (Chapter 20), sharded, moved to Redis, stored off-heap, or represented with primitive collections (Chapter 22)? A 1 GB per-pod cache multiplied by 40 pods is 40 GB of RAM you are paying for.

---

# Chapter 16: Collections, Garbage Collection, and CPU Caches

> **Goal:** Understand the second-order costs of collections: what large and long-lived collections do to the garbage collector, and why memory layout often matters more than Big-O.

## 16.1 How Collections Interact with Generational GC

```
Young generation (Eden + Survivors)       Old generation
+----------------------------------+      +-------------------------------------+
| short-lived: request DTO lists,  |      | long-lived: caches, registries,     |
| stream intermediates, temp maps  |      | reference data maps, session maps   |
+----------------------------------+      +-------------------------------------+
         cheap to collect                     expensive to mark, compact, scan
```

| Collection lifetime | GC behaviour | Design implication |
|---|---|---|
| Request-scoped (dies young) | Almost free; young GC only copies survivors | Allocation rate matters, not size |
| Long-lived, rarely mutated | Promoted once, then mostly idle | Ideal for caches and reference data |
| Long-lived, constantly mutated | Every put of a young object into an old map creates an old-to-young reference that GC must track (card table / remembered sets) | Hidden young-GC cost proportional to mutation rate |
| Huge single arrays | May be "humongous" in G1 (Section 16.2) | Presize, chunk, or tune region size |

### The Snapshot-Swap Pattern for Reference Data
Instead of mutating a long-lived map in place, build a new immutable map and swap the reference. Readers never lock, and the old map becomes garbage in one piece.

```java
@Component
public class CurrencyRateRegistry {

    private volatile Map<String, BigDecimal> rates = Map.of();

    @Scheduled(fixedDelay = 60_000)
    public void refresh() {
        List<RateRow> rows = rateClient.fetchAll();
        Map<String, BigDecimal> next = HashMap.newHashMap(rows.size());
        for (RateRow r : rows) next.put(r.currency(), r.rate());
        rates = Map.copyOf(next);          // immutable, safely published via volatile
    }

    public BigDecimal rate(String currency) {
        BigDecimal r = rates.get(currency);   // single volatile read, no lock
        if (r == null) throw new UnknownCurrencyException(currency);
        return r;
    }
}
```

> **Production Insight:** This pattern removes locking, removes partial-update visibility bugs, and gives the GC one large dead object graph instead of a steady trickle of old-to-young references. It costs 2x memory during the swap -- include that in capacity planning.

## 16.2 Humongous Objects in G1

### What
G1 divides the heap into equal regions (1 MB to 32 MB by default ergonomics, chosen as roughly heap / 2048, power of two). Any single object of **half a region or more** is **humongous**: it is allocated directly in contiguous old-generation regions.

| Max heap | Default region size (approx.) | Humongous threshold | `Object[]` slots that become humongous (4-byte refs) |
|---|---|---|---|
| 2 GB | 1 MB | 512 KB | ~131,000 |
| 4 GB | 2 MB | 1 MB | ~262,000 |
| 8 GB | 4 MB | 2 MB | ~524,000 |
| 16 GB | 8 MB | 4 MB | ~1,048,000 |
| 32 GB+ | 16-32 MB | 8-16 MB | millions |

### Why It Hurts Collections
- An `ArrayList` growing to 1 million elements reallocates its backing array at each 1.5x step. Every large intermediate array can be humongous, and each becomes garbage after the next grow.
- A `HashMap` table of 2^18 or more slots (reached at roughly 98,000 entries) is a single humongous array, and **every resize** allocates a new one twice as large.
- Humongous allocations can trigger concurrent cycles early (GC cause `G1 Humongous Allocation`), fragment the heap and, in the worst case, lead to evacuation failures and full GCs.
- Reclaiming humongous objects depends on JDK version and object type (eager reclaim historically focused on primitive arrays); do not assume they die as cheaply as young objects.

### Diagnosis

```bash
# GC logging (JDK 9+ unified logging)
-Xlog:gc*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=10,filesize=50m

# Look for lines such as:
#   Pause Young (Concurrent Start) (G1 Humongous Allocation)
#   Humongous regions: 120->118
```

### Mitigations (in order of preference)
1. **Do not materialize huge collections** -- stream or page (Chapter 19).
2. **Presize** so the array is allocated once at the final size, not 20 times on the way up.
3. **Chunk**: a `List<List<T>>` of 10,000-element chunks keeps every array small.
4. **Primitive arrays** for numeric data (`long[]` reclaims more easily and is 3-5x smaller).
5. **Tune** `-XX:G1HeapRegionSize` (power of two) so typical large arrays fall below half a region -- a last resort that affects the entire heap.

## 16.3 Shallow Heap vs Retained Heap

Heap analyzers (Eclipse MAT, VisualVM, IntelliJ profiler) report two sizes:

```
                 HashMap (shallow 48 bytes, retained 1.2 GB)
                    |
                 Node[] table (shallow 8 MB)
                 /     |      \
            Node     Node     Node  ...  (32 bytes each)
             |  \
           key   value -> ProductDTO -> List<Variant> -> ...
```

- **Shallow heap:** the object itself (the `HashMap` instance is only ~48 bytes).
- **Retained heap:** everything that would be freed if this object became unreachable.
- **Dominator tree:** object X dominates Y if every path from GC roots to Y goes through X. MAT's dominator tree sorted by retained size is the fastest way to find "the one map that holds 70% of the heap".

> **Architect's Note:** In a heap-dump review, start from the dominator tree, find the largest collection, then use "Path to GC Roots (exclude weak/soft references)" to see **who keeps it alive** -- usually a static field, a Spring singleton, a `ThreadLocal`, or an executor queue.

## 16.4 Collections as Memory Leaks

Java has no dangling pointers, so a "leak" means **reachable but useless** objects. Nearly all of them live in collections:

| Leak pattern | Typical code | Fix |
|---|---|---|
| Unbounded cache | `static Map<String, Result> CACHE = new ConcurrentHashMap<>()` | Bounded cache with eviction (Caffeine) |
| Listener / callback registry | `listeners.add(this)` without remove | Explicit unregister, lifecycle hooks, weak listeners |
| `ThreadLocal` holding collections in pooled threads | `ThreadLocal<Map<...>>` never `remove()`d | `try { ... } finally { tl.remove(); }` |
| Unbounded executor queue | `Executors.newFixedThreadPool(n)` under overload | Bounded `ArrayBlockingQueue` + rejection policy |
| Keys from user input | Map keyed by URL, query string, header value | Normalize keys, bound cardinality |
| Metrics with high-cardinality tags | `Tags.of("userId", id)` | Never tag with unbounded values |
| `WeakHashMap` whose values reference keys | value holds the key -> never collected | Do not reference the key from the value |
| Class/ClassLoader keys in app servers | static map keyed by `Class<?>` across redeploys | `ClassValue`, weak keys, clear on undeploy |

## 16.5 CPU Caches: The Real Reason ArrayList Beats LinkedList

### Latency Ladder (approximate, modern x86 server)

| Access | Latency | Relative |
|---|---|---|
| L1 cache hit | ~1 ns | 1x |
| L2 cache hit | ~3-5 ns | ~4x |
| L3 cache hit | ~10-20 ns | ~15x |
| Main memory (DRAM) | ~60-100 ns | ~80x |

A cache line is typically **64 bytes**. Hardware prefetchers detect sequential access and fetch the next lines before you ask.

```
int[] / ArrayList backing array (references are contiguous):
  [r0 r1 r2 ... r15] [r16 ... r31] ...      one cache line = 16 compressed references
   ^ sequential -> prefetcher streams memory ahead of the loop

LinkedList:
  Node@0x1000 -> Node@0x8F40 -> Node@0x2A10 -> Node@0x77C0 ...
   ^ every next pointer is a dependent load: the CPU cannot fetch node k+1
     until node k arrives from memory  ("pointer chasing")
```

### Consequences You Can Use in Design Reviews
1. **`ArrayList.add(index, e)` in the middle is O(n) but fast**: `System.arraycopy` moves contiguous memory at many GB/s. Shifting 10,000 references (~40 KB) takes on the order of a few microseconds.
2. **`LinkedList` insertion is O(1) only once you are at the node** -- and getting there is an O(n) walk of cache misses. In practice ArrayList wins for nearly all list sizes and access patterns.
3. **`ArrayList<Integer>` is also pointer chasing.** The array of references is contiguous but each `Integer` is elsewhere. For numeric hot loops, `int[]` or a primitive collection can be several times faster.
4. **HashMap iteration cost is proportional to capacity + size**, not size alone. A map presized for 1 million entries that holds 50 entries still scans a 1M-slot table on every iteration.
5. **`HashMap.clear()` is O(capacity)** -- it nulls every slot. Reusing a huge map across requests with `clear()` can be slower than allocating a fresh small one.
6. **TreeMap is pointer chasing too** (~log2(n) dependent loads per lookup). For read-mostly sorted data, a sorted array + `Arrays.binarySearch` is far more cache-friendly.

> **Architect's Note:** Big-O tells you how cost **scales**; memory layout tells you the **constant factor**, which can be 10-100x. When two structures have the same complexity, prefer the one with contiguous memory and fewer objects.

---

# Chapter 17: Hashing in Production and Hash Flooding Defense

> **Goal:** Treat `hashCode()` as a performance-critical and security-relevant function, not boilerplate.

## 17.1 What a Production-Grade hashCode Looks Like

| Property | Why it matters | Violation example |
|---|---|---|
| Consistent with `equals` | Otherwise lookups miss | Overriding only `equals` |
| Stable while in a collection | Otherwise "phantom" entries | Hash over mutable fields |
| Well distributed | Otherwise long chains / trees | `return x ^ y;` for points |
| Cheap | Called on every put/get | Hashing a large nested list each call |
| Value-based for value types | Otherwise equal values miss | Default `Object.hashCode()` on a DTO used as a key |

### Distribution Failures That Pass Code Review

```java
// 1. XOR of correlated fields: every point on the diagonal hashes to 0
record Point(int x, int y) {
    @Override public int hashCode() { return x ^ y; }   // (1,1),(2,2),(3,3) -> 0
}

// 2. Low-entropy field only: millions of orders, 5 statuses -> 5 distinct hashes
@Override public int hashCode() { return status.hashCode(); }

// 3. Long.hashCode folds high and low halves: (int)(v ^ (v >>> 32))
//    Keys built as (tenantId << 32 | tenantId) all hash to 0.
long key = ((long) tenantId << 32) | tenantId;

// 4. Values that are always multiples of 1000 (seconds stored as millis) have
//    constant low bits. HashMap mixes high bits into low bits (h ^ h >>> 16),
//    which helps, but hand-written tables using (h & mask) directly suffer.
```

### Good Defaults

```java
// Java 16+ records generate equals/hashCode from all components
public record OrderLineKey(long orderId, int lineNo) { }

// Hand-written, allocation-free composite hash for hot paths
@Override
public int hashCode() {
    int h = Long.hashCode(orderId);
    h = 31 * h + lineNo;
    return h;
}

// Objects.hash(a, b, c) is fine for most code, but it allocates a varargs
// array and boxes primitives; escape analysis often removes this, but not always.
```

> **Architect's Note:** For immutable keys that are hashed millions of times (for example, complex composite keys in a pricing engine), compute the hash once in the constructor and store it in a final field -- exactly what `String` does with its cached `hash`.

## 17.2 Equality Traps That Corrupt Collections

| Type | Trap | Safe approach |
|---|---|---|
| `BigDecimal` | `new BigDecimal("1.0").equals(new BigDecimal("1.00"))` is false (scale differs) but `compareTo` is 0. `HashSet` keeps both, `TreeSet` keeps one | Normalize with `stripTrailingZeros()` or a fixed `setScale`, or key by minor units (`long` cents) |
| `Double` / `Float` | `Double.equals` treats `NaN` as equal to itself and `0.0` as different from `-0.0` -- the opposite of `==` | Avoid floating-point keys; use scaled `long` |
| Arrays | `int[]` / `byte[]` use identity equals and hashCode | Wrap in a class using `Arrays.equals`/`Arrays.hashCode`, or use `List` |
| Case-insensitive strings | `"ID"` and `"id"` are different keys | Normalize with `toLowerCase(Locale.ROOT)` or use `new TreeMap<>(String.CASE_INSENSITIVE_ORDER)` |
| Locale-sensitive normalization | `"TITLE".toLowerCase()` under a Turkish default locale produces a dotless i | Always pass `Locale.ROOT` when normalizing keys |
| JPA entities | Generated id is null before persist | See Section 19.3 |
| `java.net.URL` | `equals`/`hashCode` may perform DNS resolution (blocking, network-dependent) | Use `java.net.URI` as keys |

## 17.3 Hash Flooding (Algorithmic Complexity DoS)

### What
An attacker sends input whose keys all collide, turning O(1) hash operations into O(n), so inserting n keys costs O(n^2) CPU. A request of a few hundred kilobytes can occupy a CPU core for seconds.

### Why It Is Easy Against `String`
`String.hashCode()` is deterministic and documented: `s[0]*31^(n-1) + ... + s[n-1]`. `"Aa"` and `"BB"` both hash to 2112, so any concatenation of k such blocks yields 2^k distinct colliding strings:

```
"AaAa", "AaBB", "BBAa", "BBBB"                     -> same hash
16 blocks -> 65,536 distinct keys with the SAME hashCode
```

### Where Attacker-Controlled Keys Enter Maps

```
HTTP request
  +--> query/form parameters   -> servlet container parameter map
  +--> headers / cookies       -> header maps
  +--> JSON body               -> Map<String, Object> or JsonNode object fields
  +--> multipart field names
  +--> your own code: groupingBy(userSuppliedField), HashSet of user tags, ...
```

### What Java 8 Treeification Does and Does Not Fix

| Key type | Colliding bin behaviour (table >= 64 slots) | Worst-case lookup |
|---|---|---|
| `Comparable` keys of the same class (e.g. `String`) | Red-black tree ordered by hash, then `compareTo` | O(log n) |
| Non-comparable keys with equal hashes | Tree cannot order them; lookups may have to search both subtrees | Can degrade towards O(n) |
| Small table (< 64 slots) | Resizes instead of treeifying | O(n) until resized |

Treeification turns a catastrophe into a slowdown: building trees and comparing long colliding strings still burns CPU. It is a **safety net**, not a defense.

### Defense in Depth

```java
// 1. Limit parameter count and form size at the container edge (embedded Tomcat)
@Bean
WebServerFactoryCustomizer<TomcatServletWebServerFactory> tomcatLimits() {
    return factory -> factory.addConnectorCustomizers(connector -> {
        connector.setMaxParameterCount(1_000);     // check your Tomcat version's default
        connector.setMaxPostSize(2 * 1024 * 1024); // 2 MB form posts
    });
}

// 2. Bound JSON input (Jackson 2.15+)
@Bean
Jackson2ObjectMapperBuilderCustomizer jsonLimits() {
    return builder -> builder.postConfigurer(mapper ->
        mapper.getFactory().setStreamReadConstraints(
            StreamReadConstraints.builder()
                .maxNestingDepth(64)
                .maxStringLength(1_000_000)
                .build()));
}

// 3. Bind to typed DTOs, not Map<String, Object>.
//    A DTO with fixed fields never builds a map keyed by attacker strings.
public record CreateOrderRequest(@NotBlank String customerId,
                                 @Size(max = 200) List<@Valid LineRequest> lines) { }

// 4. For internal maps keyed by untrusted strings at very high volume, derive keys
//    with a secret-seeded hash such as SipHash (Guava: Hashing.sipHash24(k0, k1)),
//    so collisions cannot be precomputed offline.
```

> **Production Insight:** Most hash-flooding incidents look like "CPU at 100%, latency up, no errors, request rate normal". A profiler (JFR or async-profiler) shows time in `String.equals`, `HashMap.putVal` or `HashMap$TreeNode.find`. Whenever CPU rises without a matching rise in request rate, inspect payload shapes and sizes.

## 17.4 Detecting Bad Hashing in a Running System

```bash
# TreeNodes exist only in bins with 8+ collisions on a table of 64+ slots.
# Many of them in a histogram means a weak hashCode (or an attacker) is colliding keys.
jcmd <pid> GC.class_histogram | grep -E 'HashMap\$TreeNode|ConcurrentHashMap\$TreeNode'
```

| Signal | Interpretation |
|---|---|
| A handful of `TreeNode`s | Normal randomness in very large maps |
| Thousands of `TreeNode`s, steady | Poor `hashCode` on some key type -- find the owning map via heap dump |
| `TreeNode` count rising with traffic | Possible hash flooding from request data |
| Profiler hot in `equals` of your key class | Long chains: many keys share a hash |

---

# Chapter 18: Immutability, Defensive Copying, and Sequenced Collections

> **Goal:** Use immutability as an architectural tool for correctness and thread-safety, know the exact semantics of each "unmodifiable" API, and adopt Java 21 sequenced collections correctly.

## 18.1 The Unmodifiable Spectrum

| API | Copy or view? | Nulls allowed? | Reflects later changes to source? | Notes |
|---|---|---|---|---|
| `Collections.unmodifiableList(list)` | View | Yes | **Yes** | Read-only window; the owner can still mutate |
| `List.copyOf(coll)` (Java 10) | Copy | No (NPE) | No | May return the argument itself if it is already an immutable list |
| `List.of(...)` (Java 9) | New | No (NPE) | n/a | Even `contains(null)` throws NPE |
| `Stream.toList()` (Java 16) | New | **Yes** | n/a | Unmodifiable |
| `Collectors.toList()` | New | Yes | n/a | Currently an `ArrayList`; mutability is NOT guaranteed by the spec |
| `Collectors.toUnmodifiableList()` (Java 10) | New | No (NPE) | n/a | |
| `Arrays.asList(array)` | View of the array | Yes | **Yes** (write-through) | Fixed size: `set` works, `add`/`remove` throw |
| Guava `ImmutableList.copyOf` | Copy | No | No | The type in the signature documents immutability |

```java
List<String> source = new ArrayList<>(List.of("a", "b"));

List<String> view = Collections.unmodifiableList(source);
List<String> copy = List.copyOf(source);

source.add("c");
System.out.println(view); // [a, b, c]  -- the view sees the change
System.out.println(copy); // [a, b]     -- a true snapshot
```

### Set.of and Map.of Iteration Order Is Deliberately Randomized

`Set.of` / `Map.of` (and their `copyOf` variants) iterate in an order that is **salted per JVM run**. Code that accidentally depends on that order passes locally and fails in CI or production.

```java
Set<String> roles = Set.of("ADMIN", "USER", "AUDITOR");
String header = String.join(",", roles);  // order differs between JVM runs!

// Deterministic alternatives
List<String> ordered = List.of("ADMIN", "USER", "AUDITOR");
SortedSet<String> sorted = new TreeSet<>(roles);
```

> **Production Insight:** Randomized order breaks snapshot tests, HTTP ETags computed over serialized JSON, cache keys built by joining set elements, and digital signatures over payloads. If output must be stable, use a `List`, a `LinkedHashSet`, or sort explicitly.

## 18.2 Defensive Copying at API Boundaries

### Why
Any collection that crosses an ownership boundary (public API, module boundary, event, cache entry, record) can be mutated by the other side later -- possibly from another thread. Defensive copies make an object's state **owned** and **thread-safe by construction**.

### Records and Value Objects

```java
public record OrderPlacedEvent(String orderId,
                               List<LineItem> items,
                               Map<String, String> attributes) {
    public OrderPlacedEvent {
        Objects.requireNonNull(orderId, "orderId");
        items = List.copyOf(items);            // rejects nulls, takes a snapshot
        attributes = Map.copyOf(attributes);   // cheap if already immutable
    }
}
```

### Aggregates and Entities: Encapsulate, Do Not Expose

```java
public class ShoppingCart {
    private final List<CartLine> lines = new ArrayList<>();

    public List<CartLine> getLines() {
        return Collections.unmodifiableList(lines);   // read-only view, zero copy
    }

    public void addLine(CartLine line) {               // invariants enforced here
        if (lines.size() >= 100) throw new CartFullException();
        lines.add(line);
    }
}
```

| Boundary | Recommended technique | Cost |
|---|---|---|
| Record / value object constructor | `List.copyOf` / `Map.copyOf` | One copy at creation |
| Aggregate getter (owner keeps mutating) | `Collections.unmodifiableList` view | Zero copy, but caller sees future changes |
| Data shared across threads | Immutable copy + `final`/`volatile` reference | One copy per change |
| Hot path with trusted internal callers | Document ownership, skip the copy | None -- but requires discipline |

> **Architect's Note:** Immutability of a collection is **shallow**. `List.copyOf(listOfMutableOrders)` still lets callers mutate each `Order`. Deep immutability requires immutable element types (records with immutable fields). This is a strong argument for modelling value objects as records.

## 18.3 Sequenced Collections (Java 21, JEP 431)

### What
Java 21 adds three interfaces that give every collection with a defined encounter order a uniform API for both ends and a reversed view.

```
                SequencedCollection<E>
               /          |            \
           List<E>     Deque<E>     SequencedSet<E>
                                     /          \
                         LinkedHashSet     SortedSet -> NavigableSet

                SequencedMap<K,V>
                 /             \
         LinkedHashMap        SortedMap -> NavigableMap
```

| Interface | Key methods |
|---|---|
| `SequencedCollection<E>` | `addFirst`, `addLast`, `getFirst`, `getLast`, `removeFirst`, `removeLast`, `reversed()` |
| `SequencedSet<E>` | `reversed()` returning a `SequencedSet` |
| `SequencedMap<K,V>` | `firstEntry`, `lastEntry`, `pollFirstEntry`, `pollLastEntry`, `putFirst`, `putLast`, `reversed`, `sequencedKeySet`, `sequencedValues`, `sequencedEntrySet` |

### Why
Before Java 21, "get the last element" had a different spelling per type: `list.get(list.size() - 1)`, `deque.getLast()`, `sortedSet.last()`, and for `LinkedHashSet` / `LinkedHashMap` there was no direct way at all (you iterated to the end).

### How

```java
List<Order> orders = repository.findRecent();
Order newest = orders.getFirst();          // instead of orders.get(0)
Order oldest = orders.getLast();           // instead of orders.get(orders.size() - 1)

for (Order o : orders.reversed()) { ... }  // reversed VIEW, no copy

LinkedHashMap<String, Instant> recentLogins = new LinkedHashMap<>();
recentLogins.putLast("alice", Instant.now());
Map.Entry<String, Instant> oldestLogin = recentLogins.firstEntry();
recentLogins.pollFirstEntry();             // remove the oldest

LinkedHashSet<String> tags = new LinkedHashSet<>(List.of("b", "c"));
tags.addFirst("a");                        // [a, b, c] -- moves to the front if present

SequencedMap<String, Instant> readOnly = Collections.unmodifiableSequencedMap(recentLogins);
```

### Semantics and Caveats

| Situation | Behaviour |
|---|---|
| `getFirst()` / `getLast()` on an empty collection | `NoSuchElementException` (not `null`) |
| `addFirst` on `ArrayList` | Works, but O(n) -- shifts all elements |
| `putFirst` / `addFirst` on `TreeMap` / `TreeSet` | `UnsupportedOperationException` -- position is defined by the comparator |
| `List.of(...).getFirst()` | Works; mutators throw `UnsupportedOperationException` |
| `reversed()` | Live view; writes through where the source supports it |
| `HashSet` / `HashMap` | Not sequenced -- no defined order |

> **Architect's Note:** Upgrading to Java 21 can surface **compatibility issues**: custom classes that implement both `List` and `Deque` may need to override `reversed()` to resolve the conflicting return types, and code in other JVM languages (notably Kotlin) that called library extension functions named `getFirst()`/`removeFirst()` may now bind to the new JDK methods and then fail with `NoSuchMethodError` when run on an older JDK. Compile and test against the runtime you deploy.

---

# Chapter 19: Collections Across Architecture Layers (JPA, JSON, Pagination)

> **Goal:** Choose and shape collections per layer, avoid the Hibernate collection traps that cause duplicate rows, lost updates and OOMs, and stop loading unbounded result sets into memory.

## 19.1 Collections Per Layer

```
+------------------+   immutable List<Dto>, Page/Slice/Window, never entities,
|  Web / API       |   deterministic order, bounded size
+--------+---------+
         |
+--------v---------+   domain collections encapsulated in aggregates,
|  Service/Domain  |   invariants enforced by methods, records for values
+--------+---------+
         |
+--------v---------+   Hibernate-managed PersistentBag / PersistentSet /
|  Persistence     |   PersistentList -- lazy, session-bound, equality-sensitive
+--------+---------+
         |
+--------v---------+   streams, cursors, batches -- never "load all"
|  Database / IO   |
+------------------+
```

| Layer | Do | Do not |
|---|---|---|
| API (controller) | Return `List<Dto>` built with `Stream.toList()`; paginate; cap page size | Return entities, return unbounded lists, expose a `Set` with unstable order |
| Service | Accept `Collection`/`List` interfaces; return immutable results | Leak mutable internal state; return `null` instead of an empty collection |
| Domain | Encapsulate collections; mutate through behaviour methods | Public setters for collections |
| Persistence | Map associations deliberately (`Set` vs `List` vs `@OrderColumn`) | Replace managed collection instances; rely on eager fetching |
| Messaging | Records with `List.copyOf`; bound message size | Serialize huge collections into one message |

## 19.2 Hibernate Collection Semantics

| Java mapping | Hibernate wrapper | Semantics | Watch out for |
|---|---|---|---|
| `List<T>` without `@OrderColumn` | `PersistentBag` | Unordered, duplicates allowed | Cannot join-fetch two bags in one query (`MultipleBagFetchException`) |
| `List<T>` with `@OrderColumn` | `PersistentList` | Indexed, order persisted | Reordering updates the index column of many rows |
| `Set<T>` | `PersistentSet` | Unique by `equals`/`hashCode` | Needs a correct, stable `equals`/`hashCode` (19.3) |
| `SortedSet<T>` + `@SortNatural`/`@SortComparator` | `PersistentSortedSet` | In-memory sort | Sorted in Java after loading, not in SQL |
| `@OrderBy("createdAt DESC")` | bag or set | SQL `ORDER BY` on load | Order is not maintained for elements added later in memory |
| `@ElementCollection List<T>` (no order column) | `PersistentBag` | Value collection | A change may delete and re-insert ALL rows of the collection |

### Trap 1: Fetching Multiple Bags

```java
// Throws MultipleBagFetchException: two List (bag) associations fetched together
@Query("select o from Order o join fetch o.lines join fetch o.payments where o.id = :id")
Optional<Order> findFull(Long id);
```

Changing both to `Set` makes the exception go away but produces a **Cartesian product** (lines x payments rows). Production-grade options:
1. Fetch one collection per query (Hibernate merges them into the same persistence context).
2. Use `@BatchSize(size = 50)` or `hibernate.default_batch_fetch_size` for lazy collections.
3. Use DTO projections for read models instead of entity graphs.

### Trap 2: Replacing a Managed Collection

```java
// WRONG: replaces Hibernate's PersistentBag with a plain ArrayList.
// With orphanRemoval = true this fails with
// "A collection with cascade=all-delete-orphan was no longer referenced by the owning entity instance"
order.setLines(newLines);

// RIGHT: mutate the managed instance (better still: domain methods addLine/removeLine)
order.getLines().clear();
order.getLines().addAll(newLines);
```

### Trap 3: Lazy Collections Outside the Transaction
`LazyInitializationException` appears when a lazy collection is touched after the session is closed (for example, during JSON serialization in the controller). Enabling `spring.jpa.open-in-view` hides it by keeping a database connection bound for the whole request, which hurts connection-pool capacity under load. Prefer explicit fetch plans (`@EntityGraph`, fetch joins) or DTO projections, and disable `open-in-view` in throughput-sensitive services.

## 19.3 equals and hashCode for JPA Entities

### The Problem

```java
Order order = new Order();                     // id == null
OrderLine line = new OrderLine(order, "SKU-1");
Set<OrderLine> lines = new HashSet<>();
lines.add(line);                               // hashed while id == null (id-based hashCode)

entityManager.persist(line);                   // id assigned -> hashCode changes
lines.contains(line);                          // false -- the entry sits in the wrong bucket
lines.remove(line);                            // false -- orphan is never deleted
```

Lombok `@Data` or `@EqualsAndHashCode` on entities makes it worse: the generated methods include **all fields**, including lazy collections (triggering queries or `LazyInitializationException`) and bidirectional references (`StackOverflowError` from infinite recursion).

### Production Patterns

| Strategy | equals | hashCode | Trade-off |
|---|---|---|---|
| Natural/business key (`@NaturalId`: ISBN, email, SKU) | Compare business key | Hash business key | Best, when an immutable business key exists |
| Generated id | Same class and non-null equal ids | **Constant per class** | Stable across persist; all instances share one bucket -- fine for association-sized sets, poor for huge sets |
| Application-assigned UUID at construction | Compare UUID | Hash UUID | Stable and well distributed; costs a UUID column and index |

```java
@Entity
public class OrderLine {
    @Id @GeneratedValue
    private Long id;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || Hibernate.getClass(this) != Hibernate.getClass(o)) return false;
        OrderLine other = (OrderLine) o;
        return id != null && id.equals(other.getId());   // use the getter: o may be a proxy
    }

    @Override
    public int hashCode() {
        return Hibernate.getClass(this).hashCode();       // constant and proxy-safe
    }
}
```

> **Architect's Note:** Pick one entity equality strategy for the whole codebase, write it into the coding standards, and enforce it with an ArchUnit rule or a review checklist item. Inconsistent entity equality is one of the most common sources of "duplicate child rows" and "orphan not deleted" bugs.

## 19.4 Collections and JSON (Jackson)

| Concern | Behaviour | Recommendation |
|---|---|---|
| Interface types on deserialization | `List` -> `ArrayList`, `Set` -> `HashSet`, `Map` -> `LinkedHashMap` | Fine; copy into immutable types in record constructors |
| Generic type erasure | `readValue(json, List.class)` yields a list of `LinkedHashMap` | Use `new TypeReference<List<OrderDto>>() {}` |
| Non-String map keys | Serialized via a key serializer (often `toString()`) | Use `String`/enum keys in API contracts, or register key (de)serializers |
| `null` vs empty collections | `null` fields appear as `null` | Return empty collections; `@JsonSetter(nulls = Nulls.AS_EMPTY)` on input |
| `HashSet` field order | Unstable across JVMs and versions | Use `List`, `LinkedHashSet`, or sort before serializing |
| Very large lists | Jackson streams output, but the list is already fully in memory | Stream from the source (19.5) |

```java
public record CustomerDto(
        String id,
        @JsonSetter(nulls = Nulls.AS_EMPTY) List<AddressDto> addresses) {

    public CustomerDto {
        addresses = addresses == null ? List.of() : List.copyOf(addresses);  // never null, immutable
    }
}

List<CustomerDto> customers = mapper.readValue(json, new TypeReference<List<CustomerDto>>() { });
```

## 19.5 Stop Loading Everything: Pagination and Streaming

### The Anti-Pattern

```java
@GetMapping("/export")
public List<OrderDto> export() {
    return orderRepository.findAll()                       // 1.2M managed entities
                          .stream().map(mapper::toDto).toList();   // + 1.2M DTOs + JSON buffer
}
```

Memory math: each managed entity also has a **loaded-state snapshot** kept for dirty checking, so 1.2M entities of ~1 KB can need 2-3 GB before the first byte is sent.

### Option A: Offset Pagination (simple, degrades with depth)

`Page<T>` issues an extra `count(*)` query; `Slice<T>` does not. `OFFSET 900000` makes the database read and discard 900,000 rows -- cost grows with page depth, and rows inserted concurrently shift between pages.

### Option B: Keyset (Seek) Pagination (stable and fast at any depth)

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findTop500ByIdGreaterThanOrderByIdAsc(Long lastSeenId);
}

@Transactional(readOnly = true)
public void processAll(Consumer<List<Order>> sink) {
    long lastId = 0L;
    List<Order> batch;
    do {
        batch = orderRepository.findTop500ByIdGreaterThanOrderByIdAsc(lastId);
        if (batch.isEmpty()) break;
        sink.accept(batch);
        lastId = batch.getLast().getId();      // Java 21 SequencedCollection
        entityManager.clear();                 // release the persistence context
    } while (batch.size() == 500);
}
```

Spring Data 3.1+ also offers the `Window<T>` / `ScrollPosition.keyset()` API for the same technique.

### Option C: Database Cursor Streaming

```java
public interface OrderRepository extends JpaRepository<Order, Long> {
    @QueryHints(@QueryHint(name = "org.hibernate.fetchSize", value = "500"))
    @Query("select o from Order o where o.status = :status")
    Stream<Order> streamByStatus(OrderStatus status);
}

@Transactional(readOnly = true)
public void exportCsv(OrderStatus status, Writer out) throws IOException {
    try (Stream<Order> orders = orderRepository.streamByStatus(status)) {  // MUST be closed
        Iterator<Order> it = orders.iterator();
        int n = 0;
        while (it.hasNext()) {
            Order o = it.next();
            out.write(toCsvLine(o));
            entityManager.detach(o);                // keep the persistence context flat
            if (++n % 1_000 == 0) out.flush();
        }
    }
}
```

> **Production Insight:** Cursor streaming is driver-specific. The PostgreSQL driver only honours fetch size inside a transaction (autocommit off); MySQL Connector/J needs `useCursorFetch=true` or its special streaming fetch size. Verify with a heap profile that memory stays flat -- otherwise the driver is silently buffering the entire result set.

### Option D: Streaming the HTTP Response

```java
@GetMapping(value = "/orders/export", produces = "application/x-ndjson")
public ResponseEntity<StreamingResponseBody> exportNdjson() {
    StreamingResponseBody body = out -> transactionTemplate.executeWithoutResult(tx -> {
        try (Stream<Order> orders = orderRepository.streamByStatus(OrderStatus.CLOSED)) {
            orders.forEach(o -> writeNdjsonLine(out, mapper.toDto(o)));
        }
    });
    return ResponseEntity.ok(body);
}
```

`StreamingResponseBody` runs on a different thread than the controller method, so `@Transactional` on the controller does not cover it -- open the transaction inside the lambda (here with `TransactionTemplate`).

| Approach | Memory | Consistency | Best for |
|---|---|---|---|
| `findAll()` into a list | O(n) | Snapshot | Small, bounded tables only |
| Offset `Page` / `Slice` | O(page) | Rows can shift between pages | UI pagination with shallow depth |
| Keyset | O(page) | Stable ordering | APIs, infinite scroll, batch jobs |
| Cursor `Stream<T>` | O(fetch size) | Single transaction snapshot | Exports, ETL, reports |
| Spring Batch chunking | O(chunk) | Restartable | Long-running, fault-tolerant jobs |

---

# Chapter 20: Caching Design with Collections

> **Goal:** Recognize that every long-lived `Map` is a cache, and design it with explicit answers for bounds, eviction, expiry, concurrency, stampedes and observability.

## 20.1 The Seven Questions for Any In-Process Cache

| # | Question | If you cannot answer it |
|---|---|---|
| 1 | What is the **maximum** number of entries (or bytes)? | It is a memory leak waiting for traffic |
| 2 | What is evicted when full? (LRU, LFU, size-weighted) | Hit rate is accidental |
| 3 | When does an entry become **stale**? (TTL, refresh, event-driven invalidation) | Users see old data indefinitely |
| 4 | How many threads read and write it? | Data races or lock contention |
| 5 | What happens when 500 requests miss the same key at once? | Cache stampede hits the database |
| 6 | How is it observed? (hit rate, size, evictions, load time) | You cannot tune or alert on it |
| 7 | Is per-pod staleness acceptable across N replicas? | Inconsistent responses behind the load balancer |

## 20.2 LRU with LinkedHashMap: Correct but Limited

```java
public final class LruCache<K, V> {
    private final Map<K, V> map;

    public LruCache(int maxEntries) {
        // accessOrder = true: get() moves the entry to the tail
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > maxEntries;
            }
        };
    }

    public synchronized V get(K key)             { return map.get(key); }
    public synchronized void put(K key, V value) { map.put(key, value); }
    public synchronized int size()               { return map.size(); }
}
```

**Why every method is synchronized, including `get`:** in access-order mode, `get()` is a **structural modification** (it relinks the entry to the tail). Concurrent unsynchronized `get()` calls can corrupt the linked list.

| Strength | Limitation |
|---|---|
| Zero dependencies, ~15 lines | One global lock: throughput collapses under contention |
| Exact LRU semantics | No TTL, no refresh, no stats, no async loading |
| Good for small, low-QPS, single-threaded or per-request caches | LRU is vulnerable to scans: one bulk read evicts the hot set |

## 20.3 Caffeine: The Production Default on the JVM

Caffeine uses a concurrent hash table plus **W-TinyLFU** admission (a frequency sketch decides whether a new entry is worth evicting an existing one). It is scan-resistant, near-lock-free on reads, and supports size, weight, time-based expiry, refresh and statistics.

```java
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager("products", "prices");
        manager.setCaffeine(Caffeine.newBuilder()
                .maximumSize(50_000)                     // bound
                .expireAfterWrite(Duration.ofMinutes(10)) // staleness bound
                .recordStats());                          // hit rate, evictions
        return manager;
    }
}

@Service
public class ProductQueryService {
    @Cacheable(cacheNames = "products", key = "#sku")
    public ProductDto findBySku(String sku) {
        return repository.findBySku(sku).map(mapper::toDto)
                         .orElseThrow(() -> new ProductNotFoundException(sku));
    }
}
```

Equivalent property-based configuration:

```yaml
spring:
  cache:
    type: caffeine
    cache-names: products,prices
    caffeine:
      spec: maximumSize=50000,expireAfterWrite=10m,recordStats
```

### Programmatic LoadingCache with Weights and Refresh

```java
LoadingCache<String, PriceTable> priceTables = Caffeine.newBuilder()
        .maximumWeight(200L * 1024 * 1024)                       // ~200 MB budget
        .weigher((String key, PriceTable t) -> t.estimatedBytes()) // size-aware eviction
        .refreshAfterWrite(Duration.ofMinutes(5))   // serve old value while reloading
        .expireAfterWrite(Duration.ofMinutes(30))   // hard upper bound on staleness
        .recordStats()
        .build(key -> priceClient.load(key));       // one load per key, others wait

CaffeineCacheMetrics.monitor(meterRegistry, priceTables, "priceTables"); // Micrometer
```

| Setting | Meaning | Use when |
|---|---|---|
| `maximumSize(n)` | Bound by entry count | Entries are similar in size |
| `maximumWeight(w)` + `weigher` | Bound by estimated bytes | Entry sizes vary widely |
| `expireAfterWrite(d)` | Entry dies d after creation/update | Data has a freshness SLA |
| `expireAfterAccess(d)` | Entry dies d after last access | Session-like data |
| `refreshAfterWrite(d)` | Reload asynchronously after d; stale value served meanwhile | Hot keys where latency matters more than perfect freshness |
| `recordStats()` | Hit/miss/eviction/load counters | Always in production |

### Choosing a Cache

| Option | Bounded | Eviction | Concurrency | Cross-pod consistency | Verdict |
|---|---|---|---|---|---|
| `HashMap` field in a singleton | No | None | Unsafe | No | Never for shared state |
| `ConcurrentHashMap` | No | None | Excellent | No | Only for naturally bounded key sets (enums, config ids) |
| `LinkedHashMap` LRU (synchronized) | Yes | LRU | Global lock | No | Small/low-QPS use cases |
| Caffeine | Yes | W-TinyLFU, TTL, refresh | Excellent | No | Default for in-process caching |
| Redis / distributed cache | Yes (server-side policy) | Configurable | Network-bound | Yes | Shared state across pods, larger data |
| Caffeine L1 + Redis L2 | Yes | Both | Excellent | Eventually (needs invalidation messages) | High-QPS read paths |

## 20.4 Unbounded Maps: The Most Common Collection Leak

```java
// LEAK: memoization keyed by request parameters
private final Map<String, Report> cache = new ConcurrentHashMap<>();

public Report report(String from, String to, String filter) {
    return cache.computeIfAbsent(from + "|" + to + "|" + filter, k -> build(from, to, filter));
}
```

The key space is `dates x dates x filters` -- effectively unbounded. Heap grows slowly for days, then the pod is OOMKilled at peak traffic. **Rule:** a `ConcurrentHashMap` is a cache only if its key set is bounded by design (enum values, configured tenants, a fixed set of currencies). Otherwise use a bounded cache.

Other disguised unbounded maps:
- Micrometer meters with high-cardinality tags (`userId`, raw URL path) -- the meter registry is a map.
- `String.intern()` or homemade intern pools fed with user input.
- Per-user/per-tenant maps never cleaned up when users or tenants are removed.
- `ThreadLocal<Map<...>>` in thread pools where entries are never cleared.

## 20.5 Cache Stampede and the computeIfAbsent Lock

`ConcurrentHashMap.computeIfAbsent` guarantees the function runs **at most once per key**, which prevents stampedes -- but it does so by holding a lock on the hash bin while the function runs. Slow I/O inside the function blocks every other key that hashes to the same bin.

```java
// RISKY: a 2-second HTTP call while holding a bin lock
map.computeIfAbsent(key, k -> remoteClient.fetch(k));

// BETTER: lock is held only to create a future; the slow work runs outside the lock
private final ConcurrentHashMap<String, CompletableFuture<Rate>> inflight = new ConcurrentHashMap<>();

public CompletableFuture<Rate> rate(String key) {
    CompletableFuture<Rate> f = inflight.computeIfAbsent(key,
            k -> CompletableFuture.supplyAsync(() -> remoteClient.fetch(k), ioExecutor));
    f.whenComplete((v, ex) -> { if (ex != null) inflight.remove(key, f); }); // do not cache failures
    return f;
}
```

Caffeine packages this pattern as `AsyncLoadingCache` (`Caffeine.newBuilder().buildAsync(loader)`), with bounds and expiry added. Prefer it over hand-rolled future maps.

## 20.6 Weak and Soft References Are Not a Caching Strategy

| Tool | What is weak/soft | Pitfall |
|---|---|---|
| `WeakHashMap` | Keys (weak) | Values are strong; a value that references its key prevents collection. String literal keys are never collected. Not thread-safe |
| `SoftReference` values | Values cleared under memory pressure | Clearing happens at GC time, typically when the heap is already stressed; causes GC thrashing and unpredictable hit rates |
| Caffeine `weakKeys()` | Keys compared by identity (`==`) | Surprising for value-type keys like `String` |
| Caffeine `softValues()` | Values soft | Caffeine's own docs recommend `maximumSize`/`maximumWeight` instead |

> **Architect's Note:** Let the cache's **own policy** (size, weight, TTL) control memory. Weak references are for *identity-based metadata* (associating data with objects whose lifecycle you do not control), not for caches of values.

---

# Chapter 21: Concurrency-Aware Collection Choices

> **Goal:** Know precisely what each concurrent collection guarantees, which compound operations are atomic, and how collections behave under virtual threads.

## 21.1 Guarantees at a Glance

| Collection | Thread-safe | Blocking | Ordered | Iteration | Nulls | Typical role |
|---|---|---|---|---|---|---|
| `ConcurrentHashMap` | Yes | No | No | Weakly consistent | No | Shared maps, counters, registries |
| `ConcurrentSkipListMap` / `Set` | Yes | No | Sorted | Weakly consistent | No | Concurrent sorted data, time-ordered indexes |
| `CopyOnWriteArrayList` / `Set` | Yes | No | Insertion | Snapshot | Yes | Rarely changing listener lists |
| `Collections.synchronizedList/Map` | Yes (per call) | Monitor | Wrapped type | Fail-fast; must lock manually | Wrapped type | Legacy adaptation |
| `ConcurrentLinkedQueue` / `Deque` | Yes | No | FIFO | Weakly consistent | No | Non-blocking hand-off |
| `ArrayBlockingQueue` | Yes | Yes | FIFO | Weakly consistent | No | Bounded producer-consumer, backpressure |
| `LinkedBlockingQueue` | Yes | Yes | FIFO | Weakly consistent | No | Optionally bounded; unbounded by default |
| `PriorityBlockingQueue` | Yes | Take only | Priority | Not ordered | No | Unbounded priority work queue |
| `DelayQueue` | Yes | Yes | By delay | Not ordered | No | Scheduled retries, timeouts |
| `LinkedTransferQueue` | Yes | Optional | FIFO | Weakly consistent | No | Direct hand-off with fallback buffering |

## 21.2 What ConcurrentHashMap Makes Atomic -- and What It Does Not

| Operation | Atomic? |
|---|---|
| `get`, `put`, `remove(key)` | Yes, individually |
| `putIfAbsent`, `remove(key, value)`, `replace(key, old, new)` | Yes |
| `compute`, `computeIfAbsent`, `computeIfPresent`, `merge` | Yes, **per key** (function runs under the bin lock) |
| `if (!map.containsKey(k)) map.put(k, v)` | **No** -- check-then-act race |
| Read key A, then write key B based on it | **No** -- no multi-key transactions |
| `size()`, `isEmpty()` | Estimates under concurrent updates |
| Iteration, `forEach`, `toString()` | Weakly consistent: may or may not reflect concurrent updates; never throws CME |

```java
// WRONG: compound value mutation outside the atomic section
List<Event> events = map.computeIfAbsent(userId, k -> new ArrayList<>());
events.add(event);                        // ArrayList mutated concurrently -> data race

// RIGHT: mutate inside compute, or use a thread-safe value
map.compute(userId, (k, list) -> {
    List<Event> next = (list == null) ? new ArrayList<>() : list;
    next.add(event);                      // runs under the bin lock for this key
    return next;
});
// Readers must still not iterate that ArrayList while it is being mutated.
// For read-heavy cases, store immutable lists and replace them in compute().
```

Rules for remapping functions:
1. **Short and side-effect free** -- no I/O, no remote calls, no logging storms.
2. **Never touch the same map** from inside the function (Section 21.3).
3. **Never acquire other locks** that other threads might hold while calling into this map.

## 21.3 The Recursive computeIfAbsent Bug

```java
// Looks elegant. Is broken.
private final Map<Integer, BigInteger> memo = new ConcurrentHashMap<>();

BigInteger fib(int n) {
    if (n <= 1) return BigInteger.valueOf(n);
    return memo.computeIfAbsent(n, k -> fib(k - 1).add(fib(k - 2)));  // modifies memo recursively
}
```

| JDK / map | Behaviour |
|---|---|
| Java 8 `ConcurrentHashMap` | Can spin forever (livelock at 100% CPU) when the recursive call lands in the same bin |
| Java 9+ `ConcurrentHashMap` | Often throws `IllegalStateException: Recursive update`; outcome depends on which bins keys land in |
| Java 9+ `HashMap` | Throws `ConcurrentModificationException` if the function modifies the map |
| Two threads computing keys that depend on each other | Possible **deadlock** (each holds one bin lock and waits for the other) |

Why it is dangerous in production: whether it fails depends on **hash distribution and table size**, so small test inputs pass and production data fails -- often right after a JDK upgrade or capacity change.

```java
// FIX: compute outside, then publish atomically
BigInteger fib(int n) {
    if (n <= 1) return BigInteger.valueOf(n);
    BigInteger cached = memo.get(n);
    if (cached != null) return cached;
    BigInteger value = fib(n - 1).add(fib(n - 2));   // no lock held here
    BigInteger raced = memo.putIfAbsent(n, value);
    return raced != null ? raced : value;
}
```

## 21.4 size() vs mappingCount()

```java
long exact = map.mappingCount();   // long; preferred for large maps
int legacy = map.size();           // int; capped at Integer.MAX_VALUE
```

Both are **estimates** while other threads are updating. Never use them to enforce limits:

```java
// WRONG: two threads both see 999 and both insert -> 1001 entries
if (sessions.size() < 1000) sessions.put(id, session);

// RIGHT: use a real bound -- a Semaphore, or a bounded cache
if (permits.tryAcquire()) { sessions.put(id, session); } else { throw new TooManySessionsException(); }
// ... and permits.release() when a session is removed
```

## 21.5 CopyOnWrite: Do the Math First

Each write copies the whole array. Cost per write = O(n) time **and** n x 4 bytes of garbage.

| List size | Writes/second | Garbage generated |
|---|---|---|
| 20 listeners | 1 | Negligible |
| 10,000 elements | 10 | ~400 KB/s |
| 10,000 elements | 1,000 | ~40 MB/s |
| 100,000 elements | 1,000 | ~400 MB/s plus 100M reference copies/s |

Use `CopyOnWriteArrayList` when: **writes are rare, the list is small, and iteration is frequent** (listeners, interceptors, routing tables). For a concurrent set with frequent writes use `ConcurrentHashMap.newKeySet()`. For frequently updated read-mostly data, use the immutable snapshot swap (Section 16.1).

## 21.6 Bounded Queues Are Backpressure

`Executors.newFixedThreadPool(n)` uses an **unbounded** `LinkedBlockingQueue`. Under overload, tasks pile up in memory until `OutOfMemoryError` -- and latency becomes unbounded long before that.

```java
@Bean(destroyMethod = "shutdown")
public ThreadPoolExecutor reportExecutor(MeterRegistry registry) {
    ThreadPoolExecutor executor = new ThreadPoolExecutor(
            8, 8,                                   // core = max: fixed size
            60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(500),          // BOUNDED: explicit capacity
            new CustomizableThreadFactory("report-"),
            new ThreadPoolExecutor.CallerRunsPolicy()); // backpressure to the caller
    new ExecutorServiceMetrics(executor, "report", Tags.empty()).bindTo(registry); // queue size, active
    return executor;
}
```

| Rejection policy | Effect under overload | When |
|---|---|---|
| `AbortPolicy` (default) | Throws `RejectedExecutionException` | Fail fast; map to HTTP 503/429 |
| `CallerRunsPolicy` | Submitting thread runs the task -- slows producers | Natural backpressure for internal pipelines |
| `DiscardOldestPolicy` | Drops the oldest queued task | Only if stale work is worthless (e.g. UI refresh) |
| `DiscardPolicy` | Silently drops | Almost never -- invisible data loss |

| Queue | Locks | Allocation per element | Notes |
|---|---|---|---|
| `ArrayBlockingQueue` | One lock | None (preallocated array) | Predictable memory; bounded by construction |
| `LinkedBlockingQueue` | Two locks (put/take) | One node per element | Higher throughput under contention; default capacity is `Integer.MAX_VALUE` |

## 21.7 Collections and Virtual Threads (Java 21+)

| Concern | Detail | Recommendation |
|---|---|---|
| Pinning (JDK 21-23) | Blocking while holding a monitor (`synchronized`) pins the virtual thread to its carrier. `Vector`, `Hashtable`, `synchronizedMap`, and `ConcurrentHashMap` bin locks all use `synchronized` | Keep critical sections short and never do I/O inside `compute*`; JDK 24 (JEP 491) removes most pinning |
| `ThreadLocal` caches | Millions of virtual threads x per-thread map = huge memory | Do not cache per thread; use shared bounded caches or `ScopedValue` for context |
| Unbounded concurrency | Virtual threads remove the thread-pool limit, so shared collections see far more concurrent writers | Bound with `Semaphore`; use `ConcurrentHashMap`/`LongAdder` over locks |

> **Architect's Note:** Virtual threads make blocking cheap, not shared state cheap. The collection choices in this chapter matter *more* with virtual threads, because contention that a 200-thread pool used to hide becomes visible at 10,000 concurrent tasks.

---

# Chapter 22: High-Performance Collection Libraries and When to Justify Them

> **Goal:** Know the main alternatives to `java.util`, what problem each solves, and how to justify (or reject) adding one.

## 22.1 Signals That JDK Collections Are the Bottleneck

1. Heap histograms dominated by `Integer`, `Long`, `Double`, `HashMap$Node`.
2. GC allocation rate dominated by boxing in hot loops (visible with JFR allocation profiling or JMH `-prof gc`).
3. Data sets that do not fit comfortably on-heap, or must survive restarts.
4. Latency-critical paths (trading, ad-tech, telemetry ingestion) where GC pauses or allocations are unacceptable.
5. Inter-thread queues showing contention in profiles at millions of messages per second.

If none of these is measured, the answer is almost always **stay with the JDK**.

## 22.2 Library Landscape

| Library | Main strength | Typical use | Trade-offs |
|---|---|---|---|
| **Eclipse Collections** | Primitive collections, rich API (`MutableList`, `Bag`, `Multimap`), memory-efficient `UnifiedMap`/`UnifiedSet`, immutable types | Domain-heavy analytics, large in-memory models | Large API surface; non-JDK types can leak into signatures |
| **fastutil** | Huge set of type-specific primitive maps/lists/sets, big arrays (> 2^31 elements) | Numeric processing, indexes, graph algorithms | Very large jar (can be trimmed); API is low-level |
| **HPPC** | Lean primitive collections | Search engines and similar | Smaller ecosystem |
| **Agrona** | Primitive maps, off-heap buffers, ring buffers, used by Aeron | Low-latency messaging, allocation-free paths | Low-level; designed for experts |
| **JCTools** | Specialized concurrent queues (SPSC, MPSC, MPMC) | High-rate inter-thread hand-off | Must pick the right producer/consumer topology |
| **Chronicle Map** | Off-heap, optionally persisted (memory-mapped) key-value store | Very large maps, IPC between JVMs on one host, restart survival | Serialization costs; sizing configured up front; licensing for some features |
| **Guava** | `ImmutableX`, `Multimap`, `BiMap`, `Table`, `BloomFilter` | General productivity | Not primarily about performance |
| **RoaringBitmap** | Compressed bitmaps of ints | Set operations over millions of ids (filters, segments) | Ints only (and 64-bit variant) |

## 22.3 Examples

```java
// fastutil: counting without boxing
Int2IntOpenHashMap counts = new Int2IntOpenHashMap(1_000_000);
counts.defaultReturnValue(0);
for (int productId : productIds) counts.addTo(productId, 1);
int c = counts.get(42);                      // primitive get, no Integer created

// Eclipse Collections: primitive map + list
MutableIntIntMap stock = new IntIntHashMap();
stock.addToValue(1001, 5);
MutableIntList ids = IntLists.mutable.of(3, 1, 2).sortThis();

// Agrona: primitive keys with an explicit "missing" value instead of null
Long2LongHashMap lastSeen = new Long2LongHashMap(-1L);
lastSeen.put(userId, System.currentTimeMillis());

// Guava BloomFilter: "definitely not present" checks in ~1.2 bytes per element at 1% FPP
BloomFilter<String> seen = BloomFilter.create(
        Funnels.stringFunnel(StandardCharsets.UTF_8), 10_000_000, 0.01);
if (!seen.mightContain(eventId)) { process(event); seen.put(eventId); }
// 10M ids at 1% false positives: ~12 MB, versus several hundred MB for a HashSet<String>

// RoaringBitmap: segment intersection
RoaringBitmap premium = RoaringBitmap.bitmapOf(1, 5, 9, 1_000_000);
RoaringBitmap active = RoaringBitmap.bitmapOf(5, 9, 42);
RoaringBitmap target = RoaringBitmap.and(premium, active);   // {5, 9}
```

> **Production Insight:** A Bloom filter answers "maybe present" or "definitely absent". Use it as a **pre-filter** in front of an exact store (database, cache), never as the source of truth for correctness decisions like payments deduplication.

## 22.4 Justifying a Dependency: Mini ADR Template

```
Title:     Use fastutil primitive maps in the pricing index
Context:   Index holds 40M (int productId -> int priceBand) entries per pod.
           HashMap<Integer,Integer> measured at ~3.1 GB retained (MAT).
           Young GC pauses p99 = 180 ms; pods sized at 8 GB.
Decision:  Replace with Int2IntOpenHashMap behind a PriceIndex interface.
Evidence:  JMH: get() 2.4x faster; JOL: ~0.6 GB retained; GC p99 = 35 ms in load test.
Scope:     fastutil types MUST NOT appear in public APIs or DTOs.
Risks:     Jar size (+~20 MB untrimmed); team familiarity -> wiki page + code owner.
Exit:      Interface allows reverting to JDK maps in one class.
```

| Checklist before adopting | |
|---|---|
| Measured problem (heap dump, JFR, JMH), not intuition | [Y]/[N] |
| Hidden behind your own interface | [Y]/[N] |
| Library types kept out of public APIs, DTOs and persistence models | [Y]/[N] |
| License, maintenance activity and security scanning checked | [Y]/[N] |
| Benchmark kept in the repo to detect regressions | [Y]/[N] |

---

# Chapter 23: Benchmarking Collections with JMH

> **Goal:** Replace "I think X is faster" with a reproducible measurement, and read the results without fooling yourself.

## 23.1 Why Naive Timing Lies

```java
// DO NOT benchmark like this
long start = System.nanoTime();
for (int i = 0; i < 1_000_000; i++) list.contains(i);
System.out.println(System.nanoTime() - start);
```

| Effect | What goes wrong |
|---|---|
| JIT warm-up | The first iterations run in the interpreter; later ones are compiled and 10-100x faster |
| Dead-code elimination | If the result is unused, the JIT may delete the loop entirely |
| Constant folding | Inputs known at compile time get precomputed |
| On-stack replacement | A single long loop is compiled differently from a method called repeatedly |
| GC noise | A collection during the measurement window is attributed to your code |
| Profile pollution | Benchmarking several implementations in one JVM biases the JIT towards the first |

JMH (Java Microbenchmark Harness, from the OpenJDK team) handles warm-up, forking, black-holing results and statistics.

## 23.2 Project Setup

```bash
mvn archetype:generate -DinteractiveMode=false \
  -DarchetypeGroupId=org.openjdk.jmh \
  -DarchetypeArtifactId=jmh-java-benchmark-archetype \
  -DgroupId=com.example.bench -DartifactId=collections-bench -Dversion=1.0

cd collections-bench && mvn clean verify
java -jar target/benchmarks.jar ListIterationBenchmark -prof gc
```

## 23.3 A Realistic Benchmark

```java
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 5, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(value = 2, jvmArgsAppend = {"-Xms2g", "-Xmx2g"})
@State(Scope.Benchmark)
public class ListIterationBenchmark {

    @Param({"1000", "100000", "1000000"})
    int size;

    int[] primitive;
    List<Integer> arrayList;
    List<Integer> linkedList;

    @Setup(Level.Trial)
    public void setUp() {
        primitive = new int[size];
        arrayList = new ArrayList<>(size);
        linkedList = new LinkedList<>();
        Random rnd = new Random(42);                 // fixed seed: reproducible
        for (int i = 0; i < size; i++) {
            int v = rnd.nextInt();
            primitive[i] = v;
            arrayList.add(v);
            linkedList.add(v);
        }
    }

    @Benchmark
    public long sumIntArray() {
        long sum = 0;
        for (int v : primitive) sum += v;
        return sum;                                  // returned value is consumed by JMH
    }

    @Benchmark
    public long sumArrayList() {
        long sum = 0;
        for (Integer v : arrayList) sum += v;
        return sum;
    }

    @Benchmark
    public long sumLinkedList() {
        long sum = 0;
        for (Integer v : linkedList) sum += v;
        return sum;
    }

    @Benchmark
    public void containsViaList(Blackhole bh) {
        bh.consume(arrayList.contains(size / 2));    // Blackhole for multiple results
    }
}
```

## 23.4 Reading the Results

Illustrative output (numbers vary by hardware and JDK; JMH prints a plus-minus sign where this book writes `+-`):

```
Benchmark                              (size)  Mode  Cnt      Score      Error  Units
ListIterationBenchmark.sumIntArray       1000  avgt   10      0.250 +-   0.004  us/op
ListIterationBenchmark.sumArrayList      1000  avgt   10      0.700 +-   0.020  us/op
ListIterationBenchmark.sumLinkedList     1000  avgt   10      1.100 +-   0.050  us/op
ListIterationBenchmark.sumIntArray    1000000  avgt   10    280.000 +-   6.000  us/op
ListIterationBenchmark.sumArrayList   1000000  avgt   10   1400.000 +-  40.000  us/op
ListIterationBenchmark.sumLinkedList  1000000  avgt   10   4800.000 +- 300.000  us/op
```

| Column | Meaning |
|---|---|
| `(size)` | The `@Param` value for this row |
| `Mode avgt` | Average time per operation (lower is better). `thrpt` = operations per time unit (higher is better) |
| `Cnt` | Measurement iterations x forks (5 x 2 = 10) |
| `Score` | Mean result |
| `Error` | Half-width of the 99.9% confidence interval. If two scores' intervals overlap, you have not shown a difference |
| `Units` | Time per op or ops per time |

How to interpret the illustrative numbers above:
- At 1,000 elements everything fits in L1/L2 cache, so differences are modest.
- At 1,000,000 elements the gap widens: `int[]` streams through memory; `ArrayList<Integer>` adds one dereference per element; `LinkedList` adds node pointer chasing **and** element dereferences.
- The large `Error` on `LinkedList` reflects sensitivity to where nodes landed in memory.

### Allocation Profiling with -prof gc

```
ListIterationBenchmark.sumArrayList:gc.alloc.rate.norm   1000000  avgt  10   0.000 +- 0.001   B/op
```

`gc.alloc.rate.norm` (bytes allocated per operation) is often more important than time: an operation that allocates 0 B/op will not add GC pressure in production, no matter how often it runs.

## 23.5 Common Benchmarking Mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Not returning or consuming results | Loop eliminated; impossibly fast scores | Return the value or use `Blackhole` |
| Setup inside `@Benchmark` | Measures allocation of test data | Use `@Setup(Level.Trial)` |
| `@Setup(Level.Invocation)` for nanosecond operations | Timer overhead dominates | Use Trial/Iteration level and larger operations |
| Single fork | Result reflects one lucky JIT profile | `@Fork(2)` or more |
| Benchmark on a laptop on battery | Frequency scaling noise | Dedicated, quiet machine; repeat runs |
| Comparing scores with overlapping errors | False conclusions | Increase iterations or accept "no difference" |
| Micro-optimizing without a production profile | Optimizing code that is 0.1% of CPU | Profile first (JFR / async-profiler), benchmark second |

> **Architect's Note:** Keep benchmarks for critical data structures in the repository (a `bench` module) and run them in CI on a schedule. They document *why* a non-obvious collection choice was made and catch regressions when someone "simplifies" it later.

---

# Chapter 24: Production Incident Case Studies

> **Goal:** Learn the diagnosis workflow for collection-related incidents. Each case follows the same structure: **Symptom -> Diagnosis -> Root cause -> Fix -> Prevention**.

## 24.1 The Diagnostic Toolkit

| Need | Command / tool |
|---|---|
| Heap dump on OOM (always enable) | `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps` |
| Heap dump on demand | `jcmd <pid> GC.heap_dump /dumps/app.hprof` (Spring Boot: `/actuator/heapdump`) |
| Live object histogram | `jcmd <pid> GC.class_histogram` |
| Thread dump | `jcmd <pid> Thread.print` (take 3, ~5 s apart) |
| Flight recording | `jcmd <pid> JFR.start name=diag settings=profile duration=5m filename=/dumps/app.jfr` |
| Leak candidates with GC root paths | `jcmd <pid> JFR.dump name=diag path-to-gc-roots=true filename=/dumps/leak.jfr`, then inspect `jdk.OldObjectSample` events |
| GC behaviour | `-Xlog:gc*:file=/logs/gc.log:time,uptime,level,tags` |
| Heap analysis | Eclipse MAT (dominator tree, leak suspects, OQL), VisualVM, IntelliJ profiler |
| CPU profile | JFR method sampling, async-profiler flame graphs |

```
Investigation flow

  Symptom ---> Is it memory, CPU, latency or correctness?
                 |            |          |             |
          heap dump +   thread dumps   JFR +        logs + reproduce
          histograms    + CPU profile  GC logs      with real data
                 \            |          |             /
                  +-----> Identify the collection <---+
                                 |
                  Who owns it? How does it grow? Who mutates it?
                                 |
                     Fix -> Load test -> Alert -> Document
```

## 24.2 Case 1: The Memoization Map That Ate the Heap

**Symptom:** A reporting service is OOMKilled every 3-4 days. Heap after full GC rises in a straight line. No traffic change.

**Diagnosis:** `jcmd GC.class_histogram` shows `HashMap$Node` and `String` at the top. In MAT, the dominator tree shows one `ConcurrentHashMap` retaining 78% of the heap. Path to GC roots: `ReportService.cache`, a field of a Spring singleton.

**Root cause:** `cache.computeIfAbsent(from + "|" + to + "|" + filter, ...)` -- keys include user-chosen date ranges and free-text filters. Effectively unbounded cardinality.

**Fix:** Caffeine with `maximumWeight` (weigher based on report row count) and `expireAfterWrite(15m)`, `recordStats()`.

**Prevention:** Code-review rule: "No `Map` field in a singleton without a documented bound." Alert on heap-after-GC trend and on cache eviction count dropping to zero.

## 24.3 Case 2: Shared HashMap, Pinned CPUs

**Symptom:** After a release, two pods go to 100% CPU on several cores; requests time out; no exceptions in logs.

**Diagnosis:** Three thread dumps 5 s apart show the same threads `RUNNABLE` inside `java.util.HashMap$TreeNode.find` / `HashMap$TreeNode.balanceInsertion` with identical stacks -- they are not making progress.

**Root cause:** A `HashMap` in a `@Component` was populated lazily from request threads. Concurrent `put`s during resize/treeification corrupted the internal structure (Java 8+ avoids the Java 7 resize loop, but concurrent mutation can still corrupt trees and lose entries).

**Fix:** `ConcurrentHashMap` with `computeIfAbsent`; better, preload at startup into an immutable `Map.copyOf`.

**Prevention:** Static analysis / review rule: non-final or mutable `HashMap`/`ArrayList` fields in singletons require a thread-safety comment. Add a concurrency test using many threads against the component.

## 24.4 Case 3: The Export Endpoint and the GC Death Spiral

**Symptom:** Every night at 02:00 latency for all endpoints jumps to seconds; GC logs show back-to-back full GCs; occasionally `OutOfMemoryError: Java heap space`.

**Diagnosis:** JFR allocation profile points to `OrderExportController.export`; heap dump during the event shows 1.3M `Order` entities in the Hibernate persistence context plus 1.3M DTOs in an `ArrayList`.

**Root cause:** `orderRepository.findAll()` called by a partner's nightly export job.

**Fix:** Cursor streaming with fetch size 500, `entityManager.detach` per row, NDJSON `StreamingResponseBody` (Section 19.5). Memory for the export became flat at ~20 MB.

**Prevention:** Ban `findAll()` without `Pageable` on large tables (ArchUnit rule or custom repository base). Enforce a maximum page size in controllers (`spring.data.web.pageable.max-page-size`).

## 24.5 Case 4: Humongous Allocation Storm

**Symptom:** Batch report service on G1 with 4 GB heap shows frequent `Pause Young (Concurrent Start) (G1 Humongous Allocation)` and some `To-space exhausted` events; throughput drops by 40%.

**Diagnosis:** GC log shows humongous regions spiking during report generation. Allocation profiling shows `Arrays.copyOf` from `ArrayList.grow`.

**Root cause:** Results accumulated in `new ArrayList<>()` growing to 3M elements: each 1.5x growth step above ~262K elements allocated a new humongous `Object[]` (region size 2 MB, threshold 1 MB).

**Fix:** Process in chunks of 10,000 rows written straight to the output; where a full list was truly required, presize from a `count` query.

**Prevention:** GC log dashboards with humongous allocation counts; capacity review for any in-memory list above ~100K elements.

## 24.6 Case 5: The Composite Key With a Bad hashCode

**Symptom:** p99 latency of a pricing API grows from 15 ms to 900 ms as the catalog grows; CPU rises proportionally. Small test environments are fine.

**Diagnosis:** JFR method profiling: 60% of CPU in `PriceKey.equals` and `HashMap$TreeNode.find`. Histogram shows 400K `HashMap$TreeNode` instances.

**Root cause:** `PriceKey.hashCode()` returned `regionId ^ productId`. Region ids and product ids were drawn from overlapping small integer ranges, so many different keys produced the same few hash values. `PriceKey` was not `Comparable`, so treeified bins could not order colliding keys.

**Fix:** Convert `PriceKey` to a record (proper 31-based combination) -- p99 returned to 12 ms.

**Prevention:** Unit test asserting distribution of hash codes over a realistic sample (for example, distinct hash count >= 99% of distinct keys). Prefer records for keys.

## 24.7 Case 6: Orphans That Never Get Deleted

**Symptom:** Users report deleted order lines reappearing. Database shows duplicate line rows for some orders.

**Diagnosis:** `Order.lines` is a `Set<OrderLine>`; `OrderLine` uses Lombok `@EqualsAndHashCode` including the generated `id`. Debugging shows `lines.remove(line)` returning `false` for lines that were added and persisted in the same transaction.

**Root cause:** The hash code changed when the id was assigned on flush, leaving the element in the wrong bucket (Section 19.3).

**Fix:** Id-based `equals` with a constant class-based `hashCode`; removed Lombok equality from all entities.

**Prevention:** ArchUnit rule: classes annotated with `@Entity` must not use `@Data` or `@EqualsAndHashCode`. Integration test: add, flush, remove, flush, assert row count.

## 24.8 Case 7: It Worked on Java 8

**Symptom:** After upgrading from Java 8 to Java 17, a rules engine fails intermittently with `IllegalStateException: Recursive update`.

**Diagnosis:** Stack trace shows `ConcurrentHashMap.computeIfAbsent` re-entered from inside its own mapping function while resolving dependent rules.

**Root cause:** Recursive `computeIfAbsent` (Section 21.3). On Java 8 the same code occasionally hung at 100% CPU, which had been attributed to "infrastructure issues" and fixed by restarts.

**Fix:** Resolve dependencies outside the map, then `putIfAbsent`; added cycle detection for rule graphs.

**Prevention:** Code-review rule: no map access inside `compute*` functions. JDK upgrade test plans should include concurrency and caching code paths, not just compilation.

## 24.9 Case 8: CopyOnWriteArrayList as an In-Flight Registry

**Symptom:** A gateway's young GC frequency triples after adding request tracking; allocation rate reaches ~2 GB/s.

**Diagnosis:** JFR allocation samples show `Arrays.copyOf` in `CopyOnWriteArrayList.add` and `remove`.

**Root cause:** Every request added itself to a `CopyOnWriteArrayList` of in-flight requests (~8,000 elements) and removed itself at completion -- two full array copies per request at 15,000 requests/s.

**Fix:** `ConcurrentHashMap.newKeySet()` keyed by request id; the metric "in-flight count" moved to a `LongAdder`.

**Prevention:** Review rule: copy-on-write collections require a comment stating expected write frequency and size.

## 24.10 Incident Pattern Summary

| Symptom | First tool | Typical collection root cause |
|---|---|---|
| Heap grows linearly over days | Heap dump -> dominator tree | Unbounded map, listener registry, ThreadLocal |
| Sudden OOM at specific times | JFR allocation + heap dump | Loading entire result sets into lists |
| 100% CPU, no errors | Thread dumps, CPU profile | Concurrent `HashMap` mutation, hash collisions, recursive compute |
| Latency grows with data size | CPU profile | Poor `hashCode`, `List.contains` in loops, `LinkedList.get(i)` |
| High allocation rate | JFR / `-prof gc` | Copy-on-write misuse, boxing, over-presized temporary collections |
| Wrong or duplicate data | Logs + targeted tests | Mutable keys, entity equality, `TreeSet` comparator dropping items |

---

# Chapter 25: Architect Decision Matrix and Review Checklist

> **Goal:** A one-stop reference for choosing collections and reviewing collection-heavy code at architect level.

## 25.1 Master Decision Matrix

| Requirement | Default choice | Strong alternative | Avoid |
|---|---|---|---|
| Ordered list, index access | `ArrayList` (presized when known) | `List.of` / `Stream.toList()` for read-only results | `LinkedList`, `Vector` |
| Queue / stack (single thread) | `ArrayDeque` | -- | `Stack`, `LinkedList` |
| Key-value lookup | `HashMap` (`HashMap.newHashMap(n)`) | `EnumMap` for enum keys | `Hashtable` |
| Insertion-ordered map or set | `LinkedHashMap` / `LinkedHashSet` | Sequenced APIs (Java 21) | Relying on `HashMap` order |
| Sorted keys, range queries | `TreeMap` / `TreeSet` | Sorted array + binary search for read-only data | Sorting a list on every request |
| Uniqueness / membership | `HashSet` | `EnumSet`; Bloom filter as a pre-filter | `List.contains` in loops |
| Immutable reference data | `Map.copyOf` / `List.copyOf` behind a `volatile` field | Guava `ImmutableMap` | Mutable shared maps |
| Shared mutable map | `ConcurrentHashMap` | `ConcurrentSkipListMap` when sorted | `synchronizedMap`, plain `HashMap` |
| Concurrent counters | `ConcurrentHashMap<K, LongAdder>` | Micrometer counters | `synchronized` increments |
| Rarely changing listener list | `CopyOnWriteArrayList` | Immutable list + `volatile` | `synchronizedList` iteration without lock |
| Producer-consumer | `ArrayBlockingQueue` (bounded) | `LinkedBlockingQueue(capacity)` | Unbounded queues |
| In-process cache | Caffeine | `LinkedHashMap` LRU for small, low-QPS cases | Unbounded `ConcurrentHashMap` |
| Millions of primitive values | Primitive arrays / fastutil / Eclipse Collections | RoaringBitmap for int sets | `List<Integer>`, `Map<Long, Long>` |
| Huge or restart-surviving data | External store (DB, Redis) | Chronicle Map (off-heap) | Heap above the compressed-oops limit |
| Large result sets | Keyset pagination, cursor streaming | Spring Batch | `findAll()` into a `List` |

## 25.2 Choosing by Non-Functional Requirement

| NFR | Questions to ask | Collection implications |
|---|---|---|
| Latency (p99) | Any O(n) operations on hot paths? Lock contention? GC pauses? | Hash-based lookups, contiguous memory, lock-free reads, bounded sizes |
| Throughput | Allocation per request? Contended locks? | Presizing, primitives, `LongAdder`, avoid copy-on-write under writes |
| Memory | Bytes per entry x entries x pods? | Primitive collections, compact keys, bounded caches, off-heap |
| Correctness | Are keys immutable? Is equality well defined? | Records, defensive copies, consistent entity equality |
| Determinism | Does output order matter (APIs, signatures, tests)? | `List`, `LinkedHashMap`, explicit sorting; never `HashSet`/`Set.of` order |
| Security | Do untrusted inputs become keys or sizes? | Input limits, typed DTOs, bounded collections, keyed hashing |
| Operability | Can we see sizes, hit rates, queue depths? | Micrometer gauges, cache stats, executor metrics |

## 25.3 Code Review Checklist

### API Design
- [ ] Parameters and return types use interfaces (`List`, `Map`, `Set`), not implementations.
- [ ] Methods return empty collections, never `null`.
- [ ] Returned collections are immutable or documented as views; no internal state leaks.
- [ ] Records and events defensively copy collection components (`List.copyOf`).
- [ ] Output order is deterministic where clients, caches, or signatures depend on it.

### Correctness
- [ ] Keys of `HashMap`/`HashSet` are immutable with consistent `equals`/`hashCode` (records preferred).
- [ ] `TreeMap`/`TreeSet` comparators are consistent with equals or include tie-breakers.
- [ ] No `BigDecimal`, floating-point or array keys without normalization.
- [ ] No modification of a collection while iterating it (use `removeIf`, iterators).
- [ ] `subList`, `Arrays.asList`, `keySet()`, `values()` views are not stored beyond their source's lifetime.

### Concurrency
- [ ] Every mutable collection field in a singleton is thread-safe or confined, and documented.
- [ ] Compound operations use atomic methods (`computeIfAbsent`, `merge`), not check-then-act.
- [ ] `compute*` functions are short, do no I/O and do not touch the same map.
- [ ] Copy-on-write collections have a documented low write rate.
- [ ] Executor queues are bounded with an explicit rejection policy.

### Memory and Performance
- [ ] Long-lived maps have a documented bound or use a bounded cache.
- [ ] Capacity estimate (bytes per entry x entries) exists for large structures.
- [ ] Collections are presized when the size is known; not over-presized in hot paths.
- [ ] No `List.contains`/`indexOf` inside loops over large data -- use a `Set`/`Map`.
- [ ] No boxing-heavy collections in hot numeric loops.
- [ ] No unbounded `findAll()` or result lists; pagination or streaming is used.

### Persistence and Serialization
- [ ] Entity collections mapped deliberately (`Set` vs bag vs `@OrderColumn`).
- [ ] Entity equality follows the project standard; no Lombok `@Data` on entities.
- [ ] Managed collections are mutated, never replaced.
- [ ] Entities are not serialized directly to JSON; DTOs are used.
- [ ] Generic collections are deserialized with `TypeReference`.

### Observability
- [ ] Caches record stats and export metrics.
- [ ] Queue depth and executor saturation are monitored.
- [ ] Heap dumps on OOM are enabled and stored somewhere persistent.

## 25.4 Anti-Pattern Catalogue

| Smell | Why it hurts | Fix |
|---|---|---|
| `static Map` used as a cache | Unbounded growth, no expiry | Caffeine with size and TTL |
| `new HashMap<>()` field mutated by request threads | Corruption, lost writes, CPU spin | `ConcurrentHashMap` or immutable snapshot |
| `list.contains(x)` in a loop | O(n^2) | Convert to `HashSet` once |
| `LinkedList` "for fast inserts" | Cache misses, 6x memory per element | `ArrayList` / `ArrayDeque` |
| `Collectors.toMap` without merge function on non-unique keys | `IllegalStateException: Duplicate key` in production data | Supply merge function or use `groupingBy` |
| `Collectors.toMap` with possible null values | `NullPointerException` | Filter nulls or collect manually |
| `parallelStream()` in request handling | Competes for the shared common ForkJoinPool | Sequential streams, or a dedicated executor for real parallel work |
| Returning `Set.of`/`HashSet` to JSON | Non-deterministic output order | `List` or sorted collection |
| `findAll()` on large tables | OOM, GC storms | Keyset pagination or streaming |
| Lombok `@Data` on entities | Broken sets, lazy loading, recursion | Explicit entity equality |
| Unbounded executor queue | OOM under overload, unbounded latency | `ArrayBlockingQueue` + rejection policy |
| Recursive `computeIfAbsent` | Hang, ISE, or deadlock depending on JDK and data | Compute outside, then `putIfAbsent` |

## 25.5 The Ten Rules

1. **Default to `ArrayList`, `HashMap`, `HashSet`, `ArrayDeque`** -- deviate only with a reason you can state.
2. **Every long-lived collection needs a bound.** If you cannot state it, you have a leak.
3. **Keys must be immutable** and have well-distributed, consistent `equals`/`hashCode`.
4. **Expose immutable collections** across boundaries; copy defensively in records.
5. **Never share mutable non-thread-safe collections** between threads; prefer immutable snapshots.
6. **Atomic means per key** in `ConcurrentHashMap`; keep `compute*` functions tiny.
7. **Do the memory math** -- bytes per entry x entries x pods -- before production does it for you.
8. **Stream or page large data**; never load unbounded result sets into lists.
9. **Measure before optimizing** with JFR, heap dumps and JMH; justify every non-JDK collection.
10. **Make collections observable** -- sizes, hit rates, queue depths -- so you see problems before users do.

---
