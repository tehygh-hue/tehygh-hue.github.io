#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""zh-Hans.json → zh-Hant.json (OpenCC s2twp).  실행: python3 tools/tarot_i18n/make_hant.py"""
import json, os
import opencc

HERE = os.path.dirname(os.path.abspath(__file__))
cc = opencc.OpenCC("s2twp")


def walk(o):
    if isinstance(o, str):
        return cc.convert(o)
    if isinstance(o, list):
        return [walk(x) for x in o]
    if isinstance(o, dict):
        return {k: walk(v) for k, v in o.items()}
    return o


src = json.load(open(os.path.join(HERE, "zh-Hans.json"), encoding="utf-8"))
out = walk(src)
with open(os.path.join(HERE, "zh-Hant.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("zh-Hant.json 갱신 완료")
