# OSATI Requirements & System Status

## System Overview
OSATI is a satellite imagery catalog system consisting of three components:
1.  **Crawler (`packages/crawler`)**: Scheduled task (Cron) that fetches Sentinel-2 imagery metadata from Earth Search STAC API and seeds the database.
2.  **Server (`packages/server`)**: Bun-based backend using ElysiaJS. Stores image metadata in SQLite (`osati.db`).
3.  **Client (`packages/client`)**: React-based frontend (Vite) for visualizing the image catalog on a map.

## Current Features
- **Automated Ingestion**: Crawler fetches and updates image data hourly.
- **Image Catalog**: Database stores image URLs, titles, and types (COG/STAC).
- **Visualization**: Frontend displays images on an interactive map.
- **API**: Simple REST API (`/images`) for listing and adding images.

## Missing Features / Issues
- **Authentication**: No login/register system exists.
    - Backend: `users` table exists but is unused. No API endpoints.
    - Frontend: No Login UI.
- **Versioning**: Inconsistent version numbers across packages.

## New Requirements (v0.1.0)
### 1. Authentication
- **Backend**:
    - Implement `POST /auth/register`: Create new user.
    - Implement `POST /auth/login`: Authenticate and return session/token (JWT).
    - Implement `GET /auth/me`: Verify current session.
    - Use secure password hashing (Argon2 or similar).
- **Frontend**:
    - Create a **Login Page** (`/login`).
    - Add a visible **Login Button** in the Sidebar.
    - Store authentication state (Token) and use it for requests.

### 2. Versioning
- Standardize all package versions to `0.1.0`.
- Maintain a `CHANGELOG.md`.
