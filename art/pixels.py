"""Small drawing tools shared by the scenery, buildings and inventory art."""
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor

OUT = Path(__file__).resolve().parents[1] / 'assets'
OUT.mkdir(exist_ok=True)


@lru_cache(maxsize=2048)
def color(c):
    return ImageColor.getrgb(c) if isinstance(c, str) else c


def mix(a, b, t):
    t = min(1, max(t, 0))
    return tuple(round(x+(y-x)*t) for x, y in zip(color(a), color(b)))


@lru_cache(maxsize=200)
def halo(rx, ry, c, opacity):
    img = Image.new("RGBA", (2*rx+1, 2*ry+1))
    px = img.load()
    for y in range(-ry, ry+1):
        for x in range(-rx, rx+1):
            f = max(0, 1-((x/rx)**2+(y/ry)**2)**.5)
            px[x+rx, y+ry] = (*color(c), round(opacity*f*f))
    return img


class Pad:
    def __init__(self, size, offset=(0, 0), bg=None):
        self.img = Image.new('RGBA', size, bg)
        self.draw = ImageDraw.Draw(self.img)
        self.x, self.y = offset

    def move(self, x, y):
        self.x, self.y = x, y

    def pts(self, coords):
        return [(round(x+self.x), round(y+self.y)) for x, y in zip(coords[::2], coords[1::2])]

    def r(self, c, *xy):
        self.draw.rectangle(self.pts(xy), fill=c)

    def e(self, c, *xy):
        self.draw.ellipse(self.pts(xy), fill=c)

    def l(self, c, *xy, w=1):
        self.draw.line(self.pts(xy), fill=c, width=w)

    def p(self, c, *xy):
        self.draw.polygon(self.pts(xy), fill=c)

    def dot(self, c, x, y):
        self.draw.point((round(self.x+x), round(self.y+y)), fill=c)

    def glow(self, c, x, y, rx, ry, strength):
        self.img.alpha_composite(halo(rx, ry, c, strength),
                                 dest=(round(self.x+x)-rx, round(self.y+y)-ry))

    def save(self, name, opaque=False):
        im = self.img.convert('RGB') if opaque else self.img
        im.save(OUT / (name+'.png'), optimize=True)
