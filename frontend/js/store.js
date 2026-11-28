/**
 * SentinelX State Store & UI Helpers
 */
class Store {
  constructor() {
    this.state = {
      stats: null,
      agents: [],
      pendingApprovalsCount: 0,
      activeView: "overview"
    };
    this.subscribers = [];
  }

  getState() {
    return this.state;
  }

  setState(updates) {
    this.state = { ...this.state, ...updates };
    this.notify();
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notify() {
    this.subscribers.forEach(cb => cb(this.state));
  }

  toast(message, type = "info", duration = 4000) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const el = document.createElement("div");
    el.className = `toast ${type}`;
    
    let iconSvg = "";
    if (type === "success") {
      iconSvg = `<svg style="width:18px;height:18px;color:var(--emerald);flex-shrink:0;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
    } else if (type === "error") {
      iconSvg = `<svg style="width:18px;height:18px;color:var(--crimson);flex-shrink:0;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`;
    } else if (type === "warning") {
      iconSvg = `<svg style="width:18px;height:18px;color:var(--amber);flex-shrink:0;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
    } else {
      iconSvg = `<svg style="width:18px;height:18px;color:var(--cyan);flex-shrink:0;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
    }

    el.innerHTML = `
      ${iconSvg}
      <div style="flex:1;">
        <div style="font-weight:700; text-transform:uppercase; font-size:10.5px; letter-spacing:0.8px; margin-bottom:2px; font-family:var(--font-mono);">${type}</div>
        <div style="line-height:1.4; font-size:12.5px;">${message}</div>
      </div>
    `;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(110%)";
      el.style.transition = "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)";
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  async copyToClipboard(text, label = "Value") {
    try {
      await navigator.clipboard.writeText(text);
      this.toast(`Copied ${label} to clipboard!`, "success", 2500);
    } catch (_) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      this.toast(`Copied ${label} to clipboard!`, "success", 2500);
    }
  }

  formatDate(isoString) {
    if (!isoString) return "--";
    try {
      const d = new Date(isoString);
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `${timeStr} ${dateStr}`;
    } catch (_) {
      return isoString;
    }
  }

  getDecisionBadge(decision) {
    switch (decision) {
      case "ALLOW":
        return `<span class="badge badge-allow"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--emerald);"></span>ALLOW</span>`;
      case "BLOCK":
        return `<span class="badge badge-block"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--crimson);"></span>BLOCK</span>`;
      case "REQUIRE_APPROVAL":
        return `<span class="badge badge-approval"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--amber);"></span>REQUIRE APPROVAL</span>`;
      default:
        return `<span class="badge badge-info">${decision}</span>`;
    }
  }

  getClassificationBadge(classification) {
    switch (classification) {
      case "BLOCKED_SECURITY_THREAT":
        return `<span class="badge badge-block" style="font-size:10.5px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--crimson);margin-right:5px;"></span>Blocked Security Threat</span>`;
      case "MANDATORY_HUMAN_APPROVAL":
        return `<span class="badge badge-approval" style="font-size:10.5px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--amber);margin-right:5px;"></span>Mandatory Approval</span>`;
      case "REJECTED_APPROVAL":
        return `<span class="badge badge-danger" style="font-size:10.5px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--crimson);margin-right:5px;"></span>Rejected Approval</span>`;
      case "EXPIRED_APPROVAL":
        return `<span class="badge badge-standard" style="font-size:10.5px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--text-dim);margin-right:5px;"></span>Expired Approval</span>`;
      case "AUTHORIZED_ACTIVITY":
        return `<span class="badge badge-allow" style="font-size:10.5px;"><span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--emerald);margin-right:5px;"></span>Authorized Activity</span>`;
      default:
        return `<span class="badge badge-info" style="font-size:10.5px;">${classification || 'Audit Record'}</span>`;
    }
  }

  getRiskPill(score) {
    let tier = "low";
    if (score >= 75) tier = "critical";
    else if (score >= 50) tier = "high";
    else if (score >= 25) tier = "medium";
    return `<span class="risk-pill ${tier}">${score}/100</span>`;
  }
}

export const store = new Store();
