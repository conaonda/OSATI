@echo off
echo Starting OSATI Local Development Environment...

if not exist "data" mkdir data

:: 1. Start Backend (Port 3000)
:: Config loaded from packages/server/.env
start "OSATI Backend" cmd /k "cd packages\server && bun run --watch src/index.ts"

:: 2. Start Frontend (Port 5173)
start "OSATI Frontend" cmd /k "cd packages\client && bun run dev"

:: 3. Start Crawler (Background Worker)
:: Config loaded from packages/crawler/.env
start "OSATI Crawler" cmd /k "cd packages\crawler && echo Crawler waiting for backend... && timeout /t 5 && bun run --watch src/index.ts"

echo.
echo All services launched in separate windows!
echo Backend: http://localhost:3000
echo Frontend: http://localhost:5173
echo.
echo Happy Coding!
