# OSATI Crawler Runner
Write-Host "🕷️ Starting OSATI Crawler..." -ForegroundColor Cyan

# Configuration is automatically loaded from packages\crawler\.env by Bun

# Navigate and Run
Set-Location "packages\crawler"
bun run --watch src/index.ts
