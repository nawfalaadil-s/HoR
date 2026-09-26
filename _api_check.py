"""Connection probe: detect listeners + HTTP health of Django/Vite/Supabase.
Reports ECONNRESET explicitly if that is the failure mode. Prints only non-secret info.
"""
import json
import socket
import urllib.error
import urllib.request

PORTS = [8000, 4173, 3000, 8080, 5000, 5432, 8001]

print("== LISTENERS ==")
for p in PORTS:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(1.5)
    try:
        if s.connect_ex(("127.0.0.1", p)) == 0:
            print(f"port {p}: OPEN")
        else:
            print(f"port {p}: closed")
    except OSError as e:
        print(f"port {p}: probe-error {e}")
    finally:
        s.close()

print("\n== HTTP PROBES ==")


def probe(name, url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": "conn-probe"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read()
            print(f"{name}: OK status={r.status} len={len(body)}")
            if r.status == 200:
                print(f"  body(head): {body[:160].decode('utf-8', 'replace')}")
    except urllib.error.HTTPError as e:
        print(f"{name}: HTTP status={e.code}")
    except ConnectionResetError:
        print(f"{name}: ECONNRESET (ConnectionResetError)")
    except ConnectionAbortedError:
        print(f"{name}: CONNECTION-ABORTED (ConnectionAbortedError)")
    except socket.timeout:
        print(f"{name}: TIMEOUT")
    except OSError as e:
        print(f"{name}: OSERR {e}")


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
    print(f"supabase: setup-error {e}")

print("\nDONE")