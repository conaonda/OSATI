# 변경 이력 (Changelog)

이 프로젝트의 모든 주요 변경 사항은 이 파일에 문서화됩니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 기반으로 하며,
이 프로젝트는 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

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
| [`docs/technical/authentication.md`](./docs/technical/authentication.md) | 인증 시스템 아키텍처 및 구현 상세 |
| [`docs/technical/database.md`](./docs/technical/database.md) | 데이터베이스 스키마 및 관계 다이어그램 |
| [`docs/technical/crawler.md`](./docs/technical/crawler.md) | 크롤링 방식, STAC API 연동, 스케줄링 상세 |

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
