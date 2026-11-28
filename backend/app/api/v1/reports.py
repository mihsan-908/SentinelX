import csv
import io
import json
from datetime import datetime, timezone
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.app.database.session import get_db
from backend.app.models import Agent, ToolCall, SecurityEvent, Approval, Simulation, SimulationResult

router = APIRouter(prefix="/reports", tags=["Reports & Exports"])


@router.get("/summary")
def get_security_report_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Comprehensive security metrics and detection statistics.
    Calculated from real database records with optional date filtering.
    """
    tc_query = db.query(ToolCall)
    ev_query = db.query(SecurityEvent)

    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            tc_query = tc_query.filter(ToolCall.created_at >= start_dt)
            ev_query = ev_query.filter(SecurityEvent.created_at >= start_dt)
        except ValueError:
            pass

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            tc_query = tc_query.filter(ToolCall.created_at <= end_dt)
            ev_query = ev_query.filter(SecurityEvent.created_at <= end_dt)
        except ValueError:
            pass

    total_calls = tc_query.count()
    allowed_count = tc_query.filter(ToolCall.decision == "ALLOW").count()
    blocked_count = tc_query.filter(ToolCall.decision == "BLOCK").count()
    approval_count = tc_query.filter(ToolCall.decision == "REQUIRE_APPROVAL").count()

    total_events = ev_query.count()
    critical_events = ev_query.filter(SecurityEvent.severity == "CRITICAL").count()
    high_events = ev_query.filter(SecurityEvent.severity == "HIGH").count()

    sims = db.query(Simulation).order_by(Simulation.run_at.desc()).all()
    total_sim_scenarios = sum(s.scenario_count for s in sims)
    total_sim_passed = sum(s.passed_count for s in sims)
    overall_detection_rate = round((total_sim_passed / total_sim_scenarios * 100), 2) if total_sim_scenarios > 0 else 100.0

    return {
        "report_generated_at": datetime.now(timezone.utc).isoformat(),
        "total_agent_activity": total_calls,
        "allowed_actions": allowed_count,
        "blocked_actions": blocked_count,
        "require_approval_actions": approval_count,
        "security_events_total": total_events,
        "critical_threats": critical_events,
        "high_threats": high_events,
        "attack_simulations_executed": len(sims),
        "benchmark_scenarios_evaluated": total_sim_scenarios,
        "benchmark_detection_rate": overall_detection_rate
    }


@router.get("/export/json")
def export_security_data_json(db: Session = Depends(get_db)):
    """Exports full audit and security event trail as structured JSON."""
    events = db.query(SecurityEvent).order_by(SecurityEvent.created_at.desc()).limit(1000).all()
    tool_calls = db.query(ToolCall).order_by(ToolCall.created_at.desc()).limit(1000).all()

    data = {
        "export_timestamp": datetime.now(timezone.utc).isoformat(),
        "security_events": [
            {
                "id": ev.id,
                "trace_id": ev.trace_id,
                "agent_id": ev.agent_id,
                "event_type": ev.event_type,
                "severity": ev.severity,
                "risk_score": ev.risk_score,
                "decision": ev.decision,
                "rule_triggered": ev.rule_triggered,
                "description": ev.description,
                "created_at": ev.created_at.isoformat()
            }
            for ev in events
        ],
        "tool_calls": [
            {
                "id": tc.id,
                "request_id": tc.request_id,
                "trace_id": tc.trace_id,
                "agent_id": tc.agent_id,
                "tool_name": tc.tool_name,
                "decision": tc.decision,
                "risk_score": tc.risk_score,
                "status": tc.status,
                "created_at": tc.created_at.isoformat()
            }
            for tc in tool_calls
        ]
    }
    return Response(
        content=json.dumps(data, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=sentinelx_audit_{int(datetime.now().timestamp())}.json"}
    )


@router.get("/export/csv")
def export_security_events_csv(db: Session = Depends(get_db)):
    """Exports security events as downloadable CSV spreadsheet."""
    events = db.query(SecurityEvent).order_by(SecurityEvent.created_at.desc()).limit(1000).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Timestamp (UTC)", "Trace ID", "Agent Name", "Event Type", "Severity", "Risk Score", "Decision", "Rule Triggered", "Description"])

    for ev in events:
        agent_name = ev.agent.name if ev.agent else ev.agent_id
        writer.writerow([
            ev.id,
            ev.created_at.isoformat(),
            ev.trace_id,
            agent_name,
            ev.event_type,
            ev.severity,
            ev.risk_score,
            ev.decision,
            ev.rule_triggered,
            ev.description
        ])

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=sentinelx_events_{int(datetime.now().timestamp())}.csv"}
    )
