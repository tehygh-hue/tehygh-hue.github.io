# K-STAR 사주 — K-POP 아이돌 궁합 & AI 운세

`https://tehygh-hue.github.io/kpop-fortune/` 에 배포된 정적(Static) 웹 앱입니다.
GitHub Pages 위에서 서버 없이 동작하며, 모든 계산은 브라우저에서 이루어집니다.

## 구조

```
index.html        홈 (오늘의 일진 · 6개 진입점 · 추천 아이돌 · 알림 배너)
idols.html        아이돌 74명 검색 · 성별/그룹 필터 · 정렬 · 즐겨찾기
match.html        오늘의 궁합 (일간·지지·오행·일진 4단계 계산, 상세 잠금, 결과 이미지)
fortune.html      오늘의 운세 (일진 × 일간, 게이지, 행운, TOP3 아이돌)
saju.html         정통 사주 리포트 (사주팔자·십신·세운·12개월)
tarot.html        무료 타로 (7 테마 × 1장/3장, 메이저 아르카나 22장, 3D 뒤집기)
favorites.html    즐겨찾기 · 궁합 점수 변화 기록 · 알림 미리보기
premium.html      플랜 · 데모 결제 · 열람 권한 · 결제 내역
auth.html         회원가입/로그인 · 내 정보
admin.html        관리자 (대시보드 · 멤버/그룹 · 타로 문구 · 회원/결제 · 데이터)

data/idols.json   아이돌 데이터 (그룹 11 · 멤버 74)
data/tarot.json   타로 데이터 (카드 22 · 스프레드 7 · 테마별 해석 308)
assets/js/core/   astro.js(만세력) · saju.js(사주/궁합 엔진) · store.js · data.js · ui.js · user.js
assets/js/pages/  화면별 스크립트
```

## 데이터 교체

`data/idols.json` · `data/tarot.json` 만 갈아끼우면 전체 화면에 반영됩니다.
`assets/js/core/data.js` 의 정규화 어댑터가 아래 두 형식을 모두 읽습니다.

- 아이돌: `{groups, members}` 또는 멤버 배열. `birth|birthDate`, `popularity|popularityScore`,
  `messages|fandomMessageTemplates` 를 자동 매핑합니다.
- 타로: `{cards, spreads}` 또는 카드 배열. `themes.{today,love,crush,reunion,soulmate,money,idolCompatibility}`
  가 있으면 테마별 해석을 우선 사용하고, 없으면 카드 기본 정/역방향 문구를 씁니다.

JSON 을 바꾼 뒤 `assets/js/data/*-default.js`(오프라인 폴백)도 함께 갱신하려면
`tools/build_data.py` 를 실행하세요. (폴백이 없어도 `data/*.json` 로드가 성공하면 동작합니다.)

## 관리자

`admin.html` → PIN `2026`. 멤버/그룹 추가·수정·삭제, 타로 문구 수정, 결제/회원 조회,
JSON 내려받기(= `data/*.json` 교체용)와 붙여넣기 병합을 지원합니다.
편집 내용은 브라우저(localStorage)에 저장됩니다.

## 사주 엔진

- 태양 겉보기 황경(Jean Meeus) 기반 24절기 → 월주/연주(입춘 기준)
- 삭(New Moon) 계산 + 동지·중기 규칙 → 음양력 변환 (1900~2100)
- 60갑자 일진: `(JDN + 49) mod 60` (2026-12-08 병진, 1993-09-17 신축 검증)
- 오행 분포 · 십신 · 신강/신약 · 세운/월운 · 궁합 5개 성분(일간·지지·오행보완·일진·인연)
- 절기 시각은 근사 천문 계산으로 수 분 오차가 있을 수 있습니다.

## 결제

데모 결제입니다. 카드 정보는 전송되지 않고 실제 청구가 없습니다.
실서비스에서는 `KPF.store.addPayment()` / `grant()` 자리에 PG 승인 검증(서버)을 연결합니다.
