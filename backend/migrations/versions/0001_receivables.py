"""Create the initial Receivables demo tables."""

import sqlalchemy as sa
from alembic import op

revision = "0001_receivables"
down_revision = None
branch_labels = None
depends_on = None


def create_workspace_table(name, *fields):
    op.create_table(
        name,
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("workspace", sa.String(64), nullable=False),
        *fields,
    )
    op.create_index(f"ix_{name}_workspace", name, ["workspace"])


def workspace_reference(column, target):
    return sa.ForeignKeyConstraint(["workspace", column], [f"{target}.workspace", f"{target}.id"])


def upgrade():
    create_workspace_table(
        "customers",
        sa.Column("name", sa.String(150), nullable=False),
        sa.UniqueConstraint("workspace", "id"),
    )
    create_workspace_table(
        "contracts",
        sa.Column("customer_id", sa.String(36), nullable=False),
        sa.Column("reference", sa.String(80), nullable=False),
        sa.UniqueConstraint("workspace", "id"),
        sa.UniqueConstraint("workspace", "reference"),
        workspace_reference("customer_id", "customers"),
    )
    create_workspace_table(
        "billing_events",
        sa.Column("contract_id", sa.String(36), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=False),
        sa.Column("description", sa.String(250), nullable=False),
        sa.Column("quantity", sa.String(24), nullable=False),
        sa.Column("unit_price", sa.String(24), nullable=False),
        sa.UniqueConstraint("workspace", "id"),
        workspace_reference("contract_id", "contracts"),
    )
    create_workspace_table(
        "proformas",
        sa.Column("billing_event_id", sa.String(36), nullable=False),
        sa.Column("subtotal", sa.String(32), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("prepared_by", sa.String(80), nullable=False),
        sa.Column("reviewed_by", sa.String(80)),
        sa.Column("reviewed_at", sa.String(40)),
        sa.UniqueConstraint("workspace", "billing_event_id"),
        workspace_reference("billing_event_id", "billing_events"),
    )


def downgrade():
    for name in ("proformas", "billing_events", "contracts", "customers"):
        op.drop_index(f"ix_{name}_workspace", table_name=name)
        op.drop_table(name)
