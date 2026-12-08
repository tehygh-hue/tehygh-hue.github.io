#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""아이돌 공개 프로필 사진(Wikipedia/Wikimedia)을 idols.json imageUrl 에 채웁니다.

- 정확한 영어 위키백과 문서 제목 표를 우선 사용 (동명이인 오매칭 방지)
- 문서 대표 이미지(pageimages thumbnail 800px) → 없으면 검색으로 보조
- 429(요청 과다) 시 지수 백오프로 재시도, 요청 간 1.2초 간격
- 실행 중단해도 이미 채운 멤버는 건너뜁니다(재개 가능)

usage: python3 tools/fetch_images.py [--limit N] [--reset]
"""
import io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'data/idols.json')
UA = 'kpop-fortune-mvp/1.0 (fan demo; contact tehygh@gmail.com)'

# 정확한 영어 위키백과 문서 제목
TITLES = {
    'bts-rm': 'RM (rapper)', 'bts-jin': 'Jin (singer)', 'bts-suga': 'Suga', 'bts-jhope': 'J-Hope',
    'bts-jimin': 'Jimin', 'bts-v': 'V (singer)', 'bts-jungkook': 'Jungkook',
    'blackpink-jisoo': 'Jisoo (singer)', 'blackpink-jennie': 'Jennie (singer)',
    'blackpink-rose': 'Rosé (singer)', 'blackpink-lisa': 'Lisa (rapper)',
    'day6-sungjin': 'Sungjin (singer)', 'day6-youngk': 'Young K', 'day6-wonpil': 'Wonpil', 'day6-dowoon': 'Dowoon',
    'seventeen-scoups': 'S.Coups', 'seventeen-jeonghan': 'Jeonghan', 'seventeen-joshua': 'Joshua Hong',
    'seventeen-jun': 'Jun (singer)', 'seventeen-hoshi': 'Hoshi (singer)', 'seventeen-wonwoo': 'Wonwoo',
    'seventeen-woozi': 'Woozi', 'seventeen-dk': 'DK (singer)', 'seventeen-mingyu': 'Kim Mingyu',
    'seventeen-the8': 'The8', 'seventeen-seungkwan': 'Seungkwan', 'seventeen-vernon': 'Vernon (rapper)',
    'seventeen-dino': 'Dino (singer)',
    'skz-bangchan': 'Bang Chan', 'skz-leeknow': 'Lee Know', 'skz-changbin': 'Changbin', 'skz-hyunjin': 'Hyunjin',
    'skz-han': 'Han (rapper)', 'skz-felix': 'Felix (singer)', 'skz-seungmin': 'Seungmin', 'skz-in': 'I.N',
    'aespa-karina': 'Karina (singer)', 'aespa-giselle': 'Giselle (singer)', 'aespa-winter': 'Winter (singer)',
    'aespa-ningning': 'Ningning',
    'ive-yujin': 'Yujin (singer)', 'ive-gaeul': 'Gaeul', 'ive-rei': 'Rei (singer)', 'ive-wonyoung': 'Jang Wonyoung',
    'ive-liz': 'Liz (singer)', 'ive-leeseo': 'Leeseo',
    'newjeans-minji': 'Minji', 'newjeans-hanni': 'Hanni', 'newjeans-haerin': 'Haerin', 'newjeans-hyein': 'Hyein',
    'newjeans-danielle': 'Danielle (singer)',
    'twice-nayeon': 'Nayeon', 'twice-jeongyeon': 'Jeongyeon', 'twice-momo': 'Momo Hirai', 'twice-sana': 'Sana (singer)',
    'twice-jihyo': 'Jihyo', 'twice-mina': 'Mina (singer)', 'twice-dahyun': 'Dahyun', 'twice-chaeyoung': 'Chaeyoung',
    'twice-tzuyu': 'Tzuyu',
    'exo-xiumin': 'Xiumin', 'exo-suho': 'Suho', 'exo-lay': 'Lay Zhang', 'exo-baekhyun': 'Baekhyun',
    'exo-chen': 'Chen (singer)', 'exo-chanyeol': 'Chanyeol', 'exo-dio': 'D.O. (singer)', 'exo-kai': 'Kai (singer)',
    'exo-sehun': 'Sehun',
    'lesserafim-chaewon': 'Kim Chaewon', 'lesserafim-sakura': 'Sakura Miyawaki', 'lesserafim-yunjin': 'Huh Yunjin',
    'lesserafim-kazuha': 'Kazuha Nakamura', 'lesserafim-eunchae': 'Hong Eunchae',
}

_last = [0.0]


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
            print('   ! http', e.code, params.get('titles') or params.get('gsrsearch'))
            return {}
        except Exception as e:
            _last[0] = time.time()
            print('   ! err', e)
            time.sleep(2)
    return {}


def page_image(title, lang='en'):
    data = api({'action': 'query', 'format': 'json', 'titles': title,
                'prop': 'pageimages', 'piprop': 'thumbnail', 'pithumbsize': 800, 'redirects': 1}, lang=lang)
    for _, page in ((data.get('query') or {}).get('pages') or {}).items():
        if 'missing' in page:
            return '', ''
        return (page.get('thumbnail') or {}).get('source', ''), page.get('title', title)
    return '', ''


def search_image(member, group_name):
    name = member.get('nameEn') or member.get('name')
    for q in ['%s %s K-pop singer' % (name, group_name), '%s %s' % (name, group_name), '%s K-pop' % name]:
        data = api({'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q,
                    'gsrlimit': 3, 'prop': 'pageimages', 'piprop': 'thumbnail', 'pithumbsize': 800})
        for _, page in ((data.get('query') or {}).get('pages') or {}).items():
            url = (page.get('thumbnail') or {}).get('source', '')
            if url:
                return url, page.get('title', '')
    return '', ''


def main():
    limit = None
    if '--limit' in sys.argv:
        limit = int(sys.argv[sys.argv.index('--limit') + 1])
    with io.open(PATH, encoding='utf-8') as f:
        d = json.load(f)
    if '--reset' in sys.argv:
        for m in d['members']:
            m['imageUrl'] = ''
            m['imageCredit'] = ''

    groups = {g['id']: g for g in d['groups']}
    done = 0
    for m in d['members']:
        if m.get('imageUrl'):
            continue
        if limit is not None and done >= limit:
            break
        title = TITLES.get(m['id'], '')
        url, got_title = ('', '')
        if title:
            url, got_title = page_image(title)
        if not url:
            url, got_title = search_image(m, groups.get(m['group'], {}).get('name', m['group']))
        if url:
            m['imageUrl'] = url
            m['imageCredit'] = 'Wikipedia/Wikimedia · ' + (got_title or title)
            print('OK  %-22s %s' % (m['id'], got_title or title))
        else:
            print('--  %-22s (no image)' % m['id'])
        done += 1

    with io.open(PATH, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')
    have = sum(1 for m in d['members'] if m.get('imageUrl'))
    print('images: %d / %d' % (have, len(d['members'])))


if __name__ == '__main__':
    main()
