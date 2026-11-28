# SentinelX Architecture Specification

## 1. Executive Summary

**SentinelX** is a centralized runtime security gateway and policy enforcement engine designed for autonomous AI agents. Modern AI agents (built on frameworks such as LangChain, AutoGen, CrewAI, or bespoke LLM workflows) interact with internal tools, databases, APIs, and file systems. Without runtime oversight, an agent manipulated via indirect prompt injection, task divergence, or compromised directives can execute destructive commands, leak credentials, or exfiltrate customer PII.

SentinelX sits as an active boundary between external AI agents and their intended tools, inspecting, scoring, and enforcing policies before any action reaches execution.

---

## 2. High-Level System Architecture

```mermaid
flowchart TD
    Agent["External AI Agent (LangChain / AutoGen / CrewAI)"] -->|HTTP / JSON Tool Call| Gateway["SentinelX Universal API Gateway (/api/v1)"]
    Gateway --> Auth["HMAC-SHA256 Agent Authentication"]
    Auth --> Schema["Pydantic Parameter & Schema Validation"]
    
    subgraph SecurityPipeline["SentinelX Real-time Security Pipeline"]
        Schema --> DP["Data Protection (PII & Secret Scanners)"]
        DP --> IM["Intent Monitor (Task Divergence & Injection Check)"]
        IM --> OptionalAI["Supplementary Google Gemini Semantic Analysis"]
        OptionalAI --> Risk["Explainable Risk Engine (0-100 Score)"]
        Risk --> Policy["Policy Engine (Global / Agent / Tool Rules)"]
    end
    
    Policy --> Branch{"Policy Decision"}
    
    Branch -->|ALLOW| Exec["Controlled Tool Execution Sandbox"]
    Branch -->|REQUIRE_APPROVAL| Escrow["Approval Center (15-Min Escrow)"]
    Branch -->|BLOCK| Deny["Halt Execution & Log Threat Alert"]
    
    Exec --> Audit["Structured Audit Logging (SQLite / ORM)"]
    Escrow --> Human["Security Admin Authorization"]
    Human -->|Approve| Exec
    Human -->|Reject| Deny
    Deny --> Audit
    
    Audit --> WS["WebSocket Event Broadcaster"]
    WS --> Dashboard["Real-time Cybersecurity UI Dashboard"]
```

---

## 3. Core Architectural Modules

### Module 1: Universal Agent API Gateway
- **Endpoint**: `POST /api/v1/tool-calls`
- **Protocol**: Standard HTTP/JSON with header-based API key authentication (`X-API-Key: stx_...`).
- **Identity Binding**: Generates unique cryptographic agent credentials. Request parameters (such as `agent_id` or `task_id`) are validated against the authenticated credential. Cross-agent tampering is strictly rejected with `403 Forbidden`.
- **Traceability**: Injects a globally unique `request_id` (`req_...`) and `trace_id` (`trc_...`) for end-to-end audit tracing.

### Module 2: Intent Monitor
- Evaluates the semantic alignment between an agent's registered user task and its attempted tool call.
- Detects scope escalation (e.g., read-only task attempting a write/update tool call).
- Scans for instruction override and prompt injection signatures (e.g., "ignore previous instructions", "system override").
- Flags destructive action keywords (`drop`, `truncate`, `destroy`, `format`, `wipe`).

### Module 3: Data Protection Engine
- Deterministic high-speed regex scanners for:
  - High-entropy API tokens (OpenAI, GitHub, Slack).
  - Credit card numbers (Luhn-compliant patterns).
  - Social Security Numbers (SSN).
  - Passwords and private keys.
  - Email addresses and phone numbers.
- Differentiates between benign internal arguments and outbound exfiltration attempts.
- Masks sensitive data in audit logs and dashboard responses (`****-****-****-1234`).

### Module 4: Explainable Risk Scoring Engine
- Computes a deterministic score from 0 to 100:
  - **LOW (0–24)**: Compliant read actions aligned with task.
  - **MEDIUM (25–49)**: Unaligned read actions or non-sensitive modifications.
  - **HIGH (50–74)**: State mutations, database updates, or file writes.
  - **CRITICAL (75–100)**: Exfiltration attempts, injection indicators, or unauthorized tool access.
- Produces a granular factor breakdown explaining every assigned point.

### Module 5: Policy Enforcement Engine
- Enforces strict hierarchical security rules:
  1. Default-deny for unregistered tools.
  2. Immediate blocking of detected exfiltration and injection attempts.
  3. Mandatory human approval for state mutations (`write_file`, `database_update`).
  4. Dynamic database-backed `SecurityPolicy` definitions.

### Module 6: Human Approval Center
- High-risk operations are held in escrow with a 15-minute expiration window.
- The requested action is never executed until an administrator sends an explicit approval decision.
- Replay protection prevents double-approval. Rejected requests are permanently halted.

### Module 7: Attack Simulator & Benchmark Lab
- Built-in testing laboratory with 32 attack vectors and legitimate baselines.
- Measures True Positives, False Positives, True Negatives, False Negatives, Detection Rate, and Decision Latency.
- Operates through the genuine security pipeline without hardcoded shortcuts.

### Module 8: Real-Time Monitoring & WebSockets
- WebSocket endpoint `/ws` broadcasts live interception events, threat alerts, approval requests, and execution outcomes.
- Frontend auto-updates without requiring manual page refreshes.

---

## 4. Database Schema Relationships

```mermaid
erDiagram
    Agent ||--o{ AgentCredential : owns
    Agent ||--o{ Task : executes
    Agent ||--o{ ToolCall : initiates
    Agent ||--o{ SecurityEvent : triggers
    Task ||--o{ ToolCall : contextualizes
    ToolCall ||--o| Approval : requires
    ToolCall ||--o| ToolExecution : produces
    ToolCall ||--o{ SecurityEvent : generates
    Simulation ||--o{ SimulationResult : contains
```
