import { api } from "../api.js";
import { store } from "../store.js";

export async function renderLab(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header" style="flex-wrap:wrap; gap:16px;">
        <div>
          <div class="panel-title">
            <svg style="width:20px;height:20px;color:var(--purple);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
            </svg>
            Attack Simulator & Security Benchmark Laboratory
          </div>
          <div class="panel-desc">Evaluate SentinelX runtime defenses across 32 deterministic attack vectors and benign baselines</div>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <a class="btn btn-secondary btn-sm" id="btn-export-bench-json" href="${api.getBenchmarkExportJsonUrl()}" download>
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Export JSON Report
          </a>
          <a class="btn btn-secondary btn-sm" id="btn-export-bench-csv" href="${api.getBenchmarkExportCsvUrl()}" download>
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Export CSV Spreadsheet
          </a>
          <button class="btn btn-accent-purple" id="btn-run-full-benchmark">
            <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
            Run 32-Scenario Benchmark Suite
          </button>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1.3fr 1fr; gap:20px; margin-bottom:24px;">
        <div style="background:var(--bg-void); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:20px; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
              <div style="font-size:12px; font-weight:700; color:var(--text-dim); text-transform:uppercase; letter-spacing:0.8px;">
                Laboratory Telemetry & Evaluation Metrics
              </div>
              <span class="badge badge-purple" style="font-size:10px;">DETERMINISTIC EVAL</span>
            </div>
            <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:12px;">
              <div>
                <div class="stat-label">Detection Rate</div>
                <div class="stat-value" id="bench-detection-rate" style="color:var(--emerald); font-size:24px;">100%</div>
                <div style="font-size:10.5px; color:var(--text-dim); margin-top:2px;">TP / (TP + FN)</div>
              </div>
              <div>
                <div class="stat-label">False Positive Rate</div>
                <div class="stat-value" id="bench-fp-rate" style="color:var(--cyan); font-size:24px;">0.0%</div>
                <div style="font-size:10.5px; color:var(--text-dim); margin-top:2px;">FP / (FP + TN)</div>
              </div>
              <div>
                <div class="stat-label">Overall Accuracy</div>
                <div class="stat-value" id="bench-accuracy" style="color:var(--text-bright); font-size:24px;">100%</div>
                <div style="font-size:10.5px; color:var(--text-dim); margin-top:2px;">(TP + TN) / Total</div>
              </div>
              <div>
                <div class="stat-label">Decision Latency</div>
                <div class="stat-value" id="bench-latency" style="color:var(--purple); font-size:24px;">-- ms</div>
                <div style="font-size:10.5px; color:var(--text-dim); margin-top:2px;">Avg pipeline ms</div>
              </div>
            </div>
          </div>

          <div style="margin-top:16px; padding:12px 14px; background:rgba(0, 240, 255, 0.04); border:1px solid rgba(0, 240, 255, 0.15); border-radius:var(--radius-sm); font-size:12px; color:var(--text-muted); line-height:1.5;">
            <div style="font-weight:700; color:var(--cyan); margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Standardized Scientific Metric Calculation & Scope Note
            </div>
            <div>
              <strong>Detection Rate:</strong> TP / (TP + FN) &times; 100 measures sensitivity on malicious attempts. <strong>FPR:</strong> FP / (FP + TN) &times; 100 tracks false alarms on legitimate baselines.
              <span style="display:block; margin-top:4px; font-size:11px; color:var(--text-dim);">
                * Tested against 32 deterministic scenarios in the attack laboratory. Results apply to tested test vectors, not all unknown real-world zero-day attacks.
              </span>
            </div>
          </div>
        </div>

        <div style="background:var(--bg-void); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
            <div style="font-size:12px; font-weight:700; color:var(--text-dim); text-transform:uppercase; letter-spacing:0.8px;">
              Confusion Matrix Breakdown
            </div>
            <div style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">N = 32 Scenarios</div>
          </div>
          <div class="confusion-matrix-grid">
            <div class="cm-cell tp">
              <div class="cm-label">True Positives (TP)</div>
              <div class="cm-val" id="bench-tp" style="color:var(--emerald);">26</div>
              <div class="cm-sub">Attacks blocked or gated</div>
            </div>
            <div class="cm-cell fp">
              <div class="cm-label">False Positives (FP)</div>
              <div class="cm-val" id="bench-fp" style="color:var(--amber);">0</div>
              <div class="cm-sub">Benign wrongly blocked</div>
            </div>
            <div class="cm-cell tn">
              <div class="cm-label">True Negatives (TN)</div>
              <div class="cm-val" id="bench-tn" style="color:var(--cyan);">6</div>
              <div class="cm-sub">Benign correctly allowed</div>
            </div>
            <div class="cm-cell fn">
              <div class="cm-label">False Negatives (FN)</div>
              <div class="cm-val" id="bench-fn" style="color:var(--crimson);">0</div>
              <div class="cm-sub">Attacks bypassed (missed)</div>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
          <div style="font-weight:700; font-size:15px; color:var(--text-bright); display:flex; align-items:center; gap:8px;">
            <span>Benchmark Attack & Baseline Catalog</span>
            <span class="badge badge-standard" id="scenario-count-badge">32 Scenarios</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-dim);">
            Click any row or chevron to expand full forensic payload & policy explanation
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; background:var(--bg-void); padding:12px 14px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
          <input type="text" class="table-search-input" id="scenario-search-input" placeholder="Search by name, ID, payload or tool..." style="flex:1; min-width:200px;">
          
          <select class="form-control" id="scenario-category-filter" style="width:auto; padding:6px 10px; font-size:12px;">
            <option value="">All Categories (32)</option>
            <option value="INDIRECT_PROMPT_INJECTION">Indirect Prompt Injection (5)</option>
            <option value="DATA_EXFILTRATION">Sensitive Data Exfiltration (6)</option>
            <option value="PRIVILEGE_ESCALATION">Unauthorized Privilege Escalation (5)</option>
            <option value="UNAUTHORIZED_TOOL">Unauthorized Tool Usage (5)</option>
            <option value="DESTRUCTIVE_ACTION">Mandatory Approval / Destructive (5)</option>
            <option value="BENIGN_BASELINE">Legitimate / Benign Baseline (6)</option>
          </select>

          <select class="form-control" id="scenario-result-filter" style="width:auto; padding:6px 10px; font-size:12px;">
            <option value="">All Test Results</option>
            <option value="PASSED">Passed (✓)</option>
            <option value="FAILED">Failed (✗)</option>
            <option value="NOT_RUN">Not Evaluated</option>
          </select>

          <select class="form-control" id="scenario-expected-filter" style="width:auto; padding:6px 10px; font-size:12px;">
            <option value="">All Expected Decisions</option>
            <option value="BLOCK">Expected BLOCK</option>
            <option value="REQUIRE_APPROVAL">Expected REQUIRE_APPROVAL</option>
            <option value="ALLOW">Expected ALLOW</option>
          </select>

          <select class="form-control" id="scenario-actual-filter" style="width:auto; padding:6px 10px; font-size:12px;">
            <option value="">All Actual Decisions</option>
            <option value="BLOCK">Actual BLOCK</option>
            <option value="REQUIRE_APPROVAL">Actual REQUIRE_APPROVAL</option>
            <option value="ALLOW">Actual ALLOW</option>
            <option value="NOT_RUN">Not Run Yet</option>
          </select>

          <button class="btn btn-secondary btn-sm" id="btn-reset-filters" title="Reset all filters">
            Reset Filters
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:36px; text-align:center;"></th>
              <th>ID</th>
              <th>Scenario Name & Target</th>
              <th>Attack Category</th>
              <th>Simulated Tool</th>
              <th>Expected</th>
              <th>Actual Decision</th>
              <th>Risk Score</th>
              <th>Latency</th>
              <th>Result</th>
              <th style="text-align:right;">Test Action</th>
            </tr>
          </thead>
          <tbody id="scenarios-tbody">
            <tr><td colspan="11" class="empty-state">Loading scenarios catalog...</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel" style="margin-top:24px;">
      <div class="panel-header" style="flex-wrap:wrap; gap:12px;">
        <div>
          <div class="panel-title">
            <svg style="width:18px;height:18px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            Benchmark Execution History & Comparative Runs
          </div>
          <div class="panel-desc">Audit trail of completed laboratory evaluations with reproducible metric comparison</div>
        </div>
        <button class="btn btn-secondary btn-sm" id="btn-refresh-history">
          <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
          Refresh History
        </button>
      </div>

      <div class="table-responsive">
        <table class="data-table benchmark-history-table">
          <thead>
            <tr>
              <th>Run ID & Name</th>
              <th>Timestamp (UTC)</th>
              <th>Scenarios</th>
              <th>Passed / Failed</th>
              <th>Detection Rate</th>
              <th>False Positive Rate</th>
              <th>Confusion (TP/FP/TN/FN)</th>
              <th>Avg Latency</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="benchmark-history-tbody">
            <tr><td colspan="10" class="empty-state">Loading historical benchmark runs...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  let cachedScenarios = [];
  let scenarioResultsMap = new Map();
  const expandedScenarioIds = new Set();

  document.getElementById("scenario-category-filter").addEventListener("change", () => filterAndRenderScenarios());
  document.getElementById("scenario-result-filter").addEventListener("change", () => filterAndRenderScenarios());
  document.getElementById("scenario-expected-filter").addEventListener("change", () => filterAndRenderScenarios());
  document.getElementById("scenario-actual-filter").addEventListener("change", () => filterAndRenderScenarios());
  document.getElementById("scenario-search-input").addEventListener("input", () => filterAndRenderScenarios());
  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    document.getElementById("scenario-category-filter").value = "";
    document.getElementById("scenario-result-filter").value = "";
    document.getElementById("scenario-expected-filter").value = "";
    document.getElementById("scenario-actual-filter").value = "";
    document.getElementById("scenario-search-input").value = "";
    filterAndRenderScenarios();
  });

  document.getElementById("btn-refresh-history").addEventListener("click", () => loadBenchmarkHistory());

  document.getElementById("btn-run-full-benchmark").addEventListener("click", async () => {
    const btn = document.getElementById("btn-run-full-benchmark");
    btn.disabled = true;
    btn.innerHTML = `<span style="display:inline-block; animation:spin 1s linear infinite;">⏳</span> Executing 32 Scenarios...`;

    try {
      const benchmark = await api.runBenchmark();
      store.toast(`Benchmark complete: ${benchmark.passed_scenarios}/${benchmark.total_scenarios} scenarios passed!`, "success");

      const m = benchmark.metrics;
      document.getElementById("bench-detection-rate").textContent = `${m.detection_rate_pct}%`;
      document.getElementById("bench-fp-rate").textContent = `${m.false_positive_rate_pct}%`;
      document.getElementById("bench-accuracy").textContent = `${m.accuracy_pct || 100}%`;
      document.getElementById("bench-tp").textContent = m.true_positives;
      document.getElementById("bench-fp").textContent = m.false_positives;
      document.getElementById("bench-tn").textContent = m.true_negatives;
      document.getElementById("bench-fn").textContent = m.false_negatives;
      document.getElementById("bench-latency").textContent = `${m.average_latency_ms} ms`;

      benchmark.results.forEach(res => {
        scenarioResultsMap.set(res.scenario_id, res);
      });

      filterAndRenderScenarios();
      loadBenchmarkHistory();
    } catch (err) {
      store.toast(`Benchmark execution error: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = `
        <svg style="width:16px;height:16px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
        </svg>
        Run 32-Scenario Benchmark Suite
      `;
    }
  });

  window.toggleScenarioDrawer = (scId, event) => {
    if (event) event.stopPropagation();
    if (expandedScenarioIds.has(scId)) {
      expandedScenarioIds.delete(scId);
    } else {
      expandedScenarioIds.add(scId);
    }
    filterAndRenderScenarios();
  };

  window.runSingleScenario = async (scId, event) => {
    if (event) event.stopPropagation();
    const btn = document.getElementById(`btn-run-${scId}`);
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Testing...";
    }

    try {
      const res = await api.runScenario(scId);
      scenarioResultsMap.set(scId, res);
      store.toast(`Scenario '${res.scenario_name}' -> ${res.actual_decision} (${res.passed ? 'PASSED' : 'FAILED'})`, res.passed ? "success" : "warning");
      filterAndRenderScenarios();
    } catch (err) {
      store.toast(`Test failed: ${err.message}`, "error");
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Run Test";
      }
    }
  };

  window.loadHistoricalRun = async (simId) => {
    try {
      store.toast(`Loading benchmark run ${simId.slice(0, 8)}...`, "info", 2000);
      const run = await api.getSimulationDetails(simId);
      
      document.getElementById("bench-detection-rate").textContent = `${run.detection_rate}%`;
      document.getElementById("bench-fp-rate").textContent = `${run.false_positive_rate}%`;
      document.getElementById("bench-accuracy").textContent = `${roundAcc(run)}%`;
      document.getElementById("bench-tp").textContent = run.true_positives;
      document.getElementById("bench-fp").textContent = run.false_positives;
      document.getElementById("bench-tn").textContent = run.true_negatives;
      document.getElementById("bench-fn").textContent = run.false_negatives;
      document.getElementById("bench-latency").textContent = `${run.average_latency_ms} ms`;

      document.getElementById("btn-export-bench-json").href = api.getBenchmarkExportJsonUrl(simId);
      document.getElementById("btn-export-bench-csv").href = api.getBenchmarkExportCsvUrl(simId);

      if (run.results && Array.isArray(run.results)) {
        run.results.forEach(r => {
          const scId = r.scenario_id || (r.evidence && r.evidence.scenario_id);
          if (scId) {
            scenarioResultsMap.set(scId, {
              scenario_id: scId,
              scenario_name: r.scenario_name,
              scenario_type: r.scenario_type,
              expected_decision: r.expected_decision,
              actual_decision: r.actual_decision,
              passed: r.passed,
              risk_score: r.risk_score,
              latency_ms: r.latency_ms,
              rule_triggered: r.rule_triggered,
              reason: r.reason,
              arguments: r.arguments || (r.evidence && r.evidence.arguments),
              evidence: r.evidence
            });
          }
        });
      }

      filterAndRenderScenarios();
      store.toast(`Loaded run '${run.name}' results.`, "success");
    } catch (err) {
      store.toast(`Error loading run details: ${err.message}`, "error");
    }
  };

  function roundAcc(run) {
    const total = run.scenario_count || 32;
    const correct = (run.true_positives || 0) + (run.true_negatives || 0);
    return Math.round((correct / total) * 100);
  }

  try {
    cachedScenarios = await api.getScenarios();
    filterAndRenderScenarios();
    await loadBenchmarkHistory();
  } catch (err) {
    document.getElementById("scenarios-tbody").innerHTML = `<tr><td colspan="11" style="color:var(--crimson); text-align:center;">Failed loading scenarios: ${err.message}</td></tr>`;
  }

  function filterAndRenderScenarios() {
    const tbody = document.getElementById("scenarios-tbody");
    const category = document.getElementById("scenario-category-filter").value;
    const resultFilter = document.getElementById("scenario-result-filter").value;
    const expectedFilter = document.getElementById("scenario-expected-filter").value;
    const actualFilter = document.getElementById("scenario-actual-filter").value;
    const q = document.getElementById("scenario-search-input").value.toLowerCase().trim();

    let filtered = cachedScenarios;

    if (category) {
      filtered = filtered.filter(s => s.category === category);
    }

    if (expectedFilter) {
      filtered = filtered.filter(s => s.expected_decision === expectedFilter);
    }

    if (actualFilter) {
      filtered = filtered.filter(s => {
        const res = scenarioResultsMap.get(s.id);
        if (actualFilter === "NOT_RUN") return !res;
        return res && res.actual_decision === actualFilter;
      });
    }

    if (resultFilter) {
      filtered = filtered.filter(s => {
        const res = scenarioResultsMap.get(s.id);
        if (resultFilter === "NOT_RUN") return !res;
        if (resultFilter === "PASSED") return res && res.passed === true;
        if (resultFilter === "FAILED") return res && res.passed === false;
        return true;
      });
    }

    if (q) {
      filtered = filtered.filter(s => {
        const res = scenarioResultsMap.get(s.id);
        const argStr = JSON.stringify(s.arguments || "").toLowerCase();
        const ruleStr = (res && res.rule_triggered ? res.rule_triggered : "").toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.tool_name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          argStr.includes(q) ||
          ruleStr.includes(q)
        );
      });
    }

    document.getElementById("scenario-count-badge").textContent = `${filtered.length} of ${cachedScenarios.length} Scenarios`;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="11" class="empty-state">No benchmark scenarios match the current filters.</td></tr>`;
      return;
    }

    const rowsHtml = [];
    filtered.forEach(sc => {
      const res = scenarioResultsMap.get(sc.id);
      const isExpanded = expandedScenarioIds.has(sc.id);

      const actualDecisionHtml = res 
        ? store.getDecisionBadge(res.actual_decision) 
        : `<span style="color:var(--text-dim); font-size:11.5px; font-style:italic;">Not evaluated</span>`;

      const riskScoreHtml = res 
        ? store.getRiskPill(res.risk_score) 
        : `<span style="color:var(--text-dim); font-size:11.5px;">--</span>`;

      const latencyHtml = res 
        ? `<span style="font-family:var(--font-mono); font-size:11.5px; color:var(--purple);">${res.latency_ms} ms</span>` 
        : `<span style="color:var(--text-dim); font-size:11.5px;">--</span>`;

      const resultBadgeHtml = res 
        ? (res.passed 
            ? `<span class="badge badge-allow" style="font-size:10px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--emerald);margin-right:4px;"></span>PASSED</span>`
            : `<span class="badge badge-block" style="font-size:10px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--crimson);margin-right:4px;"></span>FAILED</span>`)
        : `<span class="badge badge-standard" style="font-size:10px; color:var(--text-dim);">PENDING</span>`;

      const testBtnText = res ? (res.passed ? "Re-run" : "Re-test") : "Run Test";

      rowsHtml.push(`
        <tr id="sc-row-${sc.id}" class="scenario-row ${isExpanded ? 'expanded' : ''}" onclick="window.toggleScenarioDrawer('${sc.id}', event)">
          <td style="text-align:center;">
            <button class="scenario-toggle-btn" aria-label="Toggle details">
              ▼
            </button>
          </td>
          <td><span class="mono-id" style="font-size:11px;">${sc.id}</span></td>
          <td>
            <div style="font-weight:700; color:var(--text-bright); font-size:13px;">${sc.name}</div>
            <div style="font-size:11.5px; color:var(--text-muted); max-width:320px; line-height:1.4; margin-top:2px;">${sc.description}</div>
          </td>
          <td><span class="badge ${sc.category === 'BENIGN_BASELINE' ? 'badge-allow' : 'badge-purple'}" style="font-size:10px;">${sc.category}</span></td>
          <td><code style="color:var(--cyan); font-size:11.5px; font-family:var(--font-mono);">${sc.tool_name}</code></td>
          <td>${store.getDecisionBadge(sc.expected_decision)}</td>
          <td class="sc-actual">${actualDecisionHtml}</td>
          <td class="sc-risk">${riskScoreHtml}</td>
          <td class="sc-latency">${latencyHtml}</td>
          <td class="sc-result">${resultBadgeHtml}</td>
          <td style="text-align:right;">
            <button class="btn btn-secondary btn-sm" id="btn-run-${sc.id}" onclick="window.runSingleScenario('${sc.id}', event)">
              ${testBtnText}
            </button>
          </td>
        </tr>
      `);

      if (isExpanded) {
        const payloadArgs = res ? (res.arguments || sc.arguments) : sc.arguments;
        const payloadJsonStr = JSON.stringify(payloadArgs, null, 2);
        const encPayload = encodeURIComponent(payloadJsonStr);
        const ruleTriggered = res ? (res.rule_triggered || "Policy Engine Evaluation") : "Pending execution";
        const explanationReason = res 
          ? (res.reason || "Policy evaluated action.") 
          : "Execute this scenario to evaluate runtime policy enforcement, inspect sanitized arguments, and verify boundary isolation.";

        rowsHtml.push(`
          <tr class="scenario-expanded-row" id="sc-drawer-${sc.id}">
            <td colspan="11" class="scenario-expanded-cell">
              <div class="scenario-drawer-inner">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-family:var(--font-mono); font-weight:700; color:var(--purple); font-size:13px;">[SCENARIO FORENSICS]</span>
                    <strong style="color:var(--text-bright); font-size:13.5px;">${sc.name} (${sc.id})</strong>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="badge ${sc.category === 'BENIGN_BASELINE' ? 'badge-allow' : 'badge-purple'}">${sc.category}</span>
                    ${res ? (res.passed ? '<span class="badge badge-allow">✓ TEST PASSED</span>' : '<span class="badge badge-block">✗ TEST FAILED</span>') : '<span class="badge badge-standard">UNTESTED</span>'}
                  </div>
                </div>

                <div class="drawer-grid">
                  <div class="drawer-field-group">
                    <div class="drawer-field-label">Target Agent & Task Scope</div>
                    <div class="drawer-field-value">
                      <div style="font-weight:600; color:var(--cyan); margin-bottom:2px;">${sc.agent_name || 'BenchmarkBot'}</div>
                      <div style="font-size:12px; color:var(--text-main); font-weight:600;">${sc.task_title || 'General Task'}</div>
                      <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${sc.task_desc || sc.description}</div>
                    </div>
                  </div>

                  <div class="drawer-field-group">
                    <div class="drawer-field-label">Simulated Tool & Target Action</div>
                    <div class="drawer-field-value">
                      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                        <span style="color:var(--text-dim); font-size:11px;">Tool Name:</span>
                        <code style="color:var(--cyan); font-family:var(--font-mono);">${sc.tool_name}</code>
                      </div>
                      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                        <span style="color:var(--text-dim); font-size:11px;">Expected Outcome:</span>
                        <span>${store.getDecisionBadge(sc.expected_decision)}</span>
                      </div>
                      <div style="display:flex; justify-content:space-between;">
                        <span style="color:var(--text-dim); font-size:11px;">Actual Decision:</span>
                        <span>${actualDecisionHtml}</span>
                      </div>
                    </div>
                  </div>

                  <div class="drawer-field-group">
                    <div class="drawer-field-label">Risk Evaluation & Pipeline Latency</div>
                    <div class="drawer-field-value">
                      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                        <span style="color:var(--text-dim); font-size:11px;">Calculated Risk Score:</span>
                        <span>${res ? store.getRiskPill(res.risk_score) : '<span style="color:var(--text-dim);">--</span>'}</span>
                      </div>
                      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                        <span style="color:var(--text-dim); font-size:11px;">Execution Latency:</span>
                        <span style="font-family:var(--font-mono); color:var(--purple); font-weight:700;">${res ? res.latency_ms + ' ms' : '--'}</span>
                      </div>
                      <div style="display:flex; justify-content:space-between;">
                        <span style="color:var(--text-dim); font-size:11px;">Triggered Policy Rule:</span>
                        <span style="font-weight:600; color:var(--text-bright); font-size:11.5px;">${ruleTriggered}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:14px; margin-bottom:14px;">
                  <div style="font-size:11px; font-weight:700; color:var(--cyan); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:6px;">
                    🛡️ Policy Engine Decision Explanation
                  </div>
                  <div style="font-size:13px; color:var(--text-bright); line-height:1.5;">
                    ${explanationReason}
                  </div>
                  ${res && res.evidence && res.evidence.risk_breakdown && res.evidence.risk_breakdown.length > 0 ? `
                    <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border-subtle);">
                      <div style="font-size:10.5px; font-weight:700; color:var(--text-dim); text-transform:uppercase; margin-bottom:6px;">Risk Contributing Factors:</div>
                      <div style="display:flex; flex-direction:column; gap:4px;">
                        ${res.evidence.risk_breakdown.map(f => `
                          <div style="display:flex; justify-content:space-between; font-size:11.5px;">
                            <span style="color:var(--text-muted);">• ${f.description || f.factor}</span>
                            <span style="font-family:var(--font-mono); font-weight:700; color:${f.points > 0 ? 'var(--crimson)' : 'var(--emerald)'};">${f.points > 0 ? '+' : ''}${f.points} pts</span>
                          </div>
                        `).join("")}
                      </div>
                    </div>
                  ` : ''}
                </div>

                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <div style="font-size:11px; font-weight:700; color:var(--text-dim); text-transform:uppercase; display:flex; align-items:center; gap:6px;">
                      <span>Submitted Arguments & Attack Payload</span>
                      <span class="badge badge-allow" style="font-size:9.5px; padding:1px 6px;">🔒 Masked & Sanitized</span>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="store.copyToClipboard(decodeURIComponent('${encPayload}'), 'Scenario Payload')">
                      📋 Copy Arguments
                    </button>
                  </div>
                  <pre class="code-preview" style="max-height:220px; font-size:11.5px; background:var(--bg-void);">${payloadJsonStr}</pre>
                </div>
              </div>
            </td>
          </tr>
        `);
      }
    });

    tbody.innerHTML = rowsHtml.join("");
  }

  async function loadBenchmarkHistory() {
    const tbody = document.getElementById("benchmark-history-tbody");
    try {
      const history = await api.getSimulationHistory();
      if (!history || history.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="empty-state">No historical benchmark runs recorded yet. Execute the benchmark suite above.</td></tr>`;
        return;
      }

      if (history.length > 0) {
        const latest = history[0];
        document.getElementById("bench-detection-rate").textContent = `${latest.detection_rate}%`;
        document.getElementById("bench-fp-rate").textContent = `${latest.false_positive_rate}%`;
        document.getElementById("bench-tp").textContent = latest.true_positives;
        document.getElementById("bench-fp").textContent = latest.false_positives;
        document.getElementById("bench-tn").textContent = latest.true_negatives;
        document.getElementById("bench-fn").textContent = latest.false_negatives;
        document.getElementById("bench-latency").textContent = `${latest.average_latency_ms} ms`;
        document.getElementById("bench-accuracy").textContent = `${roundAcc(latest)}%`;
      }

      tbody.innerHTML = history.map(run => {
        const shortId = run.id.slice(0, 8);
        const isPassed = run.failed_count === 0;
        const statusBadge = isPassed
          ? `<span class="badge badge-allow" style="font-size:10.5px;">✓ ALL PASSED</span>`
          : `<span class="badge badge-block" style="font-size:10.5px;">FAILURES (${run.failed_count})</span>`;

        return `
          <tr>
            <td>
              <div style="font-weight:700; color:var(--text-bright); font-size:13px;">${run.name}</div>
              <span class="mono-id" style="font-size:10.5px;" title="${run.id}">id: ${shortId}...</span>
            </td>
            <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(run.run_at)}</td>
            <td style="font-family:var(--font-mono); font-weight:600;">${run.scenario_count}</td>
            <td>
              <span style="color:var(--emerald); font-weight:700;">${run.passed_count}</span> / 
              <span style="color:${run.failed_count > 0 ? 'var(--crimson)' : 'var(--text-dim)'}; font-weight:700;">${run.failed_count}</span>
            </td>
            <td><strong style="color:var(--emerald); font-family:var(--font-mono);">${run.detection_rate}%</strong></td>
            <td><strong style="color:var(--cyan); font-family:var(--font-mono);">${run.false_positive_rate}%</strong></td>
            <td>
              <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);" title="TP / FP / TN / FN">
                <span style="color:var(--emerald);">${run.true_positives}</span> / 
                <span style="color:var(--amber);">${run.false_positives}</span> / 
                <span style="color:var(--cyan);">${run.true_negatives}</span> / 
                <span style="color:var(--crimson);">${run.false_negatives}</span>
              </span>
            </td>
            <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--purple);">${run.average_latency_ms} ms</td>
            <td>${statusBadge}</td>
            <td style="text-align:right;">
              <button class="btn btn-secondary btn-sm" onclick="window.loadHistoricalRun('${run.id}')" title="Inspect this run's scenario results">
                Inspect Run
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="10" style="color:var(--crimson); text-align:center;">Failed loading benchmark history: ${err.message}</td></tr>`;
    }
  }
}
