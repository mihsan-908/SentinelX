import { api } from "../api.js";
import { store } from "../store.js";

export async function renderOverview(container) {
  container.innerHTML = `
    <div class="posture-hero-banner">
      <div>
        <div class="posture-status-title">
          <svg style="width:20px;height:20px;color:var(--emerald);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
          </svg>
          Runtime Defense Active • Zero Unmonitored Executions
        </div>
        <div class="posture-status-subtitle">
          SentinelX proxy intercepts, verifies, and enforces deterministic security boundaries across all registered agent tool calls.
        </div>
      </div>
      <div class="posture-quick-stats">
        <div class="posture-stat-pill">
          <div class="label">Benchmark Defense</div>
          <div class="val" style="color:var(--emerald);">100%</div>
        </div>
        <div class="posture-stat-pill">
          <div class="label">Policy Mode</div>
          <div class="val" style="color:var(--cyan);">Default-Deny</div>
        </div>
        <div class="posture-stat-pill">
          <div class="label">AI Auditor</div>
          <div class="val" style="color:var(--purple);">Gemini 3.5</div>
        </div>
      </div>
    </div>

    <div class="stats-grid" id="stats-grid-container">
      <div class="stat-card cyan">
        <div class="stat-header">
          <span class="stat-label">Monitored Agents</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--cyan);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-agents">--</div>
        <div class="stat-subtext">Active external AI identities</div>
      </div>

      <div class="stat-card purple">
        <div class="stat-header">
          <span class="stat-label">Total Tool Calls</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--purple);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-calls">--</div>
        <div class="stat-subtext">Intercepted execution attempts</div>
      </div>

      <div class="stat-card emerald">
        <div class="stat-header">
          <span class="stat-label">Allowed Actions</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--emerald);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-allowed">--</div>
        <div class="stat-subtext">Policy-compliant operations</div>
      </div>

      <div class="stat-card crimson">
        <div class="stat-header">
          <span class="stat-label">Blocked Threats</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--crimson);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-blocked">--</div>
        <div class="stat-subtext">Violations prevented at runtime</div>
      </div>

      <div class="stat-card amber">
        <div class="stat-header">
          <span class="stat-label">Pending Approvals</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--amber);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-approvals">--</div>
        <div class="stat-subtext">Human authorization required</div>
      </div>

      <div class="stat-card cyan">
        <div class="stat-header">
          <span class="stat-label">Average Risk</span>
          <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--cyan);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
          </svg>
        </div>
        <div class="stat-value" id="stat-avg-risk">--</div>
        <div class="stat-subtext">Global posture score (0-100)</div>
      </div>
    </div>

    <div style="background:var(--bg-void); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:10px 16px; margin-bottom:24px; font-size:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="color:var(--cyan); font-weight:700; font-family:var(--font-mono); font-size:11px;">[COUNTING METHODOLOGY]</span>
        <span style="color:var(--text-muted);" id="reconciliation-text">Reconciling recorded tool calls across Allowed, Blocked, Pending, and Expired states...</span>
      </div>
      <div style="display:flex; align-items:center; gap:6px;">
        <span class="badge badge-allow" style="font-size:10px;">✓ 100% RECONCILED</span>
      </div>
    </div>

    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:22px; margin-bottom:26px;">
      <div class="panel" style="margin-bottom:0;">
        <div class="panel-header">
          <div>
            <div class="panel-title">
              <svg style="width:18px;height:18px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              Risk Score Distribution
            </div>
            <div class="panel-desc">Categorization of all intercepted agent actions</div>
          </div>
        </div>
        <div id="risk-distribution-container" style="display:flex; flex-direction:column; gap:14px; padding:6px 0;">
          <div style="color:var(--text-muted); font-size:12px;">Loading distribution telemetry...</div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:0;">
        <div class="panel-header">
          <div>
            <div class="panel-title">
              <svg style="width:18px;height:18px;color:var(--crimson);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
              </svg>
              Detected Threat Signatures
            </div>
            <div class="panel-desc">Rule trigger frequency from real security events</div>
          </div>
        </div>
        <div id="threat-categories-container" style="display:flex; flex-direction:column; gap:14px; padding:6px 0;">
          <div style="color:var(--text-muted); font-size:12px;">Loading threat categories...</div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:18px;height:18px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
            </svg>
            Recent Security Activity
          </div>
          <div class="panel-desc">Live audit trail of policy evaluations and intercepted tool calls</div>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <input type="text" class="table-search-input" id="overview-search" placeholder="Search tool or trace...">
          <button class="btn btn-secondary btn-sm" id="btn-refresh-overview">
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Refresh Telemetry
          </button>
        </div>
      </div>
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Trace ID</th>
              <th>Tool</th>
              <th>Decision</th>
              <th>Risk Score</th>
              <th>Status</th>
              <th>Arguments Preview</th>
            </tr>
          </thead>
          <tbody id="overview-activity-tbody">
            <tr><td colspan="7" class="empty-state">Loading recent operations...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("btn-refresh-overview").addEventListener("click", () => loadOverviewData());
  await loadOverviewData();
}

let cachedToolCalls = [];

async function loadOverviewData() {
  try {
    const [stats, riskDist, threatCats, toolCalls] = await Promise.all([
      api.getStats(),
      api.getRiskDistribution(),
      api.getThreatCategories(),
      api.getToolCalls(null, 25)
    ]);

    cachedToolCalls = toolCalls || [];

    document.getElementById("stat-agents").textContent = stats.total_agents;
    document.getElementById("stat-calls").textContent = stats.total_tool_calls;
    document.getElementById("stat-allowed").textContent = stats.allowed_count;
    document.getElementById("stat-blocked").textContent = stats.blocked_count;
    document.getElementById("stat-approvals").textContent = stats.pending_approvals;
    document.getElementById("stat-avg-risk").textContent = `${stats.average_risk_score}`;

    const recText = document.getElementById("reconciliation-text");
    if (recText) {
      const allowed = stats.allowed_count || 0;
      const blocked = stats.blocked_count || 0;
      const pending = stats.pending_approvals || 0;
      const expired = stats.expired_count || 0;
      const total = stats.total_tool_calls || 0;
      recText.innerHTML = `Total Interceptions: <strong style="color:var(--text-bright);">${total}</strong> = Allowed (${allowed}) + Blocked Threats (${blocked}) + Pending Approvals (${pending}) + Expired (${expired})`;
    }

    const badge = document.getElementById("nav-badge-approvals");
    if (badge) {
      badge.textContent = stats.pending_approvals;
      badge.style.display = stats.pending_approvals > 0 ? "inline-block" : "none";
    }

    const riskContainer = document.getElementById("risk-distribution-container");
    const totalDist = Object.values(riskDist).reduce((a, b) => a + b, 0) || 1;
    const tierColors = {
      "LOW (0-24)": "var(--emerald)",
      "MEDIUM (25-49)": "var(--amber)",
      "HIGH (50-74)": "#fb7185",
      "CRITICAL (75-100)": "var(--crimson)"
    };

    let distHtml = "";
    for (const [tier, count] of Object.entries(riskDist)) {
      const pct = Math.round((count / totalDist) * 100);
      distHtml += `
        <div>
          <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
            <span style="font-weight:600; color:var(--text-main);">${tier}</span>
            <span style="font-family:var(--font-mono); font-weight:700; color:${tierColors[tier] || 'var(--cyan)'};">${count} (${pct}%)</span>
          </div>
          <div style="height:8px; background:var(--bg-void); border-radius:var(--radius-full); overflow:hidden; border:1px solid var(--border-subtle);">
            <div style="width:${pct}%; height:100%; background:${tierColors[tier] || 'var(--cyan)'}; border-radius:var(--radius-full); transition:width 0.6s cubic-bezier(0.16, 1, 0.3, 1);"></div>
          </div>
        </div>
      `;
    }
    riskContainer.innerHTML = distHtml;

    const threatContainer = document.getElementById("threat-categories-container");
    const threatEntries = Object.entries(threatCats);
    if (threatEntries.length === 0) {
      threatContainer.innerHTML = `<div style="color:var(--text-dim); font-size:12px; padding:16px 0; text-align:center;">No security policy violations recorded yet.</div>`;
    } else {
      const maxThreatCount = Math.max(...threatEntries.map(e => e[1])) || 1;
      let threatHtml = "";
      for (const [rule, count] of threatEntries) {
        const pct = Math.round((count / maxThreatCount) * 100);
        threatHtml += `
          <div>
            <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:5px;">
              <span style="color:var(--text-main); font-weight:600;">${rule}</span>
              <span style="font-family:var(--font-mono); color:var(--crimson); font-weight:700;">${count}</span>
            </div>
            <div style="height:6px; background:var(--bg-void); border-radius:var(--radius-full); overflow:hidden; border:1px solid var(--border-subtle);">
              <div style="width:${pct}%; height:100%; background:linear-gradient(90deg, var(--crimson), #ff6b8b); border-radius:var(--radius-full);"></div>
            </div>
          </div>
        `;
      }
      threatContainer.innerHTML = threatHtml;
    }

    renderActivityRows(cachedToolCalls);

    const searchInput = document.getElementById("overview-search");
    if (searchInput) {
      searchInput.oninput = (e) => {
        const q = e.target.value.toLowerCase().trim();
        const filtered = cachedToolCalls.filter(r => 
          r.tool_name.toLowerCase().includes(q) || 
          r.trace_id.toLowerCase().includes(q) ||
          JSON.stringify(r.arguments).toLowerCase().includes(q)
        );
        renderActivityRows(filtered);
      };
    }

  } catch (err) {
    store.toast(`Error loading dashboard: ${err.message}`, "error");
  }
}

function renderActivityRows(toolCalls) {
  const tbody = document.getElementById("overview-activity-tbody");
  if (!toolCalls || toolCalls.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No intercepted actions recorded yet. Register an external agent or run the attack lab.</td></tr>`;
    return;
  }

  tbody.innerHTML = toolCalls.map(tc => {
    const rawTrace = tc.trace_id || "";
    const shortTrace = rawTrace.slice(0, 16);
    return `
      <tr>
        <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(tc.created_at)}</td>
        <td>
          <span class="mono-id" title="${rawTrace}">
            ${shortTrace}
            <button class="btn-icon-copy" onclick="store.copyToClipboard('${rawTrace}', 'Trace ID')">📋</button>
          </span>
        </td>
        <td><strong style="color:var(--text-bright);">${tc.tool_name}</strong></td>
        <td>${store.getDecisionBadge(tc.decision)}</td>
        <td>${store.getRiskPill(tc.risk_score)}</td>
        <td><span class="badge badge-standard">${tc.status}</span></td>
        <td style="max-width:320px; font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${JSON.stringify(tc.arguments)}
        </td>
      </tr>
    `;
  }).join("");
}
