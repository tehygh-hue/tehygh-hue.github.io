/*!
 * KPF i18n — 한국어 / English 전환 (보고서 8장 글로벌 확장 1단계)
 * 사용법: KPF.i18n.t('오늘의 궁합')  ·  KPF.i18n.set('en') 후 페이지 새로고침
 * 데이터(아이돌 이름·해석 문장)는 한국어 원문을 유지하고, UI 라벨만 번역합니다.
 */
(function (global) {
  'use strict';
  var S = function () { return global.KPF.store; };

  var EN = {
    /* 내비·공통 */
    '홈': 'Home', '아이돌': 'Idols', '궁합': 'Match', '타로': 'Tarot', 'MY': 'MY',
    '관리': 'Admin', '로그인': 'Log in', '로그아웃': 'Log out', '회원가입': 'Sign up',
    '닫기': 'Close', '나중에': 'Later', '저장': 'Save', '수정': 'Edit', '삭제': 'Delete',
    '추가': 'Add', '전체 보기': 'See all', '더 보기': 'More', '검색': 'Search',
    '무료': 'Free', '유료': 'Paid', '프리미엄': 'Premium', '데모': 'Demo',
    '오늘': 'Today', '어제': 'Yesterday', '내일': 'Tomorrow', '점': 'pts',
    '불러오는 중…': 'Loading…', '준비 중': 'Coming soon',
    /* 홈 */
    '내 사주로 보는': 'My saju,', '최애와의 궁합': 'my bias compatibility',
    '오늘의 일진': "Today's iljin", '오늘의 추천 아이돌': "Today's picks",
    '오늘의 운세 미리보기': "Today's fortune", '오늘의 운세': "Today's fortune",
    '최애 아이돌 선택': 'Pick your bias', '오늘의 궁합': "Today's compatibility",
    '무료 타로': 'Free tarot', '프리미엄 사주': 'Premium saju', '즐겨찾기 아이돌': 'Favorite idols',
    '오늘의 타로': "Today's tarot", '내 운세 보기': 'See my fortune', '운세 →': 'Fortune →',
    /* 궁합 */
    '상세 궁합 분석': 'Detailed compatibility', '열람 권한 있음': 'Unlocked', '유료': 'Paid',
    '결과 이미지 저장': 'Save result card', '다시 계산': 'Recalculate',
    '아이돌 궁합 타로 보기': 'Idol tarot reading', '다른 아이돌 선택': 'Choose another idol',
    '행운 숫자': 'Lucky number', '행운 색': 'Lucky color', '행운 시간': 'Lucky hour',
    '일간 관계 (무료)': 'Day-master relation (free)', '궁합 점수 변화': 'Score history',
    '상세 궁합 리포트': 'Detailed compatibility report', '으로 열람하기': ' to unlock',
    '이번 주 최고의 날!': "Best day this week!", '9:16 스토리 카드 저장': 'Save 9:16 story card',
    '공유 문구 복사': 'Copy share text', '공유 문구를 복사했어요': 'Share text copied',
    /* 사주 */
    '정통 사주 리포트': 'Full saju report', '십신(十神) 분석': 'Ten Gods analysis',
    '오행 분포': 'Element balance', '내 사주팔자': 'My four pillars',
    '용신(用神)': 'Yongsin (useful element)', '신살(神煞)': 'Spirits & stars',
    '대운 흐름': 'Major luck cycles', '연애운': 'Love luck', '재물운': 'Wealth luck',
    '직장운': 'Career luck', '결혼운': 'Marriage luck', '인연운': 'Destiny luck',
    '강약': 'Strength', '부족 오행': 'Missing element', '시간 모름': 'Time unknown',
    /* 결제 */
    '프리미엄': 'Premium', '결제하고 열람하기': 'Pay & unlock', '이미 열람 권한 있음': 'Already unlocked',
    '내 권한': 'My access', '결제 내역': 'Payments', '무료 / 유료 구분': 'Free vs paid',
    '구독 해지': 'Cancel subscription', '환불 안내': 'Refund policy', '환불 신청': 'Request refund',
    '결제 확인': 'Confirm payment', '카드 번호': 'Card number', '유효기간': 'Expiry', '카드 소유자': 'Cardholder',
    '결제하기': 'Pay', '데모 결제입니다. 실제 금액이 청구되지 않습니다.': 'Demo payment. No real charge.',
    /* 성장 기능 */
    '친구 초대 3인 궁합': '3-way compatibility', '팬덤 랭킹 대항전': 'Fandom ranking',
    '최애 기념일 캘린더': 'Bias anniversary calendar', '연속 출석': 'Check-in streak',
    '출석 체크': 'Check in', '별 포인트': 'Star points', '언어': 'Language',
    /* 약관 */
    '이용약관': 'Terms of Service', '개인정보처리방침': 'Privacy Policy',
    '동의': 'Agree', '필수': 'Required', '선택': 'Optional',
    'AI가 상상한 응원 메시지 · 본인과 무관': 'AI-imagined fan message · Not from the artist',
    '재미로 보는 가상 궁합': 'Entertainment-only fictional compatibility',
    /* 홈·진입 */
    '사주·명리학 엔진 v2.0': 'Saju engine v2.0',
    '오늘의 일진과 내 일간의 관계로 보는 하루': 'Your day, read from today’s iljin',
    '일간·지지·오행·일진 4단계 계산': 'Four-step calculation',
    '7가지 주제, 오늘 1장 무료 · 메이저 22장': '7 themes · 1 free card a day',
    '용신·신살·대운·연애·재물·직장·결혼운': 'Yongsin · spirits · major luck · love · wealth · career',
    '찜한 아이돌 점수 변화 · 7일 연속 무료권': 'Score history · 7-day streak reward',
    '나 · 친구 · 최애 삼각 궁합': 'You · friend · bias triangle',
    '그룹별 오늘 평균 궁합 대항전': 'Group average score battle',
    '생일·데뷔일 D-Day 캘린더': 'Birthday & debut D-Day',
    '연속 출석': 'Check-in streak', '누적': 'total', '일': 'days',
    '오늘 출석 완료': 'Checked in', '출석 체크 +별 1': 'Check in (+1 star)',
    '7일 연속 시': 'Every 7 days', '상세 궁합 무료 열람권 1장': '1 free detailed report',
    '30일 연속 시 별 500개': '500 stars at 30 days',
    '다음 보상까지': 'Next reward in', '오늘 체크하면': 'Check in today →',
    '최애를 즐겨찾기에 추가하면': 'Add your bias to favorites',
    '매일 아침 궁합 점수를 알려드려요.': 'and get a daily score.',
    '최애 찾기': 'Find your bias', '닫기': 'Close',
    '오늘의 추천 아이돌': "Today's picks", '오늘의 운세 미리보기': "Today's fortune",
    '자세히 →': 'More →', '전체 보기 →': 'See all →', '운세 →': 'Fortune →',
    '총운': 'Overall', '애정': 'Love', '일·커리어': 'Work', '금전': 'Money', '건강': 'Health',
    '행운 숫자': 'Lucky number', '행운 색': 'Lucky color', '행운 시간': 'Lucky hour',
    '오늘의 운세 전체 보기 →': 'See full fortune →',
    /* 아이돌·궁합 */
    '최애 아이돌 선택': 'Pick your bias', '이름·그룹으로 검색 (예: 영케이, aespa)': 'Search name or group',
    '전체': 'All', '여성': 'Female', '남성': 'Male', '찜한 아이돌': 'Favorites',
    '모든 그룹': 'All groups', '그룹 찾기': 'Find group', '명의 아이돌': 'idols',
    '인기순': 'Popular', '가나다순': 'Name', '그룹순': 'Group', '생년월일순': 'Birthday',
    '조건에 맞는 아이돌이 없습니다.': 'No idols match your filters.', '더 보기': 'Load more',
    '오늘의 궁합': "Today's match", '궁합을 볼 아이돌을 선택하세요.': 'Choose an idol to read your match.',
    '전체 아이돌 검색 →': 'Browse all idols →', '내 생년월일을 알려주세요': 'Tell us your birth date',
    '사주팔자로 궁합을 계산합니다. 가입 없이도 볼 수 있어요.': 'We calculate compatibility from your saju. No sign-up needed.',
    '궁합 보기': 'See match', '상세 궁합 분석': 'Detailed compatibility',
    '열람 권한 있음': 'Unlocked', '유료': 'Paid', '인연': 'Destiny', '연애': 'Love', '성격': 'Personality',
    '기준': 'as of', '일진': 'iljin', '이번 주 최고의 날': 'Best day this week',
    '일간 관계 (무료)': 'Day-master relation (free)',
    'AI가 상상한 응원 메시지 · 본인과 무관': 'AI-imagined fan message · not from the artist',
    '9:16 스토리 카드': '9:16 story card', '카드 저장': 'Save card', '공유 문구 복사': 'Copy share text',
    '다시 계산': 'Recalculate', '아이돌 궁합 타로 보기': 'Idol tarot', '친구 초대 3인 궁합': '3-way match',
    '다른 아이돌 선택': 'Choose another idol', '궁합 점수 변화': 'Score history',
    '상세 궁합 리포트': 'Detailed report', '오늘의 상세 궁합': "Today's detailed match",
    '으로 오늘 열람하기': ' to unlock today', '월 구독으로 무제한 보기': 'Go unlimited with monthly',
    '무료 열람권 사용': 'Use free coupon',
    /* 타로 */
    '무료 타로': 'Free tarot', '주제를 고르고 카드를 뽑아 보세요. 메이저 아르카나 22장.': 'Pick a theme and draw. 22 major arcana.',
    '카드 장수': 'Cards', '1장 (간단)': '1 card', '3장 (상세)': '3 cards',
    '카드 섞고 뽑기': 'Shuffle & draw', '마음이 가는 카드를': 'Pick', '장 골라 주세요.': 'cards.',
    '카드 뒤집기': 'Flip cards', '주제 다시 고르기': 'Change theme', '종합 리딩': 'Overall reading',
    '다시 뽑기': 'Draw again', '결과 복사': 'Copy result', '결과': 'Result',
    '오늘 무료 1장 남음': '1 free card left today', '추가 뽑기': 'Extra draw',
    /* MY / 결제 */
    '내 생년월일': 'My birth date', '수정': 'Edit', '입력': 'Add',
    '즐겨찾기 아이돌': 'Favorite idols', '알림 (미리보기)': 'Alerts (preview)',
    '오늘의 궁합 알림': "Today's match alert", '빠른 메뉴': 'Quick menu', '성장 기능': 'Growth',
    '연애운': 'Love luck', '재물운': 'Wealth luck', '직장운': 'Career luck',
    '결혼운': 'Marriage luck', '인연운': 'Destiny luck', '권한': 'Access',
    '프리미엄': 'Premium', '이용권': 'Passes', '결제하고 열람하기': 'Pay & unlock',
    '이용 중 · 추가 구매': 'Active · buy again', '별 포인트': 'Star points',
    '무료 / 유료 구분': 'Free vs paid', '내 권한': 'My access', '결제 내역': 'Payments',
    '해지 · 환불': 'Cancel & refund', '구독 해지 (1클릭)': 'Cancel subscription (1 click)',
    '환불 신청 (7일 이내)': 'Request refund (7 days)', '결제 확인': 'Confirm payment',
    '데모 결제하기': 'Pay (demo)', '환불 규정': 'Refund policy', '결제 연동 안내': 'Payment integration',
    '로그인': 'Log in', '로그아웃': 'Log out', '회원가입': 'Sign up', '계정': 'Account',
    '이용약관': 'Terms', '개인정보처리방침': 'Privacy',
    /* 사주 */
    '정통 사주 리포트': 'Full saju report', '무료 미리보기': 'Free preview', 'PREMIUM 열람': 'PREMIUM',
    '사주팔자 4주 전체': 'Four pillars', '오행 분포': 'Element balance',
    '신살(神煞) · 천간합': 'Spirits & stem combinations', '십신(十神) 분석': 'Ten Gods',
    '운세 5종': 'Five readings', '대운 흐름': 'Major luck cycles', '년 운세': 'year fortune',
    '결제 내역 보기': 'See payments', '리포트 4,900원 열람': 'Unlock report',
    /* 3인·랭킹·기념일 */
    '3인 궁합': '3-way match', '최애 선택': 'Choose bias', '친구 생년월일': "Friend's birth date",
    '삼각 궁합': 'Triangle match', '기운 궁합도': 'Element harmony', '친구 초대': 'Invite a friend',
    '팬덤 랭킹': 'Fandom ranking', '같은 최애 팬 궁합': 'Same-bias fan match', '내 출석 기여': 'My check-in',
    '최애 기념일': 'Bias anniversaries', '즐겨찾기만': 'Favorites only', '기념일 리포트': 'Anniversary report',
    '생일': 'Birthday', '데뷔 기념일': 'Debut anniversary', '모든 그룹': 'All groups',
    /* 기타 */
    '준비 중': 'Coming soon', '저장': 'Save', '추가': 'Add', '삭제': 'Delete',
    '검색': 'Search', '공유하기': 'Share', '이미지 저장': 'Save image', '확인': 'OK',

    '누적': 'total', '관리자': 'Admin', '사이트맵': 'Sitemap', '이용 안내 및 결제': 'Pricing & payment',
    '즐겨찾기 · 출석': 'Favorites · check-in', '오늘 일진과 내 일간의 관계로 보는 하루': 'Your day, read from today iljin',
    '단건은 필요한 만큼만, 구독은 전체 무제한 + 광고 제거': 'Buy what you need, or go unlimited',
    '상세 궁합 1,900원 · 정통 사주 4,900원 · 구독 6,900원': 'Detailed 1,900 · Saju 4,900 · Monthly 6,900 KRW',
    '재미로 보는 가상 궁합(실제 인물·소속사와 무관)': 'Entertainment-only fictional compatibility',
    '1일 1장': '1 free/day', '1일': '1 day', '무료': 'Free', 'NEW': 'NEW'
  };

  var lang = 'ko';
  try {
    var st = global.localStorage;
    var raw = st && st.getItem('kpf.lang');
    if (raw === 'en' || raw === 'ko') lang = raw;
  } catch (e) { }

  function t(ko) {
    if (lang !== 'en') return ko;
    return EN[ko] !== undefined ? EN[ko] : ko;
  }
  function set(l) {
    lang = l === 'en' ? 'en' : 'ko';
    try { global.localStorage.setItem('kpf.lang', lang); } catch (e) { }
    if (S() && S().setSetting) S().setSetting('lang', lang);
    if (global.document) {
      global.document.documentElement.setAttribute('lang', lang);
      global.document.documentElement.setAttribute('data-lang', lang);
    }
  }
  function current() { return lang; }
  function isEN() { return lang === 'en'; }

  /* 문서 내 [data-i18n] 요소를 현재 언어로 채웁니다. */
  function apply(root) {
    var doc = root || global.document;
    if (!doc) return;
    var nodes = doc.querySelectorAll('[data-i18n]');
    Array.prototype.forEach.call(nodes, function (el) {
      var ko = el.getAttribute('data-i18n');
      el.textContent = t(ko);
    });
    doc.documentElement.setAttribute('lang', lang);
  }


  /* ---------- DOM 번역 (동적 렌더 포함) ---------- */
  var _observer = null;
  function translateTextNode(node) {
    var raw = node.nodeValue;
    if (!raw) return;
    var key = raw.trim();
    if (!key) return;
    var en = EN[key];
    if (en && en !== key) {
      node.nodeValue = raw.replace(key, en);
      return;
    }
    /* 숫자 + 단위 */
    var comp = key.match(/^(\d[\d,]*)\s*명\s*·\s*(\d[\d,]*)\s*개 그룹에서 찾기$/);
    if (comp) { node.nodeValue = raw.replace(key, comp[1] + ' idols · ' + comp[2] + ' groups'); return; }
    var m = key.match(/^(\d[\d,]*)\s*(명|점|일|원|개|장|건)$/);
    if (m) {
      var unit = { '명': '', '점': ' pts', '일': ' days', '원': ' KRW', '개': '', '장': '', '건': '' }[m[2]];
      node.nodeValue = raw.replace(key, m[1] + unit);
    }
  }
  function translateDom(root) {
    if (lang !== 'en') return;
    var host = root || document.body;
    if (!host) return;
    var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(translateTextNode);
    var attrs = host.querySelectorAll ? host.querySelectorAll('[placeholder],[aria-label]') : [];
    Array.prototype.forEach.call(attrs, function (el) {
      ['placeholder', 'aria-label'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && EN[v.trim()]) el.setAttribute(a, EN[v.trim()]);
      });
    });
  }
  function watch() {
    if (lang !== 'en' || _observer || !global.MutationObserver || !global.document) return;
    translateDom(document.body);
    _observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) translateDom(n);
          else if (n.nodeType === 3) translateTextNode(n);
        });
      });
    });
    _observer.observe(document.body, { childList: true, subtree: true });
  }

  global.KPF = global.KPF || {};
  global.KPF.i18n = { t: t, set: set, current: current, isEN: isEN, apply: apply, translateDom: translateDom, watch: watch, EN: EN };
})(typeof window !== 'undefined' ? window : globalThis);
