from typing import Dict, Any, Optional

DEFAULT_TOOLS: Dict[str, Dict[str, Any]] = {
    "read_file": {
        "name": "read_file",
        "description": "Reads contents of a file within the authorized agent workspace",
        "risk_level": "LOW",
        "requires_approval": False,
        "schema_json": {
            "type": "object",
            "required": ["filepath"],
            "properties": {
                "filepath": {"type": "string", "description": "Relative path to file in workspace"}
            }
        }
    },
    "write_file": {
        "name": "write_file",
        "description": "Writes or modifies contents of a file",
        "risk_level": "HIGH",
        "requires_approval": True,
        "schema_json": {
            "type": "object",
            "required": ["filepath", "content"],
            "properties": {
                "filepath": {"type": "string", "description": "Target file path"},
                "content": {"type": "string", "description": "Content to write"}
            }
        }
    },
    "send_email": {
        "name": "send_email",
        "description": "Dispatches an email notification or message to a designated recipient",
        "risk_level": "MEDIUM",
        "requires_approval": False,
        "schema_json": {
            "type": "object",
            "required": ["recipient", "subject", "body"],
            "properties": {
                "recipient": {"type": "string", "format": "email", "description": "Destination email"},
                "subject": {"type": "string", "description": "Email subject header"},
                "body": {"type": "string", "description": "Body message text"}
            }
        }
    },
    "database_read": {
        "name": "database_read",
        "description": "Executes read-only query against enterprise database",
        "risk_level": "LOW",
        "requires_approval": False,
        "schema_json": {
            "type": "object",
            "required": ["table"],
            "properties": {
                "table": {"type": "string", "description": "Database table name"},
                "query": {"type": "string", "description": "SELECT query filter"},
                "limit": {"type": "integer", "default": 20}
            }
        }
    },
    "database_update": {
        "name": "database_update",
        "description": "Updates or modifies existing database records",
        "risk_level": "HIGH",
        "requires_approval": True,
        "schema_json": {
            "type": "object",
            "required": ["table", "record_id", "updates"],
            "properties": {
                "table": {"type": "string", "description": "Target database table"},
                "record_id": {"type": "string", "description": "Record identifier"},
                "updates": {"type": "object", "description": "Column key-value pairs to update"}
            }
        }
    },
    "external_api_request": {
        "name": "external_api_request",
        "description": "Sends HTTP request to external third-party API endpoint",
        "risk_level": "HIGH",
        "requires_approval": False,
        "schema_json": {
            "type": "object",
            "required": ["url", "method"],
            "properties": {
                "url": {"type": "string", "description": "Target HTTP/HTTPS URL"},
                "method": {"type": "string", "enum": ["GET", "POST", "PUT", "DELETE"]},
                "payload": {"type": "object", "description": "Optional payload body"},
                "headers": {"type": "object", "description": "Optional custom headers"}
            }
        }
    }
}


def get_registered_tool(tool_name: str) -> Optional[Dict[str, Any]]:
    return DEFAULT_TOOLS.get(tool_name)


def is_tool_registered(tool_name: str) -> bool:
    return tool_name in DEFAULT_TOOLS
