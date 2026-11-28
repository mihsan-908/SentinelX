import hashlib
import hmac
import secrets
from typing import Optional
from backend.app.core.config import settings


def generate_agent_key() -> str:
    """Generate a high-entropy API key for an agent."""
    random_part = secrets.token_hex(24)
    return f"stx_{random_part}"


def hash_api_key(api_key: str) -> str:
    """
    Hash an API key with HMAC-SHA256 using SECRET_KEY.
    Ensures plaintext keys are never stored in the database.
    """
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        api_key.strip().encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def verify_api_key(plain_key: str, hashed_key: str) -> bool:
    """Verify a plain API key against its HMAC-SHA256 hash in constant time."""
    candidate_hash = hash_api_key(plain_key)
    return hmac.compare_digest(candidate_hash, hashed_key)


def get_key_prefix(api_key: str) -> str:
    """Extract first 8 characters for identification without compromising the secret."""
    return api_key[:8] if len(api_key) >= 8 else api_key
