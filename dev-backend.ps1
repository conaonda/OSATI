# OSATI Backend Runner
Write-Host "🚀 Starting OSATI Backend..." -ForegroundColor Cyan

# 1. Automatic Backup before start
if (Test-Path "..\..\backup.ps1") {
    Write-Host "📦 Creating safety backup..." -ForegroundColor Gray
    powershell.exe -File "..\..\backup.ps1"
}

# Ensure data directory exists
if (!(Test-Path "data")) {
    New-Item -ItemType Directory -Force -Path "data" | Out-Null
    Write-Host "Created 'data' directory." -ForegroundColor Gray
}

# Configuration is automatically loaded from packages\server\.env by Bun

# Navigate and Run
Set-Location "packages\server"
bun run --watch src/index.ts
