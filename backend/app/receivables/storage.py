import os
from datetime import date
from functools import lru_cache

from sqlalchemy import Date, ForeignKeyConstraint, String, UniqueConstraint, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class WorkspaceRecord:
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    workspace: Mapped[str] = mapped_column(String(64), index=True)


class Customer(WorkspaceRecord, Base):
    __tablename__ = "customers"
    __table_args__ = (
        UniqueConstraint("workspace", "id"),
        UniqueConstraint("workspace", "reference", name="uq_customer_workspace_reference"),
    )
    name: Mapped[str] = mapped_column(String(150))
    reference: Mapped[str | None] = mapped_column(String(80))
    billing_address: Mapped[str | None] = mapped_column(String(500))
    credit_days: Mapped[int | None]
    status: Mapped[str] = mapped_column(String(24))
    prepared_by: Mapped[str | None] = mapped_column(String(80))
    reviewed_by: Mapped[str | None] = mapped_column(String(80))
    reviewed_at: Mapped[str | None] = mapped_column(String(40))
    review_note: Mapped[str | None] = mapped_column(String(500))


class Contract(WorkspaceRecord, Base):
    __tablename__ = "contracts"
    __table_args__ = (
        UniqueConstraint("workspace", "id"),
        UniqueConstraint("workspace", "reference"),
        ForeignKeyConstraint(["workspace", "customer_id"], ["customers.workspace", "customers.id"]),
    )
    customer_id: Mapped[str] = mapped_column(String(36))
    reference: Mapped[str] = mapped_column(String(80))
    description: Mapped[str | None] = mapped_column(String(250))
    starts_on: Mapped[date | None] = mapped_column(Date)
    ends_on: Mapped[date | None] = mapped_column(Date)
    currency: Mapped[str | None] = mapped_column(String(3))
    agreed_amount: Mapped[str | None] = mapped_column(String(24))
    status: Mapped[str] = mapped_column(String(24))
    prepared_by: Mapped[str | None] = mapped_column(String(80))
    reviewed_by: Mapped[str | None] = mapped_column(String(80))
    reviewed_at: Mapped[str | None] = mapped_column(String(40))
    review_note: Mapped[str | None] = mapped_column(String(500))


class BillingEvent(WorkspaceRecord, Base):
    __tablename__ = "billing_events"
    __table_args__ = (
        UniqueConstraint("workspace", "id"),
        ForeignKeyConstraint(["workspace", "contract_id"], ["contracts.workspace", "contracts.id"]),
    )
    contract_id: Mapped[str] = mapped_column(String(36))
    due_date: Mapped[date] = mapped_column(Date)
    description: Mapped[str] = mapped_column(String(250))
    # Canonical decimal strings preserve exact values in both SQL adapters.
    quantity: Mapped[str] = mapped_column(String(24))
    unit_price: Mapped[str] = mapped_column(String(24))
    automatic_proforma: Mapped[bool]


class Proforma(WorkspaceRecord, Base):
    __tablename__ = "proformas"
    __table_args__ = (
        UniqueConstraint("workspace", "billing_event_id"),
        ForeignKeyConstraint(["workspace", "billing_event_id"], ["billing_events.workspace", "billing_events.id"]),
    )
    billing_event_id: Mapped[str] = mapped_column(String(36))
    subtotal: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(24))
    prepared_by: Mapped[str] = mapped_column(String(80))
    reviewed_by: Mapped[str | None] = mapped_column(String(80))
    reviewed_at: Mapped[str | None] = mapped_column(String(40))
    review_note: Mapped[str | None] = mapped_column(String(500))


@lru_cache
def engine():
    configured_url = os.getenv("FINANCE_DATABASE_URL")
    if not configured_url:
        raise RuntimeError("Set FINANCE_DATABASE_URL before starting the database-backed app")
    url = make_url(configured_url)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+psycopg")
    connection = create_engine(url, pool_pre_ping=True, hide_parameters=True)
    if connection.dialect.name == "sqlite":
        @event.listens_for(connection, "connect")
        def enable_foreign_keys(dbapi_connection, _):
            dbapi_connection.execute("PRAGMA foreign_keys=ON")
    return connection
