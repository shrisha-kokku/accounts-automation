"""Add service terms and Finance review to contracts."""

import sqlalchemy as sa
from alembic import op

revision = "0003_contract_review"
down_revision = "0002_customer_review"
branch_labels = None
depends_on = None

columns = (
    sa.Column("description", sa.String(250)),
    sa.Column("starts_on", sa.Date()),
    sa.Column("ends_on", sa.Date()),
    sa.Column("currency", sa.String(3)),
    sa.Column("agreed_amount", sa.String(24)),
    sa.Column("status", sa.String(24), nullable=False, server_default="Legacy"),
    sa.Column("prepared_by", sa.String(80)),
    sa.Column("reviewed_by", sa.String(80)),
    sa.Column("reviewed_at", sa.String(40)),
    sa.Column("review_note", sa.String(500)),
)


def upgrade():
    with op.batch_alter_table("contracts") as batch:
        for column in columns:
            batch.add_column(column)


def downgrade():
    with op.batch_alter_table("contracts") as batch:
        for column in reversed(columns):
            batch.drop_column(column.name)
