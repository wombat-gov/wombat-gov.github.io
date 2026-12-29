#!/usr/bin/env python3
"""Generate synthetic, non-existent-person avatar illustrations for testimonials."""
import os
from PIL import Image, ImageDraw

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'astro', 'public', 'assets', 'images', 'testimonials')
os.makedirs(OUT_DIR, exist_ok=True)

SIZE = 256

# (background, hair, skin, eyes, mouth, accent)
PALETTES = [
    ("#EAF2FF", "#2563EB", "#FCE7CF", "#1E3A8A", "#1E3A8A", "#F59E0B"),
    ("#FFF7ED", "#9A3412", "#FAD7BD", "#431407", "#431407", "#0EA5E9"),
    ("#F0FDF4", "#3F6212", "#FCE7CF", "#14532D", "#14532D", "#EC4899"),
]

def round_rect(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)

def draw_avatar(index, palette):
    bg, hair, skin, eyes, mouth, accent = palette
    img = Image.new('RGB', (SIZE, SIZE), bg)
    draw = ImageDraw.Draw(img)

    cx, cy = SIZE // 2, SIZE // 2

    # Hair background shape
    draw.ellipse([cx - 100, cy - 105, cx + 100, cy + 35], fill=hair)
    # Face
    draw.ellipse([cx - 72, cy - 48, cx + 72, cy + 95], fill=skin)
    # Hair bangs / top detail
    draw.arc([cx - 80, cy - 90, cx + 80, cy + 10], start=0, end=180, fill=hair, width=28)
    # Eyes
    draw.ellipse([cx - 34, cy - 2, cx - 14, cy + 18], fill=eyes)
    draw.ellipse([cx + 14, cy - 2, cx + 34, cy + 18], fill=eyes)
    # Eye highlights
    draw.ellipse([cx - 27, cy + 4, cx - 19, cy + 12], fill="white")
    draw.ellipse([cx + 21, cy + 4, cx + 29, cy + 12], fill="white")
    # Smile
    draw.arc([cx - 22, cy + 24, cx + 22, cy + 58], start=15, end=165, fill=mouth, width=5)
    # Accent detail (earring / badge)
    draw.ellipse([cx + 58, cy + 42, cx + 74, cy + 58], fill=accent)

    path = os.path.join(OUT_DIR, f'avatar-{index + 1}.png')
    img.save(path, 'PNG')
    return path

if __name__ == '__main__':
    for i, pal in enumerate(PALETTES):
        p = draw_avatar(i, pal)
        print('Generated', p)
