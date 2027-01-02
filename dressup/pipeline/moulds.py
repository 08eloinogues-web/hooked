"""Moldes claros (m-*.webp) para teñir prendas añadidas sin foto. Parte de los renders de public/img/p."""
import numpy as np
from PIL import Image
SRC = dict(hoodie='d-hoodie-verde', blazer='d-americana-arena', coat='abrigo-camel', bomber='bomber-oliva', overshirt='d-sobrecamisa-tabaco', trousers='d-chino-oliva', jeans='d-vaquero-claro', jeans_slim='d-vaquero-negro', skirt='d-falda-chocolate', dress='d-vestido-salvia', loafer='d-mocasin-marron', boot='bota-marron', tote='d-tote-camel', watch='reloj-acero', belt='d-cinturon', scarf='d-bufanda-gris', glasses='d-gafas')
for s, f in SRC.items():
    a = np.asarray(Image.open(f'public/img/p/{f}.webp').convert('RGBA')).astype(float); l = a[..., :3].mean(2); m = a[..., 3] > 128
    lo, mid, hi = np.percentile(l[m], [1, 55, 99]); v = np.interp(l, [lo, mid, max(hi, mid + 1)], [180 if 'jeans' in s else 105, 212 if 'jeans' in s else 205, 250 if 'jeans' not in s else 235])
    Image.fromarray(np.dstack([v, v, v, a[..., 3]]).astype('uint8'), 'RGBA').save(f'public/img/p/m-{s}.webp', quality=86, method=6)
