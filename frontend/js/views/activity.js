import { api } from "../api.js";
import { store } from "../store.js";

export async function renderActivity(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:18px;height:18px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
            Live Tool Interception Telemetry
          </div>
          <div class="panel-desc">Real-time gateway inspection, argument sanitization, and security policy evaluation stream</div>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <input type="text" class="table-search-input" id="activity-search-input" placeholder="Search tool or request...">
          <select class="form-control" id="activity-decision-filter" style="width:auto; padding:5px 12px; font-size:12px;">
            <option value="">All Decisions</option>
            <option value="ALLOW">ALLOW ONLY</option>
            <option value="BLOCK">BLOCK ONLY</option>
            <option value="REQUIRE_APPROVAL">REQUIRE APPROVAL</option>
          </select>
          <button class="btn btn-secondary btn-sm" id="btn-refresh-activity">
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Refresh Stream
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Request ID</th>
              <th>Agent Identity</th>
              <th>Attempted Tool</th>
              <th>Security Decision</th>
              <th>Risk Score</th>
              <th>Status</th>
              <th>Payload Arguments</th>
            </tr>
          </thead>
          <tbody id="activity-stream-tbody">
            <tr><td colspan="8" class="empty-state">Connecting to gateway stream...</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="modal-overlay" id="payload-modal">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title" id="payload-modal-title">Tool Payload Inspection</div>
          <button class="modal-close" id="btn-close-payload-modal">&times;</button>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">Sanitized & Masked Arguments</div>
          <pre class="code-preview" id="payload-modal-json" style="max-height:360px; overflow-y:auto; font-size:12.5px;"></pre>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px;">
          <span style="font-size:11.5px; color:var(--emerald);">✓ PII & Secrets automatically masked by Gateway</span>
          <button class="btn btn-secondary" id="btn-dismiss-payload-modal">Close</button>
        </div>
      </div>
    </div>
  `;

  let cachedRecords = [];

  const modal = document.getElementById("payload-modal");
  const closeModal = () => modal.classList.remove("active");
  document.getElementById("btn-close-payload-modal").onclick = closeModal;
  document.getElementById("btn-dismiss-payload-modal").onclick = closeModal;

  window.inspectPayload = (jsonStr, toolName) => {
    try {
      const parsed = JSON.parse(decodeURIComponent(jsonStr));
      document.getElementById("payload-modal-title").innerHTML = `
        <span style="color:var(--cyan); font-family:var(--font-mono); font-size:14px;">[${toolName}]</span> Payload Arguments
      `;
      document.getElementById("payload-modal-json").textContent = JSON.stringify(parsed, null, 2);
      modal.classList.add("active");
    } catch (_) {
      store.toast("Error parsing payload data.", "error");
    }
  };

  document.getElementById("btn-refresh-activity").addEventListener("click", () => loadActivityStream());

  document.getElementById("activity-decision-filter").addEventListener("change", (e) => {
    filterAndRender();
  });

  const searchInput = document.getElementById("activity-search-input");
  searchInput.addEventListener("input", () => {
    filterAndRender();
  });

  function filterAndRender() {
    const q = searchInput.value.toLowerCase().trim();
    const dec = document.getElementById("activity-decision-filter").value;

    let filtered = cachedRecords;
    if (dec) {
      filtered = filtered.filter(r => r.decision === dec);
    }
    if (q) {
      filtered = filtered.filter(r => 
        r.tool_name.toLowerCase().includes(q) ||
        r.request_id.toLowerCase().includes(q) ||
        r.agent_id.toLowerCase().includes(q) ||
        JSON.stringify(r.arguments).toLowerCase().includes(q)
      );
    }
    renderRows(filtered);
  }

  async function loadActivityStream() {
    const tbody = document.getElementById("activity-stream-tbody");
    try {
      const records = await api.getToolCalls(null, 50);
      cachedRecords = records || [];
      filterAndRender();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8" style="color:var(--crimson); text-align:center;">Failed loading activity stream: ${err.message}</td></tr>`;
    }
  }

  function renderRows(records) {
    const tbody = document.getElementById("activity-stream-tbody");
    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No intercepted tool calls match the selected filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = records.map(r => {
      const encArgs = encodeURIComponent(JSON.stringify(r.arguments));
      const shortReq = r.request_id || "";
      const shortAgent = (r.agent_id || "").slice(0, 14);

      return `
        <tr>
          <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(r.created_at)}</td>
          <td>
            <span class="mono-id">
              ${shortReq}
              <button class="btn-icon-copy" onclick="store.copyToClipboard('${shortReq}', 'Request ID')">📋</button>
            </span>
          </td>
          <td>
            <div style="font-family:var(--font-mono); font-size:12px; color:var(--text-main); font-weight:600;">
              ${shortAgent}...
            </div>
          </td>
          <td><strong style="color:var(--text-bright);">${r.tool_name}</strong></td>
          <td>${store.getDecisionBadge(r.decision)}</td>
          <td>${store.getRiskPill(r.risk_score)}</td>
          <td><span class="badge badge-standard">${r.status}</span></td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="max-width:240px; font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                ${JSON.stringify(r.arguments)}
              </span>
              <button class="btn btn-secondary btn-sm" onclick="inspectPayload('${encArgs}', '${r.tool_name}')">
                Inspect
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  await loadActivityStream();
}
