import os
import sys
import random
from datetime import datetime, timedelta, timezone

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models import (
    User, Department, Category, Complaint, StatusHistory, Comment,
    Attachment, SLARule, KnowledgeDocument, Notification, AuditLog
)
from app.services.rag_service import rag_pipeline

Base.metadata.create_all(bind=engine)

def seed_database():
    db = SessionLocal()
    print("[+] Starting database seeding...")

    # Clear existing data
    db.query(Comment).delete()
    db.query(StatusHistory).delete()
    db.query(Attachment).delete()
    db.query(Complaint).delete()
    db.query(Category).delete()
    db.query(User).delete()
    db.query(Department).delete()
    db.query(SLARule).delete()
    db.query(KnowledgeDocument).delete()
    db.query(Notification).delete()
    db.query(AuditLog).delete()
    db.commit()

    # 1. SLA Rules
    print("[+] Creating SLA Rules...")
    sla_rules = [
        SLARule(priority="Critical", max_resolution_hours=4, escalation_warning_hours=2, description="Critical outages or security risks"),
        SLARule(priority="High", max_resolution_hours=12, escalation_warning_hours=6, description="Major operational disruptions"),
        SLARule(priority="Medium", max_resolution_hours=24, escalation_warning_hours=12, description="Standard customer issues"),
        SLARule(priority="Low", max_resolution_hours=72, escalation_warning_hours=48, description="Minor feedback or feature inquiries")
    ]
    db.add_all(sla_rules)
    db.commit()

    # 2. Departments
    print("[+] Creating Departments & Categories...")
    departments_data = [
        {"name": "Billing & Finance", "code": "FIN", "desc": "Handles invoice discrepancies, payment gateways, and refunds."},
        {"name": "IT & Tech Support", "code": "IT", "desc": "Handles server outages, software bugs, login issues, and API support."},
        {"name": "Logistics & Operations", "code": "LOG", "desc": "Manages package delivery delays, order tracking, and courier issues."},
        {"name": "Customer Service", "code": "CS", "desc": "General customer inquiry, agent conduct, and account support."},
        {"name": "Product & Engineering", "code": "PROD", "desc": "Product hardware/software defects, UI glitches, and feature requests."}
    ]

    dept_objs = {}
    for d_data in departments_data:
        dept = Department(name=d_data["name"], code=d_data["code"], description=d_data["desc"])
        db.add(dept)
        db.commit()
        db.refresh(dept)
        dept_objs[d_data["name"]] = dept

    # Categories per department
    categories_data = {
        "Billing & Finance": [("Double Payment / Overcharge", 12), ("Invoice Error", 24), ("Refund Request", 24), ("Failed Transaction", 6)],
        "IT & Tech Support": [("Server Outage", 4), ("Authentication Error", 8), ("Mobile App Crash", 12), ("API Gateway Timeout", 6)],
        "Logistics & Operations": [("Delayed Delivery", 24), ("Damaged Package", 12), ("Missing Order", 12), ("Wrong Shipping Address", 18)],
        "Customer Service": [("Unresponsive Support", 24), ("Staff Conduct", 12), ("Subscription Cancellation", 24)],
        "Product & Engineering": [("Software Regression", 12), ("Hardware Defect", 48), ("UI UX Alignment Bug", 36)]
    }

    cat_objs = []
    for dept_name, cat_list in categories_data.items():
        dept = dept_objs[dept_name]
        for cat_name, sla_hrs in cat_list:
            cat = Category(name=cat_name, department_id=dept.id, default_sla_hours=sla_hrs, description=f"{cat_name} procedure category.")
            db.add(cat)
            cat_objs.append(cat)
    db.commit()

    # 3. Users (20 users across roles)
    print("[+] Creating Demo Users...")
    hashed_pwd = get_password_hash("password123")

    users_list = [
        # Admins
        User(name="Alex Rivera (System Admin)", email="admin@system.com", hashed_password=hashed_pwd, role="Admin"),
        User(name="Sarah Jenkins (Admin)", email="sarah.admin@system.com", hashed_password=hashed_pwd, role="Admin"),

        # Department Managers
        User(name="David Miller (Finance Manager)", email="david.finance@system.com", hashed_password=hashed_pwd, role="DepartmentManager", department_id=dept_objs["Billing & Finance"].id),
        User(name="Elena Rostova (IT Manager)", email="elena.it@system.com", hashed_password=hashed_pwd, role="DepartmentManager", department_id=dept_objs["IT & Tech Support"].id),
        User(name="Marcus Vance (Logistics Manager)", email="marcus.logistics@system.com", hashed_password=hashed_pwd, role="DepartmentManager", department_id=dept_objs["Logistics & Operations"].id),
        User(name="Rachel Green (CS Manager)", email="rachel.cs@system.com", hashed_password=hashed_pwd, role="DepartmentManager", department_id=dept_objs["Customer Service"].id),
        User(name="Thomas Wright (Engineering Manager)", email="thomas.prod@system.com", hashed_password=hashed_pwd, role="DepartmentManager", department_id=dept_objs["Product & Engineering"].id),

        # Support Agents
        User(name="Michael Scott", email="agent1@system.com", hashed_password=hashed_pwd, role="SupportAgent", department_id=dept_objs["Billing & Finance"].id),
        User(name="Jim Halpert", email="agent2@system.com", hashed_password=hashed_pwd, role="SupportAgent", department_id=dept_objs["IT & Tech Support"].id),
        User(name="Pam Beesly", email="agent3@system.com", hashed_password=hashed_pwd, role="SupportAgent", department_id=dept_objs["Customer Service"].id),
        User(name="Dwight Schrute", email="agent4@system.com", hashed_password=hashed_pwd, role="SupportAgent", department_id=dept_objs["Logistics & Operations"].id),
        User(name="Ryan Howard", email="agent5@system.com", hashed_password=hashed_pwd, role="SupportAgent", department_id=dept_objs["Product & Engineering"].id),

        # Customers
        User(name="John Doe", email="john.doe@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Emily Clarke", email="emily.clarke@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Robert Johnson", email="robert.j@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Sophia Turner", email="sophia.t@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Daniel Craig", email="daniel.c@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Jessica Alba", email="jessica.a@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Bruce Wayne", email="bruce.w@client.com", hashed_password=hashed_pwd, role="Customer"),
        User(name="Clark Kent", email="clark.k@client.com", hashed_password=hashed_pwd, role="Customer")
    ]

    db.add_all(users_list)
    db.commit()

    customers = [u for u in users_list if u.role == "Customer"]
    agents = [u for u in users_list if u.role in ["SupportAgent", "DepartmentManager"]]

    # 4. Create 500+ Realistic Complaints
    print("[+] Generating 500 Realistic Complaints across departments & statuses...")
    
    sample_titles_by_dept = {
        "Billing & Finance": [
            "Overcharged on monthly SaaS subscription", "Double transaction deducted from credit card",
            "Refund requested 10 days ago still pending", "Incorrect GST charge on invoice #INV-9021",
            "Payment gateway timeout during checkout", "Unauthorized recurring charge after cancellation"
        ],
        "IT & Tech Support": [
            "Unable to log into customer portal after password reset", "Mobile app crashing on startup after v2.4 update",
            "API endpoint returning 500 internal server error", "Cloud sync failing for enterprise dataset",
            "Database connection timeout during peak hours", "SSO integration failing with SAML response error"
        ],
        "Logistics & Operations": [
            "Package delayed by 5 days in regional warehouse", "Damaged shipment box received via express courier",
            "Tracking status stuck at 'In Transit' for 1 week", "Incorrect delivery address recorded by driver",
            "Missing item from multi-box hardware shipment", "Delivery attempt failed without contact"
        ],
        "Customer Service": [
            "Agent disconnected live chat call without resolving issue", "Unhelpful response regarding policy inquiry",
            "Waited over 45 minutes on telephone queue", "Subscription cancellation request ignored by support",
            "Escalation request denied by customer support rep"
        ],
        "Product & Engineering": [
            "Dashboard metric widget displaying incorrect percentage", "Export to CSV button unresponsive in browser",
            "Dark mode font contrast issue on mobile screen", "Memory leak in background sync service",
            "Feature request: Multi-factor authentication option"
        ]
    }

    statuses = ["Open", "In Progress", "Escalated", "Resolved", "Closed"]
    status_weights = [0.25, 0.35, 0.10, 0.20, 0.10]
    priorities = ["Low", "Medium", "High", "Critical"]
    priority_weights = [0.30, 0.45, 0.18, 0.07]
    sentiments = ["Positive", "Neutral", "Negative"]

    now = datetime.now(timezone.utc)

    for i in range(1, 505):
        dept_name = random.choice(list(departments_data_dict := departments_data))["name"]
        dept = dept_objs[dept_name]
        dept_cats = [c for c in cat_objs if c.department_id == dept.id]
        cat = random.choice(dept_cats) if dept_cats else cat_objs[0]

        title = random.choice(sample_titles_by_dept[dept_name]) + f" #{i}"
        desc = f"Customer experienced {title.lower()} on device/account. Details: Issue occurred unexpectedly and requires immediate attention from {dept_name} team."

        status = random.choices(statuses, weights=status_weights)[0]
        priority = random.choices(priorities, weights=priority_weights)[0]
        sentiment = random.choice(sentiments) if status != "Escalated" else "Negative"
        customer = random.choice(customers)
        assigned_agent = random.choice([a for a in agents if a.department_id == dept.id or a.role == "Admin"]) if status != "Open" else None

        # Random created date in last 60 days
        days_ago = random.randint(0, 60)
        hours_ago = random.randint(0, 23)
        created_at = now - timedelta(days=days_ago, hours=hours_ago)
        
        # SLA calculation
        sla_hours = 4 if priority == "Critical" else (12 if priority == "High" else (24 if priority == "Medium" else 72))
        sla_deadline = created_at + timedelta(hours=sla_hours)

        resolved_at = None
        if status in ["Resolved", "Closed"]:
            res_hours = random.randint(1, sla_hours + 10)
            resolved_at = created_at + timedelta(hours=res_hours)

        # Determine SLA Status
        if status in ["Resolved", "Closed"]:
            sla_status = "Within SLA" if resolved_at <= sla_deadline else "Breached"
        else:
            if now > sla_deadline:
                sla_status = "Breached"
                if status == "Open": status = "Escalated"
            elif now > (sla_deadline - timedelta(hours=3)):
                sla_status = "At Risk"
            else:
                sla_status = "Within SLA"

        c = Complaint(
            tracking_number=f"CMP-{1000 + i}",
            title=title,
            description=desc,
            user_id=customer.id,
            department_id=dept.id,
            category_id=cat.id,
            assigned_agent_id=assigned_agent.id if assigned_agent else None,
            priority=priority,
            status=status,
            sla_status=sla_status,
            location=random.choice(["New York, NY", "San Francisco, CA", "London, UK", "Chicago, IL", "Austin, TX"]),
            contact_info=customer.email,
            sentiment=sentiment,
            summary=f"Summary for {title}: {desc[:80]}...",
            recommended_action=f"Verify details with {dept_name} procedure and execute resolution protocol.",
            root_cause=f"Operational or technical bottleneck identified in {cat.name}.",
            ai_confidence=round(random.uniform(0.88, 0.99), 2),
            sla_deadline=sla_deadline,
            resolved_at=resolved_at,
            created_at=created_at,
            updated_at=resolved_at or created_at
        )
        db.add(c)
        if i % 100 == 0:
            db.commit()
            print(f"  Processed {i}/500 complaints...")

    db.commit()

    # 5. Add Knowledge Base Documents to RAG
    print("[+] Indexing Knowledge Base SOPs into RAG Pipeline...")
    sop_docs = [
        ("Billing & Refund SLA Standard Operating Procedure", "Billing & Finance", """
COMPANY BILLING PROCEDURE SOP-2026:
1. Double Payment & Overcharge Complaints: All billing complaints alleging duplicate card deductions must be resolved within 12 business hours. Support agents must verify transaction hashes with our Stripe payment gateway log before issuing a direct refund.
2. Escalation Pathway: If a refund request exceeds $500, approval from the Finance Department Manager is mandatory.
3. SLA Window: Standard billing queries must be acknowledged in 2 hours and resolved within 24 hours.
        """),
        ("IT Incident Response & Escalation Framework", "IT & Tech Support", """
IT INCIDENT RESPONSE GUIDELINE:
1. Critical Server Outages: Critical priority incidents (P1) carry a strict 4-hour resolution SLA. Automated PagerDuty alerts notify the on-call DevOps lead immediately.
2. Authentication & SAML Issues: Support agents must verify if the issue affects single-user or enterprise tenant scope before reissuing SSO tokens.
3. Escalation: Unresolved IT complaints after 3 hours automatically escalate to Elena Rostova (IT Manager).
        """),
        ("Logistics & Carrier SLA Policy", "Logistics & Operations", """
LOGISTICS COURIER GUIDELINE:
1. Package Delays: Courier shipments stuck for over 48 hours in transit trigger an investigation with FedEx/DHL partner portals.
2. Damaged Goods Replacement: If a shipment arrives damaged, customer service will dispatch a replacement product within 24 hours without waiting for courier claim return receipt.
        """)
    ]

    for title, dept_name, content in sop_docs:
        dept = dept_objs[dept_name]
        doc = KnowledgeDocument(
            title=title,
            file_name=f"{dept.code}_SOP.txt",
            file_path=f"/uploads/{dept.code}_SOP.txt",
            file_type="txt",
            department_id=dept.id,
            chunk_count=3,
            status="Indexed"
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        rag_pipeline.add_document(doc.id, title, dept_name, content, "txt")

    print("[+] Database seeding completed successfully!")

if __name__ == "__main__":
    seed_database()
