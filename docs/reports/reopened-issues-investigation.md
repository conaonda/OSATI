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
  - 13:43: Initial fix comment (v1.1.0-resolved-issue-24)
  - 13:54: Reopened by owner
  - 15:46: Final closure after performance optimization
- **Reopen Comment**: "cog 영상의 타일이 로딩되는 동안 배경지도의 로딩이 지연되고 지도의 조작에 대항 반응이 현저히 떨어짐"
- **Root Cause (Classification)**: **Incomplete Fix**
  - Although asynchronous processing was implemented (likely using Web Workers), the UI responsiveness issues persisted. This indicates the initial fix did not fully address the performance bottleneck during tile rendering and network I/O.

---

## Conclusion
The investigation reveals two primary patterns in the reopening of v1.1.0 issues:
1. **Lack of Verification Evidence**: Issues #12 and #19 were reopened because the fix details were not clearly communicated or the user couldn't verify them.
2. **Performance Persistence**: Issue #24 showed that "technical resolution" (implementing workers) did not immediately translate to "perceived resolution" (smooth UI).

### Recommendations for Guideline Enhancement
- **Mandatory "What was fixed" Template**: Every issue closure must include a summary of modified files and verifiable changes.
- **Verification Proof**: Attach screenshots or test results for UI/Performance fixes.
- **Stricter Performance Acceptance**: Performance issues should require a confirmation that UI responsiveness remains high during heavy operations (e.g., COG loading).
