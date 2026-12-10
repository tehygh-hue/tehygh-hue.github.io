#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""메이저 22장(data/tarot.json) + 마이너 56장(data/minor.json) = 78장 덱 병합.

- 입력: data/tarot.json(메이저·스프레드·덱), data/minor.json(마이너 56장 원본)
- 출력: data/tarot.json(cards 78장), assets/js/data/tarot-default.js
- data/minor.json 은 조합 엔진(KStarTarot.init)의 입력으로도 그대로 쓰입니다.
- 여러 번 실행해도 안전합니다(기존 minor-* 카드를 지우고 다시 붙입니다).

사용: python3 tools/merge_minor_deck.py
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAROT = os.path.join(ROOT, "data", "tarot.json")
MINOR = os.path.join(ROOT, "data", "minor.json")
DEFAULT_JS = os.path.join(ROOT, "assets", "js", "data", "tarot-default.js")

SUIT_ORDER = ["wands", "cups", "swords", "pentacles"]


def load(path):
    with io.open(path, encoding="utf-8") as f:
        return json.load(f)


def minor_card(m):
    """엔진 원본 카드 → 사이트 카드 스키마 (이름·키워드·해석 한국어 기준)."""
    name = m.get("name") or {}
    essence = (m.get("essence") or {}).get("ko", "")
    advice = (m.get("advice") or {}).get("ko", "")
    kw = m.get("keywords") or {}
    return {
        "id": m["id"],
        "num": str(m.get("num", "")),
        "name": name.get("ko") or m["id"],
        "en": name.get("en") or "",
        "element": m.get("element", ""),
        "arcana": "minor",
        "suit": m.get("suit", ""),
        "rank": m.get("rank", ""),
        "keywords": {"up": list(kw.get("up") or []), "rev": list(kw.get("rev") or [])},
        "upright": essence,
        "reversed": essence,
        "advice": advice,
        "themes": {},
    }


def main():
    tarot = load(TAROT)
    minor = load(MINOR)

    majors = [c for c in tarot["cards"] if not str(c["id"]).startswith("minor-")]
    for c in majors:
        c.setdefault("arcana", "major")
    minors = [minor_card(m) for m in minor["cards"]]
    minors.sort(key=lambda c: (SUIT_ORDER.index(c["suit"]) if c["suit"] in SUIT_ORDER else 9, c["num"].zfill(2)))

    tarot["version"] = 4
    tarot["updated"] = "2026-12-10"
    tarot["note"] = ("78장 덱: 메이저 22장(themes[themeKey] 우선, 없으면 upright/reversed) + "
                     "마이너 56장(완드·컵·소드·펜타클 × 14). 마이너 해석 문장은 조합 엔진"
                     "(assets/js/engine/tarot-compose.js)이 만듭니다. tools/merge_minor_deck.py 로 재생성. "
                     "| 2026-12-10: 78장 전체 이미지를 라이더-웨이트-스미스 1909 원본(퍼블릭 도메인)으로 통일 "
                     "(메이저 tools/fetch_major_rws.py)")
    tarot["cards"] = majors + minors

    with io.open(TAROT, "w", encoding="utf-8") as f:
        json.dump(tarot, f, ensure_ascii=False, indent=2)
        f.write("\n")

    with io.open(DEFAULT_JS, "w", encoding="utf-8") as f:
        f.write("/*! 자동 생성 기본 데이터 (data/*.json 을 불러오지 못할 때 사용). "
                "원본 JSON을 고치고 tools/build_data.py + tools/merge_minor_deck.py 를 다시 실행하세요. */\n")
        f.write("window.KPF_DEFAULT_TAROT = ")
        json.dump(tarot, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    print("cards", len(tarot["cards"]), "(major %d + minor %d)" % (len(majors), len(minors)),
          "spreads", len(tarot["spreads"]))
    print("tarot.json", os.path.getsize(TAROT), "bytes ·", DEFAULT_JS, os.path.getsize(DEFAULT_JS), "bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
