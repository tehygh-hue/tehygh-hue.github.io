import sys
p = 'assets/js/core/user.js'
s = open(p, encoding='utf-8').read()
fails = []


def rep(old, new):
    global s
    if old not in s:
        fails.append(old[:70])
        return
    s = s.replace(old, new, 1)


rep("""  function birthForm(host, opts) {""",
    """  /* i18n 사전이 있으면 그 언어 문장, 없으면 코드의 한국어 원문 */
  function Tr(key, vars, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, vars, ko); } catch (e) { return ko; }
  }

  function birthForm(host, opts) {""")

rep("""        '<label>생년월일</label>' +""",
    """        '<label>' + escT(Tr('dyn.birth.label', null, '생년월일')) + '</label>' +""")
rep("""data-cal="solar" class="' + (st.cal === 'solar' ? 'on' : '') + '">양력</button>' +""",
    """data-cal="solar" class="' + (st.cal === 'solar' ? 'on' : '') + '">' + escT(Tr('dyn.birth.solar', null, '양력')) + '</button>' +""")
rep("""data-cal="lunar" class="' + (st.cal === 'lunar' ? 'on' : '') + '">음력</button>' +""",
    """data-cal="lunar" class="' + (st.cal === 'lunar' ? 'on' : '') + '">' + escT(Tr('dyn.birth.lunar', null, '음력')) + '</button>' +""")
rep("""          '<span>윤' + st.m + '월 (이 해에 윤달이 있는 경우만 선택)' + (hasLeapMonth(st.y, st.m) ? '' : ' — 선택 불가') + '</span></label>') +""",
    """          '<span>' + escT(Tr('dyn.birth.leapCheck', { m: st.m }, '윤' + st.m + '월 (이 해에 윤달이 있는 경우만 선택)')) + (hasLeapMonth(st.y, st.m) ? '' : escT(Tr('dyn.birth.leapNa', null, ' — 선택 불가'))) + '</span></label>') +""")
rep("""        '<div class="hint">태어난 시간을 모르면 비워두세요 (시주 제외 + 절입일 경고 표시).</div>' +""",
    """        '<div class="hint">' + escT(Tr('dyn.birth.timeHint', null, '태어난 시간을 모르면 비워두세요 (시주 제외 + 절입일 경고 표시).')) + '</div>' +""")
rep("""        '<summary>고급 설정 · 시간 보정</summary>' +""",
    """        '<summary>' + escT(Tr('dyn.birth.advTitle', null, '고급 설정 · 시간 보정')) + '</summary>' +""")
rep("""<span>진태양시 보정 (−30분, 서울 기준)</span></label>' +""",
    """<span>' + escT(Tr('dyn.birth.trueSolar', null, '진태양시 보정 (−30분, 서울 기준)')) + '</span></label>' +""")
rep("""data-jasi="ya" class="' + (st.jasi === 'ya' ? 'on' : '') + '">야자시 (23시=당일)</button>' +""",
    """data-jasi="ya" class="' + (st.jasi === 'ya' ? 'on' : '') + '">' + escT(Tr('dyn.birth.jasiYa', null, '야자시 (23시=당일)')) + '</button>' +""")
rep("""data-jasi="jo" class="' + (st.jasi === 'jo' ? 'on' : '') + '">조자시 (23시=다음날)</button>' +""",
    """data-jasi="jo" class="' + (st.jasi === 'jo' ? 'on' : '') + '">' + escT(Tr('dyn.birth.jasiJo', null, '조자시 (23시=다음날)')) + '</button>' +""")
rep("""        '<p class="tiny muted" style="margin:8px 0 0">23:00~23:59 출생자의 일주 처리 방식입니다. 모르면 기본값(야자시)을 쓰세요.</p>' +""",
    """        '<p class="tiny muted" style="margin:8px 0 0">' + escT(Tr('dyn.birth.jasiNote', null, '23:00~23:59 출생자의 일주 처리 방식입니다. 모르면 기본값(야자시)을 쓰세요.')) + '</p>' +""")
rep("""'<div class="field" style="margin-bottom:6px"><label>성별 (선택)</label>' +""",
    """'<div class="field" style="margin-bottom:6px"><label>' + escT(Tr('dyn.birth.gender', null, '성별 (선택)')) + '</label>' +""")
rep("""data-g="F" class="' + (st.gender === 'F' ? 'on' : '') + '">여성</button>' +""",
    """data-g="F" class="' + (st.gender === 'F' ? 'on' : '') + '">' + escT(Tr('dyn.birth.female', null, '여성')) + '</button>' +""")
rep("""data-g="M" class="' + (st.gender === 'M' ? 'on' : '') + '">남성</button>' +""",
    """data-g="M" class="' + (st.gender === 'M' ? 'on' : '') + '">' + escT(Tr('dyn.birth.male', null, '남성')) + '</button>' +""")
rep("""data-g="" class="' + (!st.gender ? 'on' : '') + '">선택 안 함</button>' +""",
    """data-g="" class="' + (!st.gender ? 'on' : '') + '">' + escT(Tr('dyn.birth.none', null, '선택 안 함')) + '</button>' +""")
rep("""          '<span>만 14세 이상이며, 생년월일·출생시간의 <b>사주 계산 이용</b>에 동의합니다. (필수) ' +""",
    """          '<span>' + Tr('dyn.birth.consentPre', null, '만 14세 이상이며, 생년월일·출생시간의 ') + '<b>' + escT(Tr('dyn.birth.consentBold', null, '사주 계산 이용')) + '</b>' + escT(Tr('dyn.birth.consentPost', null, '에 동의합니다. (필수) ')) +""")
rep("""'<a href="privacy.html" target="_blank">개인정보처리방침</a> · <a href="terms.html" target="_blank">이용약관</a></span></label>') +""",
    """'<a href="privacy.html" target="_blank">' + escT(Tr('dyn.birth.privacy', null, '개인정보처리방침')) + '</a> · <a href="terms.html" target="_blank">' + escT(Tr('dyn.birth.terms', null, '이용약관')) + '</a></span></label>') +""")
rep("""'<button class="btn primary block" data-save>' + (opts.cta || '이 생년월일로 보기') + '</button>') +""",
    """'<button class="btn primary block" data-save>' + escT(opts.cta || Tr('dyn.birth.cta', null, '이 생년월일로 보기')) + '</button>') +""")

if fails:
    print('FAILED:', fails)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('ok')
