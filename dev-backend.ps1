# OSATI Backend Runner
Write-Host "🚀 Starting OSATI Backend..." -ForegroundColor Cyan

# Ensure data directory exists
if (!(Test-Path "data")) {
    New-Item -ItemType Directory -Force -Path "data" | Out-Null
    Write-Host "Created 'data' directory." -ForegroundColor Gray
}

# Set DB Path relative to root, resolving to absolute path to avoid issues
$rootPath = Get-Location
$env:DB_PATH = Join-Path $rootPath "data\osati.db"

Write-Host "Database Path: $env:DB_PATH" -ForegroundColor Gray

# Navigate and Run
Set-Location "packages\server"
bun run --watch src/index.ts
