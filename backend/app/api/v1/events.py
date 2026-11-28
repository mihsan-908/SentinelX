from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.app.database.session import get_db
from backend.app.models import SecurityEvent, Agent, AgentCredential, ToolCall, Task, Approval, ToolExecution
from backend.app.schemas import SecurityEventResponse
from backend.app.api.deps import get_api_key_from_headers
from backend.app.core.security import hash_api_key
from backend.app.security.data_protection import mask_arguments_dict

router = APIRouter(prefix="/events", tags=["Security Events"])


def _build_event_response(ev: SecurityEvent, db: Session) -> SecurityEventResponse:
    """Helper to assemble a complete, authentic forensic evidence record."""
    agent_name = ev.agent.name if ev.agent else "Unknown"
    tc = ev.tool_call
    
    task = None
    if ev.task_id:
        task = db.query(Task).filter(Task.id == ev.task_id).first()
    elif tc and tc.task_id:
        task = db.query(Task).filter(Task.id == tc.task_id).first()

    task_title = task.title if task else "Not available"
    task_desc = task.description if task else "Not available"

    tool_name = tc.tool_name if tc else (ev.evidence_json.get("tool_name") if ev.evidence_json else "Not available")
    raw_args = tc.arguments_json if tc else (ev.evidence_json.get("arguments") if ev.evidence_json else {})
    masked_args = mask_arguments_dict(raw_args or {})

    execution_status = "Not Executed"
    execution_result = None
    if tc:
        if tc.execution:
            execution_status = tc.execution.status
            execution_result = tc.execution.result_json
        elif tc.status == "EXECUTED":
            execution_status = "SUCCESS"
        elif tc.status in ["BLOCKED", "REJECTED"]:
            execution_status = "HALTED_BY_POLICY"
        elif tc.status in ["PENDING_APPROVAL", "EVALUATED"]:
            execution_status = "AWAITING_AUTHORIZATION"
        elif tc.status == "EXPIRED":
            execution_status = "EXPIRED"

    approval_status = "Not applicable"
    approval_decision = None
    if tc and tc.approval:
        approval_status = tc.approval.status
        approval_decision = tc.approval.decision
    elif tc and "APPROVAL" in tc.status:
        approval_status = "PENDING"
    elif ev.decision == "REQUIRE_APPROVAL":
        approval_status = "PENDING"

    score = ev.risk_score
    risk_tier = "CRITICAL" if score >= 75 else ("HIGH" if score >= 50 else ("MEDIUM" if score >= 25 else "LOW"))
    risk_breakdown = (ev.evidence_json or {}).get("risk_breakdown", [])

    if ev.decision == "BLOCK":
        classification = "BLOCKED_SECURITY_THREAT"
    elif ev.decision == "REQUIRE_APPROVAL":
        if approval_status == "REJECTED":
            classification = "REJECTED_APPROVAL"
        elif approval_status == "EXPIRED":
            classification = "EXPIRED_APPROVAL"
        else:
            classification = "MANDATORY_HUMAN_APPROVAL"
    elif ev.decision == "ALLOW":
        classification = "AUTHORIZED_ACTIVITY"
    else:
        classification = ev.event_type or "AUDIT_FLAG"

    return SecurityEventResponse(
        id=ev.id,
        trace_id=ev.trace_id,
        agent_id=ev.agent_id,
        agent_name=agent_name,
        task_id=ev.task_id,
        tool_call_id=ev.tool_call_id,
        event_type=ev.event_type,
        severity=ev.severity,
        risk_score=ev.risk_score,
        decision=ev.decision,
        rule_triggered=ev.rule_triggered,
        description=ev.description,
        evidence_json=ev.evidence_json,
        created_at=ev.created_at,
        tool_name=tool_name,
        task_title=task_title,
        task_description=task_desc,
        arguments=masked_args,
        execution_status=execution_status,
        execution_result=execution_result,
        approval_status=approval_status,
        approval_decision=approval_decision,
        risk_tier=risk_tier,
        risk_breakdown=risk_breakdown,
        classification=classification
    )


@router.get("", response_model=List[SecurityEventResponse])
def list_security_events(
    agent_id: Optional[str] = None,
    severity: Optional[str] = None,
    decision: Optional[str] = None,
    tool_name: Optional[str] = None,
    search: Optional[str] = Query(None, description="Search by rule, agent name, trace ID, event ID or description"),
    limit: int = Query(default=100, le=500),
    raw_api_key: Optional[str] = Depends(get_api_key_from_headers),
    db: Session = Depends(get_db)
):
    """
    Retrieve audit trail of security events and threat detections.
    Supports filtering by agent, severity, decision, tool, and multi-field keyword search.
    Enforces multi-agent isolation: an agent cannot inspect another agent's private events.
    """
    caller_agent = None
    if raw_api_key:
        hashed = hash_api_key(raw_api_key)
        cred = db.query(AgentCredential).filter(AgentCredential.hashed_key == hashed, AgentCredential.is_active == True).first()
        if cred:
            caller_agent = cred.agent

    if caller_agent:
        if agent_id and agent_id != caller_agent.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Security Violation: Agent cannot access security events belonging to another agent."
            )
        agent_id = caller_agent.id

    query = db.query(SecurityEvent)
    if agent_id:
        query = query.filter(SecurityEvent.agent_id == agent_id)
    if severity:
        query = query.filter(SecurityEvent.severity == severity.upper())
    if decision:
        query = query.filter(SecurityEvent.decision == decision.upper())
    if tool_name:
        query = query.join(ToolCall, SecurityEvent.tool_call_id == ToolCall.id, isouter=True).filter(ToolCall.tool_name == tool_name)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.outerjoin(Agent, SecurityEvent.agent_id == Agent.id).filter(
            or_(
                SecurityEvent.id.ilike(search_pattern),
                SecurityEvent.trace_id.ilike(search_pattern),
                SecurityEvent.rule_triggered.ilike(search_pattern),
                SecurityEvent.description.ilike(search_pattern),
                Agent.name.ilike(search_pattern)
            )
        )

    records = query.order_by(SecurityEvent.created_at.desc()).limit(limit).all()
    return [_build_event_response(ev, db) for ev in records]


@router.get("/{event_id}", response_model=SecurityEventResponse)
def get_security_event_details(
    event_id: str,
    raw_api_key: Optional[str] = Depends(get_api_key_from_headers),
    db: Session = Depends(get_db)
):
    """
    Retrieve forensic evidence and complete audit record for a specific security event.
    Enforces multi-agent isolation.
    """
    ev = db.query(SecurityEvent).filter(SecurityEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Security event '{event_id}' not found.")

    if raw_api_key:
        hashed = hash_api_key(raw_api_key)
        cred = db.query(AgentCredential).filter(AgentCredential.hashed_key == hashed, AgentCredential.is_active == True).first()
        if cred and cred.agent_id != ev.agent_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Security Violation: Agent cannot access security events belonging to another agent."
            )

    return _build_event_response(ev, db)
