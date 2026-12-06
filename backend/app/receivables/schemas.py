from datetime import date
from decimal import Decimal
import re
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator

from backend.app.proformas import EstimateLine


class CustomerInput(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    reference: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=80)]
    billing_address: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    credit_days: int = Field(ge=0, le=2147483647)

    @field_validator("reference")
    @classmethod
    def validate_reference(cls, value: str) -> str:
        if len(value) > 80:
            raise ValueError("Customer reference is too long after normalization")
        return value


class ReturnCustomerInput(BaseModel):
    reason: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class ContractInput(BaseModel):
    customer_id: UUID
    reference: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=80)]
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=250)]
    starts_on: date
    ends_on: date
    currency: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True)]
    agreed_amount: Decimal = Field(ge=0, max_digits=14, decimal_places=4)

    @field_validator("agreed_amount", mode="before")
    @classmethod
    def validate_amount(cls, value: object) -> object:
        if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,14}(?:\.[0-9]{1,4})?", value):
            raise ValueError("Enter the agreed amount as a decimal")
        return value

    @model_validator(mode="after")
    def validate_terms(self):
        if self.ends_on < self.starts_on:
            raise ValueError("The end date must be on or after the start date")
        if not re.fullmatch(r"[A-Z]{3}", self.currency) or len(self.reference) > 80:
            raise ValueError("Enter a three-letter currency code and a valid contract reference")
        return self


class BillingInput(EstimateLine):
    contract_id: UUID
    due_date: date
    automatic_proforma: bool = False


class ProformaInput(BaseModel):
    billing_event_id: UUID
