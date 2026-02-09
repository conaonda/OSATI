# OSATI 공개 API 가이드

> **버전**: 0.11.0  
> **위치**: `packages/server/src/api_keys.ts`, `packages/server/src/images.ts`

OSATI 공개 API에 오신 것을 환영합니다! 이 가이드는 OSATI 플랫폼과 프로그래밍 방식으로 상호작용하는 방법을 설명합니다.

## 인증

OSATI 공개 API는 두 가지 인증 방식을 지원합니다:

1. **API 키 (스크립트/자동화 도구에 권장)**:
   - 사이드바의 **개발자** 탭에서 API 키를 생성합니다.
   - 요청의 `X-API-KEY` 헤더에 키를 포함합니다.
   - 형식: `osati_live_[prefix]_[secret]`

2. **JWT 토큰 (웹 클라이언트에서 사용)**:
   - `Authorization` 헤더에 `Bearer <token>` 형식으로 토큰을 포함합니다.

---

## 핵심 엔드포인트

### 1. 위성 이미지 검색
`GET /images`

공간 쿼리를 포함한 다양한 필터를 사용하여 이미지를 검색합니다.

**쿼리 파라미터:**
- `bbox`: `minLon,minLat,maxLon,maxLat` (예: `126.5,37.2,127.5,38.2`)
- `point`: `lon,lat` (예: `127.0,37.5`)
- `start_date` / `end_date`: ISO 8601 형식 문자열 (예: `2024-01-01`)
- `max_cloud_cover`: 최대 구름량 비율 (0-100)
- `source`: 쉼표로 구분된 소스 ID (예: `sentinel-2-l2a,landsat-c2-l2`)
- `limit` / `offset`: 페이지네이션용

**예제:**
```bash
curl -H "X-API-KEY: your_api_key" \
     "http://localhost:3000/images?point=127.0,37.5&max_cloud_cover=10"
```

### 2. 메타데이터 내보내기
`GET /images/:id/export`

이미지 메타데이터를 GeoJSON 또는 CSV 형식으로 내보냅니다.

**쿼리 파라미터:**
- `format`: `geojson` (기본값) 또는 `csv`

### 3. 이미지 다운로드 (리다이렉트)
`GET /images/:id/download`

원본 GeoTIFF/COG 파일로 직접 리다이렉트합니다.

---

## 코드 예제

### Python

```python
import requests

API_URL = "http://localhost:3000"
API_KEY = "your_api_key_here"

headers = {
    "X-API-KEY": API_KEY
}

# 1. 서울 근처 이미지 검색
params = {
    "point": "126.9780,37.5665",
    "max_cloud_cover": 5,
    "limit": 5
}

response = requests.get(f"{API_URL}/images", headers=headers, params=params)
images = response.json()

for img in images:
    print(f"ID: {img['id']}, Title: {img['title']}, URL: {img['url']}")

# 2. 첫 번째 이미지의 다운로드 링크 가져오기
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

## 요청 제한 (Rate Limiting)

- **기본 제한**: API 키/IP당 분당 100회 요청
- 제한 초과 시 `429 Too Many Requests` 상태가 반환됩니다.

---

## 오류 처리

| 상태 코드 | 의미 |
|---|---|
| 401 | 유효하지 않거나 누락된 API 키 / 토큰 |
| 403 | 접근 금지 (소유하지 않은 비공개 컬렉션에 접근 시도) |
| 404 | 리소스를 찾을 수 없음 |
| 429 | 요청 제한 초과 |
| 500 | 내부 서버 오류 |
