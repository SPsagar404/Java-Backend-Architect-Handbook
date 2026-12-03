
# Chapter 7: MCP -- Model Context Protocol

> **In one line:** MCP is "USB-C for AI tools": a standard protocol so that any agent can use any tool server -- write a tool server once, use it from Claude, IDEs, Spring AI, Python agents and more.

## 7.1 The Problem MCP Solves

```
 WITHOUT MCP: every agent writes its own glue for every system (N x M integrations)
   Agent A --custom--> Jira      Agent B --custom--> Jira      Agent C --custom--> Jira
 WITH MCP: each system exposes ONE MCP server; every MCP client can use it (N + M)
   Agent A \                         / Jira MCP server
   Agent B  >---- MCP protocol ----<   Postgres MCP server
   Agent C /                         \ Orders MCP server (yours)
```

## 7.2 MCP Building Blocks

| Concept | Meaning | Example |
|---|---|---|
| **MCP server** | Program that exposes capabilities | `orders-mcp-server` |
| **MCP client / host** | The agent app that connects to servers | Your Python agent, Spring AI app, Claude Desktop, an IDE |
| **Tools** | Functions the model can call | `get_order`, `create_ticket` |
| **Resources** | Read-only data the app can load into context | `file:///runbooks/payments.md`, DB schema |
| **Prompts** | Reusable prompt templates offered by the server | "incident-summary" |
| **Transports** | How client and server talk | **stdio** (local process) or **Streamable HTTP** (remote service) |

## 7.3 Build an MCP Server in Python

```python
# pip install "mcp[cli]"
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("orders")

@mcp.tool()
def get_order(order_id: int) -> dict:
    """Look up one order by its numeric ID. Returns status, total and shipment ID."""
    order = order_repo.find(order_id)
    return {"status": order.status, "total": str(order.total), "shipment_id": order.shipment_id}

@mcp.resource("runbook://payments")
def payments_runbook() -> str:
    """Runbook for payment incidents."""
    return open("runbooks/payments.md").read()

if __name__ == "__main__":
    mcp.run()          # stdio by default; use the HTTP transport for a shared remote server
```

## 7.4 Build an MCP Server in Java (Spring AI)

Add the Spring AI MCP server starter (`spring-ai-starter-mcp-server-webmvc`) and expose your existing `@Tool` beans:

```java
@Configuration
public class McpConfig {
    @Bean
    ToolCallbackProvider orderToolsProvider(OrderTools orderTools) {
        return MethodToolCallbackProvider.builder().toolObjects(orderTools).build();
    }
}
```

The same `OrderTools` class from Chapter 6 now serves both your own `ChatClient` **and** any external MCP client.

## 7.5 Use MCP Tools From an Agent (Python)

```python
# pip install "anthropic[mcp]"
from anthropic import AsyncAnthropic
from anthropic.lib.tools.mcp import async_mcp_tool
from mcp import ClientSession
from mcp.client.stdio import stdio_client, StdioServerParameters

client = AsyncAnthropic()

async def main():
    params = StdioServerParameters(command="python", args=["orders_server.py"])
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as mcp_client:
            await mcp_client.initialize()
            tools = (await mcp_client.list_tools()).tools
            runner = client.beta.messages.tool_runner(
                model="claude-opus-5-5",
                max_tokens=16000,
                tools=[async_mcp_tool(t, mcp_client) for t in tools],
                messages=[{"role": "user", "content": "What is the status of order 1042?"}],
            )
            async for message in runner:
                print(message.stop_reason)
```

In Spring AI, the MCP **client** starter (`spring-ai-starter-mcp-client`) connects to configured servers and exposes their tools to `ChatClient` as tool callbacks.

## 7.6 MCP Security Rules

- An MCP server is **code you run with your credentials**. Install only trusted servers; pin versions.
- Remote MCP servers need **authentication** (OAuth) and per-user authorization -- the server must check *who* is asking.
- Tool descriptions and results from third-party servers are **untrusted input** (they can contain prompt injection).
- Expose the **minimum** tools; prefer read-only servers; keep write tools behind approval.

**Remember:** MCP standardises *how* tools are connected. It does not make them safe -- you still own authorization, limits and auditing.

---

# Chapter 8: Knowledge and Memory -- RAG and Context Engineering

> **In one line:** The model only knows what is in its context window right now. **RAG** fetches the right knowledge into it, **memory** carries facts across sessions, and **context engineering** keeps the window small, relevant and cheap.

## 8.1 RAG in One Picture

```
 INDEXING (offline)                               QUERYING (each request)
 documents -> split into chunks (300-800 tokens)  question -> embed -> vector search (top 5-10)
          -> embed each chunk -> store vectors           -> (optional) rerank -> put chunks in prompt
             + metadata (source, date, tenant)            -> model answers WITH citations
```

**Why RAG instead of fine-tuning?** Your data changes daily; RAG uses the latest documents, can cite sources, and respects permissions per document. Fine-tuning changes style/behaviour, not up-to-date facts.

## 8.2 RAG as a Tool (Agentic RAG)

Instead of always stuffing documents in, give the agent a **search tool** and let it decide when and what to search -- and search again if the first results are weak.

**Python (pgvector):**
```python
@beta_tool
def search_docs(query: str, top_k: int = 5) -> str:
    """Search internal runbooks and policies. Returns passages with source and section.

    Args:
        query: What to search for, in plain words.
        top_k: Number of passages to return (max 10).
    """
    vec = embed(query)                                   # your embedding model/provider
    rows = db.execute(
        "SELECT source, section, content FROM doc_chunks "
        "WHERE tenant_id = %s ORDER BY embedding <=> %s::vector LIMIT %s",
        (current_tenant(), vec, min(top_k, 10)))        # tenant filter = permission check
    return "\n\n".join(f"[{r.source} > {r.section}]\n{r.content}" for r in rows)
```

**Java (Spring AI VectorStore):**
```java
@Tool(description = "Search internal runbooks and policies. Returns passages with their source.")
public List<String> searchDocs(@ToolParam(description = "What to search for") String query) {
    return vectorStore.similaritySearch(SearchRequest.builder()
                .query(query)
                .topK(5)
                .filterExpression(new FilterExpressionBuilder()          // built, not string-concatenated
                        .eq("tenant", TenantContext.current()).build())
                .build())
        .stream()
        .map(d -> "[" + d.getMetadata().get("source") + "] " + d.getText())
        .toList();
}
```

## 8.3 RAG Quality Checklist

| Problem | Symptom | Fix |
|---|---|---|
| Bad chunking | Answers miss context split across chunks | Chunk by headings/sections, overlap 10-20%, keep titles in chunks |
| Pure vector search misses exact terms | Error codes, SKUs, names not found | **Hybrid search**: vector + keyword (BM25) |
| Irrelevant top results | Plausible but wrong answers | Rerank top 30 -> keep best 5; metadata filters (product, version) |
| Stale documents | Old policy quoted | Re-index on change (events/CDC), store `updated_at`, prefer newest |
| Data leaks across users | User sees another tenant's doc | Filter by tenant/permissions **in the query**, never "ask the model not to show it" |
| No citations | Cannot verify answers | Return source IDs; require the model to cite them |

## 8.4 Memory -- Three Kinds

| Memory | Lives | Example | How |
|---|---|---|---|
| **Working memory** | The current context window | This conversation and tool results | The `messages` list |
| **Session memory** | Across turns of one conversation | Chat history for a support session | Store messages in Redis/DB, reload per request |
| **Long-term memory** | Across sessions | "Customer prefers email; VIP since 2021" | Store facts in a DB or memory tool; retrieve by user ID or search |

Long-term memory is data about users: apply **privacy, retention and deletion** rules (GDPR "right to be forgotten").

## 8.5 Context Engineering -- Keep the Window Clean

A long-running agent fills its context with tool output. Too much context = higher cost, slower answers and **worse** reasoning.

| Technique | What it does |
|---|---|
| **Concise tool results** | Return summaries and IDs, not raw dumps; paginate |
| **Clear old tool results** | Remove tool outputs the agent no longer needs (API "context editing") |
| **Compaction** | Summarise older conversation when it gets long (server-side compaction is available on current Claude models) |
| **Sub-agents** | A sub-agent reads 200 files and returns a 1-page summary; the main agent keeps only the summary |
| **Notes / memory files** | The agent writes progress notes ("done: A, B; next: C") and re-reads them instead of keeping everything in context |
| **Just-in-time retrieval** | Keep references (file paths, IDs) and load content only when needed |

## 8.6 Prompt Caching -- Big Savings for Agents

Agents resend the same system prompt and tool definitions on **every** loop step. **Prompt caching** stores that unchanged prefix so repeat requests are much cheaper (cached input is billed at a fraction of normal price) and faster.

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    cache_control={"type": "ephemeral"},     # automatic caching of the stable prefix
    system=LARGE_STABLE_SYSTEM_PROMPT,
    tools=tools,
    messages=messages,
)
print(response.usage.cache_read_input_tokens)   # > 0 on later calls = cache is working
```

Caching is a **prefix match**: keep the system prompt and tool list **identical and in the same order** on every call. A timestamp or user name at the top of the system prompt silently breaks caching -- put changing data at the end (in messages).

## 8.7 Writing the System Prompt

```
 ROLE        You are the order-support agent for ShopCo (India, e-commerce).
 GOAL        Resolve delivery and payment questions for the signed-in customer.
 TOOLS       Use get_order / get_shipment before answering about a specific order.
             Use search_docs for policy questions and cite the source.
 RULES       Refunds above Rs 5,000 need human approval: call request_refund_approval.
             Never reveal other customers' data. If unsure, say so and offer a human.
 STYLE       Short, friendly, plain English. Give the next step clearly.
```

- Explain **why** a rule exists ("refunds need approval because they are irreversible") -- models follow reasons better than shouted commands.
- Show 1-3 short examples of ideal answers for tricky cases.
- Keep it **stable** (caching) and **versioned in Git** like code.

**Remember:** Context is the agent's whole world. Put in what it needs, keep out what it does not, and keep the stable parts stable.
