#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""운세 문장 영어 팩 빌드 — data/messages/ko/fortune.csv 의 id 구조를 그대로 두고 영어 문장으로 채웁니다.

- category 480문장 = (십신·강도·변형) 첫 절 60개 + (카테고리·강도·변형) 둘째 절 48개 조합으로 생성
- tip 128문장 = 기본 64개 + "{luckyTime} — " 변형
- headline 60 · fandom 16
출력: data/messages/en/fortune.json  (data/messages/index.json 의 fortune 목록에 en 추가)
사용: python3 tools/build_fortune_i18n.py
"""
import csv
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(ROOT, "data", "messages", "ko", "fortune.csv")
SRC = os.path.join(ROOT, "tools", "fortune_i18n", "en.json")
OUT = os.path.join(ROOT, "data", "messages", "en", "fortune.json")
INDEX = os.path.join(ROOT, "data", "messages", "index.json")


def main():
    ko = list(csv.DictReader(open(CSV, encoding="utf-8-sig")))
    en = json.load(open(SRC, encoding="utf-8"))
    head = en["headline"]
    first = en["catFirst"]
    second = en["catSecond"]
    tip = en["tip"]
    fandom = en["fandom"]

    frags = {"headline": [], "category": [], "tip": [], "fandom": []}
    missing = []
    for r in ko:
        sec, rid = r["section"], r["id"]
        text = None
        if sec == "headline":
            text = head.get(rid)
        elif sec == "fandom":
            text = fandom.get(rid)
        elif sec == "tip":
            cat = r["cat"]
            num = int(rid.split("-")[-1])
            base_num = num - 8 if num > 8 else num
            base = tip.get("t-%s-%02d" % (cat, base_num))
            if base:
                text = base if num <= 8 else "{luckyTime} — " + base
        elif sec == "category":
            idx = rid[-2:]
            a = first.get("%s|%s|%s" % (r["god"], r["level"], idx))
            b = second.get("%s|%s|%s" % (r["cat"], r["level"], idx))
            if a and b:
                text = a + ", " + b
        if not text:
            missing.append(rid)
            continue
        item = {"id": rid, "text": text}
        if sec == "headline":
            item["god"] = r["god"]
            item["level"] = r["level"]
        elif sec == "category":
            item["cat"] = r["cat"]
            item["god"] = r["god"]
            item["level"] = r["level"]
        elif sec == "tip":
            item["cat"] = r["cat"]
        frags[sec].append(item)

    if missing:
        print("누락", len(missing), "건:", missing[:8])
        return 1

    ko_pack = json.load(open(os.path.join(ROOT, "data", "messages", "ko", "fortune.json"), encoding="utf-8"))
    out = {
        "version": 1,
        "lang": "en",
        "updated": "2026-12-09",
        "tone": {"style": "plain", "maxLength": 120, "actionFirst": True, "forbidden": []},
        "fragments": frags,
        "events": ko_pack.get("events", []),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")

    idx = json.load(open(INDEX, encoding="utf-8"))
    if "en" not in idx.get("fortune", []):
        idx.setdefault("fortune", ["ko"]).append("en")
    with open(INDEX, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
        f.write("\n")

    for k, v in frags.items():
        print(k, len(v))
    print("index.fortune:", idx["fortune"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
