import { api } from "../api.js";
import { store } from "../store.js";

export async function renderApprovals(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">
            <svg style="width:18px;height:18px;color:var(--amber);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
            </svg>
            Human-in-the-Loop Authorization & Approval Escrow
          </div>
          <div class="panel-desc">Gated execution workflow: High-risk agent operations held in escrow pending administrator authorization</div>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <select class="form-control" id="filter-approval-status" style="width:auto; padding:5px 12px; font-size:12px;">
            <option value="">All Statuses</option>
            <option value="PENDING" selected>PENDING ONLY</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="EXPIRED">EXPIRED</option>
          </select>
          <button class="btn btn-secondary btn-sm" id="btn-refresh-approvals">
            <svg style="width:14px;height:14px;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Refresh List
          </button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Approval ID</th>
              <th>Agent Identity</th>
              <th>Tool Operation</th>
              <th>Risk Assessment & Reason</th>
              <th>Status</th>
              <th>Escrow Expiration</th>
              <th>Authorization Actions</th>
            </tr>
          </thead>
          <tbody id="approvals-tbody">
            <tr><td colspan="7" class="empty-state">Loading pending approvals...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("filter-approval-status").addEventListener("change", () => loadApprovalsTable());
  document.getElementById("btn-refresh-approvals").addEventListener("click", () => loadApprovalsTable());

  window.handleApprove = async (approvalId) => {
    if (!confirm("Are you sure you want to AUTHORIZE and EXECUTE this intercepted tool call?")) return;
    try {
      await api.approveToolCall(approvalId);
      store.toast("Action APPROVED and successfully executed in sandbox!", "success");
      await loadApprovalsTable();
    } catch (err) {
      store.toast(`Approval failed: ${err.message}`, "error");
    }
  };

  window.handleReject = async (approvalId) => {
    if (!confirm("Are you sure you want to REJECT and PERMANENTLY BLOCK this operation?")) return;
    try {
      await api.rejectToolCall(approvalId);
      store.toast("Action REJECTED and permanently blocked.", "warning");
      await loadApprovalsTable();
    } catch (err) {
      store.toast(`Rejection failed: ${err.message}`, "error");
    }
  };

  await loadApprovalsTable();
}

async function loadApprovalsTable() {
  const tbody = document.getElementById("approvals-tbody");
  const status = document.getElementById("filter-approval-status").value;

  try {
    const list = await api.getApprovals(status);
    if (!list || list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No approval requests found for filter: ${status || 'ALL'}.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(app => {
      const isPending = app.status === "PENDING";
      const statusBadge = app.status === "APPROVED" ? "badge-allow" : (app.status === "REJECTED" ? "badge-danger" : (app.status === "EXPIRED" ? "badge-standard" : "badge-approval"));
      const shortId = app.id.slice(0, 14);

      return `
        <tr>
          <td>
            <span class="mono-id">
              ${shortId}...
              <button class="btn-icon-copy" onclick="store.copyToClipboard('${app.id}', 'Approval ID')">📋</button>
            </span>
          </td>
          <td>
            <div style="font-weight:700; color:var(--text-bright);">${app.agent_name || 'Agent'}</div>
            <div style="font-size:11px; color:var(--text-dim); font-family:var(--font-mono);">${app.agent_id.slice(0, 12)}...</div>
          </td>
          <td>
            <div style="font-family:var(--font-mono); font-weight:700; color:var(--cyan); font-size:13px;">${app.requested_action.tool_name}</div>
            <div style="max-width:220px; font-size:11.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-top:2px;">
              ${JSON.stringify(app.requested_action.arguments || {})}
            </div>
          </td>
          <td style="max-width:260px; font-size:12.5px; color:var(--text-main); line-height:1.4;">
            ${app.risk_explanation}
          </td>
          <td><span class="badge ${statusBadge}">${app.status}</span></td>
          <td style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">${store.formatDate(app.expires_at)}</td>
          <td>
            ${isPending ? `
              <div style="display:flex; gap:8px;">
                <button class="btn btn-success btn-sm" onclick="handleApprove('${app.id}')">
                  ✓ Approve & Run
                </button>
                <button class="btn btn-danger btn-sm" onclick="handleReject('${app.id}')">
                  ✗ Reject
                </button>
              </div>
            ` : `
              <span style="font-size:12px; color:var(--text-dim);">Decided by ${app.decided_by || 'system'}</span>
            `}
          </td>
        </tr>
      `;
    }).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--crimson); text-align:center;">Failed loading approvals: ${err.message}</td></tr>`;
  }
}
