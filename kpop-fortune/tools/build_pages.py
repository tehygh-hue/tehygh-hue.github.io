#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-STAR 사주 정적 페이지 생성기 (헤더/스크립트 포함 일관 빌드)."""
import io, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = '14'
BASE = 'https://tehygh-hue.github.io/kpop-fortune/'

SCRIPTS = [
    'core/guard.js', 'data/idols-default.js', 'data/tarot-default.js',
    'core/astro.js', 'core/saju.js', 'core/store.js', 'core/data.js',
    'core/i18n.js', 'core/api.js', 'core/ui.js', 'core/user.js'
]


LEGAL = ('  <p class="footnote legal"><a href="terms.html">이용약관</a> · <a href="privacy.html">개인정보처리방침</a>'
         ' · <a href="premium.html">결제·환불</a> · 재미로 보는 가상 궁합(실제 인물·소속사와 무관)</p>')


def page(name, title, desc, body, page_script=None, extra_head='', noindex=False, lang='ko'):
    if page_script and page_script != 'pages/static.js' and name != 'index.html' and 'legal' not in body:
        body = body + '\n' + LEGAL
    scripts = SCRIPTS + ([page_script] if page_script else [])
    tags = '\n'.join('  <script defer src="assets/js/%s?v=%s"></script>' % (s, V) for s in scripts)
    head_extra = ''
    if desc:
        head_extra += '  <meta name="description" content="%s">\n' % desc
    if noindex:
        head_extra += '  <meta name="robots" content="noindex,nofollow">\n'
    else:
        head_extra += '  <link rel="canonical" href="%s%s">\n' % (BASE, '' if name == 'index.html' else name)
    html = '''<!doctype html>
<html lang="%s">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>%s</title>
%s  <meta name="theme-color" content="#0B0816">
  <meta property="og:type" content="website">
  <meta property="og:title" content="%s">
  <meta property="og:url" content="%s%s">
  <meta property="og:image" content="%sassets/img/og.png">
%s  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/css/app.css?v=%s">
%s
</head>
<body>
<div id="kpf-stars"></div>
<div class="app">
  <div id="kpf-header"></div>
%s
</div>
<div id="kpf-nav"></div>
</body>
</html>
''' % (lang, title, head_extra, title, BASE, '' if name == 'index.html' else name, BASE, extra_head, V, tags, body)
    with io.open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
        f.write(html)
    print('wrote', name)


FOOT = '''  <p class="footnote">
    이 서비스의 궁합·운세는 사주명리 계산 규칙을 재미로 풀어낸 <b>가상 결과</b>이며, 실제 인물·소속사와 무관합니다.<br>
    사주 계산: 태양 황경 기반 24절기 · 삭망 기반 음양력 변환 · 60갑자 일진 (한국 표준시 Asia/Seoul)<br>
    아이돌 프로필 사진: Wikipedia/Wikimedia 공개 이미지 (상업 이용 시 개별 라이선스 확인 필요)<br>
    <a href="terms.html">이용약관</a> · <a href="privacy.html">개인정보처리방침</a> · <a href="premium.html">이용 안내 및 결제</a> · <a href="admin.html">관리자</a> · <a href="sitemap.xml">사이트맵</a>
  </p>'''


def build():
    # ---------- 홈 ----------
    page('index.html',
         'K-STAR 사주 — K-POP 아이돌 궁합 & AI 운세',
         '사주·명리학으로 계산하는 K-POP 아이돌 궁합과 오늘의 운세, 무료 타로, 정통 사주 리포트. 실제 만세력 엔진으로 오늘의 궁합 점수를 확인하세요.',
         '''  <section class="hero">
    <div class="hero-orb"></div>
    <span class="hero-kicker">✦ 사주·명리학 엔진 v2.0</span>
    <h1>내 사주로 보는<br><span class="grad">최애와의 궁합</span></h1>
    <p class="lead" id="home-sub">생년월일로 계산한 사주팔자와 오늘의 일진으로, 아이돌과의 인연을 숫자로 확인하세요.</p>
  </section>

  <section id="today-strip"></section>
  <div id="streak-host"></div>
  <div id="notice-host"></div>

  <section class="section">
    <div class="entry-grid">
      <a class="entry-card" href="fortune.html" data-reveal>
        <div class="entry-ico">☀️</div><h3>오늘의 운세</h3>
        <p>오늘 일진과 내 일간의 관계로 보는 하루</p><span class="badge">무료</span>
      </a>
      <a class="entry-card" href="idols.html" data-reveal>
        <div class="entry-ico">★</div><h3>최애 아이돌 선택</h3>
        <p><span data-count-members>74</span>명 · <span data-count-groups>11</span>개 그룹에서 찾기</p>
      </a>
      <a class="entry-card" href="match.html" data-reveal>
        <div class="entry-ico">♥</div><h3>오늘의 궁합</h3>
        <p>일간·지지·오행·일진 4단계 계산</p>
      </a>
      <a class="entry-card" href="tarot.html" data-reveal>
        <div class="entry-ico">☾</div><h3>무료 타로</h3>
        <p>7가지 주제, 오늘 1장 무료 · 메이저 22장</p><span class="badge">1일 1장</span>
      </a>
      <a class="entry-card premium" href="saju.html" data-reveal>
        <div class="entry-ico">📜</div><h3>프리미엄 사주</h3>
        <p>용신·신살·대운·연애·재물·직장·결혼운</p><span class="badge">PREMIUM</span>
      </a>
      <a class="entry-card" href="favorites.html" data-reveal>
        <div class="entry-ico">☆</div><h3>즐겨찾기 · 출석</h3>
        <p>찜한 아이돌 점수 변화 · 7일 연속 무료권</p>
      </a>
      <a class="entry-card" href="friends.html" data-reveal>
        <div class="entry-ico">👥</div><h3>3인 궁합</h3>
        <p>나 · 친구 · 최애 삼각 궁합</p><span class="badge">NEW</span>
      </a>
      <a class="entry-card" href="ranking.html" data-reveal>
        <div class="entry-ico">🏆</div><h3>팬덤 랭킹</h3>
        <p>그룹별 오늘 평균 궁합 대항전</p>
      </a>
      <a class="entry-card" href="calendar.html" data-reveal>
        <div class="entry-ico">🎂</div><h3>최애 기념일</h3>
        <p>생일·데뷔일 D-Day 캘린더</p>
      </a>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>오늘의 추천 아이돌</h2><a href="idols.html">전체 보기 →</a></div>
    <div id="recommend" class="idol-grid"></div>
  </section>

  <section class="section">
    <div class="section-head"><h2>오늘의 운세 미리보기</h2><a href="fortune.html">자세히 →</a></div>
    <div id="fortune-teaser" class="card"></div>
  </section>

  <section class="section">
    <a class="card" href="premium.html" style="display:block;background:linear-gradient(150deg,rgba(251,191,36,0.16),rgba(236,72,153,0.10));border-color:rgba(251,191,36,0.35)">
      <div class="row between">
        <div class="grow">
          <div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">PREMIUM</div>
          <h3 style="margin:4px 0;font-size:15.5px">상세 궁합 1,900원 · 정통 사주 4,900원 · 구독 6,900원</h3>
          <p class="small muted" style="margin:0">단건은 필요한 만큼만, 구독은 전체 무제한 + 광고 제거</p>
        </div>
        <span style="font-size:20px;color:var(--gold)">→</span>
      </div>
    </a>
  </section>

''' + FOOT,
         'pages/home.js')

    # ---------- 아이돌 ----------
    page('idols.html',
         '최애 아이돌 찾기 — K-STAR 사주',
         'K-POP 아이돌 중 최애를 찾아 사주 궁합을 확인하세요. 그룹·성별·이름 검색과 실물 프로필 사진.',
         '''  <section style="padding:14px 0 4px">
    <h1 style="margin:0 0 4px;font-size:22px;letter-spacing:-.03em">최애 아이돌 선택</h1>
    <p class="small muted" style="margin:0 0 14px"><span id="idol-count">-</span>명의 아이돌 · 그룹 <span id="group-count">-</span>개</p>
    <div class="search">
      <span>🔍</span>
      <input id="q" type="search" placeholder="이름·그룹으로 검색 (예: 영케이, aespa)" autocomplete="off">
    </div>
    <div class="chips mt12" id="gender-chips">
      <button class="chip on" data-g="all">전체</button>
      <button class="chip" data-g="F">여성</button>
      <button class="chip" data-g="M">남성</button>
      <button class="chip" data-g="fav">찜한 아이돌</button>
    </div>
    <div class="chips chips-scroll" id="group-chips"></div>
    <div class="row between mt8">
      <span class="tiny muted" id="result-count"></span>
      <select class="select" id="sort">
        <option value="popular">인기순</option>
        <option value="name">가나다순</option>
        <option value="group">그룹순</option>
        <option value="birth">생년월일순</option>
      </select>
    </div>
  </section>

  <section class="mt12">
    <div id="idol-grid" class="idol-grid"></div>
    <div id="more-wrap" class="mt16"></div>
    <p id="empty" class="muted small center" style="display:none;padding:30px 0">조건에 맞는 아이돌이 없습니다.</p>
  </section>

  <p class="footnote">아이돌 정보는 공개 프로필 기준이며, 생년월일은 사주 계산에만 사용됩니다. 실제 인물과 무관한 가상 궁합입니다.<br>
  프로필 사진: Wikipedia/Wikimedia 공개 이미지 · 상업 이용 시 개별 라이선스 확인 필요</p>''',
         'pages/idols.js')

    # ---------- 궁합 ----------
    page('match.html', '오늘의 궁합 — K-STAR 사주',
         '사주팔자·오행·일진으로 계산한 오늘의 아이돌 궁합 점수와 상세 분석.',
         '''  <main id="match-root" style="padding:12px 0 0">
    <p class="muted small center" style="padding:40px 0">불러오는 중…</p>
  </main>
  <p class="footnote">사주·명리 규칙으로 계산한 <b>재미용 가상 궁합</b>입니다. 실제 인물·소속사와 무관합니다.</p>''',
         'pages/match.js')

    # ---------- 타로 ----------
    page('tarot.html', '무료 타로 — K-STAR 사주',
         '오늘의 타로, 연애, 짝사랑, 재회, 미래 인연, 금전, 아이돌 궁합까지 7가지 주제. 하루 1장 무료.',
         '''  <main id="tarot-root" style="padding:12px 0 0"></main>
  <p class="footnote">타로는 정해진 해석을 무작위로 뽑는 <b>재미용 콘텐츠</b>입니다. 미래를 확정하지 않습니다.</p>''',
         'pages/tarot.js')

    # ---------- 사주 ----------
    page('saju.html', '정통 사주 리포트 — K-STAR 사주',
         '사주팔자 4주, 십신, 용신, 신살, 대운, 연애·재물·직장·결혼·인연운까지 계산하는 정통 사주 리포트.',
         '''  <main id="saju-root" style="padding:12px 0 0"></main>
  <p class="footnote">사주 계산은 태양 황경 기반 절기와 60갑자 일진(한국 표준시)을 사용합니다. 해석은 전통 명리 규칙을 재미로 풀어낸 것입니다.</p>''',
         'pages/saju-page.js')

    # ---------- 운세 ----------
    page('fortune.html', '오늘의 운세 — K-STAR 사주',
         '오늘의 일진과 내 사주 일간으로 계산한 오늘의 운세. 총운·애정·일·금전과 행운 숫자·색·시간.',
         '''  <main id="fortune-root" style="padding:12px 0 0"></main>
  <p class="footnote">사주명리 계산 규칙으로 만든 <b>재미용 운세</b>입니다. 투자·의료 등 중요한 결정의 근거로 사용하지 마세요.</p>''',
         'pages/fortune.js')

    # ---------- MY ----------
    page('favorites.html', '즐겨찾기 & 내 기록 — K-STAR 사주',
         '찜한 아이돌의 오늘 궁합 점수와 점수 변화, 출석 스트릭, 별 포인트, 성장 기능.',
         '''  <main id="fav-root" style="padding:12px 0 0"></main>''',
         'pages/favorites.js')

    # ---------- 프리미엄 ----------
    page('premium.html', '프리미엄 · 결제 — K-STAR 사주',
         '상세 궁합 1,900원, 정통 사주 4,900원, 기념일 리포트 3,900원, 별 포인트, 월 구독 6,900원. 1클릭 해지·환불.',
         '''  <main id="premium-root" style="padding:12px 0 0"></main>
  <p class="footnote">
    이 사이트의 결제는 <b>데모(모의) 결제</b>입니다. 카드 정보를 수집하지 않으며 실제 금액도 청구되지 않습니다.<br>
    실서비스 전환 시 PG(토스페이먼츠·포트원 등) 결제창 → 서버 승인 검증 → 권한 부여 순서로 교체합니다.
  </p>''',
         'pages/premium.js')

    # ---------- 로그인 ----------
    page('auth.html', '로그인 · 내 정보 — K-STAR 사주',
         '계정, 생년월일, 동의 이력, 결제 권한 관리.',
         '''  <main id="auth-root" style="padding:12px 0 0"></main>
  <p class="footnote">이 MVP는 서버 없이 브라우저(localStorage)에 계정을 저장합니다. 실제 서비스에서는 서버 인증으로 교체해야 합니다.</p>''',
         'pages/auth.js')

    # ---------- 관리자 ----------
    page('admin.html', '관리자 — K-STAR 사주', None,
         '''  <main id="admin-root" style="padding:12px 0 0"></main>''',
         'pages/admin.js', noindex=True)

    # ---------- 3인 궁합 ----------
    page('friends.html', '친구 초대 3인 궁합 — K-STAR 사주',
         '나·친구·최애의 삼각 궁합. 친구를 초대하면 양쪽에 상세 궁합 무료 열람권.',
         '''  <main id="friends-root" style="padding:12px 0 0"></main>
  <p class="footnote">친구 생년월일은 이 브라우저에만 저장되며 서버로 전송되지 않습니다.</p>''',
         'pages/friends.js')

    # ---------- 랭킹 ----------
    page('ranking.html', '팬덤 랭킹 대항전 — K-STAR 사주',
         '그룹별 오늘 평균 궁합과 출석 팬 수로 겨루는 팬덤 랭킹.',
         '''  <main id="ranking-root" style="padding:12px 0 0"></main>
  <p class="footnote">팬 수·출석은 데모 집계입니다. 점수는 사주 엔진 계산값입니다.</p>''',
         'pages/ranking.js')

    # ---------- 기념일 ----------
    page('calendar.html', '최애 기념일 캘린더 — K-STAR 사주',
         '최애의 생일과 그룹 데뷔 기념일 D-Day. 기념일 리포트.',
         '''  <main id="calendar-root" style="padding:12px 0 0"></main>
  <p class="footnote">생일·데뷔일은 공개 프로필 기준이며 변경될 수 있습니다.</p>''',
         'pages/calendar.js')

    # ---------- 약관 ----------
    page('terms.html', '이용약관 — K-STAR 사주', 'K-STAR 사주 서비스 이용약관, 결제·청약철회·환불 규정.',
         TERMS, 'pages/static.js')
    page('privacy.html', '개인정보처리방침 — K-STAR 사주', '생년월일·출생시간 등 개인정보의 수집 항목, 이용 목적, 보관 기간, 이용자 권리.',
         PRIVACY, 'pages/static.js')


TERMS = '''  <article class="doc">
    <h1>이용약관</h1>
    <p class="tiny muted">시행일: 2026년 12월 8일 · 버전 1.0</p>

    <h2>제1조 (목적)</h2>
    <p>이 약관은 K-STAR 사주(이하 "서비스")가 제공하는 사주·궁합·타로 콘텐츠 및 유료 상품의 이용 조건과 절차, 이용자와 서비스의 권리·의무를 정합니다.</p>

    <h2>제2조 (서비스의 성격)</h2>
    <p>서비스의 궁합·운세·타로는 전통 명리·타로 해석 규칙을 재미로 풀어낸 <b>오락 목적의 가상 결과</b>입니다. 실제 인물, 소속사, 미래의 사실을 보장하지 않으며, 의료·법률·투자 등 중요한 의사결정의 근거로 사용할 수 없습니다.</p>
    <p>아이돌 관련 콘텐츠는 팬 응원 목적의 2차 창작물이며, 아이돌 본인이나 소속사와 제휴·후원 관계가 없습니다. 아이돌이 실제로 메시지를 보낸 것처럼 오인될 수 있는 표현은 사용하지 않으며, 모든 메시지에는 "AI가 상상한 응원 메시지 · 본인과 무관" 표기를 붙입니다.</p>

    <h2>제3조 (계정)</h2>
    <p>이용자는 이메일과 비밀번호로 계정을 만들 수 있습니다. 현재 MVP는 계정 정보를 이용자의 브라우저(localStorage)에 저장하며, 기기를 바꾸거나 브라우저 데이터를 삭제하면 계정과 이용 기록이 사라질 수 있습니다.</p>

    <h2>제4조 (유료 상품)</h2>
    <table class="data">
      <thead><tr><th>상품</th><th>가격</th><th>이용 범위</th></tr></thead>
      <tbody>
        <tr><td>오늘의 상세 궁합</td><td>1,900원</td><td>선택한 아이돌 1명 × 결제 당일</td></tr>
        <tr><td>정통 사주 리포트</td><td>4,900원</td><td>본인 사주 리포트 · 30일 열람</td></tr>
        <tr><td>최애 기념일 리포트</td><td>3,900원</td><td>선택한 아이돌 1명 · 30일 열람</td></tr>
        <tr><td>별 포인트</td><td>1,100원~</td><td>타로 추가 뽑기 등 소모성</td></tr>
        <tr><td>프리미엄 구독</td><td>월 6,900원</td><td>전체 상세 궁합·사주 무제한 + 광고 제거 + 최애 3명 알림</td></tr>
      </tbody>
    </table>
    <p>단건 상품은 표시된 범위(아이돌 1명, 당일 또는 30일)로만 열람되며, 전체 무제한 권한을 부여하지 않습니다.</p>

    <h2 id="refund">제5조 (청약철회 및 환불)</h2>
    <ul>
      <li>이용자는 결제일로부터 <b>7일 이내</b>에 청약철회를 할 수 있습니다.</li>
      <li>다만 유료 콘텐츠를 이미 열람한 경우에는 「전자상거래 등에서의 소비자보호에 관한 법률」 제17조 제2항에 따라 청약철회가 제한될 수 있습니다. 이 경우에도 콘텐츠에 하자가 있으면 환불합니다.</li>
      <li>구독은 언제든 <b>버튼 한 번으로 해지</b>할 수 있으며, 해지 후에도 이미 결제한 기간이 끝날 때까지 이용할 수 있습니다. 다음 결제는 이루어지지 않습니다.</li>
      <li>환불은 신청 접수 후 영업일 3일 이내에 결제 수단으로 처리됩니다. 데모 모드에서는 실제 금액이 청구되지 않으므로 환불도 모의 처리됩니다.</li>
      <li>해지·환불 과정에서 추가 결제나 재확인을 강요하는 화면(다크패턴)을 두지 않습니다.</li>
    </ul>

    <h2>제6조 (금지 행위)</h2>
    <p>이용자는 다음 행위를 할 수 없습니다. ① 타인의 개인정보를 무단으로 입력하는 행위 ② 서비스 결과를 실제 아이돌의 발언·의사로 사칭하는 행위 ③ 콘텐츠를 무단 복제·배포·판매하는 행위 ④ 서비스 운영을 방해하는 행위.</p>

    <h2>제7조 (지식재산권)</h2>
    <p>서비스가 만든 화면·문구·이미지의 권리는 서비스 운영자에게 있습니다. 아이돌 이름·그룹명·사진은 각 권리자에게 권리가 있으며, 사진은 Wikipedia/Wikimedia 공개 이미지를 사용합니다. 권리자의 요청이 있으면 즉시 내립니다.</p>

    <h2>제8조 (면책)</h2>
    <p>서비스는 계산 오류·천문 계산의 근사 오차·서비스 중단으로 인한 손해에 대해 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.</p>

    <h2>제9조 (문의)</h2>
    <p>문의: tehygh@gmail.com</p>
  </article>'''

PRIVACY = '''  <article class="doc">
    <h1>개인정보처리방침</h1>
    <p class="tiny muted">시행일: 2026년 12월 8일 · 버전 1.0</p>

    <h2>1. 수집하는 개인정보</h2>
    <table class="data">
      <thead><tr><th>항목</th><th>필수</th><th>이용 목적</th><th>보관</th></tr></thead>
      <tbody>
        <tr><td>이메일, 비밀번호(해시)</td><td>필수</td><td>계정 식별, 권한·기록 유지</td><td>회원 탈퇴 시까지</td></tr>
        <tr><td>생년월일, 출생시간, 성별(선택), 양력/음력·윤달</td><td>필수(성별 선택)</td><td>사주·궁합 계산</td><td>회원 탈퇴 또는 데이터 삭제 시까지</td></tr>
        <tr><td>동의 이력(약관·처리방침·마케팅)</td><td>필수/선택</td><td>동의 사실 확인</td><td>3년</td></tr>
        <tr><td>결제 기록(상품·금액·영수증 번호)</td><td>결제 시</td><td>권한 부여·환불 처리</td><td>5년(전자상거래법)</td></tr>
      </tbody>
    </table>
    <p>카드 번호·CVC 등 결제수단 정보는 <b>수집·저장하지 않습니다</b>. 실서비스에서는 PG사가 직접 처리하고 서비스는 승인 결과만 받습니다.</p>

    <h2>2. 보관 위치와 처리 위탁</h2>
    <p>현재 MVP는 서버가 없어 모든 정보가 <b>이용자의 브라우저(localStorage)</b>에만 저장됩니다. 외부로 전송되지 않으며, 운영자도 열람할 수 없습니다. 브라우저 데이터를 삭제하면 즉시 사라집니다.</p>
    <p>서버 도입 시에는 국내 리전 데이터베이스에 저장하고, 처리 위탁·국외 이전이 발생하면 사전에 고지하고 동의를 받습니다.</p>

    <h2>3. 이용자의 권리</h2>
    <ul>
      <li>내 정보 화면에서 생년월일·이름을 언제든 수정할 수 있습니다.</li>
      <li>"이 브라우저 데이터 전체 삭제"로 계정·기록·결제 기록을 즉시 삭제할 수 있습니다.</li>
      <li>"데이터 내보내기"로 저장된 정보를 JSON으로 받을 수 있습니다.</li>
    </ul>

    <h2>4. 아동의 개인정보</h2>
    <p>만 14세 미만 아동의 가입은 받지 않습니다. 만 14세 미만임이 확인되면 해당 정보를 지체 없이 삭제합니다.</p>

    <h2>5. 아이돌 관련 정보</h2>
    <p>서비스가 표시하는 아이돌의 생년월일·포지션·사진은 공개된 프로필 정보이며, 해당 인물의 사주를 실제로 감정하거나 예측하기 위한 것이 아닙니다. 당사자나 소속사의 요청이 있으면 해당 정보를 즉시 비활성화합니다(관리자 즉시 숨김 기능).</p>

    <h2>6. 쿠키·저장소</h2>
    <p>로그인 유지와 설정(언어, 출석, 타로 횟수)을 위해 브라우저 저장소를 사용합니다. 광고·추적 쿠키는 사용하지 않습니다.</p>

    <h2>7. 문의</h2>
    <p>개인정보 보호 문의: tehygh@gmail.com</p>
  </article>'''


if __name__ == '__main__':
    build()
