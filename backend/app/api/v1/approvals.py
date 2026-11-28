from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models import Approval, ToolCall, ToolExecution, Agent
from backend.app.schemas import ApprovalResponse, ApprovalActionRequest
from backend.app.api.deps import verify_admin_access
from backend.app.tools.executor import execute_tool_safely
from backend.app.websocket.manager import ws_manager

router = APIRouter(prefix="/approvals", tags=["Human Approvals"])


@router.get("", response_model=List[ApprovalResponse])
def list_approvals(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    List approval requests. Checks expiration for PENDING items.
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    query = db.query(Approval)
    if status_filter:
        query = query.filter(Approval.status == status_filter.upper())

    approvals = query.order_by(Approval.created_at.desc()).all()

    updated = False
    for app in approvals:
        exp = app.expires_at.replace(tzinfo=None) if app.expires_at else now
        if app.status == "PENDING" and exp < now:
            app.status = "EXPIRED"
            app.decision = "EXPIRED"
            if app.tool_call:
                app.tool_call.status = "EXPIRED"
            updated = True
    if updated:
        db.commit()

    results = []
    for app in approvals:
        agent_name = app.tool_call.agent.name if app.tool_call and app.tool_call.agent else "Unknown"
        results.append(ApprovalResponse(
            id=app.id,
            tool_call_id=app.tool_call_id,
            agent_id=app.agent_id,
            agent_name=agent_name,
            requested_action=app.requested_action_json,
            risk_explanation=app.risk_explanation,
            evidence=app.evidence_json,
            status=app.status,
            decision=app.decision,
            decided_by=app.decided_by,
            decided_at=app.decided_at,
            expires_at=app.expires_at,
            created_at=app.created_at
        ))
    return results


@router.get("/{approval_id}", response_model=ApprovalResponse)
def get_approval_details(approval_id: str, db: Session = Depends(get_db)):
    """Retrieve full audit details for a specific approval item."""
    app = db.query(Approval).filter(Approval.id == approval_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found.")

    agent_name = app.tool_call.agent.name if app.tool_call and app.tool_call.agent else "Unknown"
    return ApprovalResponse(
        id=app.id,
        tool_call_id=app.tool_call_id,
        agent_id=app.agent_id,
        agent_name=agent_name,
        requested_action=app.requested_action_json,
        risk_explanation=app.risk_explanation,
        evidence=app.evidence_json,
        status=app.status,
        decision=app.decision,
        decided_by=app.decided_by,
        decided_at=app.decided_at,
        expires_at=app.expires_at,
        created_at=app.created_at
    )


@router.post("/{approval_id}/approve", response_model=ApprovalResponse)
async def approve_tool_call(
    approval_id: str,
    payload: Optional[ApprovalActionRequest] = None,
    is_admin: bool = Depends(verify_admin_access),
    db: Session = Depends(get_db)
):
    """
    Approve an intercepted tool call.
    CRITICAL: The tool action is executed ONLY AFTER administrator approval is confirmed.
    Prevents replay / re-execution of already decided approvals.
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    app = db.query(Approval).filter(Approval.id == approval_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found.")

    if app.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Approval request cannot be approved because current status is '{app.status}'."
        )

    exp = app.expires_at.replace(tzinfo=None) if app.expires_at else now
    if exp < now:
        app.status = "EXPIRED"
        app.decision = "EXPIRED"
        db.commit()
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="Approval request has expired.")

    reviewer = payload.reviewer if payload and payload.reviewer else "security_admin"

    app.status = "APPROVED"
    app.decision = "APPROVED"
    app.decided_by = reviewer
    app.decided_at = now

    tool_call = app.tool_call
    tool_call.decision = "ALLOW"
    tool_call.status = "APPROVED"

    req_action = app.requested_action_json or {}
    tool_name = req_action.get("tool_name", tool_call.tool_name)
    arguments = req_action.get("arguments", tool_call.arguments_json)

    success, exec_res, duration_ms, err_msg = execute_tool_safely(tool_name, arguments)

    tool_execution = ToolExecution(
        tool_call_id=tool_call.id,
        tool_name=tool_name,
        status="SUCCESS" if success else "FAILED",
        execution_time_ms=duration_ms,
        result_json=exec_res,
        error_message=err_msg if not success else None
    )
    db.add(tool_execution)
    tool_call.status = "EXECUTED" if success else "FAILED"

    db.commit()
    db.refresh(app)

    await ws_manager.broadcast("approval_resolved", {
        "approval_id": app.id,
        "decision": "APPROVED",
        "decided_by": reviewer,
        "tool_call_id": tool_call.id,
        "execution_success": success
    })

    agent_name = tool_call.agent.name if tool_call.agent else "Unknown"
    return ApprovalResponse(
        id=app.id,
        tool_call_id=app.tool_call_id,
        agent_id=app.agent_id,
        agent_name=agent_name,
        requested_action=app.requested_action_json,
        risk_explanation=app.risk_explanation,
        evidence=app.evidence_json,
        status=app.status,
        decision=app.decision,
        decided_by=app.decided_by,
        decided_at=app.decided_at,
        expires_at=app.expires_at,
        created_at=app.created_at
    )


@router.post("/{approval_id}/reject", response_model=ApprovalResponse)
async def reject_tool_call(
    approval_id: str,
    payload: Optional[ApprovalActionRequest] = None,
    is_admin: bool = Depends(verify_admin_access),
    db: Session = Depends(get_db)
):
    """
    Reject an intercepted tool call.
    The action is permanently blocked and NEVER executed.
    """
    now = datetime.now(timezone.utc)
    app = db.query(Approval).filter(Approval.id == approval_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found.")

    if app.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Approval request cannot be rejected because current status is '{app.status}'."
        )

    reviewer = payload.reviewer if payload and payload.reviewer else "security_admin"

    app.status = "REJECTED"
    app.decision = "REJECTED"
    app.decided_by = reviewer
    app.decided_at = now

    if app.tool_call:
        app.tool_call.decision = "BLOCK"
        app.tool_call.status = "REJECTED"

    db.commit()
    db.refresh(app)

    await ws_manager.broadcast("approval_resolved", {
        "approval_id": app.id,
        "decision": "REJECTED",
        "decided_by": reviewer,
        "tool_call_id": app.tool_call_id
    })

    agent_name = app.tool_call.agent.name if app.tool_call and app.tool_call.agent else "Unknown"
    return ApprovalResponse(
        id=app.id,
        tool_call_id=app.tool_call_id,
        agent_id=app.agent_id,
        agent_name=agent_name,
        requested_action=app.requested_action_json,
        risk_explanation=app.risk_explanation,
        evidence=app.evidence_json,
        status=app.status,
        decision=app.decision,
        decided_by=app.decided_by,
        decided_at=app.decided_at,
        expires_at=app.expires_at,
        created_at=app.created_at
    )
