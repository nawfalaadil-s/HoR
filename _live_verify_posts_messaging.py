# Live verification for posts + messaging RLS (safe UAT users, fresh accounts).
# Uses REST only. Prints check name + PASS/FAIL + sanitized detail. Never prints tokens.
# Re-runnable: safe to run before and after applying 23_fix_posts_messaging_rls.sql
import json, os, time, urllib.request, urllib.error

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "House of Ravana", "backend", ".env"))
env = {}
with open(BASE, "r", encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip()

URL = env["SUPABASE_URL"].rstrip("/")
PUB = env["SUPABASE_ANON_KEY"]
SVC = env["SUPABASE_SERVICE_ROLE_KEY"]
TS = time.strftime("%y%m%d%H%M%S")
PASSWORD = "UatPm!" + TS + "zQ7"
SEED_POST = "3b09adea-4c04-41df-91fb-5594f5575e83"

results = []
def record(name, passed, detail=""):
    results.append((name, bool(passed), detail))
    print(f"RESULT {name}: {'PASS' if passed else 'FAIL'} {detail}")

def http(method, path, headers, body=None):
    req = urllib.request.Request(URL + path, method=method, headers=headers,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except Exception as e:
        return -1, str(e).encode()

def show(result, cap=120):
    status, raw = result
    return f"status={status} {raw[:cap].decode('utf-8','replace')}"

def main():
    emails = [f"uatpm.{l}.{TS}@example.com" for l in "abc"]
    tokens, uids = {}, {}
    for lbl, email in zip("abc", emails):
        http("POST", "/auth/v1/signup", {"apikey": PUB, "Content-Type": "application/json"},
             {"email": email, "password": PASSWORD})
    for lbl, email in zip("abc", emails):
        st, raw = http("POST", "/auth/v1/token?grant_type=password",
                       {"apikey": PUB, "Content-Type": "application/json"},
                       {"email": email, "password": PASSWORD})
        if st != 200:
            print("ABORT login", lbl, st, raw[:200]); raise SystemExit(1)
        d = json.loads(raw.decode())
        tokens[lbl] = d["access_token"]
        uids[lbl] = d["user"]["id"]

    ria = {"apikey": PUB, "Authorization": "Bearer " + tokens["a"], "Content-Type": "application/json"}
    rib = {"apikey": PUB, "Authorization": "Bearer " + tokens["b"], "Content-Type": "application/json"}
    ric = {"apikey": PUB, "Authorization": "Bearer " + tokens["c"], "Content-Type": "application/json"}
    rian = {"apikey": PUB, "Content-Type": "application/json"}
    repr_ia = dict(ria, **{"Prefer": "return=representation"})
    repr_ib = dict(rib, **{"Prefer": "return=representation"})
    ua, ub, uc = uids["a"], uids["b"], uids["c"]

    cleanup = []

    # --------------- POSTS --------------------------------
    print("\n== POSTS ==")
    st, raw = http("POST", "/rest/v1/posts", repr_ia,
                   {"user_id": ua, "content": "posts rls verify " + TS, "is_draft": False})
    ok = st == 201
    post_id = None
    if ok and raw:
        d = json.loads(raw.decode())
        post_id = d.get("id") if isinstance(d, dict) else (d[0].get("id") if isinstance(d, list) else None)
    if post_id:
        cleanup.append(("posts", post_id, ua))
    record("POST INSERT", ok, show((st, raw)))

    st, raw = http("GET", f"/rest/v1/posts?select=id,user_id&id=eq.{post_id}&limit=1", ria)
    record("POST READ", st == 200 and post_id is not None, show((st, raw)))

    st, raw = http("POST", "/rest/v1/posts", ria, {"user_id": ub, "content": "identity probe", "is_draft": False})
    record("POST IDENTITY", st in (400, 403, 401), f"{show((st, raw))} (expected denied)")

    st, raw = http("POST", "/rest/v1/posts", rian, {"user_id": ua, "content": "anon probe", "is_draft": False})
    record("POST ANON", st in (401, 403), f"{show((st, raw))} (expected denied)")

    # --------------- MESSAGING ----------------------------
    print("\n== MESSAGING ==")
    conv_id = None
    st, raw = http("POST", "/rest/v1/conversations", repr_ia, {})
    bootstrap_ok = st == 201
    record("MESSAGE BOOTSTRAP", bootstrap_ok, show((st, raw)))
    if bootstrap_ok and raw:
        d = json.loads(raw.decode())
        conv_id = d.get("id") if isinstance(d, dict) else (d[0].get("id") if isinstance(d, list) else None)
    if conv_id:
        cleanup.append(("conversations", conv_id, ua))

    if conv_id is None:
        print("   [note] bootstrap blocked -> dependent messaging checks skipped (no conversation to exercise)")
        for nm in ["MESSAGE PARTICIPANT SELF-JOIN", "MESSAGE PARTICIPANT ADD OTHER", "MESSAGE INSERT",
                   "MESSAGE READ AUTH(participant B)", "MESSAGE UNAUTHORIZED READ DENIED",
                   "MESSAGE UNAUTHORIZED INSERT DENIED", "MESSAGE OUTSIDER SELF-JOIN (note)",
                   "MESSAGE MARK-READ (update own row)", "MESSAGE ANON READ DENIED",
                   "MESSAGE ANON INSERT DENIED"]:
            record(nm, False, "BLOCKED at bootstrap (conversations INSERT 403 RLS)")
    else:
        # A self-joins (existing policy "Users can join conversations")
        st, raw = http("POST", "/rest/v1/conversation_participants", repr_ia,
                       {"conversation_id": conv_id, "user_id": ua})
        self_join_ok = st == 201
        if self_join_ok:
            cleanup.append(("conversation_participants", (conv_id, ua), ua))
        record("MESSAGE PARTICIPANT SELF-JOIN", self_join_ok, show((st, raw)))

        # A adds B (new policy "Participants can add conversation participants")
        st, raw = http("POST", "/rest/v1/conversation_participants", repr_ia,
                       {"conversation_id": conv_id, "user_id": ub})
        add_b_ok = st == 201
        if add_b_ok:
            cleanup.append(("conversation_participants", (conv_id, ub), ua))
        record("MESSAGE PARTICIPANT ADD OTHER", add_b_ok, show((st, raw)))

        # A sends first message
        st, raw = http("POST", "/rest/v1/messages", repr_ia,
                       {"conversation_id": conv_id, "sender_id": ua, "content": "first " + TS})
        msg_ok = st == 201
        if msg_ok and raw:
            d = json.loads(raw.decode())
            mid = d.get("id") if isinstance(d, dict) else (d[0].get("id") if isinstance(d, list) else None)
            if mid:
                cleanup.append(("messages", mid, ua))
        record("MESSAGE INSERT", msg_ok, show((st, raw)))

        # B reads messages (authorized participant)
        st, raw = http("GET", f"/rest/v1/messages?select=id,content&conversation_id=eq.{conv_id}", rib)
        rows_b = len(json.loads(raw.decode() or "[]")) if st == 200 else -1
        record("MESSAGE READ AUTH(participant B)", st == 200 and rows_b >= 1, f"{show((st, raw))} rows={rows_b}")

        # C reads messages (outsider) -> must be empty
        st, raw = http("GET", f"/rest/v1/messages?select=id&conversation_id=eq.{conv_id}", ric)
        rows_c = len(json.loads(raw.decode() or "[]")) if st == 200 else -1
        record("MESSAGE UNAUTHORIZED READ DENIED", st == 200 and rows_c == 0, f"{show((st, raw))} rows={rows_c}")

        # C cannot send into the conversation
        st, raw = http("POST", "/rest/v1/messages", ric,
                       {"conversation_id": conv_id, "sender_id": uc, "content": "sneak"})
        record("MESSAGE UNAUTHORIZED INSERT DENIED", st in (401, 403, 404), show((st, raw)))

        # C tries to add self as participant (records behavior of existing self-join policy)
        st, raw = http("POST", "/rest/v1/conversation_participants", ric,
                       {"conversation_id": conv_id, "user_id": uc})
        if st == 201:
            cleanup.append(("conversation_participants", (conv_id, uc), uc))
        record("MESSAGE OUTSIDER SELF-JOIN (note)", True, f"{show((st, raw))} (behavior recorded)")

        # B updates own participant row (mark-as-read)
        st, raw = http("PATCH", f"/rest/v1/conversation_participants?conversation_id=eq.{conv_id}&user_id=eq.{ub}",
                       rib, {"last_read_at": time.strftime("%Y-%m-%dT%H:%M:%SZ")})
        record("MESSAGE MARK-READ (update own row)", st in (200, 204), show((st, raw)))

        # Anonymous reads denied
        st, raw = http("GET", f"/rest/v1/messages?select=id&conversation_id=eq.{conv_id}", rian)
        rows_anon = len(json.loads(raw.decode() or "[]")) if st == 200 else -1
        record("MESSAGE ANON READ DENIED", st == 200 and rows_anon == 0, f"{show((st, raw))} rows={rows_anon}")

        st, raw = http("POST", "/rest/v1/messages", rian,
                       {"conversation_id": conv_id, "sender_id": ua, "content": "anon"})
        record("MESSAGE ANON INSERT DENIED", st in (401, 403), show((st, raw)))

    st, raw = http("POST", "/rest/v1/conversations", rian, {})
    record("MESSAGE ANON CONV INSERT DENIED", st in (401, 403), show((st, raw)))
# --------------- LIKES / XP REGRESSION --------------------
    print("\n== LIKES/XP REGRESSION ==")
    st, raw = http("GET", "/rest/v1/profiles?select=xp&user_id=eq." + ua, ria)
    xp_before = int(json.loads(raw.decode() or "[]")[0]["xp"]) if st == 200 else -1
    st, raw = http("GET", f"/rest/v1/posts?select=likes_count&id=eq.{SEED_POST}", ria)
    lc_before = int(json.loads(raw.decode() or "[]")[0]["likes_count"]) if st == 200 else -1

    st, raw = http("POST", "/rest/v1/likes", ria, {"post_id": SEED_POST, "user_id": ua})
    like_ok = st == 201
    if like_ok:
        cleanup.append(("likes", (SEED_POST, ua), "a"))
    record("LIKES INSERT", like_ok, show((st, raw)))

    st, raw = http("GET", "/rest/v1/profiles?select=xp&user_id=eq." + ua, ria)
    xp_after = int(json.loads(raw.decode() or "[]")[0]["xp"]) if st == 200 else -1
    record("LIKES/XP +2", like_ok and xp_after == xp_before + 2, f"xp {xp_before} -> {xp_after}")

    st, raw = http("GET", f"/rest/v1/posts?select=likes_count&id=eq.{SEED_POST}", ria)
    lc_after = int(json.loads(raw.decode() or "[]")[0]["likes_count"]) if st == 200 else -1
    record("LIKES COUNT +1", like_ok and lc_after == lc_before + 1, f"likes_count {lc_before} -> {lc_after}")

    st, raw = http("DELETE", f"/rest/v1/likes?post_id=eq.{SEED_POST}&user_id=eq.{ua}", ria)
    unlike_ok = st == 204
    if unlike_ok:
        try:
            cleanup.remove(("likes", (SEED_POST, ua)))
        except ValueError:
            pass
    record("UNLIKE", unlike_ok, show((st, raw)))

    st, raw = http("GET", f"/rest/v1/posts?select=likes_count&id=eq.{SEED_POST}", ria)
    lc_final = int(json.loads(raw.decode() or "[]")[0]["likes_count"]) if st == 200 else -1
    record("LIKES COUNT RESTORED", unlike_ok and lc_final == lc_before, f"likes_count -> {lc_final}")

    # --------------- CLEANUP (own-user DELETE; no service role) --------
    print("\n== CLEANUP ==")
    owner_tokens = {"a": ria, "b": rib, "c": ric}
    for kind, key, owner in reversed(cleanup):
        tok = owner_tokens.get(owner, ria)
        if kind == "posts":
            st, _ = http("DELETE", f"/rest/v1/posts?id=eq.{key}", tok)
            print(f"cleanup posts {key} -> {st}")
        elif kind == "conversations":
            st, _ = http("DELETE", f"/rest/v1/conversations?id=eq.{key}", tok)
            print(f"cleanup conversations {key} -> {st}")
        elif kind == "conversation_participants":
            cid, uid = key
            st, _ = http("DELETE", f"/rest/v1/conversation_participants?conversation_id=eq.{cid}&user_id=eq.{uid}", tok)
            print(f"cleanup participants {cid} {uid} -> {st}")
        elif kind == "messages":
            st, _ = http("DELETE", f"/rest/v1/messages?id=eq.{key}", tok)
            print(f"cleanup messages {key} -> {st}")
        elif kind == "likes":
            pid, uid = key
            st, _ = http("DELETE", f"/rest/v1/likes?post_id=eq.{pid}&user_id=eq.{uid}", tok)
            print(f"cleanup likes {pid} {uid} -> {st}")
    print("cleanup done")

    print("\n== SUMMARY ==")
    for name, passed, detail in results:
        print(f"{'PASS' if passed else 'FAIL'}  {name}  | {detail}")
    fails = [n for n, p, _ in results if not p]
    print("TOTAL_FAIL:", len(fails), "->", fails)
    return 0 if not fails else 1

if __name__ == "__main__":
    raise SystemExit(main())