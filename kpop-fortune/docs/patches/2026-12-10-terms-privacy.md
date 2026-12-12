# 약관·방침 개정 적용 가이드 (2026-12-10)

`docs/LEGAL_AUDIT_2026-12-10.md`의 ③ 보완책을 그대로 적용하기 위한 파일 모음이다.
**모든 변경은 검증 스크립트를 임시 복사본에서 먼저 돌려 확인했다**(적용 후 `data-i18n` 키 미해결 0건, JSON 유효, `<article>` 구조 정상).

## ⚠️ 먼저 알아야 할 것: 문구는 JSON이 이긴다

`terms.html`·`privacy.html`의 글자는 기본값일 뿐이고, 화면에는 `i18n/{lang}.json` 의 `keys` 값이 **우선**한다.
그래서 HTML만 고치면 한국어에서도 옛 문구가 그대로 보인다. 반드시 **HTML + i18n keys를 같이** 바꿔야 한다.
이번 개정은 기존 키를 덮어쓰지 않고 **새 키**를 쓴다(다른 언어 번역이 옛 문장으로 덮는 것을 막기 위해). 새 키는 `ko`·`en`에만 넣고, 나머지 9개 언어는 `meta.fallback = en` 으로 영어가 보인다.

## 1. 약관·방침 교체 (2개 명령)

```bash
cd work/usersite/kpop-fortune
python3 tools/apply_legal_pages.py --dry-run     # 확인
python3 tools/apply_legal_pages.py               # terms.html / privacy.html 본문 교체
python3 tools/merge_i18n_keys.py docs/patches/legal-keys-2026-12-10.json --langs=ko,en
```

- 교체 파일: `docs/patches/terms.article.2026-12-10.html`, `docs/patches/privacy.article.2026-12-10.html`
- 키 파일: `docs/patches/legal-keys-2026-12-10.json` (ko 48개 신규, en 48개 신규, 기존 3개 수정)
- **적용 전에 채워야 할 값**: `terms.a9b`의 `○○○`(상호·사업자등록번호·통신판매업 신고번호·기관·주소)와 `footer.biz`. 지금은 자리표시자다.

### 바뀐 조문 요약
| 조문 | 변경 |
|---|---|
| 약관 §2 | "2차 창작물" 삭제 → "서비스가 독자적으로 작성한 오락 콘텐츠". 제휴 없음·AI 표기 유지 |
| 약관 §3 | localStorage만 저장 → **서버(Cloudflare) 저장 + 브라우저 병행** (실제 구현 반영) |
| 약관 §4 | 실제 판매 상품만. 별(★)=무료 포인트로 명시, "별 포인트 1,100원~"·시즌패스 가격표 삭제, **검로드가 판매자(MoR)** 라는 문장 추가 |
| 약관 §5 | 7일 철회 / 열람 시 제한 + **사전 고지·확인** / 검로드 환불 경로 / 영업일 3일 / **자동 갱신 없음** / **미성년자·법정대리인 취소 고지** / 다크패턴 없음. "데모 모드"·"구독 해지" 문구 삭제 |
| 약관 §7 | 사진 라이선스(CC BY·CC BY-SA) + `credits.html` 링크 + "합성하지 않음" + **요청 시 영업일 2일 내 숨김** |
| 약관 §9·§10 | 사업자 정보 + 문의 / 준거법·관할 신설 |
| 방침 §1 | 자동 수집 항목(광고 식별자·IP 해시) 행 추가 |
| 방침 §5 | "아이돌 사주를 감정하지 않는다" → "궁합 계산에만 사용, 사실적 평가·예측 아님" |
| 방침 §6 | "광고 쿠키 미사용" → **애드센스·구글 파트너 쿠키 사용** + 거부 방법 |
| 방침 §7~§14 | 제3자 제공·위탁(Cloudflare/Google/Gumroad), **국외 이전 6항목**, 파기 절차·방법, 안전성 확보조치, 보호책임자, 권익침해 구제, 변경 고지 신설 |

## 2. 사진 출처 표시 (CC BY 조건 이행)

```bash
python3 tools/build_photo_credits.py    # 이미 실행됨 → data/photo-credits.json (307장)
python3 tools/build_credits_page.py     # 이미 실행됨 → credits.html
python3 tools/add_credits_link.py --dry-run
python3 tools/add_credits_link.py       # 15개 페이지 푸터에 "사진 출처" 링크
```

- `credits.html`은 `terms.html`과 같은 head/스크립트를 그대로 쓰므로 다른 페이지와 모양이 같다.
- `terms.html`·`privacy.html`은 하단 법적 링크 줄이 없어 `terms.a7b` 본문 안에서 `credits.html` 로 링크한다(이미 반영됨).
- `sitemap.xml` 에 `credits.html` 추가 권장.
- (권장) `data/idols.json`의 `imageCredit` 283건 `"Wikimedia Commons / Public"` → `data/photo-credits.json`의 `author + license` 로 교체.

## 3. 구매 버튼 옆 고지 (전자상거래법 제13조 제2항·제3항)

`assets/js/pages/premium.js` 의 `passCard()` 안, 구매 버튼(`#pass-buy`) **바로 아래**에 넣는다.

```js
'<div class="tiny" style="margin:10px 0 0;line-height:1.75;color:var(--muted,#8b8b8b)">' +
  ui.escapeHtml(T('premium.pass.legalPrice', null, '₩4,900 · 30일 · 1회 결제(자동 갱신 없음)')) + '<br>' +
  ui.escapeHtml(T('premium.pass.legalRefund', null, '결제·영수증·세금은 검로드(Gumroad)가 판매자로서 처리합니다. 콘텐츠를 열람하면 청약철회가 제한됩니다(전자상거래법 제17조 제2항). 열람 전 7일 이내에는 전액 환불됩니다.')) + '<br>' +
  ui.escapeHtml(T('premium.pass.legalMinor', null, '미성년자는 법정대리인 동의 없이 결제할 수 있으며, 미성년자 또는 법정대리인은 결제를 취소할 수 있습니다.')) + '<br>' +
  '<a href="terms.html#refund">' + ui.escapeHtml(T('footer.refund', null, '결제·환불')) + '</a> · ' +
  ui.escapeHtml(T('premium.pass.legalContact', null, '환불·문의: tehygh@gmail.com (영업일 3일 이내 처리)')) +
'</div>'
```

- 키 4종(`premium.pass.legalPrice` / `legalRefund` / `legalMinor` / `legalContact`)은 이미 키 파일에 들어 있다.
- 지금 `premium.refundNote`("결제 후 7일 이내·미열람 시 전액 환불, 구독은 1클릭 해지")는 **"정식 오픈 예정" 접힘 영역**에 있어 실제 결제 화면에 보이지 않는다. 위 블록을 넣고 `premium.refundNote`의 "구독은 1클릭 해지" 문구는 삭제할 것(구독 상품 없음).
- 검로드 상품 설명에도 같은 3줄(가격·1회 결제·환불 조건)을 넣어야 결제 직전 고지 요건이 채워진다.

## 4. 사업자 정보 블록 (전자상거래법 제10조)

푸터 법적 링크 줄 **앞**에 한 줄 추가(모든 페이지). 값은 대표 확인 후 채운다.

```html
<p class="footnote" data-i18n="footer.biz">상호 ○○ · 대표 이용균 · 사업자등록번호 ○○○-○○-○○○○○ · 통신판매업신고 제○○○호(○○구청) · 주소 ○○○ · 호스팅 GitHub Pages / Cloudflare</p>
```

- 통신판매업 **신고 면제**라면 신고번호 항목만 빼고 나머지는 그대로 표시해야 한다(전자상거래법 제10조는 면제 대상에도 적용).
- 문의 전화번호가 없으면 이메일만으로도 표시 요건은 채워지나, **소비자 불만 처리 주소**는 필요하다(제10조 제1항 제2호).

## 5. 1인칭 메시지 252건 정리 (약관 §2 자기모순 해소)

`data/idols.json`의 `messages[]` 중 `제가/저는/저도/저예요`로 시작·포함하는 문장을 2인칭 응원문으로 치환.
예: "응원은 제가 계속 보내고 있을게요" → "응원은 계속 이어질 거예요" / "BTS 이름 걸고 오늘도 최선을 다할게요" → "BTS의 오늘 무대도 최선을 다할 거예요".
치환 후 `match.idolMsgNote`("AI가 만든 가상 메시지 · 본인과 무관")는 그대로 유지.

## 6. 미성년 4명 (결정 후)

`data/idols.json`에 `minor: true` 를 넣고(치키타 2009-02-17, 에이나 2008-12-20, 이안 2009-10-09, 연 2010-04-19)
① `match`·`saju`의 연애·결혼 섹션에서 제외 ② `idols` 목록 사진 대신 이니셜 아바타(`ui.avatar`가 `imageUrl` 없으면 자동 SVG)로 분기.
→ **구현은 대표 결정 후.**

## 7. 광고 동의(EU/UK) — 별건

애드센스 스크립트가 모든 페이지에 무조건 실린다. EU/UK/스위스 사용자에게 광고를 계속 노출하려면
구글 인증 CMP(동의 관리 플랫폼)를 붙이거나, 해당 지역 광고를 끄는 설정이 필요하다.
`privacy` §6·§7 문구는 이 사실을 이미 반영해 두었다.

## 8. 적용 후 확인

```bash
# 1) 키 미해결 0건인지
python3 - <<'PY'
import json,re,glob
ko=json.load(open('i18n/ko.json'))['keys']; miss=set()
for f in glob.glob('*.html'):
    for k in re.findall(r'data-i18n="([^"]+)"', open(f,encoding='utf-8').read()):
        if k not in ko: miss.add((f,k))
print('unresolved:', miss)
PY
# 2) 라이브 반영 확인
curl -s https://tehygh-hue.github.io/kpop-fortune/terms.html | grep -o "시행일: [^<]*"
curl -s -o /dev/null -w "%{http_code}\n" https://tehygh-hue.github.io/kpop-fortune/credits.html
```

## 9. 적용 완료 (2026-12-12)

커밋 `e6c6f10`(1차) 으로 아래를 라이브에 반영했다.

- `terms.html`·`privacy.html` 본문 교체 완료(v1.1, 시행일 2026-12-11) + `i18n/ko.json`·`en.json` 키 반영(다른 9개 언어는 en 폴백)
- `credits.html` 배포(307장) + 15개 페이지 푸터에 `사진 출처` 링크·운영자 고지 줄(`footer.biz`)
- `premium.js` 구매 버튼 아래 결제 전 고지(가격·1회 결제·청약철회 제한·미성년자 취소·문의·확인 문구)
- `data/idols.json` `imageCredit` 307건을 실제 저작자·라이선스로 교체("Wikimedia Commons / Public" 0건, 사진 없는 50명은 빈 값)
- `sitemap.xml`에 `credits.html`, `sw.js` 버전 `kpf-v21`(i18n 사전은 네트워크 우선으로 변경)

### 사업자 정보는 어떻게 채웠나
이용균님은 사업자등록·통신판매업 신고 번호를 준 적이 없어 **없는 번호를 만들어 넣지 않았다.**
대신 지금 사실인 값만 넣었다 — 운영자 `이용균`, 서비스명(상호) `K-STAR 사주`, 문의·소비자 불만 처리 `tehygh@gmail.com`(영업일 3일),
호스팅 GitHub Pages·Cloudflare, **유료 상품의 판매자·결제·영수증·세금은 Gumroad, Inc.**
(약관 §9·푸터 `footer.biz`).
**남은 것**: 사업자등록(간이과세 등)과 통신판매업 신고를 하면 상호·등록번호·신고번호·사업장 주소를 받아
`terms.a9b`·`footer.biz`에 추가해야 한다(신고 면제면 신고번호만 빼고 나머지 표시).

### 아직 안 한 것(대표 결정 필요)
1. 구글 인증 CMP(동의 관리 플랫폼) — EU/UK/스위스 광고 노출 전 필요
2. 1인칭 응원 메시지 252건 2인칭 치환
3. 미성년 4명(치키타·에이나·이안·연) 연애 섹션 제외·아바타 전환
4. 검로드 상품 설명에 가격·1회 결제·환불 3줄 추가(상품 페이지 쪽)
