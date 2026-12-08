#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""번역 검증 — 언어별 미번역 비율 · 변수 누락 · 버튼 문구 길이 초과

사용:
  python3 tools/check_i18n.py
  python3 tools/check_i18n.py --json tools/out/i18n-report.json
  python3 tools/check_i18n.py --max-len 24

검사 항목
  1) 기준(ko) 키 대비 각 언어의 미번역 키 (영어 원문 그대로인 키 포함)
  2) {변수} 누락·추가 (ko 기준)
  3) 버튼·내비 문구 길이 초과 (언어별 문자 수, --max-len)
  4) 번역 파일 자체 누락·JSON 오류
종료 코드: 미번역 비율이 --fail-ratio(기본 0.35)를 넘는 언어가 있으면 1
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = os.path.join(ROOT, "data", "i18n-meta.json")
SHORT_KEYS = re.compile(r"^(nav\.|common\.|home\.entry\.|fortune\.tab\.|tarot\.step\.|dex\.filter\.|mission\.)")
SCREENS = ("nav", "common", "home", "fortune", "tarot", "premium", "brand", "footer")
VAR = re.compile(r"\{(\w+)\}")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", default=os.path.join(ROOT, "tools", "out", "i18n-report.json"))
    ap.add_argument("--max-len", type=int, default=22, help="버튼·내비 문구 최대 길이")
    ap.add_argument("--fail-ratio", type=float, default=0.35)
    args = ap.parse_args()

    meta = load(META)
    langs = meta.get("langs") or []
    ko = load(os.path.join(ROOT, "i18n", "ko.json")).get("keys", {})
    en = load(os.path.join(ROOT, "i18n", "en.json")).get("keys", {})
    base_keys = list(ko.keys())

    report = {"languages": {}, "problems": [], "baseKeys": len(base_keys)}
    worst = 0.0
    for L in langs:
        code = L["code"]
        path = os.path.join(ROOT, "i18n", code + ".json")
        if not os.path.exists(path):
            report["problems"].append({"lang": code, "type": "missing-file"})
            continue
        try:
            data = load(path)
        except Exception as e:
            report["problems"].append({"lang": code, "type": "json-error", "detail": str(e)})
            continue
        keys = data.get("keys", {})
        translated = set((data.get("meta") or {}).get("translated") or [])
        missing, same_as_en, long_text, var_issues = [], [], [], []
        for k in base_keys:
            if k not in keys:
                missing.append(k)
                continue
            v = str(keys[k])
            if code != "ko" and k in en and v == str(en[k]) and ko[k] != en[k]:
                same_as_en.append(k)
            vars_ko = set(VAR.findall(str(ko[k])))
            vars_v = set(VAR.findall(v))
            if vars_ko != vars_v:
                var_issues.append({"key": k, "expected": sorted(vars_ko), "got": sorted(vars_v)})
            if SHORT_KEYS.match(k) and len(v) > args.max_len and not v.startswith("{"):
                long_text.append({"key": k, "len": len(v), "text": v[:40]})
        total = len(base_keys) or 1
        untranslated = len(missing) + (0 if code in ("ko", "en") else len([k for k in base_keys if k in keys and k not in translated]))
        ratio = untranslated / total
        if code not in ("ko", "en"):
            worst = max(worst, ratio)
        screen_keys = [k for k in base_keys if k.split(".")[0] in SCREENS]
        screen_missing = [k for k in screen_keys if k not in keys or (code not in ("ko", "en") and k not in translated)]
        report["languages"][code] = {
            "name": L.get("nativeName") or L.get("name"),
            "tier": L.get("tier", 1), "dir": L.get("dir", "ltr"),
            "keys": len(keys), "untranslated": untranslated, "ratio": round(ratio, 3),
            "screens": {"keys": len(screen_keys), "untranslated": len(screen_missing), "missing": screen_missing[:40]},
            "missing": missing[:40], "sameAsEnglish": same_as_en[:40],
            "varIssues": var_issues[:20], "longText": long_text[:20],
        }
        print("%-8s %-14s keys=%3d  미번역 %3d/%d (%.0f%%)  주요화면 %d/%d  변수오류 %d  긴문구 %d" % (
            code, (L.get("nativeName") or "")[:14], len(keys), untranslated, total, ratio * 100,
            len(screen_missing), len(screen_keys), len(var_issues), len(long_text)))
        if var_issues:
            for v in var_issues[:3]:
                print("   ! 변수 %s: 기대 %s / 실제 %s" % (v["key"], v["expected"], v["got"]))

    os.makedirs(os.path.dirname(args.json), exist_ok=True)
    with open(args.json, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("\n리포트: %s" % os.path.relpath(args.json, ROOT))
    print("기준 키 %d개 · 최대 미번역 비율 %.0f%%" % (len(base_keys), worst * 100))
    return 1 if worst > args.fail_ratio else 0


if __name__ == "__main__":
    sys.exit(main())
