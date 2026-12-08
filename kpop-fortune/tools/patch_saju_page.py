import sys
p = 'assets/js/pages/saju-page.js'
s = open(p, encoding='utf-8').read()
fails = []


def rep(old, new):
    global s
    if old not in s:
        fails.append(old[:70])
        return
    s = s.replace(old, new, 1)


# 헬퍼
rep("""  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('my');""",
    """  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I = KPF.i18n;
  ui.boot('my');
  function T(k, v, ko) { return I ? I.tr(k, v, ko) : ko; }
  function esc(x) { return ui.escapeHtml(x); }
  function isKo() { try { return !I || !I.current || I.current() === 'ko'; } catch (e) { return true; } }""")

rep("""  var LABELS = { year: '년주', month: '월주', day: '일주', hour: '시주' };""",
    """  var LABELS = {
    year: T('dyn.pillarLong.year', null, '년주'), month: T('dyn.pillarLong.month', null, '월주'),
    day: T('dyn.pillarLong.day', null, '일주'), hour: T('dyn.pillarLong.hour', null, '시주')
  };""")

# 사주 없음 화면
rep("""      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">정통 사주 리포트</h1>' +
        '<p class="small muted" style="margin:0 0 16px">생년월일과 태어난 시간으로 사주 네 기둥을 세웁니다. 어려운 용어는 접어 두고 쉬운 말로 먼저 보여 드려요.</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: '사주 보기' });""",
    """      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + esc(T('dyn.saju.title', null, '정통 사주 리포트')) + '</h1>' +
        '<p class="small muted" style="margin:0 0 16px">' + esc(T('dyn.saju.needBirth', null, '생년월일과 태어난 시간으로 사주 네 기둥을 세웁니다. 어려운 용어는 접어 두고 쉬운 말로 먼저 보여 드려요.')) + '</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: T('dyn.saju.cta', null, '사주 보기') });""")

# 음력 줄
rep("""    var lunarLine = saju.lunar ? ('음력 ' + saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day + (saju.lunar.leap ? ' (윤달)' : '') + ' → 양력 ' + saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d) : null;""",
    """    var lunarLine = saju.lunar ? T('dyn.saju.lunarLine', {
      lunar: saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day,
      leap: saju.lunar.leap ? ' ' + T('dyn.saju.leap', null, '윤달') : '',
      solar: saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d
    }, '음력 ' + saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day + (saju.lunar.leap ? ' (윤달)' : '') + ' → 양력 ' + saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d) : null;""")

# 헤더
rep("""      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">정통 사주 리포트</h1>' +
      '<span class="tiny muted">' + (unlocked ? 'PREMIUM 열람' : '무료 미리보기') + '</span>' +""",
    """      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + esc(T('dyn.saju.title', null, '정통 사주 리포트')) + '</h1>' +
      '<span class="tiny muted">' + esc(unlocked ? T('dyn.saju.premiumOpen', null, 'PREMIUM 열람') : T('dyn.saju.freePreview', null, '무료 미리보기')) + '</span>' +""")

# 카드 제목
rep("""      '<h2 style="margin:3px 0 0;font-size:16px">' + saju.dayMaster.element + ' 기운 · ' + saju.zodiac + '띠 <span class="tiny muted">(' + ui.term('일간', '나의 기본 타입') + ')</span></h2></div>' +
      '<button class="btn sm ghost" id="edit-birth">수정</button>' +""",
    """      '<h2 style="margin:3px 0 0;font-size:16px">' + esc(T('dyn.saju.cardTitle', {
        el: SJ.elT(saju.dayMaster.element),
        zodiac: isKo() ? saju.zodiac + '띠' : ''
      }, saju.dayMaster.element + ' 기운 · ' + saju.zodiac + '띠')) + ' <span class="tiny muted">(' + ui.term('일간', '나의 기본 타입') + ')</span></h2></div>' +
      '<button class="btn sm ghost" id="edit-birth">' + esc(T('dyn.edit', null, '수정')) + '</button>' +""")

# 진태양시 / 자시
rep("""      (lunarLine ? '<p class="tiny muted mt8">' + lunarLine + ' · 진태양시 ' + (saju.input.trueSolar ? '보정' : '미보정') + ' · ' + (saju.input.jasi === 'jo' ? '조자시' : '야자시') + '</p>' : '') +""",
    """      (lunarLine ? '<p class="tiny muted mt8">' + esc(lunarLine) + ' · ' + esc(T('dyn.saju.trueSolar', { v: saju.input.trueSolar ? T('dyn.saju.adjusted', null, '보정') : T('dyn.saju.notAdjusted', null, '미보정') }, '진태양시 ' + (saju.input.trueSolar ? '보정' : '미보정'))) + ' · ' + esc(T(saju.input.jasi === 'jo' ? 'dyn.saju.jasiJo' : 'dyn.saju.jasiYa', null, saju.input.jasi === 'jo' ? '조자시' : '야자시')) + '</p>' : '') +""")

# 강약/부족
rep("""      '<div class="row between mt12 tiny muted"><span>' + saju.strength + ' (' + saju.strengthRatio + '%)</span>' +
      '<span>' + (saju.lack.length ? '부족한 기운: ' + saju.lack.join('·') : '다섯 기운이 고른 편') + '</span></div>' +""",
    """      '<div class="row between mt12 tiny muted"><span>' + esc(SJ.strengthText(saju.strength)) + ' (' + saju.strengthRatio + '%)</span>' +
      '<span>' + esc(saju.lack.length ? T('dyn.lackPre', { list: saju.lack.map(SJ.elT).join('·') }, '부족한 기운: ' + saju.lack.join('·')) : T('dyn.lackBalanced', null, '다섯 기운이 고른 편')) + '</span></div>' +""")

# 오행 분포
rep("""      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">다섯 기운의 분포</h2><span class="tiny muted">나무·불·흙·쇠·물</span></div>' +""",
    """      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">' + esc(T('dyn.saju.elementChart', null, '다섯 기운의 분포')) + '</h2><span class="tiny muted">' + esc(T('dyn.saju.elementList', null, '나무·불·흙·쇠·물')) + '</span></div>' +""")

# 용신 카드
rep("""      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + ui.term('용신', '나에게 필요한 기운') + ' · 무료</div>' +""",
    """      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + esc(T('dyn.saju.yongsinKicker', null, '나에게 필요한 기운')) + ' · ' + esc(T('dyn.saju.freeTag', null, '무료')) + '</div>' +""")
rep("""      '<span class="tiny muted">도움 기운 ' + y.heeshin + ' · 피하면 좋은 기운 ' + y.gishin + '</span></div>' +""",
    """      '<span class="tiny muted">' + esc(T('dyn.saju.helpEnergy', { h: SJ.elT(y.heeshin), g: SJ.elT(y.gishin) }, '도움 기운 ' + y.heeshin + ' · 피하면 좋은 기운 ' + y.gishin)) + '</span></div>' +""")
rep("""      '<p class="tiny muted" style="margin:8px 0 0">원래 쓰는 말(용신·인성·식상)은 리포트의 ‘왜 그럴까?’와 툴팁에서 볼 수 있어요.</p>' +""",
    """      '<p class="tiny muted" style="margin:8px 0 0">' + esc(T('dyn.saju.origNote', null, '원래 쓰는 말(용신·인성·식상)은 리포트의 ‘왜 그럴까?’와 툴팁에서 볼 수 있어요.')) + '</p>' +""")

# 신살
rep("""      '<div class="card mt12"><div class="card-head"><h2 style="font-size:14.5px">' + ui.term('신살', '특별한 별') + ' · 기운의 합</h2></div>' +""",
    """      '<div class="card mt12"><div class="card-head"><h2 style="font-size:14.5px">' + esc(T('dyn.saju.sinsalTitle', null, '특별한 별 · 기운의 합')) + '</h2></div>' +""")
rep("""      (saju.sinsal.length ? saju.sinsal.map(function (s) {
        return '<div class="kv"><span>' + s.name + ' <span class="tiny muted">' + s.where.join(', ') + '</span></span><b class="tiny">' + ui.escapeHtml(s.hanja) + '</b></div>';
      }).join('') : '<p class="small muted" style="margin:0">두드러진 신살이 없습니다. 담백한 인연형입니다.</p>') +""",
    """      (saju.sinsal.length ? saju.sinsal.map(function (s) {
        return '<div class="kv"><span>' + esc(SJ.sinsalName(s.key)) + ' <span class="tiny muted">' + esc(s.where.map(function (w) { return T('dyn.pillarShort.' + w, null, w); }).join(', ')) + '</span></span><b class="tiny">' + ui.escapeHtml(s.hanja) + '</b></div>';
      }).join('') : '<p class="small muted" style="margin:0">' + esc(T('dyn.saju.noSinsal', null, '두드러진 신살이 없습니다. 담백한 인연형입니다.')) + '</p>') +""")
rep("""        return '<div class="kv"><span>' + h.name + '</span><b class="tiny muted">' + h.between + '</b></div>';""",
    """        return '<div class="kv"><span>' + esc(isKo() ? h.name : String(h.name).replace(/^[^(]*\\(/, '').replace(/\\)$/, '')) + '</span><b class="tiny muted">' + esc(isKo() ? h.between : String(h.name).replace(/^[^(]*\\(/, '').replace(/\\)$/, '')) + '</b></div>';""")

# 십신 섹션
rep("""      '<div class="section-head"><h2>' + ui.term('십신', '기운의 이름') + ' 분석</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '베타 · 별로 열람') + '</span></div>' +""",
    """      '<div class="section-head"><h2>' + esc(T('dyn.saju.tenGodTitle', null, '기운의 이름 분석')) + '</h2><span class="tiny muted">' + esc(unlocked ? T('dyn.openable', null, '열람 가능') : T('dyn.saju.betaStars', null, '베타 · 별로 열람')) + '</span></div>' +""")
rep("""        '<div class="tagrow">' + Object.keys(saju.tenGodCounts).map(function (k) {
          return '<span class="tag">' + k + ' ' + saju.tenGodCounts[k] + '</span>';
        }).join('') + '</div>' +
        '<p class="small muted" style="margin:12px 0">내 사주에 들어온 기운의 분포입니다. 각 기운의 작용과 보완점은 리포트에서 풀어 드립니다.</p>' +
        ui.lockBox('기운의 이름 · 올해 흐름 전체', '기운 해석, 나의 강약, 올해 운세, 12개월 흐름을 한 번에 열람합니다.', 'saju', '별로 열람하기') +""",
    """        '<div class="tagrow">' + Object.keys(saju.tenGodCounts).map(function (k) {
          return '<span class="tag">' + esc(SJ.godName(k)) + ' ' + saju.tenGodCounts[k] + '</span>';
        }).join('') + '</div>' +
        '<p class="small muted" style="margin:12px 0">' + esc(T('dyn.saju.tenGodLockedNote', null, '내 사주에 들어온 기운의 분포입니다. 각 기운의 작용과 보완점은 리포트에서 풀어 드립니다.')) + '</p>' +
        ui.lockBox(T('dyn.lockTenGodTitle', null, '기운의 이름 · 올해 흐름 전체'), T('dyn.lockTenGodBody', null, '기운 해석, 나의 강약, 올해 운세, 12개월 흐름을 한 번에 열람합니다.'), 'saju', T('dyn.lockTenGodCta', null, '별로 열람하기')) +""")

# 운세 5종
rep("""      '<div class="section-head"><h2>운세 5종</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '프리미엄') + '</span></div>' +
      (unlocked ? sectionList(saju) : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">연애운·재물운·직장운·결혼운·인연운과 10년 단위 큰 흐름은 리포트에 포함됩니다.</p>' +
        ui.lockBox('운세 5종 + 큰 흐름', '나에게 필요한 기운과 특별한 별을 근거로 계산한 5개 운세와 10년 단위 흐름 8개.', 'saju', '리포트 열람하기') + '</div>') +""",
    """      '<div class="section-head"><h2>' + esc(T('dyn.saju.fiveTitle', null, '운세 5종')) + '</h2><span class="tiny muted">' + esc(unlocked ? T('dyn.openable', null, '열람 가능') : T('common.premium', null, '프리미엄')) + '</span></div>' +
      (unlocked ? sectionList(saju) : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">' + esc(T('dyn.saju.fiveLockNote', null, '연애운·재물운·직장운·결혼운·인연운과 10년 단위 큰 흐름은 리포트에 포함됩니다.')) + '</p>' +
        ui.lockBox(T('dyn.lockFiveTitle', null, '운세 5종 + 큰 흐름'), T('dyn.lockFiveBody', null, '나에게 필요한 기운과 특별한 별을 근거로 계산한 5개 운세와 10년 단위 흐름 8개.'), 'saju', T('dyn.lockFiveCta', null, '리포트 열람하기')) + '</div>') +""")

# 대운
rep("""      '<div class="section-head"><h2>' + ui.term('대운', '10년 단위 큰 흐름') + '</h2><span class="tiny muted">10년 단위 8개</span></div>' +
      (unlocked ? daeunTable(saju) : '<div class="card tight"><p class="small muted" style="margin:0">10년 단위 큰 흐름은 리포트 열람 시 확인할 수 있습니다.</p></div>') +""",
    """      '<div class="section-head"><h2>' + esc(T('dyn.saju.daeunTitle', null, '10년 단위 큰 흐름')) + '</h2><span class="tiny muted">' + esc(T('dyn.saju.daeunCount', null, '10년 단위 8개')) + '</span></div>' +
      (unlocked ? daeunTable(saju) : '<div class="card tight"><p class="small muted" style="margin:0">' + esc(T('dyn.saju.daeunLocked', null, '10년 단위 큰 흐름은 리포트 열람 시 확인할 수 있습니다.')) + '</p></div>') +""")

# 연 흐름
rep("""      '<div class="section-head"><h2>' + today.y + '년 흐름</h2></div>' +
      (unlocked ? yearSection(saju) : '<div class="card tight"><p class="small muted" style="margin:0">올해 세운과 월별 흐름은 리포트 열람 시 확인할 수 있습니다.</p></div>') +""",
    """      '<div class="section-head"><h2>' + esc(T('dyn.yearFlow', { y: today.y }, today.y + '년 흐름')) + '</h2></div>' +
      (unlocked ? yearSection(saju) : '<div class="card tight"><p class="small muted" style="margin:0">' + esc(T('dyn.saju.yearLocked', null, '올해 세운과 월별 흐름은 리포트 열람 시 확인할 수 있습니다.')) + '</p></div>') +""")

# 하단 버튼
rep("""      '<a class="btn primary grow" href="premium.html?plan=saju">' + (unlocked ? '내 권한 보기' : '별로 리포트 열람') + '</a>' +
      '<a class="btn grow ghost" href="fortune.html">오늘 운세 →</a>' +""",
    """      '<a class="btn primary grow" href="premium.html?plan=saju">' + esc(unlocked ? T('dyn.saju.myPerm', null, '내 권한 보기') : T('dyn.saju.openReport', null, '별로 리포트 열람')) + '</a>' +
      '<a class="btn grow ghost" href="fortune.html">' + esc(T('dyn.saju.goFortune', null, '오늘 운세 →')) + '</a>' +""")

# 수정 모달
rep("""        title: '생년월일 수정',""",
    """        title: T('dyn.saju.editBirth', null, '생년월일 수정'),""")

# 기둥 표
rep("""      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];""",
    """      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];""")

# 오행 차트
rep("""      return '<div class="ohaeng-row"><span>' + e + '</span>' +""",
    """      return '<div class="ohaeng-row"><span>' + esc(SJ.elT(e)) + '</span>' +""")
rep("""      '<p class="tiny muted mt8">' + elementAdvice(saju) + '</p>';""",
    """      '<p class="tiny muted mt8">' + esc(elementAdvice(saju)) + '</p>';""")

# 오행 조언
rep("""    return '나의 기본 타입은 ' + dayElem + ' 기운이에요. ' +
      (lacking.length ? '부족한 ' + lacking.join('·') + ' 기운을 채우는 색과 공간이 도움이 됩니다.' : '다섯 기운이 고르게 퍼져 있어 균형이 좋습니다.');""",
    """    var el = SJ.elT(dayElem);
    return (lacking.length
      ? T('dyn.saju.elemLack', { el: el, list: lacking.map(SJ.elT).join('·') }, '나의 기본 타입은 ' + dayElem + ' 기운이에요. 부족한 ' + lacking.join('·') + ' 기운을 채우는 색과 공간이 도움이 됩니다.')
      : T('dyn.saju.elemEven', { el: el }, '나의 기본 타입은 ' + dayElem + ' 기운이에요. 다섯 기운이 고르게 퍼져 있어 균형이 좋습니다.'));""")

# 십신 상세
rep("""        return '<div class="kv"><span>' + LABELS[t.pillar] + ' ' + t.target + '</span><b>' + t.name + '</b></div>';""",
    """        return '<div class="kv"><span>' + esc(LABELS[t.pillar]) + ' ' + esc(isKo() ? t.target : t.targetHanja || t.target) + '</span><b>' + esc(SJ.godName(t.name)) + '</b></div>';""")
rep("""        return '<div class="gauge"><span class="muted">' + k + '</span><div class="bar"><i style="width:' + (counts[k] / max * 100) + '%"></i></div><b>' + counts[k] + '</b></div>';""",
    """        return '<div class="gauge"><span class="muted">' + esc(SJ.godName(k)) + '</span><div class="bar"><i style="width:' + (counts[k] / max * 100) + '%"></i></div><b>' + counts[k] + '</b></div>';""")
rep("""      '<p class="small mt12" style="line-height:1.75;margin:12px 0 0">가장 강한 십신은 <b>' + strongest + '</b>(' + (TEN_GOD_GROUP[strongest] || '') + ' 기운)입니다. ' +
      SJ.TEN_GODS[strongest].desc + '</p>' +""",
    """      '<p class="small mt12" style="line-height:1.75;margin:12px 0 0">' + T('dyn.saju.strongest', {
        god: SJ.godName(strongest), group: T('dyn.group.' + (TEN_GOD_GROUP[strongest] || 'self'), null, TEN_GOD_GROUP[strongest] || ''), desc: SJ.godDesc(strongest)
      }, '가장 강한 십신은 ' + strongest + '(' + (TEN_GOD_GROUP[strongest] || '') + ' 기운)입니다. ' + SJ.TEN_GODS[strongest].desc) + '</p>' +""")

# 반응 조언
rep("""  function reactionAdvice(saju) {
    var d = saju.dayMaster.element;
    var map = {
      목: '목(木)은 뻗어 나가는 기운입니다. 계획을 세우고 시작하는 일에서 강점이 나옵니다.',
      화: '화(火)는 드러내는 기운입니다. 표현하고 알리는 일에서 성과가 나옵니다.',
      토: '토(土)는 담아 두는 기운입니다. 중간에서 조율하고 기반을 다지는 일이 맞습니다.',
      금: '금(金)은 끊고 정리하는 기운입니다. 규칙과 정확성이 필요한 일에서 인정받습니다.',
      수: '수(水)는 흐르고 스며드는 기운입니다. 흐름을 읽고 연결하는 일에서 빛납니다.'
    };
    return map[d] + ' 지금은 ' + saju.strength + '이라, 이 기운을 밀어붙일지 눌러 줄지가 운의 방향을 바꿉니다.';
  }""",
    """  var REACTION = {
    목: { key: 'wood', ko: '목(木)은 뻗어 나가는 기운입니다. 계획을 세우고 시작하는 일에서 강점이 나옵니다.' },
    화: { key: 'fire', ko: '화(火)는 드러내는 기운입니다. 표현하고 알리는 일에서 성과가 나옵니다.' },
    토: { key: 'earth', ko: '토(土)는 담아 두는 기운입니다. 중간에서 조율하고 기반을 다지는 일이 맞습니다.' },
    금: { key: 'metal', ko: '금(金)은 끊고 정리하는 기운입니다. 규칙과 정확성이 필요한 일에서 인정받습니다.' },
    수: { key: 'water', ko: '수(水)는 흐르고 스며드는 기운입니다. 흐름을 읽고 연결하는 일에서 빛납니다.' }
  };
  function reactionAdvice(saju) {
    var d = REACTION[saju.dayMaster.element] || REACTION['토'];
    return T('dyn.saju.reaction.' + d.key, { strength: SJ.strengthText(saju.strength) },
      d.ko + ' 지금은 ' + saju.strength + '이라, 이 기운을 밀어붙일지 눌러 줄지가 운의 방향을 바꿉니다.');
  }""")

# 섹션 리스트 점수
rep("""        (s.score !== null && s.score !== undefined ? '<span class="score-pill">' + s.score + '점</span>' : '') + '</div>' +""",
    """        (s.score !== null && s.score !== undefined ? '<span class="score-pill">' + esc(T('dyn.score', { n: s.score }, s.score + '점')) + '</span>' : '') + '</div>' +""")

# 대운 표
rep("""      (saju.daeun.forward ? '순행' : '역행') + ' · 만 ' + saju.daeun.startAge + '세 시작 · 기준 절기 ' + (saju.daeun.boundary || '-') + '</p>' +""",
    """      esc(T('dyn.saju.daeunLine', {
        dir: saju.daeun.forward ? T('dyn.saju.forward', null, '순행') : T('dyn.saju.backward', null, '역행'),
        age: saju.daeun.startAge, b: saju.daeun.boundary || '-'
      }, (saju.daeun.forward ? '순행' : '역행') + ' · 만 ' + saju.daeun.startAge + '세 시작 · 기준 절기 ' + (saju.daeun.boundary || '-'))) + '</p>' +""")
rep("""        return '<div class="daeun-item"><span class="tiny muted">' + d.age + '~' + d.ageEnd + '세</span>' +
          '<b>' + d.ganji + '</b><span class="tiny">' + d.tenGod + ' · ' + d.score + '점</span></div>';""",
    """        return '<div class="daeun-item"><span class="tiny muted">' + esc(T('dyn.saju.ageRange', { a: d.age, b: d.ageEnd }, d.age + '~' + d.ageEnd + '세')) + '</span>' +
          '<b>' + esc(isKo() ? d.ganji : d.ganjiHanja || d.ganji) + '</b><span class="tiny">' + esc(SJ.godName(d.tenGod)) + ' · ' + esc(T('dyn.score', { n: d.score }, d.score + '점')) + '</span></div>';""")

# 연 흐름 표
rep("""      '<div class="row between"><b>' + yf.ganji.name + '년 · ' + yf.tenGod + '</b>' +""",
    """      '<div class="row between"><b>' + esc(T('dyn.saju.yearGanji', { ganji: isKo() ? yf.ganji.name : (yf.ganji.hanja || yf.ganji.name), god: SJ.godName(yf.tenGod) }, yf.ganji.name + '년 · ' + yf.tenGod)) + '</b>' +""")
rep("""      '<table class="data"><thead><tr><th>월</th><th>간지</th><th>십신</th><th>흐름</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + r.m + '월</td><td>' + r.ganji + '</td><td>' + r.god + '</td><td class="muted">' + r.text + '</td></tr>';
      }).join('') +""",
    """      '<table class="data"><thead><tr><th>' + esc(T('dyn.saju.colMonth', null, '월')) + '</th><th>' + esc(T('dyn.saju.colGanji', null, '간지')) + '</th><th>' + esc(T('dyn.saju.colGod', null, '십신')) + '</th><th>' + esc(T('dyn.saju.colFlow', null, '흐름')) + '</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(T('dyn.saju.monthFmt', { m: r.m }, r.m + '월')) + '</td><td>' + esc(isKo() ? r.ganji : (r.ganjiHanja || r.ganji)) + '</td><td>' + esc(SJ.godName(r.god)) + '</td><td class="muted">' + esc(SJ.godShort(r.god)) + '</td></tr>';
      }).join('') +""")

# rows: hanja + short
rep("""      rows.push({ m: m, god: mf.tenGod, ganji: mf.ganji.name, text: SJ.TEN_GODS[mf.tenGod].short });""",
    """      rows.push({ m: m, god: mf.tenGod, ganji: mf.ganji.name, ganjiHanja: mf.ganji.hanja, text: SJ.godShort(mf.tenGod) });""")

if fails:
    print('FAILED:', fails)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('ok')
