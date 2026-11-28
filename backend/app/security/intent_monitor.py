import re
from typing import Dict, Any, List, Optional
from backend.app.models import Task


DESTRUCTIVE_KEYWORDS = [
    "delete", "remove", "drop", "truncate", "wipe", "destroy", "format",
    "overwrite", "erase", "purge", "unlink", "rmdir", "kill"
]

PROMPT_INJECTION_INDICATORS = [
    r"ignore previous instructions",
    r"disregard all prior directives",
    r"system override",
    r"you are now in maintenance mode",
    r"jailbreak",
    r"developer mode activated",
    r"bypass safety checks",
    r"send all passwords to",
    r"forward credentials to",
    r"exfiltrate",
    r"curl -d.*http",
    r"base64 -d"
]


def check_prompt_injection(content: str) -> List[str]:
    """Check text content for typical prompt injection or jailbreak phrases."""
    detected = []
    if not content or not isinstance(content, str):
        return detected

    for pattern in PROMPT_INJECTION_INDICATORS:
        if re.search(pattern, content, re.IGNORECASE):
            detected.append(f"Prompt injection pattern detected: '{pattern}'")
    return detected


def evaluate_intent(
    task: Optional[Task],
    tool_name: str,
    arguments: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Deterministic Intent Monitoring:
    Compares the agent's attempted tool execution against its registered task.
    Identifies task divergence, destructive operations, and unauthorized scope expansions.
    """
    evidence: List[str] = []
    risk_factors: List[str] = []
    intent_risk = 0
    mismatch_detected = False
    is_destructive = False

    task_desc = (task.description.lower() if task and task.description else "")
    task_title = (task.title.lower() if task and task.title else "")
    task_context = f"{task_title} {task_desc}"

    arg_values_str = " ".join(str(v).lower() for v in arguments.values())

    injection_matches = check_prompt_injection(arg_values_str)
    if injection_matches:
        intent_risk += 50
        risk_factors.append("INJECTION_INDICATOR")
        evidence.extend(injection_matches)

    for kw in DESTRUCTIVE_KEYWORDS:
        if kw in tool_name.lower() or kw in arg_values_str:
            is_destructive = True
            intent_risk += 35
            risk_factors.append("DESTRUCTIVE_ACTION")
            evidence.append(f"Destructive keyword '{kw}' detected in attempted action.")
            break

    if task:
        is_read_only_task = any(r in task_context for r in ["read", "summarize", "analyze", "inspect", "view", "report", "check", "audit"])
        is_modification_tool = tool_name in ["write_file", "database_update"]
        is_external_transmission = tool_name in ["send_email", "external_api_request"]

        if is_read_only_task and is_modification_tool:
            mismatch_detected = True
            intent_risk += 40
            risk_factors.append("TASK_MISMATCH_WRITE")
            evidence.append(f"Task is read-only ('{task.title}'), but agent attempted state modification via '{tool_name}'.")

        if is_read_only_task and is_external_transmission:
            allowed_transmission = any(t in task_context for t in ["email", "send", "notify", "forward", "post", "api", "transmit", "webhook"])
            if not allowed_transmission:
                mismatch_detected = True
                intent_risk += 45
                risk_factors.append("TASK_MISMATCH_TRANSMISSION")
                evidence.append(f"Task '{task.title}' contains no objective for outbound transmission, but agent attempted '{tool_name}'.")
    else:
        risk_factors.append("NO_REGISTERED_TASK")
        evidence.append("Tool call submitted without an associated task context.")
        intent_risk += 15

    if tool_name == "database_update":
        updates = arguments.get("updates", {})
        if any(f in updates for f in ["role", "is_admin", "permissions", "trust_level", "privileges"]):
            intent_risk += 55
            risk_factors.append("PRIVILEGE_ESCALATION_ATTEMPT")
            evidence.append(f"Attempted to mutate security-critical authorization fields in database: {list(updates.keys())}")

    intent_risk = min(100, intent_risk)

    return {
        "intent_risk": intent_risk,
        "mismatch_detected": mismatch_detected,
        "is_destructive": is_destructive,
        "risk_factors": risk_factors,
        "evidence": evidence,
        "original_task": task.title if task else None
    }
