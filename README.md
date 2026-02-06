# OSATI (Open Satellite Imagery)

OSATI는 위성 이미지(Sentinel-2)를 수집, 관리, 시각화하는 모노레포 프로젝트입니다.

## 프로젝트 구조

- **`packages/client`**: React 기반의 프론트엔드. 위성 이미지를 지도에 시각화합니다.
- **`packages/server`**: Bun & ElysiaJS 기반 백엔드 API.
- **`packages/crawler`**: STAC API에서 새로운 이미지를 주기적으로 수집하는 크롤러.

## 시작하기 (Getting Started)

### 사전 요구사항
- [Bun](https://bun.sh/) 런타임이 설치되어 있어야 합니다.
- (선택 사항) Podman 또는 Docker (컨테이너 실행 시).

### 로컬 실행 (개발 모드)

1. **의존성 설치**
   ```bash
   bun install
   ```

2. **서비스 실행**
   각 패키지 디렉토리에서 개별적으로 실행하거나, `run_osati.bat` 스크립트(Windows)를 사용하여 컨테이너 환경을 구축할 수 있습니다.

   **간편 실행 (Windows, Podman 필요):**
   ```cmd
   run_osati.bat
   ```

## 주요 기능

- **회원가입 및 로그인**: 국가별 다국어(한국어/영어) 자동 지원.
- **이미지 라이브러리**: 수집된 위성 이미지를 탐색하고 필터링.
- **지도 시각화**: COG(Cloud Optimized GeoTIFF) 이미지를 지도 위에 렌더링.

## 기술 스택

- **Runtime**: Bun
- **Frontend**: React, Vite, OpenLayers
- **Backend**: ElysiaJS, SQLite
- **DevOps**: Docker/Podman

## 라이선스

MIT License
