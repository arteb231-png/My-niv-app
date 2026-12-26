"""The title of a cover: a small white line and big yellow ones, inside the part of the picture that no app covers."""

from PIL import Image, ImageDraw

from engine.export import _font


def words(size, first, lines, top=0.655, width=0.90):
    W, H = size
    out = Image.new("RGBA", size)
    y = top * H
    for text, colour, share in ((first, "#ffffff", 0.62), *((s, "#ffe23d", width) for s in lines)):
        font = _font(200, text)
        px = min(200 * share * W / font.getlength(text), 0.105 * H)
        font = _font(int(px), text)
        box = font.getbbox(text)
        w = int(0.085 * px) + int(0.004 * W)
        x = (W - font.getlength(text)) / 2
        shade = Image.new("RGBA", size)
        ImageDraw.Draw(shade).text((x + 0.03 * px, y - box[1] + 0.07 * px), text, font=font, fill="#130d1c", stroke_width=w, stroke_fill="#130d1c")
        out.alpha_composite(shade)
        ImageDraw.Draw(out).text((x, y - box[1]), text, font=font, fill=colour, stroke_width=w, stroke_fill="#130d1c")
        y += box[3] - box[1] + 0.17 * px + w
    return out.rotate(2.5, Image.BICUBIC, center=(W / 2, (y + top * H) / 2))
