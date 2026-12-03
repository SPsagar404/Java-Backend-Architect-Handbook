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

# Mastering Microservices Architecture -- Design, Patterns, and Enterprise Implementation Guide

---

**Author:** Senior Software Architect
**Target Audience:** Java developers with 3+ years experience aiming for architect-level microservices expertise
**Prerequisites:** Core Java, Spring Boot, SQL, REST APIs, basic Docker knowledge

---

# Table of Contents

1. Microservices Architecture Fundamentals
2. Complete Microservices System Architecture
3. Microservices Core Components
4. Service Discovery Deep Dive
5. API Gateway Architecture
6. Microservices Security Architecture
7. Inter-Service Communication
8. Event-Driven Architecture
9. Distributed Data Management
10. Caching Architecture
11. Microservices Design Patterns
12. Resilience and Fault Tolerance
13. Microservices Deployment Architecture
14. Microservices Observability
15. Production Challenges in Microservices
16. Complete Sample Microservices Project
17. Full Project Structures
18. Build It Yourself -- Order Processing Microservices
19. Splitting a System into Services (Decomposition and DDD)
20. Service-to-Service Communication -- Deep Theory
21. Reliable Messaging -- Outbox, Idempotent Consumers, Ordering
22. Sagas in Depth -- Business Transactions Across Services
23. Data Across Services -- Queries, Joins and Consistency
24. Resilience in Depth -- Stopping Failures From Spreading
25. Security in Depth -- Zero Trust Between Services
26. Observability in Depth -- Seeing Inside a Distributed System
27. Deployment and Release -- Shipping Without Downtime
28. Scaling and Performance Across Services
29. Testing Microservices
30. Migrating From a Monolith -- Step by Step
31. Production Troubleshooting Playbook
32. Architect's Decision Sheet and Quick Revision
33. Microservices Best Practices
34. Interview Questions (100+)
35. Hands-on Exercises

---

# Part 1: Microservices Architecture Fundamentals

## 1.1 What is Microservices Architecture?

Microservices architecture is an approach where an application is built as a collection of **small, independent, loosely coupled services**, each responsible for a specific business capability, running in its own process, and communicating over lightweight protocols (typically HTTP/REST or messaging).

```
Monolith:
+--------------------------------------------------+
|                Single Application                 |
|  +----------+ +----------+ +----------+          |
|  | User     | | Order    | | Payment  |          |
|  | Module   | | Module   | | Module   |          |
|  +----------+ +----------+ +----------+          |
|  +----------+ +----------+ +----------+          |
|  | Inventory| | Notif.   | | Reporting|          |
|  | Module   | | Module   | | Module   |          |
|  +----------+ +----------+ +----------+          |
|           Single Database                         |
+--------------------------------------------------+

Microservices:
+--------+  +--------+  +---------+  +-----------+
| User   |  | Order  |  | Payment |  | Inventory |
| Service|  | Service|  | Service |  | Service   |
+--------+  +--------+  +---------+  +-----------+
| UserDB |  | OrderDB|  |PaymentDB|  |InvDB      |
+--------+  +--------+  +---------+  +-----------+
     |           |            |            |
     +-----------+------------+------------+
                 Message Broker (Kafka)
```

## 1.2 Monolith vs Microservices

| Aspect | Monolith | Microservices |
|---|---|---|
| **Deployment** | Deploy entire application | Deploy individual services |
| **Scaling** | Scale entire application | Scale specific services |
| **Technology** | Single tech stack | Polyglot (different languages per service) |
| **Database** | Single shared database | Database per service |
| **Team structure** | Large team on one codebase | Small teams per service |
| **Failure impact** | One bug can crash everything | Failure isolated to one service |
| **Development speed** | Slow (large codebase) | Fast (small, focused codebases) |
| **Testing** | End-to-end testing complex | Unit/integration testing per service |
| **Communication** | In-process method calls | Network calls (HTTP, messaging) |
| **Complexity** | Simpler architecture | Complex distributed system |

## 1.3 Advantages of Microservices

1. **Independent deployment** -- Update payment service without touching user service
2. **Scalability** -- Scale only the service that needs it (e.g., scale Order Service during sale events)
3. **Technology diversity** -- Java for business logic, Python for ML, Node.js for real-time
4. **Fault isolation** -- If notification service crashes, ordering still works
5. **Team autonomy** -- Each team owns their service end-to-end
6. **Faster development** -- Small codebases are easier to understand and modify

## 1.4 Disadvantages of Microservices

1. **Distributed system complexity** -- Network failures, latency, data consistency
2. **Operational overhead** -- Many services to deploy, monitor, and manage
3. **Data management** -- No simple JOINs across service databases
4. **Testing complexity** -- Integration testing across services is harder
5. **Debugging difficulty** -- Tracing requests across multiple services
6. **Increased infrastructure cost** -- More servers, containers, load balancers

## 1.5 When NOT to Use Microservices

| Scenario | Why Monolith is Better |
|---|---|
| Small team (< 5 developers) | Microservices overhead exceeds benefits |
| Simple domain | No need for independent scaling |
| Startup / MVP | Speed to market matters more |
| Unclear domain boundaries | Bad service boundaries cause constant refactoring |
| No DevOps maturity | Need CI/CD, monitoring, container orchestration |

## 1.6 Real-World Examples

| System | Why Microservices |
|---|---|
| **E-commerce** | Product catalog, orders, payments, inventory all scale independently |
| **Banking** | Account service, transaction service, fraud detection need isolation |
| **Netflix** | 1000+ services; each team owns their domain |
| **Uber** | Ride matching, pricing, payments, notifications are separate services |
| **Government systems** | Eligibility, enrollment, notices are separate bounded contexts |

---

# Part 2: Complete Microservices System Architecture

## 2.1 Enterprise Architecture Diagram

```
+---------------------------------------------------------------------+
|                         CLIENT APPLICATIONS                          |
|  (Web App, Mobile App, Third-party Integrations)                     |
+---------------------------------------------------------------------+
                              |
                              v
+---------------------------------------------------------------------+
|                          LOAD BALANCER                               |
|                        (Nginx / AWS ALB)                             |
+---------------------------------------------------------------------+
                              |
                              v
+---------------------------------------------------------------------+
|                          API GATEWAY                                 |
|                    (Spring Cloud Gateway)                            |
|                                                                      |
|  Responsibilities:                                                   |
|  - Routing          - Authentication     - Rate limiting             |
|  - Load balancing   - Request logging    - Response caching          |
+---------------------------------------------------------------------+
         |              |              |              |
         v              v              v              v
+----------+    +----------+    +----------+    +----------+
| Auth     |    | User     |    | Order    |    | Product  |
| Service  |    | Service  |    | Service  |    | Service  |
| (JWT)    |    |          |    |          |    |          |
+----------+    +----------+    +----------+    +----------+
| AuthDB   |    | UserDB   |    | OrderDB  |    |ProductDB |
+----------+    +----------+    +----------+    +----------+
                                     |
         +---------------------------+---------------------------+
         |                           |                           |
         v                           v                           v
+----------+               +----------+               +----------+
| Payment  |               | Inventory|               | Notif.   |
| Service  |               | Service  |               | Service  |
+----------+               +----------+               +----------+
|PaymentDB |               |  InvDB   |               |  NoSQL   |
+----------+               +----------+               +----------+

Cross-Cutting Concerns:
+------------------+  +------------------+  +------------------+
| Service Discovery|  | Config Server    |  | Message Broker   |
| (Eureka)         |  | (Spring Cloud    |  | (Kafka)          |
|                  |  |  Config)         |  |                  |
+------------------+  +------------------+  +------------------+
+------------------+  +------------------+  +------------------+
| Cache Layer      |  | Distributed      |  | Monitoring       |
| (Redis)          |  | Tracing (Zipkin) |  | (Prometheus +    |
|                  |  |                  |  |  Grafana)        |
+------------------+  +------------------+  +------------------+
```

## 2.2 How Components Interact

| Flow | Description |
|---|---|
| Client -> API Gateway | All requests enter through a single entry point |
| API Gateway -> Auth Service | Validates JWT token for every request |
| API Gateway -> Business Services | Routes requests to appropriate service |
| Service -> Service Discovery | Each service registers itself and discovers others |
| Service -> Config Server | Fetches externalized configuration |
| Service -> Message Broker | Publishes/consumes events asynchronously |
| Service -> Cache | Reads/writes frequently accessed data |
| Service -> Database | Each service has its own dedicated database |
| Monitoring tools | Collect logs, metrics, and traces from all services |

---

# Part 3: Microservices Core Components

## 3.1 API Gateway

| Aspect | Details |
|---|---|
| **What** | Single entry point for all client requests |
| **Why** | Centralizes cross-cutting concerns (auth, routing, rate limiting) |
| **When** | Always, in any microservices architecture |
| **How** | Spring Cloud Gateway, Kong, AWS API Gateway |
| **Where** | Between clients and internal services |

## 3.2 Service Discovery

| Aspect | Details |
|---|---|
| **What** | Registry where services register themselves and find other services |
| **Why** | Services have dynamic IPs in cloud/container environments |
| **When** | Always, unless using Kubernetes native service discovery |
| **How** | Netflix Eureka, HashiCorp Consul, Kubernetes Services |
| **Where** | Central registry accessible by all services |

## 3.3 Config Server

| Aspect | Details |
|---|---|
| **What** | Centralized configuration management for all services |
| **Why** | Avoid hardcoding config; change config without redeployment |
| **When** | Always, especially in multi-environment setups (dev/staging/prod) |
| **How** | Spring Cloud Config backed by Git repository |
| **Where** | Central server that all services connect to on startup |

## 3.4 Authentication Service

| Aspect | Details |
|---|---|
| **What** | Handles user authentication and JWT token generation |
| **Why** | Centralized identity management, single sign-on |
| **When** | Always, in any secured system |
| **How** | Spring Security + JWT + OAuth2 |
| **Where** | Dedicated service called by API Gateway for token validation |

## 3.5 Message Broker

| Aspect | Details |
|---|---|
| **What** | Middleware for asynchronous communication between services |
| **Why** | Decouples services, enables event-driven architecture, handles spikes |
| **When** | For async operations (notifications, analytics, eventual consistency) |
| **How** | Apache Kafka, RabbitMQ, AWS SQS |
| **Where** | Central cluster accessible by all producing/consuming services |

## 3.6 Cache Layer

| Aspect | Details |
|---|---|
| **What** | In-memory data store for frequently accessed data |
| **Why** | Reduces database load, improves response time (sub-millisecond) |
| **When** | For read-heavy data: product catalogs, user sessions, config data |
| **How** | Redis, Memcached |
| **Where** | Between application layer and database |

## 3.7 Monitoring System

| Aspect | Details |
|---|---|
| **What** | Collects logs, metrics, and traces from all services |
| **Why** | Visibility into distributed system health and performance |
| **When** | Always, non-negotiable in production |
| **How** | Prometheus + Grafana (metrics), ELK (logs), Zipkin/Jaeger (traces) |
| **Where** | Centralized monitoring infrastructure |

## 3.8 Database Per Service

| Aspect | Details |
|---|---|
| **What** | Each microservice owns its own database (separate schema or instance) |
| **Why** | Data independence, loose coupling, independent scaling |
| **When** | Always in true microservices architecture |
| **How** | Each service configures its own DataSource |
| **Where** | Dedicated databases (User DB, Order DB, Payment DB, etc.) |

---

# Part 4: Service Discovery Deep Dive

## 4.1 Why Service Discovery?

In cloud/container environments, service instances have **dynamic IP addresses**. They scale up/down, restart, and move between hosts. Service discovery solves: "How does Order Service find Payment Service?"

```
WITHOUT Service Discovery:
  Order Service --> http://192.168.1.45:8082/api/payments  (Hardcoded! Breaks on restart)

WITH Service Discovery:
  Order Service --> "payment-service"  (Logical name resolved dynamically)
```

## 4.2 Netflix Eureka

```
+-------------------+
|   Eureka Server   |  (Service Registry)
|  (port 8761)      |
+-------------------+
   ^     ^     ^
   |     |     |
   | Register  |
   |     |     |
+------+ +------+ +------+
| User | | Order| | Pay  |
| Svc  | | Svc  | | Svc  |
+------+ +------+ +------+

Flow:
1. Each service REGISTERS with Eureka on startup
2. Each service sends HEARTBEAT every 30s
3. When Order Service needs Payment Service:
   - Asks Eureka for "payment-service" instances
   - Gets list: [192.168.1.45:8082, 192.168.1.46:8082]
   - Client-side load balancer picks one
```

### Eureka Server Setup
```java
@SpringBootApplication
@EnableEurekaServer
public class EurekaServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
```

```yaml
# Eureka Server application.yml
server:
  port: 8761
eureka:
  client:
    register-with-eureka: false
    fetch-registry: false
```

### Service Registration
```yaml
# Any microservice application.yml
spring:
  application:
    name: order-service
eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka/
  instance:
    prefer-ip-address: true
```

## 4.3 Kubernetes Service Discovery

In Kubernetes, service discovery is built-in:

```yaml
# Kubernetes Service
apiVersion: v1
kind: Service
metadata:
  name: payment-service
spec:
  selector:
    app: payment-service
  ports:
    - port: 8080
      targetPort: 8080
# Other services call: http://payment-service:8080/api/payments
# Kubernetes DNS resolves the service name automatically
```

---

# Part 5: API Gateway Architecture

## 5.1 Responsibilities

```
Client Request
     |
     v
+--------------------------------------------------+
|                   API GATEWAY                     |
|                                                    |
|  1. ROUTING                                       |
|     /api/users/**    --> user-service              |
|     /api/orders/**   --> order-service             |
|     /api/products/** --> product-service           |
|                                                    |
|  2. AUTHENTICATION                                |
|     Validate JWT token on every request            |
|                                                    |
|  3. RATE LIMITING                                 |
|     Max 100 requests/minute per client             |
|                                                    |
|  4. LOAD BALANCING                                |
|     Distribute requests across service instances   |
|                                                    |
|  5. RESPONSE CACHING                              |
|     Cache GET responses for static data            |
|                                                    |
|  6. REQUEST/RESPONSE LOGGING                      |
|     Log all incoming requests for audit            |
+--------------------------------------------------+
```

## 5.2 Spring Cloud Gateway Implementation

```java
@SpringBootApplication
public class ApiGatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
```

```yaml
# application.yml
server:
  port: 8080

spring:
  application:
    name: api-gateway
  cloud:
    gateway:
      routes:
        - id: user-service
          uri: lb://user-service
          predicates:
            - Path=/api/users/**
          filters:
            - StripPrefix=0

        - id: order-service
          uri: lb://order-service
          predicates:
            - Path=/api/orders/**
          filters:
            - StripPrefix=0

        - id: product-service
          uri: lb://product-service
          predicates:
            - Path=/api/products/**
          filters:
            - StripPrefix=0

        - id: payment-service
          uri: lb://payment-service
          predicates:
            - Path=/api/payments/**
          filters:
            - StripPrefix=0
```

## 5.3 Custom Authentication Filter

```java
@Component
public class JwtAuthenticationFilter implements GatewayFilterFactory<JwtAuthenticationFilter.Config> {

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    public GatewayFilter apply(Config config) {
        return (exchange, chain) -> {
            String path = exchange.getRequest().getURI().getPath();

            // Skip auth for public endpoints
            if (isPublicEndpoint(path)) {
                return chain.filter(exchange);
            }

            String authHeader = exchange.getRequest().getHeaders()
                .getFirst(HttpHeaders.AUTHORIZATION);

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }

            String token = authHeader.substring(7);
            try {
                Claims claims = jwtUtil.validateToken(token);
                // Add user info to headers for downstream services
                ServerHttpRequest modifiedRequest = exchange.getRequest()
                    .mutate()
                    .header("X-User-Id", claims.getSubject())
                    .header("X-User-Role", claims.get("role", String.class))
                    .build();
                return chain.filter(exchange.mutate().request(modifiedRequest).build());
            } catch (JwtException e) {
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }
        };
    }

    private boolean isPublicEndpoint(String path) {
        return path.startsWith("/api/auth/login") ||
               path.startsWith("/api/auth/register") ||
               path.startsWith("/actuator");
    }

    public static class Config { }
}
```

## 5.4 Rate Limiting

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: user-service
          uri: lb://user-service
          predicates:
            - Path=/api/users/**
          filters:
            - name: RequestRateLimiter
              args:
                redis-rate-limiter.replenishRate: 10
                redis-rate-limiter.burstCapacity: 20
                key-resolver: "#{@userKeyResolver}"
```

```java
@Bean
public KeyResolver userKeyResolver() {
    return exchange -> Mono.just(
        exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
    );
}
```

---

# Part 6: Microservices Security Architecture

## 6.1 JWT-Based Authentication Flow

```
1. Client sends credentials:
   POST /api/auth/login
   { "email": "user@mail.com", "password": "secret" }

2. Auth Service validates credentials:
   - Check user in database
   - Verify password hash
   - Generate JWT token with claims (userId, role, expiry)

3. Auth Service returns JWT:
   { "token": "eyJhbGciOiJIUzI1NiIs..." }

4. Client sends JWT with every request:
   GET /api/orders
   Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

5. API Gateway validates JWT:
   - Verify signature
   - Check expiration
   - Extract user info
   - Forward to downstream service with user headers

6. Downstream service trusts the headers:
   X-User-Id: 42
   X-User-Role: ADMIN
```

## 6.2 JWT Token Structure

```
Header:    { "alg": "HS256", "typ": "JWT" }
Payload:   { "sub": "42", "email": "user@mail.com",
             "role": "ADMIN", "iat": 1709812345, "exp": 1709898745 }
Signature: HMACSHA256(base64(header) + "." + base64(payload), secret)
```

## 6.3 Auth Service Implementation

```java
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<UserDTO> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(201).body(authService.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@RequestBody RefreshRequest req) {
        return ResponseEntity.ok(authService.refreshToken(req.getRefreshToken()));
    }
}

@Service
public class AuthService {

    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtUtil jwtUtil;

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
            .orElseThrow(() -> new AuthException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new AuthException("Invalid credentials");
        }

        String accessToken = jwtUtil.generateToken(user.getId(),
            user.getEmail(), user.getRole().name());
        String refreshToken = jwtUtil.generateRefreshToken(user.getId());

        return new AuthResponse(accessToken, refreshToken, 86400);
    }
}
```

## 6.4 OAuth2 Integration

```
OAuth2 Flow (Third-party login):

1. Client -> Auth Service: "Login with Google"
2. Auth Service -> Google: Redirect user to Google login
3. User logs in on Google
4. Google -> Auth Service: Authorization code
5. Auth Service -> Google: Exchange code for user info
6. Auth Service creates/updates local user
7. Auth Service -> Client: JWT token

This enables:
- "Login with Google/GitHub/Microsoft"
- Single Sign-On (SSO)
- Delegated authentication
```

## 6.5 Role-Based Access Control (RBAC)

```java
// Custom annotation for role checking
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequiresRole {
    String[] value();
}

// Interceptor in each microservice
@Component
public class RoleAuthorizationInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request,
                              HttpServletResponse response,
                              Object handler) {
        if (handler instanceof HandlerMethod method) {
            RequiresRole annotation = method.getMethodAnnotation(RequiresRole.class);
            if (annotation != null) {
                String userRole = request.getHeader("X-User-Role");
                if (!Arrays.asList(annotation.value()).contains(userRole)) {
                    response.setStatus(HttpStatus.FORBIDDEN.value());
                    return false;
                }
            }
        }
        return true;
    }
}

// Usage in controller
@GetMapping("/admin/reports")
@RequiresRole({"ADMIN", "MANAGER"})
public List<Report> getReports() { ... }
```

---

# Part 7: Inter-Service Communication

## 7.1 Synchronous Communication (REST)

```
Order Service  ----HTTP GET---->  Payment Service
               <---Response----
               (Blocking, waits for response)
```

### Using OpenFeign (Declarative REST Client)

```java
// Payment Service Feign Client (defined in Order Service)
@FeignClient(name = "payment-service",
             fallback = PaymentServiceFallback.class)
public interface PaymentServiceClient {

    @PostMapping("/api/payments")
    PaymentResponse processPayment(@RequestBody PaymentRequest request);

    @GetMapping("/api/payments/{orderId}")
    PaymentResponse getPaymentByOrderId(@PathVariable Long orderId);
}

// Usage in Order Service
@Service
public class OrderService {

    @Autowired
    private PaymentServiceClient paymentClient;

    @Transactional
    public Order placeOrder(OrderRequest request) {
        Order order = orderRepository.save(new Order(request));

        // Synchronous call to Payment Service
        PaymentResponse payment = paymentClient.processPayment(
            new PaymentRequest(order.getId(), order.getTotalAmount()));

        if ("SUCCESS".equals(payment.getStatus())) {
            order.setStatus(OrderStatus.CONFIRMED);
        } else {
            order.setStatus(OrderStatus.PAYMENT_FAILED);
        }
        return orderRepository.save(order);
    }
}

// Fallback for circuit breaker
@Component
public class PaymentServiceFallback implements PaymentServiceClient {
    @Override
    public PaymentResponse processPayment(PaymentRequest request) {
        return new PaymentResponse("PENDING", "Payment service unavailable");
    }

    @Override
    public PaymentResponse getPaymentByOrderId(Long orderId) {
        return new PaymentResponse("UNKNOWN", "Payment service unavailable");
    }
}
```

## 7.2 Asynchronous Communication (Messaging)

```
Order Service  --publish event-->  [Kafka Topic]  --consume-->  Notification Service
               (Non-blocking, fire and forget)                  Inventory Service
                                                                Analytics Service
```

### Kafka Producer (Order Service)

```java
@Service
public class OrderEventPublisher {

    @Autowired
    private KafkaTemplate<String, OrderEvent> kafkaTemplate;

    public void publishOrderCreated(Order order) {
        OrderEvent event = new OrderEvent(
            order.getId(), "ORDER_CREATED",
            order.getCustomerId(), order.getTotalAmount(),
            Instant.now());

        kafkaTemplate.send("order-events", order.getId().toString(), event);
    }
}
```

### Kafka Consumer (Notification Service)

```java
@Service
public class OrderEventConsumer {

    @Autowired
    private NotificationService notificationService;

    @KafkaListener(topics = "order-events", groupId = "notification-group")
    public void handleOrderEvent(OrderEvent event) {
        switch (event.getType()) {
            case "ORDER_CREATED" ->
                notificationService.sendOrderConfirmation(event.getCustomerId());
            case "ORDER_SHIPPED" ->
                notificationService.sendShippingNotification(event.getCustomerId());
            case "ORDER_DELIVERED" ->
                notificationService.sendDeliveryConfirmation(event.getCustomerId());
        }
    }
}
```

## 7.3 When to Use Synchronous vs Asynchronous

| Criteria | Synchronous (REST/Feign) | Asynchronous (Kafka/RabbitMQ) |
|---|---|---|
| **Response needed** | Immediately | Not immediately |
| **Coupling** | Tight (caller waits) | Loose (fire and forget) |
| **Failure handling** | Caller must handle | Retry from queue |
| **Use case** | Get payment status | Send notification |
| **Consistency** | Strong | Eventual |
| **Performance** | Blocked | Non-blocking |
| **Example** | Check inventory before order | Publish order event for analytics |

---



# Part 8: Event-Driven Architecture

## 8.1 What is Event-Driven Architecture?

A pattern where services communicate by producing and consuming **events** rather than making direct calls. An event represents something that happened: "Order was created", "Payment was processed", "Inventory was updated".

### Why Event-Driven Over REST Calls
| REST (Synchronous) | Event-Driven (Asynchronous) |
|---|---|
| Order Service CALLS Inventory directly | Order Service PUBLISHES event, doesn't know consumers |
| If Inventory is down, Order fails | Order succeeds immediately, Inventory processes later |
| Adding a new consumer requires changing Order Service | New consumers subscribe without any changes |
| Tight coupling between services | Loose coupling -- services don't know about each other |

### When to Use Event-Driven Architecture
- **Multiple services** need to react to the same business event
- Services can tolerate **eventual consistency** (not instant)
- You need **audit trail** of all events (event log)
- System needs to handle **traffic spikes** (events buffered in queue)

### When NOT to Use
- Simple CRUD applications with 2-3 services
- When you need **immediate consistency** across services
- When the added complexity of Kafka/RabbitMQ is not justified

```
+----------+                            +----------+
| Order    |  --OrderCreatedEvent-->    | Inventory|
| Service  |                            | Service  |
| (Producer|  --OrderCreatedEvent-->    +----------+
|          |                            +----------+
+----------+  --OrderCreatedEvent-->    | Notif.   |
                                        | Service  |
              [Kafka Topic:             +----------+
               order-events]            +----------+
                                        | Analytics|
                                        | Service  |
                                        +----------+

Key difference from REST:
- REST: Order Service CALLS Inventory Service directly (coupled)
- Events: Order Service PUBLISHES event, doesn't know who consumes it (decoupled)
```

## 8.2 Kafka Architecture

```
+---------+     +---------+     +---------+
|Producer1|     |Producer2|     |Producer3|
|(Order)  |     |(Payment)|     |(User)   |
+---------+     +---------+     +---------+
     |               |               |
     v               v               v
+--------------------------------------------------+
|                  KAFKA CLUSTER                    |
|                                                    |
|  Topic: order-events                              |
|  +----------+ +----------+ +----------+           |
|  |Partition0| |Partition1| |Partition2|           |
|  +----------+ +----------+ +----------+           |
|                                                    |
|  Topic: payment-events                            |
|  +----------+ +----------+                        |
|  |Partition0| |Partition1|                        |
|  +----------+ +----------+                        |
+--------------------------------------------------+
     |               |               |
     v               v               v
+---------+     +---------+     +---------+
|Consumer1|     |Consumer2|     |Consumer3|
|(Notif.) |     |(Invent.)|     |(Analyt.)|
+---------+     +---------+     +---------+
```

## 8.3 Event Classes

```java
// Base event
public abstract class BaseEvent {
    private String eventId;
    private String eventType;
    private Instant timestamp;
    private String source;
}

// Order events
public class OrderCreatedEvent extends BaseEvent {
    private Long orderId;
    private Long customerId;
    private List<OrderItemDTO> items;
    private BigDecimal totalAmount;
    private String shippingAddress;
}

public class OrderCancelledEvent extends BaseEvent {
    private Long orderId;
    private String reason;
}

// Payment events
public class PaymentProcessedEvent extends BaseEvent {
    private Long paymentId;
    private Long orderId;
    private BigDecimal amount;
    private String status; // SUCCESS, FAILED
    private String transactionId;
}

// Inventory events
public class InventoryUpdatedEvent extends BaseEvent {
    private Long productId;
    private int previousQuantity;
    private int newQuantity;
    private String updateReason; // ORDER, RESTOCK, ADJUSTMENT
}
```

## 8.4 Kafka Configuration

```yaml
# application.yml
spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
      acks: all
      retries: 3
    consumer:
      group-id: ${spring.application.name}
      auto-offset-reset: earliest
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        spring.json.trusted.packages: "com.app.event"
```

## 8.5 Real-World Event Flow: Order Placement

```
Step 1: Client places order
        POST /api/orders { items, address, paymentMethod }

Step 2: Order Service creates order (status: PENDING)
        Publishes: OrderCreatedEvent to "order-events"

Step 3: Inventory Service consumes OrderCreatedEvent
        Reserves stock for each item
        Publishes: InventoryReservedEvent to "inventory-events"

Step 4: Payment Service consumes OrderCreatedEvent
        Charges customer's payment method
        Publishes: PaymentProcessedEvent to "payment-events"

Step 5: Order Service consumes PaymentProcessedEvent
        If SUCCESS: updates order status to CONFIRMED
        If FAILED: updates order status to PAYMENT_FAILED
                   Publishes: OrderCancelledEvent

Step 6: Notification Service consumes all events
        Sends email/SMS for each status change
```

---

# Part 9: Distributed Data Management

### Why Distributed Data is Hard
In a monolith, all data lives in one database -- you can use JOINs, foreign keys, and multi-table transactions. In microservices, each service has its own database. This creates three fundamental challenges:

| Challenge | Monolith Solution | Microservices Solution |
|---|---|---|
| Cross-service queries | SQL JOIN | API calls + data denormalization |
| Multi-service transactions | Single DB transaction | Saga pattern |
| Data consistency | ACID guarantees | Eventual consistency + event sourcing |

> **CAP Theorem Reminder:** In a distributed system, you can only guarantee 2 of 3: Consistency, Availability, Partition Tolerance. Most microservices choose AP (Available + Partition Tolerant) and accept eventual consistency.

## 9.1 Database Per Service Pattern

Each microservice owns its data and exposes it only through its API. No direct cross-service database access.

```
+---------+     +---------+     +---------+
| User    |     | Order   |     | Product |
| Service |     | Service |     | Service |
+---------+     +---------+     +---------+
     |               |               |
+---------+     +---------+     +---------+
| UserDB  |     | OrderDB |     |ProductDB|
|PostgreSQL|    | MySQL   |     |MongoDB  |
+---------+     +---------+     +---------+

Rules:
1. Only User Service accesses UserDB
2. Order Service CANNOT query UserDB directly
3. If Order Service needs user info, it calls User Service API
4. Each service can use different database technology
```

## 9.2 Challenges

### Distributed Transactions
In monolith: single database transaction across all tables.
In microservices: order creation + payment + inventory involve 3 different databases.

### Data Consistency
Without shared DB, you can't use JOINs or foreign keys across services. Data may be temporarily inconsistent (eventual consistency).

## 9.3 Saga Pattern

### What is the Saga Pattern?
A sequence of local transactions where each service publishes events to trigger the next step. If one step fails, compensating transactions undo previous steps.

### Why Sagas Over Distributed Transactions (2PC)
| Two-Phase Commit (2PC) | Saga Pattern |
|---|---|
| Locks resources across services | No distributed locks |
| Single coordinator failure = system freeze | Each service acts independently |
| Not scalable | Scales with number of services |
| Tight coupling | Loose coupling |

### Two Approaches
| Choreography | Orchestration |
|---|---|
| Services react to events independently | Central coordinator directs each step |
| No single point of failure | Easier to understand and debug |
| Harder to track overall progress | Coordinator can track saga state |
| Best for simple sagas (3-4 steps) | Best for complex sagas (5+ steps) |

### Choreography-Based Saga
```
Order Service         Inventory Service      Payment Service
     |                       |                      |
     | OrderCreated          |                      |
     +---------------------->|                      |
     |                       | StockReserved        |
     |                       +--------------------->|
     |                       |                      | PaymentProcessed
     |<---------------------+----------------------+
     | Update to CONFIRMED   |                      |
     |                       |                      |

FAILURE (Payment fails):
     |                       |                      |
     |                       |        PaymentFailed |
     |                       |<---------------------+
     |                       | Release stock        |
     | OrderCancelled        | (Compensating txn)   |
     |<----------------------+                      |
```

### Orchestration-Based Saga
```java
@Service
public class OrderSagaOrchestrator {

    @Autowired private OrderRepository orderRepository;
    @Autowired private InventoryServiceClient inventoryClient;
    @Autowired private PaymentServiceClient paymentClient;
    @Autowired private NotificationServiceClient notificationClient;

    @Transactional
    public OrderResult executeOrderSaga(OrderRequest request) {
        // Step 1: Create order
        Order order = orderRepository.save(new Order(request, OrderStatus.PENDING));

        try {
            // Step 2: Reserve inventory
            InventoryResponse inv = inventoryClient.reserve(order.getItems());
            if (!inv.isSuccess()) {
                order.setStatus(OrderStatus.FAILED);
                order.setFailureReason("Insufficient stock");
                return OrderResult.failed(order);
            }

            // Step 3: Process payment
            PaymentResponse pay = paymentClient.process(
                new PaymentRequest(order.getId(), order.getTotalAmount()));
            if (!pay.isSuccess()) {
                // Compensate: release inventory
                inventoryClient.release(order.getItems());
                order.setStatus(OrderStatus.PAYMENT_FAILED);
                return OrderResult.failed(order);
            }

            // Step 4: Confirm order
            order.setStatus(OrderStatus.CONFIRMED);
            order.setPaymentId(pay.getTransactionId());
            orderRepository.save(order);

            // Step 5: Notify customer
            notificationClient.sendConfirmation(order.getCustomerId(), order.getId());

            return OrderResult.success(order);

        } catch (Exception e) {
            // Compensate all previous steps
            compensate(order);
            throw new OrderProcessingException("Saga failed", e);
        }
    }

    private void compensate(Order order) {
        try { inventoryClient.release(order.getItems()); } catch (Exception ignored) {}
        try { paymentClient.refund(order.getId()); } catch (Exception ignored) {}
        order.setStatus(OrderStatus.FAILED);
        orderRepository.save(order);
    }
}
```

## 9.4 CQRS (Command Query Responsibility Segregation)

### What is CQRS?
Separate the write model (commands) from the read model (queries). Use different data stores, schemas, and even programming models for reads and writes.

### Why CQRS?
- **Reads and writes have different performance requirements** -- reads need fast denormalized data, writes need normalized integrity
- **Read-heavy systems** (100 reads per write) benefit from optimized read stores
- **Complex queries** can use search indexes (Elasticsearch) while writes use relational DB

### When NOT to Use CQRS
- Simple CRUD applications -- the complexity is not justified
- When strong consistency is required (CQRS introduces eventual consistency)
- Small datasets where a single database handles both read/write efficiently

```
Commands (Write):                    Queries (Read):
POST /api/orders                     GET /api/orders?status=PENDING
PUT /api/orders/{id}/cancel          GET /api/orders/dashboard

+----------+     Publish      +-----------+
| Command  | --- Event -----> | Query     |
| Service  |                  | Service   |
| (Write)  |                  | (Read)    |
+----------+                  +-----------+
| Normalized|                 |Denormalized|
| PostgreSQL|                 |MongoDB /   |
|           |                 |Elasticsearch|
+-----------+                 +-----------+
```

## 9.5 Event Sourcing

Instead of storing current state, store all events that led to the current state.

```
Traditional: Account table row -> { id: 1, balance: 500 }

Event Sourcing: Event log
  Event 1: AccountCreated  { amount: 0 }
  Event 2: MoneyDeposited  { amount: 1000 }
  Event 3: MoneyWithdrawn  { amount: 300 }
  Event 4: MoneyWithdrawn  { amount: 200 }
  Current state: 0 + 1000 - 300 - 200 = 500

Benefits:
- Complete audit trail
- Can rebuild state at any point in time
- Can replay events to debug issues
```

---

# Part 10: Caching Architecture

### What is Caching in Microservices?
Caching stores frequently accessed data in fast storage (Redis, in-memory) to reduce database load and improve response times.

### Why Caching is Critical
In a microservices architecture, a single user request may trigger 3-5 inter-service calls. Without caching, each call hits its database, creating a cascade of queries. Caching can reduce response time from **200ms to 2ms**.

### Cache Strategy Decision Guide
| Strategy | How It Works | Use When |
|---|---|---|
| **Cache-Aside** | App checks cache, on miss loads from DB and writes to cache | Read-heavy, tolerates stale data |
| **Write-Through** | App writes to cache AND DB simultaneously | Need immediate cache consistency |
| **Write-Behind** | App writes to cache, async writes to DB | Write-heavy, tolerates data loss risk |
| **Read-Through** | Cache itself loads data from DB on miss | Simplified app logic |

### When NOT to Use Caching
- **Frequently changing data** -- cache becomes stale immediately
- **Unique queries** -- every query is different, cache hit rate is near 0%
- When **data consistency** is critical (financial balances)

## 10.1 Why Caching in Microservices?

```
WITHOUT Cache:
  Client -> API -> Service -> Database (every time)
  Response time: 50-200ms

WITH Cache:
  Client -> API -> Service -> Redis (cache hit)
  Response time: 1-5ms

  Client -> API -> Service -> Redis (cache miss) -> Database
  Response time: 50-200ms (first time only)
```

## 10.2 Cache Strategies

### Cache-Aside (Lazy Loading)
```java
@Service
public class ProductService {

    @Autowired private ProductRepository productRepository;
    @Autowired private RedisTemplate<String, Product> redisTemplate;

    public Product getProduct(Long id) {
        String key = "product:" + id;

        // 1. Check cache first
        Product cached = redisTemplate.opsForValue().get(key);
        if (cached != null) {
            return cached; // Cache hit
        }

        // 2. Cache miss -- load from database
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Product not found"));

        // 3. Store in cache for future requests
        redisTemplate.opsForValue().set(key, product, Duration.ofMinutes(30));

        return product;
    }

    // Invalidate cache on update
    public Product updateProduct(Long id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id).orElseThrow();
        product.setName(request.getName());
        product.setPrice(request.getPrice());
        Product saved = productRepository.save(product);

        // Invalidate cache
        redisTemplate.delete("product:" + id);

        return saved;
    }
}
```

### Write-Through Cache
```java
// Data is written to cache AND database simultaneously
public Product saveProduct(Product product) {
    Product saved = productRepository.save(product);    // Write to DB
    redisTemplate.opsForValue().set(                     // Write to cache
        "product:" + saved.getId(), saved, Duration.ofHours(1));
    return saved;
}
```

### Write-Behind Cache (Write-Back)
```
Data written to cache first, then asynchronously persisted to database.
- Faster writes (cache is in-memory)
- Risk of data loss if cache crashes before DB write
- Used for high-throughput write scenarios
```

## 10.3 Spring Boot + Redis Configuration

```yaml
spring:
  data:
    redis:
      host: localhost
      port: 6379
      timeout: 2000ms
  cache:
    type: redis
    redis:
      time-to-live: 3600000  # 1 hour in ms
```

```java
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory factory) {
        RedisCacheConfiguration config = RedisCacheConfiguration.defaultCacheConfig()
            .entryTtl(Duration.ofMinutes(30))
            .disableCachingNullValues()
            .serializeValuesWith(RedisSerializationContext.SerializationPair
                .fromSerializer(new GenericJackson2JsonRedisSerializer()));

        return RedisCacheManager.builder(factory)
            .cacheDefaults(config)
            .withCacheConfiguration("products",
                RedisCacheConfiguration.defaultCacheConfig()
                    .entryTtl(Duration.ofHours(1)))
            .withCacheConfiguration("users",
                RedisCacheConfiguration.defaultCacheConfig()
                    .entryTtl(Duration.ofMinutes(15)))
            .build();
    }
}

// Usage with @Cacheable
@Service
public class ProductService {

    @Cacheable(value = "products", key = "#id")
    public Product getProduct(Long id) {
        return productRepository.findById(id).orElseThrow();
    }

    @CacheEvict(value = "products", key = "#id")
    public void updateProduct(Long id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id).orElseThrow();
        product.setName(request.getName());
        productRepository.save(product);
    }

    @CacheEvict(value = "products", allEntries = true)
    public void clearProductCache() { }
}
```

---

# Part 11: Microservices Design Patterns

### Overview of Key Patterns
Microservices patterns solve recurring problems in distributed systems. Understanding WHEN to use each pattern is as important as understanding HOW it works.

| Pattern | Problem It Solves |
|---|---|
| **API Gateway** | Single entry point for all clients |
| **Circuit Breaker** | Prevent cascade failures when a service is down |
| **Bulkhead** | Isolate failures so one slow service doesn't kill all |
| **Saga** | Distributed transactions across services |
| **Strangler Fig** | Gradual migration from monolith to microservices |
| **Sidecar** | Cross-cutting concerns (logging, mTLS) without code changes |

## 11.1 API Gateway Pattern

Already covered in Part 5. Single entry point for all clients, handles routing, auth, rate limiting.

## 11.2 Circuit Breaker Pattern

**Problem:** If Payment Service is down, Order Service keeps sending requests, wasting resources and degrading user experience.

**Solution:** Circuit breaker detects failures and stops calling the failing service temporarily.

```
States:
  CLOSED  --> Requests flow normally
              If failure threshold exceeded --> OPEN

  OPEN    --> All requests fail immediately (fast fail)
              After wait duration --> HALF_OPEN

  HALF_OPEN -> Allow limited requests to test recovery
               If success --> CLOSED
               If failure --> OPEN

Timeline:
  |---CLOSED---|---OPEN---|---HALF_OPEN---|---CLOSED---|
  normal calls   fast fail   test calls     back to normal
```

## 11.3 Bulkhead Pattern

**Problem:** One slow service consumes all threads, blocking other services.

**Solution:** Isolate thread pools per service call.

```
WITHOUT Bulkhead:
  [Thread Pool: 200 threads]
  All service calls share same pool
  If Payment Service is slow -> all 200 threads blocked -> entire app hangs

WITH Bulkhead:
  [Pool A: 50 threads] -> Payment Service calls
  [Pool B: 50 threads] -> Inventory Service calls
  [Pool C: 100 threads] -> Other calls
  If Payment Service is slow -> only 50 threads blocked -> rest works fine
```

## 11.4 Saga Pattern

Already covered in Part 9. Manages distributed transactions across services.

## 11.5 Strangler Pattern

**Problem:** How to migrate from monolith to microservices without a big-bang rewrite.

**Solution:** Gradually replace monolith functionality with microservices.

```
Phase 1: All traffic goes to monolith
  Client -> [Monolith with all features]

Phase 2: New features built as microservices, old ones still in monolith
  Client -> [API Gateway]
                |
         +------+------+
         |             |
    [New user     [Monolith
     service]      (orders, payments, etc.)]

Phase 3: Gradually move features out
  Client -> [API Gateway]
         |         |         |
    [User Svc] [Order Svc] [Monolith (remaining)]

Phase 4: Monolith fully replaced
  Client -> [API Gateway]
         |         |         |
    [User Svc] [Order Svc] [Payment Svc]
```

## 11.6 Sidecar Pattern

Deploy helper functionality alongside the main service in the same container/pod.

```
+-----------------------------------+
| Pod / Host                        |
|  +-------------+  +------------+  |
|  | Main        |  | Sidecar    |  |
|  | Application |  | (Envoy     |  |
|  | (Java)      |  |  proxy)    |  |
|  +-------------+  +------------+  |
|        |                |         |
|        +---local net----+         |
+-----------------------------------+
Sidecar handles:
  - mTLS between services
  - Logging agent
  - Health checking
  - Traffic management
```

---

# Part 12: Resilience and Fault Tolerance

### Why Resilience Matters in Microservices
In a monolith, failures are typically all-or-nothing. In microservices, **partial failures** are common -- one service may be down while others work fine. Resilience patterns ensure the entire system doesn't collapse when one service fails.

### The Four Pillars of Resilience
| Pattern | What It Does | Real-World Analogy |
|---|---|---|
| **Circuit Breaker** | Stops calling a failing service | Electrical circuit breaker |
| **Retry** | Automatically retries failed calls | Redial a phone call |
| **Rate Limiter** | Limits how many calls per second | Traffic speed limit |
| **Timeout** | Sets maximum wait time for a response | Restaurant wait time limit |

### Resilience4j -- The Standard Library
Resilience4j is the recommended library for resilience in Spring Boot 3+. It replaces Netflix Hystrix (which is deprecated).

## 12.1 Resilience4j Circuit Breaker

```xml
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot3</artifactId>
</dependency>
```

```yaml
resilience4j:
  circuitbreaker:
    instances:
      paymentService:
        registerHealthIndicator: true
        slidingWindowSize: 10
        failureRateThreshold: 50
        waitDurationInOpenState: 10s
        permittedNumberOfCallsInHalfOpenState: 3
        slidingWindowType: COUNT_BASED
```

```java
@Service
public class OrderService {

    @CircuitBreaker(name = "paymentService", fallbackMethod = "paymentFallback")
    public PaymentResponse processPayment(PaymentRequest request) {
        return paymentServiceClient.process(request);
    }

    // Fallback when circuit is open
    private PaymentResponse paymentFallback(PaymentRequest request, Throwable t) {
        log.warn("Payment service unavailable, queuing for later: {}", t.getMessage());
        paymentQueue.enqueue(request); // Queue for retry later
        return new PaymentResponse("PENDING", "Payment queued for processing");
    }
}
```

## 12.2 Retry

```yaml
resilience4j:
  retry:
    instances:
      inventoryService:
        maxAttempts: 3
        waitDuration: 500ms
        retryExceptions:
          - java.io.IOException
          - java.net.SocketTimeoutException
        ignoreExceptions:
          - com.app.exception.BusinessException
```

```java
@Retry(name = "inventoryService", fallbackMethod = "inventoryFallback")
public InventoryResponse checkStock(Long productId) {
    return inventoryClient.getStock(productId);
}
```

## 12.3 Rate Limiter

```yaml
resilience4j:
  ratelimiter:
    instances:
      externalApi:
        limitForPeriod: 50
        limitRefreshPeriod: 1s
        timeoutDuration: 500ms
```

```java
@RateLimiter(name = "externalApi")
public ExternalData callExternalApi(String param) {
    return externalApiClient.getData(param);
}
```

## 12.4 Timeout

```java
@TimeLimiter(name = "paymentService", fallbackMethod = "timeoutFallback")
public CompletableFuture<PaymentResponse> processPaymentAsync(PaymentRequest request) {
    return CompletableFuture.supplyAsync(() -> paymentClient.process(request));
}
```

```yaml
resilience4j:
  timelimiter:
    instances:
      paymentService:
        timeoutDuration: 3s
        cancelRunningFuture: true
```

## 12.5 Combining Patterns

```java
// Order of execution: Retry -> CircuitBreaker -> RateLimiter -> TimeLimiter
@CircuitBreaker(name = "paymentService", fallbackMethod = "fallback")
@Retry(name = "paymentService")
@RateLimiter(name = "paymentService")
public PaymentResponse processPayment(PaymentRequest request) {
    return paymentServiceClient.process(request);
}
```

---

# Part 13: Microservices Deployment Architecture

## 13.1 Docker

### Dockerfile for Spring Boot Service
```dockerfile
# Multi-stage build
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN ./mvnw package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar

# Non-root user for security
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO- http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
```

## 13.2 Docker Compose (Development)

```yaml
version: '3.8'
services:
  # Infrastructure
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: admin123
    ports: ["5432:5432"]
    volumes: ["postgres_data:/var/lib/postgresql/data"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    ports: ["9092:9092"]
    environment:
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:29092,EXTERNAL://localhost:9092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,EXTERNAL:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1

  # Services
  eureka-server:
    build: ./eureka-server
    ports: ["8761:8761"]

  config-server:
    build: ./config-server
    ports: ["8888:8888"]
    depends_on: [eureka-server]

  api-gateway:
    build: ./api-gateway
    ports: ["8080:8080"]
    depends_on: [eureka-server, config-server]

  user-service:
    build: ./user-service
    depends_on: [postgres, eureka-server, config-server]
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/userdb

  order-service:
    build: ./order-service
    depends_on: [postgres, kafka, eureka-server, config-server]
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/orderdb

  payment-service:
    build: ./payment-service
    depends_on: [postgres, kafka, eureka-server, config-server]

  notification-service:
    build: ./notification-service
    depends_on: [kafka, eureka-server]

volumes:
  postgres_data:
```

## 13.3 Kubernetes Deployment

```yaml
# Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: order-service
  template:
    metadata:
      labels:
        app: order-service
    spec:
      containers:
        - name: order-service
          image: myregistry/order-service:1.2.0
          ports:
            - containerPort: 8080
          resources:
            requests:
              memory: "256Mi"
              cpu: "250m"
            limits:
              memory: "512Mi"
              cpu: "500m"
          livenessProbe:
            httpGet:
              path: /actuator/health/liveness
              port: 8080
            initialDelaySeconds: 30
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /actuator/health/readiness
              port: 8080
            initialDelaySeconds: 15
            periodSeconds: 5
          env:
            - name: SPRING_DATASOURCE_URL
              valueFrom:
                secretKeyRef:
                  name: order-db-secret
                  key: url
---
# Service
apiVersion: v1
kind: Service
metadata:
  name: order-service
spec:
  selector:
    app: order-service
  ports:
    - port: 8080
      targetPort: 8080
  type: ClusterIP
---
# HorizontalPodAutoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: order-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: order-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

---



# Part 14: Microservices Observability

## 14.1 Three Pillars of Observability

```
+------------------------------------------------------------------+
|                     OBSERVABILITY                                 |
|                                                                    |
|  +------------------+  +-----------------+  +-----------------+   |
|  |     LOGGING      |  |    METRICS      |  |   TRACING       |   |
|  |                  |  |                 |  |                 |   |
|  | What happened?   |  | How is the      |  | Where did the   |   |
|  | Error details    |  | system doing?   |  | request go?     |   |
|  |                  |  |                 |  |                 |   |
|  | Tools:           |  | Tools:          |  | Tools:          |   |
|  | ELK Stack        |  | Prometheus      |  | Zipkin          |   |
|  | (Elasticsearch,  |  | Grafana         |  | Jaeger          |   |
|  |  Logstash,       |  | Micrometer      |  | OpenTelemetry   |   |
|  |  Kibana)         |  |                 |  |                 |   |
|  +------------------+  +-----------------+  +-----------------+   |
+------------------------------------------------------------------+
```

## 14.2 Centralized Logging (ELK Stack)

```
+---------+     +---------+     +---------+
| User    |     | Order   |     | Payment |
| Service |     | Service |     | Service |
| (logs)  |     | (logs)  |     | (logs)  |
+---------+     +---------+     +---------+
     |               |               |
     v               v               v
+--------------------------------------------------+
|               Logstash / Fluentd                  |
|         (Collects and transforms logs)            |
+--------------------------------------------------+
                      |
                      v
+--------------------------------------------------+
|              Elasticsearch                        |
|          (Indexes and stores logs)                |
+--------------------------------------------------+
                      |
                      v
+--------------------------------------------------+
|                 Kibana                            |
|        (Search, visualize, dashboard)             |
+--------------------------------------------------+
```

### Structured Logging Configuration
```yaml
# logback-spring.xml
<configuration>
  <appender name="JSON" class="net.logstash.logback.appender.LogstashTcpSocketAppender">
    <destination>logstash:5000</destination>
    <encoder class="net.logstash.logback.encoder.LogstashEncoder">
      <customFields>{"service":"${spring.application.name}"}</customFields>
    </encoder>
  </appender>

  <root level="INFO">
    <appender-ref ref="JSON" />
  </root>
</configuration>
```

### Correlation ID for Request Tracing
```java
@Component
public class CorrelationIdFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response,
                          FilterChain chain) throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        String correlationId = httpRequest.getHeader("X-Correlation-Id");
        if (correlationId == null) {
            correlationId = UUID.randomUUID().toString();
        }
        MDC.put("correlationId", correlationId);
        try {
            chain.doFilter(request, response);
        } finally {
            MDC.remove("correlationId");
        }
    }
}
```

## 14.3 Metrics (Prometheus + Grafana)

```yaml
# application.yml
management:
  endpoints:
    web:
      exposure:
        include: health, metrics, prometheus
  metrics:
    export:
      prometheus:
        enabled: true
    tags:
      application: ${spring.application.name}
```

```java
// Custom business metrics
@Service
public class OrderService {

    private final Counter orderCounter;
    private final Timer orderProcessingTimer;

    public OrderService(MeterRegistry registry) {
        this.orderCounter = Counter.builder("orders.created")
            .tag("service", "order-service")
            .description("Total orders created")
            .register(registry);

        this.orderProcessingTimer = Timer.builder("orders.processing.time")
            .tag("service", "order-service")
            .description("Order processing duration")
            .register(registry);
    }

    public Order createOrder(OrderRequest request) {
        return orderProcessingTimer.record(() -> {
            Order order = processOrder(request);
            orderCounter.increment();
            return order;
        });
    }
}
```

### Key Metrics to Monitor

| Metric | Description | Alert Threshold |
|---|---|---|
| `http_server_requests_seconds` | Request latency | p99 > 2s |
| `jvm_memory_used_bytes` | JVM heap usage | > 80% of max |
| `hikaricp_connections_active` | Active DB connections | > 80% of pool |
| `system_cpu_usage` | CPU utilization | > 70% sustained |
| `orders.created` | Business metric: orders | Sudden drop |
| `http_server_requests_seconds_count` | Request rate | Sudden spike or drop |

## 14.4 Distributed Tracing (Zipkin)

```yaml
# application.yml (Spring Boot 3+)
management:
  tracing:
    sampling:
      probability: 1.0  # Sample 100% of traces (0.1 = 10% in production)
  zipkin:
    tracing:
      endpoint: http://zipkin:9411/api/v2/spans
```

```
Trace Example: Place Order
Trace ID: abc123

  [API Gateway]        12ms
    [Order Service]      85ms
      [Inventory Svc]      15ms  (Feign call)
      [Payment Svc]        45ms  (Feign call)
      [Kafka Publish]       3ms
    [Notification Svc]     8ms   (Kafka consumer)

Zipkin UI shows this waterfall view, making it easy to identify:
- Which service is slow
- Where errors occur
- Total end-to-end latency
```

---

# Part 15: Production Challenges in Microservices

## 15.1 Network Latency

**Problem:** Every service call adds network overhead (1-10ms per hop). A request touching 5 services accumulates 5-50ms of pure network time.

**Solutions:**
- Minimize synchronous call chains (prefer async events)
- Use gRPC instead of REST for internal calls (binary protocol, faster)
- Co-locate frequently communicating services
- Cache data locally to avoid repeated calls

## 15.2 Service Failures

**Problem:** In a system with 20 services, the probability of at least one being down is high.

**Solutions:**
| Strategy | How |
|---|---|
| Circuit Breaker | Stop calling failing services, use fallback |
| Retry with backoff | Retry transient failures with exponential delay |
| Bulkhead | Isolate resources per dependency |
| Graceful degradation | Serve partial data if a service is down |
| Health checks | Kubernetes readiness/liveness probes |

## 15.3 Distributed Debugging

**Problem:** A user complaint like "my order failed" could involve 7 services. Finding the root cause requires tracing across all of them.

**Solutions:**
- **Correlation ID:** Single request ID passed through all services
- **Distributed tracing:** Zipkin/Jaeger shows the full call chain
- **Centralized logging:** All logs in ELK, searchable by correlation ID
- **Structured logs:** JSON format with service name, trace ID, span ID

## 15.4 Data Consistency

**Problem:** Order is created but payment fails. Without shared transactions, data is inconsistent across services.

**Solutions:**
| Pattern | Description |
|---|---|
| Saga | Compensating transactions undo failed steps |
| Outbox pattern | Write event to DB then publish (at-least-once delivery) |
| Idempotent consumers | Handle duplicate events gracefully |
| Eventual consistency | Accept temporary inconsistency, reconcile later |

## 15.5 Scaling Challenges

**Problem:** Different services have different scaling needs. Order Service needs 10 instances during a sale; User Service needs only 2.

**Solutions:**
- Kubernetes HPA (Horizontal Pod Autoscaler) per service
- Scale based on custom metrics (queue depth, request rate)
- Database connection pool limits per service instance
- Stateless services for easy horizontal scaling

---

# Part 16: Complete Sample Microservices Project

## 16.1 Order Processing System

### Service Responsibilities

| Service | Responsibility | Database | Communication |
|---|---|---|---|
| **Auth Service** | User registration, login, JWT generation | PostgreSQL | REST |
| **User Service** | User profiles, addresses, preferences | PostgreSQL | REST + Kafka |
| **Product Service** | Product catalog, pricing, search | PostgreSQL + Redis | REST |
| **Order Service** | Order creation, tracking, history | PostgreSQL | REST + Kafka |
| **Inventory Service** | Stock management, reservation | PostgreSQL | REST + Kafka |
| **Payment Service** | Payment processing, refunds | PostgreSQL | REST + Kafka |
| **Notification Service** | Email, SMS, push notifications | MongoDB | Kafka consumer |

### System Flow: Place an Order

```
1. Client: POST /api/orders { items, address, paymentMethod }
             |
2. API Gateway: Validate JWT, route to Order Service
             |
3. Order Service:
   a. Create order (PENDING) in OrderDB
   b. Call Product Service --> get item prices
   c. Call Inventory Service --> check/reserve stock
   d. Call Payment Service --> process payment
   e. If all succeed: status = CONFIRMED
   f. Publish OrderConfirmedEvent to Kafka
             |
4. Kafka Consumers:
   - Notification Service: send confirmation email
   - Analytics Service: update dashboards
   - Inventory Service: confirm stock reservation
```

### API Endpoints

```
Auth Service (port 8081):
  POST  /api/auth/register       Register new user
  POST  /api/auth/login          Login, get JWT
  POST  /api/auth/refresh        Refresh JWT token

User Service (port 8082):
  GET   /api/users/{id}          Get user profile
  PUT   /api/users/{id}          Update user profile
  GET   /api/users/{id}/addresses Get user addresses

Product Service (port 8083):
  GET   /api/products            List products (paginated)
  GET   /api/products/{id}       Get product details
  GET   /api/products/search     Search products
  POST  /api/products            Create product (ADMIN)

Order Service (port 8084):
  POST  /api/orders              Place new order
  GET   /api/orders/{id}         Get order details
  GET   /api/orders/my-orders    Get current user's orders
  PUT   /api/orders/{id}/cancel  Cancel order

Inventory Service (port 8085):
  GET   /api/inventory/{productId}     Check stock
  POST  /api/inventory/reserve         Reserve stock
  POST  /api/inventory/release         Release reserved stock

Payment Service (port 8086):
  POST  /api/payments            Process payment
  GET   /api/payments/{orderId}  Get payment status
  POST  /api/payments/{id}/refund Refund payment

Notification Service (port 8087):
  (No REST APIs -- purely Kafka consumer)
```

---

# Part 17: Full Project Structures

## 17.1 Standard Microservice Project Structure

```
order-service/
|
+-- src/main/java/com/app/orderservice/
|   |
|   +-- OrderServiceApplication.java
|   |
|   +-- controller/
|   |   +-- OrderController.java         // REST endpoints
|   |
|   +-- service/
|   |   +-- OrderService.java            // Business logic
|   |   +-- OrderSagaOrchestrator.java   // Saga coordination
|   |
|   +-- repository/
|   |   +-- OrderRepository.java         // JPA repository
|   |
|   +-- entity/
|   |   +-- Order.java                   // JPA entity
|   |   +-- OrderItem.java
|   |   +-- OrderStatus.java             // Enum
|   |
|   +-- dto/
|   |   +-- OrderRequest.java            // Request DTO
|   |   +-- OrderResponse.java           // Response DTO
|   |   +-- OrderItemDTO.java
|   |
|   +-- client/
|   |   +-- PaymentServiceClient.java    // Feign client
|   |   +-- InventoryServiceClient.java  // Feign client
|   |   +-- ProductServiceClient.java    // Feign client
|   |
|   +-- event/
|   |   +-- OrderCreatedEvent.java       // Kafka event
|   |   +-- OrderEventPublisher.java     // Kafka producer
|   |   +-- PaymentEventConsumer.java    // Kafka consumer
|   |
|   +-- config/
|   |   +-- KafkaConfig.java
|   |   +-- FeignConfig.java
|   |   +-- SecurityConfig.java
|   |
|   +-- exception/
|   |   +-- OrderNotFoundException.java
|   |   +-- InsufficientStockException.java
|   |   +-- GlobalExceptionHandler.java  // @ControllerAdvice
|   |
|   +-- mapper/
|       +-- OrderMapper.java             // Entity <-> DTO mapping
|
+-- src/main/resources/
|   +-- application.yml
|   +-- application-dev.yml
|   +-- application-prod.yml
|
+-- src/test/java/com/app/orderservice/
|   +-- controller/
|   |   +-- OrderControllerTest.java
|   +-- service/
|   |   +-- OrderServiceTest.java
|   +-- repository/
|       +-- OrderRepositoryTest.java
|
+-- Dockerfile
+-- pom.xml
```

## 17.2 Why Each Layer Exists

| Layer | Purpose | Example |
|---|---|---|
| **Controller** | Handle HTTP requests, validate input, return responses | `@RestController`, `@PostMapping` |
| **Service** | Business logic, orchestration, transaction management | `@Service`, `@Transactional` |
| **Repository** | Data access abstraction | `JpaRepository<Order, Long>` |
| **Entity** | Database table mapping | `@Entity`, `@Table` |
| **DTO** | Data transfer between layers; decouple API from entities | Request/Response classes |
| **Client** | Communication with other microservices | `@FeignClient` interfaces |
| **Event** | Asynchronous event publishing and consumption | Kafka producer/consumer |
| **Config** | Spring configuration beans | `@Configuration` classes |
| **Exception** | Custom exceptions and global error handling | `@ControllerAdvice` |
| **Mapper** | Convert between entities and DTOs | Manual mapping or MapStruct |

## 17.3 Infrastructure Services Structure

```
infrastructure/
|
+-- eureka-server/
|   +-- src/main/java/.../EurekaServerApplication.java
|   +-- src/main/resources/application.yml
|   +-- Dockerfile
|
+-- config-server/
|   +-- src/main/java/.../ConfigServerApplication.java
|   +-- src/main/resources/application.yml
|   +-- Dockerfile
|
+-- api-gateway/
|   +-- src/main/java/.../
|   |   +-- ApiGatewayApplication.java
|   |   +-- filter/JwtAuthenticationFilter.java
|   |   +-- filter/RateLimitFilter.java
|   |   +-- config/GatewayConfig.java
|   +-- src/main/resources/application.yml
|   +-- Dockerfile
|
+-- docker-compose.yml
+-- docker-compose-infra.yml  (just infra: DB, Kafka, Redis)
```

---

# Part 18: Build It Yourself -- Order Processing Microservices

> **Goal:** Build a minimal microservices system with 3 services (Order, Payment, Notification) + API Gateway + Service Discovery -- step by step.

## Concept Overview

```
Client -> API Gateway -> Order Service -> Payment Service (REST)
                                     -> Kafka -> Notification Service (consumer)
                   ^
              Eureka (Service Discovery)
```

| Service | Role | Port |
|---|---|---|
| Eureka Server | Service registry | 8761 |
| API Gateway | Routes, JWT validation | 8080 |
| Order Service | Order CRUD, orchestrates payment | 8081 |
| Payment Service | Payment processing | 8082 |
| Notification Service | Sends emails (Kafka consumer) | 8083 |

---

## Step 1: Create Eureka Server (Service Discovery)

**Concept:** Eureka Server is a registry where services register themselves. Other services can discover and call them by name instead of hardcoded URLs.

```java
@SpringBootApplication
@EnableEurekaServer                          // Activates Eureka Server
public class EurekaServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
```
```yaml
# application.yml
server:
  port: 8761
eureka:
  client:
    register-with-eureka: false             # Don't register itself
    fetch-registry: false
```

---

## Step 2: Create API Gateway

**Concept:** API Gateway is the single entry point. It routes requests to services by name (resolved via Eureka).

```yaml
server:
  port: 8080
spring:
  cloud:
    gateway:
      routes:
        - id: order-service
          uri: lb://ORDER-SERVICE             # lb:// = load-balanced via Eureka
          predicates:
            - Path=/api/orders/**
        - id: payment-service
          uri: lb://PAYMENT-SERVICE
          predicates:
            - Path=/api/payments/**
eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

---

## Step 3: Create Order Service

**Concept:** Order Service handles order CRUD and calls Payment Service via Feign Client (service-to-service REST call).

```java
// Feign Client -- calls Payment Service by name (resolved via Eureka)
@FeignClient(name = "PAYMENT-SERVICE")
public interface PaymentClient {
    @PostMapping("/api/payments")
    PaymentResponse processPayment(@RequestBody PaymentRequest request);
}

// Service
@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final PaymentClient paymentClient;       // Feign auto-proxy
    private final KafkaTemplate<String, OrderEvent> kafkaTemplate;

    @Transactional
    public OrderDTO createOrder(OrderRequest request) {
        Order order = orderRepository.save(new Order(request, OrderStatus.PENDING));

        // Call Payment Service via Feign
        PaymentResponse payment = paymentClient.processPayment(
            new PaymentRequest(order.getId(), order.getTotalAmount()));

        order.setStatus(payment.isSuccess() ? OrderStatus.CONFIRMED : OrderStatus.FAILED);

        // Publish event to Kafka for Notification Service
        kafkaTemplate.send("order-events",
            new OrderEvent(order.getId(), order.getStatus(), request.getEmail()));

        return OrderDTO.from(order);
    }
}
```

---

## Step 4: Create Notification Service (Kafka Consumer)

**Concept:** This service has NO REST APIs. It only listens to Kafka events and sends notifications.

```java
@Service
public class NotificationConsumer {

    @KafkaListener(topics = "order-events", groupId = "notification-group")
    public void handleOrderEvent(OrderEvent event) {
        if (event.getStatus() == OrderStatus.CONFIRMED) {
            emailService.sendOrderConfirmation(event.getEmail(), event.getOrderId());
        }
        log.info("Notification sent for order: {}", event.getOrderId());
    }
}
```

---

## Step 5: Run Everything

```bash
# Start in order:
1. Eureka Server    -> mvn spring-boot:run (port 8761)
2. Kafka            -> docker-compose up kafka zookeeper
3. Order Service    -> mvn spring-boot:run (port 8081)
4. Payment Service  -> mvn spring-boot:run (port 8082)
5. Notification Svc -> mvn spring-boot:run (port 8083)
6. API Gateway      -> mvn spring-boot:run (port 8080)

# Test via Gateway:
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": 1, "qty": 2}], "email": "user@test.com"}'
```

---

## Key Takeaways

| Pattern | What It Solves |
|---|---|
| Eureka | Services discover each other by name, no hardcoded URLs |
| API Gateway | Single entry point, routing, cross-cutting concerns |
| Feign Client | Type-safe REST client for service-to-service calls |
| Kafka | Async event-driven communication (decoupled services) |
| Each service has its own DB | Data isolation, independent deployment |

---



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



# Part 33: Microservices Best Practices

## 33.1 API Design Best Practices

### RESTful Naming Conventions
```
GOOD:
  GET    /api/orders              List orders
  GET    /api/orders/123          Get order 123
  POST   /api/orders              Create order
  PUT    /api/orders/123          Update order 123
  DELETE /api/orders/123          Delete order 123
  GET    /api/orders/123/items    Get items of order 123

BAD:
  GET  /api/getOrders
  POST /api/createOrder
  GET  /api/order/getById?id=123
```

### Standard Response Format
```java
public class ApiResponse<T> {
    private boolean success;
    private T data;
    private String message;
    private String errorCode;
    private Instant timestamp;
}

// Success: { "success": true, "data": { ... }, "timestamp": "..." }
// Error:   { "success": false, "message": "Order not found",
//            "errorCode": "ORDER_404", "timestamp": "..." }
```

### HTTP Status Codes
| Code | Meaning | Use |
|---|---|---|
| 200 | OK | Successful GET, PUT |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid input |
| 401 | Unauthorized | Missing/invalid token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected failure |
| 503 | Service Unavailable | Service down |

## 33.2 API Versioning

```
Strategy 1: URL Path (most common)
  GET /api/v1/orders
  GET /api/v2/orders

Strategy 2: Header
  GET /api/orders
  Header: Accept: application/vnd.myapp.v2+json

Strategy 3: Query Parameter
  GET /api/orders?version=2
```

Recommendation: Use **URL path versioning** for simplicity and cacheability.

## 33.3 Error Handling Strategy

```java
// Global exception handler
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(404).body(
            ApiResponse.error(ex.getMessage(), "RESOURCE_NOT_FOUND"));
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusiness(BusinessException ex) {
        return ResponseEntity.status(422).body(
            ApiResponse.error(ex.getMessage(), ex.getErrorCode()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, String>>> handleValidation(
            MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e ->
            errors.put(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.status(400).body(
            ApiResponse.error("Validation failed", "VALIDATION_ERROR", errors));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneral(Exception ex) {
        log.error("Unexpected error", ex);
        return ResponseEntity.status(500).body(
            ApiResponse.error("Internal server error", "INTERNAL_ERROR"));
    }
}
```

## 33.4 Database Design Rules

| Rule | Description |
|---|---|
| Each service owns its DB | Never access another service's database directly |
| Use Flyway for migrations | Version control your schema changes |
| Don't use ddl-auto in prod | Use `validate` or `none` |
| Index frequently queried columns | Profile and optimize slow queries |
| Use connection pooling | HikariCP with appropriate pool sizes |
| Read replicas for read-heavy services | Separate write and read traffic |

## 33.5 General Best Practices

| Practice | Why |
|---|---|
| Design around business capabilities | Services align with domain boundaries |
| Keep services small and focused | Easier to understand, test, and deploy |
| Stateless services | Enables horizontal scaling |
| Config externalization | Change behavior without redeployment |
| Health checks | Kubernetes knows when to restart/route traffic |
| Graceful shutdown | Finish in-flight requests before stopping |
| Idempotent operations | Safe to retry on failure |
| Contract-first API design | Define API before implementation |
| Independent deployment | Deploy services without coordinating with other teams |
| Automated CI/CD | Every push is tested and deployed automatically |

---

# Part 34: Interview Questions (100+)

## Fundamentals (Q1-Q20)

**Q1. What are microservices?**
An architectural style where an application is built as a collection of small, independent, loosely coupled services, each running in its own process and communicating over lightweight protocols like HTTP or messaging.

**Q2. Monolith vs Microservices?**
Monolith: single deployable unit, shared database, one tech stack. Microservices: independently deployed services, database per service, polyglot technology. Monolith is simpler; microservices scale better and enable team autonomy.

**Q3. When should you NOT use microservices?**
Small teams (< 5), simple domains, startups/MVPs, unclear domain boundaries, no DevOps maturity. Microservices add complexity that must be justified by scale/team size.

**Q4. What is bounded context?**
A DDD concept where each service owns a specific business domain with clear boundaries. Example: "Order" in Order Service vs "Order" in Shipping Service may have different attributes.

**Q5. How do microservices communicate?**
Synchronous: REST APIs, gRPC, Feign Client. Asynchronous: Message brokers (Kafka, RabbitMQ). Choose sync when response is needed immediately; async for fire-and-forget.

**Q6. What is an API Gateway?**
Single entry point for all clients. Handles routing, authentication, rate limiting, load balancing, and request aggregation. Examples: Spring Cloud Gateway, Kong, AWS API Gateway.

**Q7. What is service discovery?**
A mechanism for services to register themselves and discover other services dynamically. Eliminates hardcoded URLs. Examples: Eureka, Consul, Kubernetes DNS.

**Q8. What is a Config Server?**
Centralizes configuration for all services. Services fetch config on startup from a Git-backed config server. Enables changing config without redeployment.

**Q9. What are the 12-Factor App principles relevant to microservices?**
Codebase (one per service), dependencies (declared explicitly), config (in environment), backing services (attached resources), build-release-run (strict separation), processes (stateless), port binding (self-contained), concurrency (scale out), disposability (fast startup/shutdown), dev-prod parity, logs (event streams), admin processes.

**Q10. What is Domain-Driven Design (DDD)?**
A design approach where software models are tightly aligned with business domains. Key concepts: bounded contexts, aggregates, entities, value objects, domain events. Essential for defining microservice boundaries.

**Q11. How to decompose a monolith into microservices?**
1. Identify bounded contexts using DDD. 2. Start with clear domain boundaries. 3. Use Strangler pattern for gradual migration. 4. Extract one service at a time. 5. Ensure independent deployability.

**Q12. What is the difference between orchestration and choreography?**
Orchestration: a central coordinator (orchestrator) directs the workflow. Choreography: each service reacts to events independently without a central controller. Orchestration is simpler to understand; choreography is more decoupled.

**Q13. What is eventual consistency?**
Data across services may be temporarily inconsistent but will converge to a consistent state over time. Opposite of strong consistency (ACID transactions).

**Q14. What is a sidecar pattern?**
Deploying a helper container alongside the main container in the same pod. The sidecar handles cross-cutting concerns like logging, mTLS, traffic management (Envoy proxy).

**Q15. What is service mesh?**
Infrastructure layer that handles service-to-service communication, including load balancing, encryption, observability. Examples: Istio, Linkerd. Uses sidecar proxies.

**Q16. What is contract testing?**
Testing that verifies the API contract between consumer and provider services. Tools: Pact. Ensures changes in one service don't break others.

**Q17. What is the strangler fig pattern?**
Gradually replacing monolith modules with microservices. Route requests to new services via API Gateway while keeping monolith for unchanged functionality.

**Q18. What is the backend for frontend (BFF) pattern?**
A dedicated API Gateway per frontend type (web, mobile, IoT). Each BFF aggregates and transforms data specifically for its frontend.

**Q19. How do you handle shared libraries across services?**
Keep them minimal. Use versioned Maven/Gradle dependencies. Avoid tight coupling through shared domain models. Prefer duplication over coupling.

**Q20. What is the difference between microservices and SOA?**
SOA: enterprise-wide services using ESB (Enterprise Service Bus), SOAP, centralized governance. Microservices: smaller services, REST/messaging, decentralized governance, DevOps-oriented.

## Communication & Data (Q21-Q40)

**Q21. REST vs gRPC for inter-service communication?**
REST: text-based (JSON), human-readable, HTTP/1.1, widely supported. gRPC: binary (protobuf), faster, HTTP/2, streaming support. Use gRPC for internal high-performance calls; REST for public APIs.

**Q22. What is OpenFeign?**
Declarative REST client by Spring Cloud. Define an interface with annotations; Spring generates the HTTP client implementation. Supports load balancing and circuit breakers.

**Q23. How does Kafka differ from RabbitMQ?**
Kafka: distributed log, high throughput, ordered within partition, persistent storage, consumer pull. RabbitMQ: traditional message queue, push-based, flexible routing, lower throughput. Use Kafka for event streaming; RabbitMQ for task queues.

**Q24. What is the Outbox Pattern?**
Write business data and event to the database in the same transaction (outbox table). A separate process reads the outbox and publishes to the message broker. Guarantees at-least-once event delivery.

**Q25. What is idempotency and why is it important?**
An operation is idempotent if executing it multiple times has the same result as once. Critical because network failures cause retries, and duplicate messages are unavoidable. Implement using unique idempotency keys.

**Q26. How to handle distributed transactions?**
Use the Saga pattern (choreography or orchestration). Avoid two-phase commit (2PC) in microservices -- it's slow and creates tight coupling.

**Q27. What is CQRS?**
Command Query Responsibility Segregation. Separate write model (normalized, optimized for writes) from read model (denormalized, optimized for queries). Sync via events.

**Q28. What is event sourcing?**
Store all state changes as a sequence of events rather than current state. Rebuild state by replaying events. Provides complete audit trail and temporal queries.

**Q29. What is a dead letter queue?**
A queue where messages that fail processing are sent after exhausting retries. Allows manual inspection and reprocessing of failed messages.

**Q30. How to ensure message ordering in Kafka?**
Messages within a single partition are ordered. Use a consistent partition key (e.g., orderId) to ensure events for the same entity go to the same partition.

**Q31. What is the database per service pattern?**
Each service has its own dedicated database. No direct cross-service DB access. Services communicate via APIs or events. Enables independent scaling and technology choice.

**Q32. How to handle JOINs across services?**
You can't. Options: 1. API composition (call multiple services and join in code). 2. CQRS (maintain denormalized read model). 3. Data duplication (cache subset of needed data).

**Q33. What is API composition?**
A pattern where a composite service calls multiple downstream services and aggregates results. Used to replace cross-service database JOINs.

**Q34. How to implement search across multiple services?**
Use Elasticsearch. Each service publishes events; a search service consumes events and indexes data in Elasticsearch.

**Q35. What is the Circuit Breaker pattern?**
Prevents cascading failures. States: CLOSED (normal), OPEN (fail fast), HALF_OPEN (test recovery). Implemented with Resilience4j or Hystrix.

**Q36. What is bulkhead pattern?**
Isolate resources (thread pools, connections) per dependency. If one dependency fails, only its resources are affected, not the entire service.

**Q37. What is a correlation ID?**
A unique ID generated at the entry point (API Gateway) and passed through all service calls. Enables tracing a single user request across the entire system.

**Q38. How to handle data migration in microservices?**
Use Flyway or Liquibase per service. Version migrations in Git. Run migrations during deployment. Use backward-compatible changes (add columns, never remove).

**Q39. What is the publish-subscribe pattern?**
A messaging pattern where a publisher sends messages to a topic without knowing subscribers. Multiple subscribers can consume the same message. Kafka topics implement this.

**Q40. What is back-pressure in reactive systems?**
A mechanism where consumers tell producers to slow down when overwhelmed. Prevents out-of-memory errors. Implemented in reactive streams (Project Reactor, RxJava).

## Architecture & Design (Q41-Q65)

**Q41. How to design a fault-tolerant microservices system?**
Circuit breakers, retries with exponential backoff, bulkheads, timeouts, fallback mechanisms, health checks, graceful degradation, redundant instances, chaos engineering.

**Q42. How to implement rate limiting?**
At API Gateway level using token bucket or sliding window algorithm. Store counters in Redis for distributed rate limiting. Spring Cloud Gateway has built-in support.

**Q43. How to handle API versioning?**
URL path (`/api/v1/...`), custom header (`Accept-Version: v2`), or content negotiation (`Accept: application/vnd.app.v2+json`). URL path is simplest and most common.

**Q44. How to implement health checks?**
Spring Boot Actuator provides `/actuator/health`. Configure liveness probe (is the app alive?) and readiness probe (can it handle traffic?) for Kubernetes.

**Q45. What is graceful shutdown?**
When a service receives SIGTERM, it stops accepting new requests, finishes in-flight requests, and shuts down cleanly. Configure with `server.shutdown=graceful` in Spring Boot.

**Q46. How to handle configuration across environments?**
Spring Cloud Config Server backed by Git. Profile-specific files (`application-dev.yml`, `application-prod.yml`). Secrets via Vault or Kubernetes Secrets.

**Q47. How to implement distributed caching?**
Redis cluster as shared cache. Use `@Cacheable` for read caching, `@CacheEvict` for invalidation. Consider cache-aside pattern for consistency.

**Q48. What is a service registry?**
A database of available service instances and their locations. Services register on startup and deregister on shutdown. Clients query the registry to discover services.

**Q49. How to handle cross-cutting concerns?**
Use API Gateway for external concerns (auth, rate limiting). Use Spring AOP or sidecar proxies for internal concerns (logging, metrics, tracing).

**Q50. What is the Ambassador pattern?**
A proxy that runs alongside a service and handles outgoing connections. Similar to sidecar but specifically for outbound traffic routing, retries, and circuit breaking.

**Q51. How to design microservices for high availability?**
Multiple instances per service, load balancing, health checks, auto-scaling, multi-AZ deployment, circuit breakers, graceful degradation.

**Q52. What is a canary deployment?**
Deploy new version to a small percentage of instances (5%). Monitor for errors. If healthy, gradually increase to 100%. Rollback if issues detected.

**Q53. What is blue-green deployment?**
Maintain two identical environments (blue = current, green = new). Switch traffic from blue to green after testing. Instant rollback by switching back.

**Q54. How to handle secrets in microservices?**
HashiCorp Vault, Kubernetes Secrets, AWS Secrets Manager. Never hardcode secrets. Rotate regularly. Inject via environment variables.

**Q55. What is the decompose by business capability pattern?**
Define services based on business functions (orders, payments, shipping) rather than technical layers (database service, email service).

**Q56. What is the decompose by subdomain pattern?**
Use DDD subdomains: core domain (critical business logic), supporting domain (necessary but not differentiating), generic domain (commodity functions like email, auth).

**Q57. How to test microservices?**
Unit tests (per class), integration tests (per service with real DB), contract tests (API contracts between services), end-to-end tests (full system), chaos tests (failure scenarios).

**Q58. What is the testing pyramid for microservices?**
Many unit tests at the base, fewer integration tests in the middle, minimal end-to-end tests at the top. Emphasize contract testing between services.

**Q59. How to implement a distributed lock?**
Redis `SETNX` with expiry (Redisson). Use when only one service instance should execute a task (e.g., scheduled job in a cluster).

**Q60. What is the External Configuration Store pattern?**
Store configuration in a centralized, external system (Config Server, Consul KV, AWS Parameter Store) rather than in application files.

**Q61. How to handle database schema changes without downtime?**
Use expand-contract pattern: 1. Add new column (backward compatible). 2. Deploy code that writes to both old and new. 3. Migrate data. 4. Remove old column.

**Q62. What is the Retry pattern best practices?**
Retry only transient failures (timeouts, 503). Use exponential backoff (1s, 2s, 4s). Add jitter to prevent thundering herd. Set max retry limit.

**Q63. How to implement request aggregation?**
API Gateway or BFF service calls multiple downstream services, combines results, and returns a single response to the client. Reduces client-side complexity.

**Q64. What is the Anti-Corruption Layer (ACL)?**
A translation layer between a new microservice and a legacy system. Prevents legacy concepts from leaking into the new service's domain model.

**Q65. How to handle service versioning in production?**
Support at least N-1 versions. Deprecate with advance notice. Use API version headers. Monitor which versions clients are using. Remove old versions after migration period.

## Production & Operations (Q66-Q85)

**Q66. How to monitor microservices in production?**
Metrics (Prometheus + Grafana), logs (ELK Stack), traces (Zipkin/Jaeger), alerts (PagerDuty/OpsGenie), dashboards per service and business metrics.

**Q67. What SLIs, SLOs, and SLAs are?**
SLI (Service Level Indicator): measurable metric (latency, availability). SLO (Objective): target for SLI (99.9% uptime). SLA (Agreement): contractual commitment based on SLOs.

**Q68. How to handle cascading failures?**
Circuit breaker on every inter-service call. Timeout on all external calls. Bulkhead isolation. Fallback responses. Graceful degradation.

**Q69. What is chaos engineering?**
Deliberately introducing failures to test system resilience. Tools: Netflix Chaos Monkey, Litmus Chaos. Practices: kill random instances, inject network latency, simulate region failure.

**Q70. How to scale microservices?**
Horizontal scaling (more instances). Kubernetes HPA based on CPU/memory/custom metrics. Scale services independently based on load patterns.

**Q71. How to handle log aggregation?**
All services emit structured JSON logs. Collect via Fluentd/Filebeat. Store in Elasticsearch. Query via Kibana. Include correlationId, service name, trace ID in every log.

**Q72. What is distributed tracing?**
Tracking a request as it flows through multiple services. Each service generates a span; all spans in a request share a trace ID. Tools: Zipkin, Jaeger, OpenTelemetry.

**Q73. How to implement auto-scaling?**
Kubernetes HPA watches metrics (CPU, memory, custom). When threshold exceeded, adds pods. When load decreases, removes pods. Configure min/max replicas.

**Q74. How to implement zero-downtime deployment?**
Rolling update (replace instances gradually). Readiness probes (only route traffic to ready instances). Graceful shutdown (finish in-flight requests). Database backward compatibility.

**Q75. How to handle network partitions?**
Accept that partitions happen (CAP theorem). Design for eventual consistency. Use retry with backoff. Implement compensating transactions. Monitor network health.

**Q76. What metrics should every microservice expose?**
Request rate, error rate, latency (p50, p95, p99), JVM metrics (heap, GC), connection pool stats, custom business metrics.

**Q77. How to implement feature flags in microservices?**
Use tools like LaunchDarkly, Unleash, or Spring Cloud Config. Store flags externally. Evaluate at runtime. Enable gradual rollouts without deployment.

**Q78. How to handle data backup in microservices?**
Each service responsible for its own database backup. Automated backups with point-in-time recovery. Cross-region replication for disaster recovery.

**Q79. How to implement a kill switch?**
Feature flag that disables a feature instantly without deployment. Useful for disabling a misbehaving feature in production.

**Q80. What is the importance of health check endpoints?**
Kubernetes uses liveness probes to restart unhealthy pods and readiness probes to stop routing traffic to unready pods. Without them, dead pods receive traffic.

**Q81. How to handle service discovery failure?**
Cache last known service locations. Use DNS-based discovery as fallback. Multiple Eureka servers for HA. Kubernetes DNS is highly available by default.

**Q82. How to implement log-based alerting?**
ELK + ElastAlert: define rules like "alert if ERROR count > 10 in 5 minutes for service X." Send alerts to Slack, PagerDuty, email.

**Q83. How to handle memory leaks in containerized microservices?**
Set JVM heap limits matching container limits. Monitor with Prometheus JVM exporter. Use `-XX:+ExitOnOutOfMemoryError` flag. Kubernetes restarts OOM-killed pods.

**Q84. How to implement request tracing across async (Kafka) boundaries?**
Pass trace ID in Kafka message headers. Consumer extracts trace ID and sets it as parent span. This links producer and consumer traces in Zipkin.

**Q85. What is the difference between liveness and readiness probes?**
Liveness: "Is the process alive?" Restart if not. Readiness: "Can it handle traffic?" Stop routing traffic if not. A service can be alive but not ready (still starting up).

## Architect-Level Questions (Q86-Q105)

**Q86. Design a microservices architecture for an e-commerce platform.**
Services: User, Product, Order, Payment, Inventory, Notification, Search, Review. API Gateway for routing and auth. Kafka for events. Redis for caching. Saga for order processing.

**Q87. How would you migrate a monolith to microservices?**
1. Identify bounded contexts (DDD). 2. Extract one service at a time (Strangler pattern). 3. Use API Gateway to route between monolith and services. 4. Share data via events, not DB. 5. CI/CD per service.

**Q88. Design an event-driven order processing system.**
Order Service creates order, publishes OrderCreated. Inventory Service reserves stock, publishes StockReserved. Payment Service charges, publishes PaymentProcessed. On failure, compensating events undo operations (Saga).

**Q89. How to handle data consistency across microservices?**
Accept eventual consistency. Use Saga pattern for distributed transactions. Outbox pattern for reliable event publishing. Idempotent consumers for safe retries.

**Q90. Design a caching strategy for a product catalog service.**
Cache products in Redis (cache-aside). TTL of 1 hour. Invalidate on product update events. Use read-through for popular items. Multi-level cache (local + distributed).

**Q91. How to implement multi-tenant microservices?**
Tenant ID in JWT claims. Filter data in every query by tenant ID. Separate databases per tenant (highest isolation) or shared database with tenant column.

**Q92. Design a notification system as a microservice.**
Kafka consumer for events. Template engine for messages. Provider abstraction (email, SMS, push). Retry queue for failed deliveries. User preferences for notification channels.

**Q93. How to handle service discovery in Kubernetes vs Eureka?**
Kubernetes: built-in DNS-based discovery, no extra infrastructure. Eureka: works outside Kubernetes, more features (metadata, health checks). In K8s, use native discovery.

**Q94. Design a CI/CD pipeline for microservices.**
Each service has its own pipeline. Stages: build, unit test, integration test, Docker build, push to registry, deploy to staging, run smoke tests, deploy to production (canary).

**Q95. How to implement a distributed scheduler in microservices?**
Use ShedLock with Redis/DB to ensure only one instance runs a scheduled task. Or use Kubernetes CronJob for stateless batch tasks.

**Q96. Design security for a microservices system.**
API Gateway validates JWT. Auth Service issues tokens. Services extract user info from headers (set by Gateway). RBAC per endpoint. mTLS for service-to-service. Secrets in Vault.

**Q97. How to handle API rate limiting across instances?**
Use distributed counter in Redis. Token bucket or sliding window algorithm. Rate limit key: client IP, API key, or user ID. Return 429 with Retry-After header.

**Q98. Design a monitoring and alerting architecture.**
Metrics: Micrometer -> Prometheus -> Grafana. Logs: Logback -> Fluentd -> Elasticsearch -> Kibana. Traces: Micrometer Tracing -> Zipkin. Alerts: Grafana/Prometheus Alertmanager -> PagerDuty.

**Q99. How to implement a saga with compensating transactions?**
Orchestrator calls services sequentially. On failure at any step, call compensating actions for all completed steps in reverse order. Log all saga steps for debugging.

**Q100. Design a real-time analytics pipeline with microservices.**
Business services publish events to Kafka. Stream processing (Kafka Streams/Flink) aggregates in real-time. Store in time-series DB (InfluxDB) or Elasticsearch. Visualize in Grafana.

**Q101. How to handle database migration in a blue-green deployment?**
Use expand-contract: add new columns before deploying new code. Both old and new code work with the schema. After full migration, remove old columns.

**Q102. Design a content delivery system using microservices.**
Upload Service -> Object Storage (S3). CDN (CloudFront) for delivery. Metadata Service for file metadata. Thumbnail Service for image processing. Event-driven processing pipeline.

**Q103. How to implement request deduplication?**
Client sends idempotency key in header. Service stores key -> response mapping in Redis. If duplicate key, return cached response. TTL on keys prevents indefinite storage.

**Q104. Design a real-time chat system using microservices.**
Connection Service (WebSocket management). Message Service (store and deliver). Presence Service (online status). Notification Service (push for offline users). Kafka for message routing.

**Q105. How would you evaluate whether to break a monolith into microservices?**
Evaluate: team size (> 8 people?), deployment frequency (weekly?), scaling needs (different components?), technology constraints, domain complexity. Calculate cost of distributed system complexity vs benefits of independence.

---

# Part 35: Hands-on Exercises

## Exercise 1: Build an API Gateway

Build a Spring Cloud Gateway that:
- Routes `/api/users/**` to user-service
- Routes `/api/orders/**` to order-service
- Validates JWT on every request
- Returns 401 for invalid/missing tokens

```java
@SpringBootApplication
public class GatewayApp {
    public static void main(String[] args) {
        SpringApplication.run(GatewayApp.class, args);
    }
}
```

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: user-route
          uri: http://localhost:8081
          predicates:
            - Path=/api/users/**
        - id: order-route
          uri: http://localhost:8082
          predicates:
            - Path=/api/orders/**
```

## Exercise 2: Implement Service Discovery

1. Create a Eureka Server on port 8761
2. Register two services (user-service, order-service)
3. Use service names for inter-service calls

```yaml
# user-service/application.yml
spring:
  application:
    name: user-service
eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka/
```

## Exercise 3: Implement Kafka Messaging

Producer (Order Service):
```java
@Service
public class OrderEventProducer {
    @Autowired private KafkaTemplate<String, OrderEvent> kafka;

    public void publishOrderCreated(Order order) {
        kafka.send("order-events", order.getId().toString(),
            new OrderEvent("ORDER_CREATED", order.getId(),
                order.getCustomerId(), order.getTotalAmount()));
    }
}
```

Consumer (Notification Service):
```java
@KafkaListener(topics = "order-events", groupId = "notification-group")
public void handleOrderEvent(OrderEvent event) {
    if ("ORDER_CREATED".equals(event.getType())) {
        emailService.sendOrderConfirmation(event.getCustomerId());
    }
}
```

## Exercise 4: Implement Redis Caching

```java
@Configuration
@EnableCaching
public class RedisConfig {
    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory factory) {
        return RedisCacheManager.builder(factory)
            .cacheDefaults(RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30)))
            .build();
    }
}

@Service
public class ProductService {
    @Cacheable(value = "products", key = "#id")
    public Product getProduct(Long id) {
        return productRepository.findById(id).orElseThrow();
    }

    @CacheEvict(value = "products", key = "#id")
    public Product updateProduct(Long id, ProductRequest req) {
        Product p = productRepository.findById(id).orElseThrow();
        p.setName(req.getName());
        return productRepository.save(p);
    }
}
```

## Exercise 5: Implement Circuit Breaker

```java
@CircuitBreaker(name = "paymentService", fallbackMethod = "paymentFallback")
@Retry(name = "paymentService")
public PaymentResponse processPayment(PaymentRequest request) {
    return paymentClient.process(request);
}

private PaymentResponse paymentFallback(PaymentRequest req, Throwable t) {
    log.warn("Payment service down: {}", t.getMessage());
    return new PaymentResponse("QUEUED", "Will process later");
}
```

## Exercise 6: Implement Feign Client with Fallback

```java
@FeignClient(name = "inventory-service",
             fallbackFactory = InventoryFallbackFactory.class)
public interface InventoryClient {
    @GetMapping("/api/inventory/{productId}")
    InventoryResponse getStock(@PathVariable Long productId);

    @PostMapping("/api/inventory/reserve")
    InventoryResponse reserveStock(@RequestBody ReserveRequest request);
}

@Component
public class InventoryFallbackFactory
        implements FallbackFactory<InventoryClient> {
    @Override
    public InventoryClient create(Throwable cause) {
        return new InventoryClient() {
            @Override
            public InventoryResponse getStock(Long productId) {
                return new InventoryResponse(productId, -1, "UNKNOWN");
            }
            @Override
            public InventoryResponse reserveStock(ReserveRequest req) {
                throw new ServiceUnavailableException("Inventory service down");
            }
        };
    }
}
```

## Exercise 7: Implement Saga Orchestrator

```java
@Service
public class OrderSaga {
    public OrderResult execute(OrderRequest request) {
        Order order = createOrder(request);              // Step 1
        try {
            reserveInventory(order);                     // Step 2
            processPayment(order);                       // Step 3
            confirmOrder(order);                         // Step 4
            return OrderResult.success(order);
        } catch (InventoryException e) {
            cancelOrder(order, "Insufficient stock");    // Compensate 1
            return OrderResult.failed(order);
        } catch (PaymentException e) {
            releaseInventory(order);                     // Compensate 2
            cancelOrder(order, "Payment failed");        // Compensate 1
            return OrderResult.failed(order);
        }
    }
}
```

## Exercise 8: Implement Health Checks

```java
@Component
public class DatabaseHealthIndicator implements HealthIndicator {
    @Autowired private DataSource dataSource;

    @Override
    public Health health() {
        try (Connection conn = dataSource.getConnection()) {
            return Health.up()
                .withDetail("database", "Reachable")
                .build();
        } catch (Exception e) {
            return Health.down()
                .withException(e)
                .build();
        }
    }
}
```

## Exercise 9: Implement Distributed Tracing

```yaml
# application.yml
management:
  tracing:
    sampling:
      probability: 1.0
  zipkin:
    tracing:
      endpoint: http://localhost:9411/api/v2/spans
```

## Exercise 10: Docker Compose for Full System

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: secret
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    ports: ["9092:9092"]

  zipkin:
    image: openzipkin/zipkin
    ports: ["9411:9411"]

  api-gateway:
    build: ./api-gateway
    ports: ["8080:8080"]

  user-service:
    build: ./user-service
    depends_on: [postgres, redis]

  order-service:
    build: ./order-service
    depends_on: [postgres, kafka, redis]
```

---

*End of Guide*

**Document Version:** 1.0
**Last Updated:** March 2026
**Topics Covered:** 20 Parts, 105 Interview Questions, 10 Hands-on Exercises


