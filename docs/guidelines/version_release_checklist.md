# 버전 릴리스 체크리스트

> OSATI 프로젝트의 버전 업그레이드 시 따라야 할 표준 절차

---

## 목차

1. [버전 규칙](#1-버전-규칙)
2. [개발 시작 절차 (Version Kickoff)](#2-개발-시작-절차-version-kickoff)
3. [릴리스 전 체크리스트](#3-릴리스-전-체크리스트)
   - 3-1. [사용자 페르소나 기반 테스트](#3-1-사용자-페르소나-기반-테스트-user-persona-testing)
   - 3-2. [보안 테스트](#3-2-보안-테스트-security-testing)
   - 3-3. [엣지 케이스 및 오류 처리 테스트](#3-3-엣지-케이스-및-오류-처리-테스트)
   - 3-4. [문서 현행화](#3-4-문서-현행화-documentation-synchronization)
4. [버전 업그레이드 절차](#4-버전-업그레이드-절차)
5. [개발 완료 보고서 (Development Completion Report)](#5-개발-완료-보고서-development-completion-report)
6. [릴리스 후 체크리스트](#6-릴리스-후-체크리스트)
7. [롤백 절차](#7-롤백-절차)
8. [버전별 체크리스트 템플릿](#8-버전별-체크리스트-템플릿)

---

## 1. 버전 규칙

### 1.1 문서 작성 언어 (Language)

OSATI 프로젝트의 모든 문서는 **한국어(Korean)** 작성을 원칙으로 합니다.

- **필수 한국어 문서**: README, CHANGELOG, ROADMAP, 기획서, 기술 문서
- **예외**:
  - 코드 내 주석 (영문 허용, 단 복잡한 로직은 한글 권장)
  - 커밋 메시지 (영문 권장)
  - 다국어 지원이 필요한 사용자 매뉴얼 (별도 영문 버전 제공)

### 1.2 Semantic Versioning 변형

```
MAJOR.MINOR.PATCH
  │      │     └── 버그 수정 (0.4.1, 0.4.2, ...)
  │      └──────── 기능 추가 (0.4, 0.5, ..., 0.9, 0.10, 0.11, ...)
  └─────────────── 주요 릴리스 (1.0, 2.0, ...)
```

### 1.3 버전 진행 규칙

| 현재 버전 | 다음 버전 | 조건 |
|-----------|-----------|------|
| 0.3.0 | 0.3.1 | 버그 수정만 |
| 0.3.0 | 0.4.0 | 새 기능 추가 |
| 0.9.0 | 0.10.0 | 0.9 다음은 0.10 (1.0 아님) |
| 0.11.0 | 1.0.0 | 핵심 기능 완성 시 |

### 1.4 버전이 올라가야 하는 경우

- ✅ 새로운 기능 추가
- ✅ API 변경 (breaking change)
- ✅ 데이터베이스 스키마 변경
- ✅ 의존성 주요 업그레이드
- ❌ 문서만 수정 (버전 유지)
- ❌ 코드 리팩토링 (동작 변경 없음)
- ❌ 테스트 추가 (버전 유지)

---

## 2. 개발 시작 절차 (Version Kickoff)

새 버전 개발을 시작하기 전, 다음 절차를 수행합니다.

> **상세 가이드**: [개발 시작 가이드 (Version Kickoff Guide)](./version_kickoff_guide.md)

> **전제 조건**: 킥오프 시점에는 **이미 다음 문서가 존재해야 합니다**:
> - `docs/reports/v{현재버전}-branding-research-report.md` (이전 릴리스 후 작성됨)
> - `docs/specs/plans/v{현재버전}-implementation-plan.md` (이전 릴리스 후 작성됨)

1. **사전 조건 확인**: 이전 버전 릴리스 상태 및 작업 환경 점검
2. **계획서 검토**: 기존 구현 계획서 확인 및 필요 시 조정
3. **이월 사항 검토**: 이전 버전에서 이월된 작업 및 버그 확인
4. **기술 검토**: 관련 파일 및 의존성 분석
5. **환경 설정**: 브랜치 전략 결정 및 빌드 테스트
6. **작업 준비**: TODO 리스트 생성 및 킥오프 체크리스트 완료

---

## 릴리스 전 체크리스트

### 1. 코드 품질 확인

```
[ ] 모든 TypeScript 에러 해결
    $ cd packages/client && bunx tsc --noEmit
    $ cd packages/server && bunx tsc --noEmit
    $ cd packages/crawler && bunx tsc --noEmit

[ ] ESLint 경고/에러 없음
    $ bun run lint (각 패키지)

[ ] 콘솔에 불필요한 로그 제거
    - console.log 디버깅 코드 제거
    - TODO/FIXME 주석 검토
```

### 2. 기능 테스트

```
[ ] 단위 테스트 통과
    $ bun test (각 패키지)

[ ] 통합 테스트 통과 (해당 시)
    $ bun run test:integration

[ ] 수동 테스트 완료
    - 새 기능 동작 확인
    - 기존 기능 회귀 테스트
    - 크로스 브라우저 테스트 (Chrome, Firefox, Safari)
```

### 3-1. 사용자 페르소나 기반 테스트 (User Persona Testing)

각 사용자 역할의 관점에서 시스템을 실제로 사용해보며 테스트합니다.

> **상세 시나리오 및 체크리스트**: [`docs/specs/tests/USER_PERSONA_SCENARIOS.md`](../specs/tests/USER_PERSONA_SCENARIOS.md)

```
[ ] 테스트 시나리오 문서 최신화 확인
    - 새로운 기능이 시나리오에 반영되었는지 확인

[ ] 주요 페르소나별 테스트 수행
    - [ ] 연구자 (Researcher)
    - [ ] 일반 사용자 (Casual User)
    - [ ] 데이터 엔지니어 (Data Engineer)
    - [ ] 관리자 (Admin)
    - [ ] 신규 사용자 (New User)
```

#### 테스트 후속 조치 (Post-Test Actions)

테스트 중 발견된 개선 사항을 다음 버전 계획에 반영합니다.

```
[ ] 기능 보완 사항 도출
    - 사용성 불편 사항 (UX Friction) 기록
    - 누락된 기능 (Missing Features) 식별
    - 성능 이슈 (Performance Bottlenecks) 기록

[ ] 테스트 시나리오 보완
    - 실제 사용 중 발견된 새로운 시나리오 추가
    - 불명확하거나 모호한 테스트 케이스 수정
    - docs/tests/USER_PERSONA_SCENARIOS.md 업데이트

[ ] 다음 버전 계획 반영
    - 도출된 보완 사항을 백로그 또는 ROADMAP.md에 추가
    - 우선순위(P0, P1, P2) 할당
    - 다음 버전 구현 계획서에 '이월/보완 항목'으로 포함
```

### 3-2. 보안 테스트 (Security Testing)

릴리스 전 반드시 수행해야 하는 보안 점검 항목입니다.

#### 인증 및 인가 (Authentication & Authorization)

```
[ ] 인증 테스트
    [ ] 잘못된 비밀번호로 로그인 시도 → 실패 확인
    [ ] 존재하지 않는 이메일로 로그인 시도 → 적절한 에러 메시지
    [ ] 빈 토큰으로 인증 API 호출 → 401 Unauthorized
    [ ] 만료된 토큰으로 API 호출 → 401 Unauthorized
    [ ] 변조된 토큰으로 API 호출 → 401 Unauthorized
    [ ] 다른 사용자의 토큰 도용 시도 → 차단 확인

[ ] 인가 테스트
    [ ] 비로그인 사용자가 보호된 리소스 접근 → 차단 확인
    [ ] 다른 사용자의 컬렉션 수정 시도 → 403 Forbidden
    [ ] 다른 사용자의 데이터 삭제 시도 → 403 Forbidden
    [ ] 권한 없는 API 엔드포인트 접근 → 적절한 거부
```

#### 입력 검증 (Input Validation)

```
[ ] SQL Injection 테스트
    [ ] 검색 파라미터에 SQL 구문 삽입 → 차단 확인
    [ ] 로그인 폼에 SQL 구문 삽입 → 차단 확인
    예: ' OR '1'='1, '; DROP TABLE users; --

[ ] XSS (Cross-Site Scripting) 테스트
    [ ] 입력 필드에 스크립트 태그 삽입 → 이스케이프 확인
    [ ] URL 파라미터에 스크립트 삽입 → 차단 확인
    예: <script>alert('XSS')</script>, javascript:alert(1)

[ ] 경로 조작 (Path Traversal) 테스트
    [ ] 파일 경로에 상위 디렉토리 접근 시도 → 차단 확인
    예: ../../../etc/passwd, ..\\..\\windows\\system32

[ ] 기타 입력 검증
    [ ] 매우 긴 문자열 입력 → 적절한 제한
    [ ] 특수 문자 입력 → 안전하게 처리
    [ ] 음수/비정상 숫자 입력 → 검증 후 거부
    [ ] 빈 값/null 입력 → 적절한 기본값 또는 에러
```

#### 데이터 보호 (Data Protection)

```
[ ] 민감 데이터 노출 확인
    [ ] API 응답에 비밀번호 해시 노출 → 없음 확인
    [ ] 에러 메시지에 스택 트레이스 노출 → 프로덕션에서 비활성화
    [ ] 콘솔 로그에 민감 정보 출력 → 없음 확인
    [ ] JWT 페이로드에 민감 정보 → 최소화 확인

[ ] 통신 보안
    [ ] HTTPS 강제 적용 확인 (프로덕션)
    [ ] 보안 헤더 설정 확인
        - X-Content-Type-Options: nosniff
        - X-Frame-Options: DENY
        - Content-Security-Policy 설정
    [ ] CORS 설정이 적절한가 (허용 도메인 제한)
```

#### 비즈니스 로직 보안

```
[ ] Rate Limiting
    [ ] 짧은 시간 내 다수 요청 → 제한 적용 확인
    [ ] 로그인 실패 반복 → 계정 잠금 또는 딜레이
    [ ] API 과다 호출 → 429 Too Many Requests

[ ] 리소스 접근 제어
    [ ] 본인 소유가 아닌 리소스 접근 시도 → 차단
    [ ] 삭제된 리소스 접근 시도 → 404 Not Found
    [ ] 비공개 컬렉션 URL 직접 접근 → 차단

[ ] 파일 업로드 (해당 시)
    [ ] 허용되지 않은 파일 형식 → 거부
    [ ] 악성 파일 업로드 시도 → 검증 후 거부
    [ ] 파일 크기 제한 → 적용 확인
```

#### 보안 발견 사항 기록

테스트 중 발견된 보안 이슈를 기록하고 수정 완료 여부를 추적합니다.

| 발견일 | 심각도 | 설명 | 상태 | 수정일 |
|--------|--------|------|------|--------|
| YYYY-MM-DD | 높음/중간/낮음 | 이슈 설명 | 수정완료/진행중/보류 | YYYY-MM-DD |

**심각도 기준:**
- **높음**: 즉시 수정 필요 (데이터 유출, 인증 우회 등)
- **중간**: 릴리스 전 수정 권장 (정보 노출, 권한 문제 등)
- **낮음**: 다음 버전에서 수정 가능 (모범 사례 미준수 등)

### 3-3. 엣지 케이스 및 오류 처리 테스트

```
[ ] 네트워크 오류 처리
    [ ] API 서버 다운 시 클라이언트 동작 → 적절한 에러 표시
    [ ] 느린 네트워크에서 동작 → 타임아웃 및 재시도 안내
    [ ] 요청 중 연결 끊김 → 상태 복구

[ ] 데이터 엣지 케이스
    [ ] 이미지가 0개일 때 → 빈 상태 표시
    [ ] 매우 많은 이미지 (1000+) → 페이지네이션 동작
    [ ] 메타데이터가 없는 이미지 → 기본값 표시
    [ ] 썸네일이 없는 이미지 → 플레이스홀더 표시

[ ] 사용자 입력 엣지 케이스
    [ ] 시작일이 종료일보다 이후 → 검증 에러
    [ ] 구름량 범위 초과 (음수, 100% 초과) → 검증 에러
    [ ] 아주 오래된 날짜 검색 → 데이터 없음 표시
    [ ] 미래 날짜 검색 → 데이터 없음 표시

[ ] 동시성 테스트
    [ ] 같은 이미지를 동시에 컬렉션 추가 → 중복 방지
    [ ] 동시 로그인 세션 → 적절한 처리
    [ ] 동시 데이터 수정 → 충돌 처리
```

### 3-4. 문서 현행화 (Documentation Synchronization)

코드 변경 사항이 문서에 정확히 반영되었는지 검증하는 절차입니다.

#### 아키텍처 및 설계 문서
```
[ ] 시스템 아키텍처 다이어그램 최신화
    - 새로운 모듈/서비스 추가 시 docs/technical/architecture.md 반영
    - 데이터 흐름 변경 시 시퀀스 다이어그램 업데이트

[ ] 데이터베이스 스키마 문서화
    - docs/technical/database.md와 실제 DB 스키마 일치 확인
    - ERD(Entity Relationship Diagram) 최신화
```

#### API 문서
```
[ ] Swagger/OpenAPI 문서 최신화
    - 엔드포인트 추가/변경 사항 반영
    - 요청/응답 스키마 변경 반영
    - Swagger UI에서 테스트 호출 성공 확인
```

#### 프로젝트 문서
```
[ ] README.md 업데이트
    - 설치 방법, 시작 가이드 변경 사항 반영
    - 새로운 기능 소개 추가
    - 버전 배지 업데이트 준비

[ ] CHANGELOG.md 작성
    - [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/) 형식 준수
    - Added, Changed, Deprecated, Removed, Fixed, Security 섹션 구분

[ ] REQUIREMENTS.md 업데이트
    - 구현 완료된 기능을 '구현 예정'에서 '구현 완료'로 이동
    - 새로 발견된 제약 사항이나 요구사항 반영
```

### 4. 빌드 확인

```
[ ] 프로덕션 빌드 성공
    $ cd packages/client && bun run build
    $ cd packages/server && bun run build (해당 시)

[ ] 빌드 결과물 크기 확인
    - 이전 버전 대비 비정상적 증가 없음

[ ] 빌드 결과물 실행 테스트
    $ cd packages/client && bun run preview
```

### 5. 데이터베이스 확인 (스키마 변경 시)

```
[ ] 마이그레이션 스크립트 작성
[ ] 기존 데이터 호환성 확인
[ ] 롤백 스크립트 준비
[ ] 백업 절차 문서화
```

### 6. 의존성 확인

```
[ ] 보안 취약점 검사
    $ bun audit (또는 npm audit)

[ ] 사용하지 않는 의존성 제거
[ ] 라이선스 호환성 확인
```

### 6. 문서 확인

```
[ ] README.md 업데이트 (필요 시)
[ ] CHANGELOG.md 작성
[ ] REQUIREMENTS.md 업데이트 (기능 변경 시)
[ ] 기술 문서 업데이트 (docs/technical/)
[ ] API 문서 업데이트 (Swagger)
```

---

## 버전 업그레이드 절차

### Step 1: 버전 번호 변경

모든 package.json 파일의 버전을 동기화:

```bash
# 루트
package.json

# 패키지들
packages/client/package.json
packages/server/package.json
packages/crawler/package.json
```

**변경 예시:**
```json
{
  "version": "0.4.0"  // 0.3.0에서 변경
}
```

### Step 2: CHANGELOG.md 작성

```markdown
## [0.4.0] - YYYY-MM-DD

### 추가됨 (Added)
- 기능 1 설명
- 기능 2 설명

### 변경됨 (Changed)
- 변경 사항 설명

### 수정됨 (Fixed)
- 버그 수정 설명

### 제거됨 (Removed)
- 제거된 기능 설명

### 기술 문서
| 문서 | 변경 사항 |
|------|-----------|
| `docs/technical/xxx.md` | 설명 |
```

### Step 3: REQUIREMENTS.md 업데이트

```markdown
## 구현 완료 기능 (v0.X.0)

### N. 새 기능명
- 기능 설명
- 관련 API 엔드포인트
- 관련 컴포넌트

## 버전 이력
| 버전 | 날짜 | 주요 변경 |
|------|------|-----------|
| 0.X.0 | YYYY-MM-DD | 새 기능 설명 |
```

### Step 4: README.md 배지 업데이트

```markdown
[![Version](https://img.shields.io/badge/version-0.4.0-blue.svg)](./CHANGELOG.md)
```

### Step 5: Git 커밋 및 태그

```bash
# 1. 모든 변경사항 스테이징
git add -A

# 2. 버전 커밋 (영문 권장)
git commit -m "v0.4.0: [주요 변경 요약]"

# 3. 태그 생성
git tag -a v0.4.0 -m "Version 0.4.0: [설명]"

# 4. 푸시
git push origin main
git push origin v0.4.0
```

### Step 6: GitHub Release 생성 (선택)

```bash
# GitHub CLI 사용
gh release create v0.4.0 \
  --title "v0.4.0: [제목]" \
  --notes-file RELEASE_NOTES.md
```

---

## 5. 개발 완료 보고서 (Development Completion Report)

버전 릴리스 직후, 해당 버전의 개발 계획 대비 실제 수행 결과를 문서화합니다.

### 목적
- 계획 대비 실제 수행 결과 추적
- 변경 사항(추가/삭제된 기능)에 대한 이유 기록
- 다음 버전을 위한 교훈 도출

### 작성 절차

```
[ ] 완료 보고서 파일 생성
    - 파일 위치: docs/reports/v{버전}-completion-report.md
    - 예: docs/reports/v0.5-completion-report.md

[ ] Plan vs Actual 분석
    - 구현 계획서(docs/plans/...)의 모든 항목에 대해 결과(완료/지연/취소) 기록
    - 계획에 없었으나 추가된 작업 기록

[ ] 회고 (Retrospective) 작성
    - 잘된 점, 아쉬운 점, 다음 버전을 위한 제언
```

### 완료 보고서 템플릿

```markdown
# v{X.Y.0} 개발 완료 보고서

**버전**: v{X.Y.0}
**릴리스 날짜**: YYYY-MM-DD
**작성자**: @username

## 1. 개요 (Overview)
이번 버전의 주요 목표와 달성 여부를 요약합니다.

## 2. 계획 대비 수행 결과 (Plan vs Actual)

| 항목 (Item) | 우선순위 | 계획 (Plan) | 결과 (Actual) | 상태 | 비고 |
|-------------|----------|-------------|---------------|------|------|
| 기능 A | P0 | ... | 구현 완료 | ✅ | - |
| 기능 B | P1 | ... | 일부 구현 | ⚠️ | 시간 부족으로 축소 |
| 기능 C | P2 | ... | 미구현 | ❌ | 다음 버전 이월 |
| 버그수정 D | - | - | 핫픽스 추가 | 🆕 | 릴리스 직전 발견 |

## 3. 주요 변경 사항 (Key Changes)
계획과 다르게 진행된 사항이 있다면 그 이유를 설명합니다.
- **추가된 작업**: [이유]
- **제외된 작업**: [이유]

## 4. 기술적 성과 및 부채 (Technical Metrics)
- **성과**: (예: 성능 20% 향상, 테스트 커버리지 증가)
- **발생한 부채**: (예: 급한 수정으로 인한 하드코딩, 나중에 리팩토링 필요)

## 5. 회고 (Retrospective)
### Keep (잘한 점)
- ...

### Problem (문제점)
- ...

### Try (시도할 점 / 다음 버전 제언)
- ...
```

---

## 6. 릴리스 후 체크리스트

### 1. 배포 확인

```
[ ] 프로덕션 서버 배포 완료 (해당 시)
[ ] 서비스 정상 동작 확인
[ ] 모니터링 대시보드 확인
[ ] 에러 로그 확인
```

### 2. 알림

```
[ ] 팀 내 릴리스 공지
[ ] 사용자 공지 (주요 변경 시)
[ ] 관련 이슈/PR 종료
```

### 3. 문서 최종 확인

```
[ ] 공개 문서 접근 가능 확인
[ ] 링크 정상 동작 확인
[ ] 스크린샷/GIF 최신화 (UI 변경 시)
```

### 4. 개발 완료 보고서 작성

```
[ ] docs/reports/v{현재버전}-completion-report.md 작성
[ ] 팀 공유 및 회고 진행
```

### 5. 다음 버전 브랜딩 및 외부조사 ← **CRITICAL**

> **중요**: 현재 버전 릴리스 직후, **다음 버전**을 위한 브랜딩과 외부조사를 수행합니다.
> 이 작업은 다음 버전 킥오프 전에 완료되어야 합니다.

```
[ ] 다음 버전 핵심 메시지(Key Message) 정의
    - 사용자에게 어떤 가치를 전달할 것인가?
    - 예: v0.6 완료 후 → v0.7 메시지 정의

[ ] 유사 서비스 벤치마킹
    - 경쟁 서비스의 유사 기능 분석 (장단점 파악)
    - 최신 위성 데이터 활용 트렌드 조사

[ ] 오픈 소스 커뮤니티 동향 파악
    - 관련 오픈 소스 프로젝트의 새로운 기능이나 이슈 확인
    - 사용자들의 니즈 파악

[ ] 조사 결과 문서화
    - 파일 위치: docs/reports/v{다음버전}-branding-research-report.md
    - 예: v0.6 완료 후 → docs/reports/v0.7-branding-research-report.md 작성
```

### 6. 다음 버전 구현 계획 수립 ← **CRITICAL**

> **중요**: 다음 버전 개발을 시작하기 **전에** 상세 구현 계획이 완료되어야 합니다.
> 킥오프 시점에는 이미 계획서가 존재해야 하며, 개발자는 계획대로 실행만 하면 됩니다.

#### 6.1 사전 준비 (릴리스 직후 수행)

```
[ ] ROADMAP.md에서 다음 버전 범위 확인
[ ] 브랜딩 조사 결과 반영 (Section 5 완료 후)
[ ] 시스템 요구사항(system_requirements.md) 참조
```

#### 6.2 구현 계획서 작성

```
[ ] 구현 계획서 생성
    - 파일 위치: docs/specs/plans/v{다음버전}-implementation-plan.md
    - 예: v0.6 완료 후 → docs/specs/plans/v0.7-implementation-plan.md 작성
```

#### 6.3 계획서 필수 포함 항목

```markdown
# v{X.Y} 구현 계획서

## 1. 현재 상태 분석
- 관련 기존 코드 상태
- 수정이 필요한 파일 목록
- 기존 구현의 한계점

## 2. 작업 분해 (Task Breakdown)
각 작업에 대해:
- 작업 ID 및 제목
- 수정 파일 (절대 경로)
- 구체적인 변경 내용
- 복잡도 (S/M/L/XL)
- 예상 시간
- 담당자 (해당 시)

## 3. 의존성 그래프
- 어떤 작업이 다른 작업에 의존하는지
- 병렬 실행 가능한 작업 그룹

## 4. 검증 계획
- 단위 테스트 케이스
- 통합 테스트 시나리오
- 수동 검증 체크리스트

## 5. 위험 요소 및 대응
- 예상되는 기술적 어려움
- 일정 지연 가능성
- 대안 및 완화 전략

## 6. 일정
- 작업별 예상 완료일
- 마일스톤 체크포인트
```

#### 6.4 계획서 작성 체크리스트

```
[ ] ROADMAP.md에서 다음 버전 범위 확인
[ ] 관련 코드 탐색 및 현재 상태 분석
[ ] 작업을 원자적(atomic) 단위로 분해
[ ] 각 작업의 수정 파일과 변경 내용 명시
[ ] 의존성 파악 및 실행 순서 결정
[ ] 검증 방법 정의
[ ] 위험 요소 식별 및 대응 방안 수립
[ ] 팀 리뷰 (해당 시)
```

### 7. ROADMAP 및 마일스톤 업데이트

```
[ ] ROADMAP.md 상태 업데이트 (현재 버전 완료 표시)
[ ] 다음 버전 마일스톤 생성 (GitHub)
[ ] 백로그 정리
```

### 8. 알림

```
[ ] 팀 내 릴리스 공지
[ ] 사용자 공지 (주요 변경 시)
[ ] 관련 이슈/PR 종료
```

---

## 7. 롤백 절차

### 긴급 롤백이 필요한 경우

1. **심각한 버그 발견**
2. **데이터 손상 위험**
3. **보안 취약점 노출**

### 롤백 단계

```bash
# 1. 이전 버전 태그 확인
git tag -l

# 2. 이전 버전으로 체크아웃
git checkout v0.3.0

# 3. 핫픽스 브랜치 생성 (필요 시)
git checkout -b hotfix/0.3.1

# 4. 수정 후 패치 버전 릴리스
# (위의 릴리스 절차 따름)
```

### 데이터베이스 롤백

```bash
# 1. 백업에서 복원
# 2. 롤백 마이그레이션 실행
# 3. 데이터 무결성 확인
```

---

## 8. 버전별 체크리스트 템플릿

새 버전 릴리스 시 아래 템플릿을 복사하여 사용:

```markdown
# v0.X.0 릴리스 체크리스트

**릴리스 예정일**: YYYY-MM-DD
**담당자**: @username

## 릴리스 전

### 코드 품질
- [ ] TypeScript 컴파일 에러 없음
- [ ] ESLint 통과
- [ ] 불필요한 console.log 제거

### 테스트
- [ ] 단위 테스트 통과
- [ ] 수동 테스트 완료
- [ ] 회귀 테스트 완료

### 페르소나 기반 테스트
- [ ] 연구자 (Researcher) 시나리오 완료
- [ ] 일반 사용자 (Casual User) 시나리오 완료
- [ ] 데이터 엔지니어 (Data Engineer) 시나리오 완료
- [ ] 신규 사용자 (New User) 시나리오 완료

### 보안 테스트
- [ ] 인증/인가 테스트 완료
- [ ] 입력 검증 테스트 완료 (SQL Injection, XSS 등)
- [ ] 민감 데이터 노출 확인
- [ ] Rate Limiting 동작 확인
- [ ] 발견된 보안 이슈 모두 수정 완료

### 빌드
- [ ] 프로덕션 빌드 성공
- [ ] 빌드 결과 검증

### 문서
- [ ] CHANGELOG.md 작성
- [ ] REQUIREMENTS.md 업데이트
- [ ] README.md 버전 배지 업데이트
- [ ] 기술 문서 업데이트

## 버전 업그레이드

- [ ] package.json 버전 변경 (4개 파일)
- [ ] Git 커밋
- [ ] Git 태그 생성
- [ ] 원격 저장소 푸시

## 릴리스 후

- [ ] 배포 완료 확인
- [ ] 서비스 정상 동작 확인
- [ ] 팀 공지
- [ ] 관련 이슈 종료
- [ ] ROADMAP.md 업데이트

## 다음 버전 계획

- [ ] 다음 버전 구현 계획서 작성 (docs/plans/vX.Y-implementation-plan.md)
- [ ] 현재 상태 분석 완료
- [ ] 작업 분해 및 의존성 정리
- [ ] 검증 계획 수립
- [ ] 팀 리뷰 완료 (해당 시)

## 이슈/참고사항

- 
```

---

## 자동화 스크립트 (향후 구현)

### 버전 범프 스크립트

```bash
# scripts/bump-version.sh
#!/bin/bash
NEW_VERSION=$1

# 모든 package.json 업데이트
sed -i "s/\"version\": \".*\"/\"version\": \"$NEW_VERSION\"/" package.json
sed -i "s/\"version\": \".*\"/\"version\": \"$NEW_VERSION\"/" packages/*/package.json

# README 배지 업데이트
sed -i "s/version-.*-blue/version-$NEW_VERSION-blue/" README.md

echo "Version bumped to $NEW_VERSION"
```

### 릴리스 검증 스크립트

```bash
# scripts/pre-release-check.sh
#!/bin/bash

echo "=== Pre-release Checks ==="

echo "1. TypeScript compilation..."
cd packages/client && bunx tsc --noEmit || exit 1
cd ../server && bunx tsc --noEmit || exit 1
cd ../crawler && bunx tsc --noEmit || exit 1

echo "2. Production build..."
cd ../client && bun run build || exit 1

echo "3. Tests..."
bun test || exit 1

echo "=== All checks passed! ==="
```

---

## 관련 문서

| 문서 | 설명 |
|------|------|
| [ROADMAP.md](../../ROADMAP.md) | 버전별 기능 계획 |
| [CHANGELOG.md](../../CHANGELOG.md) | 버전별 변경 이력 |
| [System Requirements](../specs/system_requirements.md) | 시스템 현황 및 명세 |

---

*마지막 업데이트: 2025-02-07 (테스트 시나리오 보완 절차 추가)*
