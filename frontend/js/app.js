import { store } from "./store.js";
import { wsService } from "./ws.js";
import { api } from "./api.js";

import { renderOverview } from "./views/overview.js";
import { renderAgents } from "./views/agents.js";
import { renderActivity } from "./views/activity.js";
import { renderInvestigation } from "./views/investigation.js";
import { renderApprovals } from "./views/approvals.js";
import { renderLab } from "./views/lab.js";
import { renderReports } from "./views/reports.js";
import { renderSettings } from "./views/settings.js";

const views = {
  overview: { title: "Executive Overview & Global Posture", render: renderOverview },
  agents: { title: "Monitored External Agents", render: renderAgents },
  activity: { title: "Live Gateway Activity Monitor", render: renderActivity },
  investigation: { title: "Threat Investigation & Forensics", render: renderInvestigation },
  approvals: { title: "Human Authorization & Approval Center", render: renderApprovals },
  lab: { title: "Attack Simulator & Testing Laboratory", render: renderLab },
  reports: { title: "Security Reports & Compliance Telemetry", render: renderReports },
  settings: { title: "System Architecture & Integration Reference", render: renderSettings }
};

let currentView = "overview";

function switchView(viewKey) {
  if (!views[viewKey]) return;
  currentView = viewKey;
  store.setState({ activeView: viewKey });

  document.querySelectorAll(".nav-item").forEach(item => {
    if (item.dataset.view === viewKey) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  const titleEl = document.getElementById("page-title");
  if (titleEl) {
    titleEl.textContent = views[viewKey].title;
  }

  const container = document.getElementById("content-container");
  container.innerHTML = `<div style="padding:40px; text-align:center; color:var(--text-muted);">Loading view...</div>`;
  views[viewKey].render(container);
}

async function updateGlobalCounters() {
  try {
    const stats = await api.getStats();
    const badge = document.getElementById("nav-badge-approvals");
    if (badge) {
      badge.textContent = stats.pending_approvals;
      badge.style.display = stats.pending_approvals > 0 ? "inline-block" : "none";
    }
  } catch (_) {}
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      const view = item.dataset.view;
      if (view) switchView(view);
    });
  });

  wsService.connect();

  wsService.on("threat_alert", (data) => {
    store.toast(`🛡️ THREAT BLOCKED: ${data.agent_name} attempted '${data.tool_name}' (${data.rule})`, "error", 6000);
    updateGlobalCounters();
    if (currentView === "overview" || currentView === "activity" || currentView === "investigation") {
      switchView(currentView);
    }
  });

  wsService.on("approval_created", (data) => {
    store.toast(`⚠️ ACTION HELD FOR APPROVAL: ${data.agent_name} requested '${data.tool_name}'`, "warning", 6000);
    updateGlobalCounters();
    if (currentView === "approvals" || currentView === "overview") {
      switchView(currentView);
    }
  });

  wsService.on("approval_resolved", (data) => {
    store.toast(`Decision recorded: ${data.decision} for approval [${data.approval_id.slice(0, 8)}]`, "info");
    updateGlobalCounters();
    if (currentView === "approvals" || currentView === "overview") {
      switchView(currentView);
    }
  });

  wsService.on("tool_executed", () => {
    updateGlobalCounters();
    if (currentView === "overview" || currentView === "activity") {
      switchView(currentView);
    }
  });

  updateGlobalCounters();
  switchView("overview");
});
