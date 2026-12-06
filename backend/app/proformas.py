import re
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated

from fastapi import APIRouter
from pydantic import BaseModel, Field, StringConstraints, field_validator


router = APIRouter(prefix="/api/v1/proformas", tags=["Proformas"])

Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=250)]
CENT = Decimal("0.01")


class EstimateLine(BaseModel):
    description: Description
    quantity: Decimal = Field(gt=0, max_digits=12, decimal_places=4)
    unit_price: Decimal = Field(ge=0, max_digits=14, decimal_places=4)

    @field_validator("quantity", "unit_price", mode="before")
    @classmethod
    def require_decimal_string(cls, value: object) -> object:
        if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,14}(?:\.[0-9]{1,4})?", value):
            raise ValueError("Enter a decimal amount with up to four decimal places")
        return value


class EstimateRequest(BaseModel):
    lines: list[EstimateLine] = Field(min_length=1, max_length=100)


class EstimateResponse(BaseModel):
    line_subtotals: list[Decimal]
    subtotal: Decimal


@router.post("/estimate", response_model=EstimateResponse)
def estimate(request: EstimateRequest) -> EstimateResponse:
    """Calculate a pre-tax preview using provisional line-level rounding."""
    line_subtotals = [
        (line.quantity * line.unit_price).quantize(CENT, rounding=ROUND_HALF_UP)
        for line in request.lines
    ]
    return EstimateResponse(
        line_subtotals=line_subtotals,
        subtotal=sum(line_subtotals, Decimal("0.00")),
    )
