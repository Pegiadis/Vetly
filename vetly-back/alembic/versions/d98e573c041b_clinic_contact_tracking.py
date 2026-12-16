"""Contact preferences and admin-only tracking for demo requests."""
from alembic import op
import sqlalchemy as sa

revision = "d98e573c041b"
down_revision = "b3d8f2a91c47"
branch_labels = None
depends_on = None

fields = {
    "contact_method": sa.String(12),
    "internal_notes": sa.Text(),
    "current_software": sa.String(200),
    "decline_reason": sa.Text(),
    "pilot_feedback": sa.Text(),
    "next_contact": sa.Date(),
    "meeting_at": sa.DateTime(),
    "pilot_start": sa.Date(),
}


def upgrade():
    for name, kind in fields.items():
        op.add_column("demo_requests", sa.Column(name, kind, nullable=True))
    op.create_index("ix_demo_requests_next_contact", "demo_requests", ["next_contact"])


def downgrade():
    op.drop_index("ix_demo_requests_next_contact", table_name="demo_requests")
    for name in reversed(fields):
        op.drop_column("demo_requests", name)
