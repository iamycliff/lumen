# Lumen

Personal development advisor — goals, objectives, targets, milestones, tasks, and daily actions in a futuristic web app.

## Run (frontend + PHP API)

Use two terminals from the project root.

**1. PHP API (SQLite by default)**

```bash
npm run seed:api   # export demo data → backend/database/seed-data.json
npm run api:seed   # migrate + seed SQLite
npm run dev:api    # http://127.0.0.1:8080
```

**2. Next.js**

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app proxies `/api/*` to the PHP server.

**Auth:** [Sign up](http://localhost:3000/signup) or sign in.  
**Demo login:** `clifford@lumen.app` / `lumen`

Without the API running, the UI falls back to localStorage (login still works with the demo password).

## Free AI advisor (Google Gemini)

Advisor calls run on the **PHP API** so the key never hits the browser (Hostinger-safe).

1. Free key via Google login: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Configure:

```bash
cp backend/.env.example backend/.env
# set LUMEN_AI_PROVIDER=gemini
# set LUMEN_AI_API_KEY=your_gemini_key
# set LUMEN_AI_MODEL=gemini-2.0-flash
```

3. Restart `npm run dev:api` — Advisor badge should show **AI connected**.

No key? Offline rules still answer.

### Hostinger

- Point the API vhost at `backend/public` (or a subdomain)
- Set env vars in hPanel (or upload `backend/.env` outside the web root)
- Required for AI: `LUMEN_AI_PROVIDER=gemini`, `LUMEN_AI_API_KEY=...`
- MySQL optional: `LUMEN_DB_DRIVER=mysql` + Hostinger DB credentials
- Frontend: proxy `/api` to your PHP URL (`NEXT_PUBLIC_API_URL` / `LUMEN_API_PROXY`)

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Health check |
| GET | `/advisor/status` | AI vs rules mode |
| GET / PUT | `/state` | Full app state |
| PATCH | `/profile` | Update profile |
| POST / PATCH / DELETE | `/tasks`, `/tasks/{id}` | Task CRUD |
| POST / PATCH / DELETE | `/objectives`, `/objectives/{id}` | Objective CRUD |
| PATCH | `/actions/{id}` | Daily action update |
| POST | `/advisor/ask` | Advisor (AI or rules) |
| POST | `/advisor/briefing` | Refresh insights |
| POST | `/reset` | Reload seed data |

Prefix `/api` is optional on the PHP side (`/api/state` and `/state` both work).

## What's included

- **Home** — command center
- **Today** — focus queue
- **Journey** — yearly goal path with avatar
- **Tasks** — full tracker
- **Plan** — year / month / week / day objectives
- **Review** — insights / analytics
- **Advisor** — rule-based guide (`AdvisorProvider` ready for LLM swap)

## Stack

Next.js · React · Tailwind · Recharts · Framer Motion · **PHP + SQLite/MySQL**
