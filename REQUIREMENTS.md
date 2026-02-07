# OSATI 시스템 현황 및 요구사항

> **현재 버전**: 0.4.0  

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

## 구현 완료 기능 (v0.4.0)

### 1. 검색 및 필터 시스템 (NEW)

이미지 검색 API가 다양한 필터링 옵션을 지원합니다.

| 필터 | 설명 | API 파라미터 |
|------|------|--------------|
| 날짜 범위 | 촬영 시작/종료 날짜 | `start_date`, `end_date` |
| 구름량 | 최대 구름 비율 (0-100%) | `max_cloud_cover` |
| 데이터 소스 | Sentinel-2, Landsat 등 | `source` (콤마 구분) |
| 정렬 기준 | 촬영일, 구름량, 등록일 | `sort_by` |
| 정렬 순서 | 오름차순/내림차순 | `sort_order` |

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
| `images` | 위성 이미지 메타데이터 | url, type, title, metadata(JSON), thumbnail_url |
| `collections` | 사용자 컬렉션 | user_id, name, is_public |
| `collection_items` | 컬렉션-이미지 매핑 | collection_id, image_id |
| `stars` | 즐겨찾기 | user_id, image_id |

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
| `Sidebar` | 이미지 라이브러리, 시각화 설정 |
| `Login` | 로그인/회원가입 페이지 |
| `Collections` | 컬렉션 관리 |
| `SearchFilters` | 검색 필터 |
| `DrawControl` | AOI 드로잉 |

**기능**:
- COG(Cloud Optimized GeoTIFF) 스트리밍 시각화
- 이미지 footprint 클러스터링
- 좌표계 자동 변환 (UTM → Web Mercator)
- 다국어 지원 (한국어/영어)
- 반응형 UI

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
```

---

## 기술 문서

| 문서 | 설명 |
|------|------|
| [`docs/technical/authentication.md`](./docs/technical/authentication.md) | 인증 시스템 아키텍처 |
| [`docs/technical/database.md`](./docs/technical/database.md) | 데이터베이스 스키마 |
| [`docs/technical/crawler.md`](./docs/technical/crawler.md) | 크롤러 다중 소스 아키텍처 |
| [`docs/technical/map-visualization.md`](./docs/technical/map-visualization.md) | 지도 시각화 및 좌표계 변환 |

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

### 단기 (v0.5.0)

- [ ] **이미지 상세 모달**: 메타데이터 상세 보기, 밴드 정보
- [ ] **컬렉션 공유**: 공개 컬렉션 URL 공유
- [ ] **썸네일 최적화**: 이미지 미리보기 개선
- [ ] **URL 상태 동기화**: 필터 상태 URL 저장

### 중기 (v0.6.0 - v0.8.0)

- [ ] **OAuth 통합**: Google/GitHub 소셜 로그인
- [ ] **알림 시스템**: 새 이미지 수집 알림
- [ ] **다운로드 기능**: 원본 이미지 다운로드
- [ ] **AOI 기반 구독**: 관심 영역 이미지 알림

### 장기 (v1.0.0)

- [ ] **분석 도구**: NDVI, 밴드 조합 등
- [ ] **시계열 분석**: 동일 지역 시간 변화
- [ ] **API 공개**: 외부 서비스 연동
- [ ] **모바일 앱**: React Native 앱

---

## 버전 이력

| 버전 | 날짜 | 주요 변경 |
|------|------|-----------|
| 0.4.0 | 2025-02-07 | 검색 및 필터 강화, 정렬 기능 |
| 0.3.0 | 2025-02-07 | 다중 위성 데이터 소스, 지도 버그 수정 |
| 0.2.0 | 2025-02-07 | 인증 시스템, DB 스키마, 기술 문서 |
| 0.1.0 | 2025-02-06 | 초기 구조, 기본 기능 |

자세한 변경 이력은 [CHANGELOG.md](./CHANGELOG.md)를 참조하세요.
