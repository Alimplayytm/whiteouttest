"""Model and render the map pieces in an isolated Blender background process.

blender --background --factory-startup --python-exit-code 1 --python art/settlement.py
Each cell spans 12 world units; the projected ground origin is (0.50, 0.69).
"""
import bpy
import json
import random
from math import cos, sin, sqrt, pi, tau, radians, atan2
from mathutils import Vector, Euler
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError('Run in a separate Blender background process')

root = Path(__file__).resolve().parents[1]
rng = random.Random(1902)
scene = bpy.context.scene
for obj in list(scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

def enum(obj, field, token):
    return next(i.identifier for i in obj.bl_rna.properties[field].enum_items if i.identifier.lower() == token)

try:
    scene.render.engine = 'cycles'.upper()
except TypeError as e:
    raise RuntimeError(f'Cycles required: {e}')
scene.cycles.samples = 10
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.film_transparent = True
out = scene.render.image_settings
out.file_format = enum(out,'file_format','png')
out.color_mode = enum(out,'color_mode','rgba')
scene.render.resolution_percentage = 100
scene.render.resolution_x = 2304
scene.render.resolution_y = 1920
scene.render.filepath = str(root/'art'/'render.png')
scene.world = bpy.data.worlds.new('Polar sky')
scene.world.color = (.57,.74,1.22)

def create(data):
    obj = bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(obj)
    return obj

def sun(direction, power, tint, radius):
    light = bpy.data.lights.new('Winter sun',enum(bpy.types.Light,'type','sun'))
    light.color,light.energy,light.angle = tint,power,radius
    obj = create(light)
    obj.rotation_euler = (-Vector(direction)).to_track_quat('-Z','Y').to_euler()

sun((-6,-6,10),3.3,(1,.89,.76),.18)
sun((3,4,5),2.1,(.54,.78,1),.35)
cam = bpy.data.cameras.new('Diorama')
cam.type = enum(cam,'type','ortho')
cam.ortho_scale = 72
scene.camera = create(cam)
az, el = radians(38),radians(39)
right = Vector((cos(az),sin(az),0))
eye = Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
up = eye.cross(right)
scene.camera.location = eye * 140
scene.camera.rotation_euler = (-eye).to_track_quat('-Z','Y').to_euler()

def pigment(hexcode, emit=0):
    mat = bpy.data.materials.new(str(hexcode))
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    rgba = tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    node.inputs['Base Color'].default_value = rgba
    node.inputs['Roughness'].default_value = .66
    if emit:
        node.inputs['Emission Color'].default_value = rgba
        node.inputs['Emission Strength'].default_value = emit
    return mat

snow, blue, trim, steel, night, pine, pine2, stone, slate, coal = map(pigment,
    ('c5ddff','658dcb','2c425c','526787','18243c','174461','21627c','7587a1','425670','182339'))
oak,wood,board,leather,rust,red,orange,brass,green = map(pigment,
    ('573037','814238','b46c3c','492b2c','922926','d73221','ff6416','e8a03c','1baf87'))
lamp = pigment('ff9517',4)
sunny = pigment('ffb443',10)
ice = pigment('4bbcef',.48)
verts,faces,colors,tiles = [],[],[],[]

def geometry(points, polys, c):
    off = len(verts)
    verts.extend(points)
    for f in polys:
        faces.append(tuple(off+i for i in f))
        colors.append(c)

def box(x,y,z,a,b,h,c,rx=0,ry=0,rz=0):
    m = Euler((rx,ry,rz)).to_matrix()
    p = [(Vector((x,y,z))+m@Vector((i*a*.5,j*b*.5,k*h*.5))) for k in (-1,1)
         for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    geometry(p,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)

def rod(start,end,r,c,n=10,r2=None):
    v = Vector(end)-Vector(start)
    mat = v.to_track_quat('Z','Y').to_matrix()
    vertices = [Vector(point)+mat@Vector((cos(t*tau/n)*k,sin(t*tau/n)*k,0))
                for point,k in ((start,r),(end,r if r2 is None else r2)) for t in range(n)]
    faces = [list(reversed(range(n))),list(range(n,n*2))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    geometry(vertices,faces,c)

def cyl(x,y,z,r,h,c,n=12,r2=None):
    rod((x,y,z-h/2),(x,y,z+h/2),r,c,n,r2)

def blob(x,y,z,a,b,h,c,n=9):
    pts,polys = [],[]
    for j in range(6):
        lat = (j/5-.5)*3
        for i in range(n):
            alpha = i*tau/n + .12*(j%2)
            pts.append((x+a*cos(lat)*cos(alpha),y+b*cos(lat)*sin(alpha),z+h*sin(lat)))
            if j:
                v,w = (j-1)*n+i,(j-1)*n+(i+1)%n
                polys.extend([(v,w,w+n),(v,w+n,v+n)])
    polys.extend([list(reversed(range(n))),list(range(n*5,n*6))])
    geometry(pts,polys,c)

def bake(name,bevel=.038):
    i = len(tiles)
    tiles.append(name)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    materials = list(dict.fromkeys(colors))
    for c in materials: mesh.materials.append(c)
    mesh.polygons.foreach_set('material_index',[materials.index(c) for c in colors])
    mesh.update()
    obj = create(mesh)
    obj.location = right*((i%6-2.5)*12)+up*((2-i//6-.19)*12)
    if bevel:
        mod = obj.modifiers.new('Soft edges',enum(bpy.types.Modifier,'type','bevel'))
        mod.width,mod.segments,mod.use_clamp_overlap = bevel,2,False
    verts.clear()
    faces.clear()
    colors.clear()

def flag(x,y,z,h=2):
    cyl(x,y,z+h/2,.055,h,steel)
    cyl(x,y,z+h,.093,.15,brass)
    for j in range(7):
        box(x+.09+j*.18,y+.1*sin(j),z+h-.46+.08*cos(j),.25,.085,.67-.12*(j>4),red,rz=.43*cos(j))
    box(x+.49,y,z+h-.48,.16,.28,.45,snow)
    box(x+.49,y,z+h-.48,.41,.27,.15,snow)

def crate(x,y,z=.74,s=.8):
    box(x,y,z,s,s,s,board)
    for i in (-1,1):
        box(x+i*s*.32,y,z,s*.095,s*1.07,s*1.08,oak)
        box(x,y+i*s*.46,z,s*1.04,s*.07,s*.12,wood)
    box(x,y,z+s*.55,s*.86,s*.82,s*.1,snow)

def lantern(x,y,h=1.5):
    cyl(x,y,h/2,.076,h,trim,8)
    cyl(x,y,h,.22,.59,night,6)
    cyl(x,y,h,.23,.35,sunny,6)
    cyl(x,y,h+.38,.34,.23,red,6,.06)

def slab(a=6,b=5.8):
    box(0,0,.063,a,b,.37,slate)
    box(0,0,.253,a+.03,b+.04,.14,snow)
    for u in (-1,1):
        for v in (-1,1):
            blob((a*.49-.3)*u,(b*.49-.3)*v,.24,.63,.46,.24,snow)
    for i in range(3):
        box(0,-b/2-.45+i*.22,.035+i*.105,1.7,.32,.16,wood)

def smoke_stack(x,y,z):
    cyl(x,y,z,.32,1,steel)
    cyl(x,y,z+.45,.41,.18,night)
    cyl(x,y,z+.61,.36,.15,snow)
    cyl(x,y,z+.68,.24,.085,night)

def windows(x,y,z,side=False):
    def panel(a,b,h,z0,mat):
        box(x,y,z+z0,b if side else a,a if side else b,h,mat)
    panel(1,.21,1.21,0,oak)
    panel(.72,.235,.97,0,lamp)
    panel(.085,.29,1,0,wood)
    panel(.76,.273,.09,.08,wood)
    panel(1.11,.34,.12,.65,snow)
    panel(1.12,.32,.12,-.63,trim)

def cottage(x=0,y=.4,a=4.5,b=3.6,height=2.25,c=wood,roof=trim,door=True):
    top=height+.34
    box(x,y,.34+height/2,a,b,height,c)
    for j in range(5):
        box(x,y,.56+height*j/5,a+.075,b+.075,.065,oak)
    for u in (-1,1):
        for v in (-1,1):
            box(x+u*a*.49,y+v*b*.49,.3+height/2,.24,.26,height+.16,leather)
        if a>=3: windows(x+u*a*.31,y-b/2,1.51)
        if b>=2.6: windows(x+a/2,y+u*b*.25,1.51,True)
        box(x+u*a*.24,y,top,a/2+.24,b+.04,.24,roof)
    if door:
        box(x,y-b/2,1.21,1.21,.2,1.97,night)
        box(x,y-b/2-.06,1.2,.83,.21,1.72,board)
        box(x,y-b/2-.18,1.57,.52,.06,.55,lamp)
        box(x,y-b/2-.35,2.14,1.45,.9,.13,trim,.2)
        box(x,y-b/2-.35,2.23,1.45,.89,.1,snow,.2)
    # Gable with structural cross-bracing, blue shingles and snow cornices.
    pitch=.62
    span=a*.5+.52
    for j in range(6):
        box(x,y,top+pitch*a*j/12,a*(1-j/6),b,.32,c)
    apex=top+pitch*a/2
    for sign in (-1,1):
        for h,width,clr in [(-.1,.26,roof),(.06,.13,blue),(.17,.18,snow)]:
            box(x+sign*span/2,y,apex-pitch*span/2+h,span*1.18,b+.86,width,clr,ry=sign*atan2(pitch,1))
        box(x+sign*span/2,y-b*.5-.4,apex-pitch*span/2-.12,span*1.18,.18,.23,roof,ry=sign*atan2(pitch,1))
        for v in range(7):
            yy=y+(v/6-.5)*(b+.63)
            blob(x+sign*(span-.12),yy,top-.12,.29,.45,.147,snow,7)
            if rng.random()<.54:
                cyl(x+sign*(span-.14),yy,top-.43,.035,.43,ice,5,.099)
        for v in (-.43,.37):
            box(x+sign*span*.51,y+v*b,apex-pitch*span/2+.27,span*1.16,.093,.08,blue,ry=sign*atan2(pitch,1))
    box(x,y,apex+.13,.34,b+.98,.31,snow)
    if a>3:
        rod((x,y-b/2-.1,top+.39),(x,y-b/2-.25,top+.39),.325,roof)
        rod((x,y-b/2-.25,top+.39),(x,y-b/2-.29,top+.39),.19,lamp)
    smoke_stack(x+.85,y+b*.31,apex+.31)

def tower(level):
    slab(6,5.6)
    for x in (-2.35,2.35):
        lantern(x,-2.36,1.67)
        crate(x,1.47)
    cyl(0,0,.61,2.6,.65,trim,8,2.28)
    cyl(0,0,.98,2.44,.2,brass,8)
    cyl(0,0,1.18,2.25,.34,snow,8)
    h=2.1+level*.38
    for j,c in enumerate([blue,snow,red,red,snow]):
        cyl(0,0,1.22+h*(j+.5)/5,1.95-.142*j,h/5+.012,c,12,1.81-.142*j)
    for i in range(8):
        a = i*tau/8
        p,q=cos(a),sin(a)
        rod((p*2.15,q*2.15,.84),(p*1.32,q*1.32,1.29+h),.139,trim,8)
        box(1.56*p,1.56*q,1.3+h*.67,.33,.32,.59,night,rz=a)
        box(1.6*p,1.6*q,1.3+h*.67,.36,.22,.41,lamp,rz=a)
    box(0,-1.98,1.5,1.22,.49,2.1,wood)
    box(0,-2.22,1.48,.89,.1,1.9,night)
    box(0,-2.31,1.5,.65,.1,1.74,lamp)
    box(0,-2.1,2.53,1.5,.96,.2,snow,.21)
    t=1.24+h
    for dz,r,height,c in [(0,1.68,.22,oak),(.2,2,.22,trim),(.34,2,.11,brass),(.43,1.93,.11,snow)]:
        cyl(0,0,t+dz,r,height,c,16)
    for i in range(16):
        a=tau*i/16
        p,q=cos(a),sin(a)
        cyl(p*1.84,q*1.84,t+.77,.052,.77,trim,6)
        rod((p*1.84,q*1.84,t+1.12),(cos(a+tau/16)*1.84,sin(a+tau/16)*1.84,t+1.12),.071,brass,6)
        if i%2==0:
            cyl(p*1.15,q*1.15,t+1.32,.12,1.89,trim,6)
            if level>=2: cyl(p*1.87,q*1.87,t+1.23,.113,.19,lamp)
    cyl(0,0,t+1.31,1.1,1.65,sunny,16)
    cyl(0,0,t+1.24,1.21,.105,brass,16)
    cyl(0,0,t+2.21,1.55,.18,night,16)
    cyl(0,0,t+2.74,1.61,.95,red,12,.42)
    cyl(0,0,t+2.97,1.31,.67,snow,12,.42)
    cyl(0,0,t+3.37,.37,.31,brass)
    flag(0,0,t+3.35,1.36)
    if level==3:
        for i in (-1,1):
            cyl(i*2.41,1.37,2,.2,3.8,brass)
            flag(i*2.41,1.37,3.9)
    bake('light'+str(level))

for lv in [1,2,3]: tower(lv)
slab()
cottage()
lantern(-2.39,-2.36)
crate(2.28,-2.18)
bake('home')

def stack(x,y):
    for j in range(3):
        for i in range(3-j):
            u,z=x+(i-1+j/2)*.55,.6+j*.46
            rod((u,y-1.6,z),(u,y+1.5,z),.293,oak)
            rod((u,y-1.62,z),(u,y-1.68,z),.232,board)
            if i==0: blob(u,y,z+.25,.22,1.38,.1,snow)

slab()
cottage(-1.1,.42,3.2,3.47,2.5,wood,rust)
stack(2.34,-.57)
for i in [-2.4,.15]: crate(i,-2.3,.73,.73)
for i in range(14):
    t=tau*i/14
    box(-1.1+.75*cos(t),-1.94,3.11+.75*sin(t),.34,.19,.3,steel,ry=-t)
for j,c in enumerate([steel,night,brass]):
    rod((-1.1,-2-j*.11,3.11),(-1.1,-2.17-j*.11,3.11),[.77,.57,.23][j],c,20)
bake('mill')

def rock(x=0,y=0,z=.2,w=3,h=4,snowy=True):
    n=7
    pts,polys=[],[]
    for j in range(3):
        for i in range(n):
            a=tau*i/n
            k=rng.uniform(.78,1.13)*[1,.74,.43][j]*w
            pts.append((x+cos(a)*k+j*w*.083,y+sin(a)*k,z+h*[0,.61,1][j]*rng.uniform(.86,1)))
            if j:
                u,v=(j-1)*n+i,(j-1)*n+(i+1)%n
                polys.extend([(u,v,u+n),(v,v+n,u+n)])
    geometry(pts,polys+[list(range(n*2,n*3))],rng.choice([steel,slate,stone]) if snowy else coal)
    if snowy:
        edge=pts[n*2:]
        geometry([(u,v,t+.12) for u,v,t in edge]+[(x+(u-x)*1.23,y+(v-y)*1.2,t-h*rng.uniform(.055,.175)) for u,v,t in edge],
                 [list(range(n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],snow)

slab()
for i in range(11):
    rock(rng.uniform(-1.85,1.77),rng.uniform(-.24,1.37),.29,rng.uniform(1,1.84),rng.uniform(2.5,4.93))
box(-.48,-1.91,1.5,2.7,.65,2.69,night)
for x in (-1.9,.95):
    box(x,-2.28,1.57,.31,.4,2.87,board)
    box(x,-2.28,.65,.4,.48,.62,steel)
box(-.47,-2.16,2.97,3.64,.74,.45,wood)
box(-.47,-2.16,3.3,3.63,.8,.2,snow)
box(-.47,-2.54,2.84,.5,.4,.63,lamp)
for i in range(5): box(-.43,-2.24-.41*i,.29,1.67,.24,.13,oak)
for x in (-1.02,.16): box(x,-3,.39,.09,2.16,.09,trim)
flag(0,.61,4.53)
crate(2.13,-2)
rock(2.13,-2,1.04,.54,.49,False)
bake('mine')

def boat():
    for j,mat in enumerate((trim,red,snow)):
        cyl(0,0,.24+j*.26,1+j*.12,.3,mat,12,1.12+j*.12)
    cyl(0,0,.86,1.25,.1,wood,12)
    box(-.27,0,1.27,1.18,1.3,.9,steel)
    box(-.27,0,1.39,1.24,1.33,.33,lamp)
    box(-.27,0,1.76,1.39,1.45,.15,trim)
    box(-.27,0,1.91,1.46,1.49,.18,snow)
    cyl(-.65,.2,2.15,.16,.8,night)
    flag(.34,.42,1.77,1.55)
    for p in verts:
        p.x*=1.83

for i in range(16):
    box(0,-3.56+i*.46,.26,5.81,.438,.25,wood if i%2 else board)
for i in (-2.79,2.79):
    for j in (-3.38,-1.06,2.88):
        cyl(i,j,.43,.19,1.52,oak)
        cyl(i,j,1.21,.21,.17,snow)
cottage(-.52,1,3.41,2.7,2.08,pine,steel)
for x in (.46,2.34): cyl(x,-2,1.58,.08,2.73,trim)
rod((.45,-2,2.8),(2.36,-2,2.8),.07,oak)
for i in range(4):
    x=.76+.4*i
    blob(x,-2,2.2,.162,.13,.54,orange if i%2 else ice)
    cyl(x,-2,2.54,.195,.4,red,6,.043)
crate(-1.55,-2.2)
lantern(-2.54,-2.75,2)
bake('pier')

slab()
cottage(0,.35,4.27,3.24,2.17,pine)
for x,y in [(0,-.8),(-1.42,.34),(1.4,.34)]:
    for a,b in [(1.48,.53),(.53,1.48)]:
        box(x,y,4.45-abs(x)*.63,a,b,.14,green,ry=.56*(1 if x>0 else -1 if x<0 else 0))
for w,h in [(1.34,.47),(.47,1.34)]: box(0,-1.84,2.96,w,.14,h,green)
lantern(2.1,-2.11)
bake('clinic')

slab()
cottage(-.54,.65,3.9,3.18,2.36,slate,rust)
for i in range(2):
    x=1.72+i*.58
    cyl(x,1.63,2.7,.44,4.77+i*1.8,trim)
    for z in range(1,6): cyl(x,1.63,z,.47,.23,brass)
    smoke_stack(x,1.63,5+i*.86)
box(.8,-1.97,.88,2.27,1.58,1.03,steel)
box(.8,-1.97,1.4,2.41,1.65,.24,night)
box(.8,-1.97,1.51,1.92,1.27,.14,sunny)
crate(-2.34,-1.88)
bake('forge')

slab()
cottage(-.52,1,3.23,2.8,2.12,pine)
for u in (-1,1):
    for v in (-1,1):
        x,y=1.78+u*.88,-1+v*.88
        rod((x,y,.3),(1.78,-1,7.36),.111,steel)
        rod((x,y,.3),(1.78-u*.65,-1+v*.62,3.72),.08,red)
for j in range(5): cyl(1.78,-1,1.8+j,1.12-j*.17,.14,red,4)
blob(1.76,-1,7.4,.22,.22,.24,lamp)
rod((0,0,3.65),(.55,-.64,4.48),.17,trim,8,1.22)
rod((.55,-.64,4.48),(.6,-.7,4.56),1.2,snow,16,.91)
rod((.6,-.7,4.56),(.92,-1.04,5.01),.11,red)
bake('radio')

slab()
cottage(-.22,.91,4.4,2.69,2.25,board)
for i in (-2.18,1.36,2.3):
    for j in range(2): crate(i,-2.01,.8+j*.91,.91)
crate(1.78,-1.08)
stack(-2.41,0)
bake('store')

slab()
for u in (-1,1):
    for v in (-1,1):
        box(2.52*u,2.36*v,1.36,.32,.32,2.3,board)
        box(2.52*u,2.36*v,2.58,.41,.44,.23,snow)
    for h in (.56,1.53):
        box(2.52*u,0,h,.14,4.8,.24,wood)
        box(0,2.36*u,h,5.04,.15,.24,wood)
    rod((-2.54,2.36*u,.45),(2.54,2.36*u,2.14),.12,board)
crate(1.46,-1.53)
stack(-1.06,0)
bake('plot')

def tree(s,x=0,y=0):
    cyl(x,y,s*.3,s*.045,s*.6,oak,7)
    for l in range(5):
        z=s*(.21+l*.149)
        r=s*(.32-l*.044)
        n=11
        for layer,col in enumerate((pine,pine2,snow)):
            ring=[]
            for i in range(n):
                a=i*tau/n+l*.79
                k=r*(1-layer*.1)*rng.uniform(.95,1.11)
                ring.append((x+k*cos(a),y+k*sin(a),z+s*(layer*.053+rng.uniform(-.048,.025))))
            geometry(ring+[(x,y,z+s*(.33+layer*.017))],[(i,(i+1)%n,n) for i in range(n)]+[list(reversed(range(n)))],col)

tree(7.7)
bake('fir',0)
tree(6.6,-1.06,.35)
tree(4.7,1.1,.12)
tree(3.1,-.28,-1.45)
bake('grove',0)
for j in range(6): rock(rng.uniform(-2,2),rng.uniform(-1,1),0,rng.uniform(.89,2.1),rng.uniform(1.44,2.4))
bake('rocks',0)
rock(0,.42,0,3.79,7.76)
rock(1.82,-.68,0,2.24,4.4)
rock(-1.13,-1.6,0,2.67,3.97)
bake('peak',0)
rock(0,0,0,3.15,3.66)
rock(1.8,-1.19,0,2.18,1.84)
tree(3.94,-1,-1.74)
bake('ridge',0)

for i in (-1,1):
    box(i*1.13,0,1.56,.16,3.93,3.95,orange,ry=-i*.64)
    box(i*.42,0,2.57,.23,4,1.42,snow,ry=-i*.64)
    for j in (-1.61,1.61): box(i*1.13,j,1.56,.27,.12,4,oak,ry=-i*.64)
box(0,0,1.05,2.86,3.82,1.9,rust)
box(0,-1.94,.76,1.33,.16,1.84,lamp)
flag(1.94,1.47,.38,4)
lantern(-2.5,-1.96)
crate(2.42,-1.74,.47)
bake('camp')
boat()
bake('boat')
slab()
for i in range(3):
    for j in range(3):
        for k in range(3-i):
            crate((i-1)*1.49,(j-1)*1.5,1.07+k*1.51,1.5)
flag(-.76,.49,4.83,2)
bake('depot')
for x,y in [(-1.76,0),(1.65,0),(0,1.56),(0,-1.61)]:
    rock(x,y,0,1.63,1.74,False)
cyl(0,0,2,2.14,4,stone,10,1.52)
cyl(0,0,3.81,1.73,.27,red,10)
cyl(0,0,4,1.8,.17,snow,10)
cyl(0,0,4.84,1.1,1.6,ice,10)
for i in range(8):
    cyl(1.1*cos(i*tau/8),1.1*sin(i*tau/8),4.87,.11,1.63,trim,6)
cyl(0,0,5.92,1.51,.7,trim,10,.39)
cyl(0,0,6.17,1.16,.49,snow,10,.24)
bake('lens')
slab()
for u in (-1,1):
    for v in (-1,1):
        rod((2*u,2*v,.3),(1.2*u,1.2*v,3.6),.2,leather)
        rod((-1.9*u,2*v,.47),(1.32*u,1.32*v,3.33),.16,board)
box(0,0,3.48,3.2,3.2,.43,wood)
box(0,0,4.05,2.67,2.67,1,lamp)
box(0,0,4.7,3.6,3.6,.3,trim)
cyl(0,0,5.12,2.55,.88,snow,4,.78)
flag(0,0,5.35,1.66)
bake('tower')
lantern(0,0,3.42)
bake('lantern')
for i in (-2.8,0,2.8):
    box(i,0,.91,.29,.32,1.72,wood)
    box(i,0,1.87,.32,.36,.19,snow)
for z in (.52,1.36): box(0,0,z,5.83,.21,.18,board)
box(0,0,1.52,5.83,.27,.12,snow)
bake('fence')
stack(-1,.36)
crate(1.54,-.74,.5)
crate(1.44,.49,.5)
bake('logs')
for i in range(4):
    a=i*tau/4
    rod((1.36*cos(a),1.36*sin(a),1.6),(2*cos(a),2*sin(a),4.85),.048,wood,6)
cyl(0,0,1,1.25,1.48,oak,8,1.48)
cyl(0,0,1.62,1.52,.18,brass)
blob(0,0,5.68,2.72,2.72,2.85,red,16)
cyl(0,0,5.69,2.76,.73,snow,16)
cyl(0,0,3.05,.86,.27,brass)
for i in range(8):
    a=tau*i/8
    rod((2.72*cos(a),2.72*sin(a),5.55),(.78*cos(a),.78*sin(a),2.78),.063,leather)
bake('balloon')
for j in range(4):
    for i in range(3):
        rock(i*1.47-1.7,j*1.05-1.41,0,1.21,rng.uniform(.91,2.74),False)
bake('ore',0)
for i in (-1,1):
    box(.5,i*.72,.27,4.7,.17,.22,red)
    box(-.09,i*.72,.61,3.54,.15,.48,oak)
    rod((2.78,i*.72,.27),(3.23,i*.72,1.15),.13,red)
box(0,0,.85,3.8,1.91,.2,board)
crate(-1.09,0,1.58,1.24)
for x in (-.58,.42): blob(x,0,1.55,.65,.86,.7,orange)
bake('sled')
for i in (-1,1):
    box(i*.37,0,.68,.57,.81,1.37,night)
    box(i*.85,0,2.09,.6,.75,1.37,orange,ry=-i*.26)
blob(0,0,2.03,1,.95,1.3,red)
blob(0,0,3.58,1.16,1.11,1.18,snow)
blob(0,-.53,3.56,.93,.87,.94,board)
box(0,-1.28,3.59,1.57,.33,.52,trim)
box(0,-1.46,3.61,1.32,.09,.33,ice)
blob(0,0,4.32,.91,.94,.71,orange)
bake('scout')
for i in range(8):
    cyl(1.8*cos(i*.785),1.8*sin(i*.785),.26,.59,.56,slate,8,.35)
    cyl(.68*cos(i*.785),.68*sin(i*.785),1,.59,rng.uniform(1.2,2.91),lamp,7,.01)
cyl(0,0,1.14,.65,3.17,sunny,7,.08)
bake('fire')

assert len(tiles)==30
(root/'assets'/'pieces.json').write_text(json.dumps(tiles,indent=2)+'\n')
bpy.ops.render.render(write_still=True)
