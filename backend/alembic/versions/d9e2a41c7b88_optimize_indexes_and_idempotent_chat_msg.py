# Developer: Nawfal Aadil S (Co-Founder)
"""optimize_indexes_and_idempotent_chat_msg

Revision ID: d9e2a41c7b88
Revises: c7f4e91a3b20
Create Date: 2026-12-31 16:45:00.000000
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d9e2a41c7b88"
down_revision: Union[str, None] = "c7f4e91a3b20"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index("ix_arcade_scores_game_period_score", "arcade_game_scores", ["game_id", "created_at", "score"], unique=False)
    op.create_index("ix_arcade_scores_game_score", "arcade_game_scores", ["game_id", "score"], unique=False)

    op.create_index("ix_social_posts_author_created", "social_posts", ["author_id", "created_at"], unique=False)
    op.create_index("ix_social_posts_vis_created", "social_posts", ["visibility", "created_at"], unique=False)
    op.create_index("ix_social_stories_author_expires", "social_stories", ["author_id", "expires_at"], unique=False)

    with op.batch_alter_table("chat_messages") as batch_op:
        batch_op.add_column(sa.Column("client_msg_id", sa.String(length=64), nullable=True))
        batch_op.create_index(op.f("ix_chat_messages_client_msg_id"), ["client_msg_id"], unique=False)
        batch_op.create_index("ix_chat_messages_conv_created", ["conversation_id", "created_at"], unique=False)
        batch_op.create_unique_constraint(
            op.f("uq_chat_messages_conversation_id"),
            ["conversation_id", "sender_id", "client_msg_id"],
        )


def downgrade() -> None:
    with op.batch_alter_table("chat_messages") as batch_op:
        batch_op.drop_constraint(op.f("uq_chat_messages_conversation_id"), type_="unique")
        batch_op.drop_index("ix_chat_messages_conv_created")
        batch_op.drop_index(op.f("ix_chat_messages_client_msg_id"))
        batch_op.drop_column("client_msg_id")

    op.drop_index("ix_social_stories_author_expires", table_name="social_stories")
    op.drop_index("ix_social_posts_vis_created", table_name="social_posts")
    op.drop_index("ix_social_posts_author_created", table_name="social_posts")
    op.drop_index("ix_arcade_scores_game_score", table_name="arcade_game_scores")
    op.drop_index("ix_arcade_scores_game_period_score", table_name="arcade_game_scores")
