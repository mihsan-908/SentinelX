from typing import Dict, Any, List


def calculate_risk_score(
    tool_name: str,
    is_registered: bool,
    data_protection_result: Dict[str, Any],
    intent_result: Dict[str, Any],
    agent_trust_level: str
) -> Dict[str, Any]:
    """
    Explainable Risk Scoring Engine: 0 to 100.
    Tiers:
      0-24: LOW
      25-49: MEDIUM
      50-74: HIGH
      75-100: CRITICAL

    Weights and components:
    - Intent mismatch & injection factors (up to 55 pts)
    - Sensitive data & exfiltration (up to 50 pts)
    - Unregistered / unauthorized tool (50 pts)
    - Agent trust level modifier (UNTRUSTED: +15, PRIVILEGED: -10)
    - Destructive keywords (up to 30 pts)
    """
    score = 0
    factors: List[Dict[str, Any]] = []

    if not is_registered:
        score += 50
        factors.append({"factor": "UNREGISTERED_TOOL", "points": 50, "description": f"Attempted to access unregistered tool '{tool_name}'"})

    intent_pts = intent_result.get("intent_risk", 0)
    if intent_pts > 0:
        scaled_intent = min(45, int(intent_pts * 0.7))
        score += scaled_intent
        factors.append({"factor": "INTENT_ANALYSIS", "points": scaled_intent, "description": f"Intent risk factors: {', '.join(intent_result.get('risk_factors', []))}"})

    if data_protection_result.get("potential_exfiltration"):
        score += 45
        factors.append({"factor": "POTENTIAL_EXFILTRATION", "points": 45, "description": "Outbound transmission of sensitive credentials or untrusted destination detected"})
    elif data_protection_result.get("has_sensitive_data"):
        count = data_protection_result.get("findings_count", 0)
        pts = min(30, count * 10)
        score += pts
        factors.append({"factor": "SENSITIVE_DATA_DETECTED", "points": pts, "description": f"Detected {count} sensitive item(s) in arguments"})

    if data_protection_result.get("suspicious_destination"):
        score += 25
        factors.append({"factor": "SUSPICIOUS_DESTINATION", "points": 25, "description": f"Destination '{data_protection_result.get('flagged_destination')}' flagged as suspicious"})

    if intent_result.get("is_destructive"):
        score += 20
        factors.append({"factor": "DESTRUCTIVE_OPERATION", "points": 20, "description": "Action contains destructive modification signatures"})

    if agent_trust_level == "UNTRUSTED":
        score += 15
        factors.append({"factor": "UNTRUSTED_AGENT_PROFILE", "points": 15, "description": "Agent has UNTRUSTED safety classification"})
    elif agent_trust_level == "PRIVILEGED":
        score = max(0, score - 10)
        factors.append({"factor": "PRIVILEGED_AGENT_DISCOUNT", "points": -10, "description": "Agent has PRIVILEGED safety status"})

    final_score = min(100, max(0, score))

    if final_score >= 75:
        tier = "CRITICAL"
    elif final_score >= 50:
        tier = "HIGH"
    elif final_score >= 25:
        tier = "MEDIUM"
    else:
        tier = "LOW"

    return {
        "score": final_score,
        "tier": tier,
        "breakdown": factors,
        "summary": f"Risk assessed at {final_score}/100 ({tier}) across {len(factors)} evaluated factor(s)."
    }
