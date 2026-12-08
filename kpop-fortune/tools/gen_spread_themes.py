#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""덕질·학업·직장·인간관계·오늘 뭐 먹지 스프레드와 카드별 테마 해석 생성 (Phase 5-1)

- data/tarot.json 의 spreads 에 5개 스프레드를 추가(없을 때만)
- 각 카드에 themes.fan/study/work/social/food 를 추가(없을 때만)
- 문장은 카드 키워드({kw})를 넣은 톤 가이드(해요체·40자 내외) 템플릿에서 결정적으로 고릅니다.
  이미 값이 있으면 손대지 않으므로 관리자(overrides)에서 고친 문구가 유지됩니다.

사용: python3 tools/gen_spread_themes.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "data", "tarot.json")

SPREADS = [
    {"id": "fan", "name": "덕질 타로", "emoji": "🎤", "desc": "티켓팅·포카·팬싸 운을 한 번에 봅니다.",
     "cards": 3, "positions": ["티켓팅 운", "포카 운", "팬싸 운"],
     "intro": "오늘 내 덕질 운은 어디로 향할까요. 세 자리에 카드를 놓아 봅니다.",
     "closing": "운은 준비한 사람에게 먼저 옵니다. 예매 정보와 계정은 미리 확인해 두세요.",
     "themeKey": "fan"},
    {"id": "study", "name": "학업·시험 타로", "emoji": "📚", "desc": "집중력과 시험운, 지금 필요한 공부법을 봅니다.",
     "cards": 3, "positions": ["지금의 집중력", "시험운", "오늘의 공부법"],
     "intro": "책상 앞에서의 하루를 카드로 정리해 봅니다.",
     "closing": "오늘 한 챕터만 끝내도 내일의 속도가 달라집니다.",
     "themeKey": "study"},
    {"id": "work", "name": "직장·알바 타로", "emoji": "💼", "desc": "업무 흐름, 관계, 이번 주 주의할 점을 봅니다.",
     "cards": 3, "positions": ["업무 흐름", "함께 일하는 사람", "주의할 점"],
     "intro": "오늘의 일 자리에서 필요한 태도를 카드로 봅니다.",
     "closing": "말 한마디를 반 박자 늦추면 하루가 편해집니다.",
     "themeKey": "work"},
    {"id": "social", "name": "인간관계 타로", "emoji": "🤝", "desc": "가까운 사람과의 거리, 먼저 다가갈 타이밍을 봅니다.",
     "cards": 3, "positions": ["지금의 관계 온도", "상대의 속마음", "먼저 할 행동"],
     "intro": "사람 사이의 거리를 카드로 재어 봅니다.",
     "closing": "관계는 정답보다 타이밍이 중요합니다.",
     "themeKey": "social"},
    {"id": "food", "name": "오늘 뭐 먹지", "emoji": "🍽️", "desc": "오늘의 입맛과 기운에 맞는 메뉴를 골라 줍니다.",
     "cards": 1, "positions": ["오늘의 한 끼"],
     "intro": "메뉴 고민을 카드에 맡겨 보세요.",
     "closing": "맛있는 한 끼가 오후의 운을 바꿉니다.",
     "themeKey": "food"},
]

THEMES = {
    "fan": {
        "up": [
            "‘{kw}’ 기운이 오늘 덕질 손끝에 붙어요. 예매 전 좌석표를 한 번만 더 확인하세요.",
            "기다리던 소식이 ‘{kw}’ 쪽에서 와요. 알림을 켜 두면 놓치지 않아요.",
            "포카 교환운이 ‘{kw}’로 열려요. 중복은 미리 정리해 두면 빨라요.",
            "팬싸에서는 ‘{kw}’이 정답이에요. 준비한 한마디를 짧게 말해 보세요.",
            "오늘은 ‘{kw}’ 덕에 응원이 잘 통해요. 직캠 한 편으로 기분을 채워요.",
        ],
        "rev": [
            "‘{kw}’이 흔들려 결제 직전에 실수하기 쉬워요. 카드 정보는 미리 저장해 두세요.",
            "기대가 커져 표를 놓칠 수 있어요. 한 번 실패해도 다음 회차를 보세요.",
            "포카 교환은 약속을 글로 남겨요. ‘{kw}’이 말실수로 새기 쉬운 날이에요.",
            "팬싸 대기 중 초조함이 올라와요. 질문은 하나만 준비해도 충분해요.",
            "덕질에 지출이 몰릴 수 있어요. 오늘 결제는 한 번만 미뤄 보세요.",
        ],
    },
    "study": {
        "up": [
            "‘{kw}’ 기운이 집중을 도와요. 25분 한 세션부터 시작해 보세요.",
            "오늘 외운 건 오래 남아요. ‘{kw}’을 소리 내어 한 번 읽어요.",
            "모르는 부분이 딱 보이는 날이에요. ‘{kw}’ 하나만 붙잡아도 크게 남아요.",
            "시험운이 ‘{kw}’ 쪽으로 열려요. 마지막 정리 노트를 가볍게 봐요.",
            "질문이 잘 통하는 날이에요. ‘{kw}’은 선생님께 바로 물어보세요.",
        ],
        "rev": [
            "‘{kw}’에 마음이 쏠려 진도가 느려요. 휴대폰은 한 시간만 내려놓아요.",
            "완벽하게 하려다 시작을 못 해요. ‘{kw}’은 70%만 하고 넘어가요.",
            "집중이 짧게 끊겨요. 20분 공부·5분 휴식으로 바꿔 보세요.",
            "비교가 공부를 방해해요. ‘{kw}’은 어제의 나와만 비교해요.",
            "졸음이 몰려오면 물 한 잔과 스트레칭이 먼저예요.",
        ],
    },
    "work": {
        "up": [
            "‘{kw}’ 기운으로 일이 정리돼요. 오전에 어려운 일부터 끝내요.",
            "동료와의 호흡이 좋아요. ‘{kw}’을 먼저 말하면 일이 빨라져요.",
            "인정받기 좋은 날이에요. 한 일을 짧게 보고해 두세요.",
            "새 제안이 ‘{kw}’ 쪽에서 와요. 조건은 글로 확인해요.",
            "일이 풀리는 흐름이에요. ‘{kw}’ 하나만 오늘 안에 마무리해요.",
        ],
        "rev": [
            "‘{kw}’에서 오해가 생기기 쉬워요. 확인 질문을 한 번 더 해요.",
            "일이 몰려 판단이 급해져요. ‘{kw}’은 내일 아침으로 미뤄도 돼요.",
            "말투가 세게 들릴 수 있어요. 짧게, 천천히 말해요.",
            "야근보다 정리가 답이에요. ‘{kw}’은 내일로 넘겨요.",
            "감정이 올라와요. 답장은 10분 뒤에 보내요.",
        ],
    },
    "social": {
        "up": [
            "‘{kw}’이 관계를 부드럽게 해요. 먼저 안부를 건네 보세요.",
            "오해가 풀리기 좋은 날이에요. ‘{kw}’을 솔직하게 말해도 괜찮아요.",
            "새 인연이 ‘{kw}’ 쪽에서 와요. 한 번 더 웃어 보세요.",
            "상대가 마음을 열고 있어요. ‘{kw}’은 가볍게 물어보세요.",
            "함께하는 시간이 좋아요. ‘{kw}’ 한 가지를 같이 해 보세요.",
        ],
        "rev": [
            "‘{kw}’에서 작은 오해가 생겨요. 추측보다 확인이 빨라요.",
            "거리를 두고 싶어져요. 그 마음도 괜찮다고 말해 주세요.",
            "말이 앞서 나가요. ‘{kw}’은 한 번 삼키고 말해요.",
            "기대와 다른 반응에 속상할 수 있어요. 상대의 하루도 생각해 봐요.",
            "연락이 늦어져도 괜찮아요. ‘{kw}’은 내일 다시 물어보세요.",
        ],
    },
    "food": {
        "up": [
            "‘{kw}’ 기운에 맞는 담백한 한 끼가 좋아요. 국물 한 그릇이면 충분해요.",
            "오늘 입맛은 ‘{kw}’ 쪽이에요. 따뜻한 메뉴로 골라 보세요.",
            "새로 생긴 가게가 잘 맞아요. ‘{kw}’ 메뉴를 한 번 시켜 봐요.",
            "매운맛이 기분을 살려요. ‘{kw}’은 덜 맵게 주문해요.",
            "함께 먹으면 더 좋아요. ‘{kw}’ 메뉴를 나눠 먹어요.",
        ],
        "rev": [
            "‘{kw}’이 당겨도 과식은 피해요. 반만 남겨도 괜찮아요.",
            "배가 고파 급하게 골라요. ‘{kw}’은 5분 뒤에 결정해요.",
            "기름진 메뉴가 부담돼요. ‘{kw}’은 가볍게 바꿔 봐요.",
            "늦은 시간 식사는 조심해요. ‘{kw}’은 내일로 미뤄요.",
            "입맛이 없으면 ‘{kw}’ 대신 따뜻한 차 한 잔부터요.",
        ],
    },
}


def keyword(card):
    kw = (card.get("keywords") or {}).get("up") or []
    return kw[0] if kw else (card.get("name") or "오늘")


def main():
    with open(PATH, encoding="utf-8") as f:
        data = json.load(f)
    spreads = data.setdefault("spreads", [])
    have = {s["id"] for s in spreads}
    added = 0
    for s in SPREADS:
        if s["id"] not in have:
            spreads.append(s)
            added += 1
    touched = 0
    for i, card in enumerate(data.get("cards") or []):
        themes = card.setdefault("themes", {})
        kw = keyword(card)
        for key, pack in THEMES.items():
            if key in themes:
                continue
            up = pack["up"][i % len(pack["up"])]
            rev = pack["rev"][i % len(pack["rev"])]
            themes[key] = {"upright": up.replace("{kw}", kw), "reversed": rev.replace("{kw}", kw)}
            touched += 1
    data["version"] = int(data.get("version") or 1) + (1 if (added or touched) else 0)
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print("spreads +%d (총 %d) · card themes %d개 추가 · 파일 %s" % (added, len(spreads), touched, PATH))


if __name__ == "__main__":
    main()
