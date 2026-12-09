#!/usr/bin/env python3
"""@leeyonggyun2 측 데이터(idols/tarot)를 이 앱 스키마로 병합한다.

주의: 이 스크립트는 data/tarot.json 을 메이저 22장으로 다시 만듭니다.
실행했다면 반드시 이어서 python3 tools/merge_minor_deck.py 를 돌려 78장 덱(마이너 56장)을 복원하세요.

입력
  data/idols.json, data/tarot.json            (우리 기본 데이터: 그룹 메타·mbti·element·advice)
  ../../memory/clones/c8fb8ee7-leeyonggyun2/pickle/2026-12-08-1621/received/0-idols.json
  ../../memory/clones/c8fb8ee7-leeyonggyun2/pickle/2026-12-08-1621/received/1-tarot.json
출력
  data/idols.json, data/tarot.json (정규화 스키마), assets/js/data/*-default.js
"""
import json, io, re, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECV = os.path.join(ROOT, '..', '..', 'memory/clones/c8fb8ee7-leeyonggyun2/pickle/2026-12-08-1621/received')

GROUP_META = {
    'BTS': dict(id='bts', nameKo='방탄소년단', debut='2013-06-13', agency='BIGHIT MUSIC', color='#7C3AED', fandom='ARMY', tags=['3세대', '글로벌']),
    'BLACKPINK': dict(id='blackpink', nameKo='블랙핑크', debut='2016-08-08', agency='YG', color='#EC4899', fandom='BLINK', tags=['3세대', '글로벌']),
    'DAY6': dict(id='day6', nameKo='데이식스', debut='2015-09-07', agency='JYP', color='#F59E0B', fandom='My Day', tags=['밴드', '4세대']),
    'SEVENTEEN': dict(id='seventeen', nameKo='세븐틴', debut='2015-05-26', agency='PLEDIS', color='#38BDF8', fandom='CARAT', tags=['3세대', '자체제작']),
    'Stray Kids': dict(id='straykids', nameKo='스트레이 키즈', debut='2018-03-25', agency='JYP', color='#EF4444', fandom='STAY', tags=['4세대', '글로벌']),
    'aespa': dict(id='aespa', nameKo='에스파', debut='2020-11-17', agency='SM', color='#A78BFA', fandom='MY', tags=['4세대', '메타버스']),
    'IVE': dict(id='ive', nameKo='아이브', debut='2021-12-01', agency='STARSHIP', color='#F472B6', fandom='DIVE', tags=['4세대']),
    'NewJeans': dict(id='newjeans', nameKo='뉴진스', debut='2022-07-22', agency='ADOR', color='#34D399', fandom='Bunnies', tags=['4세대', 'Y2K']),
    'TWICE': dict(id='twice', nameKo='트와이스', debut='2015-10-20', agency='JYP', color='#FBBF24', fandom='ONCE', tags=['3세대', '글로벌']),
    'EXO': dict(id='exo', nameKo='엑소', debut='2012-04-08', agency='SM', color='#14B8A6', fandom='EXO-L', tags=['3세대', '글로벌']),
    'LE SSERAFIM': dict(id='lesserafim', nameKo='르세라핌', debut='2022-05-02', agency='SOURCE MUSIC', color='#818CF8', fandom='FEARNOT', tags=['4세대']),
}

THEME_MAP = {'today': 'today', 'love': 'love', 'crush': 'crush', 'reunion': 'reunion',
             'soulmate': 'destiny', 'money': 'money', 'idolCompatibility': 'idol'}


def load(p):
    with io.open(p, encoding='utf-8') as f:
        return json.load(f)


def main():
    base_idols = load(os.path.join(ROOT, 'data/idols.json'))
    base_tarot = load(os.path.join(ROOT, 'data/tarot.json'))
    their_idols = load(os.path.join(RECV, '0-idols.json'))
    their_tarot = load(os.path.join(RECV, '1-tarot.json'))

    # enrich map from our own data (full Korean name, mbti, tags) by id, then by group+birth
    by_id = {m['id']: m for m in base_idols['members']}
    by_key = {(m['group'], m['birth']): m for m in base_idols['members']}

    groups, seen = [], set()
    members = []
    for m in their_idols:
        meta = GROUP_META.get(m['group'])
        if not meta:
            print('!! unknown group', m['group'])
            continue
        if meta['id'] not in seen:
            seen.add(meta['id'])
            groups.append(dict(id=meta['id'], name=m['group'], nameKo=meta['nameKo'], debut=meta['debut'],
                               agency=meta['agency'], color=meta['color'], fandom=meta['fandom'], tags=meta['tags']))
        old = by_id.get(m['id']) or by_key.get((meta['id'], m['birthDate'])) or {}
        members.append({
            'id': m['id'],
            'group': meta['id'],
            'name': m['name'],
            'nameEn': m.get('nameEn', ''),
            'nameKo': old.get('nameKo', m['name']),
            'birth': m['birthDate'],
            'gender': m['gender'],
            'position': m.get('position', ''),
            'mbti': old.get('mbti', ''),
            'popularity': m.get('popularityScore', 80),
            'photo': old.get('photo', ''),
            'tags': old.get('tags', []),
            'messages': m.get('fandomMessageTemplates', []),
            'source': 'leeyonggyun2'
        })

    # 우리 데이터에만 있던 멤버 보충 (뉴진스 다니엘)
    have = {m['id'] for m in members}
    have_key = {(m['group'], m['birth']) for m in members}
    extras = 0
    for old in base_idols['members']:
        if old['id'] in have or (old['group'], old['birth']) in have_key:
            continue
        gid = old['group']
        if gid not in seen:
            continue
        mm = dict(old)
        mm['messages'] = [
            '오늘 당신의 사주에서 반짝이는 별 하나를 봤어요. 그게 저였으면 좋겠네요.',
            '우리 궁합 점수보다 중요한 건 오늘 하루 당신이 웃었는지예요.',
            '무대 아래에서도 기억하는 사람이 있다는 것, 그거면 충분하죠.'
        ]
        mm['source'] = 'merged-extra'
        members.append(mm)
        extras += 1

    idols = {
        'version': 3,
        'updated': '2026-12-08',
        'source': '자체 기본 데이터 + @leeyonggyun2 제공 데이터(2026-12-08) 병합',
        'note': 'groups[].id 를 members[].group 이 참조합니다. 멤버를 추가할 때 id·group·birth 형식만 맞추면 됩니다.',
        'schema': {
            'member': ['id', 'group', 'name', 'nameEn', 'nameKo', 'birth(YYYY-MM-DD)', 'gender(M|F)', 'position', 'mbti', 'popularity', 'photo', 'tags', 'messages'],
            'aliases': 'birthDate→birth, popularityScore→popularity, nameEn 유지, fandomMessageTemplates→messages 자동 매핑'
        },
        'groups': groups,
        'members': members
    }

    # ---- tarot ----
    base_cards = {c['id']: c for c in base_tarot['cards']}
    cards = []
    for c in their_tarot:
        b = base_cards.get(c['id'], {})
        cards.append({
            'id': c['id'],
            'num': str(c['id']),
            'name': c.get('nameKo') or b.get('name'),
            'en': c.get('name') or b.get('en'),
            'element': b.get('element', ''),
            'keywords': {
                'up': c.get('keywordsUpright') or (b.get('keywords') or {}).get('up', []),
                'rev': c.get('keywordsReversed') or (b.get('keywords') or {}).get('rev', [])
            },
            'upright': c.get('upright') or b.get('upright', ''),
            'reversed': c.get('reversed') or b.get('reversed', ''),
            'advice': b.get('advice', ''),
            'themes': {THEME_MAP[k]: v for k, v in (c.get('themes') or {}).items() if k in THEME_MAP}
        })
    cards.sort(key=lambda x: x['id'])

    spreads = []
    for s in base_tarot['spreads']:
        theme_key = {'today': 'today', 'love': 'love', 'crush': 'crush', 'reunion': 'reunion',
                     'destiny': 'soulmate', 'money': 'money', 'idol': 'idolCompatibility'}[s['id']]
        s2 = dict(s)
        s2['themeKey'] = theme_key
        spreads.append(s2)

    tarot = {
        'version': 3,
        'updated': '2026-12-08',
        'source': '자체 기본 + @leeyonggyun2 제공 (테마별 정·역방향 해석 포함)',
        'note': 'cards[].themes[themeKey] 가 있으면 그 해석을 우선 사용하고, 없으면 카드 기본 upright/reversed 를 씁니다.',
        'spreads': spreads,
        'cards': cards
    }

    with io.open(os.path.join(ROOT, 'data/idols.json'), 'w', encoding='utf-8') as f:
        json.dump(idols, f, ensure_ascii=False, indent=2)
        f.write('\n')
    with io.open(os.path.join(ROOT, 'data/tarot.json'), 'w', encoding='utf-8') as f:
        json.dump(tarot, f, ensure_ascii=False, indent=2)
        f.write('\n')

    def dump_js(path, varname, obj):
        with io.open(path, 'w', encoding='utf-8') as f:
            f.write('/*! 자동 생성 기본 데이터 (data/*.json 을 불러오지 못할 때 사용). 원본 JSON을 고치고 build_data.py 를 다시 실행하세요. */\n')
            f.write('window.%s = ' % varname)
            json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
            f.write(';\n')

    dump_js(os.path.join(ROOT, 'assets/js/data/idols-default.js'), 'KPF_DEFAULT_IDOLS', idols)
    dump_js(os.path.join(ROOT, 'assets/js/data/tarot-default.js'), 'KPF_DEFAULT_TAROT', tarot)

    theme_count = sum(len(c['themes']) * 2 for c in cards)
    print('groups', len(groups), 'members', len(members), '(extras %d)' % extras,
          'cards', len(cards), 'spreads', len(spreads), 'theme readings', theme_count)
    print('with messages', sum(1 for m in members if m.get('messages')))


if __name__ == '__main__':
    main()
