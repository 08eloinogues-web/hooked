"""Turns the kit buffers into Blender meshes, lights and bake materials."""
import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
import bpy, importlib, numpy as np, mathutils, kit
W = importlib.import_module(os.environ.get('SET', 'warehouse'))       # which location module to build

# average linear albedo used for light bounce, emission for the reflection probe
ALB = dict(car_cover=(.17,.175,.185), floor=(.12,.117,.113), brick=(.26,.24,.22), cladding=(.075,.08,.085), cladding_flat=(.075,.08,.085), roof=(.09,.095,.1), concrete=(.3,.29,.28), steel_dark=(.045,.048,.052),
  steel_galv=(.45,.46,.47), steel_alu=(.6,.61,.62), steel_black=(.02,.02,.021), paint_accent=(.62,.085,.025), paint_white=(.68,.66,.62), paint_grey=(.22,.23,.24), rubber=(.02,.02,.02), rubber_tyre=(.025,.025,.025),
  canvas_black=(.02,.02,.021), canvas_rope=(.42,.36,.27), fabric_accent=(.5,.07,.03), fabric_white=(.6,.57,.5), wood_pine=(.5,.36,.21), wood_ply=(.46,.33,.2), wood_plank=(.36,.28,.2), wood_dark=(.09,.05,.03), ramp_deck=(.12,.11,.1),
  cardboard=(.4,.27,.16), tape=(.42,.33,.2), plastic_black=(.018,.018,.019), plastic_grey=(.16,.17,.18), plaster=(.62,.6,.55), case_black=(.022,.022,.024), steel_slat=(.3,.31,.32), steel_grate=(.14,.145,.15),
  set_brick=(.2,.1,.07), set_render=(.3,.27,.22), set_trim=(.12,.12,.12), set_asphalt=(.05,.05,.053), paint_door=(.05,.09,.085), chroma=(.06,.26,.08), carpet=(.04,.042,.046), panel_int=(.16,.165,.17), apron=(.4,.39,.37),
  glass_dark=(.02,.02,.025), decal=(.4,.4,.4), screen=(.02,.02,.02))
EMI = dict(glass_night=((.25,.38,.8),.5), emis_star=((.8,.85,1),3), emis_moon=((.86,.9,1),8), emis_fog=((.5,.9,1),2), bell_a=((1,.6,.2),2.4), bell_b=((.2,1,.6),2.2), bell_c=((.7,.35,1),2.4), emis_hibay=((1,.8,.56),14), emis_warm=((1,.76,.5),12), emis_soft=((1,.86,.68),6), emis_panel=((1,.9,.76),6), emis_tally=((1,.1,.05),4), emis_led=((.3,1,.5),2), screen=((.5,.65,.8),.6), glass_win=((.70,.82,1),1.0), glass_win_warm=((1,.7,.4),1.2), glass_sky=((.72,.84,1),3.5), sky_out=((1,.96,.9),6))
SKIP = {'glass_clear'}
ALB.update(getattr(W, 'ALB', {}))

def make(k, size=4096):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    dens, pk = kit.pack(k.charts, size); objs = {}
    for (g, m), b in k.bufs.items():
        me = bpy.data.meshes.new(f'{g}__{m}'); V = np.concatenate(b.v); N = np.concatenate(b.n); U = np.concatenate(b.uv); Lc = np.concatenate(b.l)
        me.from_pydata(V.tolist(), [], b.f); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        me.uv_layers.new(name='UV0').data.foreach_set('uv', U[li].astype('f').ravel())
        if g == 'lm':
            uv = np.zeros((len(V), 2))
            for i in range(len(V)):
                x, y, w, h, rot = pk[int(Lc[i,0])]; a, c = Lc[i,1], Lc[i,2]
                if rot: a, c = c, a
                uv[i] = ((x+.5+a*(w-1))/size, (y+.5+c*(h-1))/size)
            me.uv_layers.new(name='UV1').data.foreach_set('uv', uv[li].astype('f').ravel())
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.normals_split_custom_set_from_vertices((N/np.linalg.norm(N,axis=1,keepdims=True)).tolist())
        mt = bpy.data.materials.new(m); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial')
        d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*ALB.get(m, (.3,.3,.3)), 1); sh = d
        if m in EMI:
            e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*EMI[m][0], 1); e.inputs[1].default_value = EMI[m][1]; sh = e
            mt.cycles.emission_sampling = 'NONE'
        nt.links.new(sh.outputs[0], out.inputs[0]); me.materials.append(mt)
        o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); objs[(g, m)] = o
        if m in EMI or m in SKIP: o.visible_shadow = False; o.visible_diffuse = False
        if m.startswith('decal'): o.visible_shadow = False; o.visible_diffuse = False      # printed on the wall behind, so it must not shade it
        if m in SKIP: o.hide_render = True
    lights = []
    for l in list(W.LIVE) + list(W.BAKED):
        d = bpy.data.lights.new('l', l['type']); d.energy = l['energy']; d.color = l['color']; o = bpy.data.objects.new('l', d); sc.collection.objects.link(o)
        if l['type'] == 'SUN': dr = mathutils.Vector(l['dir']); d.angle = .012
        else: o.location = l['pos']; dr = mathutils.Vector(l.get('aim', (0,0,0))) - o.location
        if l['type'] == 'SPOT': d.spot_size = l['size']*2 if l.get('live') else l['size']; d.spot_blend = l['blend']; d.shadow_soft_size = .08
        if l['type'] == 'AREA': d.shape = 'RECTANGLE'; d.size, d.size_y = l['size']
        if l['type'] == 'POINT': d.shadow_soft_size = l['size']
        if l['type'] != 'POINT': o.rotation_euler = dr.to_track_quat('-Z', 'Y').to_euler()
        o.visible_camera = False; lights.append((o, l))
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0,0,0,1); sc.world = w
    if len(getattr(W, 'SKY', ())) == 4:         # open air: a graded sky lights the bake
        wn = w.node_tree; hs, h, z, st = W.SKY; tc = wn.nodes.new('ShaderNodeTexCoord'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sx.inputs[0])
        ramp = wn.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements; e[0].position = 0; e[0].color = (*h,1); e[1].position = .55; e[1].color = (*z,1); wn.links.new(sx.outputs[2], ramp.inputs[0])
        sd = -np.array(W.SUN['dir']); dt = wn.nodes.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; wn.links.new(tc.outputs['Generated'], dt.inputs[0]); dt.inputs[1].default_value = tuple(sd); pw = wn.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.use_clamp = True; wn.links.new(dt.outputs['Value'], pw.inputs[0]); pw.inputs[1].default_value = 5
        mx = wn.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; wn.links.new(pw.outputs[0], mx.inputs[0]); wn.links.new(ramp.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*hs,1); bg = wn.nodes['Background']; wn.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = st
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.use_denoising = True; sc.cycles.sample_clamp_indirect = 8
    sc.view_settings.view_transform = 'AgX'
    return sc, objs, lights, dens

def camera(sc, pos, look, fov=50, res=(720, 405)):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('c')); sc.collection.objects.link(c); c.location = pos; c.rotation_euler = (mathutils.Vector(look)-mathutils.Vector(pos)).to_track_quat('-Z','Y').to_euler()
    c.data.angle = math.radians(fov); sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = res; return c

ALB.update(cardboard_edge=(.2,.14,.08), fabric_mat=(.05,.055,.065))
if __name__ == '__main__':       # python scene.py out_dir samples name...
    out, spp, only = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
    import json; k = W.build(); sc, objs, lights, dens = make(k); print('texels/m', dens, 'charts', len(k.charts))
    V = dict(cover=((-12.5,-9.5,1.7),(3,6,3.0),58), stage=((3,-4.5,1.8),(4,12,2.8),60), stunt=((8,-4,2.2),(20,-11,2),65), vehicle=((-8,-4,2),(-18,-13,1.5),65), props=((-10,1.5,2),(-22,12,2),65), east=((9,1,2),(24,10,3),65), back=((12,15.4,2),(0,13.5,2.3),70), wide=((-24,-15.5,7.5),(8,6,1),75))
    sc.cycles.samples = spp
    V = getattr(W, 'VIEWS', V)
    for n, (p, l, f) in V.items():
        if only and n not in only: continue
        camera(sc, p, l, f); sc.render.filepath = f'{out}/{n}.png'; sc.view_settings.exposure = 0; bpy.ops.render.render(write_still=True)
