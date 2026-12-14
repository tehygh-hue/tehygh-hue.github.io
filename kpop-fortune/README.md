# K-STAR 사주 — K-POP 아이돌 궁합 & AI 운세 (v3 · Phase 0~6)

`https://tehygh-hue.github.io/kpop-fortune/` 에 배포된 정적(Static) 웹 앱입니다.
GitHub Pages 위에서 서버 없이 동작하며, 사주·궁합 계산과 저장은 모두 브라우저에서 이루어집니다.

> 2026-12-08 진단·개발 보고서(11-6~11-9) 반영판입니다.

## 구조

```
index.html        홈 (일진 · 출석 스트릭 · 진입 카드 9종 · 추천 · 운세 미리보기)
idols.html        아이돌 검색 (그룹 가로 스크롤 칩 + 그룹 찾기 모달, 25개 이상 그룹 대응, 60명씩 더 보기)
match.html        오늘의 궁합 (점수 v2 · 특별한 날 배지 · 9:16 카드 · 상세 잠금)
fortune.html      오늘의 운세 (일진 × 일간, 행운 2시간 단위 시진)
saju.html         정통 사주 리포트 (사주팔자·십신·용신·신살·대운·연애/재물/직장/결혼/인연운)
tarot.html        타로 (7 테마, 1일 1장 무료, 추가는 별/리워드 광고, 아이돌 반영 해석)
favorites.html    MY (즐겨찾기·출석·별·권한·성장 기능 진입)
premium.html      상품·30일 이용권(검로드)·별로 열람·후원·별 포인트
auth.html         가입/로그인 (약관·개인정보 동의) · 내 정보 · 동의 이력
friends.html      친구 초대 3인 궁합
ranking.html      팬덤 랭킹 대항전
calendar.html     최애 기념일 D-Day
terms.html        이용약관 (청약철회·환불 규정)
privacy.html      개인정보처리방침

data/idols.json   아이돌 데이터 (그룹 67 · 멤버 357 · imageUrl · mbti/mbtiSource)
data/tarot.json   타로 데이터 (카드 78 · 스프레드 12 · 덱 크레딧)
data/messages/    언어별 메시지 팩 — {lang}/tarot.json (카드·스프레드·UI·키워드 번역)
assets/css/app.css 디자인 시스템 ("다시, 우리" 톤: 종이/미드나잇·골드·Hahmlet 세리프, 라이트/다크 자동)
assets/tarot/neon-v1  타로 78장(RWS 1909 원본) + back.webp (600×1000 WebP · 썸네일 240×400 · CREDITS.json)
assets/js/core/   astro.js · saju.js(엔진 v2) · store.js · data.js · ui.js · user.js · i18n.js · api.js
assets/js/pages/  화면별 스크립트
```

> **개발용 파일은 배포하지 않습니다 (2026-12-14).**
> 애드센스 심사에서 "준비 중/콘텐츠 없는 화면"으로 잡히던 개발·관리용 페이지를 정리했습니다.
> `admin.html`(관리자 편집 화면)과 `tools/*.html`(엔진·시드 테스트, 메시지 커버리지 리포트)은 저장소에서 제거했고,
> 빌드 스크립트 `tools/`와 내부 문서 `docs/`는 `.gitignore`로 저장소 추적에서 빼서 GitHub Pages·dynv6 배포본에 포함되지 않습니다(로컬 작업용으로만 유지).
> 관리자 화면을 되살리려면 이 정리 직전 커밋에서 꺼내면 됩니다: `git show 975a6c2:kpop-fortune/admin.html`.

```
tools/            (로컬 전용, 배포 제외) build_pages.py · build_defaults.py · patch_idols.py · fetch_images.py · fix_images.py · run_tests.py
                  fetch_major_rws.py(RWS 원본 수집) · build_tarot_i18n.py(번역 팩 빌드) · patch_mbti.py · qa_smoke.py
```

## Phase 7 디자인·번역·타로 아트·MBTI (2026-12-09)

### 디자인 시스템 이식
- `https://dasiuri.github.io/ticket-monitor/` ("다시, 우리")의 토큰을 그대로 옮겼습니다: `--paper/--surface/--ink` 3단, 골드 `#A0773E`(라이트)/`#D9B78C`(다크), 로즈 `#AF6773`, 버튼 그라데이션, 18px 라운드, 얇은 골드 라인, 그레인 + 별가루 오버레이.
- 라이트/다크는 `prefers-color-scheme`로 자동 전환하고, `<meta name="theme-color">`도 두 모드로 나눴습니다.
- 제목은 Hahmlet 세리프, 라벨·숫자는 모노 계열, 본문은 Pretendard/system-ui. 17개 페이지·모바일 360px·RTL(ar) 레이아웃 유지.

### 번역
- `i18n/{lang}.json` 11개 언어 **205키 / 205키 100%** (`tools/check_i18n.py` 미번역 0건). 신규 45키(도감·미션·스트릭·신년·친구·테마·광고) + 푸터·법적 고지 11키 + 운세 요약 문장 4키 추가.
- 타로 번역 팩 `data/messages/{lang}/tarot.json` = 11개 언어 × (카드 22장 이름·정/역·조언 + 스프레드 12개 이름·설명·포지션·인트로·클로징 + UI 라벨 53개 + 키워드 사전 215개). `tools/build_tarot_i18n.py`로 빌드, `data/messages/index.json` 자동 갱신.
- `message-engine.js`에 `spreadText() · ui() · kw() · elem()`를 추가해 타로 화면 전체가 언어팩을 사용합니다.
- 운세 문장 영어 팩 `data/messages/en/fortune.json`(684문장) 신설 — `tools/build_fortune_i18n.py`가 ko CSV의 id 구조를 유지한 채 영어로 채웁니다(첫 절 60 + 둘째 절 48 조합으로 480문장 생성). 비한국어 사용자는 en → ko 순으로 폴백하므로 더 이상 한국어 운세 문장이 노출되지 않습니다.
- 운세 화면의 날짜는 `Intl.DateTimeFormat`, 오행 이름은 `elem()` 사전으로 표시합니다.

### 타로 아트
- 타로 78장 전부를 **Rider-Waite-Smith(1909) 퍼블릭 도메인 원본**(Wikimedia Commons)으로 통일했습니다. 마이너 56장은 `Cups01.jpg` 계열, 메이저 22장은 `RWS_Tarot_00_Fool.jpg`~`RWS_Tarot_21_World.jpg`를 `tools/fetch_major_rws.py`로 받아 600×1000 WebP + 240×400 썸네일(마이너와 같은 10px/4px 검정 인셋)로 변환합니다. 출처·라이선스는 `assets/tarot/neon-v1/CREDITS.json`, 화면 크레딧은 `data/tarot.json`의 `decks[].credit`.
- `sw.js` 캐시 버전 `kpf-v18` / `kpf-tarot-v4`로 갱신.

### 아이돌 MBTI
- 공개 프로필(Kprofiles·kpopping·tanjoubi.today·공식 인터뷰) 교차 확인값만 반영: MBTI 보유 **74 → 186명 (52%)**, `mbtiSource` 함께 저장. 미확인 인원은 추측하지 않고 비워 둠.
- `tools/patch_mbti.py`로 배치 반영 후 `tools/build_defaults.py`로 폴백 JS 동기화.

### 검증
```
python3 tools/check_i18n.py                 # 11개 언어 미번역 0
python3 tools/build_tarot_i18n.py           # 카드22·스프레드12·UI·키워드 누락 0
python3 tools/qa_smoke.py                   # 49개 체크 통과 · 콘솔 에러 0 · 타로 23장 HTTP 200/렌더 확인
```

## Phase 0~2 고도화 (2026-12-08)

### Phase 0 — 보안·기반
- **관리자 PIN 평문 제거**: `store.js`의 `ADMIN_PIN` 삭제. `data/config.json`의 `adminPinHash`(SHA-256 hex)와 `crypto.subtle.digest` 비교. 8회 연속 실패 시 10분 잠금, 2시간 후 재잠금. 해시가 비어 있으면 잠금 해제 불가.
  - 해시 만들기: `python3 tools/pin_hash.py 1234` → 나온 값을 `data/config.json`의 `adminPinHash`에 넣고 커밋(코드·문서에는 PIN을 적지 않습니다).
  - 관리자 화면은 **편집 + overrides.json 내보내기 도구**로 한정되며, 실제 반영은 파일 커밋으로만 이뤄집니다(Phase 6에서 Worker 인증으로 교체 예정).
- **overrides.json**: `data/overrides.json`을 `data.js`가 추가 로드·병합(없으면 무시). 형식 `{version, updated, idols:{id:{active,imagePin,...}}, groups, tarot:{cards,spreads}, notices:[], featured:{date,memberId}}`.
- **결제 모사 화면 정리**: `premium.html/js`를 "베타 기간 + 별로 열람 + 후원" 구조로 전환. 가격·환불·구독 UI는 '정식 오픈 예정' 접기로 이동, `KPF.api.checkout` 호출은 기능 플래그(`features.checkout=false`)로 차단(코드 유지).
- **i18n 키 기반**: `/i18n/ko.json`·`/en.json` fetch, `t('page.section.item', vars)`, `Intl.PluralRules`, `data-i18n` 새로고침 없는 전환, `/data/i18n-meta.json` 폴백 체인. 기존 `t('한국어')` 호출은 en.json의 `aliases`로 그대로 호환.
- **측정·캐시**: `ui.track(event, props)`(분석 주소는 `config.json`의 `analyticsUrl`, 비면 noop) — fortune_view / tarot_complete / share_click / attendance / lang_change. `tools/bump_version.py`로 모든 HTML의 `?v=`를 한 번에 갱신.

### Phase 1 — 운세 메시지 엔진·쉬운 말
- `assets/js/engine/seed.js`: `hash`·`seeded`·`pick(list, seed, {weights, avoidIds})`·`todayKey()`(Asia/Seoul). `saju.js`는 별칭 유지. 단위 테스트 `tools/test-seed.html`.
- `data/messages/ko/fortune.json` 스키마 + `tools/gen_messages.py`(CSV 생성) + `tools/build_messages.py`(CSV→JSON, 40자/금지어/변수/커버리지 검증, HTML 리포트 `tools/out/messages-coverage.html`).
  - 십신 10 × 강도 3 × 카테고리 8 × 2문장 = 480개 + 헤드라인 60 + 팁 128 + 팬덤 16.
- `assets/js/engine/message-engine.js`: 조합형 생성, 하루 1개 헤드라인 공유, 최근 14일 id 회피(`settings.fortuneSeen`), 이벤트 레이어.
- `fortune.html/js`: ① 한 줄 요약 ② 오늘의 3가지(좋은 것·조심할 것·추천 행동) ③ '왜 그럴까?' 접기 + 8개 카테고리 탭 + 날씨 5단계 아이콘·한 단어 평가.
- `data/glossary.json` + `ui.term()` 툴팁: 화면 기본 표기는 쉬운 말, 원어(일진·일간·십신·용신·대운 등)는 접기/툴팁에서만.
- 검증: `tools/test-30days.py`(사용자 5명 × 30일 × 8카테고리, 14일 내 중복 0건·40자 초과 0건).

### Phase 2 — 타로 경험
- `data/tarot.json`: `decks[]` + 카드 id 문자열(`major-00`)과 숫자 별칭 유지. `assets/tarot/neon-v1/`에 600×1000 WebP 플레이스홀더 22장 + 뒷면(`tools/gen_tarot_art.py`), 실패 시 텍스트 카드 폴백, `sw.js` cache-first.
- `tarot.js` 5단계: 질문(3초 숨쉬기) → 길게 눌러 셔플(1.2~1.8초) → 반원형 부채꼴 드래그 → 슬롯 FLIP 이동 → 한 장씩 뒤집기·종합 리딩. 카드 DOM 1회 생성, `prefers-reduced-motion`·키보드 지원, 1일 1회 무료/별 차감 유지.
- `assets/js/engine/sfx.js`: Web Audio 합성 효과음 3종 + 음소거 저장 + `navigator.vibrate(10~20ms)`, `data/tarot-fx.json`의 `rareRate`(0.03)로 금색 테두리 '럭키 리딩' + 도감 배지.
- `assets/js/engine/share-card.js`: 타로/운세/궁합/한마디 × 9:16·1:1 포토카드, Web Share API 파일 공유 → 저장+텍스트 복사 폴백, CORS 실패 시 이니셜 아바타, 공유 별 지급(하루 3회 한도) + track.

### 검증 도구
```
python3 -m http.server 8811 --bind 127.0.0.1        # kpop-fortune 루트에서
python3 tools/qa_smoke.py --base http://127.0.0.1:8811   # 15페이지 × 모바일/데스크톱 + 상호작용, tools/out/qa/
python3 tools/test-30days.py --base http://127.0.0.1:8811
python3 tools/build_messages.py                      # CSV 검증 · JSON · 커버리지 리포트
python3 tools/bump_version.py                        # ?v= 일괄 갱신
```

## Phase 3~6 고도화 (2026-12-08)

### Phase 3 — 아이돌 이미지 풀·로테이션
- 멤버 데이터에 `images[]`(url·thumb·credit·license·taken·tags·weight·active) 추가. 기존 `imageUrl`은 `images[0]`으로 자동 변환(하위 호환).
- `assets/js/engine/image-rotation.js`: `핀(imagePin) > 생일·데뷔 기념일 tags > 시드 로테이션(어제 사진 회피)` 순서로 오늘의 사진 결정. Asia/Seoul 자정 기준이라 모든 기기에서 같은 사진이 나옵니다.
- 사진이 없으면 그룹 컬러 그라데이션 + 이니셜 아바타(`ui.avatar`가 그룹 색을 자동 사용).
- `tools/collect_images.py` — Wikimedia Commons 후보 CSV(`tools/out/image-candidates.csv`)
- `tools/check_images.py` — 깨진 링크·사진 없음·2년 이상 오래됨 리포트(`tools/out/image-report.json`), `.github/workflows/check-images.yml` 주간 점검(월 09:00 KST, 실패 시 이슈 생성)
- 관리자 → **이미지** 탭: 멤버 검색 → 썸네일 목록 → 활성/비활성·대표 지정·날짜 고정(imagePin)·후보 CSV 채택·사진 없음/깨짐/오래됨 필터·홈 `featured` 지정. 결과는 `overrides.json`의 `idols[id].images` / `imagePin`으로 내보내집니다.

### Phase 4 — 다국어 확장
- Tier 1 10개 언어 + `ar`(RTL, Tier 2 베타): `ko, en, ja, zh-Hans, zh-Hant, es, id, th, vi, pt-BR, ar`. `data/i18n-meta.json`에 code/이름/티어/dir/폰트/폴백 정의.
- 헤더 **언어 드롭다운**(자국어명, Tier 2는 베타 배지 + `config.feedbackUrl` 제보 링크). Noto 계열 폰트는 해당 언어를 고를 때만 지연 로드. 날짜·숫자는 `Intl`(Asia/Seoul), 상단에 KST 기준 안내.
- `message-engine`: `data/messages/{lang}/` → `en` → `ko` 문장 단위 폴백. 타로 해석은 `data/messages/en/tarot.json`(22장) 팩을 사용하고, 한국어는 기존 `tarot.json` 문장을 그대로 씁니다.
- 한국어 조사 보정 `KPF.i18n.josa('RM','은/는')`(받침 판별), `fmtDate`·`fmtNumber`.
- CSS 논리 속성(`margin-inline-*` 등) + `[dir="rtl"]` 레이아웃·화살표 반전, 좁은 화면에서 언어 선택/로그인 칩이 넘치지 않도록 조정.
- `tools/build_i18n_langs.py`(+`i18n_extra*.py`)로 언어 사전 생성, `tools/check_i18n.py`로 미번역 비율·변수 누락·버튼 문구 길이 리포트(`tools/out/i18n-report.json`). 현재 주요 화면(nav·home·fortune·tarot·premium·footer) 미번역 0건, 신규 기능 키 일부는 영어 폴백.

### Phase 5 — 바이럴·재방문
- 타로 스프레드 5종 추가(덕질·학업/시험·직장/알바·인간관계·오늘 뭐 먹지) + 카드별 테마 해석 110개(`tools/gen_spread_themes.py`).
- `dex.html` 타로 도감: 정/역 수집·완성률 링·미수집 실루엣·럭키 리딩 배지. 오늘의 미션(운세·타로·공유 → 별)과 스트릭 보호권(별로 구매, 최대 3장)도 이 화면에서. 규칙은 `data/config.json`의 `missions`·`streak`.
- 스트릭 30일(별 500)·100일(배지+별 1,000) 보상. 보호권이 있으면 하루를 건너뛰어도 연속 출석 유지.
- 궁합 초대 링크: 생일 원본 대신 **사주 키(일간 기운·성별 등)**만 `?sk=`로 인코딩. 친구가 열면 자기 생일 입력 후 `초대자 · 나 · 최애` 3인 궁합으로 이어지고, 하트 5칸+날씨+해시태그 이모지 결과를 복사할 수 있습니다.
- 최애 그룹 `color`로 사이트 강조색이 바뀌는 테마, 홈 '오늘 나와 케미 TOP3', `manifest.json`+서비스 워커 PWA(오프라인에서 마지막 오늘 카드 표시), 밤 10시 이후 '내일의 한 줄 운세' 미리보기.
- `newyear.html` 2027 신년 운세(2026-12-26~2027-01-31): 월별 한 줄 12개, '2027 나의 키워드' 카드, 히든 카드·신년 포토카드. `?previewDate=2026-12-28`로 기간 밖에서 검증 가능하고, 기간 외에는 홈 진입 카드가 숨겨집니다.

### Phase 6 — 호스팅·Worker·수익화 준비
- `docs/CLOUDFLARE_DEPLOY.md`, `_headers`(캐시 정책), `_redirects`(예전 `/kpop-fortune/*` → 루트 301). 모든 링크는 상대경로.
- `worker/` Cloudflare Worker: `/admin/login`(ADMIN_PIN_HASH, 5회 잠금, 2시간 토큰), `PUT /admin/overrides`(KV), `GET /config`, `POST /score`·`GET /ranking`(메모리 버퍼 + 30초 배치로 KV 쓰기 절약), `POST /redeem`(코드 → HMAC `{plan, exp}` 토큰), `GET /premium/report`(토큰 확인), `POST /webhook/payment`(서명 검증·멱등 코드 발급).
- `api.js`에 **remote 어댑터** 추가: `config.json`의 `apiBase`가 있을 때만 사용하고 실패하면 static으로 폴백.
- 광고 슬롯(결과 하단 + 리워드형) `config.ads` 온/오프, 결제 링크·상품 구성 `config.payments`(별 4,900/9,900원, 2027 시즌 패스), premium 페이지의 후원 코드 등록·서버 리포트 열기.

### 검증
```
python3 tools/build_i18n.py && python3 tools/build_i18n_langs.py
python3 tools/check_i18n.py          # 언어별 미번역·변수·길이 리포트
python3 tools/check_images.py        # 이미지 응답·사진 없음·오래됨
python3 tools/gen_spread_themes.py   # (1회) 스프레드·테마 해석 생성
python3 tools/bump_version.py        # ?v= 일괄 갱신

python3 -m http.server 8811 --bind 127.0.0.1
python3 tools/qa_smoke.py --base http://127.0.0.1:8811   # 17페이지 × 2뷰포트 + 다국어·로테이션·초대·도감·PIN 점검
python3 tools/test-30days.py --base http://127.0.0.1:8811
python3 tools/run_tests.py
```

## 사주 엔진 v2 핵심

- **신강/신약**: 인성 1회 + 월지 가중(1.5) — 기존 인성 1.5배 중복 합산 제거 (`support = counts[dayElem] + counts[inseong]`)
- **행운 시간**: 2시간 단위, 끝 = 시작 + 1:59 (`23:00~00:59`), 토(土)는 축·진·미·술만 사용
- **오늘 기준**: `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })` — 기기 시간대와 무관
- **음력/윤달**: 음력 1~30일 선택 + 윤달 체크, 존재하지 않는 날짜는 안내
- **시간 보정**: 진태양시(−30분), 야자시/조자시 선택, 시간 미상 + 절입일이면 월주 경고
- **용신**: 신약→인성/비겁, 신강→식상/재성/관성, 중화→부족 오행
- **신살**: 도화·홍염·역마·화개·천을귀인·문창성 + 천간합
- **대운**: 순행/역행, 절입까지 일수/3으로 시작 나이 산출, 10년 × 8
- **궁합 점수 v2 (11-7)**: `48 + 고정궁합×0.28 + 일진×1.1 + 인연×0.9 + 특별가산(14/5/−6)`
  - 계수는 관리자 → 설정에서 조정 (`settings.scoreCoef`)
  - 시뮬레이션 400쌍 × 60일: 중심 80점, 5~95% 70~92점, 95점 이상 2.7%, 같은 쌍 변동폭 중앙값 26점

## 완료 기준 테스트 (11-9)

```
python3 tools/run_tests.py
```

- `analyze(2024-02-04 10:00)` → 계묘 을축 무술 정사
- `analyze(2024-02-04 18:00)` → 갑진 병인 무술 신유
- `dayGanji(2000-01-01)` → 무오
- `solarToLunar(2026-12-08)` → 음력 10월 30일
- `todayKST(2026-12-07T15:30Z)` → 2026-12-08
- 행운 시간 2시간 구간 / 토 시진에 오시 없음 / 음력 윤달 / 절입일 경고 / 야자시·조자시 / 궁합 점수 분포

## 결제·권한 (11-4)

| 상품 | 가격 | 부여 범위 | 만료 |
|---|---|---|---|
| 오늘의 상세 궁합 | 1,900원 | 아이돌 1명 × 결제 당일 | 당일 23:59 |
| 정통 사주 리포트 | 4,900원 | 본인 리포트 | 30일 |
| 최애 기념일 리포트 | 3,900원 | 아이돌 1명 | 30일 |
| 별 포인트 | 1,100원~ | 소모성 | 소진 시 |
| 프리미엄 구독 | 6,900원/월 | 전체 무제한 + 광고 제거 + 최애 3명 알림 | 30일 |
| 30일 이용권(검로드) | 4,900원 | 전체 무제한(모든 잠금) | 결제일부터 30일 |

- 주문 흐름: `prepareOrder` → 금액 검증 → `confirmOrder` (같은 주문 재확인 시 권한 1건, 멱등)
- 단건 결제는 영구 무제한을 주지 않으며, 전체 무제한은 월 구독과 30일 이용권
- 구독은 1클릭 해지 + 7일 이내 환불 신청, 관리자 승인 처리
- **30일 이용권(검로드, 2026-12-09 배선)**: `tehygh2.gumroad.com/l/kstar-premium-30d`에서 결제하면 라이선스 키가 발급되고, `premium.html`의 "30일 이용권" 카드에 키를 한 번 등록하면 `monthly` 권한이 부여됩니다(같은 키 중복 지급 없음). 검증은 `assets/js/core/gumroad.js`, 만료일은 결제 시각 + 30일로 고정되어 재검증해도 기간이 늘지 않습니다. 상세는 `docs/PREMIUM_GUMROAD.md`.

## 데이터·사진

- `idols.json`의 `name`(활동명) · `nameKo`(본명) · `nameEn`(영문) · `id`(그룹-영문) 규칙 통일
- `active`(노출 여부) · `source` · `mbtiEstimated`(추정) 필드
- `imageUrl`: Wikipedia/Wikimedia 공개 이미지. 로드 실패 시 SVG 아바타로 자동 대체
- 사진은 상업 배포 전 개별 라이선스 확인이 필요합니다. 권리자 요청 시 관리자에서 즉시 숨김 가능

## 관리자

`admin.html`에서 PIN 입력. PIN 평문은 저장소에 없고, `data/config.json`의 `adminPinHash`(SHA-256)와 비교합니다.
해시 생성: `python3 tools/pin_hash.py <PIN>` → 나온 값을 `adminPinHash`에 넣고 커밋.
멤버 노출 ON/OFF, 사진·MBTI·메시지 편집, 사주 문구 편집, 공지·오늘의 메인, 점수 계수 조정, **overrides.json 내보내기/가져오기**.
운영 반영은 내보낸 `overrides.json`을 `data/overrides.json`에 커밋하는 방식입니다(Phase 6에서 Worker 저장으로 교체 예정).

## 결제·AI 연동

`assets/js/core/api.js`가 어댑터 계층입니다. `KPF.api.setAdapter(remote)` 로 서버 어댑터를 끼우면 화면 코드는 그대로 동작합니다.
서버 계약(권장): `/auth/*`, `/checkout`, `/subscriptions/cancel`, `/refunds`, `/interpret`, `/scores`, `/ranking`.
카드 정보는 절대 서버로 보내지 않고 PG 승인 결과만 검증하는 구조를 전제로 합니다.
