from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models import Agent, AgentCredential
from backend.app.schemas import AgentCreate, AgentResponse, AgentWithKeyResponse
from backend.app.core.security import generate_agent_key, hash_api_key, get_key_prefix
from backend.app.websocket.manager import ws_manager

router = APIRouter(prefix="/agents", tags=["Agents"])


@router.post("", response_model=AgentWithKeyResponse, status_code=status.HTTP_201_CREATED)
async def register_agent(payload: AgentCreate, db: Session = Depends(get_db)):
    """
    Register a new AI agent, assign a unique identity and issue an API credential.
    The plain API key is returned ONLY once during registration.
    """
    existing = db.query(Agent).filter(Agent.name == payload.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Agent with name '{payload.name}' already registered."
        )

    agent = Agent(
        name=payload.name,
        description=payload.description,
        role=payload.role,
        trust_level=payload.trust_level,
        status="ACTIVE"
    )
    db.add(agent)
    db.flush()

    raw_api_key = generate_agent_key()
    hashed = hash_api_key(raw_api_key)
    prefix = get_key_prefix(raw_api_key)

    credential = AgentCredential(
        agent_id=agent.id,
        key_prefix=prefix,
        hashed_key=hashed,
        is_active=True
    )
    db.add(credential)
    db.commit()
    db.refresh(agent)

    await ws_manager.broadcast("agent_registered", {
        "agent_id": agent.id,
        "name": agent.name,
        "role": agent.role,
        "trust_level": agent.trust_level
    })

    return AgentWithKeyResponse(
        id=agent.id,
        name=agent.name,
        description=agent.description,
        role=agent.role,
        trust_level=agent.trust_level,
        status=agent.status,
        created_at=agent.created_at,
        updated_at=agent.updated_at,
        api_key=raw_api_key,
        key_prefix=prefix
    )


@router.get("", response_model=List[AgentResponse])
def list_agents(db: Session = Depends(get_db)):
    """List all registered agents and their statuses."""
    return db.query(Agent).order_by(Agent.created_at.desc()).all()


@router.get("/{agent_id}", response_model=AgentResponse)
def get_agent_details(agent_id: str, db: Session = Depends(get_db)):
    """Retrieve full details of an agent by ID."""
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found.")
    return agent
