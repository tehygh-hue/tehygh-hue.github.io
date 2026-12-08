# K-STAR 사주 — K-POP 아이돌 궁합 & AI 운세 (v2 · Phase 0~2)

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
premium.html      상품·결제(데모)·1클릭 해지·환불·별 포인트
auth.html         가입/로그인 (약관·개인정보 동의) · 내 정보 · 동의 이력
admin.html        관리자 (비활성화 토글·사진 편집·사주 문구·회원/결제/환불·계수 설정)
friends.html      친구 초대 3인 궁합
ranking.html      팬덤 랭킹 대항전
calendar.html     최애 기념일 D-Day
terms.html        이용약관 (청약철회·환불 규정)
privacy.html      개인정보처리방침

data/idols.json   아이돌 데이터 (그룹 11 · 멤버 74 · imageUrl)
data/tarot.json   타로 데이터 (카드 22 · 스프레드 7)
assets/js/core/   astro.js · saju.js(엔진 v2) · store.js · data.js · ui.js · user.js · i18n.js · api.js
assets/js/pages/  화면별 스크립트
tools/            build_pages.py · build_defaults.py · patch_idols.py · fetch_images.py · fix_images.py · run_tests.py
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

- 주문 흐름: `prepareOrder` → 금액 검증 → `confirmOrder` (같은 주문 재확인 시 권한 1건, 멱등)
- 단건 결제는 영구 무제한을 주지 않으며, 전체 무제한은 월 구독만
- 구독은 1클릭 해지 + 7일 이내 환불 신청, 관리자 승인 처리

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
