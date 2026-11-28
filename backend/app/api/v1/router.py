from fastapi import APIRouter
from backend.app.api.v1.agents import router as agents_router
from backend.app.api.v1.tasks import router as tasks_router
from backend.app.api.v1.tool_calls import router as tool_calls_router
from backend.app.api.v1.events import router as events_router
from backend.app.api.v1.approvals import router as approvals_router
from backend.app.api.v1.dashboard import router as dashboard_router
from backend.app.api.v1.simulations import router as simulations_router
from backend.app.api.v1.reports import router as reports_router

api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(agents_router)
api_v1_router.include_router(tasks_router)
api_v1_router.include_router(tool_calls_router)
api_v1_router.include_router(events_router)
api_v1_router.include_router(approvals_router)
api_v1_router.include_router(dashboard_router)
api_v1_router.include_router(simulations_router)
api_v1_router.include_router(reports_router)
