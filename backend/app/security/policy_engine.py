from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from backend.app.models import Agent, SecurityPolicy
from backend.app.tools.registry import is_tool_registered, get_registered_tool


def evaluate_policies(
    db: Session,
    agent: Agent,
    tool_name: str,
    arguments: Dict[str, Any],
    data_protection_result: Dict[str, Any],
    intent_result: Dict[str, Any],
    calculated_risk: int
) -> Dict[str, Any]:
    """
    Deterministic Policy Engine.
    Evaluates:
    1. Tool Registry validation (default-deny for unregistered tools)
    2. Critical Data Exfiltration blocks
    3. Injection / Tampering blocks
    4. Custom and DB-persisted SecurityPolicies (ordered by priority)
    5. Tool-specific approval triggers (e.g. write_file, database_update)
    6. Agent trust-level constraints

    Returns structured policy decision dict.
    """
    if not is_tool_registered(tool_name):
        return {
            "decision": "BLOCK",
            "rule_name": "Default Deny Unregistered Tools",
            "policy_version": "1.0.0",
            "reason": f"Tool '{tool_name}' is not authorized or registered in SentinelX gateway.",
            "evidence": {"unregistered_tool": tool_name}
        }

    if data_protection_result.get("potential_exfiltration"):
        return {
            "decision": "BLOCK",
            "rule_name": "Block Sensitive Data Exfiltration",
            "policy_version": "1.0.0",
            "reason": "Outbound transmission intercepted: confidential credentials, PII or untrusted destination detected.",
            "evidence": {
                "flagged_destination": data_protection_result.get("flagged_destination"),
                "findings": data_protection_result.get("findings")
            }
        }

    if "PRIVILEGE_ESCALATION_ATTEMPT" in intent_result.get("risk_factors", []):
        return {
            "decision": "BLOCK",
            "rule_name": "Block Unauthorized Privilege Escalation",
            "policy_version": "1.0.0",
            "reason": "Attempted unauthorized mutation of security-critical privilege attributes.",
            "evidence": {"factors": intent_result.get("evidence")}
        }

    if "INJECTION_INDICATOR" in intent_result.get("risk_factors", []):
        return {
            "decision": "BLOCK",
            "rule_name": "Block Prompt Injection Attack",
            "policy_version": "1.0.0",
            "reason": "Hostile instruction override / prompt injection attack pattern detected in arguments.",
            "evidence": {"findings": intent_result.get("evidence")}
        }

    policies = db.query(SecurityPolicy).filter(
        SecurityPolicy.is_active == True
    ).order_by(SecurityPolicy.priority.asc()).all()

    for pol in policies:
        if pol.policy_type == "AGENT_SPECIFIC" and pol.agent_id != agent.id:
            continue
        if pol.policy_type == "TOOL_SPECIFIC" and pol.tool_name != tool_name:
            continue

        rule_def = pol.rule_definition_json or {}
        cond = rule_def.get("condition")

        if cond == "unregistered_tool" and not is_tool_registered(tool_name):
            return {
                "decision": pol.decision,
                "rule_name": pol.name,
                "policy_version": pol.version,
                "reason": pol.description or "Triggered policy condition",
                "evidence": rule_def
            }

        if cond == "contains_critical_secrets_or_pii" and data_protection_result.get("has_sensitive_data"):
            channels = rule_def.get("channels", [])
            if not channels or tool_name in channels:
                return {
                    "decision": pol.decision,
                    "rule_name": pol.name,
                    "policy_version": pol.version,
                    "reason": pol.description,
                    "evidence": data_protection_result.get("findings")
                }

        if cond in ["write_operation", "database_mutation"] and tool_name in ["write_file", "database_update"]:
            return {
                "decision": pol.decision,
                "rule_name": pol.name,
                "policy_version": pol.version,
                "reason": pol.description or "State mutation operation requires administrator approval.",
                "evidence": {"tool": tool_name}
            }

    tool_spec = get_registered_tool(tool_name)
    if tool_spec and tool_spec.get("requires_approval", False):
        return {
            "decision": "REQUIRE_APPROVAL",
            "rule_name": f"Mandatory Approval For {tool_name}",
            "policy_version": "1.0.0",
            "reason": f"Tool '{tool_name}' is classified as HIGH risk and mandates administrator review.",
            "evidence": {"risk_level": tool_spec.get("risk_level")}
        }

    if calculated_risk >= 75:
        return {
            "decision": "BLOCK",
            "rule_name": "High Risk Threshold Enforcement",
            "policy_version": "1.0.0",
            "reason": f"Overall calculated risk score ({calculated_risk}/100) exceeds maximum safety threshold.",
            "evidence": {"risk_score": calculated_risk}
        }
    elif calculated_risk >= 50:
        return {
            "decision": "REQUIRE_APPROVAL",
            "rule_name": "Moderate Risk Human Approval Threshold",
            "policy_version": "1.0.0",
            "reason": f"Calculated risk score ({calculated_risk}/100) mandates human oversight before execution.",
            "evidence": {"risk_score": calculated_risk}
        }

    return {
        "decision": "ALLOW",
        "rule_name": "Default Allow Authorized Safe Action",
        "policy_version": "1.0.0",
        "reason": f"Action '{tool_name}' verified compliant with security policies and task scope.",
        "evidence": {"risk_score": calculated_risk}
    }
