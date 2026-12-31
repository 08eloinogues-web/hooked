"""Mobiliario del local. Origen en el suelo, al centro del mueble; -y es el frente. Las piezas que se mueven van aparte:
puertas con el eje en x=0 (abren hacia +x) y cajones con el origen en su sitio cerrado."""
import math, random
import numpy as np
from kit import smooth
PI = math.pi
def tirador(k, x, y, z, w=.10, m='brass'):
    k.sweep(m, smooth([(x-w/2,y,z),(x-w/2,y-.026,z),(x+w/2,y-.026,z),(x+w/2,y,z)],3), .0055, 8)
def pomo(k, x, y, z, m='brass', r=.015):
    with k.at(x,y,z,rx=PI/2): k.lathe(m,[(0,0),(r*.9,0),(r*.9,.003),(r*.45,.006),(r*.42,.018),(r,.024),(r,.032),(r*.6,.037),(0,.038)],18)
def panel(k, m, x, y, z, w, h, t=.02, marco=.055, m2=None):       # puerta de cuarterones, con el centro en (x,z) y la cara en y
    for s in (-1,1): k.box(m,(x+s*(w/2-marco/2),y+t/2,z),(marco,t,h),b=.003); k.box(m,(x,y+t/2,z+s*(h/2-marco/2)),(w-2*marco,t,marco),b=.003)
    k.box(m2 or m,(x,y+t/2+.004,z),(w-2*marco+.004,t*.5,h-2*marco+.004),b=.002)
def patas(k, m, w, d, h, a=.05, b=.035, abre=.02):
    for sx in (-1,1):
        for sy in (-1,1): k.beam(m,(sx*(w/2-a),sy*(d/2-a),h),(sx*(w/2-a+abre),sy*(d/2-a+abre),0),b)
def add(new, label):
    r = random.Random(12)
    # --- armario de chapa: 0.92 x 0.46 x 1.86, dos puertas, cuatro baldas a z .12 .52 .92 1.32
    k = new('armario'); W,D,H = .92,.46,1.86
    for s in (-1,1): k.box('paint_grey',(s*(W/2-.011),0,H/2+.03),(.022,D,H-.06),b=.004)
    k.box('paint_grey',(0,D/2-.008,H/2+.03),(W-.04,.014,H-.08),b=.002); k.box('paint_grey',(0,0,H-.014),(W,D,.028),b=.006); k.box('paint_grey',(0,0,.085),(W-.04,D-.02,.05),b=.003)
    for z in (.52,.92,1.32): k.box('steel_galv',(0,.008,z-.009),(W-.05,D-.05,.018),b=.004); k.box('steel_galv',(0,-D/2+.036,z-.016),(W-.05,.012,.03),b=.002)
    [k.lathe('rubber',[(0,0),(.022,0),(.022,.02),(.012,.03),(.012,.06),(0,.06)],14,(sx*.40,sy*.18,0)) for sx in (-1,1) for sy in (-1,1)]
    for s,n in ((1,'armario_i'),(-1,'armario_d')):
        k = new(n); w = W/2-.008; k.box('paint_grey',(s*w/2,-.009,0),(w,.018,1.70),b=.004); k.box('paint_grey',(s*w/2,-.020,0),(w-.10,.006,1.52),b=.0028)
        for j in range(5): k.box('case_black',(s*w/2,-.0235,.62-j*.024),(.20,.003,.007),b=.001)
        if s > 0: k.box('steel_alu',(w-.05,-.024,.0),(.026,.012,.15),b=.004); k.sweep('steel_alu',smooth([(w-.05,-.026,-.045),(w-.05,-.052,-.03),(w-.05,-.056,.02),(w-.05,-.05,.05)],4),.006,8)
        else: k.box('paper',(-w/2,-.0245,.36),(.13,.001,.085),b=.0004); k.box('paint_accent',(-w/2,-.0252,.387),(.13,.001,.022),b=.0004)
        [k.cyl('steel_galv',(0,-.004,z-.04),(0,-.004,z+.04),.007,10) for z in (-.66,0,.66)]
    # --- vitrina de botica: madera oscura, dos puertas de cristal, 1.0 x 0.40 x 1.92; baldas z .48 .86 1.24 1.60
    k = new('vitrina'); W,D,H = 1.0,.40,1.92
    for s in (-1,1): k.box('wood_dark',(s*(W/2-.015),0,H/2),(.03,D,H-.06),b=.004)
    k.box('panel_wood',(0,D/2-.010,H/2),(W-.05,.014,H-.10),b=.002); k.box('wood_dark',(0,0,.45),(W-.04,D-.02,.03),b=.004); k.box('wood_dark',(0,-.004,.05),(W+.03,D+.03,.10),b=.008)
    k.box('wood_dark',(0,-.006,H-.03),(W+.04,D+.03,.035),b=.008); k.box('wood_dark',(0,-.012,H+.005),(W+.08,D+.06,.03),b=.012); k.box('brass',(0,-D/2-.012,H-.056),(W,.006,.010),b=.002)
    for z in (.86,1.24,1.60): k.box('steel_alu',(0,.01,z-.006),(W-.07,D-.07,.010),b=.003); [k.cyl('brass',(sx*(W/2-.04),sy*.13,z-.018),(sx*(W/2-.04),sy*.13,z-.010),.006,8) for sx in (-1,1) for sy in (-1,1)]
    for s in (-1,1): panel(k,'wood_dark',s*.235,-D/2-.004,.27,.455,.32,m2='panel_wood'); pomo(k,s*.05,-D/2-.004,.30)
    for s,n in ((1,'vitrina_i'),(-1,'vitrina_d')):
        k = new(n); w,h = W/2-.034,1.36; k.box('wood_dark',(s*.021,-.010,0),(.042,.020,h),b=.004); k.box('wood_dark',(s*(w-.021),-.010,0),(.042,.020,h),b=.004)
        for z,t in ((-h/2+.025,.05),(h/2-.025,.05),(.20,.022)): k.box('wood_dark',(s*w/2,-.010,z),(w-.08,.018,t),b=.003)
        k.box('glass_clear',(s*w/2,-.010,0),(w-.08,.004,h-.09),b=.0005); pomo(k,s*(w-.021),-.020,-.02)
    # --- cajonera de taller: 0.70 x 0.48 x 0.96, cinco cajones; tapa con goma
    k = new('cajonera'); W,D,H = .70,.48,.96
    for s in (-1,1): k.box('paint_accent',(s*(W/2-.012),0,.52),(.024,D,.80),b=.006)
    k.box('paint_accent',(0,D/2-.008,.52),(W-.03,.016,.80),b=.002); k.box('paint_accent',(0,0,.135),(W,D,.035),b=.006); k.box('paint_accent',(0,0,.925),(W,D,.030),b=.008); k.box('rubber',(0,0,.944),(W-.05,D-.05,.010),b=.003)
    for sx in (-1,1):
        for sy in (-1,1):
            k.box('steel_galv',(sx*.28,sy*.17,.105),(.07,.07,.012),b=.002)
            with k.at(sx*.28,sy*.17+.012,.05,rx=0,ry=PI/2): k.lathe('rubber_tyre',[(0,-.014),(.040,-.014),(.048,-.008),(.048,.008),(.040,.014),(0,.014)],22)
            for q in (-.020,.020): k.box('steel_galv',(sx*.28+q,sy*.17+.006,.075),(.004,.034,.06),b=.001)
    k.sweep('steel_alu',smooth([(W/2,-.16,.80),(W/2+.06,-.16,.82),(W/2+.06,.16,.82),(W/2,.16,.80)],5),.011,10)
    for i,h in enumerate((.112,.112,.150,.180,.190)):
        k = new(f'cajon{i}'); w,d = W-.06,D-.05; k.box('paint_accent',(0,-D/2-.010,0),(w+.004,.018,h-.008),b=.004); k.box('steel_alu',(0,-D/2-.024,h/2-.026),(w-.06,.014,.014),b=.004); k.box('steel_alu',(0,-D/2-.018,h/2-.019),(w-.06,.020,.004),b=.001)
        k.box('steel_galv',(0,.0,-h/2+.010),(w-.02,d-.01,.004),b=.001); [k.box('steel_galv',(s*(w/2-.012),0,-.012),(.003,d-.01,h-.045),b=.001) for s in (-1,1)]; k.box('steel_galv',(0,d/2-.008,-.012),(w-.02,.003,h-.045),b=.001); k.box('foam',(0,0,-h/2+.018),(w-.03,d-.02,.010),b=.002)
        k.box('paper',(-w/2+.055,-D/2-.0195,-.012),(.055,.001,.024),b=.0003)
    # --- nevera vieja: 0.66 x 0.62 x 1.62; puerta entera; baldas z .34 .66 .98 1.26
    k = new('nevera'); W,D,H = .66,.58,1.62
    k.lathe('paint_white',[(0,0)],3) if False else None
    for s in (-1,1): k.box('esmalte',(s*(W/2-.026),.02,H/2+.05),(.052,D-.06,H-.10),b=.022)
    k.box('esmalte',(0,D/2-.035,H/2+.05),(W-.05,.05,H-.12),b=.01); k.box('esmalte',(0,.02,H-.03),(W,D-.06,.075),b=.034); k.box('esmalte',(0,.02,.13),(W,D-.06,.08),b=.018); k.box('steel_dark',(0,.03,.075),(W-.08,D-.12,.05),b=.004)
    for z in (.34,.66,.98,1.26): k.sweep('steel_alu',[(-W/2+.055,-.17,z-.006),(W/2-.055,-.17,z-.006),(W/2-.055,.20,z-.006),(-W/2+.055,.20,z-.006)],.004,6,closed=True); [k.cyl('steel_alu',(x,-.17,z-.006),(x,.20,z-.006),.0022,6) for x in np.linspace(-W/2+.08,W/2-.08,13)]
    k.box('luz_calida',(0,.06,H-.078),(.16,.06,.016),b=.004); [k.lathe('rubber',[(0,0),(.022,0),(.02,.05),(0,.05)],12,(sx*.26,sy*.2,0)) for sx in (-1,1) for sy in (-1,1)]
    k = new('nevera_p'); h = 1.42; k.box('esmalte',(W/2,-.035,0),(W,.075,h),b=.034); k.box('rubber',(W/2,.006,0),(W-.05,.012,h-.05),b=.004); k.box('esmalte',(W/2,.022,-.05),(W-.14,.022,h-.30),b=.010)
    k.sweep('brass',smooth([(W-.07,-.070,.36),(W-.07,-.118,.33),(W-.07,-.122,.16),(W-.07,-.072,.13)],6),.010,12); k.box('brass',(W/2,-.074,.52),(.18,.006,.035),b=.002); [k.box('steel_alu',(W/2,-.0735,.52+q),(.19,.003,.004),b=.001) for q in (-.024,.024)]
    for z in (-.42,-.02): k.box('esmalte',(W/2,.055,z),(W-.18,.075,.012),b=.004); k.sweep('steel_alu',[(.10,.09,z+.06),(W-.10,.09,z+.06)],.004,6); [k.cyl('steel_alu',(x,.09,z),(x,.09,z+.06),.003,6) for x in (.10,W/2,W-.10)]
    # --- estantería de ángulo: 1.30 x 0.46 x 1.90; baldas z .20 .74 1.28 1.82
    k = new('rack'); W,D,H = 1.30,.46,1.90
    for sx in (-1,1):
        for sy in (-1,1):
            k.box('steel_galv',(sx*(W/2-.002),sy*(D/2-.02),H/2),(.003,.040,H),b=.0008); k.box('steel_galv',(sx*(W/2-.02),sy*(D/2-.002),H/2),(.040,.003,H),b=.0008); k.box('rubber',(sx*(W/2-.018),sy*(D/2-.018),.012),(.048,.048,.024),b=.004)
            [k.cyl('case_black',(sx*(W/2-.02),sy*(D/2)-(.0002 if sy>0 else -.0002),z),(sx*(W/2-.02),sy*(D/2+.0012),z),.0045,8) for z in np.arange(.06,1.88,.075)]
        k.beam('steel_galv',(sx*(W/2+.001),-D/2+.03,.24),(sx*(W/2+.001),D/2-.03,1.24),.003,.022)
    for z in (.20,.74,1.28,1.82): k.box('wood_ply',(0,0,z-.010),(W-.012,D-.012,.018),b=.002); [k.box('steel_galv',(0,s*(D/2-.003),z-.020),(W-.01,.004,.042),b=.001) for s in (-1,1)]
    k.beam('steel_galv',(-W/2+.02,D/2+.001,.30),(W/2-.02,D/2+.001,1.70),.022,.003); k.beam('steel_galv',(W/2-.02,D/2+.004,.30),(-W/2+.02,D/2+.004,1.70),.022,.003)
    # --- caja fuerte: 0.52 x 0.50 x 0.62; puerta gorda con rueda
    k = new('caja'); W,D,H = .52,.50,.62
    for s in (-1,1): k.box('paint_navy',(s*(W/2-.03),0,H/2+.03),(.06,D,H-.06),b=.012); k.box('paint_navy',(0,0,.03+.03+s*0+(.0 if s<0 else H-.09)),(W,D,.06),b=.012)
    k.box('paint_navy',(0,D/2-.03,H/2+.03),(W-.06,.06,H-.10),b=.004); k.box('steel_dark',(0,.02,H/2+.02),(W-.13,D-.14,.012),b=.002); k.box('fabric_night',(0,.0,.096),(W-.13,D-.13,.010),b=.003); [k.lathe('steel_dark',[(0,0),(.03,0),(.03,.012),(.018,.03),(0,.03)],16,(sx*.19,sy*.18,0)) for sx in (-1,1) for sy in (-1,1)]
    k = new('caja_p'); w,h = .40,.47; k.box('paint_navy',(w/2,-.035,0),(w,.07,h),b=.010); k.box('steel_alu',(w/2,.016,0),(w-.05,.034,h-.05),b=.004); k.box('brass',(w/2,-.0712,0),(w-.05,.002,h-.05),b=.0008); k.box('paint_navy',(w/2,-.0720,0),(w-.066,.002,h-.066),b=.0008)
    [k.cyl('steel_alu',(w-.03,.018,z),(w+.012,.018,z),.011,12) for z in (-.14,0,.14)]; [k.cyl('steel_dark',(-.004,-.05,z-.035),(-.004,-.05,z+.035),.012,12) for z in (-.17,.17)]
    with k.at(w/2,-.073,.08,rx=PI/2): k.lathe('case_black',[(0,0),(.048,0),(.048,.006),(.034,.010),(.030,.024),(0,.026)],36); [k.box('paint_white',(math.cos(a)*.041,math.sin(a)*.041,.0065),(.010,.002,.0008),b=.0002,R=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1.]])) for a in np.linspace(0,2*PI,16,endpoint=False)]
    with k.at(w/2,-.073,-.09,rx=PI/2): k.lathe('brass',[(0,0),(.020,0),(.018,.030),(.024,.036),(.022,.046),(0,.048)],20); [k.cyl('brass',(0,0,.040),(math.cos(a)*.085,math.sin(a)*.085,.044),.0065,9) or k.lathe('brass',[(0,-.012),(.010,-.006),(.010,.006),(0,.012)],12,(math.cos(a)*.088,math.sin(a)*.088,.044)) for a in (PI/2,PI/2+2.094,PI/2-2.094)]
    # --- mesa de trabajo con tornillo de banco: 1.50 x 0.66 x 0.86
    k = new('mesa'); W,D = 1.5,.66; k.box('wood_plank',(0,0,.835),(W,D,.05),b=.008); k.box('steel_dark',(0,-D/2-.002,.835),(W-.02,.006,.052),b=.002); [k.box('wood_pine',(0,s*(D/2-.07),.76),(W-.16,.04,.10),b=.005) for s in (-1,1)]; k.box('wood_ply',(0,0,.22),(W-.14,D-.12,.020),b=.003)
    for sx in (-1,1):
        for sy in (-1,1): k.box('wood_pine',(sx*(W/2-.09),sy*(D/2-.07),.405),(.075,.075,.81),b=.007)
        k.box('wood_pine',(sx*(W/2-.09),0,.19),(.05,D-.2,.07),b=.005)
    k.box('steel_dark',(-.55,-.22,.88),(.13,.16,.045),b=.010); k.box('paint_navy',(-.55,-.20,.93),(.10,.12,.075),b=.012); k.box('paint_navy',(-.55,-.335,.93),(.10,.05,.075),b=.012); k.cyl('steel_alu',(-.55,-.40,.915),(-.55,-.16,.915),.013,14); k.cyl('steel_alu',(-.63,-.39,.915),(-.47,-.39,.915),.006,10); [k.box('steel_alu',(-.55,y,.957),(.10,.010,.022),b=.002) for y in (-.262,-.308)]
    k.box('fabric_mat',(.22,-.03,.8625),(.66,.44,.005),b=.002); k.lathe('esmalte',[(0,0),(.034,0),(.041,.006),(.041,.088),(.038,.09),(.036,.084),(.035,.010),(0,.010)],26,(.62,.14,.86)); k.sweep('esmalte',smooth([(.661,.14,.935),(.692,.14,.93),(.692,.14,.895),(.661,.14,.885)],4),.005,8)
    for i,(m,L) in enumerate((('paint_accent',.17),('wood_pine',.15),('brass',.13),('paint_navy',.18))): x = .58+(i%2)*.018; y = .205+i*.012; k.cyl(m,(x-.30-i*.05,.20+i*.02,.868),(x-.30-i*.05+L,.17+i*.035,.868),.006,8)
    # --- mesa de despacho con flexo, papeles, máquina de escribir números: 1.30 x 0.64 x 0.76; cajón
    k = new('despacho'); W,D = 1.3,.64; k.box('wood_dark',(0,0,.745),(W,D,.032),b=.008); k.box('leather',(0,-.05,.7622),(.62,.40,.003),b=.001)
    for s in (-1,1): k.box('wood_dark',(s*.47,.02,.37),(.32,D-.10,.70),b=.006); [panel(k,'wood_dark',s*.47,-D/2+.055,z,.29,h,.016,.03,'panel_wood') or tirador(k,s*.47,-D/2+.055,z,.08) for z,h in ((.62,.16),(.44,.16),(.19,.30))]
    k.box('wood_dark',(0,.24,.50),(.64,.02,.44),b=.003)
    with k.at(.17,-.02,.764,rz=.25): [k.box('paper',(r.uniform(-.004,.004),r.uniform(-.004,.004),i*.0012),(.15,.21,.001),b=.0002) for i in range(9)]
    with k.at(-.18,.04,.764,rz=-.12): k.box('leather',(0,0,.010),(.17,.23,.020),b=.004); k.box('paper',(.003,0,.010),(.168,.222,.016),b=.001); k.box('leather',(0,0,.0225),(.17,.23,.003),b=.001)
    k.box('case_black',(.44,.10,.79),(.26,.24,.05),b=.012); k.box('case_black',(.44,.15,.835),(.26,.12,.07),b=.014); k.cyl('rubber',(.29,.17,.885),(.59,.17,.885),.022,16); k.box('paper',(.44,.176,.95),(.12,.001,.13),b=.0002); [k.lathe('paint_white',[(0,0),(.009,0),(.008,.007),(0,.008)],12,(.36+i*.032,.0+j*.028,.815+j*.004)) for i in range(6) for j in range(4)]; k.sweep('brass',smooth([(.31,.15,.86),(.262,.13,.87),(.258,.06,.885)],4),.005,8)
    k.lathe('brass',[(0,0),(.075,0),(.078,.008),(.062,.020),(.014,.024),(.010,.05),(0,.05)],28,(-.48,.14,.762)); P = smooth([(-.48,.14,.80),(-.50,.16,1.02),(-.44,.12,1.15),(-.36,.05,1.16)],6); k.sweep('brass',P,.007,10)
    with k.at(-.33,.02,1.13,ry=-.35,rx=.35): k.lathe('puerta_verde',[(.0,.055),(.022,.052),(.030,.030),(.085,-.030),(.088,-.040),(.082,-.036),(.024,.022),(0,.03)],30); k.lathe('luz_calida',[(0,-.030),(.022,-.022),(.026,-.006),(.014,.016),(0,.02)],16)
    # --- silla de despacho giratoria de madera
    k = new('silla'); k.lathe('wood_dark',[(0,.43),(.20,.43),(.215,.44),(.215,.462),(.19,.474),(0,.466)],30); k.cyl('steel_dark',(0,0,.13),(0,0,.43),.022,14); k.lathe('steel_dark',[(0,.33),(.034,.33),(.034,.41),(0,.41)],16)
    for a in np.linspace(0,2*PI,5,endpoint=False): k.beam('wood_dark',(0,0,.13),(math.cos(a)*.25,math.sin(a)*.25,.062),.036); k.lathe('rubber',[(0,-.024),(.018,-.016),(.024,0),(.018,.016),(0,.024)],14,(math.cos(a)*.25,math.sin(a)*.25,.026))
    k.sweep('wood_dark',smooth([(-.20,-.02,.46),(-.235,.0,.60),(-.225,.10,.69),(-.13,.215,.76),(0,.245,.775),(.13,.215,.76),(.225,.10,.69),(.235,.0,.60),(.20,-.02,.46)],6),.016,10); [k.cyl('wood_dark',(x,.15,.46),(x*1.15,.232-abs(x)*.18,.765),.009,10) for x in (-.12,-.06,0,.06,.12)]
    k.lathe('fabric_accent',[(0,.472),(.17,.472),(.18,.485),(.165,.505),(.08,.514),(0,.516)],28)
    # --- sofá de segunda mano: 1.62 x 0.80
    k = new('sofa'); k.box('leather',(0,.02,.23),(1.58,.74,.20),b=.03); [k.box('leather',(s*.72,-.02,.39),(.17,.76,.42),b=.07) for s in (-1,1)]
    with k.at(0,.31,.56,rx=-.16): k.box('leather',(0,0,0),(1.36,.19,.56),b=.075); [k.lathe('brass',[(0,-.004),(.010,-.002),(.008,.006),(0,.008)],10,(x,-.097,z)) if False else k.box('leather',(x,-.09,z),(.022,.016,.022),b=.007) for x in np.linspace(-.52,.52,6) for z in (-.10,.10)]
    for s in (-1,1): k.box('leather',(s*.325,-.06,.385),(.635,.62,.155),b=.055)
    with k.at(-.44,.10,.56,rz=.3,rx=-.5): k.box('fabric_accent',(0,0,0),(.38,.12,.36),b=.055)
    patas(k,'wood_dark',1.5,.7,.14,.06,.045)
    # --- lámpara de pie
    k = new('lampara'); k.lathe('steel_dark',[(0,0),(.145,0),(.150,.010),(.130,.022),(.018,.034),(.011,.06),(.011,1.36),(0,1.36)],32); k.lathe('tela_lampara',[(.115,1.62),(.119,1.622),(.196,1.315),(.192,1.312),(.115,1.62)],36); k.lathe('luz_calida',[(0,1.36),(.018,1.37),(.034,1.41),(.034,1.44),(.018,1.475),(0,1.48)],18); k.sweep('brass',[(.10,.005,1.30),(.10,.005,1.18)],.0014,5); k.lathe('brass',[(0,-.012),(.007,-.004),(.005,.008),(0,.012)],10,(.10,.005,1.17))
    [k.cyl('brass',(0,0,1.60),(math.cos(a)*.116,math.sin(a)*.116,1.615),.0025,6) for a in (0,2.09,4.19)]; k.cyl('brass',(0,0,1.36),(0,0,1.60),.005,8); k.sweep('rubber',smooth([(0,.14,.012),(.06,.24,.006),(.22,.28,.006),(.30,.36,.006)],6),.0045,7)
    # --- ventilador de pie, aspas aparte
    k = new('ventilador'); k.lathe('steel_dark',[(0,0),(.17,0),(.176,.012),(.150,.028),(.020,.040),(.014,.07),(.014,1.02),(0,1.02)],32); k.cyl('esmalte',(0,.015,1.10),(0,.17,1.10),.062,22,bev=.02); k.cyl('steel_dark',(0,.06,1.0),(0,.06,1.06),.02,12)
    for R in (.075,.135,.195): [k.sweep('steel_alu',[(math.cos(a)*R,y,1.10+math.sin(a)*R) for a in np.linspace(0,2*PI,34,endpoint=False)],.0018,5,closed=True) for y in (-.115,-.01)]
    k.sweep('steel_alu',[(math.cos(a)*.215,-.062,1.10+math.sin(a)*.215) for a in np.linspace(0,2*PI,40,endpoint=False)],.005,8,closed=True); [k.sweep('steel_alu',smooth([(math.cos(a)*.03,-.120,1.10+math.sin(a)*.03),(math.cos(a)*.15,-.115,1.10+math.sin(a)*.15),(math.cos(a)*.215,-.062,1.10+math.sin(a)*.215),(math.cos(a)*.15,-.01,1.10+math.sin(a)*.15),(math.cos(a)*.05,-.004,1.10+math.sin(a)*.05)],3),.0016,5) for a in np.linspace(0,2*PI,24,endpoint=False)]
    k = new('aspas')                                              # centro del eje; gira alrededor de y
    with k.at(0,0,0,rx=PI/2): k.lathe('brass',[(0,-.02),(.026,-.02),(.028,.01),(.016,.026),(0,.028)],20)
    for q in range(4):
        a0 = q*PI/2; V=[];N=[];U=[];F=[]
        for i in range(8):
            t=i/7; R=.024+.165*t
            for j in range(5): u=j/4-.5; a=a0+u*(.75-.1*t)+t*.35; V.append((math.cos(a)*R,-.004+u*.045*(1-.2*t),math.sin(a)*R)); N.append((0.,-1.,0.)); U.append((t,j/4))
        for i in range(7):
            for j in range(4): p=i*5+j; F+= [(p,p+1,p+6,p+5)]
        k.emit('brass',V,N,U,F); k.emit('brass',V,[(0.,1.,0.)]*len(V),U,[f[::-1] for f in F])
    # --- radio de válvulas sobre su mesita: 0.52 x 0.36 x 0.92
    k = new('radio'); patas(k,'wood_dark',.52,.36,.50,.05,.030,.03); k.box('wood_dark',(0,0,.51),(.52,.36,.026),b=.006); k.box('wood_dark',(0,0,.70),(.46,.24,.33),b=.045); k.box('fabric_mat',(0,-.121,.735),(.36,.006,.17),b=.01); [k.box('brass',(x,-.125,.735),(.006,.006,.17),b=.002) for x in np.linspace(-.12,.12,5)]
    k.box('luz_calida',(0,-.1215,.612),(.20,.006,.040),b=.002); k.box('brass',(0,-.1205,.612),(.215,.004,.052),b=.002); k.box('paint_accent',(.03,-.1255,.612),(.003,.002,.036),b=.0005)
    for s in (-1,1):
        with k.at(s*.155,-.120,.612,rx=PI/2): k.lathe('brass',[(0,0),(.024,0),(.024,.012),(.020,.020),(0,.021)],22)
    # --- archivador de tres cajones: 0.46 x 0.56 x 1.04
    k = new('archivador'); W,D = .46,.56
    for s in (-1,1): k.box('puerta_verde',(s*(W/2-.010),0,.53),(.020,D,1.0),b=.004)
    k.box('puerta_verde',(0,D/2-.008,.53),(W-.03,.014,1.0),b=.002); k.box('puerta_verde',(0,0,1.03),(W,D,.026),b=.006); k.box('puerta_verde',(0,0,.045),(W,D,.05),b=.004); k.lathe('terracotta',[(0,0),(.045,0),(.060,.08),(.066,.082),(.066,.10),(.058,.10),(.054,.085),(0,.085)],24,(.10,.08,1.043)); [k.sweep('tallo_p',smooth([(.10,.08,1.12),(.10+math.cos(a)*.04,.08+math.sin(a)*.04,1.20),(.10+math.cos(a)*.10,.08+math.sin(a)*.10,1.19+.04*math.sin(a*3))],4),.006,6) for a in np.linspace(0,6.2,9)]
    k = new('archivador_c'); k.box('puerta_verde',(0,-D/2-.010,0),(W-.045,.018,.300),b=.004); k.sweep('steel_alu',smooth([(-.055,-D/2-.018,.03),(-.05,-D/2-.044,.028),(.05,-D/2-.044,.028),(.055,-D/2-.018,.03)],4),.006,8); k.box('steel_alu',(0,-D/2-.021,.09),(.09,.004,.036),b=.001); k.box('paper',(0,-D/2-.0235,.09),(.076,.001,.024),b=.0002)
    k.box('steel_galv',(0,0,-.135),(W-.06,D-.04,.004),b=.001); [k.box('steel_galv',(s*(W/2-.034),0,-.05),(.003,D-.04,.17),b=.001) for s in (-1,1)]; k.box('steel_galv',(0,D/2-.024,-.05),(W-.06,.003,.17),b=.001); [k.box('cardboard' if i%3 else 'paper',(r.uniform(-.004,.004),.23-i*.022,-.03),(W-.09,.003,.19+.012*(i%4)),b=.0004) for i in range(9)]
    # --- alfombra redonda, palé y corcho de pared (este cuelga: origen en su centro)
    k = new('alfombra'); [k.lathe('rug' if i%2 else 'rug_edge',[(R1,.003),(R1-.002,.010),(R0+.002,.010),(R0,.004)],56) for i,(R0,R1) in enumerate(((.92,.99),(.70,.92),(.62,.70),(.02,.62)))]
    k = new('pale'); [k.box('wood_pine',(x,0,.128),(.098,1.0,.020),b=.003,uvrot=True) for x in np.linspace(-.55,.55,8)]; [k.box('wood_pine',(0,y,.108),(1.2,.10,.020),b=.003) for y in (-.45,0,.45)]; [k.box('wood_pine',(x,y,.058),(.14,.10,.078),b=.004) for x in (-.53,0,.53) for y in (-.45,0,.45)]; [k.box('wood_pine',(0,y,.010),(1.2,.10,.018),b=.003) for y in (-.45,0,.45)]
    k = new('corcho'); k.box('mimbre',(0,.004,0),(1.1,.010,.74),b=.001); [k.box('wood_pine',(0,0,s*.38),(1.16,.030,.045),b=.005) for s in (-1,1)]; [k.box('wood_pine',(s*.56,0,0),(.045,.030,.72),b=.005) for s in (-1,1)]
    pins = [(-.40,.22,.16,.12,.1),(-.12,.18,.20,.14,-.08),(.24,.24,.12,.16,.12),(.42,.05,.14,.10,-.2),(-.34,-.12,.13,.18,-.05),(-.02,-.14,.24,.17,.06),(.33,-.20,.15,.12,.15)]
    for i,(x,z,w,h,a) in enumerate(pins):
        with k.at(x,-.003-.0008*i,z,ry=a): k.box(('paper','cardboard','paper','paint_white')[i%4],(0,0,0),(w,.001,h),b=.0003); [k.box('case_black',(0,-.0008,h*.3-j*.017),(w*(.7-.15*(j%3)),.0004,.003),b=.0001) for j in range(int(h/.022)-2)] if i%4 != 1 else None
        k.lathe('paint_accent',[(0,-.010),(.006,-.008),(.006,-.002),(0,0)],10,(x,-.008,z+h*.40))
    pp = [(x,-.012,z+h*.40) for x,z,w,h,a in pins]; [k.cyl('fabric_accent',pp[i],pp[j],.0011,5) for i,j in ((0,1),(1,2),(1,5),(5,4),(2,3),(5,6))]
    # --- instalación: todo cuelga de la pared (origen en el centro, contra ella) menos la canaleta
    k = new('toma'); k.box('paint_grey',(0,-.030,0),(.15,.060,.22),b=.010); k.box('steel_black',(0,-.062,.035),(.105,.006,.105),b=.004); k.lathe('plastic_black',[(.018,0),(.040,0),(.042,.030),(.036,.032),(.034,.008),(.018,.006)],24,(0,-.092,.035),axis=1); [k.cyl('brass',(x,-.066,.035),(x,-.076,.035),.005,8) for x in (-.013,.013)]
    [k.lathe('steel_galv',[(0,-.004),(.006,-.002),(.006,.002),(0,.002)],10,(sx*.062,-.062,sz*.095),axis=1) for sx in (-1,1) for sz in (-1,1)]; k.cyl('steel_galv',(0,-.028,.11),(0,-.028,.145),.019,14); k.lathe('steel_black',[(0,0),(.013,0),(.013,.010),(0,.012)],12,(0,-.068,-.065),axis=1)
    k = new('grapa'); k.box('steel_galv',(0,-.004,0),(.085,.008,.024),b=.002); k.sweep('steel_galv',[(-.022,-.006,0),(-.020,-.040,0),(0,-.050,0),(.020,-.040,0),(.022,-.006,0)],.005,6)
    k = new('clavija'); k.cyl('plastic_black',(0,-.012,0),(0,.050,0),.032,20,bev=.006); k.cyl('rubber',(0,-.055,0),(0,-.010,0),.014,12,bev=.004)
    k = new('interruptor'); k.box('paint_white',(0,-.006,0),(.088,.012,.088),b=.004); k.box('plastic_grey',(0,-.012,0),(.050,.006,.050),b=.002); [k.lathe('steel_galv',[(0,-.003),(.004,-.001),(.004,.001),(0,.001)],8,(s*.034,-.012,0),axis=1) for s in (-1,1)]
    k = new('tecla'); k.box('paint_white',(0,-.006,0),(.042,.014,.042),b=.005)
    k = new('extractor'); A = .24
    for s in (-1,1): k.box('steel_galv',(s*(A+.02),-.055,0),(.04,.11,2*A+.08),b=.006); k.box('steel_galv',(0,-.055,s*(A+.02)),(2*A,.11,.04),b=.006)
    k.lathe('steel_dark',[(A-.012,-.01),(A+.012,-.01),(A+.012,-.095),(A-.012,-.095),(A-.012,-.01)],40,axis=1); k.box('car_well',(0,-.004,0),(2*A,.004,2*A),b=.001)
    for q in range(6): R = .035+q*.036; k.sweep('steel_galv',[(math.cos(a)*R,-.112,math.sin(a)*R) for a in np.linspace(0,2*PI,36,endpoint=False)],.0022,5,closed=True)
    [k.beam('steel_galv',(math.cos(a)*A,-.110,math.sin(a)*A),(-math.cos(a)*A,-.110,-math.sin(a)*A),.008,.004) for a in (PI/4,3*PI/4)]; [k.cyl('steel_galv',(sx*(A+.02),-.108,sz*(A+.02)),(sx*(A+.02),-.118,sz*(A+.02)),.008,6) for sx in (-1,1) for sz in (-1,1)]
    k = new('canaleta')                                           # un metro de pasacables de suelo, a lo largo de x
    V = [(x,y,z) for x in (-.5,.5) for y,z in ((-.115,.001),(-.055,.036),(.055,.036),(.115,.001))]; import car; car.surface(k,'rubber',V,[(0,4,5,1),(2,6,7,3)],.2); car.surface(k,'duck',V,[(1,5,6,2)],.2); car.surface(k,'rubber',V,[(0,1,2,3),(7,6,5,4)],.2)
    [k.box('rubber',(-.45+i*.1,s*.085,.0195),(.030,.050,.005),R=__import__('kit').rotx(-s*.53),b=.001) for i in range(10) for s in (-1,1)]
