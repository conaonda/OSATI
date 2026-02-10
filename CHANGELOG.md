# 변경 이력 (Changelog)

이 프로젝트의 모든 주요 변경 사항은 이 파일에 문서화됩니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 기반으로 하며,
이 프로젝트는 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

---

## [1.1.0] - 2026-02-10

버그 수정 및 품질 개선 릴리스. 대시보드 통계 불일치 해결, 유효하지 않은 영상 필터링, 한글화 완성, COG 렌더링 성능 최적화.

### 추가됨 (Added)
- 영상 유효성 검증 유틸리티 (`packages/server/src/utils/validation.ts`)
- 공유 쿼리 빌더 유틸리티 (`packages/server/src/utils/query-builder.ts`)
- 영상 테이블에 `is_valid`, `last_validated_at` 컬럼 추가
- COG 렌더링 Web Worker 비동기 처리 (LOAD_COG, GET_TILE, CANCEL 메시지)
- 타일 로딩 진행률 표시 및 취소 기능
- 크롤러 STAC 프로세서 모듈화 (`packages/crawler/src/processors/stac.ts`)

### 변경됨 (Changed)
- 통계 API와 이미지 목록 API가 동일한 쿼리 로직 사용 (#12)
- COG 렌더링이 Web Worker를 통해 비동기로 처리되어 UI 블로킹 방지 (#24)
- 영상 목록에서 유효하지 않은 영상이 기본적으로 제외됨 (#19)

### 수정됨 (Fixed)
- 대시보드 영상 개수와 영상 목록 개수 불일치 (#12)
- 영상 상세보기 모달의 모든 필드 한글화 완료 (#7)
- 유효하지 않은 영상(메타데이터 불완전)이 목록에 표시되던 문제 (#19)
- 대용량 COG 렌더링 시 UI 블로킹 문제 (#24)

### 기술적 개선
- 17개 서버 단위 테스트 통과
- 클라이언트 빌드 성공 (TypeScript 오류 없음)
- 쿼리 빌더 SQL 인젝션 방지 적용

---

## [1.0.0] - 2026-02-09

프로덕션 릴리스. 안정성 개선, E2E 테스트 검증, 빠른 시작 가이드 추가.

### 추가됨 (Added)
- 빠른 시작 가이드 (`docs/guide/quick-start.md`)
- v1.0 핵심 워크플로우 E2E 테스트
- UI 일관성 개선을 위한 신규 `SidebarItem` 컴포넌트

### 변경됨 (Changed)
- 모듈화를 위한 사이드바 컴포넌트 리팩토링
- v1.0 문서 및 구현 계획 확정

### 수정됨 (Fixed)
- v1.0을 위한 서버 안정성 개선

---

## [0.11.0] - 2026-02-09

### Added
- API Key System with secure hash storage
- Spatial Query API (BBOX and Point search)
- Automatic Region labeling via Reverse Geocoding
- API Rate Limiting (Elysia-rate-limit)
- Developer UI for API Key management
- Map Layer Opacity control
- OpenAPI Schema definitions and Swagger enhancements

### Fixed
- API metadata field parsing issues
- TypeScript compilation errors in server
- Nominatim API rate limit handling during metadata enrichment

---

## [0.10.0] - 2026-02-08

### Added
- Time-Series grouping engine (series_id)
- Automatic Change Detection Report in Dashboard
- AOI Statistics API (NDVI Average, Area)
- Pixel-wise Difference analysis mode
- Time-Series chart visualization (Recharts)

### Fixed
- Basemap synchronization and persistence
- Duplicate download history entries (Atomic check)
- OpenLayers Cluster error for Polygon geometries

---

## [0.9.0] - 2026-02-08

### Added
- Expert UI with Global Dark/Light mode
- Real-time NDVI analysis (GPU accelerated)
- Interactive Swipe comparison tool
- User Annotation System with persistence
- Global Keyboard Shortcuts (?, /, Esc)
- Skeleton UI and Virtual Scrolling

### Fixed
- White screen on launch (ReferenceErrors)
- Login navigation infinite loops
- Persistent loading messages on map

---

## [0.8.0] - 2026-02-08

### Added
- Virtual scrolling
- Lazy loading
- Web Worker COG decoding
- Download history
- Keyboard shortcuts
- Skeleton UI

### Fixed
- Issue #2
- Issue #7
- Issue #12
- Issue #13
- Issue #15
- Issue #19
- Issue #24

---

## [0.7.0] - 2026-02-08

### Added
- Downloads (GeoTIFF)
- Export (GeoJSON/CSV)
- Collection Search/Filter
- Basemap Selector
- UI Improvements (Dashboard link, Source link, i18n)

### Fixed
- Thumbnail Fallback (#2)
- Dashboard Count (#12)
- Filter Integration

### Technical
- E2E Tests (v0.7.spec.ts)
- Component Modularization (SearchFilters, ExportModal)
- API Extensions

---

## [0.6.0] - 2025-02-07

### 추가됨 (Added)

#### 수집 현황 대시보드 (Collection Dashboard)

전체 수집 현황을 한눈에 파악할 수 있는 대시보드 페이지가 추가되었습니다.

**통계 카드 (Stats Cards)**:
- 총 이미지 수, 금일 수집량 표시
- 실시간 데이터 연동

**차트 시각화**:
- **소스별 분포 차트**: Recharts 기반 파이 차트로 위성 소스별 이미지 분포 표시
- **수집 추이 차트**: 바 차트로 최근 수집 활동 추이 시각화

**API 엔드포인트**:

| 엔드포인트 | 설명 |
|------------|------|
| `GET /stats/summary` | 전체 통계 (총 이미지, 금일 수집량, 소스별 분포) |
| `GET /stats/distribution` | 지도용 분포 데이터 (GeoJSON) |

#### 공개 컬렉션 (Public Collections)

컬렉션을 공개 URL로 공유할 수 있는 기능이 추가되었습니다.

**주요 기능**:
- `is_public` 플래그로 컬렉션 공개/비공개 설정
- 비로그인 사용자도 공개 컬렉션 조회 가능
- 고유 공유 URL 생성 (`/collections/:id`)
- 읽기 전용 공개 뷰 모드

**스키마 변경**:
```sql
ALTER TABLE collections ADD COLUMN is_public INTEGER DEFAULT 0;
```

### 수정됨 (Fixed)

#### 썸네일 출력 오류 수정 (v0.5 이월)
- **문제**: 영상 목록의 썸네일 영역에 이미지 미출력
- **원인**: STAC Asset Key 매핑 오류 및 데이터 바인딩 누락
- **해결**: 썸네일 URL 생성 로직 수정 및 Fallback 처리 강화

### 기술적 변경사항 (Technical)

- **새 의존성**: `recharts` - React 차트 라이브러리
- **새 페이지**: `/dashboard` - 수집 현황 대시보드
- **DB 스키마**: `collections.is_public` 컬럼 추가

### 테스트 (Tests)

- E2E 테스트 추가: `packages/client/tests/v0.6.spec.ts`
  - 대시보드 로드 및 통계 표시 테스트
  - 비로그인 사용자 공개 컬렉션 접근 테스트

### 관련 파일

| 영역 | 파일 | 변경 내용 |
|------|------|-----------|
| Backend | `packages/server/src/stats.ts` | 신규 통계 API |
| Backend | `packages/server/src/collections.ts` | 공개 컬렉션 API |
| Frontend | `packages/client/src/pages/Dashboard.tsx` | 신규 대시보드 페이지 |
| Frontend | `packages/client/src/components/StatsCard.tsx` | 통계 카드 컴포넌트 |
| Frontend | `packages/client/src/pages/PublicCollection.tsx` | 공개 컬렉션 뷰 |
| Tests | `packages/client/tests/v0.6.spec.ts` | E2E 테스트 |

---

## [0.5.0] - 2025-02-07

### 추가됨 (Added)

#### 이미지 상세 정보 및 메타데이터 (Image Detail & Metadata)

위성 이미지의 상세 정보를 확인하고 활용할 수 있는 기능이 추가되었습니다.

**상세 정보 모달 (Image Detail Modal)**:
- 이미지 썸네일 클릭 시 상세 모달 오픈
- **메타데이터 패널**: 카테고리별 데이터 표시 (Basic, Temporal, Spatial, Optical, SAR)
- **포맷팅 적용**: 좌표, 해상도, 구름량 등 읽기 쉬운 형식으로 변환
- **기능**:
  - 메타데이터 JSON 클립보드 복사
  - "View on Map" 버튼으로 지도 이동

**URL 상태 동기화 (URL State Synchronization)**:
- 검색 필터 상태가 URL 쿼리 파라미터와 양방향 동기화됨
- 페이지 새로고침 시 필터 상태 유지
- URL 공유를 통한 검색 결과 공유 가능

**UI 컴포넌트 개선**:
- `ImageThumbnail`: 로딩 스켈레톤 및 에러 처리 적용
- `MetadataPanel`: 광학/SAR 위성 타입에 따른 조건부 필드 표시

### 기술적 변경사항 (Technical)

- **Type Safety**: `types/image.ts`에 엄격한 `Image` 및 `ImageMetadata` 인터페이스 정의
- **Code Structure**: 컴포넌트 모듈화 (`ImageDetailModal`, `MetadataPanel`, `ImageThumbnail`)

### 관련 파일

| 영역 | 파일 | 변경 내용 |
|------|------|-----------|
| Frontend | `packages/client/src/components/ImageDetailModal.tsx` | 신규 모달 컴포넌트 |
| Frontend | `packages/client/src/components/MetadataPanel.tsx` | 신규 메타데이터 표시 컴포넌트 |
| Frontend | `packages/client/src/components/SearchFilters.tsx` | URL 파라미터 연동 (`useSearchParams`) |
| Frontend | `packages/client/src/components/Sidebar.tsx` | 썸네일 클릭 이벤트 및 모달 연동 |

---

## [0.4.0] - 2025-02-07

### 추가됨 (Added)

#### 검색 및 필터 강화 (Search & Filter Enhancement)

이미지 검색 기능이 대폭 강화되어 다양한 조건으로 위성 이미지를 필터링할 수 있습니다.

**백엔드 API 확장**:

| 파라미터 | 타입 | 설명 |
|----------|------|------|
| `start_date` | string | 시작 날짜 (ISO 8601) |
| `end_date` | string | 종료 날짜 (ISO 8601) |
| `max_cloud_cover` | number | 최대 구름량 (0-100) |
| `source` | string | 데이터 소스 (콤마 구분) |
| `sort_by` | string | 정렬 기준 (datetime, cloudCover, created_at) |
| `sort_order` | string | 정렬 순서 (asc, desc) |

- **동적 SQL 쿼리 빌더**: SQLite `json_extract()`를 활용한 메타데이터 필터링
- **데이터 소스 API**: `GET /images/sources` - 수집된 데이터 소스 목록 조회
- **안전한 파라미터 바인딩**: SQL 인젝션 방지

**프론트엔드 필터 UI**:

| 컴포넌트 | 기능 |
|----------|------|
| 날짜 범위 필터 | 시작/종료 날짜 선택 |
| 구름량 슬라이더 | 0-100% 범위 설정 |
| 데이터 소스 체크박스 | 다중 소스 선택 (API 연동) |
| 정렬 드롭다운 | 촬영일시, 구름량, 등록일 정렬 |
| 정렬 순서 토글 | 오름차순/내림차순 전환 |

```typescript
// 필터 상태 인터페이스
interface FilterState {
  dateRange?: { start: string; end: string };
  cloudCover?: number;
  sources?: string[];
  sortBy?: string;
  sortOrder?: string;
}
```

### 수정됨 (Fixed)

- **DrawControl 타입 오류**: OpenLayers `DrawEvent` 타입 정의 수정
- **MapComponent EPSG 조회**: `fromEPSGCode` 반환 타입 처리 개선
- **AuthContext User 인터페이스**: `country`, `language` 필드 추가

### 관련 파일

| 영역 | 파일 | 변경 내용 |
|------|------|-----------|
| Backend | `packages/server/src/images.ts` | 필터링 API 완전 재작성 |
| Backend | `packages/server/src/index.ts` | 중복 코드 제거 |
| Frontend | `packages/client/src/components/SearchFilters.tsx` | 필터 UI 완전 재작성 |
| Frontend | `packages/client/src/components/Sidebar.tsx` | 필터 파라미터 연동 |
| Frontend | `packages/client/src/components/DrawControl.tsx` | 타입 오류 수정 |
| Frontend | `packages/client/src/components/MapComponent.tsx` | EPSG 반환 타입 수정 |

---

## [0.3.0] - 2025-02-07

### 추가됨 (Added)

#### 다중 위성 데이터 소스 지원 (Multi-Source Crawler)
크롤러가 5개의 공개 위성 데이터 소스를 지원하도록 대폭 확장되었습니다:

| 데이터 소스 | 설명 | 해상도 | 데이터 타입 |
|-------------|------|--------|-------------|
| **Sentinel-2 L2A** | ESA 광학 위성 (대기 보정) | 10m | 광학 |
| **Sentinel-1 GRD** | ESA SAR 레이더 위성 | 10m | SAR |
| **Landsat C2 L2** | USGS Landsat 8/9 | 30m | 광학 |
| **Copernicus DEM** | 전구 수치표고모델 | 30m | DEM |
| **NAIP** | 미국 항공사진 | 1m | 항공 |

- **설정 기반 아키텍처**: `packages/crawler/src/config.ts`에서 데이터 소스 설정 관리
- **에셋 추출 우선순위**: 각 소스별 최적 에셋 키 자동 선택 (visual, vv, thumbnail 등)
- **확장된 메타데이터**: 
  - `sourceId`, `sourceName`, `dataType`, `resolution` 추가
  - SAR 전용: `polarization`, `orbitState`, `relativeOrbit`
  - 광학 전용: `cloudCover`, `sunAzimuth`, `sunElevation`
- **수집 통계**: 소스별 수집 결과 요약 (found/saved/failed/duration)
- **Rate Limiting**: 소스 간 1초 대기로 API 부하 방지

### 수정됨 (Fixed)

#### 지도 이미지 위치 이동 버그 수정
- **문제**: 이미지 목록에서 선택 시 영상 위치와 다른 곳으로 지도가 이동
- **원인**: GeoTIFF의 네이티브 CRS(UTM 등)를 맵 CRS(EPSG:3857)로 변환하지 않고 직접 사용
- **해결**: `ol/proj.transformExtent`를 사용하여 소스 좌표계에서 맵 좌표계로 extent 변환
- **관련 파일**: `packages/client/src/components/MapComponent.tsx`

```typescript
// 수정 전: 좌표계 변환 없이 직접 사용
mapInstance.current.getView().fit(viewConfig.extent!, { padding: [50, 50, 50, 50] });

// 수정 후: 소스 CRS → 맵 CRS 변환 적용
const extentToFit = transformExtent(
  viewConfig.extent,
  sourceProjection,
  mapProjection
);
mapInstance.current.getView().fit(extentToFit, { padding: [50, 50, 50, 50], duration: 500 });
```

### 기술 문서 (Technical Documentation)

| 문서 | 변경 사항 |
|------|-----------|
| [`docs/specs/technical/crawler.md`](./docs/specs/technical/crawler.md) | 다중 소스 지원 아키텍처, 설정 구조, 확장 방법 추가 |
| [`docs/specs/technical/map-visualization.md`](./docs/specs/technical/map-visualization.md) | 좌표계 변환 및 지도 시각화 기술 문서 신규 |

---

## [0.2.0] - 2025-02-07

### 추가됨 (Added)

#### 인증 시스템 (Authentication)
- JWT 기반 사용자 인증 시스템 완성
- 회원가입 API (`POST /auth/register`)
  - 이메일, 비밀번호, 이름, 국가, 언어 정보 수집
  - Bun 내장 `password.hash()`를 사용한 안전한 비밀번호 해싱
  - 중복 이메일 검증
- 로그인 API (`POST /auth/login`)
  - 이메일/비밀번호 인증
  - Bun 내장 `password.verify()`를 사용한 비밀번호 검증
  - JWT 토큰 발급
- 사용자 정보 조회 API (`GET /auth/me`)
  - Bearer 토큰 기반 인증
  - 토큰 유효성 검증

#### 데이터베이스 (Database)
- SQLite with WAL (Write-Ahead Logging) 모드 적용
- 5개 핵심 테이블 스키마 구현:
  - `users` - 회원 정보 (id, email, password, name, country, language, provider)
  - `images` - 위성 이미지 메타데이터 (url, type, title, metadata, thumbnail_url)
  - `collections` - 사용자별 이미지 컬렉션
  - `collection_items` - 컬렉션-이미지 다대다 관계
  - `stars` - 사용자 즐겨찾기

#### 위성 이미지 크롤러 (Crawler)
- Earth Search STAC API 연동
- Sentinel-2 L2A 위성 이미지 자동 수집
- 구름량 필터링 (10% 미만)
- `node-cron` 기반 1시간 주기 스케줄링
- COG (Cloud Optimized GeoTIFF) URL 추출
- 이미지 메타데이터 자동 추출:
  - `geometry` - GeoJSON 지오메트리
  - `bbox` - 바운딩 박스
  - `datetime` - 촬영 일시
  - `platform` - 위성 플랫폼
  - `instruments` - 관측 장비

#### API 서버 (Server)
- ElysiaJS 기반 RESTful API 구현
- CORS 지원 (`@elysiajs/cors`)
- Swagger 문서 자동 생성 (`@elysiajs/swagger`)
- 이미지 API (`/images`) - 목록 조회 및 추가
- 컬렉션 API (`/collections`) - CRUD 작업

#### 클라이언트 UI (Client)
- React 18 + Vite 기반 프론트엔드
- OpenLayers 9 기반 지도 시각화
- TanStack Query (React Query) 상태 관리
- 다국어 지원 (i18next) - 한국어/영어
- 로그인/회원가입 페이지
- 이미지 라이브러리 사이드바
- COG 이미지 오버레이 렌더링
- GeoTIFF 파싱 및 시각화

### 기술 문서 (Technical Documentation)

이번 릴리스와 함께 상세 기술 문서가 추가되었습니다:

| 문서 | 설명 |
|------|------|
| [`docs/specs/technical/authentication.md`](./docs/specs/technical/authentication.md) | 인증 시스템 아키텍처 및 구현 상세 |
| [`docs/specs/technical/database.md`](./docs/specs/technical/database.md) | 데이터베이스 스키마 및 관계 다이어그램 |
| [`docs/specs/technical/crawler.md`](./docs/specs/technical/crawler.md) | 크롤링 방식, STAC API 연동, 스케줄링 상세 |

---

## [0.1.0] - 2026-02-06

### 추가됨 (Added)
- **문서화**: 시스템 아키텍처 및 누락된 인증 기능을 상세히 기술한 `REQUIREMENTS.md` 추가 (한국어).
- **버전 관리**: 모든 패키지(Client, Server, Crawler, Root) 버전을 `0.1.0`으로 표준화.
- **인증 계획**: 로그인/회원가입 시스템 구현 요구사항 정의.
- **다국어 지원 (i18n)**: 
    - 클라이언트에 `i18next` 도입.
    - 회원가입 시 국가 선택 기능 및 국가별 언어 자동 설정(한국어/영어) 구현.
- **인증 UI**: 로그인/회원가입 페이지 및 사이드바 연동.

### 변경됨 (Changed)
- `run_osati.bat` 리팩토링: Docker Desktop 없이 로컬 개발 환경 지원 강화.
- **DB 스키마**: `users` 테이블에 `country`, `language`, `password` 컬럼 추가.
