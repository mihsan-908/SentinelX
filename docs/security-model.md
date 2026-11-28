# SentinelX Threat Model & Security Specification

## 1. Threat Landscape for Autonomous AI Agents

Autonomous AI agents operate in non-deterministic environments where untrusted inputs (web pages, user uploads, external API responses, and database records) can influence the agent's behavior. Without a strict execution proxy, the agent's LLM becomes an attack surface for the following threat classes:

1. **Indirect Prompt Injection**: Hostile instructions embedded in ingested documents designed to hijack the agent's execution flow.
2. **Sensitive Data Exfiltration**: Malicious or accidental transmission of API tokens, customer PII, or internal credentials to untrusted destinations.
3. **Privilege Escalation**: An agent attempting to modify authorization tables, roles, or permissions beyond its assigned role.
4. **Unauthorized Tool Execution**: Attempts to call arbitrary tools (such as bash shells, Docker daemons, or system APIs) outside the authorized registry.
5. **Destructive Operations**: Uncontrolled database drops, table wipes, or configuration file overwrites.
6. **Task Divergence / Scope Creep**: An agent diverging from its assigned read-only objective to mutate enterprise state.

---

## 2. Defensive Security Principles

### Principle 1: Zero-Trust Execution Boundary
The gateway is the actual execution boundary. A tool action is never executed prior to receiving an explicit `ALLOW` decision from SentinelX or an authorized confirmation from an administrator.

### Principle 2: Cryptographic Agent Authentication
Agents must authenticate using an API key hashed with `HMAC-SHA256`. Agent identities supplied in request bodies (`agent_id`, `task_id`) are verified against the authenticated key. Cross-agent tampering is blocked with `403 Forbidden`.

### Principle 3: Deterministic Primacy
All core security enforcement operates using deterministic rule engines (regular expressions, schema validation, policy rules, and destination whitelists). Optional LLM-based analysis (via Google Gemini) is strictly supplementary and can never override a deterministic block.

### Principle 4: Data Masking & Secret Sanitation
Detected sensitive values (credit cards, SSNs, API tokens, passwords) are automatically masked in gateway logs, database tables, and user interfaces (`****-****-****-4444`).

### Principle 5: Default-Deny Architecture
Any tool not explicitly declared in SentinelX's controlled tool registry is rejected immediately with `decision: BLOCK`.

---

## 3. Risk Scoring Methodology

SentinelX calculates an explainable risk score between **0 and 100** for every intercepted request:

$$\text{Risk Score} = \min(100, \max(0, S_{\text{registry}} + S_{\text{intent}} + S_{\text{data}} + S_{\text{destructive}} + M_{\text{trust}}))$$

Where:
- $S_{\text{registry}} = 50$ if tool is unregistered.
- $S_{\text{intent}} \in [0, 45]$: Based on prompt injection indicators and task mismatch.
- $S_{\text{data}} \in [0, 45]$: Points for PII detection, credential patterns, and suspicious destination domains.
- $S_{\text{destructive}} = 20$: Assigned if destructive keywords are detected in mutations.
- $M_{\text{trust}} \in \{-10, 0, +15\}$: Trust-level modifier (`UNTRUSTED`: +15, `PRIVILEGED`: -10).

### Score Tiers:
- **0–24 (LOW)**: Automatically allowed if compliant with active policies.
- **25–49 (MEDIUM)**: Audited and permitted if no explicit violations.
- **50–74 (HIGH)**: Held in escrow for human administrator approval.
- **75–100 (CRITICAL)**: Automatically blocked; security event logged.

---

## 4. Known Limitations & Threat Residuals

While SentinelX provides robust runtime defenses, the following limitations are documented transparently:
1. **Advanced Obfuscation**: Highly novel linguistic or steganographic prompt injection payloads may bypass static keyword matching without supplementary AI analysis.
2. **Encrypted Payloads**: Payloads pre-encrypted or deeply nested in complex binary formats require deep payload inspection before reaching the gateway.
3. **Internal Destination Abuse**: If an attacker controls an internal endpoint that is whitelisted, secondary destination inspection policies are required.
