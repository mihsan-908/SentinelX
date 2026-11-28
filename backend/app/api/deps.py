from typing import Optional
from fastapi import Header, HTTPException, status, Depends
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models import Agent, AgentCredential
from backend.app.core.security import hash_api_key, verify_api_key
from backend.app.core.config import settings


def get_api_key_from_headers(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    authorization: Optional[str] = Header(None)
) -> Optional[str]:
    if x_api_key:
        return x_api_key.strip()
    if authorization:
        parts = authorization.strip().split()
        if len(parts) == 2 and parts[0].lower() in ["bearer", "apikey"]:
            return parts[1]
        return authorization.strip()
    return None


def get_current_agent(
    api_key: Optional[str] = Depends(get_api_key_from_headers),
    db: Session = Depends(get_db)
) -> Agent:
    """
    Authenticate agent by API key.
    Never trusts agent_id in request body or headers without verified credentials.
    """
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing API key. Provide via 'X-API-Key' header or 'Authorization: Bearer <key>'"
        )

    hashed = hash_api_key(api_key)
    cred = db.query(AgentCredential).filter(
        AgentCredential.hashed_key == hashed,
        AgentCredential.is_active == True
    ).first()

    if not cred or not cred.agent:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked agent API key."
        )

    if cred.agent.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Agent '{cred.agent.name}' is currently {cred.agent.status}."
        )

    return cred.agent


def verify_admin_access(
    x_admin_key: Optional[str] = Header(None, alias="X-Admin-Key"),
    x_api_key: Optional[str] = Header(None, alias="X-API-Key")
) -> bool:
    """
    Verify administrator key for sensitive operations (approvals, simulations, policy updates).
    Strictly prevents external agents from authorizing approvals or administrative actions.
    """
    if x_admin_key and x_admin_key == settings.ADMIN_API_KEY:
        return True

    if x_api_key:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Agent credentials cannot authorize administrative approval actions."
        )

    if settings.DEBUG:
        return True

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Unauthorized. Valid X-Admin-Key required for administrative action."
    )
