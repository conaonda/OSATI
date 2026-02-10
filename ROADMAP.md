# OSATI v2.0 로드맵

> **비전**: 위성영상을 "보는 것"에서 "소통하는 것"으로  
> **목표**: 일반 사용자가 위성영상에 댓글을 달고, 마킹하고, 공유할 수 있는 플랫폼

---

## Executive Summary

### v1.0 → v2.0: 패러다임 전환

| 구분 | v1.0 (현재) | v2.0 (목표) |
|------|-------------|-------------|
| **핵심 가치** | 위성영상 뷰어 & 분석 도구 | 위성영상 커뮤니케이션 플랫폼 |
| **사용자 역할** | 데이터 소비자 | 정보 생산자 & 공유자 |
| **콘텐츠 흐름** | 시스템 → 사용자 | 사용자 ↔ 사용자 |
| **주요 행동** | 검색, 다운로드, 분석 | 마킹, 댓글, 공유, 토론 |

### 왜 v2.0인가?

현재 위성영상은 대중에게 **신문기사의 참조 이미지** 수준으로 소비됩니다. 전문가가 분석하고, 기자가 해석하며, 대중은 수동적으로 받아들입니다.

**OSATI v2.0**은 이 구조를 뒤집습니다:
- 시민이 직접 위성영상에서 변화를 발견하고 표시
- 전문가와 비전문가가 같은 영상 위에서 토론
- 발견과 해석이 링크 하나로 공유

---

## 버전 로드맵 개요

```
v1.0 완료 (안정화)
    │
    ├── v1.1 (버그 수정 + 품질) ────── 1-2주
    │   └── 버그 수정, 데이터 품질, 성능 개선
    │
    ├── v1.2 (UI/UX 개선) ──────────── 2-3주
    │   └── 대시보드, 영상 목록, 상세보기, 지도 UI
    │
    ├── v1.3 (기능 보완) ──────────── 2-3주
    │   └── 그리기 도구, 시리즈 묶음, 컬렉션 개선
    │
    ├── v1.4 (인프라 확장) ─────────── 2-3주
    │   └── 배경지도, 새 데이터 소스, Global Coverage
    │
    └── v2.0 (커뮤니케이션 플랫폼) ── 12-17주
        ├── Phase 1: 댓글 + 공개 주석
        ├── Phase 2: Story 공유
        ├── Phase 3: 알림 + 피드
        └── Phase 4: 최적화 + 접근성
```

---

## v1.x 시리즈: 오픈 이슈 해결

### v1.1 - 버그 수정 및 품질 개선
**테마**: 안정성과 데이터 품질  
**예상 기간**: 1-2주

| 기능 | 관련 이슈 | 우선순위 |
|------|-----------|----------|
| 대시보드 영상 개수 불일치 해결 | #12 | P0 |
| 유효하지 않은 영상 필터링 | #19 | P0 |
| 영상 상세보기 한글화 | #7 | P0 |
| COG 영상 가시화 비동기 처리 | #24 | P1 |

**완료 기준**:
- [x] 대시보드 통계와 영상 목록 개수 일치
- [x] 유효하지 않은 영상이 목록에서 제외되거나 표시됨
- [x] 모든 상세보기 필드가 한글로 표시됨
- [x] COG 렌더링이 Web Worker를 통해 비동기로 처리됨

---

### v1.2 - UI/UX 개선
**테마**: 사용자 경험 향상  
**예상 기간**: 2-3주

| 기능 | 관련 이슈 | 우선순위 |
|------|-----------|----------|
| 대시보드 통계 동기화 검증 보완 | #12 | P0 |
| COG 렌더링 성능 최적화 (UI 지연 해결) | #24 | P0 |
| 영상 풋프린트 표시 레벨 개선 | #4 | P0 |
| 영상 상세보기 보완 | #9 | P0 |
| 대시보드 로케일 (다국어) | #13 | P0 |
| 랜딩 페이지 보완 | #18 | P1 |
| 지도 아이콘 스타일 통일 | #35 | P1 |
| 영상 목록 UI 재구성 | #36 | P1 |
| 대시보드 컨텐츠 구성 | #37 | P2 |
| 관심영역 설정 절차 개선 | #38 | P2 |

**완료 기준**:
- [ ] 대시보드 통계와 영상 목록 개수 일치 및 검증 증적 제공
- [ ] COG 렌더링 중 지도 조작 반응성 유지 (60fps 목표)
- [ ] 풋프린트가 줌 레벨에 따라 적절히 표시됨
- [ ] 대시보드가 현재 언어 설정을 따름
- [ ] 영상 목록 UI가 개선됨

---

### v1.3 - 기능 보완
**테마**: 누락된 기능 추가  
**예상 기간**: 2-3주

| 기능 | 관련 이슈 | 우선순위 |
|------|-----------|----------|
| **영상 품질 자동 분석 (Issue #19 Phase 2)** | #19 | **P0** |
| 관심 영상 설정 (즐겨찾기 확장) | #6 | P0 |
| 영상 원본 링크 제공 | #8 | P0 |
| 데이터 소스 상세 검색 | #14 | P0 |
| 그리기 도구 개선 | #16 | P1 |
| 수집 영상 분포 시각화 | #17 | P1 |
| 시리즈 영상 묶음 기능 | #20 | P1 |
| 영상 레이어 목록 | #26 | P1 |
| 컬렉션 기능 검토/개선 | #28 | P2 |
| 빈 픽셀 비중 필터링 | #30 | P2 |
| 영상 목록 최대 개수 설정 | #31 | P2 |

**신규 추가 (Issue #19 Phase 2 - 고급 콘텐츠 분석)**:
- **경량 YOLO 기반 품질 측정 백엔드 워커**
  - COG 피라미드 최소 해상도 영상 사용 (성능 최적화)
  - CPU 전용 (GPU 불필요), 경량 모델
  - 탐지 대상: 구름 피복률(refined), 타일 조각, 무의미한 바다 영상
  - 아키텍처: Crawler → DB → Quality Worker (async) → DB update
  - 수집 단계에서 1회만 측정 (중복 방지)
  - 설계 원칙: 경량성 우선, 적당한 품질 측정
- (Reference: https://github.com/conaonda/OSATI/issues/19#issuecomment-3881261079)

**완료 기준**:
- [x] v1.2에서 기본 품질 필터링 구현 (STAC metadata)
- [ ] 경량 YOLO 워커로 자동 품질 측정
- [ ] 품질 점수 기반 영상 필터링 및 정렬
- [ ] 관심 영상 표시 및 필터링 가능
- [ ] 원본 데이터 소스 링크 제공
- [ ] 그리기 도구가 직관적으로 동작

---

### v1.4 - 인프라 확장
**테마**: 데이터 소스 및 지도 확장  
**예상 기간**: 2-3주

| 기능 | 관련 이슈 | 우선순위 |
|------|-----------|----------|
| 벡터 배경지도 검토/적용 | #10 | P0 |
| 다양한 배경지도 추가 | #33 | P0 |
| Maxar 데이터 크롤링 | #21 | P1 |
| Capella 사이트 참조 | #22 | P1 |
| Capella 데이터 크롤링 | #23 | P1 |
| 대시보드 Global Coverage | #27 | P2 |

**완료 기준**:
- [ ] 3개 이상의 배경지도 선택 가능
- [ ] 최소 1개 이상의 새 데이터 소스 추가
- [ ] 전 세계 수집 현황 시각화

---

### GitHub 이슈 - 버전별 배정

| 버전 | 이슈 번호 |
|------|-----------|
| **v1.1** | #12, #19, #7, #24 |
| **v1.2** | #4, #9, #13, #18, #35, #36, #37, #38 |
| **v1.3** | #6, #8, #14, #16, #17, #20, #26, #28, #30, #31 |
| **v1.4** | #10, #33, #21, #22, #23, #27 |

---

## v2.0: 커뮤니케이션 플랫폼

> **전제조건**: v1.4 완료 후 착수

### 현재 상태 (v1.x Foundation)

### 기술 스택
- **Frontend**: React 18 + TypeScript + Vite + OpenLayers 9 + TanStack Query
- **Backend**: ElysiaJS + Bun + SQLite (WAL mode)
- **인증**: JWT 기반 (users 테이블: id, email, password, name, country, language)
- **지도**: OpenLayers + GeoTIFF/COG 스트리밍

### 이미 구현된 소셜 기능 (v2.0 기반)
| 기능 | 현재 상태 | v2.0 확장 방향 |
|------|-----------|----------------|
| **Annotations** | 개인 AOI 폴리곤 저장 | → 공개 주석 + 댓글 |
| **Collections** | is_public 공유 플래그 | → 협업 컬렉션 |
| **Stars** | 개인 즐겨찾기 | → 좋아요 카운트 공개 |

### 맵 컴포넌트 구조
```
MapComponent.tsx
├── Base Layer (OSM/Carto)
├── Footprints Layer (VectorLayer)
├── Cluster Layer (대용량 처리)
├── Annotations Layer (사용자 AOI)
├── COG Overlay (GeoTIFF 렌더링)
└── Compare Layer (Swipe 분석)
```

---

## v2.0 핵심 컨셉: "Context-Based Collaboration"

### 설계 원칙

**1. 모든 대화는 맥락(Context) 위에서**
- 글로벌 게시판이 아닌, **특정 이미지/위치** 위에서 토론
- "이 건물이 파괴됐어요" → 해당 건물 위에 핀 + 댓글

**2. Annotation = 대화의 시작점**
- 주석을 그리면 → 자동으로 댓글 스레드 생성
- 폴리곤이 "토픽"이 되고, 댓글이 "토론"이 됨

**3. 공유는 스냅샷 단위로**
- URL 파라미터가 아닌 **저장된 뷰(Story)** 공유
- 지도 상태 + 선택된 주석들 = 하나의 공유 가능한 단위

---

## 데이터 모델 설계

### 신규 테이블

```sql
-- 1. 기존 annotations 테이블 확장
ALTER TABLE annotations ADD COLUMN context_type TEXT 
  CHECK(context_type IN ('image', 'collection', 'global'));
ALTER TABLE annotations ADD COLUMN context_id TEXT;
ALTER TABLE annotations ADD COLUMN is_public BOOLEAN DEFAULT 1;
ALTER TABLE annotations ADD COLUMN title TEXT;

-- 2. 댓글 테이블 (신규)
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  target_type TEXT CHECK(target_type IN ('image', 'annotation')) NOT NULL,
  target_id TEXT NOT NULL,
  content TEXT NOT NULL,
  parent_id TEXT,  -- 대댓글용
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(parent_id) REFERENCES comments(id)
);

-- 3. 공유 뷰(Story) 테이블 (신규)
CREATE TABLE stories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  -- 맵 상태 스냅샷
  center_lon REAL NOT NULL,
  center_lat REAL NOT NULL,
  zoom REAL NOT NULL,
  -- 연결된 콘텐츠
  annotation_ids TEXT,  -- JSON array of annotation IDs
  image_ids TEXT,       -- JSON array of image IDs
  -- 접근 제어
  is_public BOOLEAN DEFAULT 1,
  short_code TEXT UNIQUE,  -- e.g., "xyz123" for osati.io/s/xyz123
  view_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- 4. 사용자 프로필 확장 (신규)
CREATE TABLE user_profiles (
  user_id TEXT PRIMARY KEY,
  display_name TEXT,
  bio TEXT,
  avatar_url TEXT,
  website TEXT,
  public_stats BOOLEAN DEFAULT 1,  -- 통계 공개 여부
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- 5. 알림 테이블 (신규)
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT CHECK(type IN ('reply', 'mention', 'like', 'follow')) NOT NULL,
  actor_id TEXT NOT NULL,  -- 알림 발생시킨 사용자
  target_type TEXT,
  target_id TEXT,
  is_read BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(actor_id) REFERENCES users(id)
);
```

### 엔티티 관계도

```
┌─────────────┐       ┌─────────────┐
│   users     │       │   images    │
└──────┬──────┘       └──────┬──────┘
       │                     │
       │  creates            │ context_id
       ▼                     ▼
┌─────────────┐       ┌─────────────┐
│ annotations │◀──────│  comments   │
│ (geometry)  │       │ (text)      │
└──────┬──────┘       └─────────────┘
       │
       │ included in
       ▼
┌─────────────┐
│   stories   │ ─── short_code ─── osati.io/s/xyz123
│ (map state) │
└─────────────┘
```

---

## 마일스톤 계획

### Phase 1: Foundation (v2.0-alpha)
**예상 기간**: 4-6주
**테마**: 커뮤니케이션 기반 인프라

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 댓글 시스템 | 이미지/주석에 댓글 CRUD | P0 |
| 공개 주석 | 주석 공개/비공개 전환 | P0 |
| 주석 제목/설명 | 주석에 텍스트 메타데이터 | P0 |
| 사용자 프로필 | 기본 프로필 페이지 | P1 |
| 주석 작성자 표시 | 맵에서 작성자 정보 | P1 |

**API 신규**:
- `GET/POST /images/:id/comments`
- `GET/POST /annotations/:id/comments`
- `PATCH /annotations/:id` (is_public, title 추가)
- `GET/PATCH /users/:id/profile`

### Phase 2: Sharing (v2.0-beta)
**예상 기간**: 3-4주
**테마**: 발견한 것을 공유

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| Story 생성 | 현재 뷰 + 주석을 저장 | P0 |
| Short URL | osati.io/s/xyz123 형태 | P0 |
| Story 뷰어 | 공유 링크 열람 페이지 | P0 |
| Story Fork | 타인의 Story 복제 후 수정 | P1 |
| 소셜 미리보기 | OG 메타 태그 (링크 공유 시 미리보기) | P1 |

**API 신규**:
- `POST /stories` (현재 상태 저장)
- `GET /stories/:shortCode` (공개 조회)
- `POST /stories/:id/fork` (복제)

### Phase 3: Engagement (v2.0-rc)
**예상 기간**: 3-4주
**테마**: 커뮤니티 활성화

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 알림 시스템 | 댓글 알림, 멘션 | P0 |
| 피드 | 팔로우한 사용자 활동 | P1 |
| 검색 | 공개 주석/Story 검색 | P1 |
| 신고/모더레이션 | 부적절 콘텐츠 신고 | P1 |
| 통계 대시보드 | 내 콘텐츠 조회수 | P2 |

### Phase 4: Polish (v2.0)
**예상 기간**: 2-3주
**테마**: 프로덕션 준비

| 기능 | 설명 | 우선순위 |
|------|------|----------|
| 성능 최적화 | 댓글 페이지네이션, 인덱싱 | P0 |
| 접근성 | 키보드 네비게이션, 스크린리더 | P0 |
| 모바일 UX | 터치 인터랙션 최적화 | P1 |
| 국제화 | 댓글 UI 다국어 | P1 |

---

## 기술 결정 사항

### 1. 실시간 vs 비동기
**결정**: 비동기 (Polling)

| 옵션 | 장점 | 단점 |
|------|------|------|
| WebSocket | 즉각적 업데이트 | 인프라 복잡도, 상태 관리 |
| **Polling (5초)** | 단순, 기존 인프라 활용 | 약간의 지연 |
| SSE | 단방향 실시간 | 제한적 브라우저 지원 |

**근거**: OSATI는 "실시간 채팅"이 아닌 "비동기 토론" 모델. 5초 폴링으로도 충분한 UX 제공.

```typescript
// TanStack Query 활용
useQuery({
  queryKey: ['comments', annotationId],
  queryFn: () => fetchComments(annotationId),
  refetchInterval: 5000, // 토론 패널 열려있을 때만
  enabled: isDiscussionOpen,
})
```

### 2. 데이터베이스
**결정**: SQLite 유지 (당분간)

| 옵션 | 장점 | 단점 |
|------|------|------|
| **SQLite (WAL)** | 단일 파일, 배포 간단 | 단일 서버 한계 |
| PostgreSQL | 동시성, PostGIS | 별도 서버 필요 |
| Supabase | 관리형 PG | 외부 의존성 |

**마이그레이션 트리거**: 동시 500+ 작성자 또는 복잡한 공간 쿼리 필요 시

### 3. URL 공유 전략
**결정**: 영구 저장 (Story 엔티티)

```
❌ 임시: osati.io/map?lat=37.5&lon=127&zoom=15&annotations=1,2,3
✅ 영구: osati.io/s/xyz123
```

**이유**:
- URL 길이 제한 없음
- 조회수 추적 가능
- 나중에 콘텐츠 수정 가능
- SNS 공유 시 안정적

---

## UX 패턴 설계

### 1. "Figma on a Map" 인터랙션

```
┌──────────────────────────────────────────────────────────────┐
│ [지도 뷰]                                    [토론 사이드바] │
│                                              ┌─────────────┐ │
│      ● ← 댓글 핀 (클릭하면 사이드바 하이라이트)│ 💬 손상된 건물 │ │
│      ┌───┐                                   │ @user: 여기.. │ │
│      │ A │ ← 폴리곤 주석 (A)                  │ └ Reply...   │ │
│      └───┘                                   ├─────────────┤ │
│                                              │ 📍 새 발견    │ │
│                                              │ @user2: ...  │ │
│                                              └─────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**핵심 동작**:
1. 맵에서 주석 클릭 → 사이드바의 해당 스레드 하이라이트
2. 사이드바에서 스레드 클릭 → 맵이 해당 주석으로 이동
3. "댓글 도구" 선택 → 맵 클릭 → 핀 생성 + 댓글 입력창

### 2. 주석 생성 플로우

```
현재 (v1.0):
  [그리기] → [저장] → 끝

v2.0:
  [그리기] → [제목 입력] → [공개 여부] → [저장]
              ↓
         (선택) 첫 댓글 작성
```

### 3. Story 공유 플로우

```
[현재 뷰에서...]
     ↓
[📤 공유] 클릭
     ↓
┌─────────────────────────────┐
│ Story 만들기                 │
│ ─────────────────────────── │
│ 제목: [북한산 산불 피해 현황] │
│ 설명: [2024년 4월 발생한...] │
│                             │
│ 포함된 주석:                 │
│ ☑ 피해 구역 A               │
│ ☑ 피해 구역 B               │
│ ☐ 개인 메모 (비공개)         │
│                             │
│ [취소]  [링크 생성]          │
└─────────────────────────────┘
     ↓
osati.io/s/xyz123 복사됨!
```

---

## API 설계 (주요)

### Comments API
```typescript
// 이미지에 댓글
POST /api/images/:imageId/comments
{ content: string }

// 주석에 댓글 (대댓글 지원)
POST /api/annotations/:annotationId/comments
{ content: string, parentId?: string }

// 댓글 조회 (페이지네이션)
GET /api/annotations/:annotationId/comments?page=1&limit=20
```

### Stories API
```typescript
// Story 생성
POST /api/stories
{
  title: string,
  description?: string,
  center: [lon, lat],
  zoom: number,
  annotationIds: string[],
  imageIds?: string[]
}
→ { id, shortCode, url }

// Story 조회 (공개)
GET /api/s/:shortCode
→ { story, annotations, comments }

// Story Fork
POST /api/stories/:id/fork
→ { newStoryId, shortCode }
```

### Annotations API (확장)
```typescript
// 주석 수정 (공개 전환)
PATCH /api/annotations/:id
{
  title?: string,
  isPublic?: boolean,
  properties?: object
}

// 공개 주석 검색
GET /api/annotations/public?bbox=...&q=search
```

---

## 위험 요소 & 대응

| 위험 | 영향 | 대응 방안 |
|------|------|----------|
| 스팸/악용 댓글 | 커뮤니티 품질 저하 | Rate limiting, 신고 시스템, 기본 필터 |
| 저작권 문제 | 법적 리스크 | 면책 조항, 사용자 책임 명시 |
| 성능 저하 (댓글 폭증) | UX 악화 | 페이지네이션, 캐싱, 인덱스 최적화 |
| 복잡도 증가 | 개발 지연 | MVP 범위 철저히 관리, P0만 우선 |
| SQLite 한계 | 동시성 이슈 | 모니터링 후 PostgreSQL 마이그레이션 |

---

## 성공 지표 (KPI)

### Phase 1 완료 기준
- [ ] 댓글 작성/조회/삭제 기능 동작
- [ ] 주석 공개/비공개 전환 동작
- [ ] 주석에 제목 표시
- [ ] 프로필 페이지 기본 동작

### v2.0 최종 성공 기준
- [ ] Story 공유 링크 생성 및 열람
- [ ] 월간 공유 Story 100개 이상
- [ ] 평균 Story당 댓글 3개 이상
- [ ] 재방문율 (공유 링크 통해) 30% 이상

---

### 타임라인 요약

```
v1.0 완료
    │
    ├── v1.1 (버그/품질) ─────────── 1-2주
    │   └── #12, #19, #7, #24
    │
    ├── v1.2 (UI/UX) ────────────── 2-3주
    │   └── #4, #9, #13, #18, #35, #36, #37, #38
    │
    ├── v1.3 (기능 보완) ────────── 2-3주
    │   └── #6, #8, #14, #16, #17, #20, #26, #28, #30, #31
    │
    ├── v1.4 (인프라 확장) ──────── 2-3주
    │   └── #10, #33, #21, #22, #23, #27
    │
    ├── v2.0-alpha (Phase 1) ───── 4-6주
    │   └── 댓글, 공개 주석, 프로필
    │
    ├── v2.0-beta (Phase 2) ────── 3-4주
    │   └── Story 공유, Short URL
    │
    ├── v2.0-rc (Phase 3) ──────── 3-4주
    │   └── 알림, 피드, 검색
    │
    └── v2.0 (Phase 4) ─────────── 2-3주
        └── 최적화, 모바일, 접근성
        
총 예상: v1.x (8-11주) + v2.0 (12-17주) = 20-28주 (5-7개월)
```

---

## 다음 단계

1. **v1.0 안정화 완료** 후 v1.1 착수
2. **v1.1 구현 계획서** 작성 (docs/specs/plans/v1.1-implementation-plan.md)
3. **이슈 라벨링**: GitHub 이슈에 v1.1~v1.4 마일스톤 할당
4. **v2.0 상세 설계**: v1.4 완료 후 Phase 1 착수

---

*작성일: 2026-02-09*  
*업데이트: 2026-02-09 (v1.x 시리즈 추가, 오픈 이슈 28개 배정)*  
*참조: Oracle 아키텍처 컨설팅, 코드베이스 분석 기반*
