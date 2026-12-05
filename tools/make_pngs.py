"""Generates the transparent PNG props used in the scene (assets/img/*.png).

Run from the project root:  python tools/make_pngs.py
Everything is drawn with Pillow at 4x size and downscaled for anti-aliasing,
so the images are original work (no third-party assets).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)
SS = 4  # supersampling factor


def canvas(w, h):
    return Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0))


def finish(img, w, h, name):
    img.resize((w, h), Image.LANCZOS).save(OUT / name)
    print("wrote", OUT / name)


def s(*vals):
    """Scale coordinates to the supersampled canvas."""
    return [v * SS for v in vals]


def drop_shadow(img, offset=(6, 8), blur=10, alpha=110):
    a = img.split()[-1]
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    shadow.putalpha(a.point(lambda p: alpha if p > 0 else 0))
    shadow = shadow.filter(ImageFilter.GaussianBlur(blur * SS / 2))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0))
    base.paste(shadow, (offset[0] * SS, offset[1] * SS), shadow)
    return Image.alpha_composite(base, img)


def sticky_note():
    w = h = 256
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # note body with a folded bottom-right corner
    body = [s(20, 20), s(236, 20), s(236, 196), s(196, 236), s(20, 236)]
    d.polygon([tuple(p) for p in body], fill=(255, 226, 92, 255))
    # top adhesive strip, a bit darker
    d.rectangle(s(20, 20, 236, 52), fill=(242, 205, 60, 255))
    # folded corner
    d.polygon([tuple(s(236, 196)), tuple(s(196, 196)), tuple(s(196, 236))], fill=(214, 178, 40, 255))
    img = drop_shadow(img)
    finish(img, w, h, "sticky-note.png")


def padlock(open_=False):
    w, h = 256, 320
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    # shackle
    shackle_col = (190, 198, 210, 255)
    if open_:
        d.arc(s(62, 10, 194, 150), 180, 360, fill=shackle_col, width=22 * SS)
        d.rectangle(s(62, 80, 84, 130), fill=shackle_col)  # left leg lifted
        d.rectangle(s(172, 80, 194, 110), fill=shackle_col)
    else:
        d.arc(s(62, 40, 194, 180), 180, 360, fill=shackle_col, width=22 * SS)
        d.rectangle(s(62, 108, 84, 150), fill=shackle_col)
        d.rectangle(s(172, 108, 194, 150), fill=shackle_col)
    # body
    body_col = (60, 200, 120, 255) if open_ else (232, 168, 40, 255)
    rim_col = (30, 140, 80, 255) if open_ else (180, 110, 20, 255)
    d.rounded_rectangle(s(30, 140, 226, 300), radius=26 * SS, fill=rim_col)
    d.rounded_rectangle(s(38, 148, 218, 290), radius=22 * SS, fill=body_col)
    # keyhole
    d.ellipse(s(110, 190, 146, 226), fill=(40, 30, 20, 255))
    d.polygon([tuple(s(118, 215)), tuple(s(138, 215)), tuple(s(146, 262)), tuple(s(110, 262))], fill=(40, 30, 20, 255))
    # highlight (drawn on its own layer and blended, otherwise it would cut a hole in the alpha)
    hl = canvas(w, h)
    ImageDraw.Draw(hl).rounded_rectangle(s(50, 158, 80, 270), radius=12 * SS, fill=(255, 255, 255, 70))
    img = Image.alpha_composite(img, hl)
    img = drop_shadow(img)
    finish(img, w, h, "padlock-open.png" if open_ else "padlock.png")


def arrow():
    w, h = 320, 160
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    pts = [(10, 55), (190, 55), (190, 15), (305, 80), (190, 145), (190, 105), (10, 105)]
    d.polygon([tuple(s(*p)) for p in pts], fill=(255, 70, 70, 255))
    inner = [(22, 65), (200, 65), (200, 36), (284, 80), (200, 124), (200, 95), (22, 95)]
    d.polygon([tuple(s(*p)) for p in inner], fill=(255, 120, 110, 255))
    img = drop_shadow(img)
    finish(img, w, h, "arrow.png")


def trophy():
    w, h = 320, 360
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    gold, dark, light = (255, 200, 40, 255), (200, 140, 20, 255), (255, 240, 150, 255)
    # handles
    d.ellipse(s(20, 50, 110, 160), outline=dark, width=18 * SS)
    d.ellipse(s(210, 50, 300, 160), outline=dark, width=18 * SS)
    # cup
    d.pieslice(s(60, -60, 260, 220), 0, 180, fill=gold)
    d.rectangle(s(60, 30, 260, 80), fill=gold)
    d.rectangle(s(52, 22, 268, 42), fill=dark)
    # stem and base
    d.polygon([tuple(s(140, 210)), tuple(s(180, 210)), tuple(s(190, 270)), tuple(s(130, 270))], fill=dark)
    d.rounded_rectangle(s(90, 268, 230, 300), radius=8 * SS, fill=gold)
    d.rounded_rectangle(s(70, 300, 250, 340), radius=10 * SS, fill=dark)
    # star
    import math
    cx, cy, r1, r2 = 160, 110, 48, 20
    star = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        r = r1 if i % 2 == 0 else r2
        star.append(tuple(s(cx + r * math.cos(ang), cy + r * math.sin(ang))))
    d.polygon(star, fill=light)
    img = drop_shadow(img)
    finish(img, w, h, "trophy.png")


if __name__ == "__main__":
    sticky_note()
    padlock(False)
    padlock(True)
    arrow()
    trophy()
