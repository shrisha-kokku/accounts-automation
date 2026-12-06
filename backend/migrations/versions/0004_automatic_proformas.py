"""Store billing automation choices and proforma return reasons."""

import sqlalchemy as sa
from alembic import op

revision = "0004_automatic_proformas"
down_revision = "0003_contract_review"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("billing_events") as batch:
        batch.add_column(sa.Column("automatic_proforma", sa.Boolean(), nullable=False, server_default=sa.false()))
    with op.batch_alter_table("proformas") as batch:
        batch.add_column(sa.Column("review_note", sa.String(500)))


def downgrade():
    with op.batch_alter_table("proformas") as batch:
        batch.drop_column("review_note")
    with op.batch_alter_table("billing_events") as batch:
        batch.drop_column("automatic_proforma")
