# OSATI 시스템 현황 및 요구사항

> **현재 버전**: 1.1.0  


## 시스템 개요

OSATI(Open Satellite Imagery)는 공개 위성 이미지를 수집, 관리, 시각화하는 모노레포 프로젝트입니다.

### 아키텍처

```
┌─────────────────────────────────────────────────────────────────────┐
│                           OSATI System                               │
│                                                                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │    Crawler       │  │     Server       │  │     Client       │  │
│  │  (Bun + Cron)    │─▶│  (ElysiaJS)      │◀─│   (React/Vite)   │  │
│  │                  │  │                  │  │                  │  │
│  │ 5개 데이터 소스   │  │  SQLite + WAL    │  │  OpenLayers 9    │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  │
│           │                    │                      │             │
│           ▼                    ▼                      ▼             │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    Earth Search STAC API                      │  │
│  │              (Element84/AWS - 인증 불필요)                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### 컴포넌트

| 컴포넌트 | 위치 | 기술 스택 | 설명 |
|----------|------|-----------|------|
| **크롤러** | `packages/crawler` | Bun, node-cron | 위성 이미지 메타데이터 자동 수집 |
| **서버** | `packages/server` | ElysiaJS, SQLite | REST API 및 데이터베이스 |
| **클라이언트** | `packages/client` | React, Vite, OpenLayers | 지도 기반 시각화 UI |

---

## 구현 완료 기능 (v1.1.0)

### 1. 검색 및 필터 시스템 (NEW)

이미지 검색 API가 다양한 필터링 옵션을 지원합니다.

| 필터 | 설명 | API 파라미터 |
|------|------|--------------|
| 날짜 범위 | 촬영 시작/종료 날짜 | `start_date`, `end_date` |
| 구름량 | 최대 구름 비율 (0-100%) | `max_cloud_cover` |
| 데이터 소스 | Sentinel-2, Landsat 등 | `source` (콤마 구분) |
| 정렬 기준 | 촬영일, 구름량, 등록일 | `sort_by` |
| 정렬 순서 | 오름차순/내림차순 | `sort_order` |
| **컬렉션 내 검색** | 내 컬렉션 내 정밀 필터링 | `collection_id` 연동 |

**프론트엔드 UI**:
- 날짜 범위 선택기
- 구름량 슬라이더 (0-100%)
- 데이터 소스 체크박스 (API 동적 로드)
- 정렬 옵션 드롭다운

### 2. 다중 위성 데이터 수집 (Crawler)

5개의 공개 위성 데이터 소스에서 자동으로 이미지 메타데이터를 수집합니다.

| 데이터 소스 | 설명 | 해상도 | 데이터 타입 | 상태 |
|-------------|------|--------|-------------|------|
| Sentinel-2 L2A | ESA 광학 위성 (대기 보정) | 10m | optical | ✅ 활성화 |
| Sentinel-1 GRD | ESA SAR 레이더 위성 | 10m | sar | ✅ 활성화 |
| Landsat C2 L2 | USGS Landsat 8/9 | 30m | optical | ✅ 활성화 |
| Copernicus DEM | 전구 수치표고모델 | 30m | dem | ✅ 활성화 |
| NAIP | 미국 항공사진 | 1m | aerial | ✅ 활성화 |

**기능**:
- 설정 기반 아키텍처 (`config.ts`)
- 1시간 주기 자동 수집 (node-cron)
- 소스별 에셋 추출 우선순위
- 확장된 메타데이터 (SAR/광학 전용 필드)
- 수집 통계 로깅
- Rate Limiting (소스 간 1초 대기)

### 3. 인증 시스템 (Authentication)

JWT 기반의 사용자 인증 시스템이 구현되어 있습니다.

| 엔드포인트 | 메소드 | 설명 | 인증 |
|------------|--------|------|------|
| `/auth/register` | POST | 회원가입 | 불필요 |
| `/auth/login` | POST | 로그인 | 불필요 |
| `/auth/me` | GET | 현재 사용자 조회 | Bearer Token |

**기능**:
- 이메일/비밀번호 인증
- Argon2id 비밀번호 해싱 (Bun 내장)
- JWT 토큰 발급 및 검증
- 국가/언어 정보 저장

### 4. 데이터베이스 (Database)

SQLite with WAL 모드를 사용합니다.

| 테이블 | 설명 | 주요 필드 |
|--------|------|-----------|
| `users` | 사용자 정보 | id, email, password, name, country, language |
| `images` | 위성 이미지 메타데이터 | url, type, title, metadata(JSON), thumbnail_url, series_id |
| `collections` | 사용자 컬렉션 | user_id, name, is_public |
| `collection_items` | 컬렉션-이미지 매핑 | collection_id, image_id |
| `stars` | 즐겨찾기 | user_id, image_id |
| `annotations` | 사용자 주석 | user_id, geometry, properties |
| `download_history` | 다운로드 이력 | user_id, image_id |
| `api_keys` | API 키 (v0.11) | user_id, key_hash, prefix, status |


### 5. API 서버 (Server)

ElysiaJS 기반 RESTful API입니다.

| 모듈 | 엔드포인트 | 설명 |
|------|------------|------|
| auth | `/auth/*` | 인증 (register, login, me) |
| images | `/images` | 이미지 목록 조회 및 추가 |
| collections | `/collections` | 컬렉션 CRUD |
| stars | `/stars` | 즐겨찾기 관리 |

**기능**:
- CORS 지원
- Swagger 문서 자동 생성 (`/swagger`)
- 요청 유효성 검증

### 6. 클라이언트 UI (Client)

React + Vite 기반 프론트엔드입니다.

| 페이지/컴포넌트 | 설명 |
|-----------------|------|
| `MapComponent` | OpenLayers 기반 지도 시각화 |
| `Sidebar` | 이미지 라이브러리, 시각화/분석 설정 |
| `Login` | 로그인/회원가입 페이지 |
| `Collections` | 컬렉션 관리 |
| `SearchFilters` | 검색 필터 (단축키 `/` 연동) |
| `DrawControl` | AOI 드로잉 및 주석 생성 |
| `AnnotationManager` | 저장된 주석 목록 및 통계 |
| `AnalysisTools` | NDVI, Swipe, 차분 분석 제어 |


**기능**:
- COG(Cloud Optimized GeoTIFF) 스트리밍 시각화
- 이미지 footprint 클러스터링
- 좌표계 자동 변환 (UTM → Web Mercator)
- **배경지도 선택**: OSM, CartoDB Dark/Light, Terrain 전환 (선택 유지)
- **성능 최적화**: 가상 스크롤링 적용 (1,000+ 아이템 대응)
- **전역 단축키**: `?` (도움말), `/` (검색), `Esc` (닫기)
- **테마 지원**: 전역 다크/라이트 모드 스위칭
- 다국어 지원 (한국어/영어)
- 반응형 UI


### 7. 대시보드 및 공유 (v0.6.0)

수집된 데이터의 전체 현황을 파악하고 컬렉션을 외부에 공유할 수 있습니다.

| 기능 | 설명 |
|------|------|
| **수집 현황 대시보드** | 전체 데이터 통계 및 소스별 분포 시각화 (Map & Charts) |
| **공개 컬렉션 공개 공유** | 고유 URL을 통한 컬렉션 외부 공유 (Read-only) |
| **이미지 상세 모달** | 영상의 상세 메타데이터 및 에셋 목록 확인 |

### 8. 데이터 활용 및 다운로드 (v0.7.0) (NEW)

수집된 위성 데이터를 외부 도구에서 활용할 수 있도록 내보내기 기능을 지원합니다.

| 기능 | 설명 |
|------|------|
| **GeoTIFF 다운로드** | 원본 클라우드 최적화 GeoTIFF(COG) 파일 직접 다운로드 |
| **메타데이터 내보내기** | 개별 이미지 또는 컬렉션 전체를 **GeoJSON**, **CSV** 형식으로 내보내기 |
| **URL 동기화** | 지도 위치 및 필터 상태를 URL 파라미터로 유지/공유 |

### 9. 전문가용 분석 및 시계열 (v0.10.0)

위성 데이터의 수치적 분석과 시간적 변화 추적 기능을 제공합니다.

| 기능 | 설명 |
|------|------|
| **실시간 NDVI** | WebGL GPU 가속을 이용한 실시간 식생 지수 산출 |
| **시계열 Swipe** | 두 시점 영상의 마우스 드래그 기반 좌우 비교 |
| **차분 분석(Diff)** | 두 영상 간의 픽셀 변화량 시각화 |
| **사용자 주석** | 지도 위 그리기를 통한 AOI 지정 및 라벨링 저장 |
| **시계열 그룹화** | 동일 지역 영상 자동 묶음 (Time-Series Explorer) |
| **AOI 통계** | 지정된 주석 영역 내 NDVI 평균, 면적 등 수치 산출 |

### 10. 공개 API 및 개발자 도구 (v0.11.0) (NEW)

외부 시스템과 연동을 위한 공개 REST API와 개발자 친화적 도구를 제공합니다.

| 기능 | 설명 |
|------|------|
| **API Key 시스템** | 사용자별 API 키 발급, 해시 저장, 취소 기능 |
| **X-API-KEY 인증** | HTTP 헤더 기반 서버-대-서버 인증 |
| **공간 쿼리 API** | BBOX(영역) 및 Point(좌표) 기반 이미지 검색 |
| **Rate Limiting** | 분당 100회 호출 제한 (`elysia-rate-limit`) |
| **개발자 UI** | 사이드바 내 API 키 관리 화면 |
| **Reverse Geocoding** | Nominatim 연동 자동 지역명 부여 |
| **레이어 투명도** | 지도 레이어 투명도 실시간 조절 |
| **OpenAPI 고도화** | Swagger 응답 스키마 정의 및 문서 개선 |

### 11. 품질 개선 (v1.1.0) (2026-02-10)
- #12: 대시보드 영상 개수와 영상 목록 개수 일치
- #19: 유효하지 않은 영상 필터링 (메타데이터 검증)
- #7: 영상 상세보기 한글화 완성
- #24: COG 영상 가시화 비동기 처리 (Web Worker)

---

## API 엔드포인트 상세


### 인증 API (`/auth`)

```typescript
// 회원가입
POST /auth/register
Body: { email, password, name, country, language }
Response: { token, user }

// 로그인
POST /auth/login
Body: { email, password }
Response: { token, user }

// 현재 사용자
GET /auth/me
Headers: { Authorization: "Bearer <token>" }
Response: { user }
```

### 이미지 API (`/images`)

```typescript
// 목록 조회 (필터링 지원)
GET /images?limit=50&start_date=&end_date=&max_cloud_cover=&source=&sort_by=&sort_order=
Response: [{ id, url, type, title, metadata, created_at }]

// 데이터 소스 목록
GET /images/sources
Response: { sources: ["sentinel-2-l2a", "landsat-c2-l2", ...] }

// 이미지 추가
POST /images
Body: { url, type, title, metadata }
Response: { id, url, ... }

// 데이터 내보내기 (v0.7)
GET /images/:id/export?format=geojson|csv&token=...
Response: File Download

// 시계열 그룹화 (v0.10)
POST /images/rebuild-series
Response: { success: true, updated: count }
```

### 주석 API (`/annotations`) (v0.9/v0.10)

```typescript
// 목록 조회
GET /annotations
Headers: { Authorization: "Bearer <token>" }

// 주석 생성
POST /annotations
Body: { geometry, properties: { label, color } }

// 주석 수정
PUT /annotations/:id
Body: { properties: { label, color } }

// 주석 삭제
DELETE /annotations/:id
```

### 통계 및 분석 API (`/stats`) (v0.10)

```typescript
// 요약 통계
GET /stats/summary

// AOI 수치 분석
POST /stats/aoi
Body: { image_id, geometry }
Response: { ndvi_avg, cloud_cover, area_sqm, timestamp }
```

### API 키 관리 API (`/api-keys`) (v0.11)

```typescript
// API 키 목록 조회
GET /api-keys
Headers: { Authorization: "Bearer <token>" }

// API 키 생성
POST /api-keys
Body: { name?: string }
Response: { id, prefix, secret, name }  // secret은 최초 1회만 반환

// API 키 폐기
DELETE /api-keys/:id
```

### 공간 쿼리 파라미터 (v0.11)

이미지 검색 API (`GET /images`)에 공간 쿼리 파라미터가 추가되었습니다:

```typescript
// BBOX 검색 (영역 내 이미지)
GET /images?bbox=126.5,37.0,127.5,38.0

// Point 검색 (좌표 포함 이미지)
GET /images?point=127.0,37.5
```

### 컬렉션 API (`/collections`)


```typescript
// 목록 조회
GET /collections
Headers: { Authorization: "Bearer <token>" }

// 컬렉션 생성
POST /collections
Body: { name, is_public }

// 컬렉션에 이미지 추가
POST /collections/:id/items
Body: { image_id }

// 컬렉션 내 검색 (v0.7)
GET /collections/:id/images?query=...
```

---

## 기술 문서

| 문서 | 설명 |
|------|------|
| [`technical/authentication.md`](./technical/authentication.md) | 인증 시스템 아키텍처 (JWT + API Key) |
| [`technical/database.md`](./technical/database.md) | 데이터베이스 스키마 |
| [`technical/crawler.md`](./technical/crawler.md) | 크롤러 다중 소스 아키텍처 |
| [`technical/map-visualization.md`](./technical/map-visualization.md) | 지도 시각화 및 좌표계 변환 |
| [`technical/public-api-guide.md`](./technical/public-api-guide.md) | 공개 API 사용 가이드 |

---

## 환경 변수

| 변수명 | 패키지 | 기본값 | 설명 |
|--------|--------|--------|------|
| `JWT_SECRET` | server | `dev_secret...` | JWT 서명 시크릿 (프로덕션 필수) |
| `DB_PATH` | server | `osati.db` | SQLite 파일 경로 |
| `API_URL` | crawler | `http://localhost:3000` | 서버 API URL |
| `VITE_API_URL` | client | `http://localhost:3000` | 클라이언트 API URL |

---

## 향후 개선 사항 (Roadmap)

### v1.0: 프로덕션 릴리스 (Next)

- [ ] **전체 기능 테스트**: E2E 테스트 커버리지 확대
- [ ] **성능 벤치마크**: 로딩 시간, 메모리 사용량 측정
- [ ] **보안 점검**: 인증, 인가, 입력 검증 강화
- [ ] **사용자 문서**: 시작 가이드, FAQ, 튜토리얼 완비
- [ ] **OAuth 통합**: Google/GitHub 소셜 로그인


---

## 버전 이력

| 버전 | 날짜 | 주요 변경 사항 |
|------|------|---------------|
| v1.1.0 | 2026-02-10 | 품질 개선 및 안정화 |
| v0.11.0 | 2026-02-09 | 공개 API (API Key, 공간쿼리, Rate Limiting), 개발자 UI, Reverse Geocoding |
| v0.10.0 | 2026-02-08 | 시계열 분석, 차분 모드, AOI 통계, 대시보드 리뉴얼 |
| v0.9.0 | 2026-02-08 | 전문가용 UI, 다크 모드, Swipe 도구, 주석 시스템, 가상 스크롤 |
| v0.7.0 | 2026-02-08 | 데이터 다운로드/내보내기, 컬렉션 검색, 배경지도 선택 |
| v0.6.0 | 2025-02-07 | 수집 현황 대시보드, 공개 컬렉션 공유 |
| v0.5.0 | 2025-02-07 | 이미지 상세 모달, 메타데이터 패널, URL 동기화 |
| v0.4.0 | 2025-02-07 | 검색 필터 강화 (날짜, 구름량, 소스), 정렬 |
| v0.3.0 | 2025-02-07 | 5개 위성 소스 지원 확장, 지도 버그 수정 |
| v0.2.0 | 2025-02-07 | 인증 시스템, DB 스키마, 기술 문서 |
| v0.1.0 | 2026-02-06 | 초기 프로젝트 구조 설정, 다국어(i18n) 기본 틀 |

자세한 변경 이력은 [CHANGELOG.md](../../CHANGELOG.md)를 참조하세요.

---
*마지막 업데이트: 2026-02-10*