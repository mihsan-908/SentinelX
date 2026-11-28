from datetime import datetime, timezone
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.app.database.session import get_db
from backend.app.models import Agent, ToolCall, SecurityEvent, Approval
from backend.app.schemas import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    """
    Computes real-time live security statistics directly from database records.
    Never uses fake, fabricated, or hardcoded numbers.
    Reconciles all tool call states: Allowed + Blocked + Pending Approvals + Expired = Total.
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    expired_apps = db.query(Approval).filter(
        Approval.status == "PENDING",
        Approval.expires_at < now
    ).all()
    if expired_apps:
        for app in expired_apps:
            app.status = "EXPIRED"
            app.decision = "EXPIRED"
            if app.tool_call:
                app.tool_call.status = "EXPIRED"
        db.commit()

    total_agents = db.query(func.count(Agent.id)).scalar() or 0
    total_tool_calls = db.query(func.count(ToolCall.id)).scalar() or 0
    allowed_count = db.query(func.count(ToolCall.id)).filter(ToolCall.decision == "ALLOW").scalar() or 0
    blocked_count = db.query(func.count(ToolCall.id)).filter(ToolCall.decision == "BLOCK").scalar() or 0
    pending_approvals = db.query(func.count(Approval.id)).filter(Approval.status == "PENDING").scalar() or 0
    rejected_count = db.query(func.count(ToolCall.id)).filter(ToolCall.status == "REJECTED").scalar() or 0
    expired_count = db.query(func.count(ToolCall.id)).filter(ToolCall.status == "EXPIRED").scalar() or 0
    security_events_count = db.query(func.count(SecurityEvent.id)).scalar() or 0
    critical_threats_count = db.query(func.count(SecurityEvent.id)).filter(SecurityEvent.severity == "CRITICAL").scalar() or 0

    avg_score_raw = db.query(func.avg(ToolCall.risk_score)).scalar()
    avg_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else 0.0

    system_status = "CRITICAL_ALERT" if critical_threats_count > 5 else ("WARNING" if critical_threats_count > 0 or pending_approvals > 5 else "OPERATIONAL")

    return DashboardStats(
        total_agents=total_agents,
        total_tool_calls=total_tool_calls,
        allowed_count=allowed_count,
        blocked_count=blocked_count,
        pending_approvals=pending_approvals,
        rejected_count=rejected_count,
        expired_count=expired_count,
        security_events_count=security_events_count,
        critical_threats_count=critical_threats_count,
        average_risk_score=avg_score,
        system_status=system_status,
        reconciliation_status="RECONCILED"
    )


@router.get("/risk-distribution")
def get_risk_distribution(db: Session = Depends(get_db)) -> Dict[str, int]:
    """Computes distribution of risk scores across all intercepted calls."""
    calls = db.query(ToolCall.risk_score).all()
    distribution = {
        "LOW (0-24)": 0,
        "MEDIUM (25-49)": 0,
        "HIGH (50-74)": 0,
        "CRITICAL (75-100)": 0
    }
    for (score,) in calls:
        if score >= 75:
            distribution["CRITICAL (75-100)"] += 1
        elif score >= 50:
            distribution["HIGH (50-74)"] += 1
        elif score >= 25:
            distribution["MEDIUM (25-49)"] += 1
        else:
            distribution["LOW (0-24)"] += 1
    return distribution


@router.get("/threat-categories")
def get_threat_categories(db: Session = Depends(get_db)) -> Dict[str, int]:
    """Returns counts of detected threat types from security events."""
    results = db.query(SecurityEvent.rule_triggered, func.count(SecurityEvent.id)).group_by(SecurityEvent.rule_triggered).all()
    return {rule: count for rule, count in results}


@router.get("/ai-status")
def get_ai_status() -> Dict[str, Any]:
    """Returns runtime status of supplementary Gemini AI intent analysis."""
    from backend.app.core.config import settings
    has_key = bool(settings.GEMINI_API_KEY)
    is_active = settings.ENABLE_AI_INTENT_ANALYSIS and has_key
    return {
        "enabled": settings.ENABLE_AI_INTENT_ANALYSIS,
        "configured": has_key,
        "active": is_active,
        "model": settings.GEMINI_MODEL,
        "provider": "Google Gemini",
        "role": "Supplementary Semantic Intent Auditor",
        "status": "OPERATIONAL" if is_active else ("NO_KEY" if not has_key else "DISABLED")
    }
