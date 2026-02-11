# Reopened Issues Investigation Report

## Executive Summary
This report analyzes three issues (#12, #19, #24) that were initially closed in v1.1.0 but subsequently reopened. The investigation focused on identifying the reasons for reopening and classifying the root causes to improve future release quality. Most reopens were due to verification failures or incomplete fixes where the reported symptoms persisted or the fix was not transparent to the user.

---

## Issue #12 Analysis
**Title**: 대시보드의 영상 개수와 영상 목록에 조회되는 영상 개수가 불일치
- **Timeline**: 
  - 13:42: Initial fix comment (v1.1.0-resolved-issue-12)
  - 14:01: Reopened by owner
  - 15:45: Final closure after additional fixes
- **Reopen Comment**: "이 이슈는 조치되지 않았거나 조치 내용을 확인할 수 있는 방법이 존재하지 않음"
- **Root Cause (Classification)**: **Incomplete Fix / Verification Failure**
  - The user felt the issue was not actually resolved or that there was no way to confirm the fix. This suggests that the initial fix for the API query synchronization was either insufficient or lacked verifiable feedback in the UI.

## Issue #19 Analysis
**Title**: 유효하지 않은 영상이 많음
- **Timeline**: 
  - 13:43: Initial fix comment (v1.1.0-resolved-issue-19)
  - 13:57: Reopened by owner (2nd reopen)
  - 14:09: Detailed evidence provided (What was fixed + How to verify)
  - 14:50: **Scope clarification by user** - "유효" means qualitative content, not metadata
  - 15:46: Closed (metadata fix acknowledged, content quality filtering NOT implemented)
- **Reopen Comment**: "이슈 종료 시 조치 내용을 확인할 수 있어야 함. 현재 조치사항을 확인할 수 있는 방법이 없음."
- **Root Cause (Classification)**: **Verification Failure + Communication Gap**
  - **Verification Failure**: The initial closure lacked transparency about what was actually fixed. User could not verify the changes without detailed evidence.
  - **Communication Gap**: The implemented fix (metadata validation via `is_valid` flag) addressed a different problem than the user's actual concern (qualitative content quality - cloud-covered images, fragment tiles, ocean-only scenes). This expectation mismatch was revealed 56 minutes after the detailed fix evidence was provided (14:50 comment).
  - **Critical Finding**: Issue was closed with only the metadata aspect resolved. The user's core concern about "영상 내용의 정성적인 것" (qualitative image content) remains unaddressed as of v1.1.0.

## Issue #24 Analysis
**Title**: cog 영상 가시화 비동기 처리
- **Timeline**: 
  - 2026-02-10 13:43: Initial fix comment (v1.1.0-resolved-issue-24) - Web Worker 도입
  - 2026-02-10 13:54: **Reopened by owner** (11분 후)
  - 2026-02-10 15:46: Closed (v1.1.0) - 성능 최적화 언급
  - 2026-02-11: **재조사** (Explore + Librarian + Oracle)
  - 2026-02-11: Oracle 진단 - renderAsync 비활성화 발견
- **Reopen Comment**: "cog 영상의 타일이 로딩되는 동안 배경지도의 로딩이 지연되고 지도의 조작에 대항 반응이 현저히 떨어짐"
- **Root Cause (Classification)**: **Incomplete Fix (renderAsync 비활성화)**
  - Web Worker는 **구현되었으나 실제로는 사용되지 않음** (Oracle 발견)
  - `MapComponent.tsx`에 `renderSync(); return;` 라인이 하드코딩되어 async 경로 차단
  - 모든 COG 처리가 메인 스레드에서 동기 실행 → UI 블로킹 지속
  - Reprojection 문제로 인한 임시 조치가 복구되지 않고 릴리스됨
  - **교훈**: "구현 존재 ≠ 실제 작동". Runtime 검증 필수.
- **이슈 관리 사례** (How Issue Was Managed):
  - **Multi-Agent Investigation**: Explore (코드 분석) + Librarian (Best practices) + **Oracle (아키텍처 진단)**
  - **Oracle 컨설팅**: 복잡한 성능 문제에 대해 아키텍처 전문가 에이전트 투입 (Session: ses_3b5faedd4ffejrI4HDjKq1uFjv)
  - **Critical Discovery**: Code review로는 발견 어려운 "비활성화된 코드" 패턴을 Oracle이 식별
  - **권장사항 도출**: Option C+ (Phased) - renderAsync 활성화 + Worker Pool
  - **성능 목표 명확화**: 메인 스레드 CPU 90% 감소, 60fps 달성
- **상세 조사 보고서**: `docs/reports/issue-24-investigation.md`
  - Oracle 진단 전체 내용
  - 5 Whys 근본 원인 분석
  - 예상 성능 개선 데이터

---

## Conclusion
The investigation reveals two primary patterns in the reopening of v1.1.0 issues:
1. **Lack of Verification Evidence**: Issues #12 and #19 were reopened because the fix details were not clearly communicated or the user couldn't verify them.
2. **Performance Persistence**: Issue #24 showed that "technical resolution" (implementing workers) did not immediately translate to "perceived resolution" (smooth UI).

### Recommendations for Guideline Enhancement
- **Mandatory "What was fixed" Template**: Every issue closure must include a summary of modified files and verifiable changes.
- **Verification Proof**: Attach screenshots or test results for UI/Performance fixes.
- **Stricter Performance Acceptance**: Performance issues should require a confirmation that UI responsiveness remains high during heavy operations (e.g., COG loading).
