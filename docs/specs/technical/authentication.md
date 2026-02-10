# 인증 시스템 (Authentication System)

> **버전**: 0.11.0  
> **위치**: `packages/server/src/auth.ts`, `packages/server/src/api_keys.ts`  
> **의존성**: `@elysiajs/jwt`, `bun:crypto`, `elysia-rate-limit`

## 개요

OSATI의 인증 시스템은 두 가지 인증 방식을 지원합니다:

1. **JWT (JSON Web Token)**: 웹 클라이언트용 Stateless 인증
2. **API Key**: 외부 시스템/스크립트용 서버-대-서버 인증 (v0.11 추가)

ElysiaJS 프레임워크와 Bun 런타임의 내장 암호화 기능을 활용하여 안전하고 효율적인 인증을 제공합니다.

## 아키텍처

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Client    │────▶│   Server    │────▶│   SQLite    │
│  (React)    │◀────│  (Elysia)   │◀────│ users/keys  │
└─────────────┘     └─────────────┘     └─────────────┘
       │                    │
       │  JWT Token         │  Password Hash / Key Hash
       ▼                    ▼
┌─────────────┐     ┌─────────────┐
│ localStorage│     │ Bun.password│
└─────────────┘     │ SHA-256     │
                    └─────────────┘

┌─────────────┐     ┌─────────────┐
│ External    │────▶│   Server    │  X-API-KEY Header
│ Scripts     │◀────│  (Elysia)   │  
└─────────────┘     └─────────────┘
```

## API 엔드포인트

### 1. 회원가입 (Register)

**엔드포인트**: `POST /auth/register`

**요청 본문**:
```typescript
{
  email: string;     // 이메일 주소 (unique)
  password: string;  // 비밀번호 (평문 - 서버에서 해싱)
  name: string;      // 사용자 이름
  country: string;   // 국가 코드 (예: "KR", "US")
  language: string;  // 언어 코드 (예: "ko", "en")
}
```

**응답**:
```typescript
// 성공 (200)
{
  token: string;  // JWT 토큰
  user: {
    id: string;
    email: string;
    name: string;
    country: string;
    language: string;
  }
}

// 실패 - 이메일 중복 (400)
{
  error: "User already exists"
}
```

**처리 흐름**:
1. 이메일 중복 검사 (`SELECT * FROM users WHERE email = ?`)
2. 비밀번호 해싱 (`Bun.password.hash()`)
3. UUID 생성 (`crypto.randomUUID()`)
4. 사용자 레코드 생성
5. JWT 토큰 발급

### 2. 로그인 (Login)

**엔드포인트**: `POST /auth/login`

**요청 본문**:
```typescript
{
  email: string;
  password: string;
}
```

**응답**:
```typescript
// 성공 (200)
{
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
  }
}

// 실패 - 인증 오류 (401)
{
  error: "Invalid credentials"
}
```

**처리 흐름**:
1. 이메일로 사용자 조회
2. 비밀번호 검증 (`Bun.password.verify()`)
3. JWT 토큰 발급

### 3. 현재 사용자 조회 (Me)

**엔드포인트**: `GET /auth/me`

**헤더**:
```
Authorization: Bearer <jwt_token>
```

**응답**:
```typescript
// 성공 (200)
{
  user: {
    id: string;
    email: string;
    name: string;
    // JWT 페이로드 전체
  }
}

// 실패 - 인증 필요 (401)
{
  error: "Unauthorized"
}

// 실패 - 토큰 무효 (401)
{
  error: "Invalid token"
}
```

## 비밀번호 보안

### 해싱 알고리즘

Bun의 내장 `password` 모듈을 사용합니다. 기본적으로 **Argon2id** 알고리즘이 적용되며,
이는 현재 가장 안전한 비밀번호 해싱 알고리즘 중 하나입니다.

```typescript
// 해싱
const hashedPassword = await Bun.password.hash(password);

// 검증
const isMatch = await Bun.password.verify(password, hashedPassword);
```

### 보안 특성

| 특성 | 설명 |
|------|------|
| 알고리즘 | Argon2id (memory-hard, GPU/ASIC 저항성) |
| Salt | 자동 생성 및 해시에 포함 |
| 시간 비용 | 기본값 (조정 가능) |
| 메모리 비용 | 기본값 (조정 가능) |

## JWT 토큰

### 설정

```typescript
jwt({
  name: 'jwt',
  secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
})
```

> **주의**: 프로덕션 환경에서는 반드시 `JWT_SECRET` 환경 변수를 설정해야 합니다.

### 토큰 페이로드

```typescript
// 회원가입 시
{
  id: string;
  email: string;
  name: string;
  country: string;
  language: string;
}

// 로그인 시
{
  id: string;
  email: string;
  name: string;
}
```

### 토큰 검증

```typescript
const authHeader = headers['authorization'];
if (!authHeader?.startsWith('Bearer ')) {
  // 401 Unauthorized
}

const token = authHeader.slice(7);  // "Bearer " 제거
const payload = await jwt.verify(token);

if (!payload) {
  // 401 Invalid token
}
```

### 쿼리 파라미터 인증 (v0.9 도입)

GeoTIFF 다운로드와 같이 HTTP 헤더를 보낼 수 없는 상황을 위해 URL 쿼리 파라미터를 통한 인증을 지원합니다:

```typescript
// GET /images/:id/download?token=...
const token = query.token;
const payload = await jwt.verify(token);
```

## API Key 인증 (v0.11)

외부 스크립트 및 자동화 도구를 위한 API Key 인증 시스템입니다.

### 키 형식

```
osati_live_[prefix]_[secret]
예: osati_live_abc123_xyzSecret456...
```

- `prefix`: 키 식별용 (DB에 평문 저장)
- `secret`: 실제 인증값 (DB에 SHA-256 해시로 저장)

### API 엔드포인트

#### 키 생성

**엔드포인트**: `POST /api-keys`

**헤더**:
```
Authorization: Bearer <jwt_token>
```

**요청 본문**:
```typescript
{
  name?: string;  // 키 별명 (선택)
}
```

**응답**:
```typescript
// 성공 (201)
{
  id: number;
  prefix: string;
  secret: string;  // ⚠️ 최초 1회만 반환!
  name: string | null;
}
```

> **보안 주의**: `secret` 값은 생성 시 단 1회만 반환됩니다. 이후에는 조회할 수 없으므로 사용자가 안전하게 보관해야 합니다.

#### 키 목록 조회

**엔드포인트**: `GET /api-keys`

**응답**:
```typescript
[
  {
    id: number;
    prefix: string;
    name: string | null;
    status: "active" | "revoked";
    created_at: string;
    last_used_at: string | null;
  }
]
```

#### 키 폐기

**엔드포인트**: `DELETE /api-keys/:id`

**응답**: `204 No Content`

### 키 검증 흐름

```typescript
// 1. X-API-KEY 헤더에서 키 추출
const apiKey = headers['x-api-key'];

// 2. 형식 파싱
const [prefix, secret] = parseApiKey(apiKey);

// 3. prefix로 DB 조회
const keyRecord = DB.query('SELECT * FROM api_keys WHERE prefix = ?').get(prefix);

// 4. secret 해시 비교
const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
if (hashToHex(hash) !== keyRecord.key_hash) {
  return new Response('Unauthorized', { status: 401 });
}

// 5. 상태 확인
if (keyRecord.status !== 'active') {
  return new Response('API Key revoked', { status: 401 });
}

// 6. 마지막 사용 시각 업데이트
DB.run('UPDATE api_keys SET last_used_at = ? WHERE id = ?', [now, keyRecord.id]);
```

### 사용 예시

```bash
# API Key를 이용한 이미지 검색
curl -H "X-API-KEY: osati_live_abc123_yourSecretHere" \
     "http://localhost:3000/images?point=127.0,37.5"
```

```python
import requests

headers = {"X-API-KEY": "osati_live_abc123_yourSecretHere"}
response = requests.get("http://localhost:3000/images", headers=headers)
```

## Rate Limiting (v0.11)

`elysia-rate-limit` 플러그인을 사용하여 API 호출 제한을 구현합니다.

### 기본 설정

```typescript
import { rateLimit } from 'elysia-rate-limit';

app.use(rateLimit({
  max: 100,           // 최대 요청 수
  duration: 60000,    // 시간 창 (1분)
}));
```

### 제한 초과 응답

```
HTTP/1.1 429 Too Many Requests
Retry-After: 30
```

## 클라이언트 통합

### AuthContext (React)

클라이언트는 `AuthContext`를 통해 인증 상태를 관리합니다:

```typescript
// packages/client/src/context/AuthContext.tsx

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
}
```

### 토큰 저장

토큰은 `localStorage`에 저장됩니다:

```typescript
localStorage.setItem('token', token);
localStorage.setItem('user', JSON.stringify(user));
```

### API 요청 시 토큰 사용

```typescript
fetch('/api/protected-resource', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## 보안 고려사항

### 현재 구현된 보안 기능

- [x] 비밀번호 해싱 (Argon2id)
- [x] JWT 토큰 기반 인증
- [x] 토큰 유효성 검증
- [x] 이메일 중복 방지
- [x] API Key 해시 저장 (SHA-256) - v0.11
- [x] Rate Limiting (분당 100회) - v0.11
- [x] API Key 폐기 기능 - v0.11

### 향후 보안 강화 권장사항

- [ ] JWT 만료 시간 설정 (`exp` claim)
- [ ] Refresh Token 구현
- [ ] HTTPS 강제
- [ ] CSRF 보호
- [ ] 비밀번호 복잡도 검증
- [ ] 이메일 인증
- [ ] 2FA (Two-Factor Authentication)

## 코드 예시

### 전체 인증 모듈 구조

```typescript
// packages/server/src/auth.ts

import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';
import { randomUUID } from 'crypto';

export const auth = new Elysia()
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .group('/auth', app => app
    .post('/register', ...)
    .post('/login', ...)
    .get('/me', ...)
  );
```

## 환경 변수

| 변수명 | 필수 | 기본값 | 설명 |
|--------|------|--------|------|
| `JWT_SECRET` | 프로덕션 필수 | `dev_secret_do_not_use_in_prod` | JWT 서명 시크릿 |
| `DB_PATH` | **필수** | - | SQLite 데이터베이스 경로 (미지정 시 서버 실행 불가) |

## 테스트 방법

```bash
# 회원가입
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret123","name":"Test User","country":"KR","language":"ko"}'

# 로그인
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret123"}'

# 현재 사용자 조회
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer <your_jwt_token>"
```
