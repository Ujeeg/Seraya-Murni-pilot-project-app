# Setup development Seraya Admin (Windows PowerShell)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Seraya Admin - Dev Setup ===" -ForegroundColor Cyan

Write-Host "`n[1/4] PostgreSQL (Docker)..." -ForegroundColor Yellow
Push-Location "$Root\database"
docker compose up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "Gagal start Docker. Pastikan Docker Desktop berjalan." -ForegroundColor Red
    Pop-Location
    exit 1
}

Write-Host "Menunggu PostgreSQL siap..."
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    docker compose exec -T postgres pg_isready -U origimilk -d origimilk 2>$null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 2
}
if (-not $ready) {
    Write-Host "PostgreSQL belum siap setelah 60 detik." -ForegroundColor Red
    Pop-Location
    exit 1
}

Write-Host "`n[2/4] Migrasi data marketing..." -ForegroundColor Yellow
pip install -q -r requirements.txt
python migrate.py --marketing-only
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    exit 1
}
Pop-Location

Write-Host "`n[3/4] Backend dependencies..." -ForegroundColor Yellow
Push-Location "$Root\backend"
pip install -q -r requirements.txt
Pop-Location

Write-Host "`n[4/4] Frontend dependencies..." -ForegroundColor Yellow
Push-Location "$Root\apps\admin-web"
if (-not (Test-Path "node_modules")) {
    npm install
}
Pop-Location

Write-Host "`n=== Setup selesai ===" -ForegroundColor Green
Write-Host ""
Write-Host "Jalankan di 2 terminal terpisah:"
Write-Host ""
Write-Host "  Terminal 1 - API:"
Write-Host "    cd backend"
Write-Host '    $env:PYTHONPATH = (Get-Location).Path'
Write-Host "    python -m uvicorn app.main:app --reload --port 8000"
Write-Host ""
Write-Host "  Terminal 2 - Admin Web:"
Write-Host "    cd apps/admin-web"
Write-Host "    npm run dev"
Write-Host ""
Write-Host "Buka http://localhost:3000"
Write-Host "Login admin@origimilk.local / admin123"
Write-Host "API docs http://127.0.0.1:8000/docs"
