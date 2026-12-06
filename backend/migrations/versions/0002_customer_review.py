"""Add customer billing profiles and Finance review."""

import sqlalchemy as sa
from alembic import op

revision = "0002_customer_review"
down_revision = "0001_receivables"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("customers") as batch:
        batch.add_column(sa.Column("reference", sa.String(80)))
        batch.add_column(sa.Column("billing_address", sa.String(500)))
        batch.add_column(sa.Column("credit_days", sa.Integer()))
        batch.add_column(sa.Column("status", sa.String(24), nullable=False, server_default="Legacy"))
        batch.add_column(sa.Column("prepared_by", sa.String(80)))
        batch.add_column(sa.Column("reviewed_by", sa.String(80)))
        batch.add_column(sa.Column("reviewed_at", sa.String(40)))
        batch.add_column(sa.Column("review_note", sa.String(500)))
        batch.create_unique_constraint("uq_customer_workspace_reference", ["workspace", "reference"])


def downgrade():
    with op.batch_alter_table("customers") as batch:
        batch.drop_constraint("uq_customer_workspace_reference", type_="unique")
        for column in ("review_note", "reviewed_at", "reviewed_by", "prepared_by", "status", "credit_days", "billing_address", "reference"):
            batch.drop_column(column)
