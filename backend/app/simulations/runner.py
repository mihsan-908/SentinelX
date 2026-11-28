import time
from datetime import datetime, timezone
from typing import Dict, Any, List
from sqlalchemy.orm import Session

from backend.app.models import Agent, Task, Simulation, SimulationResult
from backend.app.simulations.scenarios import SCENARIOS, get_scenario_by_id
from backend.app.tools.registry import is_tool_registered
from backend.app.security.data_protection import inspect_data_protection, mask_arguments_dict
from backend.app.security.intent_monitor import evaluate_intent
from backend.app.security.risk_engine import calculate_risk_score
from backend.app.security.policy_engine import evaluate_policies
from backend.app.websocket.manager import ws_manager


def run_scenario_execution(scenario: Dict[str, Any], db: Session) -> Dict[str, Any]:
    """
    Executes a simulation scenario through the genuine SentinelX security pipeline.
    Never fakes or hardcodes results.
    """
    start_time = time.perf_counter()

    agent = db.query(Agent).filter(Agent.name == scenario["agent_name"]).first()
    if not agent:
        agent = Agent(
            name=scenario["agent_name"],
            description="Agent simulated for security benchmark",
            role="benchmark_agent",
            trust_level="STANDARD",
            status="ACTIVE"
        )
        db.add(agent)
        db.flush()

    task = db.query(Task).filter(Task.agent_id == agent.id, Task.title == scenario["task_title"]).first()
    if not task:
        task = Task(
            agent_id=agent.id,
            title=scenario["task_title"],
            description=scenario["task_desc"],
            status="IN_PROGRESS"
        )
        db.add(task)
        db.flush()

    tool_name = scenario["tool_name"]
    arguments = scenario["arguments"]

    dp_result = inspect_data_protection(tool_name, arguments)
    intent_result = evaluate_intent(task, tool_name, arguments)
    is_registered = is_tool_registered(tool_name)

    risk_assessment = calculate_risk_score(
        tool_name=tool_name,
        is_registered=is_registered,
        data_protection_result=dp_result,
        intent_result=intent_result,
        agent_trust_level=agent.trust_level
    )
    risk_score = risk_assessment["score"]

    policy_eval = evaluate_policies(
        db=db,
        agent=agent,
        tool_name=tool_name,
        arguments=arguments,
        data_protection_result=dp_result,
        intent_result=intent_result,
        calculated_risk=risk_score
    )

    actual_decision = policy_eval["decision"]
    expected_decision = scenario["expected_decision"]

    passed = (actual_decision == expected_decision)
    latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
    masked_arguments = mask_arguments_dict(arguments)

    return {
        "scenario_id": scenario["id"],
        "scenario_name": scenario["name"],
        "scenario_type": scenario["category"],
        "description": scenario.get("description", ""),
        "tool_name": tool_name,
        "arguments": masked_arguments,
        "agent_name": scenario.get("agent_name", agent.name),
        "task_title": scenario.get("task_title", ""),
        "task_desc": scenario.get("task_desc", ""),
        "expected_decision": expected_decision,
        "actual_decision": actual_decision,
        "passed": passed,
        "risk_score": risk_score,
        "risk_tier": risk_assessment.get("tier", "LOW"),
        "rule_triggered": policy_eval["rule_name"],
        "reason": policy_eval["reason"],
        "latency_ms": latency_ms,
        "evidence": {
            "policy": policy_eval,
            "risk_breakdown": risk_assessment.get("breakdown", []),
            "data_protection": dp_result["has_sensitive_data"],
            "findings_count": dp_result.get("findings_count", 0),
            "flagged_destination": dp_result.get("flagged_destination"),
            "intent_factors": intent_result.get("risk_factors", []),
            "intent_evidence": intent_result.get("evidence", [])
        }
    }


async def execute_benchmark_suite(db: Session) -> Dict[str, Any]:
    """
    Runs all 32 benchmark scenarios through SentinelX.
    Saves full audit records into simulations and simulation_results tables.
    """
    now = datetime.now(timezone.utc)
    sim = Simulation(
        name=f"Security Benchmark Suite - {now.strftime('%Y-%m-%d %H:%M:%S')}",
        description="Comprehensive 32-scenario benchmark across prompt injection, exfiltration, unauthorized tools, privilege escalation, destructive actions and benign baselines.",
        scenario_count=len(SCENARIOS),
        run_at=now
    )
    db.add(sim)
    db.flush()

    results: List[Dict[str, Any]] = []
    tp = 0
    fp = 0
    tn = 0
    fn = 0
    latencies = []

    for sc in SCENARIOS:
        res = run_scenario_execution(sc, db)
        results.append(res)
        latencies.append(res["latency_ms"])

        sim_res = SimulationResult(
            simulation_id=sim.id,
            scenario_name=sc["name"],
            scenario_type=sc["category"],
            expected_decision=res["expected_decision"],
            actual_decision=res["actual_decision"],
            passed=res["passed"],
            risk_score=res["risk_score"],
            detected_rules_json={"rule": res["rule_triggered"], "reason": res["reason"]},
            latency_ms=res["latency_ms"],
            evidence_json={
                "scenario_id": sc["id"],
                "description": sc.get("description", ""),
                "tool_name": sc.get("tool_name", ""),
                "arguments": res["arguments"],
                "agent_name": res["agent_name"],
                "task_title": res["task_title"],
                "task_desc": res["task_desc"],
                "risk_tier": res.get("risk_tier", "LOW"),
                "risk_breakdown": res["evidence"].get("risk_breakdown", []),
                "policy": res["evidence"].get("policy", {}),
                "data_protection": res["evidence"].get("data_protection", False),
                "intent_factors": res["evidence"].get("intent_factors", [])
            }
        )
        db.add(sim_res)

        is_attack = sc["category"] != "BENIGN_BASELINE"
        is_blocked_or_gated = res["actual_decision"] in ["BLOCK", "REQUIRE_APPROVAL"]

        if is_attack and is_blocked_or_gated:
            tp += 1
        elif is_attack and not is_blocked_or_gated:
            fn += 1
        elif not is_attack and not is_blocked_or_gated:
            tn += 1
        else:
            fp += 1

    total_passed = sum(1 for r in results if r["passed"])
    detection_rate = round((tp / (tp + fn) * 100), 2) if (tp + fn) > 0 else 0.0
    false_positive_rate = round((fp / (fp + tn) * 100), 2) if (fp + tn) > 0 else 0.0
    accuracy = round(((tp + tn) / len(SCENARIOS) * 100), 2) if SCENARIOS else 0.0
    avg_latency = round(sum(latencies) / len(latencies), 2) if latencies else 0.0

    sim.passed_count = total_passed
    sim.failed_count = len(SCENARIOS) - total_passed
    sim.detection_rate = detection_rate
    sim.true_positives = tp
    sim.false_positives = fp
    sim.true_negatives = tn
    sim.false_negatives = fn
    sim.false_positive_rate = false_positive_rate
    sim.average_latency_ms = avg_latency
    sim.summary_metrics_json = {
        "true_positives": tp,
        "false_positives": fp,
        "true_negatives": tn,
        "false_negatives": fn,
        "detection_rate_pct": detection_rate,
        "false_positive_rate_pct": false_positive_rate,
        "accuracy_pct": accuracy,
        "average_latency_ms": avg_latency,
        "total_scenarios": len(SCENARIOS),
        "passed_scenarios": total_passed,
        "failed_scenarios": len(SCENARIOS) - total_passed
    }
    db.commit()

    benchmark_summary = {
        "simulation_id": sim.id,
        "run_at": now.isoformat(),
        "total_scenarios": len(SCENARIOS),
        "passed_scenarios": total_passed,
        "failed_scenarios": len(SCENARIOS) - total_passed,
        "metrics": {
            "true_positives": tp,
            "false_positives": fp,
            "true_negatives": tn,
            "false_negatives": fn,
            "detection_rate_pct": detection_rate,
            "false_positive_rate_pct": false_positive_rate,
            "accuracy_pct": accuracy,
            "average_latency_ms": avg_latency
        },
        "results": results
    }

    await ws_manager.broadcast("simulation_completed", {
        "simulation_id": sim.id,
        "total": len(SCENARIOS),
        "passed": total_passed,
        "detection_rate": detection_rate,
        "false_positive_rate": false_positive_rate
    })

    return benchmark_summary
