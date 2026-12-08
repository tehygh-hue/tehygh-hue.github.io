#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""idols.json 데이터 품질 보완 (2026-12-08 보고서 4장 '아이돌 데이터 품질').

- name(활동명) / nameKo(본명) / nameEn(영문) / id 규칙 통일
- EXO 9명 · LE SSERAFIM 5명 MBTI 보완(mbtiEstimated=true)
- active · source 필드 정리
- 1인칭 연애 사칭 메시지 → 'AI가 상상한 응원 메시지' 팬 응원형 템플릿으로 전면 교체
- imageUrl 은 tools/fetch_images.py 에서 채웁니다.
"""
import json, io, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'data/idols.json')

NAME_FIX = {
    # id: (name, nameKo)
    'ive-yujin': ('유진', '안유진'),
    'ive-wonyoung': ('원영', '장원영'),
    'exo-xiumin': ('시우민', '김민석'),
    'exo-suho': ('수호', '김준면'),
    'exo-lay': ('레이', '장이씽'),
    'exo-baekhyun': ('백현', '변백현'),
    'exo-chen': ('첸', '김종대'),
    'exo-chanyeol': ('찬열', '박찬열'),
    'exo-dio': ('디오', '도경수'),
    'exo-kai': ('카이', '김종인'),
    'exo-sehun': ('세훈', '오세훈'),
    'lesserafim-chaewon': ('김채원', '김채원'),
    'lesserafim-sakura': ('사쿠라', '미야와키 사쿠라'),
    'lesserafim-yunjin': ('허윤진', '허윤진'),
    'lesserafim-kazuha': ('카즈하', '나카무라 카즈하'),
    'lesserafim-eunchae': ('홍은채', '홍은채'),
}

MBTI_FIX = {
    'exo-xiumin': 'ISTJ', 'exo-suho': 'ISFJ', 'exo-lay': 'ENFJ', 'exo-baekhyun': 'ENFP',
    'exo-chen': 'INFP', 'exo-chanyeol': 'ENFP', 'exo-dio': 'ISTP', 'exo-kai': 'ENFJ',
    'exo-sehun': 'ESFP',
    'lesserafim-chaewon': 'ISTJ', 'lesserafim-sakura': 'ENFJ', 'lesserafim-yunjin': 'ENFP',
    'lesserafim-kazuha': 'ISFP', 'lesserafim-eunchae': 'ESFJ',
}

ID_FIX = {'nj-danielle': 'newjeans-danielle'}

# AI가 상상한 응원 메시지 — 아이돌 본인의 발언/연애 감정이 아닌 팬 응원형 문구입니다.
# {idol} {group} {elem} 은 결과 화면에서 실제 값으로 치환됩니다.
MESSAGES = [
    "오늘 {idol}의 무대가 당신의 하루에 작은 힘이 되면 좋겠어요.",
    "{group} 팬으로서 오늘도 응원할게요. 무리하지 말고 챙겨 먹어요!",
    "당신의 사주에 {elem} 기운이 필요한 날이에요. {idol}의 노래로 충전해 보세요.",
    "좋아하는 마음은 오래 갈수록 좋아요. 오늘은 {idol}의 무대 하나만 챙겨 봐요.",
    "{idol}의 {elem} 기운이 오늘 당신의 선택을 도와줄 거예요. 가볍게 시작해 보세요.",
    "{group} 응원은 한 걸음 떨어져서도 충분히 따뜻해요.",
    "오늘 하루도 수고했어요. {idol}의 노래 한 곡으로 마무리해요.",
    "{elem} 기운이 부족한 날엔 따뜻한 차 한 잔, 그리고 {idol}의 플레이리스트.",
    "당신의 하루가 먼저예요. {idol}은 응원해 줄 때 가장 빛나니까요.",
    "덕질은 오래 보는 게 제일 좋아요. 오늘은 천천히 쉬어가요.",
    "{idol}의 무대를 기다리는 마음만으로도 오늘은 충분해요.",
    "사주는 재미로, 응원은 진심으로. 오늘도 {group} 화이팅!",
    "오늘의 기운이 {elem}이라면, {idol}의 곡 중 하나를 골라 들어 보세요.",
    "작은 응원이 오래 갑니다. {idol}의 새 소식 하나만 확인해요.",
    "{group}의 무대가 있는 날은 하루가 다르죠. 오늘도 응원할게요!",
    "당신의 {elem} 기운을 채워 줄 건 결국 좋아하는 것들이에요.",
    "{idol}의 이름을 떠올리면 웃음이 나는 날, 그게 좋은 날이에요.",
    "재미로 보는 궁합이지만, 응원하는 마음은 진짜예요. 오늘도 {idol}!",
]


def main():
    with io.open(PATH, encoding='utf-8') as f:
        d = json.load(f)

    groups = {g['id']: g for g in d['groups']}
    for i, m in enumerate(d['members']):
        old_id = m['id']
        if old_id in ID_FIX:
            m['id'] = ID_FIX[old_id]
        if old_id in NAME_FIX:
            m['name'], m['nameKo'] = NAME_FIX[old_id]
        if old_id in MBTI_FIX:
            m['mbti'] = MBTI_FIX[old_id]
            m['mbtiEstimated'] = True
        if old_id == 'nj-danielle':
            m['name'] = '다니엘'
            m['nameEn'] = 'Danielle'
            m['nameKo'] = '다니엘 마쉬'
            m['source'] = 'leeyonggyun2'
        # 표시 이름 규칙: name=활동명, nameEn=영문 활동명
        if not m.get('nameEn'):
            m['nameEn'] = m['name']
        if not m.get('mbti'):
            m['mbti'] = ''
        m['active'] = m.get('active', True) is not False
        m['source'] = m.get('source') or 'merge'
        if m['source'] == 'merged-extra':
            m['source'] = 'merge'
        # 메시지: 팬 응원형 템플릿 3개로 교체 (개인별로 다른 조합)
        picks = []
        for k in range(3):
            picks.append(MESSAGES[(i * 5 + k * 7) % len(MESSAGES)])
        m['messages'] = picks
        # 그룹명(치환용)은 저장하지 않고 런타임에서 채웁니다.
        m.setdefault('imageUrl', '')
        m.setdefault('imageCredit', '')

    # 그룹 표기 정리
    for g in d['groups']:
        g.setdefault('active', True)

    d['version'] = max(int(d.get('version', 3)) + 1, 4)
    d['updated'] = '2026-12-08'
    d['source'] = '자체 기본 데이터 + @leeyonggyun2 제공 데이터(2026-12-08) 병합'
    d['note'] = ('groups[].id 를 members[].group 이 참조합니다. name=활동명, nameKo=본명, nameEn=영문 활동명, '
                 'id=그룹-영문. messages 는 AI가 상상한 팬 응원 문구이며 아이돌 본인의 발언이 아닙니다.')
    d['schema'] = {
        'member': ['id', 'group', 'groups', 'name', 'nameEn', 'nameKo', 'birth(YYYY-MM-DD)', 'gender(M|F)',
                   'position', 'mbti', 'mbtiEstimated', 'popularity', 'imageUrl', 'imageCredit', 'active',
                   'source', 'tags', 'messages'],
        'aliases': 'birthDate→birth, popularityScore→popularity, image→imageUrl, fandomMessageTemplates→messages'
    }

    with io.open(PATH, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('members', len(d['members']), 'groups', len(d['groups']))


if __name__ == '__main__':
    main()
