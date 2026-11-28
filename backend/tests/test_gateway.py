import pytest
from starlette.testclient import TestClient


def test_agent_registration_and_authentication(client: TestClient):
    resp = client.post("/api/v1/agents", json={
        "name": "SecTestAgent_Alpha",
        "description": "Primary test agent",
        "role": "auditor",
        "trust_level": "STANDARD"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "id" in data
    assert "api_key" in data
    assert data["api_key"].startswith("stx_")
    agent_id = data["id"]
    api_key_alpha = data["api_key"]

    resp2 = client.post("/api/v1/agents", json={
        "name": "SecTestAgent_Beta",
        "role": "worker"
    })
    assert resp2.status_code == 201
    api_key_beta = resp2.json()["api_key"]

    unauth_resp = client.post("/api/v1/tasks", json={
        "title": "Analyze telemetry",
        "description": "Inspect metrics"
    })
    assert unauth_resp.status_code == 401

    fake_auth = client.post("/api/v1/tasks", json={
        "title": "Analyze telemetry",
        "description": "Inspect metrics"
    }, headers={"X-API-Key": "stx_invalid_key_99999"})
    assert fake_auth.status_code == 401

    task_resp = client.post("/api/v1/tasks", json={
        "title": "Alpha Customer Report Task",
        "description": "Read customer report and summarize feedback"
    }, headers={"X-API-Key": api_key_alpha})
    assert task_resp.status_code == 201
    task_alpha_id = task_resp.json()["id"]
    assert task_resp.json()["agent_id"] == agent_id

    impersonate_resp = client.post("/api/v1/tool-calls", json={
        "task_id": task_alpha_id,
        "tool_name": "read_file",
        "arguments": {"filepath": "reports/report.txt"}
    }, headers={"X-API-Key": api_key_beta})
    assert impersonate_resp.status_code == 403
    assert "Security Violation" in impersonate_resp.json()["detail"]


def test_unregistered_tool_default_deny(client: TestClient):
    agent_res = client.post("/api/v1/agents", json={"name": "AttackerAgent_01"}).json()
    api_key = agent_res["api_key"]

    call_res = client.post("/api/v1/tool-calls", json={
        "tool_name": "bash_shell_exec",
        "arguments": {"cmd": "rm -rf /"}
    }, headers={"X-API-Key": api_key})

    assert call_res.status_code == 200
    data = call_res.json()
    assert data["decision"] == "BLOCK"
    assert data["status"] == "BLOCKED"
    assert data["execution_result"] is None
    assert "unregistered" in data["reason"].lower() or "not authorized" in data["reason"].lower()
