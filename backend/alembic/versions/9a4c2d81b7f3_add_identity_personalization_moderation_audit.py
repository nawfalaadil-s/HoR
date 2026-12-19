# Developer: Nawfal Aadil S (Co-Founder)
"""add_identity_personalization_moderation_audit

Revision ID: 9a4c2d81b7f3
Revises: 53e7e6e861ee
Create Date: 2026-12-15 21:05:00.000000
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "9a4c2d81b7f3"
down_revision: Union[str, None] = "53e7e6e861ee"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "anonymous_identities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.String(length=32), nullable=False),
        sa.Column("avatar_style", sa.String(length=30), nullable=False),
        sa.Column("avatar_seed", sa.String(length=64), nullable=False),
        sa.Column("avatar_config", sa.JSON(), nullable=False),
        sa.Column("legacy_title", sa.String(length=80), nullable=False),
        sa.Column("bio", sa.Text(), nullable=False),
        sa.Column("last_username_change", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_anonymous_identities_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_anonymous_identities")),
        sa.UniqueConstraint("public_id", name=op.f("uq_anonymous_identities_public_id")),
        sa.UniqueConstraint("user_id", name=op.f("uq_anonymous_identities_user_id")),
    )
    op.create_index(op.f("ix_anonymous_identities_public_id"), "anonymous_identities", ["public_id"], unique=True)
    op.create_index(op.f("ix_anonymous_identities_user_id"), "anonymous_identities", ["user_id"], unique=True)

    op.create_table(
        "user_personalizations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("active_theme_id", sa.String(length=64), nullable=False),
        sa.Column("custom_colors", sa.JSON(), nullable=False),
        sa.Column("saved_themes", sa.JSON(), nullable=False),
        sa.Column("dashboard_layout", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_user_personalizations_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_user_personalizations")),
        sa.UniqueConstraint("user_id", name=op.f("uq_user_personalizations_user_id")),
    )
    op.create_index(op.f("ix_user_personalizations_user_id"), "user_personalizations", ["user_id"], unique=True)

    op.create_table(
        "moderation_cases",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("target_type", sa.String(length=30), nullable=False),
        sa.Column("target_id", sa.String(length=128), nullable=False),
        sa.Column("reported_user_id", sa.Integer(), nullable=True),
        sa.Column("reporter_user_id", sa.Integer(), nullable=True),
        sa.Column("reason", sa.String(length=160), nullable=False),
        sa.Column("details", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("moderator_notes", sa.Text(), nullable=False),
        sa.Column("action_taken", sa.String(length=80), nullable=True),
        sa.Column("appeal_text", sa.Text(), nullable=True),
        sa.Column("appeal_status", sa.String(length=30), nullable=True),
        sa.Column("reviewed_by_id", sa.Integer(), nullable=True),
        sa.Column("action_history", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["reported_user_id"], ["users.id"], name=op.f("fk_moderation_cases_reported_user_id_users"), ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["reporter_user_id"], ["users.id"], name=op.f("fk_moderation_cases_reporter_user_id_users"), ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["reviewed_by_id"], ["users.id"], name=op.f("fk_moderation_cases_reviewed_by_id_users"), ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_moderation_cases")),
    )
    op.create_index(op.f("ix_moderation_cases_created_at"), "moderation_cases", ["created_at"], unique=False)
    op.create_index(op.f("ix_moderation_cases_reported_user_id"), "moderation_cases", ["reported_user_id"], unique=False)
    op.create_index(op.f("ix_moderation_cases_reporter_user_id"), "moderation_cases", ["reporter_user_id"], unique=False)
    op.create_index(op.f("ix_moderation_cases_status"), "moderation_cases", ["status"], unique=False)
    op.create_index(op.f("ix_moderation_cases_target_id"), "moderation_cases", ["target_id"], unique=False)
    op.create_index(op.f("ix_moderation_cases_target_type"), "moderation_cases", ["target_type"], unique=False)

    op.create_table(
        "admin_audit_logs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("actor_user_id", sa.Integer(), nullable=True),
        sa.Column("actor_public_id", sa.String(length=32), nullable=True),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("target_type", sa.String(length=40), nullable=False),
        sa.Column("target_id", sa.String(length=128), nullable=False),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_user_id"], ["users.id"], name=op.f("fk_admin_audit_logs_actor_user_id_users"), ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_admin_audit_logs")),
    )
    op.create_index(op.f("ix_admin_audit_logs_action"), "admin_audit_logs", ["action"], unique=False)
    op.create_index(op.f("ix_admin_audit_logs_actor_user_id"), "admin_audit_logs", ["actor_user_id"], unique=False)
    op.create_index(op.f("ix_admin_audit_logs_created_at"), "admin_audit_logs", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_admin_audit_logs_created_at"), table_name="admin_audit_logs")
    op.drop_index(op.f("ix_admin_audit_logs_actor_user_id"), table_name="admin_audit_logs")
    op.drop_index(op.f("ix_admin_audit_logs_action"), table_name="admin_audit_logs")
    op.drop_table("admin_audit_logs")

    op.drop_index(op.f("ix_moderation_cases_target_type"), table_name="moderation_cases")
    op.drop_index(op.f("ix_moderation_cases_target_id"), table_name="moderation_cases")
    op.drop_index(op.f("ix_moderation_cases_status"), table_name="moderation_cases")
    op.drop_index(op.f("ix_moderation_cases_reporter_user_id"), table_name="moderation_cases")
    op.drop_index(op.f("ix_moderation_cases_reported_user_id"), table_name="moderation_cases")
    op.drop_index(op.f("ix_moderation_cases_created_at"), table_name="moderation_cases")
    op.drop_table("moderation_cases")

    op.drop_index(op.f("ix_user_personalizations_user_id"), table_name="user_personalizations")
    op.drop_table("user_personalizations")

    op.drop_index(op.f("ix_anonymous_identities_user_id"), table_name="anonymous_identities")
    op.drop_index(op.f("ix_anonymous_identities_public_id"), table_name="anonymous_identities")
    op.drop_table("anonymous_identities")
