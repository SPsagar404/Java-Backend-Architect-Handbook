
# Chapter 4: Designing Tools -- The Agent's Hands

> **In one line:** The model only knows a tool through its **name, description and input schema**. Good tool design matters more than clever prompts.

## 4.1 Anatomy of a Tool Definition

```json
{
  "name": "get_order",
  "description": "Look up one order by its numeric order ID. Returns status, total, payment state and shipment ID. Use this before answering any question about a specific order.",
  "input_schema": {
    "type": "object",
    "properties": {
      "order_id": { "type": "integer", "description": "Numeric order ID, e.g. 1042" }
    },
    "required": ["order_id"],
    "additionalProperties": false
  }
}
```

## 4.2 Rules for Good Tools

| Rule | Bad | Good |
|---|---|---|
| **Describe when and why to use it** | `"description": "gets order"` | "Look up one order by ID... Use this before answering any question about a specific order." |
| **Few, meaningful tools** | 40 thin CRUD wrappers (`getOrderStatus`, `getOrderTotal`...) | 6-10 task-level tools (`get_order` returns what is usually needed) |
| **Return what the model needs, not everything** | 300-field entity JSON | 8 relevant fields; IDs plus human-readable names |
| **Clear errors the model can act on** | `500 Internal Server Error` | "Order 1042 not found. Check the ID; customer IDs start with C-." |
| **Paginate / truncate large results** | Return 10,000 log lines | Return top 50 + "use `page` for more" |
| **Separate read from write** | `manage_order(action=...)` | `get_order` (safe) vs `refund_order` (needs approval) |
| **Strict schemas** | Free-form strings for everything | Enums, integers, required fields, `additionalProperties: false` |
| **Idempotent writes** | `create_refund` twice = two refunds | Require an idempotency key (the agent may retry) |

## 4.3 Tool Risk Levels

| Level | Examples | Policy |
|---|---|---|
| **Read-only** | get_order, search_docs, query_metrics | Allow automatically |
| **Reversible write** | create_draft_email, add_ticket_comment | Allow, log, rate-limit |
| **Irreversible / money / external** | refund, delete_account, send_email, deploy | **Human approval**, limits, audit trail |

**Remember:** Treat every tool like a public API exposed to an untrusted caller. The model can be tricked (Chapter 9), so the **tool** must enforce authorization, limits and validation -- not the prompt.

---

# Chapter 5: Building an Agent in Python

> **In one line:** With the Anthropic Python SDK you can either let the SDK's **tool runner** drive the loop for you, or write the loop yourself when you need full control.

## 5.1 Setup

```bash
pip install anthropic
ant auth login          # browser sign-in for local development, or: export ANTHROPIC_API_KEY=...
```

## 5.2 The Easy Way: Tool Runner (SDK Drives the Loop)

```python
import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def get_order(order_id: int) -> str:
    """Look up one order by its numeric ID. Returns status, total and shipment ID.

    Args:
        order_id: Numeric order ID, e.g. 1042.
    """
    order = order_repo.find(order_id)                      # your code / DB / REST call
    if order is None:
        return f"Order {order_id} not found."
    return json.dumps({"status": order.status, "total": str(order.total), "shipment_id": order.shipment_id})

@beta_tool
def get_shipment(shipment_id: str) -> str:
    """Get the delivery status and failure reason for a shipment.

    Args:
        shipment_id: Shipment ID such as SHP-77.
    """
    return json.dumps(shipping_client.status(shipment_id))

runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5",
    max_tokens=16000,
    system="You are a support agent for ShopCo. Always check real data with tools before answering.",
    tools=[get_order, get_shipment],
    messages=[{"role": "user", "content": "Why was my order 1042 not delivered?"}],
)

for message in runner:          # each iteration = one model turn; stops when the model is done
    print(message.stop_reason)
```

- The decorator builds the JSON schema from the **type hints and docstring** -- so write good docstrings.
- Use `@beta_async_tool` with `async def` tools in async apps (FastAPI).

## 5.3 The Full-Control Way: Manual Loop

Use this when you need custom approval steps, your own persistence, or special logging at each step.

```python
import anthropic, json

client = anthropic.Anthropic()
MAX_STEPS = 15

def run_agent(user_input: str, tools: list, handlers: dict) -> str:
    messages = [{"role": "user", "content": user_input}]
    for step in range(MAX_STEPS):
        response = client.messages.create(
            model="claude-opus-5-5",
            max_tokens=16000,
            system=SYSTEM_PROMPT,
            tools=tools,
            messages=messages,
        )
        if response.stop_reason == "end_turn":
            return next(b.text for b in response.content if b.type == "text")

        if response.stop_reason == "pause_turn":          # long server-side tool turn: just continue
            messages.append({"role": "assistant", "content": response.content})
            continue

        messages.append({"role": "assistant", "content": response.content})
        results = []
        for block in response.content:
            if block.type != "tool_use":
                continue
            try:
                check_policy(block.name, block.input)       # authorization + approval gate (Chapter 9)
                output = handlers[block.name](**block.input)
                results.append({"type": "tool_result", "tool_use_id": block.id, "content": output})
            except Exception as e:                          # tell the model, do not crash the loop
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                "content": f"Error: {e}", "is_error": True})
        messages.append({"role": "user", "content": results})   # ALL results in ONE message
    return "Stopped: step limit reached. Escalating to a human."
```

Key details:
- Append the **whole** `response.content` (not only the text) as the assistant turn.
- Every `tool_use` gets exactly one `tool_result` with the **same id**.
- Errors go back as `is_error: True` results so the model can recover.
- Always have a **step limit**.

## 5.4 Structured Output (JSON You Can Trust)

When the final answer must be machine-readable (e.g. a ticket classification), use **structured outputs** with a Pydantic model instead of "please answer in JSON":

```python
from pydantic import BaseModel
from typing import Literal

class TicketTriage(BaseModel):
    category: Literal["billing", "delivery", "technical", "other"]
    priority: Literal["low", "medium", "high"]
    summary: str

result = client.messages.parse(
    model="claude-opus-5-5",
    max_tokens=2000,
    messages=[{"role": "user", "content": f"Triage this ticket:\n{ticket_text}"}],
    output_format=TicketTriage,
)
triage: TicketTriage = result.parsed_output
```

## 5.5 Python Agent Behind a REST API (FastAPI)

```python
from fastapi import FastAPI
app = FastAPI()

@app.post("/support/ask")
async def ask(req: AskRequest):
    answer = await run_agent_async(req.question, user_id=req.user_id)   # user_id -> tool authorization
    return {"answer": answer}
```

For long tasks, return `202 Accepted` with a job ID and stream progress (Server-Sent Events) instead of holding the HTTP request open.

---

# Chapter 6: Building an Agent in Java

> **In one line:** In Java you have two good options: the **Anthropic Java SDK** (direct, full control) or **Spring AI** (Spring-style abstraction with `@Tool` methods, provider-independent).

## 6.1 Option A: Anthropic Java SDK

```xml
<dependency>
    <groupId>com.anthropic</groupId>
    <artifactId>anthropic-java</artifactId>
    <version>3.8.0</version>
</dependency>
```

**Tool runner (SDK drives the loop).** Each tool is a class: fields are the inputs, `get()` runs the tool.

```java
import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.helpers.BetaToolRunner;
import com.anthropic.models.beta.messages.BetaMessage;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.fasterxml.jackson.annotation.JsonClassDescription;
import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import java.util.function.Supplier;

@JsonClassDescription("Look up one order by its numeric ID. Returns status, total and shipment ID.")
public class GetOrder implements Supplier<String> {
    @JsonPropertyDescription("Numeric order ID, e.g. 1042")
    public long orderId;

    @Override
    public String get() {
        return OrderLookup.asJson(orderId);     // your repository / REST client
    }
}

AnthropicClient client = AnthropicOkHttpClient.fromEnv();   // reads ANTHROPIC_API_KEY

BetaToolRunner runner = client.beta().messages().toolRunner(
    MessageCreateParams.builder()
        .model("claude-opus-5-5")
        .maxTokens(16000L)
        .putAdditionalHeader("anthropic-beta", "structured-outputs-2025-11-13")
        .addTool(GetOrder.class)
        .addTool(GetShipment.class)
        .addUserMessage("Why was my order 1042 not delivered?")
        .build());

for (BetaMessage message : runner) {        // one iteration per model turn
    System.out.println(message.stopReason());
}
```

**Manual loop in Java** follows exactly the same shape as Python 5.3: call `client.messages().create(params)`, check the stop reason, for each tool-use block run your handler, build a user message of `ToolResultBlockParam`s with the matching `toolUseId`, append, repeat with a step limit.

```java
// Building the tool-result message (all results together)
List<ContentBlockParam> results = toolUses.stream()
    .map(tu -> ContentBlockParam.ofToolResult(ToolResultBlockParam.builder()
            .toolUseId(tu.id())
            .content(handlers.execute(tu.name(), tu.input()))
            .build()))
    .toList();
MessageParam toolResultMsg = MessageParam.ofUserOfContentBlockParams(results);
```

## 6.2 Option B: Spring AI (Spring Boot Style)

Spring AI (1.x) gives a `ChatClient` and turns annotated methods into tools. It works with many model providers (Anthropic, OpenAI, Bedrock, Ollama...), so switching providers is configuration, not code.

```yaml
spring:
  ai:
    anthropic:
      api-key: ${ANTHROPIC_API_KEY}
      chat:
        options:
          model: claude-opus-5-5
```

```java
@Component
public class OrderTools {

    private final OrderService orders;
    private final ShippingClient shipping;

    public OrderTools(OrderService orders, ShippingClient shipping) {
        this.orders = orders; this.shipping = shipping;
    }

    @Tool(description = "Look up one order by its numeric ID. Returns status, total and shipment ID.")
    public OrderView getOrder(@ToolParam(description = "Numeric order ID, e.g. 1042") long orderId) {
        return orders.viewForCurrentUser(orderId);     // authorization inside the service!
    }

    @Tool(description = "Get the delivery status and failure reason for a shipment.")
    public ShipmentView getShipment(@ToolParam(description = "Shipment ID such as SHP-77") String shipmentId) {
        return shipping.status(shipmentId);
    }
}

@RestController
@RequestMapping("/support")
public class SupportAgentController {

    private final ChatClient chatClient;
    private final OrderTools orderTools;

    public SupportAgentController(ChatClient.Builder builder, OrderTools orderTools) {
        this.chatClient = builder
            .defaultSystem("You are a support agent for ShopCo. Always check real data with tools before answering.")
            .build();
        this.orderTools = orderTools;
    }

    @PostMapping("/ask")
    public String ask(@RequestBody AskRequest req) {
        return chatClient.prompt()
            .user(req.question())
            .tools(orderTools)          // Spring AI runs the tool loop for you
            .call()
            .content();
    }
}
```

- Structured output: `.call().entity(TicketTriage.class)` maps the answer to a Java record.
- Tools are normal Spring beans: use your existing services, transactions, security context and metrics.
- Spring AI APIs evolve quickly -- pin the version and check its reference docs when upgrading.

## 6.3 Python vs Java -- Which One?

| Aspect | Python | Java |
|---|---|---|
| Ecosystem for AI | Largest: notebooks, eval tools, LangGraph, data science | Growing fast: Spring AI, LangChain4j, official SDK |
| Best for | Prototyping, data/ML-heavy agents, research | Agents inside existing enterprise Java systems |
| Integration | FastAPI services, scripts, workers | Spring Boot services, existing security, transactions, observability |
| Typical architecture | Separate "agent service" called by others | Agent lives next to the business services it uses |

**Common pattern:** prototype the prompts and tools in Python, then build the production agent where your business logic lives (often Java/Spring). The concepts -- loop, tools, guardrails, evals -- are identical.

**Remember:** The SDK choice is a detail. Tool design, guardrails and evaluation decide whether the agent works.
