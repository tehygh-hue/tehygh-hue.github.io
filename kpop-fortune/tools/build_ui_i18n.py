#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UI 문장 사전 병합 — tools/uitr/*.json 의 언어별 문장을 i18n/{lang}.json 에 넣습니다.

형식(tools/uitr/*.json):
  { "keys": { "home.x": ["ko", "en", "ja", "zh-Hans", "zh-Hant", "es", "id", "th", "vi", "pt-BR", "ar"] } }

동작:
  - keys[키] = 문장 (ko.json 포함)
  - aliases[한국어 원문] = 문장 (ko 이외)  ← DOM 텍스트 노드 자동 번역용
  - meta.translated 목록에 키 추가
실행: python3 tools/build_ui_i18n.py
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ["ko", "en", "ja", "zh-Hans", "zh-Hant", "es", "id", "th", "vi", "pt-BR", "ar"]


def main():
    srcs = sorted(glob.glob(os.path.join(ROOT, "tools", "uitr", "*.json")))
    data = {}
    for path in srcs:
        with open(path, encoding="utf-8") as f:
            obj = json.load(f)
        for key, row in (obj.get("keys") or {}).items():
            if not isinstance(row, list) or len(row) != len(LANGS):
                raise SystemExit("bad row %s in %s (%d)" % (key, path, len(row) if isinstance(row, list) else -1))
            if key in data:
                raise SystemExit("duplicate key %s (%s)" % (key, path))
            data[key] = row

    added = {}
    ko_doc = json.load(open(os.path.join(ROOT, "i18n", "ko.json"), encoding="utf-8"))
    ko_keys = ko_doc.get("keys") or {}
    for i, lang in enumerate(LANGS):
        path = os.path.join(ROOT, "i18n", lang + ".json")
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        keys = doc.setdefault("keys", {})
        aliases = doc.setdefault("aliases", {})
        meta = doc.setdefault("meta", {})
        translated = set(meta.get("translated") or [])
        n = 0
        for key, row in data.items():
            val = row[i]
            if not val:
                continue
            keys[key] = val
            translated.add(key)
            if lang != "ko" and row[0] and row[0] != val:
                aliases[row[0]] = val
            n += 1
        # 기존 키(ko 사전 값) → 별칭: dict 키가 아닌 한국어 문구도 DOM에서 바로 번역되게
        if lang != "ko":
            for key, ko_val in ko_keys.items():
                if not isinstance(ko_val, str):
                    continue
                lv = keys.get(key)
                if isinstance(lv, str) and lv and lv != ko_val:
                    aliases.setdefault(ko_val, lv)
        meta["translated"] = sorted(translated)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
        added[lang] = n

    print("merged", len(data), "keys →", added)


if __name__ == "__main__":
    main()
