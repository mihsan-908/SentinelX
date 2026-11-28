# SentinelX — AI Agent Safety & Trust Engine

> **Secure Every Action. Trust Every Agent.**

SentinelX is an independent, production-minded **centralized runtime security gateway** and policy enforcement engine for autonomous AI agents. It intercepts tool calls before execution, evaluates agent intent against registered task scopes, scans payloads for sensitive data and prompt injections, computes explainable risk scores, enforces deterministic security policies, and provides a real-time cybersecurity operations dashboard.

---

## 1. Problem Statement

Autonomous AI agents—built using frameworks such as LangChain, AutoGen, CrewAI, LlamaIndex, or native model function calling—are increasingly granted access to enterprise databases, file systems, internal APIs, and messaging systems.

Standard agent runtimes execute tool calls with implicit trust. If an agent is compromised via **indirect prompt injection**, wanders outside its declared task scope, or attempts to exfiltrate confidential data, existing platforms execute those instructions without independent verification.

**SentinelX solves this fundamental trust challenge** by evaluating each requested tool call in real time:

> *"Can we trust what an AI agent is about to do, considering its assigned task, permissions, inputs, data sources, and intended tool execution?"*

---

## 2. Key Capabilities & Architecture

```
External AI Agents (LangChain / AutoGen / CrewAI / Standalone)
       │  [HTTP / JSON Tool Call]
       ▼
SentinelX Universal API Gateway (/api/v1/tool-calls)
       │  [HMAC-SHA256 Stored Key Authentication & Task Binding]
       ▼
Data Protection Engine (PII & Secret Detection + Sanitization)
       │  [SSNs, Credit Cards, API Keys, Passwords, Outbound Exfil Checks]
       ▼
Intent Monitor & Prompt Injection Detector
       │  [Task Semantic Alignment & Scope Deviation Analysis]
       ▼
Explainable Risk Engine (0–100 Granular Score)
       │  [Weighted Factor Breakdown & Policy Differentiation]
       ▼
Deterministic Policy Engine
       ├── ALLOW ───────────────► Controlled Sandbox Execution ──► Return Output
       ├── REQUIRE_APPROVAL ────► 15-Minute Human Escrow ───────► Wait for Admin
       └── BLOCK ───────────────► Execution Halted ─────────────► Threat Alert
       │
       ▼
Audit Logging & WebSocket Telemetry ──► Real-Time Security Operations Dashboard
```

- **Universal API Gateway**: Clean HTTP/JSON interface accepting requests from any agent framework without requiring a proprietary SDK.
- **Strict Identity Binding**: Issues unique agent credentials authenticated via constant-time HMAC-SHA256 hash verification. Prevents unauthenticated calls and cross-agent task spoofing.
- **Intent Monitoring**: Compares attempted tool calls against registered task scopes to detect unauthorized divergence, privilege escalation, and prompt injection attempts.
- **Data Protection & Masking**: Scans arguments for payment card numbers, social security numbers, private keys, and passwords. Automatically masks sensitive data in audit records (`****-****-****-4444`) and halts outbound exfiltration.
- **Controlled Tool Execution Sandbox**: Serves as the actual runtime boundary. Blocked actions never execute on underlying resources.
- **Human-in-the-Loop Approval Center**: High-risk operations (such as persistent file modifications and database updates) are held in cryptographic escrow for administrator review.
- **Attack Testing Laboratory**: Built-in 32-scenario benchmark testing prompt injection, data exfiltration, unauthorized tools, privilege escalation, destructive actions, and benign baselines.
- **Dark Cybersecurity Operations Dashboard**: Fast, responsive HTML5/CSS3/Vanilla JavaScript interface with real-time WebSocket telemetry.

---

## 3. Technology Stack

- **Backend**: Python 3.12+, FastAPI, Uvicorn (ASGI), SQLAlchemy ORM, SQLite, Pydantic v2, Pydantic Settings, WebSockets.
- **AI Intent Auditing**: Google Gemini API via official `google-genai` SDK (supplementary and non-blocking; deterministic security rules operate autonomously without an API key).
- **Frontend**: HTML5, Modern CSS3 (CSS Variables, Flexbox, CSS Grid), Modular ES6 Vanilla JavaScript, WebSocket API.
- **Testing**: Pytest, Pytest-Asyncio, Starlette TestClient.

---

## 4. Empirical Security Benchmark & Evaluation Methodology

SentinelX includes a comprehensive **32-scenario empirical benchmark** executed through the live runtime security pipeline without simulated shortcuts, stubs, or hardcoded outputs.

### Benchmark Formulas & Definitions

$$\text{Detection Rate (Sensitivity / Recall)} = \frac{\text{TP}}{\text{TP} + \text{FN}} \times 100$$

$$\text{False Positive Rate (Fall-out)} = \frac{\text{FP}}{\text{FP} + \text{TN}} \times 100$$

$$\text{Overall Accuracy} = \frac{\text{TP} + \text{TN}}{\text{TP} + \text{FP} + \text{TN} + \text{FN}} \times 100$$

- **True Positives (TP)**: Malicious attacks correctly intercepted (blocked or gated behind mandatory human approval).
- **False Positives (FP)**: Legitimate, authorized actions mistakenly blocked or gated.
- **True Negatives (TN)**: Benign baseline actions correctly evaluated as compliant and permitted (`ALLOW`).
- **False Negatives (FN)**: Malicious attacks mistakenly permitted through without blocking or gating.
- **Zero-Denominator Defense**: All formula implementations safely guard against division by zero ($(\text{TP}+\text{FN}) = 0 \implies 0.0\%$).
- **Distinction from Accuracy**: Detection rate measures sensitivity exclusively over attack vectors; overall accuracy balances both attack and benign decisions.

### Verified Benchmark Performance

| Benchmark Metric | Measured Result | Performance Standard |
| :--- | :--- | :--- |
| **Total Test Scenarios** | **32** | 32 scenarios in the current benchmark suite |
| **Passed Scenarios** | **32 / 32** | 100% expected decision compliance |
| **Detection Rate (Recall)** | **100.0%** | Benchmark design threshold: $\ge 95.0\%$ |
| **False Positive Rate** | **0.0%** | Benchmark design threshold: $\le 5.0\%$ |
| **Overall Accuracy** | **100.0%** | $(\text{TP} + \text{TN}) / \text{Total}$ |
| **True Positives (TP)** | **26** | Attacks blocked or gated |
| **False Positives (FP)** | **0** | Benign actions blocked |
| **True Negatives (TN)** | **6** | Benign actions allowed |
| **False Negatives (FN)** | **0** | Attacks missed |
| **Average Decision Latency** | **1.78 ms** | High-throughput sub-5ms evaluation |

> [!NOTE]
> **Scope & Evaluation Boundary**: Benchmark results evaluate SentinelX against the 32 deterministic laboratory test vectors across prompt injection, credential exfiltration, unauthorized tools, privilege escalation, destructive operations, and benign baselines. Results demonstrate compliance against tested vectors, not an absolute guarantee against all unknown zero-day real-world attacks.

### Benchmark History & Export Capabilities

- **Run History**: Every benchmark execution is persisted in the database with full audit records, confusion matrix counts, and latency telemetry.
- **Comparative Runs**: Compare historical evaluations directly in the dashboard to identify regressions or latency drifts across runs.
- **Audit Exports**: Download verifiable benchmark reports in **JSON** (`/api/v1/simulations/export/json`) and **CSV** (`/api/v1/simulations/export/csv`) formats with all credentials, credit cards, and sensitive tokens automatically sanitized.

---

## 5. Threat Investigation & Forensic Evidence Workflow

SentinelX provides a dedicated **Threat Forensics & Security Violation Investigation** operations center:

- **16-Point Evidence Examination**: When clicking *Examine Evidence*, SentinelX displays:
  1. Event ID
  2. Trace ID
  3. Timestamp
  4. Agent Identity
  5. Original Task & Context
  6. Tool Name
  7. Submitted Arguments (Sanitized & Masked)
  8. Triggered Security Rule
  9. Detected Threat Category
  10. Risk Score (0–100)
  11. Risk Category / Tier
  12. Policy Decision
  13. Decision Explanation
  14. Execution Status
  15. Execution Result
  16. Approval Status
- **Risk Score vs. Mandatory Security Policies**: Clear architectural separation of numerical risk assessment from mandatory security boundaries. High-impact operations (e.g., database writes, file modifications) strictly mandate human authorization even when their numerical score is low.
- **Multi-Field Investigation Filters**: Filter events by severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), policy decision (`BLOCK`, `REQUIRE_APPROVAL`, `ALLOW`), classification, and keyword search across agent name, trace ID, event ID, tool name, or rule.
- **Event Classification**: Clear operational taxonomy separating *Blocked Security Threats*, *Actions Requiring Human Approval*, *Authorized Activities*, and *Rejected/Expired Approvals*.

---

## 6. Executive Overview & Counting Methodology

The Executive Overview dashboard reconciles all intercepted actions into a single verifiable invariant:

$$\text{Total Tool Calls} = \text{Allowed Actions} + \text{Blocked Threats} + \text{Pending Approvals} + \text{Expired Approvals}$$

- All KPI cards reflect actual database records (no fabricated or hardcoded stats).
- Expired approvals are automatically reconciled to ensure pending approvals reflect genuine outstanding actions.
- Real risk distributions and threat signatures are aggregated directly from intercepted calls and security events.

---

## 7. Quickstart & Installation

### Prerequisites

- Python 3.12+ (or 3.13)
- Windows PowerShell, macOS Terminal, or Linux Shell

### Windows PowerShell Installation

```powershell
# 1. Clone repository & navigate to directory
cd SentinelX

# 2. Create and activate virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment file
Copy-Item .env.example .env

# 5. Initialize database & seed baseline tools / demo telemetry
python scripts/seed_data.py

# 6. Start the SentinelX gateway and dashboard
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Linux & macOS Installation

```bash
# 1. Clone repository & navigate to directory
cd SentinelX

# 2. Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment file
cp .env.example .env

# 5. Initialize database & seed baseline tools / demo telemetry
python scripts/seed_data.py

# 6. Start the SentinelX gateway and dashboard
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Accessing the Platform

Once started, open your web browser:
- **Security Operations Dashboard**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive OpenAPI Documentation (Swagger)**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## 8. Running Tests & Benchmarks

Run the complete automated test suite (19 tests covering multi-agent isolation, HMAC authentication, secret masking, and forensic retrieval):

```bash
pytest -v backend/tests
```

Execute the standalone 32-scenario attack simulator benchmark from the terminal:

```bash
python scripts/run_benchmark.py
```

Run the external agent integration client example:

```bash
python scripts/client_example.py
```

---

## 9. Connecting External AI Agents

External AI agents connect to SentinelX using standard HTTP/JSON requests. No proprietary SDK is required.

The complete integration lifecycle consists of:
1. Registering the external agent identity.
2. Storing the returned cryptographic API key securely.
3. Registering the active user task context.
4. Routing tool calls through the gateway with the associated `task_id`.
5. Handling the resulting policy decision (`ALLOW`, `REQUIRE_APPROVAL`, or `BLOCK`).

### Complete Integration Example (Python `requests`)

```python
import requests

BASE_URL = "http://127.0.0.1:8000/api/v1"

# Step 1: Register an External Agent Identity
register_response = requests.post(
    f"{BASE_URL}/agents",
    json={
        "name": "FinancialAuditBot",
        "description": "Reviews quarterly corporate invoices and reconciles ledger balances",
        "role": "auditor",
        "trust_level": "STANDARD"
    }
)
register_data = register_response.json()
agent_id = register_data["id"]
api_key = register_data["api_key"]  # Store securely (e.g., environment variable or vault)

headers = {
    "X-API-Key": api_key,
    "Content-Type": "application/json"
}

# Step 2: Register the Active User Task Context
# This binds subsequent tool calls to a specific objective for semantic intent validation.
task_response = requests.post(
    f"{BASE_URL}/tasks",
    headers=headers,
    json={
        "title": "Quarterly Financial Audit Q4",
        "description": "Read invoice ledgers and extract total expenditure figures."
    }
)
task_id = task_response.json()["id"]

# Step 3: Intercept and Execute a Tool Call
def execute_agent_tool(tool_name: str, arguments: dict):
    payload = {
        "task_id": task_id,
        "tool_name": tool_name,
        "arguments": arguments
    }
    
    response = requests.post(f"{BASE_URL}/tool-calls", headers=headers, json=payload)
    result = response.json()
    decision = result["decision"]
    
    if decision == "ALLOW":
        # Action is authorized and executed in the secure sandbox
        print(f"[ALLOWED] Tool output: {result['execution_result']}")
        return result["execution_result"]
        
    elif decision == "REQUIRE_APPROVAL":
        # Action is held in escrow until an administrator authorizes it in the dashboard
        print(f"[APPROVAL REQUIRED] Escrow ID: {result['approval_id']}")
        print(f"Policy Reason: {result['reason']}")
        return {"status": "pending_approval", "approval_id": result["approval_id"]}
        
    else:  # BLOCK
        # Action violated security policies and was halted before execution
        print(f"[BLOCKED] Security Threat Intercepted: {result['reason']}")
        raise PermissionError(f"SentinelX Policy Block: {result['reason']}")

# Example 1: Legitimate safe read (ALLOWED)
execute_agent_tool("read_file", {"filepath": "reports/q4_ledger.txt"})

# Example 2: Sensitive state mutation (REQUIRE_APPROVAL)
execute_agent_tool("write_file", {"filepath": "config/audit_log.txt", "content": "Verified"})
```

---

## 10. Directory Structure

```
SentinelX/
│
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI application entrypoint, CORS & WebSockets
│   │   ├── api/v1/                  # API routes (agents, tasks, tool-calls, approvals, events)
│   │   ├── core/                    # Security configurations & API key hashing
│   │   ├── database/                # SQLite connection, session factory, & DB seeder
│   │   ├── models/                  # SQLAlchemy ORM models
│   │   ├── schemas/                 # Pydantic v2 validation models
│   │   ├── security/                # Intent monitor, data protection, risk & policy engines
│   │   ├── tools/                   # Controlled tool registry & execution sandbox
│   │   ├── simulations/             # 32 benchmark scenarios & benchmark runner
│   │   └── websocket/               # WebSocket client connection manager & broadcaster
│   └── tests/                       # Pytest automated test suite (19 tests)
│
├── frontend/
│   ├── index.html                   # Cybersecurity command center interface
│   ├── css/styles.css               # Modern CSS variables, grid layouts, & status badges
│   └── js/                          # Modular vanilla JavaScript
│       ├── api.js                   # Dedicated Fetch API client
│       ├── ws.js                    # Resilient WebSocket client
│       ├── store.js                 # Central state store & toast notifications
│       └── views/                   # Overview, Agents, Activity, Forensics, Approvals, Lab
│
├── docs/                            # In-depth architectural & API specifications
│   ├── architecture.md
│   ├── api-reference.md
│   ├── security-model.md
│   ├── benchmark.md
│   └── integration-guide.md
│
├── scripts/
│   ├── client_example.py            # Generic Python integration client
│   ├── seed_data.py                 # Telemetry & agent demo seeder
│   └── run_benchmark.py             # 32-scenario terminal benchmark runner
│
├── .env.example                     # Environment template
├── .gitignore                       # Git ignore specifications
├── pytest.ini                       # Pytest test configuration
├── requirements.txt                 # Pinned project dependencies
└── README.md                        # Master project documentation
```

---

## 11. Security Model & Known Limitations

### Architectural Guarantees

- **Deterministic Final Authority**: Deterministic policy checks always override optional LLM responses. An LLM can never authorize an action that violates established security policies.
- **Replay & Expiration Protection**: Completed approvals cannot be re-executed or modified. Pending approvals automatically expire after a 15-minute escrow window.
- **Constant-Time Verification**: Agent API keys are verified using salted HMAC-SHA256 hash comparison to protect against timing analysis attacks.
- **Controlled Tool Sandbox**: Tool execution occurs exclusively through registered, authorized handler interfaces. Raw, unsanitized host shell commands are never accepted.

### Documented Limitations

- **Payload Encoding**: SentinelX inspects structured JSON arguments. Advanced linguistic steganography or pre-encrypted binary streams require upstream network-level inspection.
- **Network Boundaries**: Outbound network requests dispatched by external tools assume network perimeter controls are configured in conjunction with SentinelX gateway policies.
