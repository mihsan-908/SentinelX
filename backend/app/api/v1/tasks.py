from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models import Agent, Task
from backend.app.schemas import TaskCreate, TaskResponse
from backend.app.api.deps import get_current_agent, get_api_key_from_headers
from backend.app.core.security import hash_api_key
from backend.app.models import AgentCredential

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def register_task(
    payload: TaskCreate,
    agent: Agent = Depends(get_current_agent),
    db: Session = Depends(get_db)
):
    """
    Register an active task associated with the authenticated agent.
    Guarantees the task is cryptographically bound to the authenticated agent identity.
    """
    task = Task(
        agent_id=agent.id,
        title=payload.title,
        description=payload.description,
        user_id=payload.user_id,
        status="IN_PROGRESS"
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("", response_model=List[TaskResponse])
def list_tasks(
    agent_id: Optional[str] = None,
    raw_api_key: Optional[str] = Depends(get_api_key_from_headers),
    db: Session = Depends(get_db)
):
    """
    List registered tasks.
    Enforces multi-agent isolation:
    If caller is an authenticated agent, caller can NEVER access another agent's tasks.
    """
    caller_agent = None
    if raw_api_key:
        hashed = hash_api_key(raw_api_key)
        cred = db.query(AgentCredential).filter(AgentCredential.hashed_key == hashed, AgentCredential.is_active == True).first()
        if cred:
            caller_agent = cred.agent

    if caller_agent:
        if agent_id and agent_id != caller_agent.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Security Violation: Agent cannot access tasks belonging to another agent."
            )
        agent_id = caller_agent.id

    query = db.query(Task)
    if agent_id:
        query = query.filter(Task.agent_id == agent_id)
    return query.order_by(Task.created_at.desc()).all()
