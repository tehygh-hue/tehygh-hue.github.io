# Cloudflare Pages 배포 가이드 (Phase 6-1)

GitHub Pages(`https://tehygh-hue.github.io/kpop-fortune/`)는 **미리보기 환경**으로 유지하고,
정식 트래픽은 Cloudflare Pages + Worker 로 옮깁니다.

---

## 1. Pages 프로젝트 만들기

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git**
2. 저장소 `tehygh-hue/tehygh-hue.github.io` 선택, 브랜치 `main`
3. 빌드 설정
   - **Framework preset**: `None`
   - **Build command**: *(비움)* — 정적 파일 그대로 배포
   - **Build output directory**: `kpop-fortune`
4. Deploy → `https://<project>.pages.dev` 에서 사이트 확인

> `kpop-fortune/` 이 배포 루트가 되므로 사이트 경로는 `/`(루트)입니다.
> GitHub Pages 의 `/kpop-fortune/` 하위 경로와 달라지기 때문에 모든 링크는 **상대경로**로 유지합니다.
> (점검: `grep -rn '"/assets\|src="/' kpop-fortune --include=*.html` → 결과 0건)

## 2. 캐시 · 리다이렉트 설정 파일

`kpop-fortune/_headers`, `kpop-fortune/_redirects` 가 함께 배포됩니다.

- `_headers`: `/assets/*` 1년 immutable, `/data/*` 5분, HTML no-cache
- `_redirects`: `/kpop-fortune/*` → `/:splat` 301 (예전 github.io 링크·검색 결과 유도)

## 3. 커스텀 도메인

Pages → **Custom domains → Set up a domain** → 예: `kstar.example.com`
DNS 는 Cloudflare 가 자동 생성(프록시 켜짐). 인증서는 자동 발급됩니다.

도메인이 정해지면 `data/config.json` 의 `siteUrl` 을 새 주소로 바꿉니다.
(공유 카드·초대 링크·이미지 절대주소가 이 값을 씁니다.)
`canonical`/`og:url` 은 각 HTML 에 하드코딩되어 있으므로, 도메인 확정 후 일괄 치환하세요.

```bash
cd kpop-fortune
grep -rl "tehygh-hue.github.io/kpop-fortune" *.html | xargs sed -i '' 's#https://tehygh-hue.github.io/kpop-fortune#https://kstar.example.com#g'
python3 tools/bump_version.py
```

## 4. Worker(KV) 배포

```bash
cd kpop-fortune/worker
npm i -g wrangler        # 또는 npx wrangler
npx wrangler login
npx wrangler kv namespace create KPF_KV
#   → 출력된 id 를 wrangler.toml 의 KV id / preview_id 에 붙여넣기

python3 ../tools/pin_hash.py <새PIN>          # 64자 hex
npx wrangler secret put ADMIN_PIN_HASH        # 위 해시
npx wrangler secret put AUTH_SECRET           # openssl rand -hex 32
npx wrangler secret put TOKEN_SECRET          # openssl rand -hex 32
npx wrangler secret put PAYMENT_WEBHOOK_SECRET

npx wrangler deploy
```

배포되면 `https://kstar-saju-api.<account>.workers.dev` 주소가 나옵니다.

### CORS

`wrangler.toml` 의 `ALLOWED_ORIGINS` 에 배포 도메인을 넣습니다.
(기본값: github.io 미리보기 + 로컬 8811)

## 5. 사이트를 remote 어댑터로 전환

`data/config.json`:

```json
"apiBase": "https://kstar-saju-api.<account>.workers.dev"
```

- `api.js` 가 로드 시 `apiBase` 를 확인해 **remote 어댑터**로 전환합니다.
- 네트워크·Worker 오류 시 각 호출은 **static 어댑터로 폴백**하므로 사이트는 계속 동작합니다.
- `apiBase` 가 비어 있으면 지금과 똑같이 완전 정적 모드입니다.

## 6. 관리자 편집 반영 경로

| 단계 | 저장 위치 | 반영 방법 |
| --- | --- | --- |
| Phase 0~5 (현재) | 브라우저 localStorage | 관리자 → overrides.json 내보내기 → `data/overrides.json` 커밋 |
| Phase 6 (Worker 연결) | KV `overrides` | `PUT /admin/overrides` (2시간 토큰) → `GET /config` 로 모든 방문자에 적용 |

`GET /config` 의 응답을 `data.js` 가 우선 사용하도록 확장하려면 `load()` 에서
`KPF.api.remote().config()` 결과의 `overrides` 를 `applyFileOverrides` 에 넘기면 됩니다.
(현재는 파일 기반 overrides 를 그대로 사용하며, Worker 는 병행 운영용으로 준비되어 있습니다.)

## 7. 배포 후 점검 체크리스트

- [ ] `/` , `/fortune.html`, `/tarot.html`, `/dex.html`, `/newyear.html?previewDate=2026-12-28` 200 응답
- [ ] `google3e241f57222058f0.html` 그대로 접근 가능(삭제·수정 금지)
- [ ] DevTools 콘솔 에러 0건 (`window.__kpfErr` 비어 있음)
- [ ] 360px 모바일에서 하단 내비 6개 항목 레이아웃 정상
- [ ] `?lang=ja`, `?lang=ar` 전환 시 레이아웃·방향 정상, 언어 드롭다운에 11개 언어 표시
- [ ] 서비스 워커 등록됨(Application → Service Workers), 비행기 모드에서 홈이 뜨고 오늘 카드 표시
- [ ] `?v=` 가 배포마다 갱신됨(`python3 tools/bump_version.py`)
- [ ] 공개 소스에 PIN 평문 0건
