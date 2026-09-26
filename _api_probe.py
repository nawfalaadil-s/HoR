"""Connection probe: detect listeners + HTTP health of Django/Vite/Supabase.
Reports ECONNRESET explicitly if that is the failure mode. Writes to _api_probe_out.txt itself.
"""
import os
import socket
import urllib.error
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_api_probe_out.txt")
logf = open(OUT, "w", encoding="utf-8", buffering=1)


def log(msg):
    logf.write(msg + "\n")
    print(msg)


PORTS = [8000, 4173, 3000, 8080, 5000, 5432, 8001]

log("== LISTENERS ==")
for p in PORTS:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(1.0)
    try:
        if s.connect_ex(("127.0.0.1", p)) == 0:
            log(f"port {p}: OPEN")
        else:
            log(f"port {p}: closed")
    except OSError as e:
        log(f"port {p}: probe-error {e}")
    finally:
        s.close()

log("\n== HTTP PROBES ==")


def probe(name, url, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": "conn-probe"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read()
            log(f"{name}: OK status={r.status} len={len(body)}")
            if r.status == 200:
                log(f"  body(head): {body[:160].decode('utf-8', 'replace')}")
    except urllib.error.HTTPError as e:
        log(f"{name}: HTTP status={e.code}")
    except ConnectionResetError:
        log(f"{name}: ECONNRESET (ConnectionResetError)")
    except ConnectionAbortedError:
        log(f"{name}: CONNECTION-ABORTED (ConnectionAbortedError)")
    except socket.timeout:
        log(f"{name}: TIMEOUT")
    except OSError as e:
        log(f"{name}: OSERR {e}")


probe("django-health", "http://127.0.0.1:8000/api/cassie/health")
probe("django-ready", "http://127.0.0.1:8000/api/cassie/health/ready")
probe("django-alive", "http://127.0.0.1:8000/api/cassie/health/alive")
probe("vite-dev", "http://127.0.0.1:4173/")

# Supabase REST (no auth key -> expect 401, which proves connectivity)
try:
    env = {}
    with open(r"House of Ravana/backend/.env", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, _, v = line.partition("=")
                env[k.strip()] = v.strip()
    url = env["SUPABASE_URL"].rstrip("/")
    probe("supabase-rest-v1", url + "/rest/v1/", timeout=15)
    probe("supabase-auth-v1", url + "/auth/v1/health", timeout=15)
except Exception as e:
    log(f"supabase: setup-error {e}")

log("\nDONE")
logf.close()