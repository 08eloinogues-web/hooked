"""La letra de la casa. Parte de Archivo (licencia OFL), estrechada y en negra, y le cambia la H y la A: el travesaño sube en diagonal, como el del logotipo.
uso: letra.py <archivo-latin-standard.woff2> <archivo-latin-ext-standard.woff2> <salida.woff2> [salida.svg del logotipo y del símbolo en esta carpeta]"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.boundsPen import BoundsPen
f = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 820, 'wdth': 70}); cm = f.getBestCmap(); gs = f.getGlyphSet()
def caja(g): p = BoundsPen(gs); gs[g].draw(p); return p.bounds
I = caja(cm[ord('I')]); S = I[2]-I[0]; CAP = I[3]; lado = I[0]; H_ = caja(cm[ord('H')]); print('caña', S, 'alto', CAP, 'H', H_)
glyf, hmtx = f['glyf'], f['hmtx']
def pon(c, polis, ancho):
    g = cm[ord(c)]; p = TTGlyphPen(None)
    for P in polis: p.moveTo(P[0]); [p.lineTo(q) for q in P[1:]]; p.closePath()
    glyf[g] = p.glyph(); hmtx[g] = (int(ancho), int(min(x for P in polis for x, _ in P)))
W = H_[2]-H_[0]; x0 = lado; x1 = x0+W; G = S*.92; R = lambda P: [(round(x), round(y)) for x, y in P]
sube = .36                                                            # lo que sube la diagonal
def H(): a, b = x0+S-2, x1-S+2; y = CAP*.5-G/2-(b-a)*sube/2-20; k = (b-a)*sube; return [R([(x0,0),(x0,CAP),(x0+S,CAP),(x0+S,0)]), R([(x1-S,0),(x1-S,CAP),(x1,CAP),(x1,0)]), R([(a,y),(a,y+G),(b,y+G+k+40),(b,y+k+40)])]
pon('H', H(), x1+lado)
A0 = caja(cm[ord('A')]); aw = (A0[2]-A0[0])*1.04; m = aw/2; t = S*.62
def A(ox): # dos hojas y un travesaño en diagonal
    d = S*1.04; L = lambda y: y/CAP*(m-t)                              # borde de fuera de la hoja izquierda a esa altura
    y = CAP*.17; g = G*.82; b0, b1 = ox+L(y)+d*.7, ox+aw-L(y+90)-d*.7
    v = CAP*.80
    return [R([(ox,0),(ox+m-t,CAP),(ox+m+t,CAP),(ox+aw,0),(ox+aw-d,0),(ox+m,v),(ox+d,0)]), R([(b0,y),(b0+g/CAP*(m-t)*.9,y+g),(b1-g/CAP*(m-t)*.0,y+g+(b1-b0)*sube*.62),(b1+12,y+(b1-b0)*sube*.62)])]
pon('A', A(A0[0]), A0[2]-A0[0]+2*A0[0]+aw*.04)
for n, v in ((1,'Hampa Titular'),(3,'Hampa Titular 1'),(4,'Hampa Titular'),(6,'HampaTitular'),(16,'Hampa Titular')): f['name'].setName(v,n,3,1,0x409); f['name'].setName(v,n,1,0,0)
f.flavor = 'woff2'; f.save(sys.argv[3]); print(os.path.getsize(sys.argv[3]))
# el logotipo y el símbolo, en trazado
if len(sys.argv) > 4:
    d = sys.argv[4]; gs = f.getGlyphSet(); x = 0; P = []; junto = {'HA': 24, 'AM': -14, 'MP': -6, 'PA': -52}; w = 'HAMPA'
    for i, c in enumerate(w):
        g = cm[ord(c)]; p = DecomposingRecordingPen(gs); gs[g].draw(p); P.append((c, x, [(o, [list(q) for q in (a if o != 'qCurveTo' else [r for s_ in decomposeQuadraticSegment(a) for r in s_])]) for o, a in p.value])); x += hmtx[g][0]+junto.get(w[i:i+2],0)
    tr = H()[2]; open(d+'/trazos.txt','w').write(repr((x,CAP,P,S,tr))); print('largo', x)
