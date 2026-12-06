from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from backend.app.receivables.identity import DemoIdentity, identify
from backend.app.receivables.documents import render_proforma
from backend.app.receivables.schemas import BillingInput, ContractInput, CustomerInput, ProformaInput, ReturnCustomerInput
from backend.app.receivables.service import PermissionDenied, Receivables, RecordMissing, WorkflowConflict
from backend.app.receivables.storage import BillingEvent, Contract, Customer, Proforma, engine


router = APIRouter(prefix="/api/v1", tags=["Receivables demo"])


def workflow(identity: Annotated[DemoIdentity, Depends(identify)]):
    with Session(engine()) as session:
        yield Receivables(session, identity)


Workflow = Annotated[Receivables, Depends(workflow)]


def fields(record, *names):
    return {name: getattr(record, name) for name in ("id", *names)}


def proforma_fields(record):
    return fields(record, "billing_event_id", "subtotal", "status", "prepared_by", "reviewed_by", "reviewed_at", "review_note")


def billing_fields(record):
    return fields(record, "contract_id", "due_date", "description", "quantity", "unit_price", "automatic_proforma")


def customer_fields(record):
    return fields(record, "name", "reference", "billing_address", "credit_days", "status",
                  "prepared_by", "reviewed_by", "reviewed_at", "review_note")


def contract_fields(record):
    return fields(record, "customer_id", "reference", "description", "starts_on", "ends_on",
                  "currency", "agreed_amount", "status", "prepared_by", "reviewed_by",
                  "reviewed_at", "review_note")


@router.get("/workspace")
def workspace(service: Workflow):
    def rows(model, serialize):
        return [serialize(row) for row in service.session.scalars(service.scoped(model).order_by(model.id))]

    return {
        "workspace": service.identity.workspace,
        "can_review": service.identity.can_review,
        "customers": rows(Customer, customer_fields),
        "contracts": rows(Contract, contract_fields),
        "billing_events": rows(BillingEvent, billing_fields),
        "proformas": rows(Proforma, proforma_fields),
    }


@router.post("/customers", status_code=201)
def create_customer(data: CustomerInput, service: Workflow):
    return customer_fields(service.register_customer(data))


@router.post("/customers/{record_id}/approve")
def approve_customer(record_id: UUID, service: Workflow):
    return customer_fields(service.review_customer(record_id))


@router.post("/customers/{record_id}/return")
def return_customer(record_id: UUID, data: ReturnCustomerInput, service: Workflow):
    return customer_fields(service.review_customer(record_id, data.reason))


@router.post("/customers/{record_id}/resubmit")
def resubmit_customer(record_id: UUID, data: CustomerInput, service: Workflow):
    return customer_fields(service.resubmit_customer(record_id, data))


@router.post("/contracts", status_code=201)
def create_contract(data: ContractInput, service: Workflow):
    return contract_fields(service.register_contract(data))


@router.post("/contracts/{record_id}/approve")
def approve_contract(record_id: UUID, service: Workflow):
    return contract_fields(service.review_contract(record_id))


@router.post("/contracts/{record_id}/return")
def return_contract(record_id: UUID, data: ReturnCustomerInput, service: Workflow):
    return contract_fields(service.review_contract(record_id, data.reason))


@router.post("/contracts/{record_id}/resubmit")
def resubmit_contract(record_id: UUID, data: ContractInput, service: Workflow):
    return contract_fields(service.resubmit_contract(record_id, data))


@router.post("/billing-events", status_code=201)
def create_billing_event(data: BillingInput, service: Workflow):
    record = service.schedule_billing(data)
    return billing_fields(record)


@router.post("/proformas", status_code=201)
def create_proforma(data: ProformaInput, service: Workflow):
    return proforma_fields(service.prepare(data.billing_event_id))


@router.get("/proformas/{record_id}/print", response_class=HTMLResponse)
def print_proforma(record_id: UUID, service: Workflow):
    proforma = service.get(Proforma, record_id)
    if proforma.status != "Approved" or not proforma.reviewed_by or not proforma.reviewed_at:
        raise WorkflowConflict("Finance approval is required before printing a proforma")
    event = service.get(BillingEvent, proforma.billing_event_id)
    contract = service.get(Contract, event.contract_id)
    customer = service.get(Customer, contract.customer_id)
    return HTMLResponse(
        render_proforma(proforma, event, contract, customer),
        headers={"Cache-Control": "no-store"},
    )


@router.post("/proformas/{record_id}/return")
def return_proforma(record_id: UUID, data: ReturnCustomerInput, service: Workflow):
    return proforma_fields(service.transition(record_id, "return", reason=data.reason))


@router.post("/proformas/{record_id}/{action}")
def transition(record_id: UUID, action: Literal["submit", "approve"], service: Workflow):
    return proforma_fields(service.transition(record_id, action))
