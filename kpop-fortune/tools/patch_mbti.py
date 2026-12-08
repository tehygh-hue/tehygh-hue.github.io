#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""아이돌 MBTI 보강 — 공개 프로필 확인값만 반영.

입력: work/_tmp/mbti_batch*.json  ({groupId: {memberId: "ENFP"}} 또는 {memberId: "ENFP"})
규칙
  - 이미 값이 있으면 덮어쓰지 않음(운영자 수정 보존)
  - 존재하지 않는 멤버 id는 건너뛰고 보고
  - mbtiSource 를 함께 기록 (kprofiles / kpopping / tanjoubi / 공식 인터뷰)
실행: python3 tools/patch_mbti.py
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDOLS = os.path.join(ROOT, "data", "idols.json")
BATCH = os.path.join(ROOT, "..", "..", "_tmp")
SOURCE = "public profiles (Kprofiles / kpopping / tanjoubi.today, 2026)"


def main():
    d = json.load(open(IDOLS, encoding="utf-8"))
    by_id = {m["id"]: m for m in d["members"]}
    added, skipped, unknown = 0, 0, []

    for path in sorted(glob.glob(os.path.join(BATCH, "mbti_batch*.json"))):
        batch = json.load(open(path, encoding="utf-8"))
        for group, entries in batch.items():
            if group.startswith("_"):
                continue
            if not isinstance(entries, dict):
                continue
            for mid, mbti in entries.items():
                target = by_id.get(mid)
                if target is None:
                    unknown.append(mid)
                    continue
                if target.get("mbti"):
                    skipped += 1
                    continue
                if not (isinstance(mbti, str) and len(mbti) == 4):
                    unknown.append(mid)
                    continue
                target["mbti"] = mbti
                target["mbtiSource"] = SOURCE
                added += 1

    with open(IDOLS, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")

    have = sum(1 for m in d["members"] if m.get("mbti"))
    print("추가", added, "· 기존값 유지", skipped, "· 미확인 id", unknown[:10])
    print("MBTI 보유 %d / %d (%.1f%%)" % (have, len(d["members"]), have * 100.0 / len(d["members"])))


if __name__ == "__main__":
    main()
