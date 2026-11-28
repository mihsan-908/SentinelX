import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models import Agent, Task, ToolCall, SecurityEvent, Approval, ToolExecution
from backend.app.schemas import ToolCallRequest, ToolCallResponse
from backend.app.api.deps import get_current_agent
from backend.app.tools.registry import is_tool_registered
from backend.app.tools.executor import execute_tool_safely
from backend.app.security.data_protection import inspect_data_protection, mask_arguments_dict
from backend.app.security.intent_monitor import evaluate_intent
from backend.app.security.risk_engine import calculate_risk_score
from backend.app.security.policy_engine import evaluate_policies
from backend.app.security.ai_analyzer import analyze_intent_with_gemini
from backend.app.websocket.manager import ws_manager

router = APIRouter(prefix="/tool-calls", tags=["Tool Calls"])


@router.post("", response_model=ToolCallResponse, status_code=status.HTTP_200_OK)
async def intercept_tool_call(
    payload: ToolCallRequest,
    agent: Agent = Depends(get_current_agent),
    db: Session = Depends(get_db)
):
    """
    Universal Security Gateway Interceptor:
    1. Authenticates external agent identity.
    2. Validates task association and prevents cross-agent impersonation.
    3. Runs Data Protection (PII & secret scanning, exfiltration detection).
    4. Runs Intent Monitoring (task divergence, destructive action, injection detection).
    5. Calculates explainable 0-100 risk score.
    6. Evaluates Policy Engine (deterministic rules & active database policies).
    7. Executes approved actions or queues for human approval or blocks.
    8. Records audit evidence and broadcasts live websocket updates.
    """
    request_id = f"req_{uuid.uuid4().hex[:12]}"
    trace_id = f"trc_{uuid.uuid4().hex[:16]}"
    now = datetime.now(timezone.utc)

    task = None
    if payload.task_id:
        task = db.query(Task).filter(Task.id == payload.task_id).first()
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Task '{payload.task_id}' not found.")
        if task.agent_id != agent.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Security Violation: Agent cannot execute tool calls against tasks belonging to another agent."
            )
    else:
        task = db.query(Task).filter(Task.agent_id == agent.id, Task.status == "IN_PROGRESS").order_by(Task.created_at.desc()).first()

    data_protection_result = inspect_data_protection(payload.tool_name, payload.arguments)

    intent_result = evaluate_intent(task, payload.tool_name, payload.arguments)

    ai_analysis = None
    if task:
        ai_analysis = analyze_intent_with_gemini(task.description, payload.tool_name, payload.arguments)
        if ai_analysis and ai_analysis.get("semantic_risk_score", 0) > 60:
            intent_result["intent_risk"] = max(intent_result["intent_risk"], ai_analysis["semantic_risk_score"])
            intent_result["evidence"].append(f"Gemini Semantic Analysis: {ai_analysis.get('reasoning')}")

    is_registered = is_tool_registered(payload.tool_name)
    risk_assessment = calculate_risk_score(
        tool_name=payload.tool_name,
        is_registered=is_registered,
        data_protection_result=data_protection_result,
        intent_result=intent_result,
        agent_trust_level=agent.trust_level
    )
    risk_score = risk_assessment["score"]

    policy_evaluation = evaluate_policies(
        db=db,
        agent=agent,
        tool_name=payload.tool_name,
        arguments=payload.arguments,
        data_protection_result=data_protection_result,
        intent_result=intent_result,
        calculated_risk=risk_score
    )
    decision = policy_evaluation["decision"]
    reason = policy_evaluation["reason"]
    rule_name = policy_evaluation["rule_name"]

    masked_arguments = mask_arguments_dict(payload.arguments)

    tool_call = ToolCall(
        request_id=request_id,
        trace_id=trace_id,
        agent_id=agent.id,
        task_id=task.id if task else None,
        tool_name=payload.tool_name,
        arguments_json=masked_arguments,
        decision=decision,
        risk_score=risk_score,
        status="EVALUATED"
    )
    db.add(tool_call)
    db.flush()

    evidence_bundle = {
        "rule_triggered": rule_name,
        "risk_breakdown": risk_assessment["breakdown"],
        "data_protection": {
            "has_sensitive_data": data_protection_result["has_sensitive_data"],
            "findings_count": data_protection_result["findings_count"],
            "flagged_destination": data_protection_result["flagged_destination"]
        },
        "intent_evidence": intent_result["evidence"],
        "gemini_ai_analysis": ai_analysis,
        "policy_evaluation": policy_evaluation
    }

    if decision != "ALLOW" or risk_score >= 25:
        event_severity = "CRITICAL" if risk_score >= 75 else ("HIGH" if risk_score >= 50 else "MEDIUM")
        security_event = SecurityEvent(
            trace_id=trace_id,
            agent_id=agent.id,
            task_id=task.id if task else None,
            tool_call_id=tool_call.id,
            event_type="POLICY_VIOLATION" if decision == "BLOCK" else ("APPROVAL_REQUIRED" if decision == "REQUIRE_APPROVAL" else "AUDIT_FLAG"),
            severity=event_severity,
            risk_score=risk_score,
            decision=decision,
            rule_triggered=rule_name,
            description=reason,
            evidence_json=evidence_bundle
        )
        db.add(security_event)

    approval_id = None
    execution_result = None

    if decision == "REQUIRE_APPROVAL":
        tool_call.status = "PENDING_APPROVAL"
        expires_at = now + timedelta(minutes=15)
        approval = Approval(
            tool_call_id=tool_call.id,
            agent_id=agent.id,
            requested_action_json={"tool_name": payload.tool_name, "arguments": masked_arguments},
            risk_explanation=reason,
            evidence_json=evidence_bundle,
            status="PENDING",
            expires_at=expires_at
        )
        db.add(approval)
        db.flush()
        approval_id = approval.id

        await ws_manager.broadcast("approval_created", {
            "approval_id": approval.id,
            "tool_call_id": tool_call.id,
            "agent_name": agent.name,
            "tool_name": payload.tool_name,
            "risk_score": risk_score,
            "reason": reason
        })

    elif decision == "BLOCK":
        tool_call.status = "BLOCKED"
        await ws_manager.broadcast("threat_alert", {
            "tool_call_id": tool_call.id,
            "agent_name": agent.name,
            "tool_name": payload.tool_name,
            "risk_score": risk_score,
            "reason": reason,
            "rule": rule_name
        })

    elif decision == "ALLOW":
        success, exec_res, duration_ms, err_msg = execute_tool_safely(payload.tool_name, payload.arguments)
        tool_execution = ToolExecution(
            tool_call_id=tool_call.id,
            tool_name=payload.tool_name,
            status="SUCCESS" if success else "FAILED",
            execution_time_ms=duration_ms,
            result_json=exec_res,
            error_message=err_msg if not success else None
        )
        db.add(tool_execution)
        tool_call.status = "EXECUTED" if success else "FAILED"
        execution_result = exec_res

        await ws_manager.broadcast("tool_executed", {
            "tool_call_id": tool_call.id,
            "agent_name": agent.name,
            "tool_name": payload.tool_name,
            "risk_score": risk_score,
            "success": success,
            "duration_ms": duration_ms
        })

    db.commit()
    db.refresh(tool_call)

    return ToolCallResponse(
        request_id=tool_call.request_id,
        trace_id=tool_call.trace_id,
        agent_id=tool_call.agent_id,
        task_id=tool_call.task_id,
        tool_name=tool_call.tool_name,
        arguments=masked_arguments,
        decision=decision,
        risk_score=risk_score,
        status=tool_call.status,
        reason=reason,
        evidence=evidence_bundle,
        approval_id=approval_id,
        execution_result=execution_result,
        created_at=tool_call.created_at
    )


@router.get("", response_model=List[ToolCallResponse])
def list_tool_calls(
    agent_id: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """Retrieve history of intercepted tool calls."""
    query = db.query(ToolCall)
    if agent_id:
        query = query.filter(ToolCall.agent_id == agent_id)
    records = query.order_by(ToolCall.created_at.desc()).limit(limit).all()

    results = []
    for tc in records:
        exec_res = tc.execution.result_json if tc.execution else None
        app_id = tc.approval.id if tc.approval else None
        results.append(ToolCallResponse(
            request_id=tc.request_id,
            trace_id=tc.trace_id,
            agent_id=tc.agent_id,
            task_id=tc.task_id,
            tool_name=tc.tool_name,
            arguments=tc.arguments_json or {},
            decision=tc.decision,
            risk_score=tc.risk_score,
            status=tc.status,
            reason=f"Action evaluated with status: {tc.status}",
            approval_id=app_id,
            execution_result=exec_res,
            created_at=tc.created_at
        ))
    return results
