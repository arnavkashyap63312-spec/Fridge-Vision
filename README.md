# Fridge-Vision

Track what's in your fridge. Add items by hand or upload a fridge photo / grocery receipt and let Gemini extract them.

## Local development

Two terminals from the repo root (first time: `pip install -r requirements.txt`, `cd frontend && npm install`, and put `GEMINI_API_KEY=...` in `.env`):

```bash
uvicorn app.main:app --reload         # API on :8000
cd frontend && npm run dev            # UI on http://localhost:5173
```

Set `LOG_LEVEL=DEBUG` in `.env` to see raw Gemini output in the backend logs (default `INFO`).

## Backend (FastAPI)

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
echo "GEMINI_API_KEY=your-key" > .env
uvicorn app.main:app --reload        # http://localhost:8000, docs at /docs
```

## Frontend (Vite + React + Tailwind)

```bash
cd frontend
npm install
npm run dev                           # http://localhost:5173, proxies /api to :8000
```

`npm run build` type-checks and emits `frontend/dist`. Set `VITE_API_URL` (see `frontend/.env.example`) when the API is on another origin.

## Layout

```
app/        FastAPI backend: api/v1 routes, models, schemas, services/ai_vision.py
frontend/   src/api (types + fetch client), hooks, components, pages, App.tsx
```
