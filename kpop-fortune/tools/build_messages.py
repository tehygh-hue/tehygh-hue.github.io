#!/usr/bin/env python3
"""운세 메시지 빌드·검증 — CSV → JSON + 커버리지 HTML 리포트.

검증 항목
  1) 필수 열/값 (section, id, god, level, cat, text)
  2) 문장 40자 초과
  3) 금지어(공포·단정 표현)
  4) 허용되지 않은 변수({biasName} 등만 허용)
  5) 조건 누락: (십신 × 강도 × 카테고리)마다 카테고리 문장 2개 이상, (십신 × 강도) 헤드라인 1개 이상,
     카테고리마다 팁 1개 이상
  6) 문장 중복

출력
  data/messages/ko/fortune.json
  tools/out/messages-coverage.html   (조건 조합별 문장 수 표 + 오류 목록)

사용: python3 tools/build_messages.py [--csv path]
종료 코드: 오류가 있으면 1
"""
import argparse
import collections
import csv
import datetime
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_CSV = os.path.join(ROOT, "data", "messages", "ko", "fortune.csv")
OUT_JSON = os.path.join(ROOT, "data", "messages", "ko", "fortune.json")
OUT_REPORT = os.path.join(ROOT, "tools", "out", "messages-coverage.html")

GODS = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"]
LEVELS = ["good", "neutral", "caution"]
CATS = ["total", "love", "study", "work", "money", "social", "health", "fandom"]
SECTIONS = ["headline", "category", "tip", "fandom"]
ALLOWED_VARS = {"biasName", "groupName", "luckyTime", "luckyColor", "luckyNumber", "name"}
FORBIDDEN = ["불운", "재난", "파산", "사고", "질병", "죽음", "반드시", "절대", "실패", "손실", "위험", "흉", "액운", "저주", "이별"]
MAX_LEN = 40
VAR_RE = re.compile(r"\{([a-zA-Z_]+)\}")

EVENTS = [
    {"id": "ev-newyear-2027", "name": "2027 신년 운세", "from": "2026-12-26", "to": "2027-01-31", "priority": 10},
]


def read_rows(path):
    with open(path, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def validate(rows):
    errors = []
    warnings = []
    seen_text = {}
    ids = set()

    for i, r in enumerate(rows, start=2):
        where = f"line {i} ({r.get('id', '?')})"
        for col in ("section", "id", "god", "level", "cat", "text"):
            if not (r.get(col) or "").strip():
                errors.append(f"{where}: 필수 열 '{col}' 비어 있음")
        section = (r.get("section") or "").strip()
        text = (r.get("text") or "").strip()
        rid = (r.get("id") or "").strip()
        if section and section not in SECTIONS:
            errors.append(f"{where}: 알 수 없는 section '{section}'")
        if rid:
            if rid in ids:
                errors.append(f"{where}: id 중복 '{rid}'")
            ids.add(rid)
        if len(text) > MAX_LEN:
            errors.append(f"{where}: {len(text)}자 (40자 초과) — {text}")
        for word in FORBIDDEN:
            if word in text:
                errors.append(f"{where}: 금지어 '{word}' — {text}")
        for v in VAR_RE.findall(text):
            if v not in ALLOWED_VARS:
                errors.append(f"{where}: 허용되지 않은 변수 '{{{v}}}'")
        if text in seen_text and seen_text[text] != rid:
            warnings.append(f"{where}: 문장 중복 '{text[:24]}…' (with {seen_text[text]})")
        seen_text[text] = rid

        god, level, cat = (r.get("god") or "").strip(), (r.get("level") or "").strip(), (r.get("cat") or "").strip()
        if section in ("headline", "category") and god not in GODS + ["*"]:
            errors.append(f"{where}: 알 수 없는 십신 '{god}'")
        if section in ("headline", "category", "tip") and level not in LEVELS + ["*"]:
            errors.append(f"{where}: 알 수 없는 강도 '{level}'")
        if section != "fandom" and cat not in CATS + ["*"]:
            errors.append(f"{where}: 알 수 없는 카테고리 '{cat}'")

    # 커버리지
    counts = collections.Counter()
    heads = collections.Counter()
    tips = collections.Counter()
    for r in rows:
        section = r.get("section")
        if section == "category":
            counts[(r["cat"], r["god"], r["level"])] += 1
        elif section == "headline":
            heads[(r["god"], r["level"])] += 1
        elif section == "tip":
            tips[r["cat"]] += 1

    for cat in CATS:
        for god in GODS:
            for lv in LEVELS:
                n = counts[(cat, god, lv)]
                if n < 2:
                    errors.append(f"커버리지 부족: {cat}/{god}/{lv} = {n}개 (최소 2개)")
    for god in GODS:
        for lv in LEVELS:
            if heads[(god, lv)] < 1:
                errors.append(f"헤드라인 없음: {god}/{lv}")
    for cat in CATS:
        if tips[cat] < 1:
            errors.append(f"팁 없음: {cat}")

    return errors, warnings, counts, heads, tips


def build_json(rows):
    frag = {k: [] for k in SECTIONS}
    for r in rows:
        section = r["section"]
        item = {"id": r["id"], "text": r["text"]}
        if section == "headline":
            item.update({"god": r["god"], "level": r["level"]})
        elif section == "category":
            item.update({"cat": r["cat"], "god": r["god"], "level": r["level"]})
        elif section == "tip":
            item.update({"cat": r["cat"]})
        frag[section].append(item)
    return {
        "version": 1,
        "lang": "ko",
        "updated": datetime.date.today().isoformat(),
        "tone": {
            "style": "해요체", "maxLength": MAX_LEN, "actionFirst": True,
            "forbidden": FORBIDDEN,
        },
        "fragments": frag,
        "events": EVENTS,
    }


def report(errors, warnings, counts, heads, tips, total_rows, data):
    os.makedirs(os.path.dirname(OUT_REPORT), exist_ok=True)
    ok = not errors

    def cell(n, need=2):
        color = "#134E2C" if n >= need else ("#5A1F1F" if n else "#2A2338")
        return f'<td style="text-align:center;background:{color}">{n}</td>'

    cat_rows = []
    for god in GODS:
        cells = "".join(
            "<td>" + "".join(cell(counts[(cat, god, lv)]) for lv in LEVELS) + "</td>"
            for cat in CATS
        )
        cat_rows.append(f"<tr><th>{html.escape(god)}</th>{cells}</tr>")

    head_rows = "".join(
        f"<tr><th>{html.escape(god)}</th>" + "".join(f'<td style="text-align:center">{heads[(god, lv)]}</td>' for lv in LEVELS) + "</tr>"
        for god in GODS
    )

    err_html = "".join(f"<li>{html.escape(e)}</li>" for e in errors) or "<li>없음</li>"
    warn_html = "".join(f"<li>{html.escape(w)}</li>" for w in warnings) or "<li>없음</li>"

    doc = f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<title>운세 메시지 커버리지 리포트</title>
<style>
 body {{ font:13px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif; background:#0B0816; color:#EDE9FE; padding:22px; }}
 h1 {{ font-size:19px; }} h2 {{ font-size:15px; margin-top:26px; }}
 table {{ border-collapse:collapse; margin-top:8px; }}
 th,td {{ border:1px solid #2E2646; padding:4px 7px; }}
 th {{ background:#1A1230; font-weight:700; }}
 .badge {{ display:inline-block; padding:5px 12px; border-radius:99px; font-weight:800; }}
 .ok {{ background:#134E2C; color:#A7F3D0; }} .fail {{ background:#5A1F1F; color:#FECACA; }}
 code {{ color:#F9A8D4; }}
 ul {{ margin:6px 0 0 18px; padding:0; }}
 .legend {{ color:#A79FC4; }}
</style></head><body>
<h1>운세 메시지 커버리지 리포트</h1>
<p class="badge {'ok' if ok else 'fail'}">{'PASS' if ok else 'FAIL'}</p>
<p class="legend">CSV 행 {total_rows}개 · 카테고리 문장 {len(data['fragments']['category'])}개 · 헤드라인 {len(data['fragments']['headline'])}개 ·
 팁 {len(data['fragments']['tip'])}개 · 팬덤 {len(data['fragments']['fandom'])}개 · 생성 {datetime.datetime.now():%Y-%m-%d %H:%M}</p>

<h2>카테고리 커버리지 (십신 × 카테고리, 안쪽 3칸 = good/neutral/caution)</h2>
<table><thead><tr><th>십신</th>{''.join(f'<th>{c}</th>' for c in CATS)}</tr></thead>
<tbody>{''.join(cat_rows)}</tbody></table>

<h2>헤드라인 (십신 × 강도)</h2>
<table><thead><tr><th>십신</th><th>good</th><th>neutral</th><th>caution</th></tr></thead>
<tbody>{head_rows}</tbody></table>

<h2>팁 (카테고리별)</h2>
<table><thead><tr><th>카테고리</th>{''.join(f'<th>{c}</th>' for c in CATS)}</tr></thead>
<tbody><tr><th>개수</th>{''.join(f'<td style=\"text-align:center\">{tips[c]}</td>' for c in CATS)}</tr></tbody></table>

<h2>오류 {len(errors)}건</h2><ul>{err_html}</ul>
<h2>경고 {len(warnings)}건</h2><ul>{warn_html}</ul>
</body></html>
"""
    with open(OUT_REPORT, "w", encoding="utf-8") as f:
        f.write(doc)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=DEFAULT_CSV)
    args = ap.parse_args()
    if not os.path.exists(args.csv):
        print(f"CSV 없음: {args.csv} — 먼저 python3 tools/gen_messages.py 실행", file=sys.stderr)
        return 2
    rows = [r for r in read_rows(args.csv) if (r.get("status") or "live").strip() != "draft"]
    errors, warnings, counts, heads, tips = validate(rows)
    data = build_json(rows)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    report(errors, warnings, counts, heads, tips, len(rows), data)
    print(f"rows={len(rows)} errors={len(errors)} warnings={len(warnings)}")
    print(f"json -> {os.path.relpath(OUT_JSON, ROOT)}")
    print(f"report -> {os.path.relpath(OUT_REPORT, ROOT)}")
    for e in errors[:20]:
        print(" ERROR", e)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
