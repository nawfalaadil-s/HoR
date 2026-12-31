# Developer: Nawfal Aadil S (Co-Founder)
"""add_arcade_messaging_calls_feed_stories

Revision ID: c7f4e91a3b20
Revises: 9a4c2d81b7f3
Create Date: 2026-12-31 16:00:00.000000
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c7f4e91a3b20"
down_revision: Union[str, None] = "9a4c2d81b7f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Arcade Hub tables
    op.create_table(
        "arcade_games",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("slug", sa.String(length=64), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("difficulty", sa.String(length=20), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("max_score", sa.Integer(), nullable=False),
        sa.Column("min_duration_seconds", sa.Float(), nullable=False),
        sa.Column("max_xp_per_session", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_arcade_games")),
        sa.UniqueConstraint("slug", name=op.f("uq_arcade_games_slug")),
    )
    op.create_index(op.f("ix_arcade_games_slug"), "arcade_games", ["slug"], unique=True)

    op.create_table(
        "arcade_game_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("game_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("nonce", sa.String(length=128), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["game_id"], ["arcade_games.id"], name=op.f("fk_arcade_game_sessions_game_id_arcade_games"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_arcade_game_sessions_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_arcade_game_sessions")),
        sa.UniqueConstraint("nonce", name=op.f("uq_arcade_game_sessions_nonce")),
    )
    op.create_index(op.f("ix_arcade_game_sessions_game_id"), "arcade_game_sessions", ["game_id"], unique=False)
    op.create_index(op.f("ix_arcade_game_sessions_nonce"), "arcade_game_sessions", ["nonce"], unique=True)
    op.create_index(op.f("ix_arcade_game_sessions_status"), "arcade_game_sessions", ["status"], unique=False)
    op.create_index(op.f("ix_arcade_game_sessions_user_id"), "arcade_game_sessions", ["user_id"], unique=False)

    op.create_table(
        "arcade_game_scores",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("game_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False),
        sa.Column("metadata", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["game_id"], ["arcade_games.id"], name=op.f("fk_arcade_game_scores_game_id_arcade_games"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["session_id"], ["arcade_game_sessions.id"], name=op.f("fk_arcade_game_scores_session_id_arcade_game_sessions"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_arcade_game_scores_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_arcade_game_scores")),
        sa.UniqueConstraint("session_id", name=op.f("uq_arcade_game_scores_session_id")),
    )
    op.create_index(op.f("ix_arcade_game_scores_created_at"), "arcade_game_scores", ["created_at"], unique=False)
    op.create_index(op.f("ix_arcade_game_scores_game_id"), "arcade_game_scores", ["game_id"], unique=False)
    op.create_index(op.f("ix_arcade_game_scores_score"), "arcade_game_scores", ["score"], unique=False)
    op.create_index(op.f("ix_arcade_game_scores_user_id"), "arcade_game_scores", ["user_id"], unique=False)

    # 2. Social Posts & Stories (created before chat_messages so story_id FK resolves)
    op.create_table(
        "social_posts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("caption", sa.Text(), nullable=False),
        sa.Column("media_urls", sa.JSON(), nullable=False),
        sa.Column("visibility", sa.String(length=20), nullable=False),
        sa.Column("guild_id", sa.Uuid(), nullable=True),
        sa.Column("likes_count", sa.Integer(), nullable=False),
        sa.Column("comments_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], name=op.f("fk_social_posts_author_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["guild_id"], ["guilds.id"], name=op.f("fk_social_posts_guild_id_guilds"), ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_posts")),
    )
    op.create_index(op.f("ix_social_posts_author_id"), "social_posts", ["author_id"], unique=False)
    op.create_index(op.f("ix_social_posts_created_at"), "social_posts", ["created_at"], unique=False)
    op.create_index(op.f("ix_social_posts_guild_id"), "social_posts", ["guild_id"], unique=False)
    op.create_index(op.f("ix_social_posts_visibility"), "social_posts", ["visibility"], unique=False)

    op.create_table(
        "social_post_likes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("post_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["post_id"], ["social_posts.id"], name=op.f("fk_social_post_likes_post_id_social_posts"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_social_post_likes_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_post_likes")),
        sa.UniqueConstraint("post_id", "user_id", name=op.f("uq_social_post_likes_post_id")),
    )
    op.create_index(op.f("ix_social_post_likes_post_id"), "social_post_likes", ["post_id"], unique=False)
    op.create_index(op.f("ix_social_post_likes_user_id"), "social_post_likes", ["user_id"], unique=False)

    op.create_table(
        "social_post_comments",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("post_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("parent_id", sa.Uuid(), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["parent_id"], ["social_post_comments.id"], name=op.f("fk_social_post_comments_parent_id_social_post_comments"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["post_id"], ["social_posts.id"], name=op.f("fk_social_post_comments_post_id_social_posts"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_social_post_comments_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_post_comments")),
    )
    op.create_index(op.f("ix_social_post_comments_post_id"), "social_post_comments", ["post_id"], unique=False)
    op.create_index(op.f("ix_social_post_comments_user_id"), "social_post_comments", ["user_id"], unique=False)

    op.create_table(
        "social_post_bookmarks",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("post_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["post_id"], ["social_posts.id"], name=op.f("fk_social_post_bookmarks_post_id_social_posts"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_social_post_bookmarks_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_post_bookmarks")),
        sa.UniqueConstraint("post_id", "user_id", name=op.f("uq_social_post_bookmarks_post_id")),
    )
    op.create_index(op.f("ix_social_post_bookmarks_post_id"), "social_post_bookmarks", ["post_id"], unique=False)
    op.create_index(op.f("ix_social_post_bookmarks_user_id"), "social_post_bookmarks", ["user_id"], unique=False)

    op.create_table(
        "social_stories",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("media_url", sa.String(length=1024), nullable=True),
        sa.Column("media_type", sa.String(length=20), nullable=False),
        sa.Column("text_overlay", sa.String(length=500), nullable=False),
        sa.Column("background_style", sa.String(length=60), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("views_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], name=op.f("fk_social_stories_author_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_stories")),
    )
    op.create_index(op.f("ix_social_stories_author_id"), "social_stories", ["author_id"], unique=False)
    op.create_index(op.f("ix_social_stories_created_at"), "social_stories", ["created_at"], unique=False)
    op.create_index(op.f("ix_social_stories_expires_at"), "social_stories", ["expires_at"], unique=False)

    op.create_table(
        "social_story_views",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("story_id", sa.Uuid(), nullable=False),
        sa.Column("viewer_id", sa.Integer(), nullable=False),
        sa.Column("viewed_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["story_id"], ["social_stories.id"], name=op.f("fk_social_story_views_story_id_social_stories"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["viewer_id"], ["users.id"], name=op.f("fk_social_story_views_viewer_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_social_story_views")),
        sa.UniqueConstraint("story_id", "viewer_id", name=op.f("uq_social_story_views_story_id")),
    )
    op.create_index(op.f("ix_social_story_views_story_id"), "social_story_views", ["story_id"], unique=False)
    op.create_index(op.f("ix_social_story_views_viewer_id"), "social_story_views", ["viewer_id"], unique=False)

    # 3. Direct Messaging, Blocks & WebRTC Call Sessions
    op.create_table(
        "user_blocks",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("blocker_id", sa.Integer(), nullable=False),
        sa.Column("blocked_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["blocked_id"], ["users.id"], name=op.f("fk_user_blocks_blocked_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["blocker_id"], ["users.id"], name=op.f("fk_user_blocks_blocker_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_user_blocks")),
        sa.UniqueConstraint("blocker_id", "blocked_id", name=op.f("uq_user_blocks_blocker_id")),
    )
    op.create_index(op.f("ix_user_blocks_blocked_id"), "user_blocks", ["blocked_id"], unique=False)
    op.create_index(op.f("ix_user_blocks_blocker_id"), "user_blocks", ["blocker_id"], unique=False)

    op.create_table(
        "chat_conversations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_group", sa.Boolean(), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=True),
        sa.Column("created_by_id", sa.Integer(), nullable=True),
        sa.Column("last_message_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], name=op.f("fk_chat_conversations_created_by_id_users"), ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_chat_conversations")),
    )
    op.create_index(op.f("ix_chat_conversations_last_message_at"), "chat_conversations", ["last_message_at"], unique=False)

    op.create_table(
        "chat_participants",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("conversation_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("last_read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("joined_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["conversation_id"], ["chat_conversations.id"], name=op.f("fk_chat_participants_conversation_id_chat_conversations"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_chat_participants_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_chat_participants")),
        sa.UniqueConstraint("conversation_id", "user_id", name=op.f("uq_chat_participants_conversation_id")),
    )
    op.create_index(op.f("ix_chat_participants_conversation_id"), "chat_participants", ["conversation_id"], unique=False)
    op.create_index(op.f("ix_chat_participants_user_id"), "chat_participants", ["user_id"], unique=False)

    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("conversation_id", sa.Uuid(), nullable=False),
        sa.Column("sender_id", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("media_url", sa.String(length=1024), nullable=True),
        sa.Column("media_type", sa.String(length=40), nullable=True),
        sa.Column("reply_to_id", sa.Uuid(), nullable=True),
        sa.Column("story_id", sa.Uuid(), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("delivered_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("edited_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["conversation_id"], ["chat_conversations.id"], name=op.f("fk_chat_messages_conversation_id_chat_conversations"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["reply_to_id"], ["chat_messages.id"], name=op.f("fk_chat_messages_reply_to_id_chat_messages"), ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["sender_id"], ["users.id"], name=op.f("fk_chat_messages_sender_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["story_id"], ["social_stories.id"], name=op.f("fk_chat_messages_story_id_social_stories"), ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_chat_messages")),
    )
    op.create_index(op.f("ix_chat_messages_conversation_id"), "chat_messages", ["conversation_id"], unique=False)
    op.create_index(op.f("ix_chat_messages_created_at"), "chat_messages", ["created_at"], unique=False)
    op.create_index(op.f("ix_chat_messages_sender_id"), "chat_messages", ["sender_id"], unique=False)

    op.create_table(
        "chat_message_reactions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("message_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("emoji", sa.String(length=16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["message_id"], ["chat_messages.id"], name=op.f("fk_chat_message_reactions_message_id_chat_messages"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_chat_message_reactions_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_chat_message_reactions")),
        sa.UniqueConstraint("message_id", "user_id", "emoji", name=op.f("uq_chat_message_reactions_message_id")),
    )
    op.create_index(op.f("ix_chat_message_reactions_message_id"), "chat_message_reactions", ["message_id"], unique=False)
    op.create_index(op.f("ix_chat_message_reactions_user_id"), "chat_message_reactions", ["user_id"], unique=False)

    op.create_table(
        "webrtc_call_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("conversation_id", sa.Uuid(), nullable=False),
        sa.Column("caller_id", sa.Integer(), nullable=False),
        sa.Column("callee_id", sa.Integer(), nullable=False),
        sa.Column("call_type", sa.String(length=16), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("answered_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["callee_id"], ["users.id"], name=op.f("fk_webrtc_call_sessions_callee_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["caller_id"], ["users.id"], name=op.f("fk_webrtc_call_sessions_caller_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["conversation_id"], ["chat_conversations.id"], name=op.f("fk_webrtc_call_sessions_conversation_id_chat_conversations"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_webrtc_call_sessions")),
    )
    op.create_index(op.f("ix_webrtc_call_sessions_callee_id"), "webrtc_call_sessions", ["callee_id"], unique=False)
    op.create_index(op.f("ix_webrtc_call_sessions_caller_id"), "webrtc_call_sessions", ["caller_id"], unique=False)
    op.create_index(op.f("ix_webrtc_call_sessions_conversation_id"), "webrtc_call_sessions", ["conversation_id"], unique=False)
    op.create_index(op.f("ix_webrtc_call_sessions_status"), "webrtc_call_sessions", ["status"], unique=False)


def downgrade() -> None:
    op.drop_table("webrtc_call_sessions")
    op.drop_table("chat_message_reactions")
    op.drop_table("chat_messages")
    op.drop_table("chat_participants")
    op.drop_table("chat_conversations")
    op.drop_table("user_blocks")
    op.drop_table("social_story_views")
    op.drop_table("social_stories")
    op.drop_table("social_post_bookmarks")
    op.drop_table("social_post_comments")
    op.drop_table("social_post_likes")
    op.drop_table("social_posts")
    op.drop_table("arcade_game_scores")
    op.drop_table("arcade_game_sessions")
    op.drop_table("arcade_games")
