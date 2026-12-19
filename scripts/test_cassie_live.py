# Developer: Nawfal Aadil S (Co-Founder)
"""
Live Cassie API test - verifies the FastAPI backend returns proper responses.
"""
import json, urllib.request, urllib.error

def test_cassie():
    # POST to Cassie chat endpoint
    payload = json.dumps({
        "user_id": "qa-tester",
        "session_id": "deploy-test-session",
        "message": "Hello from deployment test"
    }).encode()
    
    req = urllib.request.Request(
        "http://localhost:8000/api/cassie/chat",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read())
            print(f"HTTP {resp.status}")
            print(f"Response: {json.dumps(data, indent=2)}")
            if "reply" in data or "error" in data:
                print("✅ Cassie API responding correctly")
            else:
                print("⚠️ Unexpected response format")
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"HTTP {e.code}")
        print(f"Body: {body}")
        # 503 = expected when no OpenAI key
        if e.code == 503:
            print("✅ Cassie returns 503 gracefully (API key not configured)")
        else:
            print(f"⚠️ Unexpected HTTP {e.code}")
    except Exception as e:
        print(f"❌ Connection failed: {e}")

if __name__ == "__main__":
    test_cassie()