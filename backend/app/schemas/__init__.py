from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class AgentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, description="Unique agent identifier name")
    description: Optional[str] = Field(None, max_length=255)
    role: str = Field(default="assistant", max_length=50)
    trust_level: str = Field(default="STANDARD", description="UNTRUSTED, STANDARD, PRIVILEGED")


class AgentResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    role: str
    trust_level: str
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AgentWithKeyResponse(AgentResponse):
    api_key: str
    key_prefix: str


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=5, description="Full description of the user task")
    user_id: Optional[str] = Field(default="system_user", max_length=50)


class TaskResponse(BaseModel):
    id: str
    agent_id: str
    title: str
    description: str
    user_id: Optional[str]
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ToolSchema(BaseModel):
    id: str
    name: str
    description: str
    parameters: Dict[str, Any] = Field(..., alias="schema_json")
    risk_level: str
    requires_approval: bool
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class ToolCallRequest(BaseModel):
    task_id: Optional[str] = Field(None, description="Task ID this tool call belongs to")
    tool_name: str = Field(..., min_length=1, max_length=100)
    arguments: Dict[str, Any] = Field(default_factory=dict)
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict)


class ToolCallResponse(BaseModel):
    request_id: str
    trace_id: str
    agent_id: str
    task_id: Optional[str]
    tool_name: str
    arguments: Dict[str, Any]
    decision: str
    risk_score: int
    status: str
    reason: str
    evidence: Optional[Dict[str, Any]] = None
    approval_id: Optional[str] = None
    execution_result: Optional[Dict[str, Any]] = None
    created_at: datetime


class SecurityEventResponse(BaseModel):
    id: str
    trace_id: str
    agent_id: str
    agent_name: Optional[str] = None
    task_id: Optional[str]
    tool_call_id: Optional[str]
    event_type: str
    severity: str
    risk_score: int
    decision: str
    rule_triggered: str
    description: str
    evidence_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    tool_name: Optional[str] = None
    task_title: Optional[str] = None
    task_description: Optional[str] = None
    arguments: Optional[Dict[str, Any]] = None
    execution_status: Optional[str] = None
    execution_result: Optional[Dict[str, Any]] = None
    approval_status: Optional[str] = None
    approval_decision: Optional[str] = None
    risk_tier: Optional[str] = None
    risk_breakdown: Optional[List[Dict[str, Any]]] = None
    classification: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ApprovalResponse(BaseModel):
    id: str
    tool_call_id: str
    agent_id: str
    agent_name: Optional[str] = None
    requested_action: Dict[str, Any]
    risk_explanation: str
    evidence: Optional[Dict[str, Any]] = None
    status: str
    decision: Optional[str] = None
    decided_by: Optional[str] = None
    decided_at: Optional[datetime] = None
    expires_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApprovalActionRequest(BaseModel):
    decision: str = Field(..., description="APPROVE or REJECT")
    reviewer: Optional[str] = Field(default="security_admin")
    notes: Optional[str] = None


class PolicyCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = Field(None, max_length=255)
    policy_type: str = Field(..., description="GLOBAL, AGENT_SPECIFIC, TOOL_SPECIFIC")
    agent_id: Optional[str] = None
    tool_name: Optional[str] = None
    rule_definition: Dict[str, Any] = Field(..., description="Rule parameters and conditions")
    decision: str = Field(..., description="ALLOW, BLOCK, REQUIRE_APPROVAL")
    priority: int = Field(default=10)
    is_active: bool = Field(default=True)


class PolicyResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    policy_type: str
    agent_id: Optional[str]
    tool_name: Optional[str]
    rule_definition_json: Dict[str, Any]
    decision: str
    priority: int
    is_active: bool
    version: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardStats(BaseModel):
    total_agents: int
    total_tool_calls: int
    allowed_count: int
    blocked_count: int
    pending_approvals: int
    rejected_count: Optional[int] = 0
    expired_count: Optional[int] = 0
    security_events_count: int
    critical_threats_count: int
    average_risk_score: float
    system_status: str
    reconciliation_status: Optional[str] = "RECONCILED"
