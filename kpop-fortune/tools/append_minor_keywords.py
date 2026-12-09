#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""마이너 56장 키워드 번역을 타로 번역 팩 소스에 반영.

- 입력: data/i18n/keywords.json (한국어 낱말 80개 × 10개 언어)
- 대상: tools/tarot_i18n/kw_order.json + tools/tarot_i18n/{lang}.json 의 "kw" 배열
- 이미 있는 낱말은 건너뜁니다(기존 번역 유지). 없는 낱말만 같은 순서로 끝에 붙입니다.
- 실행 뒤 python3 tools/build_tarot_i18n.py 로 data/messages/{lang}/tarot.json 을 다시 만드세요.

사용: python3 tools/append_minor_keywords.py
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "tarot_i18n")
KEYWORDS = os.path.join(ROOT, "data", "i18n", "keywords.json")
LANGS = ["en", "ja", "zh-Hans", "zh-Hant", "es", "id", "th", "vi", "pt-BR", "ar"]


def load(path):
    with io.open(path, encoding="utf-8") as f:
        return json.load(f)


def dump(path, data, indent=2):
    """기존 파일 서식 유지: 언어 팩은 indent=2, kw_order.json 은 줄바꿈만.""" 
    with io.open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=indent)
        f.write("\n")


def main():
    words = load(KEYWORDS)
    order_path = os.path.join(SRC, "kw_order.json")
    order = load(order_path)
    added = [w for w in words if w not in set(order)]
    if not added:
        print("추가할 낱말 없음 (이미 %d개)" % len(order))
        return 0

    for lang in LANGS:
        path = os.path.join(SRC, lang + ".json")
        pack = load(path)
        kw = pack.get("kw") or []
        if len(kw) != len(order):
            print("!! %s kw %d개 / kw_order %d개 — 길이가 다릅니다. 먼저 맞추세요." % (lang, len(kw), len(order)))
            return 1
        missing = [words[w].get(lang) or words[w].get("en") or w for w in added]
        pack["kw"] = kw + missing
        dump(path, pack)
        print(lang, "kw", len(kw), "→", len(pack["kw"]))

    order = order + added
    dump(order_path, order, indent=0)
    print("kw_order", len(order), "(+%d)" % len(added))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
