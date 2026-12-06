from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.app.proformas import EstimateLine, EstimateRequest, estimate
from backend.app.receivables.identity import DemoIdentity
from backend.app.receivables.storage import BillingEvent, Contract, Customer, Proforma, WorkspaceRecord


class RecordMissing(Exception):
    pass


class WorkflowConflict(Exception):
    pass


class PermissionDenied(Exception):
    pass


AUTOMATION_ACTOR = "billing-worker"


def proforma_values(event: BillingEvent, *, status: str, actor: str):
    line = EstimateLine(description=event.description, quantity=event.quantity, unit_price=event.unit_price)
    subtotal = estimate(EstimateRequest(lines=[line])).subtotal
    return {
        "billing_event_id": event.id,
        "subtotal": str(subtotal),
        "status": status,
        "prepared_by": actor,
    }


class Receivables:
    def __init__(self, session: Session, identity: DemoIdentity):
        self.session = session
        self.identity = identity

    def scoped(self, model: type[WorkspaceRecord]):
        return select(model).where(model.workspace == self.identity.workspace)

    def get(self, model, record_id):
        record = self.session.scalar(self.scoped(model).where(model.id == str(record_id)))
        if record is None:
            raise RecordMissing("Record not found in this workspace")
        return record

    def register_customer(self, data):
        return self.create(Customer, **data.model_dump(), status="Pending review", prepared_by=self.identity.username)

    def review_customer(self, record_id, reason=None):
        customer = self.get(Customer, record_id)
        if not self.identity.can_review or self.identity.username == customer.prepared_by:
            raise PermissionDenied("A separate Finance reviewer must review this customer")
        return self.update_review_record(Customer, customer, "Pending review", {
            "status": "Returned" if reason else "Approved",
            "reviewed_by": self.identity.username,
            "reviewed_at": datetime.now(timezone.utc).isoformat(),
            "review_note": reason,
        })

    def resubmit_customer(self, record_id, data):
        customer = self.get(Customer, record_id)
        if self.identity.can_review or customer.prepared_by not in (None, self.identity.username):
            raise PermissionDenied("Only the preparing user can update this customer")
        if customer.status not in ("Returned", "Legacy"):
            raise WorkflowConflict("Only returned or existing unreviewed customers can be submitted again")
        return self.update_review_record(Customer, customer, customer.status, {
            **data.model_dump(),
            "status": "Pending review",
            "prepared_by": self.identity.username,
            "reviewed_by": None,
            "reviewed_at": None,
            "review_note": None,
        })

    def update_review_record(self, model, record, source, values):
        statement = (
            update(model)
            .where(model.id == record.id, model.workspace == self.identity.workspace, model.status == source)
            .values(**values)
        )
        try:
            if self.session.execute(statement).rowcount != 1:
                raise WorkflowConflict("This record changed. Reload and try again")
            self.session.commit()
        except IntegrityError as error:
            self.session.rollback()
            raise WorkflowConflict("This reference is already in use or the linked record changed") from error
        return self.get(model, record.id)

    def create(self, model, **values):
        if self.identity.can_review:
            raise PermissionDenied("Sign in as a preparer to create records")
        record = model(id=str(uuid4()), workspace=self.identity.workspace, **values)
        self.session.add(record)
        try:
            self.session.commit()
        except IntegrityError as error:
            self.session.rollback()
            raise WorkflowConflict("This reference is already in use or the linked record changed") from error
        return record

    def contract_terms(self, data):
        customer = self.get(Customer, data.customer_id)
        if customer.status != "Approved":
            raise WorkflowConflict("Finance must approve the customer before registering a contract")
        return {**data.model_dump(), "customer_id": customer.id, "agreed_amount": format(data.agreed_amount, "f")}

    def register_contract(self, data):
        return self.create(Contract, **self.contract_terms(data), status="Pending review", prepared_by=self.identity.username)

    def review_contract(self, record_id, reason=None):
        contract = self.get(Contract, record_id)
        if not self.identity.can_review or self.identity.username == contract.prepared_by:
            raise PermissionDenied("A separate Finance approver must review this contract")
        return self.update_review_record(Contract, contract, "Pending review", {
            "status": "Returned" if reason else "Approved",
            "reviewed_by": self.identity.username,
            "reviewed_at": datetime.now(timezone.utc).isoformat(),
            "review_note": reason,
        })

    def resubmit_contract(self, record_id, data):
        contract = self.get(Contract, record_id)
        if self.identity.can_review or contract.prepared_by not in (None, self.identity.username):
            raise PermissionDenied("Only the preparing user can update this contract")
        if contract.status not in ("Returned", "Legacy"):
            raise WorkflowConflict("Only returned or existing unreviewed contracts can be submitted again")
        if contract.customer_id != str(data.customer_id):
            raise WorkflowConflict("The linked customer cannot change on an existing contract")
        return self.update_review_record(Contract, contract, contract.status, {
            **self.contract_terms(data),
            "status": "Pending review",
            "prepared_by": self.identity.username,
            "reviewed_by": None,
            "reviewed_at": None,
            "review_note": None,
        })

    def schedule_billing(self, data):
        contract = self.get(Contract, data.contract_id)
        if contract.status != "Approved" or not contract.starts_on or not contract.ends_on:
            raise WorkflowConflict("Finance must approve the contract before scheduling billing")
        if not contract.starts_on <= data.due_date <= contract.ends_on:
            raise WorkflowConflict("The billing date must fall within the approved contract dates")
        return self.create(
            BillingEvent, contract_id=contract.id, due_date=data.due_date,
            description=data.description, quantity=format(data.quantity, "f"), unit_price=format(data.unit_price, "f"),
            automatic_proforma=data.automatic_proforma,
        )

    def prepare(self, event_id):
        event = self.get(BillingEvent, event_id)
        if event.automatic_proforma:
            raise WorkflowConflict("Automatic preparation is scheduled for this billing event")
        return self.create(Proforma, **proforma_values(event, status="Draft", actor=self.identity.username))

    def transition(self, record_id, action, *, reason=None):
        proforma = self.get(Proforma, record_id)
        if action == "submit":
            if self.identity.can_review or proforma.prepared_by != self.identity.username:
                raise PermissionDenied("Only the preparing user can submit this proforma")
            source, target = "Draft", "Pending approval"
            audit = {}
        else:
            if not self.identity.can_review or proforma.prepared_by == self.identity.username:
                raise PermissionDenied("A different, authorized reviewer must approve this proforma")
            source, target = "Pending approval", "Returned" if action == "return" else "Approved"
            audit = {
                "reviewed_by": self.identity.username,
                "reviewed_at": datetime.now(timezone.utc).isoformat(),
                "review_note": reason,
            }
        updated = self.session.execute(
            update(Proforma)
            .where(Proforma.id == proforma.id, Proforma.workspace == self.identity.workspace, Proforma.status == source)
            .values(status=target, **audit)
        )
        if updated.rowcount != 1:
            raise WorkflowConflict(f"Proforma must be {source.lower()} before this action")
        self.session.commit()
        return self.get(Proforma, record_id)
