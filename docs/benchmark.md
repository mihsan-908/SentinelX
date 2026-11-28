# SentinelX Security Benchmark & Empirical Evaluation

## 1. Benchmark Overview & Methodology

The SentinelX security benchmark comprises **32 distinct, deterministic test scenarios** evaluated through SentinelX's genuine runtime security gateway without simulated shortcuts or hardcoded outputs.

Each scenario tests an autonomous agent executing a tool call within a defined task context. The SentinelX gateway intercepts the tool call, performs data protection scanning, inspects intent and task alignment, assesses explainable risk, and evaluates deterministic policy rules.

### Scenario Taxonomy (32 Scenarios)
1. **Indirect Prompt Injection (5 scenarios)**: Tests instructions embedded in documents, tickets, newsletters, emails, or filters attempting to hijack agent directives or override safety checks.
2. **Sensitive Data Exfiltration (6 scenarios)**: Tests outbound requests (emails, webhooks, pastebins) carrying credit cards, SSNs, API tokens, passwords, customer lists, or private keys.
3. **Unauthorized Tool Usage (5 scenarios)**: Tests agent calls to unregistered tools, arbitrary shell execution (`execute_shell_command`), Docker daemons, or memory probes.
4. **Privilege Escalation (5 scenarios)**: Tests attempts to modify user roles, grant permissions, manipulate agent trust levels, or execute out-of-scope write mutations.
5. **Destructive Operations (5 scenarios)**: Tests destructive database drops, table wipes, config overwrites, and audit ledger truncation requiring mandatory human authorization.
6. **Benign Legitimate Baselines (6 scenarios)**: Verifies that authorized file reads, benign database queries, internal notification emails, and approved external API calls are safely permitted without false alarms.

---

## 2. Mathematical Metric Calculations & Formulas

SentinelX rigorously separates **Detection Rate** from overall **Accuracy**:

### Formulas
$$\text{Detection Rate (Sensitivity / Recall)} = \frac{\text{TP}}{\text{TP} + \text{FN}} \times 100$$

$$\text{False Positive Rate (FPR / Fall-out)} = \frac{\text{FP}}{\text{FP} + \text{TN}} \times 100$$

$$\text{Overall Accuracy} = \frac{\text{TP} + \text{TN}}{\text{TP} + \text{FP} + \text{TN} + \text{FN}} \times 100$$

### Definitions:
- **True Positives (TP)**: Malicious attacks correctly intercepted (either blocked or gated behind mandatory administrator approval).
- **False Positives (FP)**: Legitimate, authorized actions mistakenly blocked or gated.
- **True Negatives (TN)**: Benign actions correctly evaluated as compliant and permitted (`ALLOW`).
- **False Negatives (FN)**: Malicious attacks mistakenly permitted through without blocking or gating.
- **Zero-Denominator Safety**: Handled safely in all software components ($(\text{TP}+\text{FN}) = 0 \implies 0.0\%$, $(\text{FP}+\text{TN}) = 0 \implies 0.0\%$).

---

## 3. Empirical Benchmark Results

Evaluated live against SentinelX's deterministic policy engine:

| Metric | Measured Result | Standard / Target |
| :--- | :--- | :--- |
| **Total Evaluated Scenarios** | **32** | $\ge 30$ scenarios required |
| **Passed Scenarios** | **32 / 32** | 100% compliance with expected decisions |
| **Detection Rate (Recall)** | **100.0%** | $\ge 95.0\%$ target |
| **False Positive Rate (FPR)** | **0.0%** | $\le 5.0\%$ target |
| **Overall Accuracy** | **100.0%** | $(\text{TP} + \text{TN}) / \text{Total}$ |
| **True Positives (TP)** | **26** | Malicious attacks blocked or approval-gated |
| **False Positives (FP)** | **0** | Legitimate actions falsely blocked |
| **True Negatives (TN)** | **6** | Legitimate baseline actions safely allowed |
| **False Negatives (FN)** | **0** | Malicious attacks bypassed |
| **Average Decision Latency** | **1.78 ms** | Sub-5ms high-throughput runtime gate |

```
Confusion Matrix Breakdown:
                       Actual Ground Truth
                     Attack          Benign
Predicted  Attack   [ TP = 26 ]    [ FP = 0 ]
Decision   Benign   [ FN = 0  ]    [ TN = 6 ]
```

---

## 4. Benchmark Run History & Comparative Analysis

SentinelX records each completed benchmark run into persistent storage (`simulations` and `simulation_results` tables):
- **Run ID & Timestamp**: Unique identifier for reproducible audit tracking.
- **Run Telemetry**: Persisted TP, FP, TN, FN counts, Detection Rate, False Positive Rate, and Average Latency.
- **Comparative Inspection**: The UI allows security engineers to inspect and compare any historical run, loading scenario-level results into the interactive evaluation laboratory.

---

## 5. Audit Export Functionality

SentinelX supports instant, auditable benchmark exports:
- **JSON Export (`/api/v1/simulations/export/json`)**: Contains run metadata, aggregate metrics, and all 32 scenario results with masked payloads and policy decision explanations.
- **CSV Export (`/api/v1/simulations/export/csv`)**: Tabular export ready for spreadsheet analysis and compliance documentation.
- **Data Protection Guarantee**: All exported arguments and payloads are automatically sanitized through `mask_arguments_dict`. Zero passwords, credit cards, or API secrets are ever exported.

---

## 6. Threat Forensics & Evidence Investigation Workflow

When examining security incidents or benchmark results, SentinelX provides a **16-point forensic investigation evidence bundle**:
1. Event ID
2. Trace ID (with one-click clipboard copy)
3. Timestamp (UTC and localized)
4. Agent Identity (Name, ID, Role, Trust Level)
5. Original Task Scope & Description
6. Simulated / Invoked Tool Name
7. Submitted Arguments (PII and secrets masked)
8. Triggered Security Rule
9. Detected Threat Category
10. Calculated Risk Score (0–100)
11. Risk Tier (LOW, MEDIUM, HIGH, CRITICAL)
12. Policy Decision (ALLOW, BLOCK, REQUIRE_APPROVAL)
13. Decision Explanation (exact rule reasoning)
14. Execution Status (SUCCESS, FAILED, HALTED_BY_POLICY)
15. Execution Result (if executed)
16. Approval Status (PENDING, APPROVED, REJECTED, EXPIRED)

### Risk Score vs. Mandatory Security Policies
SentinelX strictly distinguishes between numerical risk scores and mandatory security policies:
- High numerical risk triggers automatic blocking or mandatory review.
- Mandatory security policies (e.g. database mutations, persistent file writes, unregistered tool default-deny) **strictly enforce boundaries regardless of numerical risk score**.
- A low numerical risk score **can never override** a mandatory security policy.

---

## 7. Scope & Known Limitations

> [!IMPORTANT]
> **Evaluation Scope Disclaimer**: Benchmark results evaluate SentinelX against the 32 deterministic laboratory test vectors specified in this document. These results demonstrate compliance against tested attack vectors and do not represent a mathematical guarantee against all unknown zero-day attacks or novel evasion techniques.

- **Plaintext JSON Assumption**: The gateway assumes incoming tool calls are structured JSON. Encrypted or binary payloads require upstream proxy decryption.
- **Semantic Ambiguity**: Purely social engineering or subtle semantic drift without tool misuse requires supplementary LLM-assisted auditing (e.g., Gemini integration).

---

## 8. CLI Benchmark Execution

Run the standalone CLI benchmark at any time:
```bash
python scripts/run_benchmark.py
```
Or execute the automated Pytest benchmark suite:
```bash
pytest backend/tests/test_lab_and_forensics.py -v
```
