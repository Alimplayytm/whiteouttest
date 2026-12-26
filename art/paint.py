"""Rebuild the pixel art with Python and Pillow. No network or original game assets."""
import json
from math import sin, cos, exp
from random import Random
from PIL import Image
from pixels import Pad, OUT, mix
from buildings import buildings
from icons import icons, app_icon


def skyline(d, w, compact, moon):
    rng = Random(9348)
    m = w//2
    stops = [(0, '#08183e'), (75, '#102e61'), (148, '#225689'),
             (185, '#7798cc'), (215, '#e8b3c0'), (300, '#accaf1')]
    lines = []
    for (a, c), (b, k) in zip(stops, stops[1:]):
        lines += [mix(c, k, i/(b-a)) for i in range(b-a)]
    # Each ribbon has a diffuse upper veil, a bright pleated rim and thin vertical rays.
    pixels = d.img.load()
    for i in range(w):
        x = (i-m) / (1 if compact else 1.65)
        ribbons = []
        for u, f, height, bright, hue in [
                (x+56, .0105, 65, .76, (28, 230, 182)),
                (x+45, .012, 91, .87, (36, 255, 190)),
                (x-140, -.014, 61, .65, (48, 233, 232))]:
            t = u*f
            edge = height + 42*sin(t+.55) + 10*sin(3*t-.6) + 5*sin(6*t) + 2*sin(12*t)
            amt = (.53+.18*cos(t*4+.2)+.09*sin(11*t)) * rng.uniform(.78, 1.13)
            ribbons.append((edge, amt*bright, hue))
        for y in range(206):
            c = lines[y]
            for h, a, hue in ribbons:
                v = h-y
                if -45 < v < 130:
                    lum = .68*exp(-v/37) + .32*exp(-v/9) if v >= 0 else exp(v/7)
                    c = mix(c, hue, lum*a)
            pixels[i, y] = c
    for y in range(206, 300):
        d.l(lines[y], 0,y,w,y)
    for _ in range(w//2):
        x, y = rng.randrange(w), rng.randrange(180)
        c = mix('#5476c1', '#fffcea', rng.random())
        if rng.random() < .072:
            d.glow('#aefbff',x,y,5,5,120)
            d.l('#a7d4ee', x,y-2,x,y+2)
            d.l('#cbecff',x-1,y,x+1,y)
        d.dot(c, x,y)
    x, y = m+moon, 123 if compact else 100
    r = 15 if compact else 19
    d.glow('#bffffb',x,y,85,85,76)
    d.glow('#fff7b2',x,y,42,42,115)
    d.e('#fff8c7',x-r,y-r,x+r,y+r)
    d.e('#fffee1',x-r+2,y-r+1,x+r,y+r-2)
    for dx,dy,k in [(-8,-7,2),(-10,1,1),(3,7,3),(8,4,1),(5,11,1)]:
        d.e('#fceec6', x+dx-k,y+dy-k,x+dx+k,y+dy+k)
    for _ in range(w//4):
        x, y = rng.randrange(w), rng.randrange(143,216)
        width = rng.randrange(6,38)
        c = mix(lines[y], '#ffdfed', rng.uniform(.06, .33))
        d.l(c, x-width,y,x+width,y)
        d.l(c,x-width*.32,y-1,x+width*.8,y-1)


def rough_edge(rng, x0, y0, x1, y1, rough):
    if abs(x0-x1)+abs(y0-y1)<5:
        return [(x0,y0),(x1,y1)]
    x = (x0+x1)/2+rng.uniform(-rough*.23, rough*.23)
    y = (y0+y1)/2+rng.uniform(-rough, rough)
    return (rough_edge(rng,x0,y0,x,y,rough*.62)[:-1] +
            rough_edge(rng,x,y,x1,y1,rough*.62))


def peak(d, rng, x, y, radius, depth, distant):
    shade = ['#41609e','#5379ae','#7095c8','#8fb8dc','#b0d7ee','#d4e5f7','#ffe3cc']
    if distant:
        shade = [mix(c,'#939fd1',.58) for c in shade]
    # Facets radiate down from the ridge. Broken pale edges leave exposed blue rock.
    spine = [(x-radius, y+depth), (x-radius*.33, y+depth*.34),
             (x-radius*.18, y+depth*.27), (x, y),
             (x+radius*.38,y+depth*.46), (x+radius*.51,y+depth*.49), (x+radius,y+depth)]
    edges = []
    for a,b in zip(spine,spine[1:]):
        edges += rough_edge(rng,*a,*b,depth*.084)[:-1]
    top = y+depth+20
    d.draw.polygon(edges+[(x+radius,top),(x-radius,top)],shade[0])
    for j in range(len(edges)-1):
        a,b = edges[j], edges[j+1]
        lit = a[0]>x
        drift = (a[0]-x)*.48 - radius*.21
        floor = a[1]+rng.uniform(.26,.85)*depth
        end = (a[0]+drift, floor)
        k = rng.choice([0,0,1,2,2,3] if not lit else [1,2,3,4,4,5])
        d.draw.polygon([a,b,end,(a[0]+drift*.55, floor-depth*.17)],shade[k])
        h = rng.uniform(.04,.31)
        d.draw.polygon([a,b,(b[0]+drift*h*1.52, b[1]+depth*h),
                        (a[0]+drift*h*.5,a[1]+depth*h*.6)],shade[min(5,k+2)])
        if a[1]-y < depth*.22:
            d.draw.line([a,b],shade[6],2)
        for _ in range(3):
            t = rng.uniform(.08,.72)
            dx = rng.uniform(.7,1.3)*drift
            d.l(shade[k],a[0]+dx*t,a[1]+t*depth,a[0]+dx*(t+.08),a[1]+(t+.08)*depth)


def spruce(d,rng,x,y,h,depth=0):
    if h < 13:
        d.p(depth,x-h*.23,y,x,y-h,x+h*.23,y)
        return
    palettes = [
        ['#0e2245','#132d55','#204370','#34629c','#6297cb','#acf0ff'],
        ['#153360','#1d4571','#2c5689','#4f80b4','#8fc4ee','#cdeefe'],
        ['#2d4d7e','#385f93','#5079ae','#6997c9','#a4cff6','#dff7ff'],
        ['#102044','#10254b','#19335b','#284b80','#4e74b4','#83b2de']
    ]
    a,b,c,f,g,k = palettes[depth]
    T = round(y-h)
    d.l(a,x,y-h*.78,x,y,w=max(1,int(h*.054)))
    size = rng.uniform(.17,.28)
    count = int(5+h/15)
    for i in range(count,0,-1):
        w = (i/count)**.68*size*h
        base = T+int(h*(.04+.85*i/count))
        rise = h*(.13+.14*i/count)
        for side in (-1,1):
            tip = x+w*side*rng.uniform(.78,1.2)
            col = b if side==-1 else c
            d.p(b,x,base-rise,tip,base,x+side*w*.36,base-1,
                x+side*w*.47,base+.04*h,x,base+.016*h)
            d.p(col,x,base-rise,tip,base-1,x+side*w*.5,base-rise*.29,
                x+side*w*.68,base,x,base-rise*.23)
            if h > 25:
                for j in range(round(w*.75)):
                    t = rng.uniform(.18,1)
                    dx = x+(tip-x)*t
                    dy = base-rise*(1-t)*.62
                    d.l(rng.choice([a,b,c]),dx,dy,dx+side*w*.18,dy+.09*h)
            cap = (tip-x)*rng.uniform(.9,1.14)
            d.p(f if side<0 else g, x,base-rise,x+cap*.65,base-rise*.52,
                x+cap,base-2, x+cap*.54,base-rise*.12,
                x+cap*.35,base-rise*.14, x,base-rise*.32)
            if h>32 and side==1:
                d.l(k,x,base-rise+1,x+cap*.54,base-rise*.52,x+cap*.8,base-rise*.33)
                d.dot(k,x+cap*.93,base-3)
    d.l(g, x,T,x,T+h*.09)


def horizon(d,w,layout,rng):
    m = w//2
    compact = layout['id']=='phone'
    skyline(d,w,compact,layout['moon'])
    for i in range(-m-70,m+70,51):
        peak(d,rng,m+i,rng.randint(158,198),rng.randint(65,103),102,True)
    f = 1 if compact else (1.3 if w<1000 else 1.8)
    for i in range(-9,10):
        k = i*141-83+round(22*sin(i*12.1))
        if -m-170<k*f<m+170:
            peak(d,rng,m+k*f,(137 if compact else 118)+rng.randint(-8,14),
                 round(f*rng.randint(128,164)),147,False)
    # Blue mist softens the foothills.
    for y in range(181,295):
        opacity = max(0, round(165*(y-181)/114))
        d.img.alpha_composite(Image.new('RGBA',(w,1),(119,161,211,opacity)),(0,y))
    for layer,col in enumerate(['#466ea3','#30598e','#1c4273','#133364']):
        for x in range(w):
            j = (x-m)/f
            top = int(224 + layer*16 + sin(j/55+layer*2)*10 -
                      min(37,abs(j)/5) + cos(j/24+layer*1.6)*7)
            d.l(col,x,top,x,347)
            if rng.random()<.66:
                h = rng.randint(4,9+3*layer)
                d.p(col,x-h*.21,top+2,x,top-h,x+h*.21,top+2)
    for z in range(2):
        for x in range(-25,w+30,9+z*6):
            y = int(278 + sin(x/29+z)*9 + z*18)
            spruce(d,rng,x,y,rng.randrange(24,56)+z*8,2-z)


def track(d,rng,points,width):
    pts = []
    for (x,y),(xx,yy) in zip(points,points[1:]):
        n = int(abs(x-xx)+abs(y-yy))
        pts.extend([(x+(xx-x)*i/n,y+(yy-y)*i/n+sin(i/6)*.52) for i in range(n)])
    for r,c in [(4,'#a7ccec'),(2,'#d7f0ff'),(0,'#749bcc'),(-2,'#91b5dc')]:
        for x,y in pts:
            k = width+r+rng.random()*2
            d.e(c,x-k,y-k*.54,x+k,y+k*.54)
    for i,(x,y) in enumerate(pts):
        if i%5==1:
            t = ((i//5)%2)*2-1
            d.l('#557eaf',x-1+t,y-t,x+t,y-t)
        if rng.random()>.5:
            y+=rng.uniform(-width*.4,width*.4)
            d.l('#b3d3ee',x+2,y,x+4,y)


def lamp(d,x,y,warm=True):
    d.e('#5d80b0',x-5,y-1,x+6,y+2)
    d.l('#203155',x,y,x,y-19,w=2)
    d.r('#182746',x-2,y-2,x+2,y)
    d.r('#172446',x-3,y-20,x+3,y-14)
    d.r('#b3e4ff',x-2,y-21,x+2,y-20)
    d.r('#ffad47',x-2,y-19,x+2,y-15)
    d.r('#fff49c',x-1,y-18,x+1,y-15)
    d.glow('#ffb033',x,y-17,16,16,140)
    d.glow('#ffda72',x,y,22,10,182)


def fence(d,x,y,xx,yy):
    for t in (2,7):
        d.l('#334069',x,y-t,xx,yy-t,w=3)
        d.l('#c9e8ff',x,y-t-2,xx,yy-t-2)
    n = max(1,round(abs(x-xx)/11))
    for i in range(n+1):
        u,v = round(x+(xx-x)*i/n),round(y+(yy-y)*i/n)
        d.r('#233356',u-1,v-10,u+1,v)
        d.l('#97635c',u-1,v-9,u-1,v-2)
        d.r('#ebfaff',u-2,v-11,u+1,v-10)


def ground(d,w,layout,rng):
    m = w//2
    d.move(m,0)
    a,b = layout['mill']
    x,y = layout['pier']
    v = layout['light'][1]
    sea = y+23
    for i in range(261,600):
        d.l(mix('#80addd','#cae7ff',(i-261)/135),-m,i,m,i)
    for _ in range(w*2):
        u,t = rng.randint(-m,m),rng.randint(262,sea)
        c = rng.choice(['#97c3ed','#b7dafa','#e6f4ff','#a2c9ed'])
        k = rng.randint(2,15)
        d.l(c,u-k,t,u+k,t)
        if k>11:
            d.l(c,u-4,t-1,u+4,t-1)
    for z in range(-m,m,10):
        h = rng.randint(20,65)
        t = 278+sin(z/18)*7+cos(z/46)*8
        spruce(d,rng,z,t,h,1)
        d.e('#7ca3d3',z-9,t-2,z+9,t+2)
    for z in range(-m,m,12):
        if abs(z)<-a+40:
            continue
        t = rng.randint(295,sea-12)
        d.e('#82a5d6',z-17,t-2,z+13,t+4)
        if rng.random()>.2:
            spruce(d,rng,z,t,rng.randrange(40,115),0)
    # Packed snow tracks linking the five inhabited sites.
    for side in [-1,1]:
        r = -side*a
        track(d,rng,[(r,b-5),(r*.7,b+16),(r*.42,b+22),(side*27,v+3),(0,v+9)],6)
        track(d,rng,[(0,v),(0,v+23),(side*19,v+35),(x*.72*side,y-6),(x*side,y)],8)
        track(d,rng,[(r,b),(r*1.1,b+21),(r*.90,b+46),(x*side,y-9)],5)
        fence(d,r*.45,v-17,r*.72,v-25)
        fence(d,r*1.2,v+6,r*1.49,v-3)
        lamp(d,side*round(-a*.55),v+1)
        lamp(d,side*round(x*.5),y-23)
        for j in range(5):
            u = side*(x+rng.randint(35,64))
            t = y-rng.randint(14,43)
            spruce(d,rng,u,t,rng.randint(38,68),0)
    # The inlet, broken ice, and the orange reflection under the lantern.
    for t in range(sea-20,600):
        d.l(mix('#2775a0','#09214f',(t-sea)/120),-m,t,m,t)
    for _ in range(w*3):
        t = rng.randint(sea-15,599)
        u = rng.randrange(-m,m)
        c = mix(rng.choice(['#7bdddf','#59b5ce','#2284aa','#0a2858']),
                '#0a214c',(t-sea)/160+.25)
        if abs(u)<rng.randint(3,34):
            c = mix('#ffbf72',c,abs(u)/33+(t-sea)/120+rng.random()*.54)
        d.l(c,u,t,u+rng.randrange(1,17),t)
    for _ in range(w//4):
        t = rng.randint(sea+1,585)
        u = rng.randrange(-m,m)
        if abs(u)<28 or (abs(u-x)<50 and t<sea+45):
            continue
        k = rng.randint(3,18)
        for delta,col in [(3,'#103760'),(2,'#59a1ca'),(0,'#a0d4e9')]:
            d.p(col,u-k,t+delta,u-k//2,t-2+delta,u+k//2,t-2+delta,
                u+k,t+delta,u+k//3,t+2+delta,u-k//2,t+2+delta)
        d.l('#e0f9ff',u-k//2,t-2,u+k//2,t-2)
    for z in range(-m,m):
        t = round(sea + 9*cos(z/24) - 7*sin(z/43) + 3*sin(z/7)+ rng.uniform(-1,1))
        depth = round(6+2*sin(z/4)+rng.random()*4)
        d.l('#c6e4fe', z,sea-21,z,t-depth)
        d.l('#e3f6ff', z,t-depth,z,t-depth+2)
        d.l(rng.choice(['#5f95c8','#669aca','#4d72a8']),z,t-depth+3,z,t)
        d.l('#214673',z,t,z,t+3)
        d.dot('#83ccee',z,t+4)
    fence(d,-x*.56,y+3,-x*.3,y+8)
    fence(d,x*.21,y+9,x*.45,y+3)
    # Pine boughs and dark crags frame the two sides of the cove.
    for side in [-1,1]:
        for z in range(0,m,13):
            if z<-a+35:
                continue
            u = side*z
            t = round(sea+42+sin(z/29)*29)
            d.e('#163562',u-34,t-32,u+34,t+16)
            d.e('#78a6d9',u-32,t-30,u+32,t+7)
            d.e('#b3d9fa',u-29,t-29,u+29,t)
        for j in range(0,2):
            for z in range(-a+32,m+60,14+14*j):
                u = side*(z+rng.randint(-6,6))
                t = round(sea+15+sin(z/29)*29+38*j)
                spruce(d,rng,u,t,rng.randint(49,102)+j*21,0 if j==0 else 3)
        for z in range(round(-a*.83),m+60,20):
            spruce(d,rng,z*side,rng.randint(565,630),rng.randint(85,160),3)
    d.move(0,0)


def landscape():
    layouts = [
        dict(id='phone',width=454,zoom=1,moon=87,mill=[-91,296],mine=[91,300],
             light=[0,324],home=[-82,395],pier=[82,405]),
        dict(id='tablet',width=800,zoom=1.19,moon=162,mill=[-136,304],mine=[136,308],
             light=[0,330],home=[-114,406],pier=[114,417]),
        dict(id='wide',width=1600,zoom=1.46,moon=266,mill=[-205,302],mine=[205,306],
             light=[0,341],home=[-154,423],pier=[154,435])
    ]
    for j, layout in enumerate(layouts):
        w = layout['width']
        d = Pad((w,600),bg='#0b2249')
        rng = Random(975+j)
        horizon(d,w,layout,rng)
        ground(d,w,layout,rng)
        d.save(layout['id'],True)
    (OUT/'layouts.json').write_text(json.dumps(layouts,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    landscape()
    buildings()
    icons()
    app_icon()
