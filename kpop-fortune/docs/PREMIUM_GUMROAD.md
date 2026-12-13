# 프리미엄 이용권(검로드) 연동 메모

## 상품
- URL: https://tehygh2.gumroad.com/l/kstar-premium-30d
- 가격: ₩4,900 / 30일
- 상품 ID(라이선스 검증용): `PIFnsN7FPu8Hzyx4-2gy1w==`
  - 2026-12-10 검로드 편집 화면의 "API로 라이선스 검증" 값과 공개 상품 JSON(`product.id`)에서 재확인했습니다.
  - 이전 문서·`gumroad.js`에 적힌 `PIFnsN7FPu8Hzyx4-2gy1qw==`(q 하나 더, 25자)는 잘못된 값이라 실제 키가 모두 "유효하지 않은 키"로 거절됐습니다. 같은 날 수정했습니다.
- 결제 시 검로드가 라이선스 키를 자동 발급한다(상품 Content에 License key 블록 있음).

## 이미 만든 것
- `assets/js/core/gumroad.js` — `KPF.gumroad` 모듈
  - `verify(key)`: `https://api.gumroad.com/v2/licenses/verify` 호출(토큰 불필요, CORS `*` 확인). 실패 시 Error.
  - `status()`: 저장된 이용권 유효 여부(`{active, until, key, email}`)
  - `activate(S, key)`: `S.grant('monthly', {paymentId})`로 권한 반영(같은 키 중복 지급 방지)
  - `refresh(S)`: 만료된 키를 조용히 재검증
  - `buyUrl()`: `?wanted=true` 붙은 구매 링크

## 남은 배선(디자인 패스 끝난 뒤)
1. `premium.html`에 "이용권 키 등록" 카드 추가
   - 입력창 + `등록` 버튼 + 상태 문구 + `이용권 구매` 링크(`KPF.gumroad.buyUrl()`)
   - 이미 활성이면 "30일 이용권 사용 중 · ~YYYY.MM.DD까지" 표시
2. `assets/js/pages/premium.js`
   - 페이지 진입 시 `KPF.gumroad.refresh(S)` 호출 → 활성이면 `S.grant` 반영 후 화면 갱신
   - 등록 버튼: `KPF.gumroad.verify(value)` → 성공 시 `activate(S)` → 성공 토스트 + 화면 갱신
   - 오류: "유효하지 않은 키입니다." / "환불된 결제의 키입니다."
3. `premium.html`의 스크립트 로드 목록에 `assets/js/core/gumroad.js` 추가(다른 core 스크립트 뒤).
4. 기존 별(★) 열람 로직은 그대로 두고, 이용권은 `monthly` 권한으로 모든 잠금을 연다.
5. 문구는 11개 언어 i18n 키로 넣는다(`premium.pass.*`).

## 검증
- 잘못된 키 → 오류 문구 확인.
- 정상 키는 실제 구매 1건이 필요하다. 100% 할인 코드를 만들어 대표 계정으로 1회 구매하면 실키를 받아 확인할 수 있다.
- 프리미엄 잠금 화면(상세 궁합·정통 사주)이 이용권 등록 후 실제로 열리는지 모바일 390px에서 확인.

## 배선 완료 (2026-12-09)

### 화면
- `premium.html`: `assets/js/core/gumroad.js` 로드 추가(core 스크립트 뒤, `pages/premium.js` 앞). 푸터 `premium.betaNote`도 "결제를 받지 않습니다" → "30일 이용권은 검로드에서 결제합니다"로 정정.
- `assets/js/pages/premium.js`: 히어로 카드 바로 아래 "30일 이용권(₩4,900)" 카드.
  - 미등록: 설명 + `이용권 구매 · ₩4,900`(`KPF.gumroad.buyUrl()`, 새 탭) + 라이선스 키 입력 + `등록` + 오류/상태 문구.
  - 등록 후: `30일 이용권 사용 중 · YYYY.MM.DD까지` 배지 + 키 저장 안내. 만료된 저장 키는 만료일 안내 후 재구매 버튼.
  - 등록: `verify(key)` → `activate(S, key)`(`S.grant('monthly')`) → 토스트 + 화면 갱신 → 모든 `data-open` 플랜이 `이미 열람 가능` 상태.
  - 페이지 진입: 저장된 이용권이 유효하면 네트워크 없이 즉시 `activate`, 만료된 키만 `refresh(S)`로 조용히 재검증. 같은 키는 마커(`kpf_gumroad_activated_*`)로 중복 지급하지 않습니다.
- `terms.html` 제4조 표에 `30일 이용권 4,900원 · 모든 프리미엄 콘텐츠 30일` 행 추가, 제5조 환불 문구를 "이용권 결제·영수증·환불은 검로드 정책"으로 정정(기존 "데모 모드에서는 실제 청구 없음" 삭제).

### 기간 계산(중요)
- `verify()`의 `until`을 **결제 시각(`purchase.sale_timestamp`/`created_at`) + 30일**로 계산합니다. 이전 구현은 검증 시점 + 30일이라 만료 후 재검증할 때마다 30일이 다시 붙어(무한 연장) 유료 상품이 무력화되는 문제가 있었습니다. 결제 시각을 못 받으면 기존처럼 현재 시각 기준.
- 이미 결제일 + 30일이 지난 키는 `이용권 기간이 만료되었습니다.` 오류로 거절되고, 화면에는 `premium.pass.errExpired`가 표시됩니다.

### 문구·캐시
- `premium.pass.*` 20키 + `premium.betaDesc`·`premium.betaNote`·`premium.soonDesc`·`terms.p6`·`terms.s6`·`terms.a5l4` 수정 → 11개 언어 100% 채움(`tools/uitr/45_premium_pass.json` → `tools/build_ui_i18n.py`).
- `sw.js` VERSION `kpf-v12`, PRECACHE에 `assets/js/core/gumroad.js` 추가. `tools/bump_version.py`로 전 페이지 `?v=202612090845` 통일.

### 확인한 것 (2026-12-09, 로컬 390px·headless Chromium)
- 잘못된 키 `TEST-INVALID-1234` → `유효하지 않은 키입니다.` + 버튼 복구(실패 상태 유지 안 함).
- mock 라이선스(`kpf_gumroad_license`)로 `S.isPremium() === true`, 4개 플랜 모두 `이미 열람 가능`, 재방문 시 monthly 권한 1건(중복 지급 없음), 테스트 후 localStorage 비움 확인.
- en/ja/ar/es/zh-Hans/zh-Hant/id/th/vi/pt-BR: 이용권 카드 한국어 0건, 390px 가로 스크롤 0, 콘솔 에러 0. ar은 RTL 정상(키 입력창만 `dir=ltr`).
- `tools/qa_smoke.py --strict-leak` 49개 체크 통과(콘솔 에러 0, 한국어 잔존 0).

### 남은 것
- **실제 구매 키로는 아직 확인하지 못했습니다**(유료 결제 금지). 100% 할인 코드로 1건 구매해 실키 검증이 필요합니다.
- 검로드 상품 통화는 KRW 4,900원인데, 해외 구매자는 검로드가 현지 통화(예: US$3.72)로 표시합니다. 사이트에는 ₩4,900으로 적혀 있습니다.
- 등록은 `premium.html`에서만 이뤄집니다(다른 화면은 저장된 권한을 읽기만 함). 다른 페이지에서도 자동 활성화가 필요하면 각 페이지 부트에 `KPF.gumroad.refresh(S)`를 추가하면 됩니다.
