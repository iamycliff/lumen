# Lumen PHP API

Lightweight REST API for Lumen. Default storage is SQLite (`backend/database/lumen.sqlite`).

## Quick start

```bash
# from repo root
npm run seed:api
npm run api:seed
npm run dev:api
```

Smoke test:

```bash
curl http://127.0.0.1:8080/health
curl http://127.0.0.1:8080/state | head -c 200
```

## Layout

- `public/index.php` — front controller
- `config/config.php` — DB + CORS
- `src/` — router, PDO, repositories, controllers, advisor
- `database/schema.sql` — tables
- `database/seed-data.json` — demo payload (generated from frontend seed)
