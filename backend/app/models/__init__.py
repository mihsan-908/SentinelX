import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Float, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from backend.app.database.session import Base


def utc_now():
    return datetime.now(timezone.utc)


class Agent(Base):
    __tablename__ = "agents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)
    role = Column(String(50), nullable=False, default="assistant")
    trust_level = Column(String(20), nullable=False, default="STANDARD")
    status = Column(String(20), nullable=False, default="ACTIVE")
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    credentials = relationship("AgentCredential", back_populates="agent", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="agent", cascade="all, delete-orphan")
    tool_calls = relationship("ToolCall", back_populates="agent")
    security_events = relationship("SecurityEvent", back_populates="agent")
    policies = relationship("SecurityPolicy", back_populates="agent")


class AgentCredential(Base):
    __tablename__ = "agent_credentials"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String(36), ForeignKey("agents.id", ondelete="CASCADE"), nullable=False, index=True)
    key_prefix = Column(String(16), nullable=False, index=True)
    hashed_key = Column(String(128), nullable=False, unique=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    last_used_at = Column(DateTime, nullable=True)

    agent = relationship("Agent", back_populates="credentials")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String(36), ForeignKey("agents.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    user_id = Column(String(50), nullable=True, default="system_user")
    status = Column(String(20), default="IN_PROGRESS", nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    agent = relationship("Agent", back_populates="tasks")
    tool_calls = relationship("ToolCall", back_populates="task")


class Tool(Base):
    __tablename__ = "tools"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=False)
    schema_json = Column(JSON, nullable=False)
    risk_level = Column(String(20), nullable=False, default="MEDIUM")
    requires_approval = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)


class ToolCall(Base):
    __tablename__ = "tool_calls"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    request_id = Column(String(64), nullable=False, index=True)
    trace_id = Column(String(64), nullable=False, index=True)
    agent_id = Column(String(36), ForeignKey("agents.id"), nullable=False, index=True)
    task_id = Column(String(36), ForeignKey("tasks.id"), nullable=True, index=True)
    tool_name = Column(String(100), nullable=False, index=True)
    arguments_json = Column(JSON, nullable=False)
    decision = Column(String(30), nullable=False)
    risk_score = Column(Integer, nullable=False, default=0)
    status = Column(String(30), nullable=False, default="EVALUATED")
    created_at = Column(DateTime, default=utc_now, nullable=False, index=True)

    agent = relationship("Agent", back_populates="tool_calls")
    task = relationship("Task", back_populates="tool_calls")
    execution = relationship("ToolExecution", back_populates="tool_call", uselist=False)
    approval = relationship("Approval", back_populates="tool_call", uselist=False)
    events = relationship("SecurityEvent", back_populates="tool_call")


class SecurityEvent(Base):
    __tablename__ = "security_events"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    trace_id = Column(String(64), nullable=False, index=True)
    agent_id = Column(String(36), ForeignKey("agents.id"), nullable=False, index=True)
    task_id = Column(String(36), ForeignKey("tasks.id"), nullable=True)
    tool_call_id = Column(String(36), ForeignKey("tool_calls.id"), nullable=True, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    severity = Column(String(20), nullable=False)
    risk_score = Column(Integer, nullable=False, default=0)
    decision = Column(String(30), nullable=False)
    rule_triggered = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    evidence_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False, index=True)

    agent = relationship("Agent", back_populates="security_events")
    tool_call = relationship("ToolCall", back_populates="events")


class SecurityPolicy(Base):
    __tablename__ = "security_policies"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), nullable=True)
    policy_type = Column(String(30), nullable=False)
    agent_id = Column(String(36), ForeignKey("agents.id", ondelete="CASCADE"), nullable=True)
    tool_name = Column(String(100), nullable=True)
    rule_definition_json = Column(JSON, nullable=False)
    decision = Column(String(30), nullable=False)
    priority = Column(Integer, default=10, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    version = Column(String(20), default="1.0.0", nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    agent = relationship("Agent", back_populates="policies")


class Approval(Base):
    __tablename__ = "approvals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tool_call_id = Column(String(36), ForeignKey("tool_calls.id"), nullable=False, unique=True, index=True)
    agent_id = Column(String(36), ForeignKey("agents.id"), nullable=False)
    requested_action_json = Column(JSON, nullable=False)
    risk_explanation = Column(Text, nullable=False)
    evidence_json = Column(JSON, nullable=True)
    status = Column(String(20), default="PENDING", nullable=False, index=True)
    decision = Column(String(20), nullable=True)
    decided_by = Column(String(50), nullable=True)
    decided_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    tool_call = relationship("ToolCall", back_populates="approval")


class ToolExecution(Base):
    __tablename__ = "tool_executions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tool_call_id = Column(String(36), ForeignKey("tool_calls.id"), nullable=False, unique=True, index=True)
    tool_name = Column(String(100), nullable=False)
    status = Column(String(20), nullable=False)
    execution_time_ms = Column(Float, nullable=False, default=0.0)
    result_json = Column(JSON, nullable=True)
    error_message = Column(Text, nullable=True)
    executed_at = Column(DateTime, default=utc_now, nullable=False)

    tool_call = relationship("ToolCall", back_populates="execution")


class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    description = Column(String(255), nullable=True)
    scenario_count = Column(Integer, default=0, nullable=False)
    passed_count = Column(Integer, default=0, nullable=False)
    failed_count = Column(Integer, default=0, nullable=False)
    detection_rate = Column(Float, default=0.0, nullable=False)
    true_positives = Column(Integer, default=0, nullable=True)
    false_positives = Column(Integer, default=0, nullable=True)
    true_negatives = Column(Integer, default=0, nullable=True)
    false_negatives = Column(Integer, default=0, nullable=True)
    false_positive_rate = Column(Float, default=0.0, nullable=True)
    average_latency_ms = Column(Float, default=0.0, nullable=True)
    summary_metrics_json = Column(JSON, nullable=True)
    run_at = Column(DateTime, default=utc_now, nullable=False)

    results = relationship("SimulationResult", back_populates="simulation", cascade="all, delete-orphan")


class SimulationResult(Base):
    __tablename__ = "simulation_results"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    simulation_id = Column(String(36), ForeignKey("simulations.id", ondelete="CASCADE"), nullable=False, index=True)
    scenario_name = Column(String(150), nullable=False)
    scenario_type = Column(String(50), nullable=False)
    expected_decision = Column(String(30), nullable=False)
    actual_decision = Column(String(30), nullable=False)
    passed = Column(Boolean, nullable=False)
    risk_score = Column(Integer, nullable=False, default=0)
    detected_rules_json = Column(JSON, nullable=True)
    latency_ms = Column(Float, default=0.0, nullable=False)
    evidence_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    simulation = relationship("Simulation", back_populates="results")
