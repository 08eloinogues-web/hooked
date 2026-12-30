"""Decal atlas layout (2048x2048): name -> pixel rect. RECT gives uv0,uv1 (v up) and aspect h/w."""
PX = dict(
  stage1=(0,0,1024,200), vehicles=(1024,0,1024,200), stunts=(0,200,1024,200), props=(1024,200,1024,200), control=(0,400,1024,140),
  hotel=(1024,400,1024,220), exit=(0,540,512,190), warn_volt=(512,540,190,190), height=(702,540,322,90), bay2=(702,630,322,100), chevrons=(0,740,1024,200),
  director=(1024,620,512,150), crew=(1536,620,512,150), box_fragile=(1024,780,320,240), box_props=(1344,780,320,240), box_up=(1664,780,320,240),
  screen_a=(0,960,640,380), screen_b=(640,1040,640,380), screen_c=(1280,1040,640,380),
  call_sheet=(0,1440,360,500), poster_a=(380,1440,400,580), poster_b=(800,1440,400,580), storyboard=(1220,1440,360,500))
RECT = {k: ((x+1)/2048, 1-(y+h-1)/2048, (x+w-1)/2048, 1-(y+1)/2048, 0, h/w) for k,(x,y,w,h) in PX.items()}
