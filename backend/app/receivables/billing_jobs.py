import asyncio
import logging
import os
from contextlib import asynccontextmanager
from datetime import date, datetime
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.app.receivables.service import AUTOMATION_ACTOR, proforma_values
from backend.app.receivables.storage import BillingEvent, Contract, Proforma, engine


logger = logging.getLogger(__name__)


def existing_proforma(event):
    return select(Proforma.id).where(
        Proforma.workspace == event.workspace,
        Proforma.billing_event_id == event.id,
    )


def prepare_due_proformas(as_of: date) -> int:
    """Prepare due events once and leave approval to Finance."""
    already_prepared = (
        existing_proforma(BillingEvent).correlate(BillingEvent).exists()
    )
    events = (
        select(BillingEvent)
        .join(Contract, (Contract.workspace == BillingEvent.workspace) & (Contract.id == BillingEvent.contract_id))
        .where(
            BillingEvent.automatic_proforma.is_(True),
            BillingEvent.due_date <= as_of,
            Contract.status == "Approved",
            BillingEvent.due_date >= Contract.starts_on,
            BillingEvent.due_date <= Contract.ends_on,
            ~already_prepared,
        )
        .order_by(BillingEvent.due_date, BillingEvent.id)
        .limit(100)
    )
    created = 0
    with Session(engine()) as session, session.begin():
        for event in session.scalars(events).all():
            try:
                with session.begin_nested():
                    session.add(Proforma(
                        id=str(uuid4()),
                        workspace=event.workspace,
                        **proforma_values(event, status="Pending approval", actor=AUTOMATION_ACTOR),
                    ))
                created += 1
            except IntegrityError:
                if session.scalar(existing_proforma(event)) is None:
                    raise
    return created


async def run_billing_poll(stop: asyncio.Event, interval: int, zone: ZoneInfo) -> None:
    failed = False
    while not stop.is_set():
        try:
            await asyncio.to_thread(prepare_due_proformas, datetime.now(zone).date())
            failed = False
        except Exception:
            if not failed:
                logger.exception("Automatic proforma preparation failed and will retry")
            failed = True
        try:
            await asyncio.wait_for(stop.wait(), timeout=interval)
        except TimeoutError:
            continue


@asynccontextmanager
async def billing_lifespan(_app):
    if os.getenv("FINANCE_BILLING_AUTOMATION") != "1":
        yield
        return
    interval = int(os.environ["FINANCE_BILLING_POLL_SECONDS"])
    if interval < 1:
        raise ValueError("FINANCE_BILLING_POLL_SECONDS must be positive")
    zone = ZoneInfo(os.environ["FINANCE_BILLING_TIME_ZONE"])
    stop = asyncio.Event()
    task = asyncio.create_task(run_billing_poll(stop, interval, zone))
    try:
        yield
    finally:
        stop.set()
        await task
