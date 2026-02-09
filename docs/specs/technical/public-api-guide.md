# OSATI Public API Guide

Welcome to the OSATI Public API! This guide explains how to interact with the OSATI platform programmatically.

## Authentication

The OSATI Public API supports two types of authentication:

1.  **API Keys (Recommended for scripts/automated tools)**:
    -   Generate an API Key from the **Developer** tab in the Sidebar.
    -   Include the key in the `X-API-KEY` header of your requests.
    -   Format: `osati_live_[prefix]_[secret]`

2.  **JWT Tokens (Used by the web client)**:
    -   Include the token in the `Authorization` header as `Bearer <token>`.

---

## Core Endpoints

### 1. Search Satellite Images
`GET /images`

Search for images using various filters including spatial queries.

**Query Parameters:**
- `bbox`: `minLon,minLat,maxLon,maxLat` (e.g. `126.5,37.2,127.5,38.2`)
- `point`: `lon,lat` (e.g. `127.0,37.5`)
- `start_date` / `end_date`: ISO 8601 strings (e.g. `2024-01-01`)
- `max_cloud_cover`: Max percentage (0-100)
- `source`: Comma-separated source IDs (e.g. `sentinel-2-l2a,landsat-c2-l2`)
- `limit` / `offset`: For pagination

**Example:**
```bash
curl -H "X-API-KEY: your_api_key" \
     "http://localhost:3000/images?point=127.0,37.5&max_cloud_cover=10"
```

### 2. Export Metadata
`GET /images/:id/export`

Export image metadata in GeoJSON or CSV format.

**Query Parameters:**
- `format`: `geojson` (default) or `csv`

### 3. Download Image (Redirect)
`GET /images/:id/download`

Redirects directly to the original GeoTIFF/COG file.

---

## Code Examples

### Python

```python
import requests

API_URL = "http://localhost:3000"
API_KEY = "your_api_key_here"

headers = {
    "X-API-KEY": API_KEY
}

# 1. Search for images near Seoul
params = {
    "point": "126.9780,37.5665",
    "max_cloud_cover": 5,
    "limit": 5
}

response = requests.get(f"{API_URL}/images", headers=headers, params=params)
images = response.json()

for img in images:
    print(f"ID: {img['id']}, Title: {img['title']}, URL: {img['url']}")

# 2. Get download link for the first image
if images:
    img_id = images[0]['id']
    download_url = f"{API_URL}/images/{img_id}/download"
    print(f"Direct Link: {download_url}")
```

### JavaScript (Node.js / Bun)

```javascript
const API_URL = 'http://localhost:3000';
const API_KEY = 'your_api_key_here';

async function searchImages() {
  const params = new URLSearchParams({
    bbox: '126.5,37.0,127.5,38.0',
    source: 'sentinel-2-l2a'
  });

  const res = await fetch(`${API_URL}/images?${params}`, {
    headers: { 'X-API-KEY': API_KEY }
  });

  const data = await res.json();
  console.log('Found images:', data.length);
  
  data.forEach(img => {
    console.log(`- ${img.title} (${img.created_at})`);
  });
}

searchImages();
```

---

## Rate Limiting

- **Default Limit**: 100 requests per minute per API Key/IP.
- Exceeding the limit will return a `429 Too Many Requests` status.

---

## Error Handling

| Status | Meaning |
|---|---|
| 401 | Invalid or missing API Key / Token |
| 403 | Forbidden (trying to access a private collection you don't own) |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
