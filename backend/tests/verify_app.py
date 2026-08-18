import httpx

BASE_URL = "http://127.0.0.1:8000/api"

def verify_full_system():
    print("[+] Testing Full System Endpoints...")

    # 1. Login as Admin
    res = httpx.post(f"{BASE_URL}/auth/login", json={"email": "admin@system.com", "password": "password123"})
    assert res.status_code == 200, f"Login failed: {res.text}"
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[OK] 1. Auth Login OK - Role: Admin")

    # 2. AI Complaint Triage
    res = httpx.post(f"{BASE_URL}/ai/analyze", json={
        "title": "Double charge on monthly SaaS invoice",
        "description": "My credit card was charged twice for $99. Please issue a statement refund."
    })
    assert res.status_code == 200, f"AI analyze failed: {res.text}"
    ai_data = res.json()
    assert ai_data["category"] == "Billing"
    print(f"[OK] 2. AI Triage OK - Category: {ai_data['category']}, Priority: {ai_data['priority']}, Sentiment: {ai_data['sentiment']}")

    # 3. Create Complaint
    res = httpx.post(f"{BASE_URL}/complaints", headers=headers, json={
        "title": "Double charge on monthly SaaS invoice #INV-9021",
        "description": "My credit card was charged twice for $99. Please issue a statement refund.",
        "location": "San Francisco, CA"
    })
    assert res.status_code == 200, f"Create complaint failed: {res.text}"
    cmp = res.json()
    cmp_id = cmp["id"]
    print(f"[OK] 3. Complaint Created OK - Tracking Number: {cmp['tracking_number']}, SLA Status: {cmp['sla_status']}")

    # 4. RAG Chat Assistant
    res = httpx.post(f"{BASE_URL}/rag/chat", headers=headers, json={
        "query": "How long do we have to resolve billing complaints?"
    })
    assert res.status_code == 200, f"RAG chat failed: {res.text}"
    rag_data = res.json()
    print(f"[OK] 4. RAG Grounded Answer OK - Sources: {len(rag_data['sources'])} documents matched")

    # 5. Similar Complaints Vector Search
    res = httpx.get(f"{BASE_URL}/complaints/{cmp_id}/similar", headers=headers)
    assert res.status_code == 200, f"Similar complaints failed: {res.text}"
    print(f"[OK] 5. Vector Similar Complaints Match OK - Found {len(res.json())} historical matches")

    # 6. Analytics & Power BI CSV Export
    res = httpx.get(f"{BASE_URL}/analytics/dashboard", headers=headers)
    assert res.status_code == 200, f"Analytics failed: {res.text}"
    print(f"[OK] 6. Executive Analytics OK - Total Complaints: {res.json()['total']}")

    res = httpx.get(f"{BASE_URL}/analytics/powerbi/export-csv")
    assert res.status_code == 200, f"Power BI export failed: {res.text}"
    print("[OK] 7. Power BI CSV Dataset Export OK")

    print("\n[+] ALL 7 SYSTEM VERIFICATION CHECKS PASSED PERFECTLY!")

if __name__ == "__main__":
    verify_full_system()
