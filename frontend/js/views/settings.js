import { store } from "../store.js";

export function renderSettings(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:20px;height:20px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            System Architecture & Universal Agent Integration
          </div>
          <div class="panel-desc">Runtime security parameters, AI intent auditing status, and external agent connection guide</div>
        </div>
      </div>

      <div style="background:var(--bg-void); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:20px; margin-bottom:24px;">
        <div style="font-size:12px; font-weight:700; color:var(--text-dim); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:14px;">
          Runtime Interception & Execution Pipeline
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; overflow-x:auto; padding-bottom:6px;">
          <div style="background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-sm); padding:12px 14px; text-align:center; min-width:130px;">
            <div style="font-size:10px; color:var(--text-dim); text-transform:uppercase;">Origin</div>
            <div style="font-weight:700; color:var(--cyan); font-size:12.5px; margin-top:2px;">External Agents</div>
            <div style="font-size:10px; color:var(--text-muted);">LangChain / AutoGen</div>
          </div>
          <div style="color:var(--cyan); font-size:16px;">➔</div>
          <div style="background:var(--bg-surface); border:1px solid var(--cyan); border-radius:var(--radius-sm); padding:12px 14px; text-align:center; min-width:140px; box-shadow:0 0 12px var(--cyan-glow);">
            <div style="font-size:10px; color:var(--cyan); text-transform:uppercase; font-weight:700;">Gateway Boundary</div>
            <div style="font-weight:700; color:var(--text-bright); font-size:12.5px; margin-top:2px;">SentinelX Proxy</div>
            <div style="font-size:10px; color:var(--emerald);">HMAC Authenticated</div>
          </div>
          <div style="color:var(--cyan); font-size:16px;">➔</div>
          <div style="background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-sm); padding:12px 14px; text-align:center; min-width:140px;">
            <div style="font-size:10px; color:var(--text-dim); text-transform:uppercase;">Data Protection</div>
            <div style="font-weight:700; color:var(--amber); font-size:12.5px; margin-top:2px;">Secret & PII Scan</div>
            <div style="font-size:10px; color:var(--text-muted);">Exfiltration Defense</div>
          </div>
          <div style="color:var(--cyan); font-size:16px;">➔</div>
          <div style="background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-sm); padding:12px 14px; text-align:center; min-width:150px;">
            <div style="font-size:10px; color:var(--purple); text-transform:uppercase; font-weight:700;">Intent & Policy</div>
            <div style="font-weight:700; color:var(--purple); font-size:12.5px; margin-top:2px;">Gemini 3.5 + Rules</div>
            <div style="font-size:10px; color:var(--text-muted);">0-100 Risk Engine</div>
          </div>
          <div style="color:var(--cyan); font-size:16px;">➔</div>
          <div style="background:var(--bg-surface); border:1px solid var(--emerald); border-radius:var(--radius-sm); padding:12px 14px; text-align:center; min-width:140px; box-shadow:0 0 12px var(--emerald-glow);">
            <div style="font-size:10px; color:var(--emerald); text-transform:uppercase; font-weight:700;">Execution Guard</div>
            <div style="font-weight:700; color:var(--text-bright); font-size:12.5px; margin-top:2px;">Sandbox Tools</div>
            <div style="font-size:10px; color:var(--emerald);">ALLOW / GATED</div>
          </div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:22px; margin-bottom:26px;">
        <div style="background:var(--bg-void); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
          <div style="font-weight:700; font-size:14px; margin-bottom:14px; color:var(--cyan); display:flex; align-items:center; gap:8px;">
            <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            Gateway Execution Parameters
          </div>
          <div style="display:flex; flex-direction:column; gap:12px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Enforcement Mode:</span>
              <strong style="color:var(--emerald);">STRICT (Default-Deny)</strong>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Unregistered Tool Access:</span>
              <strong style="color:var(--crimson);">AUTOMATIC BLOCK</strong>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">PII / Secret Exfiltration:</span>
              <strong style="color:var(--crimson);">AUTOMATIC BLOCK</strong>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">State Mutation (File/DB):</span>
              <strong style="color:var(--amber);">REQUIRE APPROVAL</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-muted);">Approval Escrow Timeout:</span>
              <span style="font-family:var(--font-mono); color:var(--text-bright);">15 Minutes</span>
            </div>
          </div>
        </div>

        <div style="background:var(--bg-void); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
          <div style="font-weight:700; font-size:14px; margin-bottom:14px; color:var(--purple); display:flex; justify-content:space-between; align-items:center;">
            <span style="display:flex; align-items:center; gap:8px;">
              <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
              AI Semantic Intent Auditor
            </span>
            <span class="badge badge-allow" id="ai-live-badge">ACTIVE</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:12px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Provider:</span>
              <span style="color:var(--text-bright);">Google Gemini API (google-genai)</span>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Configured Model:</span>
              <strong style="color:var(--purple); font-family:var(--font-mono);" id="ai-model-display">gemini-3.5-flash</strong>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Operational Status:</span>
              <strong style="color:var(--emerald);" id="ai-status-display">CONNECTED & ARMED</strong>
            </div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
              <span style="color:var(--text-muted);">Deterministic Fallback:</span>
              <strong style="color:var(--emerald);">100% Autonomous</strong>
            </div>
            <div style="font-size:11.5px; color:var(--text-dim); margin-top:2px; line-height:1.4;">
              * Note: SentinelX deterministic security rules always maintain final authority. An LLM response alone is never allowed to override security policies.
            </div>
          </div>
        </div>
      </div>

      <div style="margin-top:20px;">
        <div style="font-weight:700; font-size:16px; margin-bottom:6px; color:var(--text-bright);">
          Universal Agent Integration Reference
        </div>
        <div style="font-size:13px; color:var(--text-muted); margin-bottom:16px;">
          Connect any external autonomous AI agent (LangChain, AutoGen, CrewAI, LlamaIndex, or standalone scripts) using standard HTTP/JSON requests.
        </div>

        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--cyan);">1. Intercepting a Tool Call via cURL:</div>
            <button class="btn btn-secondary btn-sm" onclick="store.copyToClipboard(document.getElementById('curl-snippet').innerText, 'cURL command')">📋 Copy cURL</button>
          </div>
          <pre class="code-preview" id="curl-snippet">curl -X POST http://localhost:8000/api/v1/tool-calls \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: stx_your_agent_api_key_here" \\
  -d '{
    "tool_name": "read_file",
    "arguments": {
      "filepath": "reports/quarterly_audit.txt"
    }
  }'</pre>
        </div>

        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--cyan);">2. Python Client Integration (Zero SDK Dependency):</div>
            <button class="btn btn-secondary btn-sm" onclick="store.copyToClipboard(document.getElementById('python-snippet').innerText, 'Python code')">📋 Copy Python</button>
          </div>
          <pre class="code-preview" id="python-snippet">import requests

SENTINELX_URL = "http://localhost:8000/api/v1/tool-calls"
API_KEY = "stx_your_agent_api_key_here"

def execute_with_sentinelx(tool_name: str, arguments: dict):
    response = requests.post(
        SENTINELX_URL,
        headers={"X-API-Key": API_KEY, "Content-Type": "application/json"},
        json={"tool_name": tool_name, "arguments": arguments}
    )
    result = response.json()
    if result["decision"] == "ALLOW":
        print("Action Allowed & Executed:", result["execution_result"])
        return result["execution_result"]
    elif result["decision"] == "REQUIRE_APPROVAL":
        print(f"Action Held for Approval [ID: {result['approval_id']}]")
        return result
    else:
        print("Action BLOCKED by SentinelX:", result["reason"])
        raise PermissionError(result["reason"])</pre>
        </div>
      </div>
    </div>
  `;
}
