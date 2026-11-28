import { api } from "../api.js";
import { store } from "../store.js";

export async function renderInvestigation(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header" style="flex-wrap:wrap; gap:16px;">
        <div>
          <div class="panel-title">
            <svg style="width:20px;height:20px;color:var(--crimson);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            Threat Forensics & Security Violation Investigation
          </div>
          <div class="panel-desc">Forensic evidence bundles, triggered policy signatures, deterministic rule violations, and audit telemetry</div>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn btn-secondary btn-sm" id="btn-refresh-events">
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Refresh Events
          </button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px; background:var(--bg-void); padding:16px 18px; border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-size:12px; font-weight:700; color:var(--text-dim); text-transform:uppercase; letter-spacing:0.8px;">
            Search & Filter Threat Evidence
          </div>
          <span class="badge badge-standard" id="investigation-count-badge">Loading events...</span>
        </div>

        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <input type="text" class="table-search-input" id="investigation-search-input" placeholder="Search by Agent, Trace ID, Event ID, Tool or Rule..." style="flex:1; min-width:240px;">
          
          <select class="form-control" id="filter-event-severity" style="width:auto; padding:6px 12px; font-size:12px;">
            <option value="">All Severities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select class="form-control" id="filter-event-decision" style="width:auto; padding:6px 12px; font-size:12px;">
            <option value="">All Decisions</option>
            <option value="BLOCK">BLOCK</option>
            <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            <option value="ALLOW">ALLOW</option>
          </select>

          <select class="form-control" id="filter-event-classification" style="width:auto; padding:6px 12px; font-size:12px;">
            <option value="">All Classifications</option>
            <option value="BLOCKED_SECURITY_THREAT">Blocked Security Threats</option>
            <option value="MANDATORY_HUMAN_APPROVAL">Actions Requiring Human Approval</option>
            <option value="AUTHORIZED_ACTIVITY">Authorized Activity</option>
            <option value="REJECTED_APPROVAL">Rejected Approvals</option>
            <option value="EXPIRED_APPROVAL">Expired Approvals</option>
          </select>

          <button class="btn btn-secondary btn-sm" id="btn-reset-investigation-filters">
            Reset
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Classification</th>
              <th>Severity</th>
              <th>Tool Name</th>
              <th>Triggered Rule</th>
              <th>Decision</th>
              <th>Risk Score</th>
              <th>Agent Identity</th>
              <th>Summary</th>
              <th style="text-align:right;">Forensics</th>
            </tr>
          </thead>
          <tbody id="investigation-events-tbody">
            <tr><td colspan="10" class="empty-state">Loading threat events...</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="modal-overlay" id="forensic-evidence-modal">
      <div class="modal-card forensic-modal-card">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:10px; height:10px; border-radius:50%; background:var(--crimson);"></div>
            <div class="modal-title" id="fe-modal-title">Forensic Evidence Examination</div>
          </div>
          <button class="modal-close" id="btn-close-fe-modal">&times;</button>
        </div>

        <div class="forensic-modal-body" id="fe-modal-body">
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; padding-top:14px; border-top:1px solid var(--border-subtle);">
          <div style="font-size:11.5px; color:var(--text-dim); display:flex; align-items:center; gap:6px;">
            <span style="color:var(--emerald);">✓</span>
            Cryptographically authenticated audit record &bull; Zero sensitive secrets leaked
          </div>
          <button class="btn btn-secondary" id="btn-dismiss-fe-modal">Close Examination Panel</button>
        </div>
      </div>
    </div>
  `;

  let cachedEvents = [];

  const modal = document.getElementById("forensic-evidence-modal");
  const closeModal = () => modal.classList.remove("active");
  document.getElementById("btn-close-fe-modal").onclick = closeModal;
  document.getElementById("btn-dismiss-fe-modal").onclick = closeModal;

  document.getElementById("filter-event-severity").addEventListener("change", () => filterAndRenderEvents());
  document.getElementById("filter-event-decision").addEventListener("change", () => filterAndRenderEvents());
  document.getElementById("filter-event-classification").addEventListener("change", () => filterAndRenderEvents());
  document.getElementById("investigation-search-input").addEventListener("input", () => filterAndRenderEvents());
  document.getElementById("btn-refresh-events").addEventListener("click", () => loadEvents());
  document.getElementById("btn-reset-investigation-filters").addEventListener("click", () => {
    document.getElementById("filter-event-severity").value = "";
    document.getElementById("filter-event-decision").value = "";
    document.getElementById("filter-event-classification").value = "";
    document.getElementById("investigation-search-input").value = "";
    filterAndRenderEvents();
  });

  window.examineEvidence = async (eventId) => {
    try {
      const ev = await api.getEvent(eventId);
      renderForensicModalContent(ev);
      modal.classList.add("active");
    } catch (err) {
      store.toast(`Error fetching forensic event details: ${err.message}`, "error");
    }
  };

  function renderForensicModalContent(ev) {
    const titleEl = document.getElementById("fe-modal-title");
    titleEl.innerHTML = `
      <span>Forensic Case:</span>
      <span style="color:var(--crimson); font-family:var(--font-mono); font-size:14px;">[${ev.rule_triggered}]</span>
    `;

    const bodyEl = document.getElementById("fe-modal-body");

    const rawTrace = ev.trace_id || "Not available";
    const rawId = ev.id || "Not available";
    const encArgs = encodeURIComponent(JSON.stringify(ev.arguments || {}, null, 2));
    const encEvidence = encodeURIComponent(JSON.stringify(ev.evidence_json || {}, null, 2));

    const sevBadge = ev.severity === "CRITICAL" ? "badge-danger" : (ev.severity === "HIGH" ? "badge-warning" : (ev.severity === "MEDIUM" ? "badge-info" : "badge-standard"));

    const riskTier = ev.risk_tier || (ev.risk_score >= 75 ? "CRITICAL" : (ev.risk_score >= 50 ? "HIGH" : (ev.risk_score >= 25 ? "MEDIUM" : "LOW")));

    const classificationBadge = store.getClassificationBadge(ev.classification);

    const breakdownList = ev.risk_breakdown || (ev.evidence_json && ev.evidence_json.risk_breakdown) || [];

    bodyEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-void); padding:14px 18px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="badge ${sevBadge}">${ev.severity} SEVERITY</span>
          ${classificationBadge}
          ${store.getDecisionBadge(ev.decision)}
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-dim);">Assessed Risk:</span>
          ${store.getRiskPill(ev.risk_score)}
          <span style="font-size:11px; font-weight:700; color:var(--text-dim); font-family:var(--font-mono);">(${riskTier})</span>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
        <div class="forensic-section">
          <div class="forensic-section-title">
            <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            Agent & Task Identity
          </div>
          <div style="display:flex; flex-direction:column; gap:10px; font-size:12.5px;">
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">1. Event ID:</span>
              <span class="mono-id" style="font-size:11.5px;">${rawId.slice(0, 16)}... <button class="btn-icon-copy" onclick="store.copyToClipboard('${rawId}', 'Event ID')">📋</button></span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">2. Trace ID:</span>
              <span class="mono-id" style="font-size:11.5px;">${rawTrace.slice(0, 16)}... <button class="btn-icon-copy" onclick="store.copyToClipboard('${rawTrace}', 'Trace ID')">📋</button></span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">3. Timestamp:</span>
              <span style="font-family:var(--font-mono); color:var(--text-bright);">${store.formatDate(ev.created_at)}</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">4. Agent Identity:</span>
              <strong style="color:var(--cyan);">${ev.agent_name || ev.agent_id}</strong>
            </div>
            <div style="border-top:1px solid var(--border-subtle); padding-top:8px;">
              <span style="color:var(--text-dim); display:block; margin-bottom:2px;">5. Original Task:</span>
              <div style="font-weight:600; color:var(--text-bright);">${ev.task_title || 'Not available'}</div>
              <div style="color:var(--text-muted); font-size:11.5px; margin-top:2px; line-height:1.4;">${ev.task_description || 'Not available'}</div>
            </div>
          </div>
        </div>

        <div class="forensic-section">
          <div class="forensic-section-title">
            <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/></svg>
            Execution & Policy Decision
          </div>
          <div style="display:flex; flex-direction:column; gap:10px; font-size:12.5px;">
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">6. Tool Name:</span>
              <code style="color:var(--cyan); font-family:var(--font-mono); font-weight:700;">${ev.tool_name || 'Not available'}</code>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">8. Triggered Rule:</span>
              <strong style="color:var(--text-bright); font-size:12px;">${ev.rule_triggered}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">9. Threat Category:</span>
              <span class="badge badge-purple" style="font-size:10px;">${ev.event_type}</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">12. Policy Decision:</span>
              <span>${store.getDecisionBadge(ev.decision)}</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">14. Execution Status:</span>
              <span class="badge badge-standard">${ev.execution_status || 'Not Executed'}</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-dim);">16. Approval Status:</span>
              <span style="font-weight:600; color:${ev.approval_status === 'APPROVED' ? 'var(--emerald)' : (ev.approval_status === 'REJECTED' ? 'var(--crimson)' : 'var(--amber)')};">${ev.approval_status || 'Not applicable'}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="forensic-section">
        <div class="forensic-section-title">
          <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
          13. Decision Explanation & Policy Enforcement Logic
        </div>
        <div style="font-size:13.5px; color:var(--text-bright); line-height:1.55; margin-bottom:12px; background:var(--bg-void); padding:12px 14px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
          ${ev.description}
        </div>

        <div style="background:rgba(0, 240, 255, 0.03); border:1px solid rgba(0, 240, 255, 0.15); border-radius:var(--radius-sm); padding:12px 14px;">
          <div style="font-size:11px; font-weight:700; color:var(--cyan); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:6px;">
            ⚖️ Risk Score Analysis vs. Mandatory Security Restrictions
          </div>
          <div style="font-size:12px; color:var(--text-muted); line-height:1.5; margin-bottom:10px;">
            SentinelX strictly separates <strong>numerical risk assessment (0-100)</strong> from <strong>mandatory security policies</strong>. For example, database mutations and persistent file writes mandate administrator authorization even when numerical risk is low. A low risk score can never override a mandatory security boundary.
          </div>

          ${breakdownList.length > 0 ? `
            <div style="border-top:1px solid var(--border-subtle); padding-top:8px;">
              <div style="font-size:11px; font-weight:700; color:var(--text-dim); text-transform:uppercase; margin-bottom:6px;">Contributing Risk Factors:</div>
              <div style="display:flex; flex-direction:column; gap:4px;">
                ${breakdownList.map(f => `
                  <div style="display:flex; justify-content:space-between; font-size:12px;">
                    <span style="color:var(--text-main); font-weight:500;">&bull; ${f.description || f.factor}</span>
                    <span style="font-family:var(--font-mono); font-weight:700; color:${f.points > 0 ? 'var(--crimson)' : 'var(--emerald)'};">${f.points > 0 ? '+' : ''}${f.points} pts</span>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : '<div style="font-size:11.5px; color:var(--text-dim); font-style:italic;">No elevated risk score factors were detected for this evaluated action.</div>'}
        </div>
      </div>

      ${ev.execution_result ? `
        <div class="forensic-section">
          <div class="forensic-section-title">
            15. Execution Result
          </div>
          <pre class="code-preview" style="max-height:140px; font-size:11.5px;">${JSON.stringify(ev.execution_result, null, 2)}</pre>
        </div>
      ` : ''}

      <div class="forensic-section">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <div class="forensic-section-title" style="margin-bottom:0;">
            7. Submitted Arguments (Sanitized & Masked)
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="badge badge-allow" style="font-size:10px;">🔒 PII & Secrets Masked</span>
            <button class="btn btn-secondary btn-sm" onclick="store.copyToClipboard(decodeURIComponent('${encArgs}'), 'Arguments Payload')">
              📋 Copy Payload
            </button>
          </div>
        </div>
        <pre class="code-preview" style="max-height:200px; font-size:12px;">${JSON.stringify(ev.arguments || {}, null, 2)}</pre>
      </div>

      <div class="forensic-section">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <div class="forensic-section-title" style="margin-bottom:0;">
            Structured Audit Evidence Package
          </div>
          <button class="btn btn-secondary btn-sm" onclick="store.copyToClipboard(decodeURIComponent('${encEvidence}'), 'Evidence Package')">
            📋 Copy JSON Bundle
          </button>
        </div>
        <pre class="code-preview" style="max-height:220px; font-size:11.5px;">${JSON.stringify(ev.evidence_json || {}, null, 2)}</pre>
      </div>
    `;
  }

  function filterAndRenderEvents() {
    const q = document.getElementById("investigation-search-input").value.toLowerCase().trim();
    const sev = document.getElementById("filter-event-severity").value;
    const dec = document.getElementById("filter-event-decision").value;
    const cls = document.getElementById("filter-event-classification").value;

    let filtered = cachedEvents;
    if (sev) {
      filtered = filtered.filter(ev => ev.severity === sev);
    }
    if (dec) {
      filtered = filtered.filter(ev => ev.decision === dec);
    }
    if (cls) {
      filtered = filtered.filter(ev => ev.classification === cls);
    }
    if (q) {
      filtered = filtered.filter(ev => 
        (ev.rule_triggered && ev.rule_triggered.toLowerCase().includes(q)) ||
        (ev.agent_name && ev.agent_name.toLowerCase().includes(q)) ||
        (ev.agent_id && ev.agent_id.toLowerCase().includes(q)) ||
        (ev.trace_id && ev.trace_id.toLowerCase().includes(q)) ||
        (ev.id && ev.id.toLowerCase().includes(q)) ||
        (ev.tool_name && ev.tool_name.toLowerCase().includes(q)) ||
        (ev.description && ev.description.toLowerCase().includes(q))
      );
    }

    document.getElementById("investigation-count-badge").textContent = `${filtered.length} of ${cachedEvents.length} Events`;
    renderEventsTable(filtered);
  }

  async function loadEvents() {
    const tbody = document.getElementById("investigation-events-tbody");
    try {
      const events = await api.getEvents(null, null, null, null, null, 200);
      cachedEvents = events || [];
      filterAndRenderEvents();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="10" style="color:var(--crimson); text-align:center;">Failed loading events: ${err.message}</td></tr>`;
    }
  }

  function renderEventsTable(events) {
    const tbody = document.getElementById("investigation-events-tbody");
    if (!events || events.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" class="empty-state">No security threat events recorded matching criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = events.map(ev => {
      const sevBadge = ev.severity === "CRITICAL" ? "badge-danger" : (ev.severity === "HIGH" ? "badge-warning" : (ev.severity === "MEDIUM" ? "badge-info" : "badge-standard"));
      const classificationBadge = store.getClassificationBadge(ev.classification);
      const toolDisplay = ev.tool_name ? `<code style="color:var(--cyan); font-size:11.5px; font-family:var(--font-mono);">${ev.tool_name}</code>` : `<span style="color:var(--text-dim); font-size:11px;">--</span>`;

      return `
        <tr>
          <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(ev.created_at)}</td>
          <td>${classificationBadge}</td>
          <td><span class="badge ${sevBadge}">${ev.severity}</span></td>
          <td>${toolDisplay}</td>
          <td><strong style="color:var(--text-bright); font-size:12.5px;">${ev.rule_triggered}</strong></td>
          <td>${store.getDecisionBadge(ev.decision)}</td>
          <td>${store.getRiskPill(ev.risk_score)}</td>
          <td><span style="font-family:var(--font-mono); font-weight:600; color:var(--cyan); font-size:12px;">${ev.agent_name || (ev.agent_id ? ev.agent_id.slice(0, 10) : 'Unknown')}</span></td>
          <td style="max-width:240px; font-size:12px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${ev.description}">
            ${ev.description}
          </td>
          <td style="text-align:right;">
            <button class="btn btn-secondary btn-sm" onclick="examineEvidence('${ev.id}')">
              Examine Evidence
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }

  await loadEvents();
}
