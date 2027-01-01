"""El logotipo y el símbolo en SVG, desde los trazos que deja letra.py. uso: logo.py <trazos.txt> <carpeta>; escribe también src/ui/marca.ts"""
import sys, ast
x,CAP,P,S,tr = ast.literal_eval(open(sys.argv[1]).read()); d = sys.argv[2]; CAP = round(CAP); S = round(S); ROJO, HUESO, NOCHE = '#e5381c', '#ece6d9', '#0a0a0b'
# la H se rehace: el pilar izquierdo sube por encima de las demás letras y acaba cortado con la misma diagonal
hx = 20; W = 520; k = (tr[3][1]-tr[0][1])/(tr[3][0]-tr[0][0]); alza = 150; a, b = hx, hx+W
izq = [(a,0),(a,CAP+alza-round(S*k)),(a+S,CAP+alza),(a+S,0)]; der = [(b-S,0),(b-S,CAP),(b,CAP),(b,0)]; G = tr[1][1]-tr[0][1]; aire = 0; G = round(G*1.18)
y = lambda X: tr[0][1]+(X-tr[0][0])*k; diag = [(a+S+aire,round(y(a+S+aire))),(a+S+aire,round(y(a+S+aire)+G)),(b-S-aire,round(y(b-S-aire)+G)),(b-S-aire,round(y(b-S-aire)))]
poli = lambda Q, ox=0: 'M'+'L'.join(f'{px+ox} {CAP+alza-py}' for px,py in Q)+'Z'
H, D = poli(izq)+poli(der), poli(diag)
def mueve(c, ox):                                                    # de la tipografía (y hacia arriba) al dibujo (y hacia abajo)
    q = lambda v: f'{round(v[0]+ox)} {round(CAP+alza-v[1])}'; out = ''
    for o, a in c: out += {'moveTo': lambda: 'M'+q(a[0]), 'lineTo': lambda: 'L'+q(a[0]), 'closePath': lambda: 'Z', 'endPath': lambda: 'Z', 'qCurveTo': lambda: ''.join('Q'+q(a[n])+' '+q(a[n+1]) for n in range(0,len(a),2))}[o]()
    return out
resto = ''.join(mueve(c, ox) for l, ox, c in P[1:]); alto = CAP+alza; x0 = hx; ancho = round(x-hx-4)
svg = lambda vb, body, extra='': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{extra}>{body}</svg>\n'
LV = f'{x0} 0 {ancho} {alto}'; letras = H+resto
open(d+'/logotipo.svg','w').write(svg(LV, f'<title>HAMPA</title><path fill="{HUESO}" d="{letras}"/><path fill="{ROJO}" d="{D}"/>'))
open(d+'/logotipo-negro.svg','w').write(svg(LV, f'<title>HAMPA</title><path fill="{NOCHE}" d="{letras}"/><path fill="{ROJO}" d="{D}"/>'))
open(d+'/logotipo-una-tinta.svg','w').write(svg(LV, f'<title>HAMPA</title><path d="{letras}{D}"/>'))
SV = f'{a} 0 {W} {alto}'; open(d+'/simbolo.svg','w').write(svg(SV, f'<title>HAMPA</title><path fill="{HUESO}" d="{H}"/><path fill="{ROJO}" d="{D}"/>'))
m = 300; open(d+'/icono.svg','w').write(svg(f'{a+W/2-alto/2-m} {-m} {alto+2*m} {alto+2*m}', f'<rect x="{a+W/2-alto/2-m}" y="{-m}" width="{alto+2*m}" height="{alto+2*m}" fill="{NOCHE}"/><path fill="{HUESO}" d="{H}"/><path fill="{ROJO}" d="{D}"/>'))
open(d+'/../src/ui/marca.ts','w').write(f"// Lo escribe tools/marca/logo.py: no se toca a mano.\nexport const LOGO = {{ caja: '{LV}', letras: '{letras}', diagonal: '{D}', simbolo: '{H}', cajaS: '{SV}' }};\n")
