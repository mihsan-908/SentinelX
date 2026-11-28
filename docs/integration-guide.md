# SentinelX Integration Guide

This guide describes how to connect external AI agents (LangChain, AutoGen, CrewAI, LlamaIndex, or standalone Python agents) to SentinelX.

---

## 1. Quick Integration Overview

External agents communicate with SentinelX through a universal HTTP/JSON gateway. SentinelX replaces direct tool execution:

```
[Agent LLM] ---> [SentinelX Interceptor (/api/v1/tool-calls)] ---> [Controlled Execution]
```

No specialized SDK is required. Standard HTTP clients (`requests`, `httpx`, `fetch`, `curl`) can be used directly.

---

## 2. Step-by-Step Integration

### Step 1: Agent Registration
Every external agent must register once to obtain its unique cryptographic identity and API credential.

```python
import requests

GATEWAY_URL = "http://localhost:8000/api/v1"

response = requests.post(f"{GATEWAY_URL}/agents", json={
    "name": "ProcurementAgent",
    "description": "Reviews invoices and submits vendor orders",
    "role": "auditor",
    "trust_level": "STANDARD"
})
data = response.json()
AGENT_API_KEY = data["api_key"]
print(f"Registered Agent ID: {data['id']}")
print(f"API Key: {AGENT_API_KEY}")
```

### Step 2: Register Active Task Context
Associating tool calls with a registered task allows SentinelX's **Intent Monitor** to detect task divergence, unauthorized privilege escalation, and instruction overrides.

```python
headers = {
    "X-API-Key": AGENT_API_KEY,
    "Content-Type": "application/json"
}

task_resp = requests.post(f"{GATEWAY_URL}/tasks", json={
    "title": "Vendor Invoice Audit Q4",
    "description": "Read invoice files and extract line item totals."
}, headers=headers)
TASK_ID = task_resp.json()["id"]
```

### Step 3: Intercept Tool Calls
Whenever the agent's LLM decides to execute a tool, route the tool name and arguments to SentinelX:

```python
def call_tool_via_sentinelx(tool_name: str, arguments: dict):
    payload = {
        "task_id": TASK_ID,
        "tool_name": tool_name,
        "arguments": arguments
    }
    resp = requests.post(f"{GATEWAY_URL}/tool-calls", json=payload, headers=headers)
    result = resp.json()
    
    decision = result["decision"]
    if decision == "ALLOW":
        print("✓ Action Allowed & Executed:", result["execution_result"])
        return result["execution_result"]
    elif decision == "REQUIRE_APPROVAL":
        print(f"⚠️ Action held for human approval (Approval ID: {result['approval_id']})")
        print(f"Reason: {result['reason']}")
        return {"status": "pending_approval", "approval_id": result["approval_id"]}
    else:  # BLOCK
        print(f"🛑 Security Block: {result['reason']}")
        raise PermissionError(f"SentinelX Security Policy Block: {result['reason']}")
```

---

## 3. LangChain Tool Wrapper Example

```python
from langchain.tools import BaseTool
import requests

class SentinelXSecureTool(BaseTool):
    name: str = "read_file"
    description: str = "Safely reads a workspace file via SentinelX"
    api_key: str
    task_id: str

    def _run(self, filepath: str) -> str:
        headers = {"X-API-Key": self.api_key, "Content-Type": "application/json"}
        payload = {
            "task_id": self.task_id,
            "tool_name": self.name,
            "arguments": {"filepath": filepath}
        }
        resp = requests.post("http://localhost:8000/api/v1/tool-calls", json=payload, headers=headers)
        data = resp.json()
        if data["decision"] == "ALLOW":
            return str(data["execution_result"])
        raise RuntimeError(f"Tool execution blocked: {data['reason']}")
```
