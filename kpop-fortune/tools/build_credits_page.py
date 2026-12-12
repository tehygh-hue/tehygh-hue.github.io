#!/usr/bin/env python3
"""data/photo-credits.json + data/idols.json → credits.html (사진 출처·라이선스 페이지)

CC BY / CC BY-SA 사진은 '저작자 표시 + 라이선스 링크'가 이용 조건이라, 사진을 쓰는 사이트에는
출처 페이지가 있어야 한다. 이 스크립트는 terms.html 의 head/스크립트/레이아웃을 그대로 쓰고
본문(article.doc)만 갈아 끼워 다른 페이지와 같은 모양을 유지한다.

사용: python3 tools/build_photo_credits.py && python3 tools/build_credits_page.py
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def esc(s):
    return html.escape(str(s or ''), quote=True)


def load(name):
    return json.load(open(os.path.join(ROOT, name), encoding='utf-8'))


def build_article(credits, idols):
    groups = {g['id']: g for g in idols['groups']}
    members = {m['id']: m for m in idols['members']}
    rows = []
    by_group = {}
    for mid, c in credits['members'].items():
        m = members.get(mid, {})
        gid = m.get('group', '')
        by_group.setdefault(gid, []).append((m.get('name') or c['name'], c))
    for gid in sorted(by_group, key=lambda g: groups.get(g, {}).get('name', g)):
        gname = groups.get(gid, {}).get('name', gid)
        rows.append('<h3 style="margin:18px 0 6px;font-size:14px">%s</h3>' % esc(gname))
        rows.append('<table class="data"><thead><tr><th>아이돌 · 파일</th><th>저작자</th>'
                    '<th>라이선스</th><th>원본</th></tr></thead><tbody>')
        for name, c in sorted(by_group[gid]):
            lic = esc(c['license'])
            if c.get('licenseUrl'):
                lic = '<a href="%s" target="_blank" rel="noopener">%s</a>' % (esc(c['licenseUrl']), lic)
            src = ('<a href="%s" target="_blank" rel="noopener">Commons</a>' % esc(c['page'])) if c.get('page') else ''
            rows.append(
                '<tr><td>%s<br><span class="tiny muted">%s</span></td><td>%s</td><td>%s</td><td>%s</td></tr>'
                % (esc(name), esc(c['file'][:70]), esc(c['author'] or '(저작자 미상)'), lic, src))
        rows.append('</tbody></table>')

    return """
  <article class="doc">
    <h1>사진 출처 및 라이선스</h1>
    <p class="tiny muted">시행일: 2026년 12월 10일 · 버전 1.0</p>

    <p>이 서비스가 표시하는 아이돌 프로필 사진은 <b>위키미디어 공용(Wikimedia Commons)</b>의 파일을
    그대로 원본 URL로 불러와 표시합니다(가공·합성하지 않음). 파일 대부분은
    <b>크리에이티브 커먼즈 저작자표시(CC BY) 또는 저작자표시-동일조건변경허락(CC BY-SA)</b> 라이선스이며,
    이 라이선스는 저작자 표시와 라이선스 링크를 조건으로 상업적 이용까지 허용합니다.
    아래 목록이 그 저작자 표시입니다.</p>

    <p class="tiny muted" lang="en">All artist profile photos shown on this site are hosted by Wikimedia Commons
    and displayed unmodified via their original file URLs. They are licensed under Creative Commons
    Attribution (CC BY) or Attribution-ShareAlike (CC BY-SA), which permit commercial use provided the
    author and license are credited. The list below is that attribution. Rights holders who want a photo
    removed: write to tehygh@gmail.com and we will take it down.</p>

    <h2>1. 아이돌 프로필 사진</h2>
    <p class="tiny muted">표시 순서는 그룹명 기준입니다. 각 항목의 '원본' 링크에서 파일 문서와 전체 라이선스 문구를 확인할 수 있습니다.</p>
    %s

    <h2>2. 타로 카드</h2>
    <p>라이더-웨이트-스미스 타로(1909, Pamela Colman Smith 작). 미국·EU·영국·한국에서 저작재산권이
    소멸한 퍼블릭 도메인 저작물이며, 위키미디어 공용의 원본 스캔을 사용합니다.
    카드 그림은 가공하지 않고 원본을 그대로 표시합니다.</p>

    <h2>3. 그 밖의 이미지</h2>
    <p>사이트 로고·배경·공유 카드 이미지는 서비스가 직접 제작한 것이거나 AI로 생성한 것입니다.
    아이돌 사진을 합성해 새 이미지를 만들지 않습니다.</p>

    <h2>4. 권리자 요청</h2>
    <p>사진·이름의 게시를 원하지 않는 당사자나 소속사는 tehygh@gmail.com 으로 알려 주시면
    해당 항목을 확인 후 내리겠습니다. <a href="terms.html">이용약관</a> ·
    <a href="privacy.html">개인정보처리방침</a></p>
  </article>
""" % '\n    '.join(rows)


def main():
    credits = load('data/photo-credits.json')
    idols = load('data/idols.json')
    shell = open(os.path.join(ROOT, 'terms.html'), encoding='utf-8').read()

    head_end = shell.index('<body>')
    head = shell[:head_end]
    head = head.replace('<title>이용약관 — K-STAR 사주</title>', '<title>사진 출처 및 라이선스 — K-STAR 사주</title>')
    head = head.replace('content="K-STAR 사주 서비스 이용약관, 결제·청약철회·환불 규정."',
                        'content="K-STAR 사주가 표시하는 아이돌 프로필 사진의 저작자와 라이선스(CC BY / CC BY-SA) 목록."')
    head = head.replace('content="이용약관 — K-STAR 사주"', 'content="사진 출처 및 라이선스 — K-STAR 사주"')
    head = head.replace('terms.html"', 'credits.html"')
    head = head.replace('<link rel="canonical" href="https://tehygh-hue.github.io/kpop-fortune/credits.html">',
                        '<link rel="canonical" href="https://tehygh-hue.github.io/kpop-fortune/credits.html">')

    tail_start = shell.index('<div class="ad-zone"')
    tail = shell[tail_start:]
    article = build_article(credits, idols)

    out = head + '<body>\n<div id="kpf-stars"></div>\n<div class="app">\n  <div id="kpf-header"></div>\n' + article + '</div>\n' + tail
    path = os.path.join(ROOT, 'credits.html')
    open(path, 'w', encoding='utf-8').write(out)
    print('wrote', path, len(out), 'bytes,', len(credits['members']), 'photos')
    return 0


if __name__ == '__main__':
    sys.exit(main())
