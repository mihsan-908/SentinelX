/**
 * SentinelX API Client
 * Dedicated Fetch API communication layer.
 */
const API_BASE = "/api/v1";

class ApiClient {
  async request(endpoint, options = {}) {
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, config);
      if (!response.ok) {
        let errDetail = "API Error";
        try {
          const errData = await response.json();
          errDetail = errData.detail || JSON.stringify(errData);
        } catch (_) {
          errDetail = await response.text();
        }
        throw new Error(errDetail || `HTTP ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      console.error(`API [${endpoint}] failed:`, err);
      throw err;
    }
  }

  getStats() { return this.request("/dashboard/stats"); }
  getRiskDistribution() { return this.request("/dashboard/risk-distribution"); }
  getThreatCategories() { return this.request("/dashboard/threat-categories"); }

  getAgents() { return this.request("/agents"); }
  getAgent(id) { return this.request(`/agents/${id}`); }
  registerAgent(data) {
    return this.request("/agents", {
      method: "POST",
      body: JSON.stringify(data)
    });
  }

  getTasks(agentId = null) {
    const query = agentId ? `?agent_id=${agentId}` : "";
    return this.request(`/tasks${query}`);
  }

  getToolCalls(agentId = null, limit = 50) {
    const params = new URLSearchParams();
    if (agentId) params.append("agent_id", agentId);
    if (limit) params.append("limit", limit);
    return this.request(`/tool-calls?${params.toString()}`);
  }

  getEvents(agentId = null, severity = null, decision = null, toolName = null, search = null, limit = 100) {
    const params = new URLSearchParams();
    if (agentId) params.append("agent_id", agentId);
    if (severity) params.append("severity", severity);
    if (decision) params.append("decision", decision);
    if (toolName) params.append("tool_name", toolName);
    if (search) params.append("search", search);
    if (limit) params.append("limit", limit);
    return this.request(`/events?${params.toString()}`);
  }
  getEvent(id) {
    return this.request(`/events/${id}`);
  }

  getApprovals(status = null) {
    const query = status ? `?status_filter=${status}` : "";
    return this.request(`/approvals${query}`);
  }
  approveToolCall(approvalId, reviewer = "security_admin", notes = "") {
    return this.request(`/approvals/${approvalId}/approve`, {
      method: "POST",
      body: JSON.stringify({ decision: "APPROVE", reviewer, notes })
    });
  }
  rejectToolCall(approvalId, reviewer = "security_admin", notes = "") {
    return this.request(`/approvals/${approvalId}/reject`, {
      method: "POST",
      body: JSON.stringify({ decision: "REJECT", reviewer, notes })
    });
  }

  getScenarios() { return this.request("/simulations/scenarios"); }
  runScenario(id) {
    return this.request(`/simulations/run/${id}`, { method: "POST" });
  }
  runBenchmark() {
    return this.request("/simulations/benchmark", { method: "POST" });
  }
  getSimulationHistory() { return this.request("/simulations/history"); }
  getSimulationDetails(id) { return this.request(`/simulations/history/${id}`); }
  getBenchmarkExportJsonUrl(simulationId = null) {
    const query = simulationId ? `?simulation_id=${simulationId}` : "";
    return `${API_BASE}/simulations/export/json${query}`;
  }
  getBenchmarkExportCsvUrl(simulationId = null) {
    const query = simulationId ? `?simulation_id=${simulationId}` : "";
    return `${API_BASE}/simulations/export/csv${query}`;
  }

  getReportSummary(startDate = null, endDate = null) {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    return this.request(`/reports/summary?${params.toString()}`);
  }
  getExportJsonUrl() { return `${API_BASE}/reports/export/json`; }
  getExportCsvUrl() { return `${API_BASE}/reports/export/csv`; }
}

export const api = new ApiClient();
