# OSATI Full Stack Development Runner
Write-Host "🚀 Launching OSATI Development Environment..." -ForegroundColor Cyan

# Ensure data directory exists
if (!(Test-Path "data")) {
    New-Item -ItemType Directory -Force -Path "data" | Out-Null
    Write-Host "Created 'data' directory." -ForegroundColor Gray
}

# 1. Start Backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\dev-backend.ps1" -WindowStyle Normal

# 2. Start Frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\dev-frontend.ps1" -WindowStyle Normal

# 3. Start Crawler
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\dev-crawler.ps1" -WindowStyle Normal

Write-Host "`nAll services have been started in separate windows." -ForegroundColor Green
Write-Host "Backend:  http://localhost:3000"
Write-Host "Frontend: http://localhost:5173"
Write-Host "`nHappy Coding!" -ForegroundColor Cyan
