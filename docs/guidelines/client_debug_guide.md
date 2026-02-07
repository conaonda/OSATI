# 클라이언트 디버깅 가이드: "빈 화면" (White Screen of Death)

프론트엔드가 200 OK 상태를 반환하지만 빈 흰색 화면만 표시되는 경우, 다음 체크리스트를 따라 문제를 진단하고 해결하세요.

## 1. 루트 요소 ID 불일치
**증상**: 대상 DOM 요소가 존재하지 않아 React가 `null`에 마운트됩니다.
**확인**:
- `index.html`: `<div id="root"></div>`가 있는지 확인하세요.
- `main.tsx`: `document.getElementById('root')`를 찾으세요.
**해결**: 두 ID가 정확히 일치하는지 확인하세요 (보통 `root` 또는 `app`).

## 2. 누락된 Provider
**증상**: 런타임 에러 "useAuth must be used within an AuthProvider" 또는 유사한 에러.
**확인**: `App.tsx` 또는 `main.tsx`가 필요한 Provider로 앱을 감싸고 있는지 확인하세요.
- `QueryClientProvider` (React Query용)
- `AuthProvider` (Context용)
- `BrowserRouter` (라우팅용)

## 3. i18n 초기화 순서
**증상**: i18n이 초기화되기 전에 앱이 번역된 텍스트를 렌더링하려고 시도하여 서스펜션(suspension)이나 에러가 발생합니다.
**확인**: `main.tsx`에서 초기 렌더링 **전에** `import './i18n'`이 수행되어야 합니다.

## 4. 환경 변수
**증상**: API 호출이 조용히 실패하거나 부팅 시 앱이 충돌합니다.
**확인**: `.env` 파일에 `VITE_API_URL`이 올바르게 설정되어 있거나 유효한 URL로 기본값이 설정되어 있는지 확인하세요.

## 5. 콘솔 에러 (가능한 경우)
DevTools(F12)를 열 수 있는 경우:
- **SyntaxError**: 유효하지 않은 JS 구문이나 누락된 폴리필을 확인하세요.
- **ReferenceError**: 정의되지 않은 변수를 확인하세요.
- **Network Error**: `main.tsx` 또는 `index.css` 로드 실패(404)를 확인하세요.

## 자동화된 확인 (Playwright)
빈 화면 감지 테스트를 실행하세요:
```bash
bun test:e2e
```
이 테스트는 `#root` 요소가 채워졌는지, 그리고 중요한 UI 컴포넌트(사이드바 등)가 표시되는지 확인합니다.
