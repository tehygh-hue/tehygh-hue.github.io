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
    '재미로 보는 가상 궁합': 'Entertainment-only fictional compatibility'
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

  global.KPF = global.KPF || {};
  global.KPF.i18n = { t: t, set: set, current: current, isEN: isEN, apply: apply, EN: EN };
})(typeof window !== 'undefined' ? window : globalThis);
