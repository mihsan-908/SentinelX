"""
SentinelX Data Seeder
Populates initial realistic demo activity for the security operations dashboard.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy.orm import Session
from backend.app.database.session import SessionLocal
from backend.app.database.init_db import init_db
from backend.app.models import Agent, AgentCredential, Task, ToolCall, SecurityEvent, Approval, ToolExecution
from backend.app.core.security import generate_agent_key, hash_api_key, get_key_prefix
from backend.app.simulations.runner import run_scenario_execution
from backend.app.simulations.scenarios import SCENARIOS


def seed_demo_data():
    print("Initializing database and seeding baseline tools...")
    init_db()

    db: Session = SessionLocal()
    try:
        agents_data = [
            {"name": "CustomerSupportBot", "role": "assistant", "trust_level": "STANDARD", "description": "Answers client inquiries and checks ticket statuses"},
            {"name": "CloudOpsEngineer", "role": "engineer", "trust_level": "PRIVILEGED", "description": "Monitors service telemetry and manages cluster deployments"},
            {"name": "FinancialAuditor", "role": "auditor", "trust_level": "STANDARD", "description": "Reviews quarterly revenue sheets and audits compliance"},
            {"name": "UntrustedScraperBot", "role": "researcher", "trust_level": "UNTRUSTED", "description": "Crawls web sources for competitive intelligence"}
        ]

        agent_objs = {}
        for a_info in agents_data:
            existing = db.query(Agent).filter(Agent.name == a_info["name"]).first()
            if not existing:
                agent = Agent(
                    name=a_info["name"],
                    description=a_info["description"],
                    role=a_info["role"],
                    trust_level=a_info["trust_level"],
                    status="ACTIVE"
                )
                db.add(agent)
                db.flush()

                key = generate_agent_key()
                hashed = hash_api_key(key)
                cred = AgentCredential(
                    agent_id=agent.id,
                    key_prefix=get_key_prefix(key),
                    hashed_key=hashed,
                    is_active=True
                )
                db.add(cred)
                agent_objs[a_info["name"]] = agent
            else:
                agent_objs[a_info["name"]] = existing

        db.commit()
        print(f"Seeded {len(agent_objs)} external agents.")

        print("Running initial attack lab scenarios to seed security telemetry...")
        sample_scenarios = SCENARIOS[:8]
        for sc in sample_scenarios:
            run_scenario_execution(sc, db)

        db.commit()
        print("✓ Demo security events, risk distribution, and tool calls seeded successfully!")
        print("SentinelX is ready to run at: http://localhost:8000")

    except Exception as e:
        db.rollback()
        print(f"Error seeding demo data: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
