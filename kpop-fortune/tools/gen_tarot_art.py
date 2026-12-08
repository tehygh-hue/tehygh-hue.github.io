#!/usr/bin/env python3
"""타로 덱 플레이스홀더 이미지 생성 (운영자가 실제 아트로 교체).

- 규격: 600×1000 WebP (3:5), 60KB 이하 목표
- 짙은 보라 배경 + 네온 핑크/골드, 하단 번호·이름 띠, 실존 인물 얼굴 미사용
- 생성: assets/tarot/neon-v1/{id}.webp, back.webp, thumb/{id}.webp

실행: python3 tools/gen_tarot_art.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "tarot", "neon-v1")
FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_B = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
W, H = 600, 1000

ELEM_COLOR = {
    "불": (255, 96, 140), "물": (96, 165, 250), "공기": (196, 181, 253),
    "흙": (251, 191, 36), "정신": (244, 114, 182), "": (196, 181, 253),
}


def font(size):
    return ImageFont.truetype(FONT, size)


def base_card(top=(24, 12, 46), bottom=(60, 14, 60)):
    im = Image.new("RGB", (W, H), (11, 8, 22))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        d.line([(0, y), (W, y)], fill=(r, g, b))
    # 별
    import random
    random.seed(7)
    for _ in range(150):
        x, y = random.random() * W, random.random() * H
        rr = random.random() * 2.2 + 0.4
        a = random.randint(40, 150)
        d.ellipse([x, y, x + rr, y + rr], fill=(255, 255, 255, a) if False else (200, 190, 230))
    return im, d


def draw_frame(d, color=(255, 120, 190)):
    d.rectangle([18, 18, W - 18, H - 18], outline=color, width=3)
    d.rectangle([30, 30, W - 30, H - 30], outline=(255, 214, 120), width=1)


def draw_halo(d, cy=430, r=150, color=(140, 90, 255)):
    for k in range(12, 0, -1):
        rr = r * k / 12
        alpha = int(40 * (1 - k / 14))
        d.ellipse([W / 2 - rr, cy - rr, W / 2 + rr, cy + rr], outline=(color[0], color[1], color[2]))


def make_card(card):
    im, d = base_card()
    accent = ELEM_COLOR.get(card.get("element", ""), (196, 181, 253))
    draw_frame(d, accent)
    draw_halo(d, 430, 170, accent)
    # 엠블럼 (숫자 + 기호)
    d.ellipse([W / 2 - 120, 310, W / 2 + 120, 550], outline=accent, width=3)
    d.ellipse([W / 2 - 96, 334, W / 2 + 96, 526], outline=(255, 214, 120), width=1)
    num = str(card.get("num", "0"))
    f_num = font(96)
    tw = d.textlength(num, font=f_num)
    d.text((W / 2 - tw / 2, 372), num, font=f_num, fill=(255, 240, 250))
    f_sym = font(34)
    sym = "★"
    sw = d.textlength(sym, font=f_sym)
    d.text((W / 2 - sw / 2, 480), sym, font=f_sym, fill=accent)

    # 상단 라벨
    f_small = font(24)
    label = "K-STAR TAROT / MAJOR"
    lw = d.textlength(label, font=f_small)
    d.text((W / 2 - lw / 2, 90), label, font=f_small, fill=(230, 220, 255))

    # 하단 번호·이름 띠
    d.rectangle([40, 790, W - 40, 900], fill=(20, 10, 36))
    d.rectangle([40, 790, W - 40, 900], outline=(255, 214, 120), width=1)
    name = card.get("name", "카드")
    f_name = font(46)
    nw = d.textlength(name, font=f_name)
    d.text((W / 2 - nw / 2, 806), name, font=f_name, fill=(255, 246, 255))
    en = card.get("en", "")
    f_en = font(22)
    ew = d.textlength(en, font=f_en)
    d.text((W / 2 - ew / 2, 862), en, font=f_en, fill=(214, 200, 240))

    d.rectangle([44, 914, W - 44, 956], fill=(14, 7, 26))
    f_foot = font(20)
    foot = "AI 플레이스홀더 / 실제 아트로 교체 예정"
    fw = d.textlength(foot, font=f_foot)
    d.text((W / 2 - fw / 2, 930), foot, font=f_foot, fill=(150, 140, 175))
    return im


def make_back():
    im, d = base_card((18, 8, 36), (46, 10, 52))
    draw_frame(d, (255, 120, 190))
    for i in range(1, 8):
        d.rectangle([18 + i * 6, 18 + i * 6, W - 18 - i * 6, H - 18 - i * 6], outline=(90, 50, 130), width=1)
    d.ellipse([W / 2 - 110, 390, W / 2 + 110, 610], outline=(255, 214, 120), width=2)
    f = font(150)
    s = "★"
    sw = d.textlength(s, font=f)
    d.text((W / 2 - sw / 2, 430), s, font=f, fill=(255, 150, 210))
    f2 = font(30)
    label = "K-STAR TAROT"
    lw = d.textlength(label, font=f2)
    d.text((W / 2 - lw / 2, 680), label, font=f2, fill=(240, 220, 255))
    return im


def main():
    with open(os.path.join(ROOT, "data", "tarot.json"), encoding="utf-8") as f:
        data = json.load(f)
    os.makedirs(os.path.join(OUT, "thumb"), exist_ok=True)
    total = 0
    for card in data["cards"]:
        cid = card["id"]
        im = make_card(card)
        p = os.path.join(OUT, cid + ".webp")
        im.save(p, "WEBP", quality=68, method=6)
        im.resize((180, 300), Image.LANCZOS).save(os.path.join(OUT, "thumb", cid + ".webp"), "WEBP", quality=60, method=6)
        total += os.path.getsize(p)
    make_back().save(os.path.join(OUT, "back.webp"), "WEBP", quality=70, method=6)
    total += os.path.getsize(os.path.join(OUT, "back.webp"))
    sizes = [os.path.getsize(os.path.join(OUT, c["id"] + ".webp")) for c in data["cards"]]
    print(f"generated {len(data['cards'])} cards + back -> {os.path.relpath(OUT, ROOT)}")
    print(f"avg {total // (len(data['cards']) + 1) // 1024}KB · max {max(sizes) // 1024}KB")


if __name__ == "__main__":
    main()
