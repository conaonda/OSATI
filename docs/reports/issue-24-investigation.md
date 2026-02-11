# Issue #24 Investigation Report: COG 영상 가시화 비동기 처리 성능 이슈 분석

## 1. Executive Summary (핵심 발견)
본 보고서는 COG(Cloud Optimized GeoTIFF) 타일 로딩 중 발생하는 UI 블로킹 및 성능 저하 이슈(#24)에 대한 Oracle 진단 결과를 요약합니다. 조사 결과, 비동기 처리를 위한 Web Worker 인프라는 구축되어 있으나, 특정 코드 지점에서 비동기 경로가 완전히 차단되어 모든 처리가 메인 스레드에서 동기적으로 수행되고 있음을 확인했습니다.

**결정적 발견 (Critical Discovery):**
```typescript
// packages/client/src/components/MapComponent.tsx (Line 658 추정)
renderSync();  // ← 동기 렌더링 강제!
return;        // ← renderAsync() 도달 불가!!!
```

## 2. 문제 증상
- COG 타일 로딩 및 렌더링 시 브라우저 UI가 수백 ms 동안 멈춤(Freezing) 현상 발생
- v1.1.0에서 관련 수정이 시도되었으나 여전히 메인 스레드 CPU 점유율이 100%에 도달
- 대용량 COG 파일 탐색 시 사용자 인터랙션(Pan, Zoom) 반응성 급격히 저하

## 3. 조사 과정 (Explore + Librarian + Oracle)
- **Explore**: 코드베이스 분석을 통해 `cog-decoder.worker.ts`와 `MapComponent.tsx` 내의 Web Worker 관련 인프라 존재 확인.
- **Librarian**: OpenLayers WebGLTile, OffscreenCanvas 패턴 및 Mozilla PDF.js의 비동기 렌더링 사례 조사.
- **Oracle**: 아키텍처 진단을 통해 `renderSync()` 강제 호출로 인한 비동기 로직 무력화 지점 특정. OffscreenCanvas 사용이 raw data 손실을 유발할 수 있음을 확인하고 Worker Pool 기반의 데이터 처리 방식 권장.

## 4. 근본 원인 분석 (5 Whys)
- **Why #1: 왜 Worker 도입 후에도 느린가?**
  - 실제로 Worker를 통한 비동기 처리가 동작하지 않고 메인 스레드에서 실행됨.
- **Why #2: 왜 사용 안하나?**
  - `renderSync()` 함수가 강제로 호출되어 `renderAsync()` 경로로 진입하지 못함.
- **Why #3: 왜 강제 호출하나?**
  - 개발 과정에서 발생한 Reprojection(좌표계 재투영) 이슈를 빠르게 회피하기 위한 임시 조치.
- **Why #4: 왜 임시가 영구화?**
  - Reprojection 문제를 근본적으로 해결하고 비동기 경로를 복구하는 단계가 누락된 채 릴리스됨.
- **Why #5 (근본): 왜 복구 안했나?**
  - 런타임 환경에서의 비동기 동작 여부에 대한 검증 프로세스 및 성능 회귀 테스트 부족.

## 5. 성능 병목 포인트
- **Main Thread Blocking**: 모든 COG 타일 디코딩 및 데이터 처리가 메인 스레드에서 수행되어 렌더링 루프 방해.
- **Incomplete Async Path**: Web Worker 통신 오버헤드만 존재하고 실제 연산 이득은 취하지 못하는 구조.
- **Sync Reprojection**: 좌표 변환 연산이 동기적으로 수행되어 타일 로딩 지연 가중.

## 6. Oracle 권장 아키텍처
**Option C+ (Enhanced Phased)**
- **Phase 1 (v1.2 - 1주):**
  - `renderAsync` 활성화 및 `renderSync` 강제 호출 제거
  - Worker Pool 도입 (4-6 workers)으로 병렬 디코딩 구현
  - Worker 내에서 Reprojection 연산 수행
  - 비정상 상황 대비 Fallback 메커니즘 구축
- **Phase 2 (v1.3 - 2-3주):**
  - COG Header 파싱 최적화 (불필요한 Fetch 감소)
  - External Overview 활용으로 저해상도 렌더링 속도 향상

## 7. 해결 방안 (Phase 1 상세)
1. **코드 복구**: `MapComponent.tsx`의 `renderSync(); return;` 로직을 제거하고 `renderAsync()`를 호출하도록 수정.
2. **Worker Pool 확장**: 단일 Worker 구조에서 병렬 처리가 가능한 Worker Pool 구조로 변경.
3. **Task 분배**: 타일 디코딩 및 Reprojection 작업을 Worker에 위임하고 메인 스레드는 GPU 업로드 및 렌더링만 담당.

## 8. 예상 성능 개선
| 메트릭 | 현재 (v1.1) | 목표 (v1.2) | 개선율 |
|-------|------------|------------|-------|
| 메인 스레드 CPU | 100% (동기) | <10% | 90% 감소 |
| 프레임 타임 | 100ms+ | <16ms | 6배 개선 |
| 인터랙션 | 블로킹 (수백 ms) | 즉시 (<50ms) | 10배 향상 |

## 9. 리스크 평가
- **Reprojection 정확도**: Worker 내에서 수행되는 좌표 변환 로직이 메인 스레드와 동일한 정확도를 유지하는지 검증 필요.
- **Worker 통신 비용**: 잦은 타일 요청 시 메시지 패싱 오버헤드 발생 가능성 (Transferable Objects 활용으로 완화).

## 10. 교훈 (Lessons Learned)
- 임시 방편(Workaround) 코드는 반드시 TODO 주석과 함께 추적되어야 하며, 릴리스 전 제거 확인 절차가 필수적임.
- 비동기 로직의 경우 로그나 프로파일링 도구를 통해 실제 실행 경로를 주기적으로 검증해야 함.

## 11. 참조 문서
- Oracle Investigation Session: `ses_3b5faedd4ffejrI4HDjKq1uFjv`
- OpenLayers WebGLTile Documentation
- Issue #24: cog 영상 가시화 비동기 처리
