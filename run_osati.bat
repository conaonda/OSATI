@echo off
echo Creating network osati-net...
podman network create osati-net 2>NUL

echo Building image osati-app...
podman build -t osati-app .
if %errorlevel% neq 0 exit /b %errorlevel%

if not exist "data" mkdir data

echo Starting backend...
podman rm -f backend 2>NUL
podman run -d --name backend --net osati-net -p 3000:3000 -v "%cd%\data":/app/data -e DB_PATH=/app/data/osati.db osati-app bun run --cwd packages/server src/index.ts

echo Starting crawler...
podman rm -f crawler 2>NUL
podman run -d --name crawler --net osati-net -e API_URL=http://backend:3000 osati-app bun run --cwd packages/crawler src/index.ts

echo Starting frontend...
podman rm -f frontend 2>NUL
podman run -d --name frontend --net osati-net -p 5173:5173 -e VITE_API_URL=http://localhost:3000 osati-app bun run --cwd packages/client dev --host

echo Done! Services are running.
echo Backend: http://localhost:3000
echo Frontend: http://localhost:5173
