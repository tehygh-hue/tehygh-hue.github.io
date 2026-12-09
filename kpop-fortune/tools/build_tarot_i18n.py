#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""타로 번역 팩 빌드 — tools/tarot_i18n/{lang}.json + data/tarot.json → data/messages/{lang}/tarot.json

- 카드(22장): name / up / rev / advice
- 스프레드(12개): name / desc / positions / intro / closing
- UI 문구: tarot.html 흐름에서 쓰는 짧은 라벨 ({n} 치환)
- 키워드 사전: 한국어 키워드 → 번역 (없으면 한국어 유지)
검증: 22장·12스프레드 누락 시 종료코드 1. data/messages/index.json 자동 갱신.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "tarot_i18n")
OUT = os.path.join(ROOT, "data", "messages")
LANGS = ["ko", "en", "ja", "zh-Hans", "zh-Hant", "es", "id", "th", "vi", "pt-BR", "ar"]


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def ko_pack(tarot):
    cards = {}
    for c in tarot["cards"]:
        # 마이너 56장은 번역 팩에 넣지 않습니다. ko 팩은 다른 언어의 마지막 폴백이라
        # 여기에 한국어 마이너 문장이 들어가면 비한국어 화면에 한국어가 섞입니다.
        if str(c["id"]).startswith("minor-"):
            continue
        cards[c["id"]] = {
            "name": c["name"],
            "up": c.get("upright", ""),
            "rev": c.get("reversed", ""),
            "advice": c.get("advice", ""),
        }
    spreads = {}
    for s in tarot["spreads"]:
        spreads[s["id"]] = {
            "name": s["name"], "desc": s.get("desc", ""),
            "positions": s.get("positions", []),
            "intro": s.get("intro", ""), "closing": s.get("closing", ""),
        }
    return {"cards": cards, "spreads": spreads, "ui": {}, "kw": {}}


def main():
    tarot = load(os.path.join(ROOT, "data", "tarot.json"))
    ko = ko_pack(tarot)
    kw_order = load(os.path.join(SRC, "kw_order.json"))
    card_ids = [c["id"] for c in tarot["cards"]]
    spread_ids = [s["id"] for s in tarot["spreads"]]
    problems = []
    built = {}

    for lang in LANGS:
        if lang == "ko":
            pack = ko
        else:
            path = os.path.join(SRC, lang + ".json")
            if not os.path.exists(path):
                problems.append((lang, "missing source file"))
                continue
            src = load(path)
            kw_list = src.get("kw", [])
            if len(kw_list) != len(kw_order):
                problems.append((lang, "kw %d/%d" % (len(kw_list), len(kw_order))))
            pack = {
                "cards": {},
                "spreads": {},
                "ui": src.get("ui", {}),
                "kw": dict(zip(kw_order, kw_list)),
            }
            for cid in card_ids:
                card = src.get("cards", {}).get(cid)
                if not card:
                    # 마이너 56장은 문장을 조합 엔진(assets/js/engine/tarot-compose.js)이 만들고,
                    # 번역 팩에는 메이저 22장만 넣습니다(한국어 폴백 누수 방지).
                    if cid.startswith("minor-"):
                        continue
                    problems.append((lang, "card " + cid))
                    continue
                pack["cards"][cid] = {
                    "name": card.get("name") or ko["cards"][cid]["name"],
                    "up": card.get("up") or ko["cards"][cid]["up"],
                    "rev": card.get("rev") or ko["cards"][cid]["rev"],
                    "advice": card.get("advice") or ko["cards"][cid]["advice"],
                }
            for sid in spread_ids:
                sp = src.get("spreads", {}).get(sid)
                if not sp:
                    problems.append((lang, "spread " + sid))
                    continue
                base = ko["spreads"][sid]
                pack["spreads"][sid] = {
                    "name": sp.get("name") or base["name"],
                    "desc": sp.get("desc") or base["desc"],
                    "positions": sp.get("positions") or base["positions"],
                    "intro": sp.get("intro") or base["intro"],
                    "closing": sp.get("closing") or base["closing"],
                }

        data = {
            "meta": {
                "lang": lang, "kind": "tarot",
                "note": "카드·스프레드 번역 + UI 라벨 + 키워드 사전. 없는 항목은 data/tarot.json(ko)로 폴백.",
            },
            "cards": pack["cards"],
            "spreads": pack["spreads"],
            "ui": pack["ui"],
            "kw": pack["kw"],
        }
        built[lang] = data

    if problems:
        for p in problems:
            print("MISSING", p[0], p[1])
        print("누락", len(problems), "건 — 소스 보완 후 다시 실행하세요.")
        return 1

    for lang, data in built.items():
        d = os.path.join(OUT, lang)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "tarot.json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        print(lang, "cards", len(data["cards"]), "spreads", len(data["spreads"]),
              "ui", len(data["ui"]), "kw", len(data["kw"]))

    # index.json 갱신
    idx_path = os.path.join(OUT, "index.json")
    idx = load(idx_path)
    tarot_langs = [l for l in LANGS if l in built]
    idx["tarot"] = tarot_langs
    # fortune 목록은 build_fortune_* 스크립트가 관리합니다(여기서 건드리지 않음).
    with open(idx_path, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("index.json tarot:", tarot_langs)
    return 0


if __name__ == "__main__":
    sys.exit(main())
