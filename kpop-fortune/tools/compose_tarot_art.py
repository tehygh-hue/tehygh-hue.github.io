#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""타로 아트 합성 — work/_tmp/art/{id}.png → assets/tarot/neon-v1/{id}.webp + thumb/{id}.webp

- 600×1000 WebP (3:5), 60KB 이하로 품질 자동 조정
- 하단에 로마 숫자 + 영문 카드명 띠, 얇은 골드 내곽선
"""
import io
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # kpop-fortune
SRC = os.path.join(ROOT, "..", "..", "_tmp", "art")
OUT = os.path.join(ROOT, "assets", "tarot", "neon-v1")
W, H = 600, 1000
TH_W, TH_H = 240, 400
MAX_KB = 60
FONT_DIR = "/usr/share/fonts/pickle-hwp"
SERIF = os.path.join(FONT_DIR, "NotoSerifCJKkr-Regular.otf")

ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
         "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]
GOLD = (232, 201, 160)
GOLD_SOFT = (201, 160, 99)


def load_names():
    with open(os.path.join(ROOT, "data", "tarot.json"), encoding="utf-8") as f:
        d = json.load(f)
    out = {}
    for c in d["cards"]:
        out[c["id"]] = (c.get("num", ""), c.get("en") or c.get("name", ""))
    return out


def fit_font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def compose(src_path, out_path, num_text, name):
    im = Image.open(src_path).convert("RGB")
    # 3:5 크롭 (중앙, 세로만 미세 조정)
    tw, th = W, H
    ratio = W / H
    w, h = im.size
    if w / h > ratio:
        nw = int(h * ratio)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w / ratio)
        im = im.crop((0, 0, w, nh))
    im = im.resize((tw, th), Image.LANCZOS)

    # 하단 띠: 어두운 그라데이션 스크림 (이미지 위에 자연스럽게)
    band_h = 108
    scrim = Image.new("RGBA", (tw, band_h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for y in range(band_h):
        t = y / (band_h - 1)
        a = int(6 + 205 * (t ** 1.4))
        sd.line([(0, y), (tw, y)], fill=(14, 9, 18, a))
    im = im.convert("RGBA")
    im.alpha_composite(scrim, (0, th - band_h))

    # 얇은 골드 액자
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, tw - 11, th - 11], outline=GOLD_SOFT + (150,), width=1)
    d.rectangle([16, 16, tw - 17, th - 17], outline=GOLD + (70,), width=1)
    # 띠 구분선 + 장식
    ly = th - band_h + 2
    cx = tw // 2
    fnum = fit_font(SERIF, 19)
    fname = fit_font(SERIF, 28)
    if num_text:
        # 숫자 자리를 비운 구분선
        half = 34
        d.line([(54, ly), (cx - half, ly)], fill=GOLD + (120,), width=1)
        d.line([(cx + half, ly), (tw - 54, ly)], fill=GOLD + (120,), width=1)
        nw_ = d.textlength(num_text, font=fnum)
        d.text((cx - nw_ / 2, ly - 11), num_text, font=fnum, fill=(246, 228, 202, 245))
    else:
        d.line([(54, ly), (cx - 40, ly)], fill=GOLD + (120,), width=1)
        d.line([(cx + 40, ly), (tw - 54, ly)], fill=GOLD + (120,), width=1)
        d.polygon([(cx, ly - 4), (cx + 4, ly), (cx, ly + 4), (cx - 4, ly)], fill=GOLD + (200,))
    # 이름 (옅은 그림자 + 크림색)
    if name:
        nw2 = d.textlength(name, font=fname)
        d.text((cx - nw2 / 2 + 1, ly + 41), name, font=fname, fill=(10, 6, 14, 170))
        d.text((cx - nw2 / 2, ly + 40), name, font=fname, fill=(248, 236, 219, 250))

    im = im.convert("RGB")
    # 60KB 이하로 품질·미세 블러 자동 조정 (표시 크기가 작아 0.6px 이하는 육안 차이 없음)
    data = None
    for blur in (0.0, 0.5, 0.7, 0.9):
        base = im if blur == 0 else im.filter(ImageFilter.GaussianBlur(blur))
        for q in range(80, 33, -4):
            buf = io.BytesIO()
            base.save(buf, "WEBP", quality=q, method=6)
            if buf.tell() <= MAX_KB * 1024:
                data = buf.getvalue()
                break
        if data:
            break
    if data is None:
        buf = io.BytesIO()
        im.filter(ImageFilter.GaussianBlur(1.2)).save(buf, "WEBP", quality=36, method=6)
        data = buf.getvalue()
    with open(out_path, "wb") as f:
        f.write(data)

    # 썸네일
    th_dir = os.path.join(OUT, "thumb")
    os.makedirs(th_dir, exist_ok=True)
    tim = im.filter(ImageFilter.GaussianBlur(0.4)).resize((TH_W, TH_H), Image.LANCZOS)
    tq = 72
    while tq >= 40:
        tbuf = io.BytesIO()
        tim.save(tbuf, "WEBP", quality=tq, method=6)
        if tbuf.tell() <= 14 * 1024:
            break
        tq -= 4
    with open(os.path.join(th_dir, os.path.basename(out_path)), "wb") as f:
        f.write(tbuf.getvalue())
    return len(data), len(tbuf.getvalue())


def main():
    names = load_names()
    ids = sys.argv[1:] or sorted(names.keys())
    os.makedirs(OUT, exist_ok=True)
    for cid in ids:
        src = os.path.join(SRC, cid + ".png")
        if not os.path.exists(src):
            print("MISSING", src)
            continue
        num, name = names[cid]
        size, tsize = compose(src, os.path.join(OUT, cid + ".webp"), num, name)
        print(f"{cid:10s} {size/1024:5.1f}KB thumb {tsize/1024:4.1f}KB")
    # 뒷면
    back_src = os.path.join(SRC, "back.png")
    if os.path.exists(back_src) and (not sys.argv[1:] or "back" in sys.argv):
        size, tsize = compose(back_src, os.path.join(OUT, "back.webp"), "", "")
        print(f"{'back':10s} {size/1024:5.1f}KB thumb {tsize/1024:4.1f}KB")


if __name__ == "__main__":
    main()
