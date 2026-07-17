# Isi / reset data dummy untuk testing admin
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Seed data dummy ===" -ForegroundColor Cyan

Push-Location "$Root\database"
docker compose ps --format "{{.Status}}" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Menjalankan PostgreSQL..." -ForegroundColor Yellow
    docker compose up -d
    Start-Sleep -Seconds 5
}
Pop-Location

Push-Location "$Root\backend"
$env:PYTHONPATH = (Get-Location).Path
python scripts/seed_dummy.py
if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }
Pop-Location

Write-Host "`nSelesai. Refresh browser (Ctrl+Shift+R) setelah backend aktif." -ForegroundColor Green
