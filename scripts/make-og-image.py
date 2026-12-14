#!/usr/bin/env python3
"""og:image（1200x630）とfaviconを自作代替イラストから生成する。

使い方: python3 scripts/make-og-image.py
公式画像は使わない。代替イラスト（images/products/*.webp）のみ使用。
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def rounded_cover(img, size, radius):
    """中央クロップで size に合わせ、角丸マスクを付ける。"""
    w, h = size
    scale = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    x = (img.width - w) // 2
    y = (img.height - h) // 2
    img = img.crop((x, y, x + w, y + h)).convert("RGBA")
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius, fill=255)
    img.putalpha(mask)
    return img


def make_og():
    canvas = Image.new("RGB", (1200, 630), (244, 236, 223))  # --cream
    draw = ImageDraw.Draw(canvas)
    # 背景の円（ヒーローと同じ雰囲気）
    draw.ellipse([-160, 300, 340, 800], fill=(230, 215, 196))
    draw.ellipse([880, -220, 1380, 280], fill=(217, 223, 208))

    picks = ["mascot-omochi", "mascot-kinako", "mascot-kuromame"]
    x = 700
    for pid in picks:
        src = Image.open(ROOT / "images" / "products" / f"{pid}.webp")
        thumb = rounded_cover(src, (140, 140), 26)
        canvas.paste(thumb, (x, 110), thumb)
        x += 156
    src = Image.open(ROOT / "images" / "products" / "sheep-mei.webp")
    thumb = rounded_cover(src, (140, 140), 26)
    canvas.paste(thumb, (856, 290), thumb)
    src = Image.open(ROOT / "images" / "products" / "hapins-milk.webp")
    thumb = rounded_cover(src, (140, 140), 26)
    canvas.paste(thumb, (1012, 290), thumb)

    draw.text((80, 120), "はむにぎり大百科", font=font(FONT_BOLD, 76), fill=(64, 56, 47))
    draw.text((84, 240), "種類・定価・買える場所・発売予定", font=font(FONT_REG, 38), fill=(113, 102, 88))
    draw.text((84, 310), "ぬい服・図鑑27件＋はむにぎりAI", font=font(FONT_REG, 38), fill=(113, 102, 88))
    draw.text((84, 500), "非公式ファンサイト／画像は代替イラストです", font=font(FONT_REG, 28), fill=(130, 120, 108))
    out = ROOT / "images" / "og-image.png"
    canvas.save(out, optimize=True)
    print(out, canvas.size)


def make_favicons():
    src = Image.open(ROOT / "images" / "products" / "mascot-omochi.webp").convert("RGBA")
    for name, size in [("favicon-192.png", 192), ("apple-touch-icon.png", 180)]:
        icon = rounded_cover(src, (size, size), size // 5)
        bg = Image.new("RGBA", (size, size), (244, 236, 223, 255))
        bg.alpha_composite(icon)
        bg.convert("RGB").save(ROOT / "images" / name, optimize=True)
        print(name, size)
    ico = rounded_cover(src, (64, 64), 12)
    bg = Image.new("RGBA", (64, 64), (244, 236, 223, 255))
    bg.alpha_composite(ico)
    bg.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print("favicon.ico")


if __name__ == "__main__":
    make_og()
    make_favicons()
