# OSATI (Open Satellite Imagery)

> 다양한 공개 위성 데이터를 수집, 관리, 시각화하는 오픈소스 플랫폼

[![Version](https://img.shields.io/badge/version-0.10.0-blue.svg)](./CHANGELOG.md)

[![License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

## 주요 기능

- **다중 위성 데이터 수집**: Sentinel-2, Sentinel-1 (SAR), Landsat, Copernicus DEM, NAIP
- **지도 시각화**: COG(Cloud Optimized GeoTIFF) 실시간 스트리밍 및 WebGL 가속 렌더링
- **전문가 분석**: 실시간 NDVI 산출, 시계열 Swipe 비교, 차분 분석
- **사용자 주석**: 지도 위 AOI 그리기 및 속성 저장 (텍스트 라벨링)
- **성능 최적화**: 대규모 데이터셋을 위한 가상 스크롤링 및 웹 워커 활용
- **사용자 인증**: JWT 기반 회원가입/로그인
- **컬렉션 관리**: 개인 이미지 컬렉션 생성 및 공유
- **다국어 지원**: 한국어/영어 및 전역 다크/라이트 테마


## 빠른 시작

### 사전 요구사항

- [Bun](https://bun.sh/) v1.0 이상

### 설치

```bash
# 저장소 클론
git clone https://github.com/your-org/osati.git
cd osati

# 의존성 설치
bun install
```

### 개발 서버 실행

**1. 전체 스택 자동 실행 (권장)**
- Windows: `dev.bat` 또는 PowerShell에서 `.\dev-all.ps1` 실행

**2. 수동 실행**
- **백엔드**: `.\dev-backend.ps1` (또는 `cd packages/server && bun run src/index.ts`)
- **프론트엔드**: `.\dev-frontend.ps1` (또는 `cd packages/client && bun run dev`)
- **크롤러**: `.\dev-crawler.ps1` (또는 `cd packages/crawler && bun run src/index.ts`)

> **참고**: 각 패키지의 `.env` 파일을 통해 데이터베이스 경로(`DB_PATH`) 및 API 주소가 관리됩니다.


### 접속

- **프론트엔드**: http://localhost:5173
- **백엔드 API**: http://localhost:3000
- **Swagger 문서**: http://localhost:3000/swagger

## 프로젝트 구조

```
osati/
├── packages/
│   ├── client/     # React + Vite + OpenLayers 프론트엔드
│   ├── server/     # ElysiaJS + SQLite 백엔드
│   └── crawler/    # STAC API 크롤러
├── docs/
│   ├── guidelines/ # 개발 업무 지침 (프로세스, 가이드)
│   └── specs/      # 시스템 요구사항 규격서 (Living Docs)
└── docs/specs/system_requirements.md # 상세 시스템 명세
```

## 기술 스택

| 영역 | 기술 |
|------|------|
| **Runtime** | Bun |
| **Frontend** | React 18, Vite, OpenLayers 9, TanStack Query |
| **Backend** | ElysiaJS, SQLite (WAL), JWT |
| **Crawler** | node-cron, STAC API |
| **DevOps** | Docker/Podman (선택) |

## 문서

| 문서 | 설명 |
|------|------|
| [System Requirements](./docs/specs/system_requirements.md) | 시스템 현황 및 상세 명세 (Living Spec) |
| [CHANGELOG.md](./CHANGELOG.md) | 버전별 변경 이력 |
| [ROADMAP.md](./ROADMAP.md) | v1.0 마일스톤 로드맵 |
| [Release Checklist](./docs/guidelines/version_release_checklist.md) | 버전 릴리스 체크리스트 |
| [Technical Specs](./docs/specs/technical/) | 기술 문서 (인증, DB, 크롤러, 지도) |

## 라이선스

MIT License - 자유롭게 사용, 수정, 배포할 수 있습니다.
