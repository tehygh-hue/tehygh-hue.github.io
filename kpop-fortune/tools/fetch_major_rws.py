#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""메이저 아르카나 22장을 Rider-Waite-Smith(1909) 퍼블릭 도메인 원본으로 교체합니다.

- 원본: Wikimedia Commons `RWS_Tarot_00_Fool.jpg` ~ `RWS_Tarot_21_World.jpg`
  (Pamela Colman Smith 그림, 1909, 퍼블릭 도메인)
- 마이너 56장(`Cups01.jpg` 계열)과 같은 규격으로 맞춥니다:
  600x1000 WebP + 240x400 썸네일, 10px(썸네일 4px) 검정 인셋.
- 생성 파일: assets/tarot/neon-v1/major-00.webp ~ major-21.webp,
  assets/tarot/neon-v1/thumb/major-00.webp ~ major-21.webp
- AI 생성·SVG 제작 없이 원본 스캔만 사용합니다.

usage: python3 tools/fetch_major_rws.py [--quality 92] [--cache DIR]
"""
import argparse
import io
import json
import os
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageCms

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "tarot", "neon-v1")
THUMB = os.path.join(OUT, "thumb")

UA = "kpop-fortune-image-sync/1.0 (fan demo; contact tehygh@gmail.com)"
API = "https://commons.wikimedia.org/w/api.php"

FILES = [
    (0, "RWS_Tarot_00_Fool.jpg", "The Fool"),
    (1, "RWS_Tarot_01_Magician.jpg", "The Magician"),
    (2, "RWS_Tarot_02_High_Priestess.jpg", "The High Priestess"),
    (3, "RWS_Tarot_03_Empress.jpg", "The Empress"),
    (4, "RWS_Tarot_04_Emperor.jpg", "The Emperor"),
    (5, "RWS_Tarot_05_Hierophant.jpg", "The Hierophant"),
    (6, "RWS_Tarot_06_Lovers.jpg", "The Lovers"),
    (7, "RWS_Tarot_07_Chariot.jpg", "The Chariot"),
    (8, "RWS_Tarot_08_Strength.jpg", "Strength"),
    (9, "RWS_Tarot_09_Hermit.jpg", "The Hermit"),
    (10, "RWS_Tarot_10_Wheel_of_Fortune.jpg", "Wheel of Fortune"),
    (11, "RWS_Tarot_11_Justice.jpg", "Justice"),
    (12, "RWS_Tarot_12_Hanged_Man.jpg", "The Hanged Man"),
    (13, "RWS_Tarot_13_Death.jpg", "Death"),
    (14, "RWS_Tarot_14_Temperance.jpg", "Temperance"),
    (15, "RWS_Tarot_15_Devil.jpg", "The Devil"),
    (16, "RWS_Tarot_16_Tower.jpg", "The Tower"),
    (17, "RWS_Tarot_17_Star.jpg", "The Star"),
    (18, "RWS_Tarot_18_Moon.jpg", "The Moon"),
    (19, "RWS_Tarot_19_Sun.jpg", "The Sun"),
    (20, "RWS_Tarot_20_Judgement.jpg", "Judgement"),
    (21, "RWS_Tarot_21_World.jpg", "The World"),
]

INSET = 10          # 600x1000 기준 검정 여백(px)
THUMB_W, THUMB_H = 240, 400


def api(params):
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read().decode("utf-8"))


def source_urls():
    """Commons에서 파일별 원본 URL과 라이선스 정보를 가져옵니다."""
    out = {}
    for i in range(0, len(FILES), 11):
        chunk = FILES[i:i + 11]
        titles = "|".join("File:" + name for _, name, _ in chunk)
        data = api({"action": "query", "titles": titles, "prop": "imageinfo",
                    "iiprop": "url|size|extmetadata", "format": "json"})
        for page in data["query"]["pages"].values():
            ii = (page.get("imageinfo") or [{}])[0]
            meta = ii.get("extmetadata") or {}
            # Commons는 제목의 밑줄을 공백으로 정규화해 돌려줍니다.
            name = page["title"].split(":", 1)[1].replace(" ", "_")
            out[name] = {
                "url": ii.get("url", "").split("?")[0],
                "width": ii.get("width"),
                "height": ii.get("height"),
                "license": (meta.get("LicenseShortName") or {}).get("value", ""),
                "artist": (meta.get("Artist") or {}).get("value", ""),
            }
        time.sleep(1.0)
    return out


def download(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 20000:
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r, open(path, "wb") as f:
        f.write(r.read())
    time.sleep(0.8)


def to_rgb(im):
    """ICC 프로파일이 있으면 sRGB로 변환해 브라우저 색과 맞춥니다."""
    icc = im.info.get("icc_profile")
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            dst = ImageCms.createProfile("sRGB")
            return ImageCms.profileToProfile(im.convert("RGB"), src, dst, outputMode="RGB")
        except Exception:
            pass
    return im.convert("RGB")


def render(img, w, h, inset, quality):
    inner = img.resize((w - 2 * inset, h - 2 * inset), Image.LANCZOS)
    canvas = Image.new("RGB", (w, h), (14, 14, 14))
    canvas.paste(inner, (inset, inset))
    buf = io.BytesIO()
    canvas.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quality", type=int, default=92)
    ap.add_argument("--cache", default=os.path.join(ROOT, "..", "..", "_tmp", "rws-major"))
    args = ap.parse_args()

    cache = os.path.abspath(args.cache)
    os.makedirs(cache, exist_ok=True)
    os.makedirs(THUMB, exist_ok=True)

    urls = source_urls()
    manifest = []
    total = 0
    for num, name, title in FILES:
        info = urls.get(name) or {}
        if not info.get("url"):
            raise SystemExit("원본 URL을 찾지 못했습니다: " + name)
        src = os.path.join(cache, name)
        download(info["url"], src)

        img = to_rgb(Image.open(src))
        cid = "major-%02d" % num
        full = render(img, 600, 1000, INSET, args.quality)
        thumb = render(img, THUMB_W, THUMB_H, 4, args.quality)
        with open(os.path.join(OUT, cid + ".webp"), "wb") as f:
            f.write(full)
        with open(os.path.join(THUMB, cid + ".webp"), "wb") as f:
            f.write(thumb)
        total += len(full) + len(thumb)
        manifest.append({"id": cid, "num": num, "en": title, "source": name,
                         "url": info["url"], "license": info.get("license", ""),
                         "bytes": len(full)})
        print("%-9s %-34s %6.0f KB  (원본 %sx%s)" %
              (cid, name, len(full) / 1024.0, info.get("width"), info.get("height")))

    with open(os.path.join(OUT, "CREDITS.json"), "w", encoding="utf-8") as f:
        json.dump({
            "deck": "neon-v1",
            "major": "Rider-Waite-Smith Tarot (1909), Pamela Colman Smith, 퍼블릭 도메인",
            "source": "Wikimedia Commons",
            "files": manifest,
        }, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("합계 %.1f MB · 22장(풀사이즈+썸네일) 생성 완료" % (total / 1048576.0))


if __name__ == "__main__":
    main()
