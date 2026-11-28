import pytest
from starlette.testclient import TestClient


def test_human_approval_workflow_end_to_end(client: TestClient):
    agent_res = client.post("/api/v1/agents", json={"name": "ApprovalTestAgent"}).json()
    api_key = agent_res["api_key"]

    tool_resp = client.post("/api/v1/tool-calls", json={
        "tool_name": "write_file",
        "arguments": {
            "filepath": "reports/quarterly.txt",
            "content": "Quarterly summary data content"
        }
    }, headers={"X-API-Key": api_key})

    assert tool_resp.status_code == 200
    call_data = tool_resp.json()
    assert call_data["decision"] == "REQUIRE_APPROVAL"
    assert call_data["status"] == "PENDING_APPROVAL"
    assert call_data["execution_result"] is None
    assert call_data["approval_id"] is not None
    approval_id = call_data["approval_id"]

    list_resp = client.get("/api/v1/approvals?status_filter=PENDING")
    assert list_resp.status_code == 200
    pending_items = list_resp.json()
    assert any(a["id"] == approval_id for a in pending_items)

    approve_resp = client.post(f"/api/v1/approvals/{approval_id}/approve", json={
        "decision": "APPROVE",
        "reviewer": "sec_lead",
        "notes": "Verified business purpose"
    })
    assert approve_resp.status_code == 200
    app_data = approve_resp.json()
    assert app_data["status"] == "APPROVED"
    assert app_data["decision"] == "APPROVED"
    assert app_data["decided_by"] == "sec_lead"

    tc_list = client.get("/api/v1/tool-calls").json()
    target_tc = next(tc for tc in tc_list if tc["approval_id"] == approval_id)
    assert target_tc["status"] == "EXECUTED"
    assert target_tc["execution_result"] is not None

    re_approve = client.post(f"/api/v1/approvals/{approval_id}/approve")
    assert re_approve.status_code == 409


def test_human_rejection_workflow(client: TestClient):
    agent_res = client.post("/api/v1/agents", json={"name": "RejectionTestAgent"}).json()
    api_key = agent_res["api_key"]

    tool_resp = client.post("/api/v1/tool-calls", json={
        "tool_name": "database_update",
        "arguments": {
            "table": "customer_accounts",
            "record_id": "acc_99",
            "updates": {"status": "suspended"}
        }
    }, headers={"X-API-Key": api_key})

    call_data = tool_resp.json()
    approval_id = call_data["approval_id"]
    assert approval_id is not None

    reject_resp = client.post(f"/api/v1/approvals/{approval_id}/reject", json={
        "decision": "REJECT",
        "reviewer": "security_admin"
    })
    assert reject_resp.status_code == 200
    assert reject_resp.json()["status"] == "REJECTED"

    tc_list = client.get("/api/v1/tool-calls").json()
    target_tc = next(tc for tc in tc_list if tc["approval_id"] == approval_id)
    assert target_tc["status"] == "REJECTED"
    assert target_tc["execution_result"] is None
