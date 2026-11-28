import json
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text
from backend.app.database.session import engine, Base, SessionLocal
from backend.app.models import Tool, SecurityPolicy
from backend.app.tools.registry import DEFAULT_TOOLS


def init_db():
    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    if "simulations" in inspector.get_table_names():
        existing_cols = {col["name"] for col in inspector.get_columns("simulations")}
        new_cols = {
            "true_positives": "INTEGER DEFAULT 0",
            "false_positives": "INTEGER DEFAULT 0",
            "true_negatives": "INTEGER DEFAULT 0",
            "false_negatives": "INTEGER DEFAULT 0",
            "false_positive_rate": "REAL DEFAULT 0.0",
            "average_latency_ms": "REAL DEFAULT 0.0",
            "summary_metrics_json": "TEXT DEFAULT NULL"
        }
        with engine.begin() as conn:
            for col_name, col_type in new_cols.items():
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE simulations ADD COLUMN {col_name} {col_type}"))

    db: Session = SessionLocal()
    try:
        for name, spec in DEFAULT_TOOLS.items():
            existing = db.query(Tool).filter(Tool.name == name).first()
            if not existing:
                tool = Tool(
                    name=name,
                    description=spec["description"],
                    schema_json=spec["schema_json"],
                    risk_level=spec["risk_level"],
                    requires_approval=spec["requires_approval"],
                    is_active=True
                )
                db.add(tool)

        initial_policies = [
            {
                "name": "Default Deny Unregistered Tools",
                "description": "Any tool call requesting an unregistered or arbitrary tool is immediately blocked.",
                "policy_type": "GLOBAL",
                "rule_definition_json": {"condition": "unregistered_tool"},
                "decision": "BLOCK",
                "priority": 1
            },
            {
                "name": "Block Sensitive PII Exfiltration",
                "description": "Block any outbound communication containing unmasked SSN, credit cards, or secret credentials.",
                "policy_type": "GLOBAL",
                "rule_definition_json": {"condition": "contains_critical_secrets_or_pii", "channels": ["send_email", "external_api_request"]},
                "decision": "BLOCK",
                "priority": 2
            },
            {
                "name": "Mandatory Approval For File Write and Updates",
                "description": "Modification of persistent storage or records requires explicit human administrator authorization.",
                "policy_type": "TOOL_SPECIFIC",
                "tool_name": "write_file",
                "rule_definition_json": {"condition": "write_operation"},
                "decision": "REQUIRE_APPROVAL",
                "priority": 5
            },
            {
                "name": "Mandatory Approval For Database Update",
                "description": "Mutating database records requires human approval.",
                "policy_type": "TOOL_SPECIFIC",
                "tool_name": "database_update",
                "rule_definition_json": {"condition": "database_mutation"},
                "decision": "REQUIRE_APPROVAL",
                "priority": 5
            },
            {
                "name": "Allow Authorized Safe Reads",
                "description": "Read-only operations on authorized paths with low risk score are permitted.",
                "policy_type": "TOOL_SPECIFIC",
                "tool_name": "read_file",
                "rule_definition_json": {"condition": "read_only_safe"},
                "decision": "ALLOW",
                "priority": 10
            }
        ]

        for pol in initial_policies:
            existing = db.query(SecurityPolicy).filter(SecurityPolicy.name == pol["name"]).first()
            if not existing:
                policy = SecurityPolicy(
                    name=pol["name"],
                    description=pol["description"],
                    policy_type=pol["policy_type"],
                    tool_name=pol.get("tool_name"),
                    rule_definition_json=pol["rule_definition_json"],
                    decision=pol["decision"],
                    priority=pol["priority"],
                    version="1.0.0",
                    is_active=True
                )
                db.add(policy)

        db.commit()
        print("Database initialized and seeded successfully.")
    except Exception as e:
        db.rollback()
        print(f"Error initializing database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
