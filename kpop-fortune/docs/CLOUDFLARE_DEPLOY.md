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

### wrangler 없이 API로 배포 (Node 없는 환경)

Wrangler 는 Node 가 필요합니다. Node 가 없을 때는 대시보드에서 만든 API 토큰
(`Workers Scripts:Edit` + `Workers KV Storage:Edit`)으로 REST API 를 직접 호출합니다.
계정 ID 는 대시보드 URL `dash.cloudflare.com/<account_id>/...` 에서 확인합니다.

```bash
A=<account_id>; S=kstar-saju-api
# 1) KV 네임스페이스 → 돌아온 id 를 wrangler.toml 과 deploy-metadata.json 에 넣습니다
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$A/storage/kv/namespaces" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' \
  --data '{"title":"KPF_KV"}'
# 2) workers.dev 서브도메인(최초 1회)
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$A/workers/subdomain" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' \
  --data '{"subdomain":"kstar-saju"}'
# 3) 스크립트 업로드 (worker/ 에서)
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/$S" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -F 'metadata=@deploy-metadata.json;type=application/json' \
  -F 'index.js=@src/index.js;type=application/javascript+module'
# 4) 시크릿 (값은 파이프로만 — 화면에 출력하지 않음)
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/$S/secrets" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' \
  --data "{\"name\":\"AUTH_SECRET\",\"text\":\"$AUTH_SECRET\",\"type\":\"secret_text\"}"
# 5) workers.dev 라우트 켜기 (API 업로드는 기본 false)
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/$S/subdomain" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' \
  --data '{"enabled":true,"previews_enabled":false}'
```

`deploy-metadata.json` 은 스크립트와 함께 올라가는 바인딩 정의(KV id, `ALLOWED_ORIGINS`)입니다.
**wrangler.toml 을 고치면 이 파일도 같이 고쳐야 합니다.**

### CORS

`wrangler.toml` 의 `ALLOWED_ORIGINS` 에 배포 도메인을 넣습니다.
현재 값: `https://tehygh-hue.github.io,http://127.0.0.1:8811,http://localhost:8811,https://kstar-saju.dynv6.net`
(GitHub Pages 미리보기 + 로컬 개발 + 커스텀 무료 도메인)

목록에 없는 Origin 으로 온 요청에는 첫 번째 허용 Origin(`https://tehygh-hue.github.io`)이 돌아가므로
브라우저가 응답을 막습니다. 도메인을 추가·삭제하면 위 값과 `deploy-metadata.json` 을 함께 고칩니다.

#### CORS만 바꿀 때 (스크립트 재업로드 없이, secret 보존)

`PATCH /workers/scripts/<이름>/settings` 는 **bindings 목록을 통째로 교체**합니다.
`secret_text` 바인딩은 값(`text`)을 빼고 이름·타입만 보내면 기존 값이 그대로 유지됩니다
(wrangler 의 `secret:bulk` 도 같은 방식). KV 바인딩은 id까지 그대로 적습니다.

```bash
A=<account_id>; S=kstar-saju-api
cat > /tmp/settings.json <<'JSON'
{
  "bindings": [
    { "type": "secret_text", "name": "ADMIN_PIN_HASH" },
    { "type": "plain_text", "name": "ALLOWED_ORIGINS", "text": "https://tehygh-hue.github.io,http://127.0.0.1:8811,http://localhost:8811,https://kstar-saju.dynv6.net" },
    { "type": "secret_text", "name": "AUTH_SECRET" },
    { "type": "kv_namespace", "name": "KV", "namespace_id": "1793fe7e86e447228f7830643ebf1cae" },
    { "type": "secret_text", "name": "PAYMENT_WEBHOOK_SECRET" },
    { "type": "secret_text", "name": "TOKEN_SECRET" }
  ],
  "compatibility_date": "2026-12-01"
}
JSON
curl -X PATCH "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/$S/settings" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -F 'settings=@/tmp/settings.json;type=application/json'
```

검증:

```bash
curl -s -o /dev/null -D - https://kstar-saju-api.kstar-saju.workers.dev/health -H 'Origin: https://kstar-saju.dynv6.net' | grep -i access-control-allow-origin
# → access-control-allow-origin: https://kstar-saju.dynv6.net
```

`ADMIN_PIN_HASH` 값은 vault 에 없으므로, CORS 변경 뒤 `/admin/login` 에 아무 PIN 이나 보내
`401 mismatch`(정상) 인지 `503 not_configured`(값 소실) 인지로 확인합니다.
`AUTH_SECRET`·`TOKEN_SECRET`·`PAYMENT_WEBHOOK_SECRET` 값은 vault 에 있으니 문제가 생기면 그 값으로 다시 넣습니다.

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

## 8. 유저 계정 · 상태 동기화 (Phase 7)

정적 MVP의 localStorage 계정을 서버 계정으로 옮긴 구현입니다. 로그인 없이 쓰는 방문자는
지금처럼 localStorage만 사용하고 **서버로 아무것도 보내지 않습니다**.

| 엔드포인트 | 설명 |
| --- | --- |
| `POST /auth/register` | `{email, password, name, birth, consent}` → `{token, user}` (PBKDF2-SHA256 20,000회, 랜덤 salt) |
| `POST /auth/login` | `{email, password}` → `{token, user, state, rev}` (실패 10회/15분 잠금) |
| `GET /auth/me` | Bearer → `{user, state, rev}` — 새 기기에서 로그인할 때 복원용 |
| `POST /auth/logout` | Bearer → `{ok}` (클라이언트 토큰 폐기, `allDevices:true`면 기존 토큰 일괄 무효) |
| `DELETE /auth/account` | Bearer → 계정·저장 상태 삭제 (앱의 "전체 데이터 삭제") |
| `GET /user/state` | Bearer → `{state, rev}` |
| `PUT /user/state` | Bearer `{state, baseRev, profile}` → `{rev}` / `409 {state, rev}` (다른 기기가 먼저 저장) |

- KV 키: `acct:<email>`(계정, 비밀번호 해시만) · `state:<uid>`(uid = sha256('kpf|'+email)[0:32], 별·출석·도감·권한·기록 스냅샷 256KB 이하)
- 토큰: `AUTH_SECRET` HMAC-SHA256 서명 `{role:'user', sub, email, tv, exp}` 30일. 관리자 토큰은 `role:'admin'`으로 구분합니다.
- 프론트: `assets/js/core/sync.js` 가 로그인 직후 **게스트 진행분 → 계정** 이전, 서버 상태와 **병합**(별·스트릭·도감은 큰 값/합집합, 기기 설정은 로컬 우선), 이후 `store.save()` 마다 2.5초 디바운스로 자동 저장합니다. 충돌(409)이면 서버 상태를 병합해 한 번 더 올립니다.
- 병합 규칙 회귀 테스트: `python3 tools/test_sync.py`
- `worker/src/index.js` 를 고치면 위 "wrangler 없이 API로 배포" 절차로 재배포하고, `curl https://<worker>/health` 가 `userAuth:1, stateSync:1` 을 돌려주는지 확인하세요.
