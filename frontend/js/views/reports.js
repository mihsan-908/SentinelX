import { api } from "../api.js";
import { store } from "../store.js";

export async function renderReports(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:20px;height:20px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Security Telemetry & Compliance Reports
          </div>
          <div class="panel-desc">Auditable performance metrics, detection accuracy verification, and verifiable forensic exports</div>
        </div>
        <div style="display:flex; gap:10px;">
          <a class="btn btn-primary btn-sm" href="${api.getExportJsonUrl()}" download>
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Export JSON Audit
          </a>
          <a class="btn btn-secondary btn-sm" href="${api.getExportCsvUrl()}" download>
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Export CSV Spreadsheet
          </a>
        </div>
      </div>

      <div style="display:flex; gap:16px; align-items:flex-end; margin-bottom:24px; background:var(--bg-void); padding:18px 20px; border-radius:var(--radius-md); border:1px solid var(--border-subtle); flex-wrap:wrap;">
        <div style="flex:1; min-width:180px;">
          <label class="form-label">Start Date</label>
          <input type="date" class="form-control" id="report-start-date">
        </div>
        <div style="flex:1; min-width:180px;">
          <label class="form-label">End Date</label>
          <input type="date" class="form-control" id="report-end-date">
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary" id="btn-preset-all">All Time</button>
          <button class="btn btn-primary" id="btn-apply-report-filter">Apply Filter</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card cyan">
          <div class="stat-header">
            <span class="stat-label">Total Intercepted Actions</span>
            <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--cyan);"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
          <div class="stat-value" id="rep-total-activity">--</div>
          <div class="stat-subtext">Across all active agents</div>
        </div>

        <div class="stat-card emerald">
          <div class="stat-header">
            <span class="stat-label">Allowed Operations</span>
            <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--emerald);"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div class="stat-value" id="rep-allowed">--</div>
          <div class="stat-subtext">Compliant tool executions</div>
        </div>

        <div class="stat-card crimson">
          <div class="stat-header">
            <span class="stat-label">Blocked Attacks</span>
            <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--crimson);"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
          </div>
          <div class="stat-value" id="rep-blocked">--</div>
          <div class="stat-subtext">Violations halted at runtime</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-header">
            <span class="stat-label">Gated Approvals</span>
            <svg class="stat-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="color:var(--amber);"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div class="stat-value" id="rep-approvals">--</div>
          <div class="stat-subtext">State mutation operations</div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:22px; margin-top:24px;">
        <div class="panel" style="margin-bottom:0; background:var(--bg-void);">
          <div class="panel-header">
            <div class="panel-title">
              <svg style="width:18px;height:18px;color:var(--purple);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
              Benchmark Detection Performance
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div style="display:flex; justify-content:space-between; font-size:13.5px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
              <span style="color:var(--text-muted);">Simulations Executed</span>
              <strong id="rep-sims-count" style="font-family:var(--font-mono); color:var(--text-bright);">--</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:13.5px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
              <span style="color:var(--text-muted);">Scenarios Evaluated</span>
              <strong id="rep-scenarios-count" style="font-family:var(--font-mono); color:var(--text-bright);">--</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:13.5px;">
              <span style="color:var(--text-muted);">Benchmark Detection Rate</span>
              <strong id="rep-detection-rate" style="font-family:var(--font-mono); color:var(--emerald); font-size:15px;">--%</strong>
            </div>
          </div>
        </div>

        <div class="panel" style="margin-bottom:0; background:var(--bg-void);">
          <div class="panel-header">
            <div class="panel-title">
              <svg style="width:18px;height:18px;color:var(--crimson);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
              Audit Log Compliance Integrity
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div style="display:flex; justify-content:space-between; font-size:13.5px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
              <span style="color:var(--text-muted);">Recorded Security Events</span>
              <strong id="rep-events-count" style="font-family:var(--font-mono); color:var(--text-bright);">--</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:13.5px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
              <span style="color:var(--text-muted);">Critical Threats Neutralized</span>
              <strong id="rep-critical-count" style="font-family:var(--font-mono); color:var(--crimson); font-size:15px;">--</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:13.5px;">
              <span style="color:var(--text-muted);">High Severity Violations Prevented</span>
              <strong id="rep-high-count" style="font-family:var(--font-mono); color:var(--amber); font-size:15px;">--</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("btn-apply-report-filter").addEventListener("click", () => loadReport());
  document.getElementById("btn-preset-all").addEventListener("click", () => {
    document.getElementById("report-start-date").value = "";
    document.getElementById("report-end-date").value = "";
    loadReport();
  });

  await loadReport();
}

async function loadReport() {
  const start = document.getElementById("report-start-date").value || null;
  const end = document.getElementById("report-end-date").value || null;

  try {
    const summary = await api.getReportSummary(start, end);
    document.getElementById("rep-total-activity").textContent = summary.total_agent_activity;
    document.getElementById("rep-allowed").textContent = summary.allowed_actions;
    document.getElementById("rep-blocked").textContent = summary.blocked_actions;
    document.getElementById("rep-approvals").textContent = summary.require_approval_actions;

    document.getElementById("rep-sims-count").textContent = summary.attack_simulations_executed;
    document.getElementById("rep-scenarios-count").textContent = summary.benchmark_scenarios_evaluated;
    document.getElementById("rep-detection-rate").textContent = `${summary.benchmark_detection_rate}%`;

    document.getElementById("rep-events-count").textContent = summary.security_events_total;
    document.getElementById("rep-critical-count").textContent = summary.critical_threats;
    document.getElementById("rep-high-count").textContent = summary.high_threats;
  } catch (err) {
    store.toast(`Failed loading report: ${err.message}`, "error");
  }
}
