#!/usr/bin/env python3
"""idols.json 의 imageUrl(위키미디어 핫링크)에 대한 저작자·라이선스를 Commons API로 수집해
data/photo-credits.json 을 만든다.

배경: idols.json 의 프로필 사진 307장은 전부 CC BY / CC BY-SA(저작자 표시 필수)인데,
      imageCredit 값이 대부분 "Wikimedia Commons / Public" 으로 잘못 적혀 있고
      화면 어디에도 저작자·라이선스가 표시되지 않는다. CC BY 위반을 고치려면
      먼저 이미지별 저작자/라이선스/원본 페이지 데이터가 필요하다.

사용:
  python3 tools/build_photo_credits.py            # data/photo-credits.json 갱신
  python3 tools/build_credits_page.py             # credits.html 생성(이 파일 다음에)

네트워크: commons.wikimedia.org API, 10건씩 묶어 요청(약 31회).
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'kstar-saju-credits/1.0 (CC BY attribution build; contact tehygh@gmail.com)'}


def title_of(url):
    """핫링크 URL → Commons 파일 제목 (File:...)"""
    p = urllib.parse.urlparse(url)
    if p.netloc == 'commons.wikimedia.org' and 'Special:FilePath' in p.path:
        return 'File:' + urllib.parse.unquote(p.path.split('Special:FilePath/')[1])
    seg = [s for s in p.path.split('/') if s]
    if 'thumb' in seg:
        i = seg.index('thumb')
        return 'File:' + urllib.parse.unquote('/'.join(seg[i + 3:-1]))
    return 'File:' + urllib.parse.unquote(seg[-1])


def strip_tags(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


def fetch(titles):
    info = {}
    for i in range(0, len(titles), 10):
        chunk = titles[i:i + 10]
        url = ('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo'
               '&iiprop=extmetadata|url&titles=' + urllib.parse.quote('|'.join(chunk)))
        req = urllib.request.Request(url, headers=UA)
        j = json.load(urllib.request.urlopen(req, timeout=40))
        norm = {n['to']: n['from'] for n in j['query'].get('normalized', [])}
        for pid, page in j['query']['pages'].items():
            key = norm.get(page['title'], page['title'])
            if 'imageinfo' not in page:
                info[key] = {'missing': True}
                continue
            ii = page['imageinfo'][0]
            em = ii.get('extmetadata', {})
            info[key] = {
                'license': strip_tags(em.get('LicenseShortName', {}).get('value')),
                'licenseUrl': strip_tags(em.get('LicenseUrl', {}).get('value')),
                'author': strip_tags(em.get('Artist', {}).get('value')),
                'usageTerms': strip_tags(em.get('UsageTerms', {}).get('value')),
                'page': ii.get('descriptionurl', ''),
                'download': ii.get('url', ''),
            }
        time.sleep(0.4)  # Commons API 예절
    return info


def main():
    data = json.load(open(os.path.join(ROOT, 'data/idols.json')))
    todo = [(m['id'], m['name'], m['imageUrl']) for m in data['members'] if m.get('imageUrl')]
    uniq = sorted({title_of(u) for _, _, u in todo})
    info = fetch(uniq)

    out = {
        'version': 1,
        'updated': '2026-12-10',
        'source': 'Wikimedia Commons API (imageinfo/extmetadata)',
        'note': ('idols.json imageUrl 의 실제 저작자·라이선스. CC BY 계열은 저작자 표시 + 라이선스 링크가 '
                 '이용 조건입니다. 화면 표시용으로 tools/build_credits_page.py 가 credits.html 을 만듭니다.'),
        'members': {},
    }
    missing = []
    for mid, name, url in todo:
        t = title_of(url)
        rec = info.get(t, {'missing': True})
        if rec.get('missing'):
            missing.append((mid, name, t))
        out['members'][mid] = {
            'name': name,
            'file': t.replace('File:', ''),
            'author': rec.get('author', ''),
            'license': rec.get('license', ''),
            'licenseUrl': rec.get('licenseUrl', ''),
            'page': rec.get('page', ''),
            'imageUrl': url,
        }
    path = os.path.join(ROOT, 'data/photo-credits.json')
    json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    lic = {}
    for v in out['members'].values():
        lic[v['license'] or '(unknown)'] = lic.get(v['license'] or '(unknown)', 0) + 1
    print('wrote', path, '-', len(out['members']), 'members')
    print('licenses:', lic)
    if missing:
        print('NOT ON COMMONS:', missing, file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
