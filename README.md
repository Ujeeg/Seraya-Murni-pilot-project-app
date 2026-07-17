# Origimilk / Seraya Murni

Aplikasi operasional susu murni pasteurisasi — migrasi dari AppSheet.

## Struktur Proyek

```
database/          PostgreSQL schema + migrasi data Excel
backend/           FastAPI REST API
apps/admin-web/    Panel Admin (Next.js)
```

## Prasyarat

- Docker (PostgreSQL)
- Python 3.11+
- Node.js 20+

## Menjalankan

### 1. Database
```bash
cd database
docker compose up -d
python migrate.py
```

### 2. API Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
python scripts/seed_admin.py
# Windows PowerShell:
$env:PYTHONPATH = (Get-Location).Path
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Admin Web
```bash
cd apps/admin-web
npm install
npm run dev
```

Buka http://localhost:3000

**Login default:**
- Email: `admin@origimilk.local`
- Password: `admin123`

## API Docs

http://127.0.0.1:8000/docs
