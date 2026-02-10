# 데이터베이스 스키마 (Database Schema)

> **버전**: 0.11.0  
> **위치**: `packages/server/src/db.ts`  
> **DBMS**: SQLite (Bun native)

## 개요

OSATI는 Bun 런타임의 네이티브 SQLite 바인딩을 사용합니다.
WAL(Write-Ahead Logging) 모드를 활성화하여 동시성 성능을 최적화했습니다.

## 데이터베이스 초기화

```typescript
import { Database } from 'bun:sqlite';

const DB_PATH = process.env.DB_PATH;
if (!DB_PATH) {
    throw new Error('DB_PATH environment variable is not defined.');
}
const db = new Database(DB_PATH);

// WAL 모드 활성화
db.query('PRAGMA journal_mode = WAL;').run();
```

### WAL 모드 장점

| 특성 | 설명 |
|------|------|
| 동시성 | 읽기와 쓰기 동시 수행 가능 |
| 성능 | 쓰기 성능 향상 |
| 안정성 | 충돌 시 데이터 손실 최소화 |
| 락 감소 | 읽기 작업이 쓰기를 블로킹하지 않음 |

## 스키마 다이어그램

```
┌──────────────────┐
│      users       │
├──────────────────┤
│ id (PK)          │◀──┐
│ email (UNIQUE)   │   │
│ password         │   │
│ name             │   │
│ country          │   │
│ language         │   │
│ provider         │   │
│ created_at       │   │
└──────────────────┘   │
         │             │
         │ 1:N         │ 1:N
         ▼             │
┌──────────────────┐   │   ┌──────────────────┐
│   collections    │   │   │      stars       │
├──────────────────┤   │   ├──────────────────┤
│ id (PK)          │   │   │ user_id (PK,FK)  │───┘
│ user_id (FK)     │───┘   │ image_id (PK,FK) │───┐
│ name             │       │ created_at       │   │
│ is_public        │       └──────────────────┘   │
│ created_at       │                               │
└──────────────────┘                               │
         │                                         │
         │ N:M                                     │
         ▼                                         │
┌──────────────────┐                               │
│ collection_items │                               │
├──────────────────┤                               │
│ collection_id(PK)│                               │
│ image_id (PK,FK) │───────────────────────────────┤
└──────────────────┘                               │
                                                   │
                    ┌──────────────────┐           │
                    │      images      │           │
                    ├──────────────────┤           │
                    │ id (PK)          │◀──────────┘
                    │ url (UNIQUE)     │
                    │ type             │
                    │ title            │
                    │ metadata (JSON)  │
                    │ thumbnail_url    │
                    │ added_by         │
                    │ series_id (TEXT) │
                    │ created_at       │
                    │ last_validated_at│
                    └──────────────────┘

┌──────────────────┐
│     api_keys     │  (v0.11)
├──────────────────┤
│ id (PK)          │
│ user_id (FK)     │───▶ users.id
│ key_hash (UNIQUE)│
│ prefix           │
│ name             │
│ status           │
│ created_at       │
│ last_used_at     │
└──────────────────┘
```

### 6. annotations (주석)

사용자가 지도 위에 그린 주석 및 라벨 정보를 저장합니다.

```sql
CREATE TABLE IF NOT EXISTS annotations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  geometry JSON NOT NULL,
  properties JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | 자동 증가 ID |
| `user_id` | TEXT | NOT NULL, FK | 다운로드한 사용자 ID |
| `image_id` | INTEGER | NOT NULL, FK | 다운로드한 이미지 ID |
| `downloaded_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | 다운로드 시각 |

### 8. api_keys (API 키) - v0.11

외부 시스템 연동을 위한 API 키를 관리합니다.

```sql
CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  key_hash TEXT UNIQUE NOT NULL,
  prefix TEXT NOT NULL,
  name TEXT,
  status TEXT CHECK(status IN ('active', 'revoked')) DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_used_at DATETIME,
  FOREIGN KEY(user_id) REFERENCES users(id)
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `id` | INTEGER | PK, AUTOINCREMENT | API 키 고유 ID |
| `user_id` | TEXT | NOT NULL, FK | 소유 사용자 ID |
| `key_hash` | TEXT | UNIQUE, NOT NULL | SHA-256 해시된 키 값 |
| `prefix` | TEXT | NOT NULL | 키 식별용 접두사 (예: `osati_abc123`) |
| `name` | TEXT | - | 사용자가 지정한 키 별명 |
| `status` | TEXT | CHECK IN ('active','revoked') | 키 상태 |
| `created_at` | DATETIME | DEFAULT ... | 생성 시각 |
| `last_used_at` | DATETIME | - | 마지막 사용 시각 |


## 테이블 상세

### 1. users (사용자)

사용자 계정 정보를 저장합니다.

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  password TEXT,
  name TEXT,
  country TEXT,
  language TEXT,
  provider TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `id` | TEXT | PRIMARY KEY | UUID 형식 |
| `email` | TEXT | UNIQUE | 사용자 이메일 |
| `password` | TEXT | - | Argon2id 해시 |
| `name` | TEXT | - | 표시 이름 |
| `country` | TEXT | - | 국가 코드 (ISO 3166-1) |
| `language` | TEXT | - | 언어 코드 (ISO 639-1) |
| `provider` | TEXT | - | 인증 제공자 (`local`, `google` 등) |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | 계정 생성 시각 |

### 2. images (이미지)

위성 이미지 메타데이터를 저장합니다.

```sql
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT UNIQUE NOT NULL,
  type TEXT CHECK(type IN ('cog', 'stac')) NOT NULL,
  title TEXT,
  metadata JSON,
  thumbnail_url TEXT,
  added_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_validated_at DATETIME
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | 자동 증가 ID |
| `url` | TEXT | UNIQUE, NOT NULL | 이미지 URL (COG 또는 STAC) |
| `type` | TEXT | CHECK(IN 'cog','stac') | 이미지 타입 |
| `title` | TEXT | - | 이미지 제목 |
| `metadata` | JSON | - | 추가 메타데이터 (geometry, bbox 등) |
| `thumbnail_url` | TEXT | - | 썸네일 URL |
| `added_by` | TEXT | - | 추가한 사용자/시스템 ID |
| `series_id` | TEXT | - | 시계열 그룹화 ID (MGRS/WRS 기반) |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | 레코드 생성 시각 |
| `last_validated_at` | DATETIME | - | 마지막 URL 유효성 검증 시각 |

#### metadata JSON 구조

크롤러가 수집하는 Sentinel-2 이미지의 경우:

```json
{
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[lng, lat], ...]]
  },
  "bbox": [minLng, minLat, maxLng, maxLat],
  "datetime": "2025-02-07T10:30:00Z",
  "platform": "sentinel-2a",
  "instruments": ["msi"]
}
```

### 3. collections (컬렉션)

사용자가 생성한 이미지 컬렉션을 저장합니다.

```sql
CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  is_public BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | 컬렉션 ID |
| `user_id` | TEXT | NOT NULL, FK | 소유자 사용자 ID |
| `name` | TEXT | NOT NULL | 컬렉션 이름 |
| `is_public` | BOOLEAN | DEFAULT 0 | 공개 여부 |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | 생성 시각 |

### 4. collection_items (컬렉션 아이템)

컬렉션과 이미지의 다대다 관계를 관리합니다.

```sql
CREATE TABLE IF NOT EXISTS collection_items (
  collection_id INTEGER,
  image_id INTEGER,
  PRIMARY KEY (collection_id, image_id),
  FOREIGN KEY(collection_id) REFERENCES collections(id),
  FOREIGN KEY(image_id) REFERENCES images(id)
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `collection_id` | INTEGER | PK, FK | 컬렉션 ID |
| `image_id` | INTEGER | PK, FK | 이미지 ID |

### 5. stars (즐겨찾기)

사용자의 이미지 즐겨찾기를 관리합니다.

```sql
CREATE TABLE IF NOT EXISTS stars (
  user_id TEXT,
  image_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, image_id),
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(image_id) REFERENCES images(id)
)
```

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| `user_id` | TEXT | PK, FK | 사용자 ID |
| `image_id` | INTEGER | PK, FK | 이미지 ID |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | 즐겨찾기 추가 시각 |

## 인덱스 (현재 & 권장)

### 현재 자동 생성 인덱스

- `users.id` (PRIMARY KEY)
- `users.email` (UNIQUE)
- `images.id` (PRIMARY KEY)
- `images.url` (UNIQUE)
- `collections.id` (PRIMARY KEY)
- 복합 키 인덱스들

### 권장 추가 인덱스

```sql
-- 컬렉션 조회 성능 향상
CREATE INDEX idx_collections_user_id ON collections(user_id);

-- 이미지 타입별 조회
CREATE INDEX idx_images_type ON images(type);

-- 최근 추가 이미지 조회
CREATE INDEX idx_images_created_at ON images(created_at DESC);

-- 즐겨찾기 조회
CREATE INDEX idx_stars_user_id ON stars(user_id);
```

## 데이터베이스 사용 예시

### 연결 및 쿼리

```typescript
import { DB } from './db';

// SELECT
const user = DB.query('SELECT * FROM users WHERE email = ?').get(email);

// INSERT
DB.run(
  'INSERT INTO users (id, email, password) VALUES (?, ?, ?)',
  [id, email, hashedPassword]
);

// UPDATE
DB.run(
  'UPDATE images SET last_validated_at = ? WHERE id = ?',
  [new Date().toISOString(), imageId]
);

// DELETE
DB.run('DELETE FROM stars WHERE user_id = ? AND image_id = ?', [userId, imageId]);
```

### 트랜잭션 (권장 패턴)

```typescript
const transaction = db.transaction(() => {
  DB.run('INSERT INTO collections ...', [...]);
  DB.run('INSERT INTO collection_items ...', [...]);
});

transaction(); // 원자적 실행
```

## 환경 변수

| 변수명 | 필수 | 기본값 | 설명 |
|--------|------|--------|------|
| `DB_PATH` | **필수** | - | SQLite 데이터베이스 파일 경로 (미지정 시 서버 실행 불가) |

## 마이그레이션

현재 OSATI는 자동 스키마 마이그레이션을 사용합니다.
`CREATE TABLE IF NOT EXISTS`를 통해 테이블이 없으면 자동 생성됩니다.

### 향후 마이그레이션 도구 도입 권장

프로덕션 환경에서는 다음 도구 도입을 권장합니다:
- Drizzle ORM
- Prisma
- Kysely

## 백업 및 복구

### 백업

```bash
# 데이터베이스 파일 복사 (WAL 모드에서는 모든 파일 필요)
cp osati.db osati.db-backup
cp osati.db-wal osati.db-backup-wal  # WAL 파일이 있는 경우
cp osati.db-shm osati.db-backup-shm  # SHM 파일이 있는 경우
```

### 온라인 백업 (권장)

```typescript
import { Database } from 'bun:sqlite';

const db = new Database(process.env.DB_PATH!);
await db.backup('backup.db');
```

## 성능 최적화 팁

1. **WAL 모드 유지**: 동시성 향상
2. **VACUUM 정기 실행**: 공간 회수
   ```sql
   VACUUM;
   ```
3. **ANALYZE 실행**: 쿼리 플래너 최적화
   ```sql
   ANALYZE;
   ```
4. **페이지 크기 조정** (필요시):
   ```sql
   PRAGMA page_size = 4096;
   ```
