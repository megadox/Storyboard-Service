# Storyboard Service

Storyboard Maker로 만든 스토리·장면 이미지를 공개하는 개인 사이트 + 관리자 페이지.
Vercel Hobby(무료) + Supabase Free + 개인 도메인. 설계: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), 목업: [docs/mockup.html](docs/mockup.html)

## 구조

| 경로 | 내용 | 렌더링 |
|---|---|---|
| `/` | 홈: 대표 작품 + 장르 필터 목록 | 정적, 발행 시 재생성 |
| `/w/[slug]` | 작품: 표지·시놉시스·챕터별 장면 갤러리·등장인물 | 정적, 발행 시 재생성 |
| `/img/{hash}-{400,800,1600}.webp` | 비공개 Storage 이미지를 1년 immutable 캐시로 서빙 | CDN 캐시 |
| `/admin` | 작품 목록·순서·사용량 | 동적, 관리자만 |
| `/admin/w/[id]` | 번들 업로드·작품 정보·표지·공개 상태·발행·버전 되돌리기 | 동적, 관리자만 |
| `/api/cron/ping` | Supabase 일시정지 방지 (Vercel Cron 매일 03:00 UTC) | 동적 |

방문자 요청은 Supabase에 닿지 않는다. 이미지만 CDN 캐시 미스 때 한 번 Storage를 읽는다.

## 로컬 실행

```
npm install
npm run dev        # Supabase 미설정이면 샘플 작품으로 공개 페이지 미리보기
npm run verify     # 타입 검사 + 테스트 + 빌드
```

## 배포 절차

1. **Supabase** 새 프로젝트 → SQL Editor에서 `supabase/migrations/0001_init.sql`, `0002_grants.sql` 을 순서대로 실행
2. Authentication → Providers → Email: **Allow new users to sign up 끄기**
3. Authentication → Users → 관리자 이메일 초대(Invite) → SQL Editor에서
   `insert into public.admins (user_id) select id from auth.users where email = '관리자 이메일';`
4. Authentication → URL Configuration: Site URL `https://story.<도메인>`, Redirect URLs에 `https://story.<도메인>/admin/auth/callback`(로컬 테스트면 `http://localhost:3000/admin/auth/callback`도)
5. **Vercel** 이 저장소 Import → 환경변수(`.env.example` 참고) 입력 → 배포
   - `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` 은 서버 전용. `NEXT_PUBLIC_` 를 붙이지 말 것
6. Vercel → Domains → `story.<도메인>` 추가 → DNS(Cloudflare 등)에 CNAME `story` → `cname.vercel-dns.com` (Cloudflare면 프록시 끄기, DNS only)

## 작품 번들 형식 (`.sbpub.zip`)

로컬 Storyboard Maker 오른쪽 패널의 "웹 공개용 내보내기" 버튼이 만드는 파일(`/api/projects/:id/export-web`).

```
snapshot.json
images/ch1-s1.png ...
```

```json
{
  "format": "sbpub", "schemaVersion": 1,
  "work": { "title": "", "logline": "", "synopsis": "문단은 빈 줄로 구분", "genre": "", "lengthLabel": "", "mood": "", "tags": [] },
  "chapters": [{ "no": 1, "title": "", "summary": "", "scenes": [{ "no": 1, "title": "", "summary": "", "image": "images/ch1-s1.png" }] }],
  "characters": [{ "name": "", "role": "", "description": "", "image": null }]
}
```

스키마는 [src/lib/snapshot.ts](src/lib/snapshot.ts). 모르는 필드와 `raw_text`·`evidence`·`prompt` 같은 공개 금지 필드가 있으면 업로드를 거부한다.
업로드 시 브라우저가 이미지마다 SHA-256 해시를 만들고 400/800/1600px WebP로 변환해 Storage `works/img/`에 바로 올린다(같은 해시는 건너뜀).

## 무료 플랜 주의

- Vercel Hobby는 **비상업 개인 용도만** 허용. 광고·유료화 시 Pro 또는 Cloudflare Pages로.
- Supabase Free Storage 1GB. 관리자 목록 화면에 사용량 표시. 작품을 삭제해도 이미지 파일은 남는다(다른 작품과 공유될 수 있어서) — 필요하면 Storage에서 직접 정리.
