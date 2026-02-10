# OSATI v1.0 Quick Start Guide

Welcome to OSATI (Open Satellite Imagery)! This guide will help you get started with running the platform locally and performing your first satellite imagery analysis.

## Prerequisites

- **Bun**: v1.0 or higher ([Install Bun](https://bun.sh/))
- **Git**: Latest version

## Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/your-org/osati.git
    cd osati
    ```

2.  **Install Dependencies**
    ```bash
    bun install
    ```

## Starting the Application

You can start the entire stack (Frontend, Backend, Crawler) with a single command or run each service individually.

### Option A: Automatic Start (Recommended)

**Windows**:
```bash
.\dev.bat
```
**PowerShell**:
```powershell
.\dev-all.ps1
```

### Option B: Manual Start

Open 3 terminal windows/tabs:

1.  **Backend (API Server)**:
    ```bash
    cd packages/server
    bun run src/index.ts
    ```
    *Running on: http://localhost:3000*

2.  **Frontend (Client)**:
    ```bash
    cd packages/client
    bun run dev
    ```
    *Running on: http://localhost:5173*

3.  **Crawler (Data Collector)**:
    ```bash
    cd packages/crawler
    bun run src/index.ts
    ```

## Usage Guide

### 1. Register & Login
1.  Open [http://localhost:5173](http://localhost:5173) in your browser.
2.  Click **"Login / Register"** in the sidebar.
3.  Select the **"Register"** tab.
4.  Enter your details (Email, Password, Name).
5.  Click **"Register"** to create an account and automatically log in.

### 2. Search for Imagery
1.  Navigate to the map view.
2.  Use the **Search Filters** in the sidebar:
    - **Date Range**: Select a start and end date.
    - **Cloud Cover**: Adjust the slider (e.g., < 10%).
    - **Sources**: Select specific satellites (e.g., Sentinel-2, Landsat).
3.  The map will update with matching imagery footprints.

### 3. Analyze & Visualize
1.  Click on an image footprint on the map or select from the sidebar list.
2.  The image details modal will appear.
3.  Click **"View on Map"** to see the high-resolution COG (Cloud Optimized GeoTIFF) overlay.
4.  Use the **Analysis Tools** (NDVI, Swipe) from the toolbar to analyze the image.

### 4. Download Data
1.  In the image details modal, click the **"Download"** button.
2.  The original GeoTIFF file will be downloaded to your local machine.

## Troubleshooting

-   **Port Conflicts**: Ensure ports `3000` (Backend) and `5173` (Frontend) are free.
-   **Database**: If you encounter database errors, delete your database file (specified by `DB_PATH` in `.env`) and restart the backend to recreate the schema.

---

**Need Help?**
Check the full documentation in `docs/` or open an issue on GitHub.
