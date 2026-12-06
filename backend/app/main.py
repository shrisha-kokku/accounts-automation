from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.app.proformas import router as proforma_router
from backend.app.receivables.api import router as receivables_router
from backend.app.receivables.billing_jobs import billing_lifespan
from backend.app.receivables.service import PermissionDenied, RecordMissing, WorkflowConflict


class HealthResponse(BaseModel):
    status: str


app = FastAPI(title="Amaavigo Finance API", lifespan=billing_lifespan)
app.include_router(proforma_router)
app.include_router(receivables_router)


@app.exception_handler(RecordMissing)
async def missing_record(request, error):
    return JSONResponse({"detail": str(error)}, status_code=404)


@app.exception_handler(WorkflowConflict)
async def conflict(request, error):
    return JSONResponse({"detail": str(error)}, status_code=409)


@app.exception_handler(PermissionDenied)
async def permission_denied(request, error):
    return JSONResponse({"detail": str(error)}, status_code=403)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok")
