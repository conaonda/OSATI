# OSATI Crawler Runner
Write-Host "🕷️ Starting OSATI Crawler..." -ForegroundColor Cyan

# Set API URL
$env:API_URL = "http://localhost:3000"
Write-Host "Target API: $env:API_URL" -ForegroundColor Gray

# Navigate and Run
Set-Location "packages\crawler"
bun run --watch src/index.ts
