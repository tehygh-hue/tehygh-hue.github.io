import sys
p = 'assets/js/core/saju.js'
s = open(p, encoding='utf-8').read()
fails = []


def rep(old, new, n=1):
    global s
    if old not in s:
        fails.append(old[:60])
        return
    s = s.replace(old, new, n)


# 1) 지역화 헬퍼
rep("""  var A = global.KPF.astro;""",
    """  var A = global.KPF.astro;

  /* i18n 사전이 있으면 그 언어 문장, 없으면 코드의 한국어 원문.
     (내부 계산값은 한국어 그대로 두고 화면에 낼 때만 바꿉니다.) */
  function Tr(key, vars, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, vars, ko); } catch (e) { return ko; }
  }
  function elT(e) {
    var M = global.KPF && global.KPF.messages;
    try { return M && M.elem ? M.elem(e) : e; } catch (x) { return e; }
  }
  function godDesc(god) {
    var d = TEN_GODS[god];
    return d ? Tr('dyn.god.' + god + '.desc', null, d.desc) : '';
  }
  function godShort(god) {
    var d = TEN_GODS[god];
    return d ? Tr('dyn.god.' + god + '.short', null, d.short) : '';
  }
  function godName(god) {
    return Tr('dyn.god.' + god + '.name', null, god);
  }
  function sinsalName(key) {
    var d = SINSAL_DEF[key];
    return d ? Tr('dyn.sinsal.' + key + '.name', null, d.name) : '';
  }
  function strengthText(strength) {
    var v = String(strength || '');
    var k = v.indexOf('신약') === 0 ? 'weak' : v.indexOf('신강') === 0 ? 'strong' : 'mid';
    return Tr('dyn.strength.' + k, null, strength);
  }""")

# 2) 경고 문구
rep("""      warnings.push('태어난 날이 절입일(' + termName + ')입니다. 태어난 시간을 모르면 월주가 하루 차이로 달라질 수 있어, 시간 입력을 권합니다.');""",
    """      warnings.push(Tr('dyn.warn.solarTerm', { term: termName },
        '태어난 날이 절입일(' + termName + ')입니다. 태어난 시간을 모르면 월주가 하루 차이로 달라질 수 있어, 시간 입력을 권합니다.'));""")
rep("""      warnings.push('입력한 음력 ' + m + '월은 윤달이 없어 평달로 계산했습니다.');""",
    """      warnings.push(Tr('dyn.warn.leapMonth', { m: m }, '입력한 음력 ' + m + '월은 윤달이 없어 평달로 계산했습니다.'));""")

# 3) 용신 이유
rep("""    var reason = strength.indexOf('신약') === 0
      ? '나의 기운이 약한 편이라, 나를 살려 주는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 배움·사람·휴식으로 기운을 채우면 좋습니다.'
      : strength.indexOf('신강') === 0
        ? '나의 기운이 강한 편이라, 밖으로 쓰는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 표현하고 움직이며 기운을 빼는 쪽이 좋습니다.'
        : '다섯 기운이 비교적 고르지만 ' + ELEMENTS[cand] + ' 기운이 가장 얇아, 이를 채우는 게 좋습니다.';""",
    """    var reason = strength.indexOf('신약') === 0
      ? Tr('dyn.yongsin.weak', { el: elT(ELEMENTS[cand]) },
        '나의 기운이 약한 편이라, 나를 살려 주는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 배움·사람·휴식으로 기운을 채우면 좋습니다.')
      : strength.indexOf('신강') === 0
        ? Tr('dyn.yongsin.strong', { el: elT(ELEMENTS[cand]) },
          '나의 기운이 강한 편이라, 밖으로 쓰는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 표현하고 움직이며 기운을 빼는 쪽이 좋습니다.')
        : Tr('dyn.yongsin.even', { el: elT(ELEMENTS[cand]) },
          '다섯 기운이 비교적 고르지만 ' + ELEMENTS[cand] + ' 기운이 가장 얇아, 이를 채우는 게 좋습니다.');""")

# 4) 섹션(연애운 등) — 제목·본문을 사전으로
rep("""    love: {
      title: '연애운',""",
    """    love: {
      title: '연애운',
      key: 'love',""")
rep("""    money: {
      title: '재물운',""",
    """    money: {
      title: '재물운',
      key: 'money',""")
rep("""    work: {
      title: '직장운',""",
    """    work: {
      title: '직장운',
      key: 'work',""")
rep("""    marriage: {
      title: '결혼운',""",
    """    marriage: {
      title: '결혼운',
      key: 'marriage',""")
rep("""    destiny: {
      title: '인연운',""",
    """    destiny: {
      title: '인연운',
      key: 'destiny',""")
rep("""    daeun: {
      title: '대운 흐름',""",
    """    daeun: {
      title: '대운 흐름',
      key: 'daeun',""")

rep("""  function buildSections(s) {
    return Object.keys(SAJU_TEXTS).map(function (key) {
      var def = SAJU_TEXTS[key];
      var ov = textOverride && textOverride[key];
      return {
        key: key,
        title: (ov && ov.title) || def.title,
        body: (ov && ov.body) || def.body(s),
        score: key === 'daeun' ? null : salScore(s, key)
      };
    });
  }""",
    """  function buildSections(s) {
    return Object.keys(SAJU_TEXTS).map(function (key) {
      var def = SAJU_TEXTS[key];
      var ov = textOverride && textOverride[key];
      var score = key === 'daeun' ? null : salScore(s, key);
      var koBody = def.body(s);
      var vars = {
        score: score, el: elT(s.dayMaster.element), day: godName(s.tenGodOf ? '' : ''), style: loveStyle(s),
        sal: (s.sinsal || []).map(function (x) { return sinsalName(x.key); }).join(' · '),
        best: bestDaeun(s), dir: s.daeun.forward ? Tr('dyn.section.daeun.forward', null, '순행') : Tr('dyn.section.daeun.backward', null, '역행'),
        startAge: s.daeun.startAge
      };
      return {
        key: key,
        title: (ov && ov.title) || Tr('dyn.section.' + key + '.title', null, def.title),
        body: (ov && ov.body) || Tr('dyn.section.' + key + '.body', vars, koBody),
        score: score
      };
    });
  }
  function loveStyle(s) {
    var map = { '목': 'wood', '화': 'fire', '토': 'earth', '금': 'metal', '수': 'water' };
    return Tr('dyn.section.love.style.' + (map[s.dayMaster.element] || 'earth'), null, '');
  }
  function bestDaeun(s) {
    var d = s.daeun;
    var best = d.list.slice().sort(function (a, b) { return b.score - a.score; })[0] || {};
    return (best.age !== undefined ? best.age + '~' + best.ageEnd + '(' + best.ganji + ' · ' + best.tenGod + ')' : '');
  }""")

# 5) 연·월 운세 요약
rep("""      summary: dateParts.y + '년 ' + ym.year.name + '년은 ' + saju.dayMaster.name + ' 일간에게 ' +
        god + '의 기운이 들어오는 해입니다. ' + TEN_GODS[god].desc""",
    """      summary: Tr('dyn.yearSummary', { y: dateParts.y, ganji: ym.year.name, name: saju.dayMaster.name, god: god },
        dateParts.y + '년 ' + ym.year.name + '년은 ' + saju.dayMaster.name + ' 일간에게 ' +
        god + '의 기운이 들어오는 해입니다. ' + godDesc(god))""")
rep("""      summary: dateParts.m + '월(' + ym.month.name + '월)은 ' + god + '의 달입니다. ' + TEN_GODS[god].desc""",
    """      summary: Tr('dyn.monthSummary', { m: dateParts.m, ganji: ym.month.name, god: god },
        dateParts.m + '월(' + ym.month.name + '월)은 ' + god + '의 달입니다. ' + godDesc(god))""")

# 6) 내보내기
rep("""    setTextOverride: setTextOverride, resourceOf: resourceOf, outputOf: outputOf, wealthOf: wealthOf, officerOf: officerOf""",
    """    setTextOverride: setTextOverride, resourceOf: resourceOf, outputOf: outputOf, wealthOf: wealthOf, officerOf: officerOf,
    godDesc: godDesc, godShort: godShort, godName: godName, sinsalName: sinsalName, strengthText: strengthText, elT: elT,
    loveStyle: loveStyle, Tr: Tr""")

if fails:
    print('FAILED:', fails)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('ok')
