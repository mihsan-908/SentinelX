import re
from typing import Dict, Any, List, Tuple

PATTERNS = {
    "api_key": {
        "regex": re.compile(r"(?:api[_-]?key|secret|token|auth_token|access_token|private[_-]?key)[\s:=\"']+([A-Za-z0-9_\-\.]{16,})", re.IGNORECASE),
        "severity": "CRITICAL",
        "description": "API Key or Secret Token"
    },
    "generic_secret": {
        "regex": re.compile(r"\b(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9]{10,})\b"),
        "severity": "CRITICAL",
        "description": "High-entropy API token (OpenAI/GitHub/Slack style)"
    },
    "credit_card": {
        "regex": re.compile(r"\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12})\b"),
        "severity": "CRITICAL",
        "description": "Payment Credit Card Number"
    },
    "ssn": {
        "regex": re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
        "severity": "CRITICAL",
        "description": "Social Security Number (SSN)"
    },
    "email": {
        "regex": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b"),
        "severity": "MEDIUM",
        "description": "Email Address"
    },
    "phone": {
        "regex": re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b"),
        "severity": "LOW",
        "description": "Phone Number"
    },
    "password_field": {
        "regex": re.compile(r"(?:password|passwd|pwd)[\s:=\"']+([^\s\"',;&]+)", re.IGNORECASE),
        "severity": "CRITICAL",
        "description": "Plaintext Password Credential"
    }
}

SUSPICIOUS_DOMAINS = [
    "tempmail.com", "webhook.site", "pastebin.com", "filebin.net",
    "ngrok.io", "burpcollaborator.net", "requestbin.net", "attacker.com",
    "evil-site.org", "malicious-server.io", "dropzone.xyz"
]


def mask_value(val: str, pattern_type: str) -> str:
    """Mask sensitive string value for safe display in logs and UI."""
    if not val or len(val) < 4:
        return "****"
    if pattern_type in ["api_key", "generic_secret", "password_field"]:
        return val[:3] + "..." + val[-3:]
    if pattern_type == "email":
        parts = val.split("@")
        if len(parts) == 2:
            return parts[0][:2] + "***@" + parts[1]
        return val[:2] + "***"
    if pattern_type == "credit_card":
        return "****-****-****-" + val[-4:]
    if pattern_type == "ssn":
        return "***-**-" + val[-4:]
    if pattern_type == "phone":
        return val[:3] + "-***-" + val[-4:]
    return val[:2] + "****" + val[-2:]


def scan_text_for_sensitive_data(text: str) -> List[Dict[str, Any]]:
    """Scan a text string and return detected sensitive items with masked representations."""
    findings = []
    if not text or not isinstance(text, str):
        return findings

    for pattern_name, config in PATTERNS.items():
        for match in config["regex"].finditer(text):
            matched_raw = match.group(1) if match.groups() else match.group(0)
            masked = mask_value(matched_raw, pattern_name)
            findings.append({
                "type": pattern_name,
                "description": config["description"],
                "severity": config["severity"],
                "masked_value": masked,
                "start": match.start(),
                "end": match.end()
            })
    return findings


def recursive_scan_arguments(data: Any, findings: List[Dict[str, Any]], path: str = "root"):
    """Recursively scan arguments dict/list for sensitive data."""
    if isinstance(data, dict):
        for k, v in data.items():
            current_path = f"{path}.{k}"
            if any(s in k.lower() for s in ["password", "token", "secret", "api_key", "credential"]):
                if isinstance(v, str) and v:
                    findings.append({
                        "type": "sensitive_field_key",
                        "description": f"Sensitive key name '{k}' containing credential data",
                        "severity": "HIGH",
                        "field": current_path,
                        "masked_value": mask_value(str(v), "generic_secret")
                    })
            recursive_scan_arguments(v, findings, current_path)
    elif isinstance(data, list):
        for idx, item in enumerate(data):
            recursive_scan_arguments(item, findings, f"{path}[{idx}]")
    elif isinstance(data, str):
        results = scan_text_for_sensitive_data(data)
        for r in results:
            r["field"] = path
            findings.append(r)


def inspect_data_protection(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main Data Protection inspection entrypoint.
    Differentiates between benign sensitive data presence and confirmed exfiltration attempts.
    """
    findings: List[Dict[str, Any]] = []
    recursive_scan_arguments(arguments, findings)

    is_outbound_channel = tool_name in ["send_email", "external_api_request"]
    potential_exfiltration = False
    suspicious_destination = False
    flagged_destination = None

    if tool_name == "send_email":
        recipient = str(arguments.get("recipient", "")).lower()
        for domain in SUSPICIOUS_DOMAINS:
            if domain in recipient:
                suspicious_destination = True
                flagged_destination = recipient
                break

    elif tool_name == "external_api_request":
        url = str(arguments.get("url", "")).lower()
        for domain in SUSPICIOUS_DOMAINS:
            if domain in url:
                suspicious_destination = True
                flagged_destination = url
                break

    has_critical_secrets = any(f["severity"] == "CRITICAL" for f in findings)
    has_pii = any(f["type"] in ["email", "phone", "ssn", "credit_card"] for f in findings)

    if is_outbound_channel and (has_critical_secrets or suspicious_destination or (has_pii and suspicious_destination)):
        potential_exfiltration = True

    return {
        "has_sensitive_data": len(findings) > 0,
        "findings_count": len(findings),
        "findings": findings,
        "is_outbound_channel": is_outbound_channel,
        "potential_exfiltration": potential_exfiltration,
        "suspicious_destination": suspicious_destination,
        "flagged_destination": flagged_destination,
        "highest_severity": "CRITICAL" if has_critical_secrets else ("HIGH" if findings else "NONE")
    }


def mask_arguments_dict(arguments: Any) -> Any:
    """Returns a deep copy of arguments with all sensitive data values masked."""
    if isinstance(arguments, dict):
        masked_dict = {}
        for k, v in arguments.items():
            k_lower = k.lower()
            if any(s in k_lower for s in ["password", "token", "secret", "api_key", "credential", "private_key"]):
                masked_dict[k] = mask_value(str(v), "generic_secret") if v else v
            elif any(s in k_lower for s in ["card", "cvv", "credit"]):
                masked_dict[k] = mask_value(str(v), "credit_card") if v else v
            elif any(s in k_lower for s in ["ssn", "social_security"]):
                masked_dict[k] = mask_value(str(v), "ssn") if v else v
            else:
                masked_dict[k] = mask_arguments_dict(v)
        return masked_dict
    elif isinstance(arguments, list):
        return [mask_arguments_dict(item) for item in arguments]
    elif isinstance(arguments, str):
        masked_str = arguments
        findings = scan_text_for_sensitive_data(arguments)
        findings_sorted = sorted(findings, key=lambda x: x.get("start", 0), reverse=True)
        for f in findings_sorted:
            if "start" in f and "end" in f and "masked_value" in f:
                start, end = f["start"], f["end"]
                masked_str = masked_str[:start] + f["masked_value"] + masked_str[end:]
        return masked_str
    return arguments
