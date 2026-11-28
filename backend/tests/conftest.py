import pytest
from starlette.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.main import app
from backend.app.database.session import Base, get_db
from backend.app.models import Tool, SecurityPolicy
from backend.app.tools.registry import DEFAULT_TOOLS

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_sentinelx.db"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def seed_test_defaults(db):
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


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    seed_test_defaults(db)
    db.close()
    yield


@pytest.fixture
def client():
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
