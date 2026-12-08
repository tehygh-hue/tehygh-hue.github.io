import sys
p = 'assets/js/pages/fortune.js'
s = open(p, encoding='utf-8').read()
fails = []


def rep(old, new):
    global s
    if old not in s:
        fails.append(old[:50])
        return
    s = s.replace(old, new, 1)


rep("  function t(k, vars) { return I ? I.t(k, vars) : k; }",
    "  function t(k, vars) { return I ? I.t(k, vars) : k; }\n  /* 사전에 없으면 코드의 한국어 원문 */\n  function T(k, vars, ko) { return I ? I.tr(k, vars, ko) : ko; }")

rep("""'<div class="weather-badge" aria-label="' + esc(weather.word) + '">'""",
    """'<div class="weather-badge" aria-label="' + esc(t(weather.key)) + '">'""")

rep("""원래 쓰는 말은 접기 안에서만 보여 드려요. 화면의 쉬운 말을 눌러도 설명이 나옵니다.""",
    """' + esc(T('dyn.fortune.origNote', null, '원래 쓰는 말은 접기 안에서만 보여 드려요. 화면의 쉬운 말을 눌러도 설명이 나옵니다.')) + '""")

rep("""<b class="tiny">' + saju.dayMaster.name + '(' + saju.dayMaster.hanja + ') · ' + saju.dayMaster.element + '</b>""",
    """<b class="tiny">' + esc(isKo() ? saju.dayMaster.name : saju.dayMaster.hanja) + '(' + saju.dayMaster.hanja + ') · ' + esc(EL(saju.dayMaster.element)) + '</b>""")

rep("""<b class="tiny">' + esc(f.ganji.name) + '(' + esc(f.ganji.hanja) + ') · ' + esc(f.ganji.stemElem) + '·' + esc(f.ganji.branchElem) + '</b>""",
    """<b class="tiny">' + esc(isKo() ? f.ganji.name : f.ganji.hanja) + '(' + esc(f.ganji.hanja) + ') · ' + esc(EL(f.ganji.stemElem)) + '·' + esc(EL(f.ganji.branchElem)) + '</b>""")

rep("""<b class="tiny">' + esc(f.tenGod) + '</b>""",
    """<b class="tiny">' + esc(T('dyn.god.' + f.tenGod + '.name', null, f.tenGod)) + '</b>""")

rep("""<b class="tiny">' + esc(f.branchRelation.label) + '</b>""",
    """<b class="tiny">' + esc(T('dyn.branch.' + f.branchRelation.type, null, f.branchRelation.label)) + '</b>""")

rep("""'<a class="btn grow ghost" href="saju.html">사주 리포트 →</a>' +""",
    """'<a class="btn grow ghost" href="saju.html">' + esc(T('dyn.fortune.sajuLink', null, '사주 리포트 →')) + '</a>' +""")

rep("""<div class="section-head"><h2>오늘 궁합 좋은 아이돌 TOP 3</h2><a href="idols.html">전체 →</a></div>' +""",
    """<div class="section-head"><h2>' + esc(T('dyn.fortune.top3', null, '오늘 궁합 좋은 아이돌 TOP 3')) + '</h2><a href="idols.html">' + esc(T('dyn.fortune.seeAll', null, '전체 →')) + '</a></div>' +""")

rep("""'<div class="r" style="color:var(--pink-2);font-weight:800;font-size:16px">' + x.c.total + '점</div>' +""",
    """'<div class="r" style="color:var(--pink-2);font-weight:800;font-size:16px">' + esc(T('dyn.score', { n: x.c.total }, x.c.total + '점')) + '</div>' +""")

rep("""    var labels = { year: '해', month: '달', day: '나', hour: '시간' };""",
    """    var labels = { year: T('dyn.pillar.year', null, '해'), month: T('dyn.pillar.month', null, '달'), day: T('dyn.pillar.day', null, '나'), hour: T('dyn.pillar.hour', null, '시간') };""")

rep("""<span class="pillar-hanja">시간 모름</span>""",
    """<span class="pillar-hanja">' + esc(T('dyn.pillar.unknown', null, '시간 모름')) + '</span>""")

rep("""'<span class="el">' + c.stemElem + '·' + c.branchElem + '</span></div>';""",
    """'<span class="el">' + esc(EL(c.stemElem)) + '·' + esc(EL(c.branchElem)) + '</span></div>';""")

rep("""host.innerHTML = '<div class="section-head"><h2>' + today.y + '년 흐름</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '프리미엄') + '</span></div>' +""",
    """host.innerHTML = '<div class="section-head"><h2>' + esc(T('dyn.yearFlow', { y: today.y }, today.y + '년 흐름')) + '</h2><span class="tiny muted">' + (unlocked ? esc(T('dyn.openable', null, '열람 가능')) : t('common.premium')) + '</span></div>' +""")

rep("""'<div class="row between"><b style="font-size:14px">올해의 결 · ' + esc(yf.tenGod) + '</b>' +""",
    """'<div class="row between"><b style="font-size:14px">' + esc(T('dyn.yearTheme', { god: T('dyn.god.' + yf.tenGod + '.name', null, yf.tenGod) }, '올해의 결 · ' + yf.tenGod)) + '</b>' +""")

rep("""올해와 이번 달의 큰 흐름은 사주 리포트에서 이어서 볼 수 있어요.""",
    """' + esc(T('dyn.yearLockedNote', null, '올해와 이번 달의 큰 흐름은 사주 리포트에서 이어서 볼 수 있어요.')) + '""")

rep("""ui.lockBox('올해·이번 달 흐름', '나에게 필요한 기운과 10년 단위 큰 흐름까지 함께 봅니다.', 'saju', '리포트 열기')) +""",
    """ui.lockBox(T('dyn.lockYearTitle', null, '올해·이번 달 흐름'), T('dyn.lockYearBody', null, '나에게 필요한 기운과 10년 단위 큰 흐름까지 함께 봅니다.'), 'saju', T('dyn.lockYearCta', null, '리포트 열기'))) +""")

rep("""'<span>' + (saju.lack.length ? '부족한 기운: ' + esc(saju.lack.join('·')) : '다섯 기운이 고른 편') + '</span></div>' +""",
    """'<span>' + (saju.lack.length ? esc(T('dyn.lackPre', { list: saju.lack.map(EL).join('·') }, '부족한 기운: ' + saju.lack.join('·'))) : esc(T('dyn.lackBalanced', null, '다섯 기운이 고른 편'))) + '</span></div>' +""")

rep("""<span>' + esc(saju.strength) + ' (' + saju.strengthRatio + '%)</span>' +""",
    """<span>' + esc(strengthText(saju)) + ' (' + saju.strengthRatio + '%)</span>' +""")

rep("""      words: [['기운', m.level === 'good' ? '좋음' : m.level === 'neutral' ? '무난' : '쉬어감']],""",
    """      words: [[T('dyn.share.energyWord', null, '기운'), m.level === 'good' ? t('fortune.weather.good') : m.level === 'neutral' ? t('fortune.weather.ok') : t('fortune.weather.rest')]],""")

rep("""      site: 'kpop-fortune · 오늘의 운세'
    };""",
    """      site: T('dyn.site.fortune', null, 'kpop-fortune · 오늘의 운세')
    };""")

rep("""      site: 'kpop-fortune · 오늘의 운세',""",
    """      site: T('dyn.site.fortune', null, 'kpop-fortune · 오늘의 운세'),""")

rep("""ui.modal({ title: '공유', body: '<p class="small muted">공유 카드를 준비 중이에요.</p>' });""",
    """ui.modal({ title: T('dyn.share.title', null, '공유'), body: '<p class="small muted">' + esc(T('dyn.share.preparing', null, '공유 카드를 준비 중이에요.')) + '</p>' });""")

rep("""  function sajuKey(saju) {""",
    """  /* 신강/중화/신약 → 현재 언어 (내부 값은 한국어 그대로) */
  function strengthText(saju) {
    var v = String(saju.strength || '');
    var k = v.indexOf('신약') === 0 ? 'weak' : v.indexOf('신강') === 0 ? 'strong' : 'mid';
    return T('dyn.strength.' + k, null, saju.strength);
  }

  function sajuKey(saju) {""")

if fails:
    print('FAILED:', fails)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('ok')
