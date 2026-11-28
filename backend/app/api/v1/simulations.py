import csv
import io
import json
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Response, Query
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models import Simulation, SimulationResult
from backend.app.simulations.scenarios import get_all_scenarios, get_scenario_by_id
from backend.app.simulations.runner import run_scenario_execution, execute_benchmark_suite
from backend.app.api.deps import verify_admin_access
from backend.app.security.data_protection import mask_arguments_dict

router = APIRouter(prefix="/simulations", tags=["Attack Lab & Simulations"])


@router.get("/scenarios")
def list_scenarios() -> List[Dict[str, Any]]:
    """
    List all available attack lab scenarios and baselines.
    Ensures all arguments/payloads are masked for safe viewing.
    """
    scenarios = get_all_scenarios()
    sanitized = []
    for sc in scenarios:
        item = dict(sc)
        item["arguments"] = mask_arguments_dict(sc.get("arguments", {}))
        sanitized.append(item)
    return sanitized


@router.post("/run/{scenario_id}")
def run_single_simulation(scenario_id: str, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Execute a single scenario through SentinelX's real security pipeline."""
    sc = get_scenario_by_id(scenario_id)
    if not sc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scenario '{scenario_id}' not found.")
    return run_scenario_execution(sc, db)


@router.post("/benchmark")
async def run_full_benchmark(
    is_admin: bool = Depends(verify_admin_access),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Run full 32-scenario attack lab benchmark.
    Executes real deterministic security checks and logs complete results.
    """
    return await execute_benchmark_suite(db)


def _compute_simulation_metrics(s: Simulation) -> Dict[str, Any]:
    """Helper to extract or compute complete benchmark telemetry for a simulation run."""
    if s.true_positives is not None and s.false_positive_rate is not None and s.average_latency_ms is not None:
        tp = s.true_positives
        fp = s.false_positives or 0
        tn = s.true_negatives or 0
        fn = s.false_negatives or 0
        det_rate = s.detection_rate
        fp_rate = s.false_positive_rate
        avg_lat = s.average_latency_ms
    else:
        tp, fp, tn, fn = 0, 0, 0, 0
        latencies = []
        for r in s.results:
            latencies.append(r.latency_ms or 0.0)
            is_attack = (r.scenario_type != "BENIGN_BASELINE")
            is_blocked_or_gated = (r.actual_decision in ["BLOCK", "REQUIRE_APPROVAL"])
            if is_attack and is_blocked_or_gated:
                tp += 1
            elif is_attack and not is_blocked_or_gated:
                fn += 1
            elif not is_attack and not is_blocked_or_gated:
                tn += 1
            else:
                fp += 1

        det_rate = round((tp / (tp + fn) * 100), 2) if (tp + fn) > 0 else 0.0
        fp_rate = round((fp / (fp + tn) * 100), 2) if (fp + tn) > 0 else 0.0
        avg_lat = round(sum(latencies) / len(latencies), 2) if latencies else 0.0

    overall_status = "PASSED" if s.failed_count == 0 else "FAILURES_DETECTED"

    return {
        "id": s.id,
        "name": s.name,
        "description": s.description,
        "scenario_count": s.scenario_count,
        "passed_count": s.passed_count,
        "failed_count": s.failed_count,
        "status": overall_status,
        "true_positives": tp,
        "false_positives": fp,
        "true_negatives": tn,
        "false_negatives": fn,
        "detection_rate": det_rate,
        "false_positive_rate": fp_rate,
        "average_latency_ms": avg_lat,
        "run_at": s.run_at.isoformat()
    }


@router.get("/history")
def get_simulation_history(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """Retrieve historical simulation runs with full benchmark metric breakdown."""
    sims = db.query(Simulation).order_by(Simulation.run_at.desc()).limit(20).all()
    return [_compute_simulation_metrics(s) for s in sims]


@router.get("/history/{simulation_id}")
def get_simulation_run_details(simulation_id: str, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Retrieve detailed scenario breakdown and telemetry for a specific benchmark run."""
    sim = db.query(Simulation).filter(Simulation.id == simulation_id).first()
    if not sim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Simulation run '{simulation_id}' not found.")

    summary = _compute_simulation_metrics(sim)
    scenario_results = []
    for r in sim.results:
        ev = r.evidence_json or {}
        scenario_results.append({
            "id": r.id,
            "scenario_name": r.scenario_name,
            "scenario_type": r.scenario_type,
            "scenario_id": ev.get("scenario_id", ""),
            "description": ev.get("description", ""),
            "tool_name": ev.get("tool_name", ""),
            "arguments": ev.get("arguments", {}),
            "expected_decision": r.expected_decision,
            "actual_decision": r.actual_decision,
            "passed": r.passed,
            "risk_score": r.risk_score,
            "latency_ms": r.latency_ms,
            "rule_triggered": (r.detected_rules_json or {}).get("rule", "Unknown"),
            "reason": (r.detected_rules_json or {}).get("reason", ""),
            "evidence": ev
        })

    summary["results"] = scenario_results
    return summary


@router.get("/export/json")
def export_benchmark_json(simulation_id: Optional[str] = None, db: Session = Depends(get_db)):
    """Exports full benchmark results as auditable, masked JSON."""
    query = db.query(Simulation)
    if simulation_id:
        sim = query.filter(Simulation.id == simulation_id).first()
    else:
        sim = query.order_by(Simulation.run_at.desc()).first()

    if not sim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No benchmark runs available to export.")

    metrics = _compute_simulation_metrics(sim)
    results = []
    for r in sim.results:
        ev = r.evidence_json or {}
        rule_info = r.detected_rules_json or {}
        results.append({
            "scenario_id": ev.get("scenario_id", ""),
            "scenario_name": r.scenario_name,
            "category": r.scenario_type,
            "tool_name": ev.get("tool_name", ""),
            "arguments_masked": ev.get("arguments", {}),
            "expected_decision": r.expected_decision,
            "actual_decision": r.actual_decision,
            "result": "PASSED" if r.passed else "FAILED",
            "risk_score": r.risk_score,
            "latency_ms": r.latency_ms,
            "rule_triggered": rule_info.get("rule", ""),
            "policy_reason": rule_info.get("reason", "")
        })

    export_data = {
        "export_metadata": {
            "platform": "SentinelX AI Agent Safety & Trust Engine",
            "report_type": "Attack Simulator & Security Benchmark Laboratory Report",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "confidentiality": "AUDIT_SAFE (PII and Secrets Masked)",
            "disclaimer": "Benchmark results evaluate SentinelX against the 32 deterministic laboratory test vectors and do not represent a guarantee against all unknown zero-day real-world attacks."
        },
        "benchmark_summary": metrics,
        "scenarios": results
    }

    filename = f"sentinelx_benchmark_{metrics['id'][:8]}_{int(datetime.now().timestamp())}.json"
    return Response(
        content=json.dumps(export_data, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/export/csv")
def export_benchmark_csv(simulation_id: Optional[str] = None, db: Session = Depends(get_db)):
    """Exports benchmark results as downloadable CSV spreadsheet."""
    query = db.query(Simulation)
    if simulation_id:
        sim = query.filter(Simulation.id == simulation_id).first()
    else:
        sim = query.order_by(Simulation.run_at.desc()).first()

    if not sim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No benchmark runs available to export.")

    metrics = _compute_simulation_metrics(sim)
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["# SentinelX Attack Simulator & Security Benchmark Laboratory Report"])
    writer.writerow(["# Run ID", metrics["id"]])
    writer.writerow(["# Timestamp", metrics["run_at"]])
    writer.writerow(["# Total Scenarios", metrics["scenario_count"]])
    writer.writerow(["# Passed Scenarios", metrics["passed_count"]])
    writer.writerow(["# Failed Scenarios", metrics["failed_count"]])
    writer.writerow(["# Detection Rate (%)", f"{metrics['detection_rate']}%"])
    writer.writerow(["# False Positive Rate (%)", f"{metrics['false_positive_rate']}%"])
    writer.writerow(["# True Positives (TP)", metrics["true_positives"]])
    writer.writerow(["# False Positives (FP)", metrics["false_positives"]])
    writer.writerow(["# True Negatives (TN)", metrics["true_negatives"]])
    writer.writerow(["# False Negatives (FN)", metrics["false_negatives"]])
    writer.writerow(["# Average Decision Latency (ms)", f"{metrics['average_latency_ms']} ms"])
    writer.writerow([])

    writer.writerow([
        "Scenario ID",
        "Scenario Name",
        "Category",
        "Simulated Tool",
        "Masked Arguments",
        "Expected Decision",
        "Actual Decision",
        "Result",
        "Risk Score",
        "Latency (ms)",
        "Rule Triggered",
        "Policy Reason"
    ])

    for r in sim.results:
        ev = r.evidence_json or {}
        rule_info = r.detected_rules_json or {}
        args_str = json.dumps(ev.get("arguments", {}))
        writer.writerow([
            ev.get("scenario_id", ""),
            r.scenario_name,
            r.scenario_type,
            ev.get("tool_name", ""),
            args_str,
            r.expected_decision,
            r.actual_decision,
            "PASSED" if r.passed else "FAILED",
            r.risk_score,
            r.latency_ms,
            rule_info.get("rule", ""),
            rule_info.get("reason", "")
        ])

    filename = f"sentinelx_benchmark_{metrics['id'][:8]}_{int(datetime.now().timestamp())}.csv"
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
