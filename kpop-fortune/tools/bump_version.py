#!/usr/bin/env python3
"""HTML의 정적 자산 캐시 버전(?v=)을 한 번에 갱신합니다.

- 대상: *.html (tools/ 제외)
- 규칙: assets/... 또는 ?v=숫자 로 끝나는 css/js 링크의 버전을 --version 값으로 통일
- 버전을 생략하면 날짜 기반(YYYYMMDDHHMM)으로 자동 생성합니다 (빌드 해시 방식)
- 새 스크립트 태그를 넣은 뒤 실행하면 모든 페이지가 같은 버전을 씁니다.

사용: python3 tools/bump_version.py            # 자동 버전
      python3 tools/bump_version.py --version 15
      python3 tools/bump_version.py --check     # 변경 없이 현재 버전만 출력
"""
import argparse
import datetime
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSET_RE = re.compile(r'((?:href|src)=")([^"]*?)"')
V_RE = re.compile(r'([?&]v=)(\d+|[0-9A-Za-z._-]+)')


def bump_html(path, version, check=False):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    found = []

    def fix(m):
        prefix, url = m.group(1), m.group(2)
        if not (url.startswith("assets/") or url.startswith("/assets/") or "kpop-fortune/assets/" in url):
            return m.group(0)
        if url.endswith(".html"):
            return m.group(0)
        if V_RE.search(url):
            new = V_RE.sub(lambda v: v.group(1) + version, url)
        else:
            new = url + ("&" if "?" in url else "?") + "v=" + version
        found.append(new)
        return prefix + new + '"'

    out = ASSET_RE.sub(fix, src)
    changed = out != src
    if changed and not check:
        with open(path, "w", encoding="utf-8") as f:
            f.write(out)
    return changed, len(found)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", default=None)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    version = args.version or datetime.datetime.now().strftime("%Y%m%d%H%M")

    total_files = 0
    total_links = 0
    versions = set()
    for name in sorted(os.listdir(ROOT)):
        if not name.endswith(".html"):
            continue
        path = os.path.join(ROOT, name)
        before = open(path, encoding="utf-8").read()
        versions.update(m.group(2) for m in V_RE.finditer(before))
        changed, links = bump_html(path, version, args.check)
        if changed:
            total_files += 1
            total_links += links
        elif links:
            total_links += links
    if args.check:
        print("current versions:", ", ".join(sorted(versions)) or "(none)")
        return 0
    print(f"version {version}: {total_files} files updated, {total_links} asset links")
    return 0


if __name__ == "__main__":
    sys.exit(main())
