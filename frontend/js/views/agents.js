import { api } from "../api.js";
import { store } from "../store.js";

export async function renderAgents(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:18px;height:18px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
            </svg>
            Multi-Agent Identity & Governance Registry
          </div>
          <div class="panel-desc">Cryptographically authenticated AI agent identities, trust classifications, and tool access limits</div>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <input type="text" class="table-search-input" id="agent-search-input" placeholder="Search by name or ID...">
          <button class="btn btn-primary" id="btn-open-register-agent">
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Register External Agent
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Agent Identity</th>
              <th>Assigned Role</th>
              <th>Trust Level</th>
              <th>Gateway Status</th>
              <th>Registration Date</th>
              <th>Security Actions</th>
            </tr>
          </thead>
          <tbody id="agents-tbody">
            <tr><td colspan="6" class="empty-state">Loading registered agents...</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="modal-overlay" id="agent-modal">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">
            <svg style="width:20px;height:20px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
            </svg>
            Register External AI Agent
          </div>
          <button class="modal-close" id="btn-close-agent-modal">&times;</button>
        </div>
        <form id="agent-register-form">
          <div class="form-group">
            <label class="form-label">Agent Name (Unique Identifier)</label>
            <input type="text" class="form-control" id="agent-name-input" required placeholder="e.g., FinancialAuditorBot" minlength="2" maxlength="100">
          </div>
          <div class="form-group">
            <label class="form-label">Description / Scope of Work</label>
            <input type="text" class="form-control" id="agent-desc-input" placeholder="e.g., Reviews quarterly invoices and checks ledger totals">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
            <div class="form-group">
              <label class="form-label">Role</label>
              <select class="form-control" id="agent-role-input">
                <option value="assistant">Assistant</option>
                <option value="researcher">Researcher</option>
                <option value="auditor">Auditor</option>
                <option value="engineer">DevOps / Engineer</option>
                <option value="worker">Automated Worker</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Trust Level</label>
              <select class="form-control" id="agent-trust-input">
                <option value="STANDARD">STANDARD (Standard checks)</option>
                <option value="UNTRUSTED">UNTRUSTED (+15 Risk Modifier)</option>
                <option value="PRIVILEGED">PRIVILEGED (-10 Risk Modifier)</option>
              </select>
            </div>
          </div>

          <div id="agent-created-key-box" style="display:none; margin:18px 0; background:rgba(0, 240, 255, 0.06); border:1px solid var(--cyan); padding:18px; border-radius:var(--radius-md); box-shadow:0 0 15px var(--cyan-glow);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <span style="color:var(--cyan); font-weight:700; font-size:12px; font-family:var(--font-mono);">⚠️ CRYPTOGRAPHIC AGENT API KEY (SHOWN ONCE)</span>
              <button type="button" class="btn btn-primary btn-sm" id="btn-copy-new-key">Copy Key</button>
            </div>
            <div class="code-preview" id="agent-key-display" style="user-select:all; font-weight:700; font-size:13px;"></div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:10px;">
              Authenticate this agent in HTTP requests using header: <code>X-API-Key: &lt;key&gt;</code>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:24px;">
            <button type="button" class="btn btn-secondary" id="btn-cancel-agent-modal">Cancel</button>
            <button type="submit" class="btn btn-primary" id="btn-submit-agent">Issue Credential & Register</button>
          </div>
        </form>
      </div>
    </div>

    <div class="modal-overlay" id="agent-profile-modal">
      <div class="modal-card" style="max-width:680px;">
        <div class="modal-header">
          <div class="modal-title" id="profile-modal-title">Agent Policy Profile</div>
          <button class="modal-close" id="btn-close-profile-modal">&times;</button>
        </div>
        <div id="profile-modal-body" style="display:flex; flex-direction:column; gap:16px;"></div>
        <div style="display:flex; justify-content:flex-end; margin-top:20px;">
          <button class="btn btn-secondary" id="btn-dismiss-profile-modal">Close</button>
        </div>
      </div>
    </div>
  `;

  let cachedAgents = [];

  const modal = document.getElementById("agent-modal");
  const openBtn = document.getElementById("btn-open-register-agent");
  const closeBtn = document.getElementById("btn-close-agent-modal");
  const cancelBtn = document.getElementById("btn-cancel-agent-modal");
  const form = document.getElementById("agent-register-form");
  const copyKeyBtn = document.getElementById("btn-copy-new-key");

  openBtn.onclick = () => {
    document.getElementById("agent-created-key-box").style.display = "none";
    document.getElementById("btn-submit-agent").style.display = "inline-flex";
    form.reset();
    modal.classList.add("active");
  };

  const closeModal = () => modal.classList.remove("active");
  closeBtn.onclick = closeModal;
  cancelBtn.onclick = closeModal;

  copyKeyBtn.onclick = () => {
    const key = document.getElementById("agent-key-display").textContent;
    store.copyToClipboard(key, "Agent API Key");
  };

  const profileModal = document.getElementById("agent-profile-modal");
  const closeProfileModal = () => profileModal.classList.remove("active");
  document.getElementById("btn-close-profile-modal").onclick = closeProfileModal;
  document.getElementById("btn-dismiss-profile-modal").onclick = closeProfileModal;

  window.openAgentProfile = async (agentId) => {
    const agent = cachedAgents.find(a => a.id === agentId);
    if (!agent) return;

    document.getElementById("profile-modal-title").innerHTML = `
      <svg style="width:20px;height:20px;color:var(--cyan);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
      </svg>
      Security Profile: ${agent.name}
    `;

    document.getElementById("profile-modal-body").innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; background:var(--bg-void); padding:16px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
        <div>
          <div style="font-size:11px; color:var(--text-dim); text-transform:uppercase;">Identity ID</div>
          <div style="font-family:var(--font-mono); font-size:12px; color:var(--cyan); margin-top:2px;">${agent.id}</div>
        </div>
        <div>
          <div style="font-size:11px; color:var(--text-dim); text-transform:uppercase;">Assigned Role</div>
          <div style="font-weight:600; color:var(--text-bright); margin-top:2px;">${agent.role.toUpperCase()}</div>
        </div>
        <div>
          <div style="font-size:11px; color:var(--text-dim); text-transform:uppercase;">Trust Classification</div>
          <div style="margin-top:2px;">
            <span class="badge ${agent.trust_level === 'PRIVILEGED' ? 'badge-allow' : (agent.trust_level === 'UNTRUSTED' ? 'badge-untrusted' : 'badge-info')}">${agent.trust_level}</span>
          </div>
        </div>
        <div>
          <div style="font-size:11px; color:var(--text-dim); text-transform:uppercase;">Status</div>
          <div style="margin-top:2px;"><span class="badge badge-allow">${agent.status}</span></div>
        </div>
      </div>
      <div>
        <div style="font-size:12px; color:var(--text-muted); font-weight:600; margin-bottom:6px;">Description / Scope</div>
        <div style="font-size:13px; color:var(--text-main); background:var(--bg-void); padding:12px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
          ${agent.description || "No description provided."}
        </div>
      </div>
      <div>
        <div style="font-size:12px; color:var(--text-muted); font-weight:600; margin-bottom:6px;">Enforced Security Constraints</div>
        <div style="display:flex; flex-direction:column; gap:8px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; padding:8px 12px; background:var(--bg-surface); border-radius:var(--radius-xs);">
            <span>Cross-Agent Boundary:</span>
            <strong style="color:var(--emerald);">ISOLATED (Zero Cross-Task Access)</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 12px; background:var(--bg-surface); border-radius:var(--radius-xs);">
            <span>Unregistered Tool Execution:</span>
            <strong style="color:var(--crimson);">AUTOMATIC DENIAL</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:8px 12px; background:var(--bg-surface); border-radius:var(--radius-xs);">
            <span>Secret / Credential Exfiltration:</span>
            <strong style="color:var(--crimson);">AUTOMATIC BLOCK & SANITIZATION</strong>
          </div>
        </div>
      </div>
    `;

    profileModal.classList.add("active");
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById("agent-name-input").value.trim();
    const description = document.getElementById("agent-desc-input").value.trim();
    const role = document.getElementById("agent-role-input").value;
    const trust_level = document.getElementById("agent-trust-input").value;

    try {
      const res = await api.registerAgent({ name, description, role, trust_level });
      document.getElementById("agent-key-display").textContent = res.api_key;
      document.getElementById("agent-created-key-box").style.display = "block";
      document.getElementById("btn-submit-agent").style.display = "none";
      store.toast(`Agent '${res.name}' successfully registered!`, "success");
      loadAgentsTable();
    } catch (err) {
      store.toast(err.message, "error");
    }
  };

  async function loadAgentsTable() {
    const tbody = document.getElementById("agents-tbody");
    try {
      const agents = await api.getAgents();
      cachedAgents = agents || [];
      renderAgentsList(cachedAgents);
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--crimson); text-align:center;">Failed loading agents: ${err.message}</td></tr>`;
    }
  }

  function renderAgentsList(agents) {
    const tbody = document.getElementById("agents-tbody");
    if (!agents || agents.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No agents registered yet. Click 'Register External Agent' to start.</td></tr>`;
      return;
    }

    tbody.innerHTML = agents.map(a => `
      <tr>
        <td>
          <div style="font-weight:700; color:var(--text-bright); font-size:14px;">${a.name}</div>
          <div style="display:flex; align-items:center; gap:6px; margin-top:3px;">
            <span class="mono-id" style="font-size:11px;">
              ${a.id.slice(0, 16)}...
              <button class="btn-icon-copy" onclick="store.copyToClipboard('${a.id}', 'Agent ID')">📋</button>
            </span>
          </div>
        </td>
        <td><span class="badge badge-info">${a.role}</span></td>
        <td>
          <span class="badge ${a.trust_level === 'PRIVILEGED' ? 'badge-allow' : (a.trust_level === 'UNTRUSTED' ? 'badge-untrusted' : 'badge-standard')}">
            ${a.trust_level}
          </span>
        </td>
        <td>
          <span class="badge ${a.status === 'ACTIVE' ? 'badge-allow' : 'badge-danger'}">
            <span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;"></span>
            ${a.status}
          </span>
        </td>
        <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(a.created_at)}</td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="openAgentProfile('${a.id}')">
            View Policy Profile
          </button>
        </td>
      </tr>
    `).join("");
  }

  const searchInput = document.getElementById("agent-search-input");
  if (searchInput) {
    searchInput.oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      const filtered = cachedAgents.filter(a => 
        a.name.toLowerCase().includes(q) || 
        a.id.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
      );
      renderAgentsList(filtered);
    };
  }

  await loadAgentsTable();
}
