# AI-First CRM HCP Module

Production-ready technical assignment implementation for an AI-first CRM "Log HCP Interaction" screen.

## Tech Stack

- Frontend: React, TypeScript, Redux Toolkit, Vite, Inter font
- Backend: Python, FastAPI, SQLAlchemy
- AI Agent: LangGraph-compatible agent layer with 5+ tools
- LLM: Groq supported through `GROQ_API_KEY`; deterministic fallback works without a key
- Database: `DATABASE_URL` driven SQLAlchemy storage, defaults to local SQLite for quick review

## LangGraph Tools Included

1. `log_interaction` - captures structured HCP interaction data.
2. `edit_interaction` - updates previously logged interaction data.
3. `summarize_voice_note` - summarizes voice notes and extracts concerns.
4. `extract_entities` - extracts products, topics, samples, and attendees.
5. `recommend_next_action` - recommends sales follow-up actions.
6. `compliance_check` - flags missing or risky interaction details.

## Run Backend

## Run Everything With Docker

Start the full app with one command:

```bash
docker compose up --build
```

Then open:

```text
http://localhost:5173
```

The Docker setup starts:

- `frontend` on `http://localhost:5173`
- `backend` on `http://localhost:8765`
- `db` as an internal Postgres container

Optional Groq key for real LLM calls:

```bash
$env:GROQ_API_KEY="your-token"
docker compose up --build
```

Stop everything:

```bash
docker compose down
```

Reset the database also:

```bash
docker compose down -v
```

## Run Without Docker

### Backend

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8765
```

Optional Groq setup:

```bash
setx GROQ_API_KEY "your-token"
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Production Build

```bash
cd frontend
npm run build

cd ..\backend
python -m compileall app
```

The frontend expects the backend at `http://localhost:8765` by default because ports `8000-8010` are already occupied on this machine. Set `VITE_API_URL` for another backend URL.
