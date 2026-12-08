#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""imageUrl 검증·보정: 잘못 매칭된 사진을 지우고 한국어 위키백과 우선으로 다시 채웁니다.

검증 규칙
  - 문서 제목이 그룹명과 같으면(그룹 사진) 무효
  - 문서 제목/요약에 멤버 이름(영문·한글)이 포함되어야 유효
usage: python3 tools/fix_images.py [--limit N]
"""
import io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'data/idols.json')
UA = 'kpop-fortune-mvp/1.0 (fan demo; contact tehygh@gmail.com)'
_last = [0.0]


def clean(s):
    return re.sub(r'[^a-z0-9가-힣]', '', (s or '').lower())


def api(params, lang='en', tries=4):
    url = 'https://%s.wikipedia.org/w/api.php?%s' % (lang, urllib.parse.urlencode(params))
    for attempt in range(tries):
        wait = 1.2 - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=25) as r:
                _last[0] = time.time()
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            _last[0] = time.time()
            if e.code == 429:
                time.sleep(4 * (attempt + 1))
                continue
            return {}
        except Exception:
            _last[0] = time.time()
            time.sleep(2)
    return {}


def page_image(title, lang):
    data = api({'action': 'query', 'format': 'json', 'titles': title, 'redirects': 1,
                'prop': 'pageimages', 'piprop': 'thumbnail', 'pithumbsize': 800}, lang=lang)
    for _, page in ((data.get('query') or {}).get('pages') or {}).items():
        if 'missing' in page:
            return '', ''
        return (page.get('thumbnail') or {}).get('source', ''), page.get('title', title)
    return '', ''


def names_of(m):
    return [clean(m.get('nameEn')), clean(m.get('name')), clean(m.get('nameKo'))]


def valid_title(title, member, group):
    ct = clean(title)
    if not ct:
        return False
    gnames = [clean(group.get('name')), clean(group.get('nameKo'))]
    if ct in gnames:
        return False
    for n in names_of(member):
        if n and len(n) >= 2 and (n in ct or ct in n):
            return True
    return False


def fill(member, group):
    # 1) 한국어 위키백과: 실명/활동명 + 그룹
    for q in ['%s %s' % (member.get('nameKo') or member.get('name'), group.get('nameKo') or group.get('name')),
              '%s 가수' % (member.get('nameKo') or member.get('name'))]:
        data = api({'action': 'query', 'format': 'json', 'list': 'search', 'srsearch': q,
                    'srlimit': 5, 'srprop': 'snippet'}, lang='ko')
        for c in (data.get('query') or {}).get('search', []):
            if not valid_title(c.get('title', ''), member, group):
                continue
            url, title = page_image(c['title'], 'ko')
            if url:
                return url, title
    # 2) 영어 위키백과
    name = member.get('nameEn') or member.get('name')
    for q in ['%s %s singer' % (name, group.get('name')), '%s K-pop' % name]:
        data = api({'act': 1} if False else {'action': 'query', 'format': 'json', 'list': 'search',
                                             'srsearch': q, 'srlimit': 5, 'srprop': 'snippet'}, lang='en')
        for c in (data.get('query') or {}).get('search', []):
            if not valid_title(c.get('title', ''), member, group):
                continue
            url, title = page_image(c['title'], 'en')
            if url:
                return url, title
    return '', ''


def main():
    limit = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 99
    with io.open(PATH, encoding='utf-8') as f:
        d = json.load(f)
    groups = {g['id']: g for g in d['groups']}

    bad = []
    for m in d['members']:
        if not m.get('imageUrl'):
            continue
        credit = m.get('imageCredit', '')
        title = credit.split('·')[-1].strip() if '·' in credit else ''
        if not valid_title(title, m, groups.get(m['group'], {})):
            bad.append(m['id'])
            m['imageUrl'] = ''
            m['imageCredit'] = ''
    print('cleared', len(bad), 'invalid:', ','.join(bad))

    done = 0
    for m in d['members']:
        if m.get('imageUrl') or done >= limit:
            continue
        g = groups.get(m['group'], {})
        url, title = fill(m, g)
        if url:
            m['imageUrl'] = url
            m['imageCredit'] = 'Wikipedia/Wikimedia · ' + (title or '')
            print('OK  %-22s %s' % (m['id'], title))
        else:
            print('--  %-22s (no image)' % m['id'])
        done += 1

    with io.open(PATH, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('images: %d / %d' % (sum(1 for m in d['members'] if m.get('imageUrl')), len(d['members'])))


if __name__ == '__main__':
    main()
