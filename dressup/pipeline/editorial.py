"""Compone los bodegones editoriales de cada estilo con las prendas recortadas de public/img/p."""
import numpy as np
from PIL import Image, ImageChops, ImageFilter
import os
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'img'); W, H = 1080, 1440
# estilo: fondo, [(prenda, centro x, centro y, alto relativo, giro)]
S = {
 'minimalista': ('#CFCAC0', [('pantalon-negro', .66, .60, .74, 3), ('tee-blanca', .36, .36, .52, -5), ('zapatilla-blanca', .27, .80, .17, -14)]),
 'urbano': ('#8E928B', [('vaquero-indigo', .68, .62, .70, 4), ('d-hoodie-negro', .58, .34, .46, 6), ('bomber-oliva', .33, .42, .56, -6), ('d-zapatilla-negra', .28, .83, .17, -12)]),
 'elegante-informal': ('#C6B8A4', [('d-pantalon-crudo', .70, .62, .70, 4), ('camisa-celeste', .60, .34, .48, 7), ('americana-marino', .34, .43, .58, -5), ('d-mocasin-marron', .30, .83, .15, -10)]),
 'contemporaneo': ('#D3CEC4', [('pantalon-negro', .66, .63, .70, 4), ('d-punto-terracota', .38, .36, .54, -7), ('d-tote-camel', .28, .78, .32, -5)]),
 'clasico': ('#6B6450', [('d-pantalon-marino', .70, .63, .68, 4), ('camisa-blanca', .60, .33, .46, 7), ('d-americana-arena', .35, .42, .56, -6), ('d-mocasin-marron', .30, .82, .15, -8), ('d-cinturon', .66, .87, .11, 6)]),
 'deportivo': ('#B6BFC2', [('d-vaquero-negro', .70, .62, .66, 5), ('sudadera-gris', .40, .37, .56, -6), ('zapatilla-blanca', .30, .80, .20, -14)]),
 'lujo-informal': ('#B9A68A', [('d-pantalon-crudo', .72, .64, .68, 4), ('d-cuello-gris', .62, .34, .50, 6), ('abrigo-camel', .36, .47, .80, -4), ('mocasin-negro', .68, .90, .12, 8)]),
 'formal': ('#2A2A28', [('pantalon-gris', .71, .64, .68, 4), ('camisa-blanca', .61, .33, .47, 7), ('d-americana-negra', .35, .42, .56, -6), ('mocasin-negro', .30, .83, .15, -8), ('reloj-acero', .55, .80, .22, 18)]),
 'vintage': ('#B5834F', [('d-vaquero-claro', .69, .62, .68, 5), ('d-tee-arena', .60, .33, .46, 7), ('d-sobrecamisa-tabaco', .34, .42, .58, -6), ('bota-marron', .30, .83, .19, -6)]),
 'vanguardista': ('#6E7342', [('d-falda-chocolate', .66, .64, .56, 7), ('cuello-vuelto-negro', .38, .35, .56, -9), ('d-bota-negra', .28, .80, .24, -10), ('d-gafas', .72, .22, .08, 14)]),
 'maleta': ('#8C7F6A', [('pantalon-negro', .78, .62, .62, 5), ('cuello-vuelto-negro', .66, .30, .46, 8), ('abrigo-camel', .33, .46, .80, -7), ('bota-marron', .60, .86, .19, -6), ('bolso-negro', .24, .88, .20, -4)]),
}
rng = np.random.default_rng(7)
def backdrop(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float); y, x = np.mgrid[0:H, 0:W]; l = 1.10 - .26 * np.hypot((x / W - .28) * .9, y / H - .18); l += rng.normal(0, .008, (H, W))
    return Image.fromarray(np.clip(c * l[..., None], 0, 255).astype('uint8'))
for name, (bg, items) in S.items():
    im = backdrop(bg).convert('RGB')
    for key, cx, cy, h, rot in items:
        g = Image.open(f'{R}/p/{key}.webp').convert('RGBA'); g = g.crop(g.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox()); k = h * H / g.height
        if g.width * k > W * .66: k = W * .66 / g.width
        g = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS).rotate(rot, Image.BICUBIC, expand=True); px, py = round(cx * W - g.width / 2), round(cy * H - g.height / 2)
        for dx, dy, r, o in ((26, 40, 34, .34), (7, 10, 8, .36)):
            a = Image.new('L', (W, H)); a.paste(g.getchannel('A'), (px + dx, py + dy)); a = a.filter(ImageFilter.GaussianBlur(r)).point(lambda v, o=o: int(v * o)); im = Image.composite(ImageChops.multiply(im, Image.new('RGB', (W, H), '#1d1712')), im, a)
        im.paste(g, (px, py), g)
    im.resize((900, 1200), Image.LANCZOS).save(f'{R}/e/{name}.webp', quality=86)
