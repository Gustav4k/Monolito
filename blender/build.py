# Uso: blender --background --factory-startup --python blender/build.py -- <raiz do projeto>
import bpy, bmesh, math, os, sys
from mathutils import Vector
ROOT = sys.argv[sys.argv.index("--") + 1]
tau = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, c, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (c, c, c, 1); b.inputs["Roughness"].default_value = rough
    return m
MAT = {"A": material("A", .85, .45), "B": material("B", .012, .22)}

def obj(bm, mat, bevel=0.0):
    me = bpy.data.meshes.new("p"); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o)
    me.materials.append(MAT[mat])
    if bevel:
        m = o.modifiers.new("b", "BEVEL"); m.width = bevel; m.segments = 3; m.limit_method = "ANGLE"
    return o

def box(x, y, z, sx, sy, sz, mat="A", bevel=.025, rot=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x*sx, v.co.y*sy, v.co.z*sz))
    o = obj(bm, mat, bevel); o.rotation_euler.z = rot
    o.location = (x*math.cos(rot)-y*math.sin(rot), x*math.sin(rot)+y*math.cos(rot), z+sz/2)
    return o

def lathe(profile, mat="A", seg=72, bevel=.02):
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r == 0 else
                     [bm.verts.new((r*math.cos(tau*i/seg), r*math.sin(tau*i/seg), z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i+1) % seg
            bm.faces.new([a[i % len(a)], *([a[j]] if len(a) > 1 else []), *([b[j]] if len(b) > 1 else []), b[i % len(b)]])
    for r in (rings[0], rings[-1]):
        if len(r) > 1: bm.faces.new(r)
    return obj(bm, mat, bevel)

def cyl(r, z, h, mat="A", seg=72, bevel=.025, x=0, y=0):
    o = lathe([(r, z), (r, z+h)], mat, seg, bevel); o.location.x, o.location.y = x, y; return o

def sphere(r, z, mat="A"):
    return lathe([(r*math.sin(math.pi*i/36) if 0 < i < 36 else 0, z-r*math.cos(math.pi*i/36)) for i in range(37)], mat, bevel=0)

def tube(points, r, mat="A", closed=False, sides=14):
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = sides//4; cu.use_fill_caps = True
    s = cu.splines.new("POLY"); s.points.add(len(points)-1); s.use_cyclic_u = closed
    for p, c in zip(s.points, points): p.co = (*c, 1)
    o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o); cu.materials.append(MAT[mat]); return o

def ring(R, r, z, mat="A", tilt=0, turn=0):
    pts = [Vector((R*math.cos(tau*i/96), R*math.sin(tau*i/96), 0)) for i in range(96)]
    o = tube(pts, r, mat, True); o.rotation_euler = (tilt, 0, turn); o.location.z = z; return o

def prism(outline, z, h, mat="A", bevel=.02):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in outline])
    up = bmesh.ops.extrude_face_region(bm, geom=[f])["geom"]
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in up if isinstance(v, bmesh.types.BMVert)])
    return obj(bm, mat, bevel)

def gear(R, depth, n, z, h, mat):
    pts = []
    for i in range(n):
        for f, r in ((.0, R-depth), (.28, R-depth), (.36, R), (.64, R), (.72, R-depth)):
            a = tau*(i+f)/n; pts.append((r*math.cos(a), r*math.sin(a)))
    return prism(pts, z, h, mat)

def cut(target, tool):
    m = target.modifiers.new("cut", "BOOLEAN"); m.object = tool; m.operation = "DIFFERENCE"; m.solver = "EXACT"
    return tool

def finish(name, parts, tools=()):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in parts:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
        out.append(me)
    for o in (*parts, *tools): bpy.data.objects.remove(o)
    objs = []
    for me in out:
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); objs.append(o)
    with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    o = objs[0]; o.name = name; me = o.data
    low = min(v.co.z for v in me.vertices)
    for v in me.vertices: v.co.z -= low
    me.polygons.foreach_set("use_smooth", [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(32))
    return o

def polar(n, r, off=0): return [(r*math.cos(tau*(i+off)/n), r*math.sin(tau*(i+off)/n), tau*(i+off)/n) for i in range(n)]

# TOTEM: formas torneadas
finish("totem_papel", [cyl(.62, 0, .12, "B"), lathe([(.3, .12), (.16, .3), (.16, .42), (.5, .85), (.54, 1.05), (.4, 1.3), (0, 1.42)], "A", bevel=.05), ring(.56, .035, 1.0, "B")])
finish("totem_contexto", [lathe([(.55, 0), (1.05, .45), (.55, .9)], "A", 4, .03), lathe([(.55, .9), (.85, 1.15), (.55, 1.4)], "B", 4, .03)])
finish("totem_objetivo", [cyl(.6, 0, .12, "B"), sphere(.82, .88, "A"), ring(1.08, .06, .88, "B", .32), cyl(.42, 1.62, .14, "B")])
finish("totem_formato", [cyl(.3, 0, .95, "B")] + [cyl(r, .06+i*.22, .11, "A") for i, r in enumerate((.95, .8, 1.0, .72))])
finish("totem_tom", [lathe([(.62+.24*math.sin(i/40*tau*2.5), i/40*1.15) for i in range(41)], "A", bevel=0), cyl(.5, 1.15, .1, "B")])
finish("totem_limites", [cyl(1.3, 0, .2, "B"), cyl(1.12, .2, .18, "A"), lathe([(.95, .38), (.7, .55), (.62, .9), (.8, 1.0)], "A")])

# CONCRETO: arquitetura
b = [box(0, 0, 0, 1.5, 1.5, .28), box(0, 0, .28, 1.2, 1.2, .3, "B")]
b += [box(x*.57, y*.57, .58, .3, .3, .5) for x in (-1, 0, 1) for y in (-1, 0, 1) if x or y] + [box(0, 0, .58, .34, .34, 1.0, "B")]
finish("concreto_papel", b)
b = [box(0, 0, 0, 1.9, 1.9, .16), box(0, 0, 1.1, 1.9, 1.9, .18), box(0, 0, .16, .8, .8, .94, "B")]
b += [cyl(.1, .16, .94, "A", 32, .01, x*.78, y*.78) for x in (-1, -.33, .33, 1) for y in (-1, -.33, .33, 1) if abs(x) == 1 or abs(y) == 1]
finish("concreto_contexto", b)
c = box(0, 0, 0, 1.6, 1.6, 1.6, bevel=.03); s1 = sphere(.98, .8)
cut(c, s1); finish("concreto_objetivo", [c, sphere(.52, .8, "B"), cyl(.06, .02, 1.56, "B", 24, 0)], [s1])
finish("concreto_formato", [box(0, 0, 0, .7, .7, 1.12, "B")] + [box((-.14, .14)[i % 2], (.1, -.1)[i % 2], .04+i*.22, 1.55, 1.3, .12) for i in range(5)])
c = box(0, 0, 0, 1.7, 1.7, 1.05); ts = []
for i, rot in enumerate((0, math.pi/2)):
    t = cyl(.52, -2, 4, "A", 64, 0); t.rotation_euler = (math.pi/2, 0, rot); t.scale = (1, 1, 1); t.location.z = .3; ts.append(cut(c, t))
finish("concreto_tom", [c, box(0, 0, 1.05, 1.3, 1.3, .12, "B")], ts)
finish("concreto_limites", [box(0, 0, i*.17, 2.7-i*.32, 2.7-i*.32, .17, "B" if i == 0 else "A") for i in range(6)])

# MAQUINA: mecanismos
finish("maquina_papel", [prism([(.62*math.cos(a), .62*math.sin(a)) for _, _, a in polar(6, 1)], 0, .3, "B"), cyl(.36, .3, .5), cyl(.44, .5, .08, "B"), cyl(.12, .8, .55, "A", 32), sphere(.2, 1.42, "B")])
finish("maquina_contexto", [gear(1.12, .17, 18, 0, .34, "A"), cyl(.6, .34, .1, "B"), gear(.8, .14, 12, .44, .3, "A"), cyl(.4, .74, .14, "B")])
finish("maquina_objetivo", [cyl(.5, 0, .14, "B"), sphere(.46, 1.1, "A"), ring(.95, .07, 1.1, "A", math.pi/2), ring(.8, .05, 1.1, "B", math.pi/2, 1.0), ring(.66, .045, 1.1, "A", .5, .4), cyl(.07, .1, 1.98, "B", 24, .01), cyl(.5, 2.05, .14, "B")])
helix = [(.62*math.cos(t/24*tau), .62*math.sin(t/24*tau), .2+t/(24*5)*.85) for t in range(24*5+1)]
finish("maquina_formato", [cyl(.85, 0, .16, "B"), tube(helix, .075), cyl(.2, .1, 1.0, "B", 48), cyl(.85, 1.1, .16, "B")])
finish("maquina_tom", [cyl(.78, 0, .8)] + [box(.8, 0, .06, .1, .09, .68, "B", .015, a) for _, _, a in polar(28, 1)] + [cyl(.6, .8, .1, "B"), cyl(.45, .9, .08)])
finish("maquina_limites", [prism([(1.35*math.cos(a), 1.35*math.sin(a)) for _, _, a in polar(8, 1, .5)], 0, .26, "B"), cyl(1.0, .26, .3), cyl(.72, .56, .24, "B")] + [cyl(.11, .26, .16, "A", 6, .015, x, y) for x, y, _ in polar(8, 1.14)])

objs = list(bpy.context.scene.objects)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, "app/wwwroot/kits.glb"), export_format="GLB", export_yup=True, export_texcoords=False)
print("TRIS", sum(len(p.vertices)-2 for o in objs for p in o.data.polygons), [o.name for o in objs])

# Previa das tres colecoes + icone, renderizados no EEVEE
order = ["papel", "contexto", "objetivo", "formato", "tom", "limites"]
for k, kit in enumerate(("totem", "concreto", "maquina")):
    z = 0
    for key in reversed(order):
        o = bpy.data.objects[f"{kit}_{key}"]; o.location = ((k-1)*4.2, 0, z); z += o.dimensions.z
sc = bpy.context.scene
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.05, .05, .05, 1)
def area(loc, e, size):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = size; o = bpy.data.objects.new("l", l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, 3.5))-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
area((-9, -9, 11), 2600, 4); area((10, 3, 7), 1800, 2); area((2, -12, 2), 400, 6)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
def shoot(path, loc, look, lens, w_, h_):
    cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(look)-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.render.use_stamp_filename = False  # o PNG guardaria o caminho desta pasta
    sc.render.resolution_x, sc.render.resolution_y = w_, h_; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in {e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items} else "BLENDER_EEVEE_NEXT"
sc.view_settings.view_transform = "Standard"
shoot(os.path.join(ROOT, "blender/previa.png"), (0, -24, 8), (0, 0, 3.6), 60, 1200, 900)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "blender/monolito.blend"))
w.node_tree.nodes["Background"].inputs[0].default_value = (.012, .012, .012, 1)
for o in objs: o.hide_render = o.name != "maquina_objetivo"
o = bpy.data.objects["maquina_objetivo"]; o.location = (0, 0, 2.4)
shoot(os.path.join(ROOT, "blender/icone.png"), (3, -9, 5), (0, 0, 3.5), 125, 256, 256)
import struct
png = open(os.path.join(ROOT, "blender/icone.png"), "rb").read()
with open(os.path.join(ROOT, "app/icone.ico"), "wb") as f:
    f.write(struct.pack("<HHHBBBBHHII", 0, 1, 1, 0, 0, 0, 0, 1, 32, len(png), 22) + png)
