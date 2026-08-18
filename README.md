# Smart AI-Powered Complaint Management System (ResolveAI)

A full-stack, enterprise-grade **Smart AI-Powered Complaint Management System** built with Python (FastAPI + SQLAlchemy + Pydantic + WebSockets + Pandas + NumPy + FAISS + Google Gemini API) and React (Vite + Tailwind CSS + Lucide Icons + Recharts).

---

## Key Features

- **Automated AI Triage & Classification**: Uses Google Gemini API (with zero-config local heuristic fallback) to automatically classify complaint category, predict priority level, analyze sentiment, generate executive summaries, and identify root causes.
- **RAG Knowledge Assistant**: Grounded Retrieval-Augmented Generation chatbot querying vector-indexed SOP documents & policies with source citations.
- **Similar Complaint Detection**: FAISS / Vector similarity search across past complaint records to display historical resolutions and similarity scores.
- **Executive Analytics & Power BI Data Hub**: Real-time analytics dashboard powered by Pandas & NumPy aggregations with direct Power BI dataset JSON and CSV export endpoints.
- **SLA & Escalation Engine**: Automated SLA deadline calculation, countdown monitoring (`Within SLA`, `At Risk`, `Breached`), and periodic background escalation tasks.
- **Real-Time WebSockets**: Instant live notifications upon complaint creation, status update, and new comment additions.
- **Role-Based Access Control (RBAC)**: Fine-grained permissions for Admin, Department Manager, Support Agent, and Customer roles.

---

## Tech Stack

### Frontend
- React.js 18 + Vite
- Tailwind CSS
- Lucide React Icons
- Recharts Data Visualization
- Axios & React Router DOM

### Backend
- Python 3.11+ / 3.14
- FastAPI & Uvicorn
- SQLAlchemy ORM & SQLite / PostgreSQL
- Pydantic v2 & Pydantic-Settings
- JWT Authentication & Bcrypt
- WebSockets
- Pandas, NumPy & Scikit-Learn
- Google Gemini API (`google-genai`)

---

## Installation & Local Setup

### 1. Backend Setup

```bash
# Navigate to backend folder
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run seed script to generate 500+ realistic complaints & demo users
python seed_data.py

# Start FastAPI server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Swagger API Docs**: [http://127.0.0.1:8000/api/docs](http://127.0.0.1:8000/api/docs)

### 2. Frontend Setup

```bash
# Navigate to frontend folder
cd frontend

# Install NPM packages
npm install

# Start Vite development server
npm run dev
```

- **Application Portal**: [http://127.0.0.1:5173/](http://127.0.0.1:5173/)

---

## Pre-Seeded Demo Credentials

| Role | Email | Password |
|---|---|---|
| **System Admin** | `admin@system.com` | `password123` |
| **Department Manager** | `david.finance@system.com` | `password123` |
| **Support Agent** | `agent1@system.com` | `password123` |
| **Customer** | `john.doe@client.com` | `password123` |

---

## Environment Variables

Create a `.env` file in `backend/` (optional for Gemini API):

```env
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET_KEY=your_super_secret_jwt_key
DATABASE_URL=sqlite:///./smart_complaints.db
```

*Note: If `GEMINI_API_KEY` is omitted, the system seamlessly operates using built-in intelligent NLP heuristic models.*

---

## License

MIT License. Designed for enterprise production demonstration and AI portfolio showcase.
