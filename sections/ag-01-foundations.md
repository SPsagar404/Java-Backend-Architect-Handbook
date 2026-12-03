# Agentic AI -- The Architect's Guide with Java and Python

**What you will learn:** what an AI agent really is, how the agent loop works, how to give agents tools (including MCP), memory and knowledge (RAG), how to build agents in **Python and Java (plain SDK and Spring AI)** side by side, and how to run them safely in production.
**Audience:** Backend developers and architects (Java/Spring or Python). No machine-learning background needed.
**Model used in examples:** Anthropic Claude (`claude-opus-5-5`); the concepts apply to any LLM provider.
**Style:** Every chapter starts with **"In one line"**, uses simple pictures and real backend examples, and ends with **"Remember"** rules.

---

# Table of Contents

TOC_PLACEHOLDER

---

# Chapter 1: From Chatbot to Agent -- The Big Picture

> **In one line:** A chatbot **answers**. An agent **acts**: it decides which tools to call, looks at the results, and keeps going in a loop until the goal is done.

## 1.1 Three Levels of AI in an Application

```
 Level 1: SINGLE CALL            Level 2: WORKFLOW                    Level 3: AGENT
 input -> LLM -> output          your code decides the steps:         the MODEL decides the steps:
                                 step1(LLM) -> step2(LLM) -> step3     loop { think -> call tool -> observe }
 "Summarise this ticket"         "Classify ticket, then route,         "Investigate why order 42 failed
                                  then draft reply"                     and fix the customer's issue"
 cheap, predictable              predictable, testable                 flexible, costly, less predictable
```

| Level | Who controls the flow | Use when |
|---|---|---|
| Single call | Nobody -- one request | Classify, summarise, extract, translate |
| Workflow | **Your code** (fixed steps) | Steps are known in advance |
| Agent | **The model** (chooses tools and order) | Steps depend on what it finds; open-ended tasks |

**Architect's rule:** use the **lowest level that solves the problem**. Most production "AI features" are single calls or workflows. Build an agent only when the path truly cannot be scripted.

## 1.2 What Makes Something an "Agent"

An agent has four parts:

| Part | Simple meaning | Backend analogy |
|---|---|---|
| **Model (LLM)** | The brain that reads, reasons and decides | Business logic engine |
| **Tools** | Functions it may call (search, DB query, API call) | Service methods / REST clients |
| **Loop** | Repeat: decide -> act -> observe, until done | A `while` loop with an exit condition |
| **Context / memory** | Everything it knows right now: instructions, conversation, tool results | Request state + database |

Plus, in production: **guardrails** (what it may not do), **observability** (what it did), and **evaluation** (how well it does it).

## 1.3 Simple Picture: A New Support Engineer

Think of an agent as a smart new support engineer on day one:
- They are **clever** (the model) but know **nothing about your company** until you tell them (context).
- They can only act through the **systems you give access to** (tools).
- They work step by step: check the order, check the payment, read the logs, then answer (the loop).
- You give them **written rules** ("never refund above 500 without approval") -- the system prompt and guardrails.
- You **review their work** at first (human-in-the-loop) and give more freedom as trust grows.

## 1.4 How an LLM Works (Only What You Need)

- An LLM predicts the next piece of text (**token** ~ 3/4 of a word) based on everything in its **context window**.
- It has **no memory between calls**. Every request must contain all the context it needs (instructions, history, data).
- The context window is large (modern Claude models: up to 1M tokens) but **not free**: more tokens = more cost and latency, and too much noise lowers quality.
- It can be **wrong with confidence** (hallucination). Tools and grounding in real data reduce this.
- Output is **not fully deterministic**. Design for variation: validate outputs, use structured formats.

**Remember:** The model is stateless and probabilistic. Your application supplies the state and the safety checks.

## 1.5 Key Vocabulary

| Term | Meaning |
|---|---|
| **Prompt / system prompt** | Instructions to the model; the system prompt sets role, rules and style |
| **Token** | Unit of text the model reads/writes; you pay per token |
| **Context window** | Max tokens the model can see in one request |
| **Tool use / function calling** | Model returns a structured request to call your function; you execute it and send back the result |
| **RAG** | Retrieval-Augmented Generation: fetch relevant documents and put them into the prompt |
| **Embedding** | A vector (list of numbers) representing meaning; similar texts have close vectors |
| **Vector store** | Database that finds nearest vectors (pgvector, Elasticsearch, Pinecone...) |
| **MCP** | Model Context Protocol: an open standard for connecting agents to tools and data sources |
| **Guardrail** | A check that blocks or modifies unsafe input, output or actions |
| **Eval** | Automated test set that measures model/agent quality |
| **Hallucination** | Confident but false output |
| **Prompt injection** | Malicious instructions hidden in data the agent reads |

---

# Chapter 2: The Agent Loop -- How Agents Actually Work

> **In one line:** The agent loop is a simple `while` loop: send context to the model; if it asks for a tool, run the tool and append the result; repeat until the model says it is done.

## 2.1 The Loop in One Picture

```
 +-------------------------------------------------------------------+
 | messages = [system rules, user goal]                              |
 |                                                                   |
 | loop:                                                             |
 |   response = model(messages, tools)                               |
 |   if response.stopReason == END_TURN  -> return final answer      |
 |   if response.stopReason == TOOL_USE:                             |
 |        for each tool call in response:                            |
 |            check permissions / guardrails                         |
 |            result = execute(tool, input)       <- YOUR code runs  |
 |        messages += response (assistant turn)                      |
 |        messages += tool results (user turn)                       |
 |   stop if: too many steps, budget used, or human must approve     |
 +-------------------------------------------------------------------+
```

**Critical point:** the model never executes anything itself. It **asks**; your application **decides** whether to run the tool. That is where you enforce security.

## 2.2 A Real Trace: "Why was my order 1042 not delivered?"

```
 User:   Why was my order 1042 not delivered?
 Model:  [tool_use] get_order(orderId=1042)
 App:    [tool_result] {status: "PAID", shipmentId: "SHP-77", customerId: 9}
 Model:  [tool_use] get_shipment(shipmentId="SHP-77")
 App:    [tool_result] {status: "RETURNED_TO_SENDER", reason: "ADDRESS_NOT_FOUND"}
 Model:  [tool_use] get_customer_address(customerId=9)
 App:    [tool_result] {line1: "12 MG Road", pin: "56001"}     <- 5 digits, invalid PIN
 Model:  [end_turn] "Your parcel was returned because the PIN code 56001 looks incomplete.
                    Please confirm your full 6-digit PIN and I will arrange re-delivery."
```

Nobody wrote "check order, then shipment, then address" -- the model chose that path from the tool descriptions and the results.

## 2.3 What Ends the Loop

| Stop condition | Why you need it |
|---|---|
| Model returns a final answer (`end_turn`) | Normal completion |
| **Max iterations** (e.g. 20 tool calls) | Prevents infinite loops |
| **Token / cost budget** | Prevents runaway bills |
| **Wall-clock timeout** | User-facing latency limits |
| **Human approval required** | Risky actions (refund, delete, send email) pause the loop |
| **Error threshold** | Same tool failing repeatedly -> stop and escalate |

## 2.4 Tool Calls Are Structured, Not Free Text

The model returns a JSON object that matches the tool's schema:

```json
{ "type": "tool_use", "id": "toolu_01A", "name": "get_order", "input": { "orderId": 1042 } }
```

Your app sends back:

```json
{ "type": "tool_result", "tool_use_id": "toolu_01A", "content": "{\"status\":\"PAID\",\"shipmentId\":\"SHP-77\"}" }
```

- If the tool fails, send the error back as a tool result (marked as an error) -- the model can often recover (retry with different input, try another tool, or explain).
- The model may request **several tools in one turn** (parallel). Run them concurrently and return **all** results together in one message.

**Remember:** An agent is 10% model call and 90% ordinary engineering: tool execution, state, limits, errors, logging.

---

# Chapter 3: Workflows vs Agents -- The Core Design Patterns

> **In one line:** Most problems are solved best by a few well-known **workflow patterns** that your code controls. Reach for a fully autonomous agent only when those are not enough.

## 3.1 The Pattern Catalogue

| Pattern | Picture | Example |
|---|---|---|
| **Prompt chaining** | A -> B -> C, each step's output is the next step's input, with checks between | Extract invoice fields -> validate -> generate accounting entry |
| **Routing** | Classifier sends input to a specialised handler | Ticket -> {billing, technical, refund} prompt/model |
| **Parallelisation** | Run several LLM calls at once, combine | Review code for security, performance and style in parallel; or vote 3 times for reliability |
| **Orchestrator-workers** | A lead model splits a task into subtasks for workers | "Update all 12 services to the new logging library" |
| **Evaluator-optimizer** | Generator writes, evaluator critiques, repeat until good | Draft SQL migration -> critic checks safety -> revise |
| **Autonomous agent** | Model chooses tools in a loop | Incident investigation across logs, metrics, deployments |

## 3.2 Routing Example (Workflow, Not Agent)

```
            +--> "billing"  -> billing prompt + invoice tools
 ticket --> | classifier (small, fast model)
            +--> "technical"-> tech prompt + logs tools
            +--> "other"    -> human queue
```

Use a **small, cheap model** for the classifier and a stronger one only where needed. This is predictable, cheap and easy to test.

## 3.3 Decision Checklist: Do I Need an Agent?

Answer all four before building one:

1. **Complexity:** Is the task multi-step and hard to script in advance?
2. **Value:** Does the result justify higher cost and latency (agents can make 10-50 model calls)?
3. **Viability:** Can a model actually do this task well? Try it manually first.
4. **Cost of error:** Can mistakes be caught and undone (tests, review, approval, rollback)?

If any answer is "no" -> use a single call or a workflow.

## 3.4 Good and Bad Agent Use Cases

| Good fit | Poor fit |
|---|---|
| Investigating production incidents (logs, metrics, recent deploys) | Calculating tax (use code -- deterministic) |
| Coding tasks: fix a failing test, upgrade a library across a repo | High-volume, simple classification (single call) |
| Research across many documents with citations | Anything needing guaranteed exact answers with no review |
| Customer support with real account lookups | Irreversible financial actions without human approval |
| Data analysis: query, chart, explain | Real-time paths with < 200 ms latency budgets |

**Remember:** Workflows are predictable; agents are flexible. Combine them: a workflow can contain an agent step, and an agent can call deterministic workflows as tools.
