# 시스템 아키텍처 (System Architecture)

> **버전**: 0.10.0  
> **위치**: `docs/specs/technical/architecture.md`

## 개요

OSATI는 대규모 위성 데이터를 효율적으로 처리하기 위한 모노레포 구조의 풀스택 애플리케이션입니다.

## 전체 구조도

```
┌─────────────────────────────────────────────────────────────────────┐
│                           OSATI System                               │
│                                                                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │    Crawler       │  │     Server       │  │     Client       │  │
│  │  (Bun + Cron)    │─▶│  (ElysiaJS)      │◀─│   (React/Vite)   │  │
│  │                  │  │                  │  │                  │  │
│  │ 5+ Data Sources  │  │  SQLite (WAL)    │  │  OpenLayers 9    │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  │
│           │                    │                      │             │
│           ▼                    ▼                      ▼             │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                 External STAC APIs / Cloud Assets               │  │
│  │              (AWS S3 / Google Earth Engine / etc)               │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## 컴포넌트 역할

### 1. Crawler (`packages/crawler`)
- **역할**: 외부 위성 데이터 카탈로그(STAC API)를 정기적으로 스캔하여 새로운 영상을 발견합니다.
- **핵심 로직**:
    - `node-cron`을 이용한 주기적 작업 실행.
    - 소스별 메타데이터 매핑 및 `series_id` 계산 기초 데이터 추출.
    - 발견된 정보를 서버의 `POST /images` 엔드포인트로 전송.

### 2. Server (`packages/server`)
- **역할**: 데이터 영속성 관리, 비즈니스 로직 처리, 클라이언트용 API 제공.
- **기술 스택**: ElysiaJS (High performance web framework), Bun:SQLite.
- **주요 기능**:
    - JWT 기반 인증 및 권한 제어.
    - **시계열 엔진**: MGRS/WRS 기반 영상 자동 그룹화.
    - **분석 지원**: AOI(관심영역) 기반 수치 통계 산출.
    - **주석 시스템**: 사용자 커스텀 지오메트리 및 라벨 저장.

### 3. Client (`packages/client`)
- **역할**: 지도 기반 시각화, 전문가용 분석 인터페이스 제공.
- **기술 스택**: React 18, Tailwind CSS, OpenLayers 9, TanStack Query.
- **전문가 도구**:
    - **WebGL 렌더링**: GPU 가속을 이용한 실시간 NDVI 및 차분 분석.
    - **가상 스크롤링**: 수천 개의 리스트 항목을 60fps로 처리.
    - **전역 단축키**: 빠른 분석 작업을 위한 키보드 워크플로우.

## 데이터 흐름 (Data Flow)

1. **데이터 수집**: 크롤러가 메타데이터 수집 -> 서버 API 호출 -> SQLite 저장.
2. **시각화**: 클라이언트가 서버에서 COG URL 획득 -> 원격 클라우드 저장소(S3 등)에서 타일 스트리밍 -> WebGLTile 렌더링.
3. **분석**: 사용자가 지도 위에 주석(Annotation) 생성 -> 서버 저장 -> 영역 내 통계 요청 -> 서버에서 수치 분석 결과 반환.

## 보안 모델

- **Stateless Auth**: JWT를 사용하여 세션 서버 부하 최소화.
- **Token Injection**: `window.open` 등 헤더 사용 불가 환경을 위해 쿼리 파라미터 기반 임시 토큰 인증 지원.
- **Input Validation**: `Elysia/t` 스키마를 이용한 모든 API 요청 검증.

---
*참조 문서*:
- [Database Schema](./database.md)
- [Crawler Multi-Source](./crawler.md)
- [Map Visualization](./map-visualization.md)
