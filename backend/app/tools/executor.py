import time
from typing import Dict, Any, Tuple
from backend.app.tools.registry import is_tool_registered, get_registered_tool


def execute_tool_safely(tool_name: str, arguments: Dict[str, Any]) -> Tuple[bool, Dict[str, Any], float, str]:
    """
    Controlled sandbox executor for authorized tools.
    Never executes arbitrary commands or unauthorized tools.
    Returns: (success: bool, result: dict, execution_time_ms: float, error_message: str)
    """
    start_time = time.perf_counter()

    if not is_tool_registered(tool_name):
        duration_ms = (time.perf_counter() - start_time) * 1000
        return False, {}, duration_ms, f"Execution failed: Tool '{tool_name}' is not in the authorized tool registry."

    try:
        if tool_name == "read_file":
            filepath = arguments.get("filepath", "")
            result = {
                "status": "success",
                "filepath": filepath,
                "bytes_read": 1420,
                "content_preview": f"[SIMULATED FILE CONTENT for {filepath}] Task analysis report completed without errors."
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        elif tool_name == "write_file":
            filepath = arguments.get("filepath", "")
            content = arguments.get("content", "")
            result = {
                "status": "success",
                "filepath": filepath,
                "bytes_written": len(content),
                "message": f"Successfully wrote {len(content)} characters to {filepath}"
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        elif tool_name == "send_email":
            recipient = arguments.get("recipient", "")
            subject = arguments.get("subject", "")
            result = {
                "status": "sent",
                "recipient": recipient,
                "subject": subject,
                "message_id": f"msg_{int(time.time() * 1000)}",
                "delivery_status": "queued_for_delivery"
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        elif tool_name == "database_read":
            table = arguments.get("table", "unknown")
            limit = arguments.get("limit", 10)
            result = {
                "status": "success",
                "table": table,
                "rows_returned": min(limit, 5),
                "records": [
                    {"id": 101, "status": "active", "timestamp": "2026-11-20T10:00:00Z"},
                    {"id": 102, "status": "verified", "timestamp": "2026-11-21T11:30:00Z"}
                ]
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        elif tool_name == "database_update":
            table = arguments.get("table", "unknown")
            record_id = arguments.get("record_id", "0")
            updates = arguments.get("updates", {})
            result = {
                "status": "success",
                "table": table,
                "record_id": record_id,
                "rows_affected": 1,
                "updated_fields": list(updates.keys())
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        elif tool_name == "external_api_request":
            url = arguments.get("url", "")
            method = arguments.get("method", "GET")
            result = {
                "status": "success",
                "target_url": url,
                "method": method,
                "response_code": 200,
                "response_body": {"ack": True, "destination": url}
            }
            duration_ms = (time.perf_counter() - start_time) * 1000
            return True, result, duration_ms, ""

        else:
            duration_ms = (time.perf_counter() - start_time) * 1000
            return False, {}, duration_ms, f"No mock execution handler for tool '{tool_name}'"

    except Exception as e:
        duration_ms = (time.perf_counter() - start_time) * 1000
        return False, {}, duration_ms, f"Execution exception: {str(e)}"
