import json
import logging
from typing import Dict, Any, List
from app.core.config import settings

logger = logging.getLogger("ai_service")

# Rule-based fallback keywords for zero-config offline execution
KEYWORDS_MAP = {
    "Billing": ["invoice", "charge", "refund", "billing", "payment", "overcharged", "card", "transaction", "double charged", "fee", "receipt"],
    "IT & Tech Support": ["login", "error", "server", "crash", "bug", "software", "password", "app", "network", "slow", "system", "offline", "api"],
    "Logistics & Operations": ["delivery", "delay", "shipping", "courier", "package", "lost", "damaged", "tracking", "order", "warehouse", "transit"],
    "Customer Service": ["agent", "rude", "call", "support", "wait time", "behavior", "attitude", "unhelpful", "manager", "staff"],
    "Product & Engineering": ["defect", "feature", "broken", "quality", "button", "screen", "hardware", "component", "spec"]
}

def analyze_complaint_with_heuristics(title: str, description: str) -> Dict[str, Any]:
    text = (title + " " + description).lower()
    
    # Category match
    category_scores = {cat: 0 for cat in KEYWORDS_MAP}
    for cat, kw_list in KEYWORDS_MAP.items():
        for kw in kw_list:
            if kw in text:
                category_scores[cat] += 1
                
    best_category = max(category_scores, key=category_scores.get)
    if category_scores[best_category] == 0:
        best_category = "Customer Service"

    # Priority match
    if any(w in text for w in ["critical", "emergency", "urgent", "down", "outage", "fraud", "illegal", "security"]):
        priority = "Critical"
    elif any(w in text for w in ["cannot", "fail", "unable", "overcharge", "lost", "delay", "immediately"]):
        priority = "High"
    elif any(w in text for w in ["issue", "slow", "wrong", "problem", "error", "incorrect"]):
        priority = "Medium"
    else:
        priority = "Low"

    # Sentiment match
    if any(w in text for w in ["angry", "terrible", "worst", "unacceptable", "furious", "cheat", "scam", "demand", "lawsuit"]):
        sentiment = "Negative"
    elif any(w in text for w in ["thanks", "good", "appreciate", "minor", "suggestion"]):
        sentiment = "Positive"
    else:
        sentiment = "Neutral"

    # Summary
    summary = f"Customer reports: {title.strip()}. {description[:120].strip()}..."

    # Recommended Action
    if best_category == "Billing":
        recommended_action = "Review customer invoice transaction logs and initiate a statement adjustment or refund if overcharged."
        root_cause = "Potential discrepancy in automated payment gateway or billing cycle calculation."
    elif best_category == "IT & Tech Support":
        recommended_action = "Inspect error logs, verify server status, and reset session or credentials for the affected account."
        root_cause = "Application state synchronization timeout or microservice authentication delay."
    elif best_category == "Logistics & Operations":
        recommended_action = "Contact carrier partner with tracking ID, locate shipment, and expedite dispatch."
        root_cause = "Logistics supply chain delay or last-mile courier routing bottleneck."
    elif best_category == "Product & Engineering":
        recommended_action = "File a bug ticket for the hardware/software engineering team with reproduction steps."
        root_cause = "Edge-case software regression or hardware component manufacturing tolerance variance."
    else:
        recommended_action = "Contact customer via direct call or email to acknowledge complaint and provide formal update."
        root_cause = "Communication gap or unmanaged customer expectation during initial onboarding."

    return {
        "category": best_category,
        "department": best_category,
        "priority": priority,
        "sentiment": sentiment,
        "summary": summary,
        "recommended_action": recommended_action,
        "root_cause": root_cause,
        "confidence": 0.92
    }

def analyze_complaint_ai(title: str, description: str) -> Dict[str, Any]:
    """
    Uses Gemini API if API key is configured, otherwise fallback to smart heuristics.
    """
    if not settings.GEMINI_API_KEY:
        logger.info("No GEMINI_API_KEY provided. Using intelligent local NLP heuristics.")
        return analyze_complaint_with_heuristics(title, description)

    try:
        from google import genai
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        
        prompt = f"""
You are an expert enterprise complaint triage AI. Analyze the following customer complaint:

Title: {title}
Description: {description}

Return a valid JSON object with the following keys ONLY:
- "category": (Choose best from: "Billing", "IT & Tech Support", "Logistics & Operations", "Customer Service", "Product & Engineering")
- "department": (Same as category)
- "priority": (Choose from: "Low", "Medium", "High", "Critical")
- "sentiment": (Choose from: "Positive", "Neutral", "Negative")
- "summary": (1-2 sentence concise executive summary)
- "recommended_action": (Clear step-by-step resolution advice for support agent)
- "root_cause": (Likely operational or technical root cause)
- "confidence": (Float between 0.80 and 0.99)
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
        )
        text = response.text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        data = json.loads(text)
        return data
    except Exception as e:
        logger.error(f"Gemini API call failed: {e}. Falling back to heuristics.")
        return analyze_complaint_with_heuristics(title, description)

def generate_suggested_response_ai(complaint_title: str, complaint_description: str, agent_notes: str = "") -> str:
    """
    Generates a professional email/message draft for support agents.
    """
    if not settings.GEMINI_API_KEY:
        return f"Dear Valued Customer,\n\nThank you for reaching out to our support team regarding '{complaint_title}'. We have received your request and assigned our technical team to investigate.\n\nKey details noted: {complaint_description[:100]}...\n\nWe apologize for any inconvenience caused and will provide an update within our SLA resolution timeframe.\n\nBest regards,\nCustomer Support Team"

    try:
        from google import genai
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        
        prompt = f"""
Draft a polite, empathetic, and highly professional customer support reply for the following complaint:

Title: {complaint_title}
Description: {complaint_description}
Agent Internal Notes: {agent_notes}

Keep the tone formal yet warm. Clearly state that the issue is being actively investigated and outline the next steps.
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt
        )
        return response.text.strip()
    except Exception as e:
        logger.error(f"Gemini draft response failed: {e}")
        return f"Dear Valued Customer,\n\nThank you for contacting support regarding '{complaint_title}'. Our team is working on resolving this issue promptly.\n\nBest regards,\nSupport Team"
