# Developer: Nawfal Aadil S (Co-Founder)
"""Integration & security tests for Arcade Hub, User Search, Messaging, WebRTC Calls, Feed, and 24h Stories."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from app.models.arcade import Game, GameSession
from app.models.kingdom import Guild, GuildMembership
from app.models.onboarding import Relationship
from app.models.social import Story


def test_arcade_sessions_anticheat_and_leaderboards(client, db_session, make_user, auth_headers):
    alice = make_user("arc_alice", "arc_alice@example.com")
    bob = make_user("arc_bob", "arc_bob@example.com")
    charlie = make_user("arc_charlie", "arc_charlie@example.com")

    # Add alice & bob to a guild for guild-scoped leaderboard check
    guild = Guild(
        name="Arcade Guild",
        slug="arcade-guild",
        guild_type="creative",
        description="Test guild",
        purpose="Play games",
        founder_id=alice.id,
    )
    db_session.add(guild)
    db_session.flush()
    db_session.add(GuildMembership(guild_id=guild.id, user_id=alice.id, role="founder", is_active=True))
    db_session.add(GuildMembership(guild_id=guild.id, user_id=bob.id, role="member", is_active=True))
    db_session.commit()

    # Catalog lists 8 games
    games_resp = client.get("/api/v1/games", headers=auth_headers(alice))
    assert games_resp.status_code == 200
    slugs = {g["slug"] for g in games_resp.json()["games"]}
    assert slugs == {
        "memory-match",
        "snake",
        "trivia",
        "brick-breaker",
        "tetris-stack",
        "reaction-reflex",
        "word-forge",
        "minesweeper-grid",
    }

    # Alice starts a session
    sess_resp = client.post("/api/v1/games/brick-breaker/sessions", headers=auth_headers(alice))
    assert sess_resp.status_code == 201
    sess_data = sess_resp.json()

    # IDOR: Bob cannot submit against Alice's session
    idor_resp = client.post(
        "/api/v1/games/brick-breaker/scores",
        json={
            "session_id": sess_data["session_id"],
            "nonce": sess_data["nonce"],
            "score": 500,
            "duration_seconds": 20,
        },
        headers=auth_headers(bob),
    )
    assert idor_resp.status_code == 403

    # Bad nonce rejected
    bad_nonce = client.post(
        "/api/v1/games/brick-breaker/scores",
        json={
            "session_id": sess_data["session_id"],
            "nonce": "invalid-nonce-value-12345",
            "score": 500,
            "duration_seconds": 20,
        },
        headers=auth_headers(alice),
    )
    assert bad_nonce.status_code == 400

    # Implausible duration / score rejected
    cheat_resp = client.post(
        "/api/v1/games/brick-breaker/scores",
        json={
            "session_id": sess_data["session_id"],
            "nonce": sess_data["nonce"],
            "score": 999999,
            "duration_seconds": 20,
        },
        headers=auth_headers(alice),
    )
    assert cheat_resp.status_code == 400

    # Valid submission succeeds once, then replay is rejected (409)
    ok_resp = client.post(
        "/api/v1/games/brick-breaker/scores",
        json={
            "session_id": sess_data["session_id"],
            "nonce": sess_data["nonce"],
            "score": 1400,
            "duration_seconds": 35,
            "metadata": {"level": 3},
        },
        headers=auth_headers(alice),
    )
    assert ok_resp.status_code == 201
    assert ok_resp.json()["score"] == 1400

    replay_resp = client.post(
        "/api/v1/games/brick-breaker/scores",
        json={
            "session_id": sess_data["session_id"],
            "nonce": sess_data["nonce"],
            "score": 1400,
            "duration_seconds": 35,
        },
        headers=auth_headers(alice),
    )
    assert replay_resp.status_code == 409

    # Bob & Charlie score cleanly
    for u, pts in ((bob, 2100), (charlie, 950)):
        sr = client.post("/api/v1/games/brick-breaker/sessions", headers=auth_headers(u)).json()
        res = client.post(
            "/api/v1/games/brick-breaker/scores",
            json={"session_id": sr["session_id"], "nonce": sr["nonce"], "score": pts, "duration_seconds": 30},
            headers=auth_headers(u),
        )
        assert res.status_code == 201

    # Global leaderboard sorted descending with caller rank
    lb_global = client.get(
        "/api/v1/games/leaderboards?game_slug=brick-breaker&scope=global&period=all",
        headers=auth_headers(alice),
    )
    assert lb_global.status_code == 200
    gdata = lb_global.json()
    assert [e["user"]["username"] for e in gdata["entries"]] == ["arc_bob", "arc_alice", "arc_charlie"]
    assert gdata["current_user_rank"]["rank"] == 2

    # Guild scope excludes charlie
    lb_guild = client.get(
        "/api/v1/games/leaderboards?game_slug=brick-breaker&scope=guild&period=daily",
        headers=auth_headers(alice),
    )
    assert lb_guild.status_code == 200
    assert {e["user"]["username"] for e in lb_guild.json()["entries"]} == {"arc_bob", "arc_alice"}

    # Expired session is rejected
    expired_game = db_session.query(Game).filter(Game.slug == "snake").first()
    exp_sess = GameSession(
        game_id=expired_game.id,
        user_id=alice.id,
        nonce="expired-nonce-token-123456",
        status="active",
        started_at=datetime.now(timezone.utc) - timedelta(hours=3),
        expires_at=datetime.now(timezone.utc) - timedelta(hours=1),
    )
    db_session.add(exp_sess)
    db_session.commit()
    exp_resp = client.post(
        "/api/v1/games/snake/scores",
        json={"session_id": str(exp_sess.id), "nonce": exp_sess.nonce, "score": 100, "duration_seconds": 10},
        headers=auth_headers(alice),
    )
    assert exp_resp.status_code == 400


def test_user_search_privacy_and_messaging_idor(client, make_user, auth_headers):
    alice = make_user("msg_alice", "secret_alice@example.com")
    bob = make_user("msg_bob", "secret_bob@example.com")
    eve = make_user("msg_eve", "secret_eve@example.com")

    # Search returns safe projection only (no email/password) & excludes self
    search_resp = client.get("/api/v1/users/search?q=msg_", headers=auth_headers(alice))
    assert search_resp.status_code == 200
    users = search_resp.json()["users"]
    usernames = {u["username"] for u in users}
    assert usernames == {"msg_bob", "msg_eve"}
    for u in users:
        assert "email" not in u
        assert "password_hash" not in u

    # Blocking Eve hides her from search and blocks conversations
    assert client.post(f"/api/v1/users/{eve.id}/block", headers=auth_headers(alice)).status_code == 200
    search_after_block = client.get("/api/v1/users/search?q=msg_", headers=auth_headers(alice))
    assert {u["username"] for u in search_after_block.json()["users"]} == {"msg_bob"}
    blocked_conv = client.post(
        "/api/v1/messages/conversations",
        json={"participant_id": str(eve.id)},
        headers=auth_headers(alice),
    )
    assert blocked_conv.status_code == 403

    # Alice & Bob start a 1:1 chat
    conv_resp = client.post(
        "/api/v1/messages/conversations",
        json={"participant_id": str(bob.id)},
        headers=auth_headers(alice),
    )
    assert conv_resp.status_code == 201
    conv_id = conv_resp.json()["conversation"]["id"]

    # Send message + idempotent client_msg_id deduplication + cursor pagination + reply + reaction
    m1 = client.post(
        f"/api/v1/messages/conversations/{conv_id}/messages",
        json={"content": "Hello Bob!", "client_msg_id": "idem-msg-001"},
        headers=auth_headers(alice),
    )
    assert m1.status_code == 201
    msg_id = m1.json()["message"]["id"]

    # Re-sending same client_msg_id returns deduplicated message without creating duplicate row
    m1_dup = client.post(
        f"/api/v1/messages/conversations/{conv_id}/messages",
        json={"content": "Hello Bob!", "client_msg_id": "idem-msg-001"},
        headers=auth_headers(alice),
    )
    assert m1_dup.status_code == 201
    assert m1_dup.json()["message"]["id"] == msg_id
    assert m1_dup.json().get("deduplicated") is True

    m2 = client.post(
        f"/api/v1/messages/conversations/{conv_id}/messages",
        json={"content": "Second message"},
        headers=auth_headers(alice),
    )
    assert m2.status_code == 201

    convs_list = client.get("/api/v1/messages/conversations", headers=auth_headers(alice))
    assert convs_list.status_code == 200
    assert convs_list.json()["conversations"][0]["last_message"]["id"] == m2.json()["message"]["id"]

    page_before = client.get(
        f"/api/v1/messages/conversations/{conv_id}/messages?limit=1&before={m2.json()['message']['created_at']}",
        headers=auth_headers(alice),
    )
    assert page_before.status_code == 200
    assert len(page_before.json()["messages"]) == 1
    assert page_before.json()["messages"][0]["id"] == msg_id

    # IDOR: Eve cannot read or post in Alice-Bob conversation
    assert client.get(f"/api/v1/messages/conversations/{conv_id}/messages", headers=auth_headers(eve)).status_code == 403
    assert (
        client.post(
            f"/api/v1/messages/conversations/{conv_id}/messages",
            json={"content": "Intruder"},
            headers=auth_headers(eve),
        ).status_code
        == 403
    )

    # Bob cannot edit or delete Alice's message
    assert (
        client.patch(f"/api/v1/messages/{msg_id}", json={"content": "Hacked"}, headers=auth_headers(bob)).status_code
        == 403
    )
    assert client.delete(f"/api/v1/messages/{msg_id}", headers=auth_headers(bob)).status_code == 403

    # Bob reads Alice's two messages as well
    read_resp = client.post(f"/api/v1/messages/conversations/{conv_id}/read", headers=auth_headers(bob))
    assert read_resp.status_code == 200
    assert read_resp.json()["marked_read"] == 2
    rx_resp = client.post(f"/api/v1/messages/{msg_id}/reactions", json={"emoji": "🔥"}, headers=auth_headers(bob))
    assert rx_resp.status_code == 200 and rx_resp.json()["active"] is True

    # Media upload validation: rejects disguised executable, accepts PNG magic bytes
    bad_upload = client.post(
        "/api/v1/messages/media",
        files={"file": ("bad.png", b"not-a-real-png", "image/png")},
        headers=auth_headers(alice),
    )
    assert bad_upload.status_code == 400
    good_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16
    ok_upload = client.post(
        "/api/v1/messages/media",
        files={"file": ("shot.png", good_png, "image/png")},
        headers=auth_headers(alice),
    )
    assert ok_upload.status_code == 200
    assert ok_upload.json()["media_type"] == "image"


def test_webrtc_call_authorization_and_lifecycle(client, make_user, auth_headers):
    alice = make_user("call_alice", "call_alice@example.com")
    bob = make_user("call_bob", "call_bob@example.com")
    eve = make_user("call_eve", "call_eve@example.com")

    conv_id = client.post(
        "/api/v1/messages/conversations",
        json={"participant_id": str(bob.id)},
        headers=auth_headers(alice),
    ).json()["conversation"]["id"]

    # Eve cannot initiate a call in Alice & Bob's conversation
    unauth_call = client.post(
        "/api/v1/calls",
        json={"conversation_id": conv_id, "call_type": "video"},
        headers=auth_headers(eve),
    )
    assert unauth_call.status_code == 403

    # Alice initiates call -> ringing
    call_resp = client.post(
        "/api/v1/calls",
        json={"conversation_id": conv_id, "call_type": "video"},
        headers=auth_headers(alice),
    )
    assert call_resp.status_code == 201
    call = call_resp.json()["call"]
    assert call["status"] == "ringing"
    assert call["callee_id"] == bob.id

    # Caller (alice) or outsider (eve) cannot accept; only callee (bob) can accept
    assert client.post(f"/api/v1/calls/{call['id']}/accept", headers=auth_headers(alice)).status_code == 403
    assert client.post(f"/api/v1/calls/{call['id']}/accept", headers=auth_headers(eve)).status_code == 403
    accept_resp = client.post(f"/api/v1/calls/{call['id']}/accept", headers=auth_headers(bob))
    assert accept_resp.status_code == 200
    assert accept_resp.json()["call"]["status"] == "active"

    # Outsider cannot end; participant ends call cleanly
    assert client.post(f"/api/v1/calls/{call['id']}/end", headers=auth_headers(eve)).status_code == 403
    end_resp = client.post(f"/api/v1/calls/{call['id']}/end", headers=auth_headers(alice))
    assert end_resp.status_code == 200
    assert end_resp.json()["call"]["status"] == "ended"


def test_feed_posts_and_24h_story_expiry_and_dm_reply(client, db_session, make_user, auth_headers):
    alice = make_user("soc_alice", "soc_alice@example.com")
    bob = make_user("soc_bob", "soc_bob@example.com")

    # Public + private post creation & visibility filtering
    pub_post = client.post(
        "/api/v1/feed/posts",
        json={"caption": "Dawn over Ravana", "visibility": "public"},
        headers=auth_headers(alice),
    )
    assert pub_post.status_code == 201
    post_id = pub_post.json()["post"]["id"]

    priv_post = client.post(
        "/api/v1/feed/posts",
        json={"caption": "Private draft note", "visibility": "private"},
        headers=auth_headers(alice),
    )
    assert priv_post.status_code == 201

    bob_feed = client.get("/api/v1/feed/posts", headers=auth_headers(bob)).json()["posts"]
    captions = [p["caption"] for p in bob_feed]
    assert "Dawn over Ravana" in captions
    assert "Private draft note" not in captions

    # Bob likes, bookmarks, reports, and comments; cannot delete Alice's post
    assert client.post(f"/api/v1/feed/posts/{post_id}/like", headers=auth_headers(bob)).json()["liked"] is True
    assert client.post(f"/api/v1/feed/posts/{post_id}/bookmark", headers=auth_headers(bob)).json()["bookmarked"] is True
    assert client.post(f"/api/v1/feed/posts/{post_id}/comments", json={"content": "Great shot!"}, headers=auth_headers(bob)).status_code == 201
    rep_resp = client.post(
        f"/api/v1/feed/posts/{post_id}/report",
        json={"reason": "Spam link", "details": "Suspicious promo"},
        headers=auth_headers(bob),
    )
    assert rep_resp.status_code == 201 and rep_resp.json()["status"] == "pending"
    assert client.delete(f"/api/v1/feed/posts/{post_id}", headers=auth_headers(bob)).status_code == 403

    # Stories: create active 24h story + expired story directly in DB
    active_story = client.post(
        "/api/v1/stories",
        json={"media_type": "text", "text_overlay": "24h Active Story", "background_style": "royal-burgundy"},
        headers=auth_headers(alice),
    )
    assert active_story.status_code == 201
    active_id = active_story.json()["story"]["id"]

    expired_story = Story(
        author_id=alice.id,
        media_type="text",
        text_overlay="Expired Yesterday Story",
        background_style="obsidian",
        created_at=datetime.now(timezone.utc) - timedelta(hours=26),
        expires_at=datetime.now(timezone.utc) - timedelta(hours=2),
    )
    db_session.add(expired_story)
    db_session.commit()

    # Bob fetches active stories: sees active, never sees expired, starts unviewed
    groups = client.get("/api/v1/stories", headers=auth_headers(bob)).json()["story_groups"]
    texts = [s["text_overlay"] for g in groups for s in g["stories"]]
    assert "24h Active Story" in texts
    assert "Expired Yesterday Story" not in texts
    assert groups[0]["has_unviewed"] is True

    # Mark viewed & reply (creates DM in Feature 2)
    assert client.post(f"/api/v1/stories/{active_id}/view", headers=auth_headers(bob)).status_code == 200
    assert client.post(f"/api/v1/stories/{expired_story.id}/view", headers=auth_headers(bob)).status_code == 404

    reply_resp = client.post(
        f"/api/v1/stories/{active_id}/reply",
        json={"content": "Love this story!"},
        headers=auth_headers(bob),
    )
    assert reply_resp.status_code == 201
    conv_id = reply_resp.json()["conversation_id"]
    dm_msgs = client.get(f"/api/v1/messages/conversations/{conv_id}/messages", headers=auth_headers(alice)).json()["messages"]
    assert dm_msgs[-1]["content"] == "Love this story!"
    assert dm_msgs[-1]["story_id"] == active_id
