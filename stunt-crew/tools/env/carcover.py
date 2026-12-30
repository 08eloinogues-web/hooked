"""Cloth-simulates a fitted dust sheet over a lofted car body -> data/carcover.npz"""
import bpy, numpy as np, os, math
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
# lofted fastback body: x along the car (nose at -2.25), sections as half-width / base / shoulder / roof
ST = [(-2.25,.62,.30,.50,.52,.5),(-2.1,.80,.24,.62,.66,.6),(-1.6,.90,.2,.74,.80,.6),(-.95,.93,.2,.82,.90,.62),(-.75,.93,.2,.86,.98,.62),(-.05,.93,.2,.90,1.33,.6),(.55,.93,.2,.92,1.36,.6),(1.15,.93,.2,.94,1.22,.56),(1.75,.90,.22,.95,1.0,.6),(2.15,.82,.28,.90,.93,.6),(2.25,.70,.34,.80,.82,.5)]
V, F, n = [], [], 13
for x,w,b,s,r,t in ST:
    half = [(w*.9,b),(w,b+.12),(w,s-.1),(w*.97,s),(w*t+.12,s+(r-s)*.55 if r-s>.1 else r-.02),(w*t,r-.02),(0,r)]
    for p in half + [(-y,z) for y,z in half[-2::-1]]: V.append((x,p[0],p[1]))
for i in range(len(ST)-1):
    for j in range(n-1): a=i*n+j; F.append((a,a+1,a+n+1,a+n))
    F.append((i*n+n-1,i*n,i*n+n,i*n+2*n-1))
F.append(tuple(range(n))[::-1]); F.append(tuple(range((len(ST)-1)*n,len(ST)*n)))
me=bpy.data.meshes.new('body'); me.from_pydata(V,[],F); body=bpy.data.objects.new('body',me); sc.collection.objects.link(body); sb=body.modifiers.new('s','SUBSURF'); sb.levels=2
def coll(o,t=.012,f=20): m=o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=t; o.collision.cloth_friction=f; o.collision.damping=.6
coll(body)
for x in(-.55,): 
    for s in(-1,1): bpy.ops.mesh.primitive_uv_sphere_add(radius=.1,location=(x,s*1.0,.98)); o=bpy.context.object; o.scale=(.9,1.1,.75); coll(o)
bpy.ops.mesh.primitive_plane_add(size=12); coll(bpy.context.object,.01,40)
nx,ny=112,72; L,Wd=5.7,4.1
P=[((i/nx-.5)*L,(j/ny-.5)*Wd,1.52) for i in range(nx+1) for j in range(ny+1)]
Q=[(i*(ny+1)+j,(i+1)*(ny+1)+j,(i+1)*(ny+1)+j+1,i*(ny+1)+j+1) for i in range(nx) for j in range(ny)]
cm=bpy.data.meshes.new('cloth'); cm.from_pydata(P,[],Q); c=bpy.data.objects.new('cloth',cm); sc.collection.objects.link(c)
m=c.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=7; s.mass=.35; s.tension_stiffness=25; s.compression_stiffness=25; s.shear_stiffness=8; s.bending_stiffness=.6; s.air_damping=1.5; m.collision_settings.collision_quality=3; m.collision_settings.distance_min=.012; m.collision_settings.use_self_collision=True; m.collision_settings.self_distance_min=.01
sc.frame_end=70; m.point_cache.frame_end=70
for f in range(1,71): sc.frame_set(f)
e=c.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.shade_smooth()
v=np.array([x.co for x in e.vertices]); N=np.array([x.normal for x in e.vertices]); os.makedirs('data',exist_ok=True)
np.savez_compressed('data/carcover.npz',v=v.astype('f'),n=N.astype('f'),uv=np.array([(p[1],p[0]) for p in P],'f'),f=np.array(Q,'i')); print('cover',v.min(0),v.max(0))
