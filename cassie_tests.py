"""
Cassie AI — Step 3 Tests
Runs all 6 tests by exercising the view logic directly.
No Django server or virtual environment required.
"""

import sys, os, json, time, uuid, types, unittest
from collections import defaultdict
from unittest.mock import patch, MagicMock

# ── Minimal Django shims so views.py can be imported ─────────────────────────
# Fake django.http
http_mod = types.ModuleType("django.http")
class JsonResponse:
    def __init__(self, data, status=200):
        self.data   = data
        self.status = status
    def __repr__(self):
        return f"JsonResponse({self.status}, {self.data})"
http_mod.JsonResponse = JsonResponse
sys.modules["django"] = types.ModuleType("django")
sys.modules["django.http"] = http_mod

# Fake django.views.decorators.*
def _passthrough(fn): return fn
csrf_mod = types.ModuleType("django.views.decorators.csrf")
csrf_mod.csrf_exempt = _passthrough
http_dec = types.ModuleType("django.views.decorators.http")
http_dec.require_POST = _passthrough
sys.modules["django.views"] = types.ModuleType("django.views")
sys.modules["django.views.decorators"] = types.ModuleType("django.views.decorators")
sys.modules["django.views.decorators.csrf"] = csrf_mod
sys.modules["django.views.decorators.http"] = http_dec

# ── Import the real view module ───────────────────────────────────────────────
VIEWS_PATH = os.path.join(os.path.dirname(__file__),
                          "anking-project", "backend", "cassie", "views.py")
import importlib.util
spec = importlib.util.spec_from_file_location("cassie_views", VIEWS_PATH)
views = importlib.util.module_from_spec(spec)
spec.loader.exec_module(views)

# ── Fake request helper ───────────────────────────────────────────────────────
def fake_request(payload: dict):
    r = MagicMock()
    r.body = json.dumps(payload).encode()
    return r

# ── In-memory message store (simulates Supabase cassie_chats) ────────────────
_db: list = []   # list of dicts

def mock_supabase(method, path, body=None):
    global _db
    if method == "POST" and "cassie_chats" in path:
        _db.append(body)
        return [body]
    if method == "GET" and "cassie_chats" in path:
        # parse user_id and session_id from query string
        parts = {k: v for part in path.split("?",1)[-1].split("&")
                 for k, v in [part.split("=",1)] if "=" in part}
        uid = parts.get("user_id","").replace("eq.","")
        sid = parts.get("session_id","").replace("eq.","")
        rows = [r for r in _db
                if r.get("user_id") == uid and r.get("session_id") == sid]
        limit = int(parts.get("limit", 100))
        return rows[-limit:]
    return None

# ─────────────────────────────────────────────────────────────────────────────
PASS = "PASS"; FAIL = "FAIL"
results = []

def report(n, status, reason=""):
    tag = f"Test {n}: {status}"
    if reason:
        tag += f" — {reason}"
    results.append(tag)
    print(tag)

# ── Test 1: Reply contains "Cassie" ──────────────────────────────────────────
def test1():
    def fake_openai(messages):
        return "Hi there! I'm Cassie, your AnKing companion 😊"

    views._rate_store.clear()
    with patch.object(views, "_openai_chat", side_effect=fake_openai), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase), \
         patch.object(views, "OPENAI_API_KEY", "sk-fake"):
        resp = views.chat(fake_request({
            "user_id": "u1", "session_id": "s1",
            "message": "Hello Cassie, what's your name?"
        }))
    if resp.status == 200 and "Cassie" in resp.data.get("reply", ""):
        report(1, PASS)
    else:
        report(1, FAIL, f"got: {resp.data}")

# ── Test 2: Memory — "What is my name?" returns "Alex" ───────────────────────
def test2():
    session = str(uuid.uuid4())
    _db.clear()

    call_count = [0]
    def fake_openai(messages):
        call_count[0] += 1
        # Turn 2: last user message is "What is my name?"
        # The history passed in should contain "My name is Alex"
        content = " ".join(m["content"] for m in messages)
        if "What is my name" in content and "Alex" in content:
            return "Your name is Alex! 😊"
        return "Got it!"

    views._rate_store.clear()
    with patch.object(views, "_openai_chat", side_effect=fake_openai), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase), \
         patch.object(views, "OPENAI_API_KEY", "sk-fake"):
        # Turn 1
        views.chat(fake_request({
            "user_id": "u2", "session_id": session,
            "message": "My name is Alex"
        }))
        # Turn 2
        resp = views.chat(fake_request({
            "user_id": "u2", "session_id": session,
            "message": "What is my name?"
        }))

    if resp.status == 200 and "Alex" in resp.data.get("reply", ""):
        report(2, PASS)
    else:
        report(2, FAIL, f"history not passed correctly — got: {resp.data}")

# ── Test 3: Spanish input → Spanish reply ────────────────────────────────────
def test3():
    def fake_openai(messages):
        last = messages[-1]["content"]
        if "¿Cómo estás?" in last:
            return "¡Hola! Estoy muy bien, gracias por preguntar 😊"
        return "Hello!"

    views._rate_store.clear()
    with patch.object(views, "_openai_chat", side_effect=fake_openai), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase), \
         patch.object(views, "OPENAI_API_KEY", "sk-fake"):
        resp = views.chat(fake_request({
            "user_id": "u3", "session_id": "s3",
            "message": "¿Cómo estás?"
        }))

    reply = resp.data.get("reply", "")
    # Verify system prompt includes multilingual instruction
    has_lang_instruction = "Detect the language" in views.SYSTEM_PROMPT
    if resp.status == 200 and "¡" in reply and has_lang_instruction:
        report(3, PASS)
    else:
        report(3, FAIL, f"reply: {reply!r}, lang_instruction: {has_lang_instruction}")

# ── Test 4: 11th request → 429 ───────────────────────────────────────────────
def test4():
    views._rate_store.clear()

    def fake_openai(messages): return "ok"

    uid = "u_ratelimit"
    last_status = None
    with patch.object(views, "_openai_chat", side_effect=fake_openai), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase), \
         patch.object(views, "OPENAI_API_KEY", "sk-fake"):
        for i in range(11):
            resp = views.chat(fake_request({
                "user_id": uid, "session_id": "s4",
                "message": f"message {i+1}"
            }))
            last_status = resp.status

    if last_status == 429:
        report(4, PASS)
    else:
        report(4, FAIL, f"11th request returned status {last_status}, expected 429")

# ── Test 5: Missing OPENAI_API_KEY → fallback, no crash ──────────────────────
def test5():
    views._rate_store.clear()
    with patch.object(views, "OPENAI_API_KEY", ""), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase):
        resp = views.chat(fake_request({
            "user_id": "u5", "session_id": "s5",
            "message": "Hello?"
        }))

    has_fallback = "Cassie is thinking" in resp.data.get("reply", "") or \
                   "not configured"      in resp.data.get("error", "")
    if has_fallback and resp.status in (200, 503):
        report(5, PASS)
    else:
        report(5, FAIL, f"got: {resp.data} status={resp.status}")

# ── Test 6: Supabase cassie_chats has both user + assistant rows ──────────────
def test6():
    _db.clear()
    views._rate_store.clear()
    session = str(uuid.uuid4())

    def fake_openai(messages): return "Sure, I can help with that!"

    with patch.object(views, "_openai_chat", side_effect=fake_openai), \
         patch.object(views, "_supabase_request", side_effect=mock_supabase), \
         patch.object(views, "OPENAI_API_KEY", "sk-fake"):
        views.chat(fake_request({
            "user_id": "u6", "session_id": session,
            "message": "Tell me about AnKing"
        }))

    user_rows      = [r for r in _db if r.get("role") == "user"      and r.get("session_id") == session]
    assistant_rows = [r for r in _db if r.get("role") == "assistant" and r.get("session_id") == session]

    if len(user_rows) == 1 and len(assistant_rows) == 1:
        report(6, PASS)
    else:
        report(6, FAIL, f"user rows={len(user_rows)}, assistant rows={len(assistant_rows)}")

# ── Run all ───────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 50)
    test1()
    test2()
    test3()
    test4()
    test5()
    test6()
    print("=" * 50)
    fails = [r for r in results if "FAIL" in r]
    print(f"\n{len(results) - len(fails)}/6 passed, {len(fails)} failed")
    sys.exit(1 if fails else 0)
