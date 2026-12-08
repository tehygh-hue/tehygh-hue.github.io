#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""운세 문장 팩 다국어 빌드 (ko/en 외 9개 언어)

소스: tools/fortune_i18n/langs/{lang}.json  (언어별 어휘 + 문장 틀)
출력: data/messages/{lang}/fortune.json  + data/messages/index.json 의 fortune 목록 갱신

문장 구조 (ko/en 팩과 동일한 id 체계를 그대로 사용)
  headline 60  = 십신 10 × 강도 3 × 변형 2   → headline 틀에 god 명사 삽입
  category 480 = 십신 10 × 강도 3 × 변형 2 × 카테고리 8
                 앞 절 = first 틀(강도·변형) + god 명사 / 뒤 절 = second[카테고리][강도][변형]
  tip     128  = 카테고리 8 × 16 (팩에는 카테고리별 5개를 돌려 씀)
  fandom   16  = 8개를 돌려 씀

사용: python3 tools/build_fortune_langs.py [lang ...]
"""
import csv
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(ROOT, "data", "messages", "ko", "fortune.csv")
BANK_DIR = os.path.join(ROOT, "tools", "fortune_i18n", "langs")
INDEX = os.path.join(ROOT, "data", "messages", "index.json")
CATS = ["total", "love", "study", "work", "money", "social", "health", "fandom"]


def var_index(rid):
    """id 끝의 -01/-02 → 0/1"""
    try:
        return (int(rid.rsplit("-", 1)[1]) - 1) % 2
    except Exception:
        return 0


def pick(seq, i):
    if isinstance(seq, list):
        return seq[i % len(seq)]
    return seq


def main(argv):
    langs = argv or ["ja", "zh-Hans", "zh-Hant", "es", "id", "th", "vi", "pt-BR", "ar"]
    rows = list(csv.DictReader(open(CSV, encoding="utf-8-sig")))
    ko_pack = json.load(open(os.path.join(ROOT, "data", "messages", "ko", "fortune.json"), encoding="utf-8"))
    idx = json.load(open(INDEX, encoding="utf-8"))

    for lang in langs:
        path = os.path.join(BANK_DIR, lang + ".json")
        bank = json.load(open(path, encoding="utf-8"))
        god = bank["god"]
        frags = {"headline": [], "category": [], "tip": [], "fandom": []}
        missing = []
        for r in rows:
            sec, rid, cat, g, lv = r["section"], r["id"], r["cat"], r["god"], r["level"]
            vi = var_index(rid)
            text = None
            if sec == "headline":
                text = pick(bank["headline"][lv], vi).format(w=god[g])
            elif sec == "category":
                text = pick(bank["first"][lv], vi).format(w=god[g]) + bank.get("joiner", ", ") + \
                    pick(bank["second"][cat][lv], vi)
            elif sec == "tip":
                n = int(rid.rsplit("-", 1)[1])
                text = pick(bank["tip"][cat], n - 1)
            elif sec == "fandom":
                n = int(rid.rsplit("-", 1)[1])
                text = pick(bank["fandom"], n - 1)
            if not text:
                missing.append(rid)
                continue
            item = {"id": rid, "text": text}
            if sec == "headline":
                item["god"] = g
                item["level"] = lv
            elif sec == "category":
                item["cat"] = cat
                item["god"] = g
                item["level"] = lv
            elif sec == "tip":
                item["cat"] = cat
            frags[sec].append(item)
        if missing:
            print(lang, "누락", len(missing), missing[:5])
            return 1
        out = {
            "version": 1,
            "lang": lang,
            "updated": "2026-12-09",
            "tone": bank.get("tone", {"style": "warm", "maxLength": 120, "actionFirst": True, "forbidden": []}),
            "fragments": frags,
            "events": ko_pack.get("events", []),
        }
        outdir = os.path.join(ROOT, "data", "messages", lang)
        os.makedirs(outdir, exist_ok=True)
        with open(os.path.join(outdir, "fortune.json"), "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        if lang not in idx.get("fortune", []):
            idx.setdefault("fortune", ["ko"]).append(lang)
        print(lang, {k: len(v) for k, v in frags.items()})

    with open(INDEX, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("index.fortune:", idx["fortune"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
