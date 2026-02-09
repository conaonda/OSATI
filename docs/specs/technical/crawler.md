# 크롤러 시스템 (Crawler System)

> **버전**: 0.10.0  
> **위치**: `packages/crawler/src/index.ts`, `packages/crawler/src/config.ts`  
> **의존성**: `node-cron`

## 개요

OSATI 크롤러는 외부 STAC(SpatioTemporal Asset Catalog) API에서 다양한 위성 이미지 메타데이터를 수집하여
OSATI 서버에 저장하는 자동화된 **다중 소스 수집 시스템**입니다.

### v0.3.0 주요 변경사항

- 5개의 공개 위성 데이터 소스 지원
- 설정 기반 아키텍처로 확장 용이
- 소스별 에셋 추출 우선순위 지원
- 확장된 메타데이터 (SAR/광학 전용 필드)
- 수집 통계 및 Rate Limiting

## 지원 데이터 소스

| 소스 ID | 이름 | 설명 | 해상도 | 데이터 타입 |
|---------|------|------|--------|-------------|
| `sentinel-2-l2a` | Sentinel-2 L2A | ESA 광학 위성 (대기 보정) | 10m | 광학 |
| `sentinel-1-grd` | Sentinel-1 GRD | ESA SAR 레이더 위성 | 10m | SAR |
| `landsat-c2-l2` | Landsat C2 L2 | USGS Landsat 8/9 | 30m | 광학 |
| `cop-dem-glo-30` | Copernicus DEM | 전구 수치표고모델 | 30m | DEM |
| `naip` | NAIP | 미국 항공사진 | 1m | 항공 |

## 아키텍처 (v0.3.0)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      OSATI Multi-Source Crawler                         │
│                                                                          │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐              │
│  │  config.ts   │───▶│ harvestAll() │───▶│  POST /images│              │
│  │ DATA_SOURCES │    │   Function   │    │  (to Server) │              │
│  └──────────────┘    └──────────────┘    └──────────────┘              │
│         │                   │                                           │
│         │                   ▼                                           │
│    ┌────┴────────────────────────────────────────────────┐             │
│    │              For each enabled source:               │             │
│    │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │             │
│    │  │ Sentinel-2  │  │ Sentinel-1  │  │  Landsat    │ │             │
│    │  │    L2A      │  │    GRD      │  │   C2 L2     │ │             │
│    │  └─────────────┘  └─────────────┘  └─────────────┘ │             │
│    │  ┌─────────────┐  ┌─────────────┐                  │             │
│    │  │ Copernicus  │  │    NAIP     │                  │             │
│    │  │    DEM      │  │  (Aerial)   │                  │             │
│    │  └─────────────┘  └─────────────┘                  │             │
│    └────────────────────────────────────────────────────┘             │
│                             │                                           │
└─────────────────────────────┼───────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │    Earth Search STAC API      │
              │  (Element84/AWS 호스팅)        │
              │                               │
              │  인증 불필요 (공개 API)         │
              └───────────────────────────────┘
```

## 설정 구조 (config.ts)

### DataSource 인터페이스

각 데이터 소스는 다음 인터페이스로 정의됩니다:

```typescript
interface DataSource {
  id: string;              // 고유 식별자
  name: string;            // 표시 이름
  description: string;     // 설명
  stacApi: string;         // STAC API 엔드포인트
  collection: string;      // STAC 컬렉션 ID
  
  // 필터링 옵션
  query?: Record<string, any>;  // STAC 쿼리 필터
  limit?: number;               // 결과 개수 제한
  
  // 에셋 추출 설정
  assetKey: string;             // 우선 에셋 키 (예: 'visual', 'vv')
  fallbackAssetKeys?: string[]; // 대체 에셋 키
  
  // 메타데이터 설정
  platform: string;             // 위성/플랫폼 이름
  dataType: 'optical' | 'sar' | 'dem' | 'aerial' | 'thermal';
  resolution?: string;          // 해상도 정보
  
  // 활성화 여부
  enabled: boolean;
}
```

### 설정 예시

```typescript
// Sentinel-2 L2A 설정
{
  id: 'sentinel-2-l2a',
  name: 'Sentinel-2 Level-2A',
  description: 'ESA Sentinel-2 대기 보정 멀티스펙트럴 이미지 (10m 해상도)',
  stacApi: EARTH_SEARCH_API,
  collection: 'sentinel-2-l2a',
  query: { 'eo:cloud_cover': { lt: 20 } },
  limit: 10,
  assetKey: 'visual',
  fallbackAssetKeys: ['thumbnail', 'overview'],
  platform: 'Sentinel-2',
  dataType: 'optical',
  resolution: '10m',
  enabled: true
}

// Sentinel-1 GRD (SAR) 설정
{
  id: 'sentinel-1-grd',
  name: 'Sentinel-1 GRD',
  description: 'ESA Sentinel-1 Ground Range Detected SAR 이미지',
  stacApi: EARTH_SEARCH_API,
  collection: 'sentinel-1-grd',
  query: {},  // SAR는 구름 영향 없음
  limit: 10,
  assetKey: 'vv',  // VV 편파
  fallbackAssetKeys: ['vh', 'thumbnail'],
  platform: 'Sentinel-1',
  dataType: 'sar',
  resolution: '10m',
  enabled: true
}
```

### 헬퍼 함수

```typescript
// 활성화된 소스만 반환
function getEnabledSources(): DataSource[]

// ID로 소스 검색
function getSourceById(id: string): DataSource | undefined

// 데이터 타입별 필터링
function getSourcesByType(dataType: DataSource['dataType']): DataSource[]
```

## 크롤링 방식 상세

### 1. HTTP Client 기반 크롤링

브라우저 자동화(Playwright, Puppeteer)가 아닌 **순수 HTTP 요청**을 사용합니다.

```typescript
const response = await fetch(STAC_API, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    collections: ['sentinel-2-l2a'],
    limit: 5,
    query: {
      "eo:cloud_cover": { "lt": 10 }
    }
  })
});
```

**장점**:
- 가볍고 빠른 실행
- 서버 리소스 최소화
- API 기반이므로 안정적
- 브라우저 렌더링 불필요

### 2. STAC API 프로토콜

#### STAC이란?

**SpatioTemporal Asset Catalog**는 지리공간 데이터를 위한 표준 메타데이터 형식입니다.

```
STAC Hierarchy:
┌─────────────────┐
│    Catalog      │  (최상위 컨테이너)
├─────────────────┤
│   Collection    │  (데이터셋 그룹: sentinel-2-l2a)
├─────────────────┤
│      Item       │  (개별 관측 장면)
├─────────────────┤
│     Asset       │  (실제 데이터 파일: COG, thumbnail)
└─────────────────┘
```

#### 사용 중인 STAC API

| 속성 | 값 |
|------|-----|
| **엔드포인트** | `https://earth-search.aws.element84.com/v1/search` |
| **제공자** | Element84 (AWS 호스팅) |
| **데이터셋** | Sentinel-2 Level-2A |
| **프로토콜** | STAC API 1.0 |
| **인증** | 불필요 (공개 API) |

### 3. 요청 구조 (Request Structure)

```typescript
const requestBody = {
  // 수집 대상 컬렉션
  collections: ['sentinel-2-l2a'],
  
  // 결과 개수 제한
  limit: 5,
  
  // 필터 조건 (CQL2 기반)
  query: {
    "eo:cloud_cover": { "lt": 10 }  // 구름량 10% 미만
  }
};
```

#### 사용 가능한 쿼리 파라미터

| 파라미터 | 타입 | 설명 | 예시 |
|----------|------|------|------|
| `collections` | string[] | 대상 컬렉션 ID | `["sentinel-2-l2a"]` |
| `limit` | number | 반환 개수 제한 | `5`, `100` |
| `bbox` | number[] | 관심 영역 | `[126.5, 33.1, 130.9, 38.6]` |
| `datetime` | string | 시간 범위 | `"2024-01-01/2024-12-31"` |
| `query` | object | 속성 필터 | `{"eo:cloud_cover": {"lt": 10}}` |

### 4. 응답 처리 (Response Processing)

STAC API 응답은 GeoJSON FeatureCollection 형식입니다:

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "S2A_32TQM_20250207_0_L2A",
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[11.6, 48.0], [12.0, 48.0], ...]]
      },
      "bbox": [11.6, 47.5, 12.7, 48.5],
      "properties": {
        "datetime": "2025-02-07T10:30:00Z",
        "platform": "sentinel-2a",
        "instruments": ["msi"],
        "eo:cloud_cover": 2.5
      },
      "assets": {
        "visual": {
          "href": "https://sentinel-cogs.s3.us-west-2.amazonaws.com/...",
          "type": "image/tiff; application=geotiff; profile=cloud-optimized"
        },
        "thumbnail": {
          "href": "https://..."
        }
      }
    }
  ]
}
```

### 5. 데이터 추출 로직

```typescript
for (const item of data.features) {
  // 1. COG URL 추출 (visual asset 우선)
  const cogUrl = item.assets?.visual?.href;
  
  if (cogUrl) {
    // 2. 메타데이터 구성
    const payload = {
      url: cogUrl,
      type: 'cog',
      title: `Sentinel-2: ${item.id}`,
      metadata: {
        geometry: item.geometry,      // GeoJSON Polygon
        bbox: item.bbox,              // [minX, minY, maxX, maxY]
        datetime: item.properties?.datetime,
        platform: item.properties?.platform,
        instruments: item.properties?.instruments
      }
    };
    
    // 3. OSATI 서버로 전송
    await fetch(`${API_URL}/images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }
}
```

## 스케줄링

### Cron 표현식

```typescript
import cron from 'node-cron';

// 매 시각 정각에 실행 (0분)
cron.schedule('0 * * * *', harvest);

// 시작 시 즉시 1회 실행
harvest();
```

### Cron 표현식 해석

```
 ┌───────────── 분 (0-59)
 │ ┌───────────── 시 (0-23)
 │ │ ┌───────────── 일 (1-31)
 │ │ │ ┌───────────── 월 (1-12)
 │ │ │ │ ┌───────────── 요일 (0-7, 0과 7은 일요일)
 │ │ │ │ │
 0 * * * *   ← 매 시각 정각
```

### 스케줄링 옵션 예시

| 스케줄 | Cron 표현식 | 설명 |
|--------|-------------|------|
| 매 시간 | `0 * * * *` | 현재 설정 |
| 30분마다 | `*/30 * * * *` | 더 자주 수집 |
| 매일 자정 | `0 0 * * *` | 하루 1회 |
| 매주 월요일 | `0 0 * * 1` | 주 1회 |

## 오류 처리

### 현재 구현된 오류 처리

```typescript
async function harvest() {
  try {
    const response = await fetch(STAC_API, {...});
    
    // STAC API 오류 체크
    if (!response.ok) {
      throw new Error(`STAC API Error: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    for (const item of items) {
      try {
        // 개별 이미지 저장 시도
        await fetch(`${API_URL}/images`, {...});
      } catch (err) {
        // 개별 실패 시 로그 후 계속 진행
        console.error(`Failed to save ${item.id}`, err);
      }
    }
  } catch (error) {
    // 전체 수집 실패 시 로그
    console.error('Harvest Error:', error);
  }
}
```

### 오류 유형별 처리

| 오류 유형 | 현재 처리 | 권장 개선 |
|-----------|-----------|-----------|
| STAC API 연결 실패 | 로그 출력 후 종료 | Exponential backoff 재시도 |
| STAC API 응답 오류 | 예외 발생 후 종료 | 상태 코드별 분기 처리 |
| 개별 이미지 저장 실패 | 로그 후 다음 항목 진행 | Dead Letter Queue |
| 네트워크 타임아웃 | 기본 fetch 타임아웃 | 커스텀 타임아웃 설정 |

## 환경 변수

| 변수명 | 필수 | 기본값 | 설명 |
|--------|------|--------|------|
| `API_URL` | 선택 | `http://localhost:3000` | OSATI 서버 URL |

## 데이터 흐름

```
1. Cron Trigger (매 시간)
        │
        ▼
2. Earth Search STAC API 요청
   POST /search
   - collections: sentinel-2-l2a
   - limit: 5
   - query: cloud_cover < 10%
        │
        ▼
3. 응답 파싱 (GeoJSON FeatureCollection)
   - features[] 순회
        │
        ▼
4. 각 Item에서 Asset 추출
   - assets.visual.href → COG URL
   - geometry, bbox, datetime 등
        │
        ▼
5. OSATI Server로 POST
   POST /images
   - url: COG URL
   - type: 'cog'
   - metadata: {...}
        │
        ▼
6. Server: URL 유효성 검증
   - HEAD 요청으로 접근 가능 확인
   - Content-Type 확인
        │
        ▼
7. SQLite에 저장
   - 중복 URL은 INSERT 거부 (UNIQUE)
```

## COG (Cloud Optimized GeoTIFF)

### COG란?

**Cloud Optimized GeoTIFF**는 HTTP Range 요청을 통해 필요한 부분만 스트리밍할 수 있는
최적화된 GeoTIFF 형식입니다.

```
일반 GeoTIFF:
┌─────────────────────────────────┐
│  전체 파일 다운로드 필요 (수 GB)  │
└─────────────────────────────────┘

Cloud Optimized GeoTIFF:
┌─────────┬─────────┬─────────┐
│ Header  │  Tile   │  Tile   │  ← HTTP Range로 필요한 타일만 요청
│ + Index │   1     │   2     │
└─────────┴─────────┴─────────┘
```

### 장점

- **빠른 로딩**: 전체 파일 다운로드 불필요
- **효율적**: 필요한 해상도/영역만 로드
- **호환성**: 표준 GeoTIFF 도구와 호환
- **스트리밍**: Progressive 렌더링 가능

## 확장 가능성

### 추가 컬렉션 지원

```typescript
const COLLECTIONS = [
  'sentinel-2-l2a',      // Sentinel-2 Level-2A
  'landsat-c2-l2',       // Landsat Collection 2 Level-2
  'cop-dem-glo-30',      // Copernicus DEM
  'naip'                 // NAIP Imagery
];
```

### 지역 필터링

```typescript
// 한국 영역만 수집
const KOREA_BBOX = [124.6, 33.1, 131.9, 38.6];

const requestBody = {
  collections: ['sentinel-2-l2a'],
  bbox: KOREA_BBOX,
  limit: 10
};
```

### 시간 범위 필터링

```typescript
// 최근 7일 이미지만
const now = new Date();
const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

const requestBody = {
  collections: ['sentinel-2-l2a'],
  datetime: `${weekAgo.toISOString()}/${now.toISOString()}`,
  limit: 20
};
```

## 모니터링 및 로깅

### 현재 로그 출력

```
Starting OSATI Crawler...
Harvesting from Earth Search...
Found image: S2A_32TQM_20250207_0_L2A
Found image: S2B_33UVP_20250207_0_L2A
...
```

### 권장 개선 로깅

```typescript
console.log(JSON.stringify({
  timestamp: new Date().toISOString(),
  event: 'harvest_start',
  source: 'earth-search'
}));

console.log(JSON.stringify({
  timestamp: new Date().toISOString(),
  event: 'image_saved',
  itemId: item.id,
  cogUrl: cogUrl
}));

console.log(JSON.stringify({
  timestamp: new Date().toISOString(),
  event: 'harvest_complete',
  imagesFound: items.length,
  imagesSaved: savedCount,
  duration: endTime - startTime
}));
```

## 실행 방법

### 개발 모드

```bash
# 크롤러 디렉토리로 이동
cd packages/crawler

# 실행 (watch 모드)
bun run --watch src/index.ts
```

### 또는 PowerShell 스크립트

```powershell
# 루트에서
.\dev-crawler.ps1
```

### 환경 변수 설정

```bash
# 서버 URL 변경 시
API_URL=http://production-server:3000 bun run src/index.ts
```

## 향후 개선 권장사항

### 1. 재시도 로직

```typescript
async function fetchWithRetry(url, options, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      
      if (response.status >= 500) {
        // 서버 오류는 재시도
        await sleep(Math.pow(2, i) * 1000);
        continue;
      }
      
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(Math.pow(2, i) * 1000);
    }
  }
}
```

### 2. 병렬 처리

```typescript
// 현재: 순차 처리
for (const item of items) {
  await saveImage(item);
}

// 개선: 병렬 처리 (동시 5개)
const CONCURRENCY = 5;
await Promise.all(
  chunk(items, CONCURRENCY).map(batch =>
    Promise.all(batch.map(saveImage))
  )
);
```

### 3. 메트릭 수집

```typescript
const metrics = {
  harvestCount: 0,
  successCount: 0,
  failureCount: 0,
  totalDuration: 0
};

// Prometheus 형식 출력
app.get('/metrics', () => {
  return `
osati_harvest_total ${metrics.harvestCount}
osati_images_saved_total ${metrics.successCount}
osati_images_failed_total ${metrics.failureCount}
  `;
});
```

### 4. 프록시 및 Rate Limiting

```typescript
// Rate limiting (요청 간 대기)
const RATE_LIMIT_MS = 1000;

for (const item of items) {
  await saveImage(item);
  await sleep(RATE_LIMIT_MS);
}
```

## 보안 고려사항

| 항목 | 현재 상태 | 권장 |
|------|-----------|------|
| API 키 | 불필요 (공개 API) | - |
| User-Agent | 기본값 | 커스텀 UA 설정 |
| 요청 빈도 | 시간당 1회 | API 약관 준수 확인 |
| 에러 노출 | 콘솔 로그 | 민감 정보 마스킹 |
