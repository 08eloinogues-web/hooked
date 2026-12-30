"""Adds shallow invisible skirts to the warehouse collision data so feet glide over low kerbs (stage deck, dolly track) instead of catching on them.
   python3 tools/env/skirts.py      idempotent; run after warehouse.py has written public/assets/world.json"""
import json, math, os
P = os.path.join(os.path.dirname(__file__), '../../public/assets/world.json')
w = json.load(open(P)); w['colliders'] = [c for c in w['colliders'] if c.get('tag') != 'skirt']
T = .03
def along_z(z0, y0, z1, y1, x, half):          # rises from z0 to z1
    a = -math.atan2(y1 - y0, z1 - z0) if z1 > z0 else math.atan2(y1 - y0, z0 - z1); L = math.hypot(z1 - z0, y1 - y0); n = (0, math.cos(a), math.sin(a))
    w['colliders'].append({'p': [x, round((y0+y1)/2 - n[1]*T, 4), round((z0+z1)/2 - n[2]*T, 4)], 'h': [half, T, round(L/2, 4)], 'q': [round(math.sin(a/2), 5), 0.0, 0.0, round(math.cos(a/2), 5)], 'tag': 'skirt'})
def along_x(x0, y0, x1, y1, z, half):
    a = math.atan2(y1 - y0, x1 - x0) if x1 > x0 else -math.atan2(y1 - y0, x0 - x1); L = math.hypot(x1 - x0, y1 - y0); n = (-math.sin(a), math.cos(a), 0)
    w['colliders'].append({'p': [round((x0+x1)/2 - n[0]*T, 4), round((y0+y1)/2 - n[1]*T, 4), z], 'h': [round(L/2, 4), T, half], 'q': [0.0, 0.0, round(math.sin(a/2), 5), round(math.cos(a/2), 5)], 'tag': 'skirt'})
along_z(-2.3, 0, -3.3, .12, 4, 6.5); along_z(-10.0, .12, -10.5, .28, 4, 6.5)
along_x(-2.9, 0, -2.5, .12, -8, 4.7); along_x(10.9, 0, 10.5, .12, -8, 4.7)
along_x(.5, 0, .825, .09, -.1, 2.5); along_x(1.9, 0, 1.575, .09, -.1, 2.5)
json.dump(w, open(P, 'w'), separators=(',', ':'))
