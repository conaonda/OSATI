# 버전 릴리스 체크리스트

> OSATI 프로젝트의 버전 업그레이드 시 따라야 할 표준 절차

---

## 목차

1. [버전 규칙](#버전-규칙)
2. [릴리스 전 체크리스트](#릴리스-전-체크리스트)
3. [버전 업그레이드 절차](#버전-업그레이드-절차)
4. [릴리스 후 체크리스트](#릴리스-후-체크리스트)
5. [롤백 절차](#롤백-절차)
6. [버전별 체크리스트 템플릿](#버전별-체크리스트-템플릿)

---

## 버전 규칙

### Semantic Versioning 변형

```
MAJOR.MINOR.PATCH
  │      │     └── 버그 수정 (0.4.1, 0.4.2, ...)
  │      └──────── 기능 추가 (0.4, 0.5, ..., 0.9, 0.10, 0.11, ...)
  └─────────────── 주요 릴리스 (1.0, 2.0, ...)
```

### 버전 진행 규칙

| 현재 버전 | 다음 버전 | 조건 |
|-----------|-----------|------|
| 0.3.0 | 0.3.1 | 버그 수정만 |
| 0.3.0 | 0.4.0 | 새 기능 추가 |
| 0.9.0 | 0.10.0 | 0.9 다음은 0.10 (1.0 아님) |
| 0.11.0 | 1.0.0 | 핵심 기능 완성 시 |

### 버전이 올라가야 하는 경우

- ✅ 새로운 기능 추가
- ✅ API 변경 (breaking change)
- ✅ 데이터베이스 스키마 변경
- ✅ 의존성 주요 업그레이드
- ❌ 문서만 수정 (버전 유지)
- ❌ 코드 리팩토링 (동작 변경 없음)
- ❌ 테스트 추가 (버전 유지)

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

### 3. 빌드 확인

```
[ ] 프로덕션 빌드 성공
    $ cd packages/client && bun run build
    $ cd packages/server && bun run build (해당 시)

[ ] 빌드 결과물 크기 확인
    - 이전 버전 대비 비정상적 증가 없음

[ ] 빌드 결과물 실행 테스트
    $ cd packages/client && bun run preview
```

### 4. 데이터베이스 확인 (스키마 변경 시)

```
[ ] 마이그레이션 스크립트 작성
[ ] 기존 데이터 호환성 확인
[ ] 롤백 스크립트 준비
[ ] 백업 절차 문서화
```

### 5. 의존성 확인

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

## 릴리스 후 체크리스트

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

### 4. 다음 버전 준비

```
[ ] 다음 버전 마일스톤 생성
[ ] 백로그 정리
[ ] ROADMAP.md 상태 업데이트
```

---

## 롤백 절차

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

## 버전별 체크리스트 템플릿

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
| [ROADMAP.md](../ROADMAP.md) | 버전별 기능 계획 |
| [CHANGELOG.md](../CHANGELOG.md) | 버전별 변경 이력 |
| [REQUIREMENTS.md](../REQUIREMENTS.md) | 시스템 현황 및 명세 |

---

*마지막 업데이트: 2025-02-07*
