"""Tinta, papel, brochazos y emblemas de las herencias, generados con ruido y con glifos de game-icons.net.
Uso: python3 tools/arte.py   (necesita numpy, scipy, Pillow y rsvg-convert)"""
import io, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / "assets/arte"; SAL.mkdir(parents=True, exist_ok=True)
GLIFOS = json.loads((RAIZ / "node_modules/@iconify-json/game-icons/icons.json").read_text())["icons"]

def ruido(h, w, escalas, semilla, peso=0.55):
    g = np.random.default_rng(semilla); t = np.zeros((h, w)); a = 1; s = 0
    for e in escalas:
        ey, ex = e if isinstance(e, tuple) else (e, e)
        b = g.random((h // ey + 3, w // ex + 3)); z = nd.zoom(b, (ey, ex), order=1)[:h, :w]
        t += a * z; s += a; a *= peso
    t /= s; return (t - t.min()) / (t.max() - t.min())
def escalon(x, a, b): return np.clip((x - a) / (b - a), 0, 1)
def gotas(h, w, n, semilla, cy, cx, dy, dx, rmax):
    g = np.random.default_rng(semilla); m = np.zeros((h, w)); yy, xx = np.mgrid[0:h, 0:w]
    for _ in range(n):
        y, x = g.normal(cy, dy), g.normal(cx, dx); r = rmax * g.random() ** 3 + 1.2; e = 1 + g.random() * 1.4; th = g.random() * np.pi
        y0, y1, x0, x1 = [int(max(0, v)) for v in (y - r * 3, y + r * 3 + 1, x - r * 3, x + r * 3 + 1)]
        Y, X = yy[y0:y1, x0:x1] - y, xx[y0:y1, x0:x1] - x
        if not Y.size: continue
        u, v = X * np.cos(th) + Y * np.sin(th), -X * np.sin(th) + Y * np.cos(th)
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], escalon(1.15 - np.hypot(u / e, v) / r, 0, .18))
    return m
def alfa(a, rgb=(0, 0, 0)):
    im = np.zeros((*a.shape, 4), np.uint8); im[..., :3] = rgb; im[..., 3] = np.clip(a * 255, 0, 255); return Image.fromarray(im)
def guarda(im, n, q=82): im.save(SAL / n, "WEBP", quality=q, method=6); print(n, im.size, (SAL / n).stat().st_size // 1024, "KB")

def marco():
    """Borde de tinta rozada, como el de las páginas de cada herencia. Solo alfa: el color lo pone el CSS."""
    h, w = 1400, 1100; yy, xx = np.mgrid[0:h, 0:w]
    d = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]).astype(float)
    esq = np.minimum.reduce([np.hypot(xx, yy), np.hypot(w - xx, yy), np.hypot(xx, h - yy), np.hypot(w - xx, h - yy)])
    g = ruido(h, w, [220, 110, 48, 20, 8], 7); fino = ruido(h, w, [6, 3], 9)
    # Pinceladas en diagonal en las esquinas
    rot = nd.rotate(ruido(1900, 1900, [(340, 9), (120, 5), (60, 3)], 21), 38, reshape=False, order=1)[250:250 + h, 400:400 + w]
    ancho = 10 + 78 * g + 190 * np.exp(-esq / 190) * (.35 + rot)
    a = escalon(ancho - d, 0, 34) * (.45 + .55 * escalon(rot + .5 * g, .45, .95)) * (.62 + .38 * escalon(fino, .2, .55))
    a = np.maximum(a, gotas(h, w, 80, 3, h * .97, w * .06, 60, 60, 10) * .9); a = np.maximum(a, gotas(h, w, 50, 5, h * .03, w * .96, 45, 60, 8) * .85)
    guarda(alfa(a), "marco.webp", 70)
def brocha():
    h, w = 90, 700; g = ruido(h, w, [(6, 260), (3, 140), (2, 60)], 4); yy, xx = np.mgrid[0:h, 0:w]
    borde = 16 * ruido(1, w, [(1, 90), (1, 30)], 8)[0]; y = np.minimum(yy - 8 - borde, h - 10 - borde[::-1] - yy)
    pts = 40 + 60 * ruido(h, 1, [(12, 1), (4, 1)], 6); x = np.minimum(xx - pts * .6, w - 20 - pts * 1.6 - xx)
    guarda(alfa(escalon(y, 0, 6) * escalon(x, 0, 40) * (.5 + .5 * escalon(g, .3, .62))), "brocha.webp", 60)
def papel():
    h, w = 1200, 1000; g = ruido(h, w, [260, 130, 60], 31); f = ruido(h, w, [4, 2], 32); r = np.random.default_rng(12)
    # Grietas: aristas de un diagrama de Voronoi, como en las páginas del manual
    p = np.column_stack([r.random(75) * h, r.random(75) * w]); yy, xx = np.mgrid[0:h, 0:w]
    ds = np.sort(np.stack([np.hypot(yy - a, xx - b) for a, b in p]), axis=0)[:2]; grieta = escalon(1.6 - (ds[1] - ds[0]), 0, 1.6)
    t = 246 + 5 * (g - .5) * 2 + 3 * (f - .5) - 13 * grieta * escalon(g, .35, .7) - 10 * escalon(g, .72, .95)
    im = np.stack([t, t - .6, t - 1.4], -1); guarda(Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)), "papel.webp", 72)

EMBLEMAS = {"cantasangre": ("vampire-dracula", 0x8a0e1b, .74), "danzasombra": ("shadow-grasp", 0x3a3a44, .84), "hablamuertos": ("haunting", 0x5b429a, .84), "metamorfo": ("werewolf", 0x226a9c, .86), "morabosques": ("dead-wood", 0x55802a, .88), "siembrarruina": ("third-eye", 0x3d7480, .7), "tejesuertes": ("juggler", 0xb8651a, .84)}
def glifo(n, lado):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{lado}" height="{lado}">{GLIFOS[n]["body"].replace("currentColor", "#000")}</svg>'
    return np.asarray(Image.open(io.BytesIO(subprocess.run(["rsvg-convert"], input=svg.encode(), capture_output=True, check=True).stdout)).convert("RGBA"))[..., 3] / 255
def emblema(k, n, color, esc, i):
    h, w = 800, 640; rgb = np.array([color >> 16, color >> 8 & 255, color & 255]); s = 100 + i * 7
    # Mancha de color por detrás: brochazos cruzados y salpicaduras
    yy, xx = np.mgrid[0:h, 0:w]; g = ruido(h, w, [150, 70, 30, 12], s)
    tr = nd.rotate(ruido(1300, 1300, [(420, 16), (200, 8), (90, 4)], s + 1), 62 - i * 9, reshape=False, order=1)[250:250 + h, 330:330 + w]
    d = np.hypot((yy - h * .5) / 330, (xx - w * .5) / 235); mancha = escalon(1.02 - d + (g - .5) * .9, 0, .12) * escalon(tr, .36, .56) * .82
    mancha = np.maximum(mancha, gotas(h, w, 70, s + 2, h * .5, w * .5, 210, 170, 17) * .9)
    lado = int(w * esc); m = glifo(n, lado); tinta = np.zeros((h, w)); y0, x0 = (h - lado) // 2, (w - lado) // 2; tinta[y0:y0 + lado, x0:x0 + lado] = m
    # El perfil tiembla, como pintado con pincel, y la tinta se seca en los trazos
    dy, dx = (ruido(h, w, [40, 14, 6], s + 3) - .5) * 15, (ruido(h, w, [40, 14, 6], s + 4) - .5) * 15
    tinta = nd.map_coordinates(tinta, [yy + dy, xx + dx], order=1); seco = nd.rotate(ruido(1300, 1300, [(300, 7), (140, 4)], s + 5), 28, reshape=False, order=1)[250:250 + h, 330:330 + w]
    tinta = escalon(nd.gaussian_filter(tinta, .8), .35, .65) * (.2 + .8 * escalon(seco, .27, .4)); tinta = np.maximum(tinta, gotas(h, w, 60, s + 6, h * .5, w * .5, 170, 150, 8) * .95)
    a = tinta + mancha * (1 - tinta); c = (np.array([22, 19, 21]) * tinta[..., None] + rgb * (mancha * (1 - tinta))[..., None]) / np.maximum(a, 1e-3)[..., None]
    guarda(Image.fromarray(np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)), f"her-{k}.webp", 78)

if __name__ == "__main__":
    marco(); brocha(); papel()
    for i, (k, (n, c, e)) in enumerate(EMBLEMAS.items()): emblema(k, n, c, e, i)
