"""Coasts, terrain, roads and foreground details. Needs Pillow, numpy, and the atlas."""
import json
import random
from math import cos, sin, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

root = Path(__file__).resolve().parents[1]
assets = root/'assets'
geo = json.loads((assets/'map.json').read_text())
names = json.loads((assets/'pieces.json').read_text())
atlas = Image.open(root/'art'/'render.png').convert('RGBA')
# Retain crisp highlights at small sizes.
atlas = ImageEnhance.Color(atlas).enhance(1.38)
atlas = ImageEnhance.Contrast(atlas).enhance(1.07)
atlas.save(assets/'pieces.webp',quality=96,method=5)

def extract(name):
    i=names.index(name)
    x,y=i%6*384,i//6*384
    return atlas.crop((x,y,x+384,y+384))

tiles = {n: extract(n) for n in names}
S=1.5
W=int(2*geo['radius']*S)
M=W//2
X,Y=np.ogrid[-M:M,-M:M]
X,Y=Y.astype('f')/S,X.astype('f')/S
randoms=np.random.default_rng(59171)
rand=random.Random(236)
pick=rand.uniform

def texture(size,stretch=1):
    gray=randoms.standard_normal((max(2,round(W/size/stretch)),round(W/size)),dtype='f')
    return np.asarray(Image.fromarray(gray).resize((W,W),Image.Resampling.BICUBIC))

def coast(world):
    # Distances to overlapping islands, cut by bays and narrow channels.
    def oval(x,y,a,b):
        return (1-np.sqrt(((X-x)/a)**2+((Y-y)/b)**2))*min(a,b)
    if world:
        z=oval(0,0,100,92)
        for i,(x,y,_) in enumerate(geo['world'].values()):
            z=np.maximum(z,oval(x,y,126+31*(i%2),116))
        for j in range(34):
            x,y=pick(-975,975),pick(-975,975)
            if x*x+y*y>500**2:
                z=np.maximum(z,oval(x,y,pick(53,187),pick(70,174)))
    else:
        z=oval(-21,4,678,582)
        z=np.maximum(z,oval(309,-328,435,301))
        z=np.maximum(z,oval(-470,165,276,302))
        z=np.minimum(z,-oval(154,486,267,284))
        z=np.minimum(z,-oval(-455,-402,166,284))
        z=np.minimum(z,-oval(582,124,187,264))
        z=np.minimum(z,-oval(-317,122,60,44))
        z=np.maximum(z,oval(-157,712,161,87))
        z=np.maximum(z,oval(-713,-312,133,146))
        z=np.maximum(z,oval(674,453,168,172))
    return z+texture(75)*15+texture(28)*6+texture(8)*2.4+texture(3)*.95

def rgb(field,base,delta):
    return np.stack([np.clip(a+field*d,0,255).astype('uint8') for a,d in zip(base,delta)],axis=2)

def water(z):
    ripple=texture(7,.22)
    n=texture(49,.56)*.4+texture(128)*.45+ripple*.15
    c=rgb(n+np.clip((z+124)/52,0,2.4),(36,86,145),(7,26,29))
    cliff=np.roll(z,int(S*17),axis=0)>0
    c[cliff] = rgb(texture(10,4)+n,(56,86,136),(14,18,21))[cliff]
    c[(z>-4)&(z<0)] = [105,169,221]
    c[(z>0)&(z<2)] = [194,231,255]
    land=rgb(texture(140)*.64+texture(29)*.31+texture(9)*.13+n*.32,(164,197,244),(10,9,7))
    c[z>=2]=land[z>=2]
    return Image.fromarray(c).convert('RGBA')

def xy(x,y): return (round(M+x*S),round(M+y*S))
def line(points,fill,width=1):
    pen.line([xy(x,y) for x,y in points],fill,width=max(1,round(width*S)),joint='curve')

def path(points,wide=1):
    p=[]
    for (x,y),(a,b) in zip(points,points[1:]):
        count=max(1,int(np.hypot(x-a,y-b)/3))
        for i in range(count):
            k=i/count
            p.append((x+(a-x)*k+sin(i/6)*1.5,y+(b-y)*k+cos(i/4)))
    for width,color in [(24,(224,245,255,170)),(21,(118,157,205,136)),(18,(167,193,221,250)),(12,(198,210,226,180))]:
        line(p,color,width*wide)
    for i,(x,y) in enumerate(p):
        if i%2==0:
            dx,dy=pick(-5,5),pick(-5,5)
            line([(x+dx,y+dy),(x+dx+2,y+dy-.6)],(79,106,149,109),1.6)
        if i%4==0:
            dx,dy=pick(-10,10),pick(-10,10)
            line([(x+dx,y+dy),(x+dx+4,y+dy-1)],(238,247,255,133),1.2)

def decorate(z):
    for _ in range(23510):
        x,y=pick(-957,957),pick(-957,957)
        i,j=xy(x,y)
        if z[j,i]<-26:
            line([(x,y),(x+pick(2,18),y+pick(-.5,.5))],(188,241,255,rand.randrange(20,88)))
            if rand.random()<.072:
                w=pick(2,18)
                for dy,clr in [(3,'#3774a5'),(1,'#71b9dd'),(0,'#c7e4ff')]:
                    pen.polygon([xy(x+w*cos(t),y+dy+w*.42*sin(t)) for t in (0,1.3,1.88,3.54,4.81,5.75)],clr)
        elif z[j,i]>4:
            line([(x,y),(x+pick(1,6),y+pick(-1,1))],(244,254,255,76))
            if rand.random()<.25:
                for n in range(4):
                    u,v=x+pick(-6,6),y+pick(-4,4)
                    line([(u,v),(u+pick(-2,2),v-pick(.3,4))],(58,111,160,80))

def ledge(edge,depth):
    """South-facing layered rock, with a lip of snow hanging over the edge."""
    for (x,y),(a,b) in zip(edge,edge[1:]):
        slope=(b-y)/(a-x)
        dark=slope<-.1
        top,bottom=('#415780','#283b5d') if dark else ('#566e99','#334874')
        pen.polygon([xy(x,y),xy(a,b),xy(a,b+depth+3),xy(x,y+depth+3)],bottom)
        pen.polygon([xy(x,y),xy(a,b),xy(a,b+depth*.6),xy(x,y+depth*.95)],top)
        pen.polygon([xy(x,y),xy(a,b),xy(a,b+depth*.4),xy(x,y+depth*.2)],'#7e9bc6')
        pen.polygon([xy(x,y-1),xy(a,b-1),xy(a,b+4),xy(x,y+6)],'#dceaff')
        line([(x,y+depth+2),(a,b+depth+2)],(36,59,103,114),4)
        for i in range(1,int((a-x)/9)):
            u=x+i*9
            v=y+(u-x)*slope+4
            pen.polygon([xy(u,v),xy(u+4,v+1),xy(u+1,v+pick(2,depth*.7))],'#a2bee4')
    line(edge,(228,244,255,189),3)

def populate(world,z):
    things=[]
    add=lambda n,x,y,w: things.append((n,x,y,w))
    poi=list(geo['world' if world else 'island'].values())
    if world:
        poi.append((0,0,150))
        for i,(x,y,w) in enumerate(poi):
            for j in range(14):
                angle=pick(-pi,0)
                n=rand.choice(['fir','grove','fir','ridge','rocks']) if i not in (2,6) else 'fir'
                add(n,x+100*cos(angle),y+74*sin(angle)-12,pick(45,99))
    else:
        ledge([(-296,-179),(-238,-193),(-174,-236),(-122,-220),(-82,-230),(-44,-274),(18,-271),(66,-296)],27)
        ledge([(115,-289),(159,-252),(247,-263),(314,-208),(351,-214),(406,-192),(466,-180)],33)
        ledge([(-581,135),(-529,106),(-433,133),(-416,186),(-372,216),(-336,248),(-280,241),(-231,265),(-154,239),(-129,227)],29)
        ledge([(271,97),(308,96),(384,49),(416,55)],21)
        ledge([(-257,-418),(-212,-398),(-178,-427),(-106,-439),(-71,-418),(-42,-429),(24,-467),(196,-449),(285,-462)],22)
        for p in [[(-222,2),(-112,-73),(-4,-158),(108,-80),(213,3),(106,84),(6,205),(-105,78),(-222,2)],
                  [(-112,-73),(2,8),(106,84)],[(108,-80),(-3,4),(-105,78)],[(0,-158),(0,0),(6,205)],
                  [(-222,2),(-428,-28),(-524,23)],[(213,3),(351,-103),(432,-211)],[(0,-159),(98,-254),(82,-368)],
                  [(-104,80),(-202,208),(-223,288),(-332,348)]]:
            path(p)
        for name,x,y,w in [
            ('tower',-238,-178,125),('tower',237,-179,125),('camp',-174,172,111),
            ('logs',-145,-5,72),('ore',-64,-166,66),('fence',65,-177,135),
            ('fence',-104,-134,109),('fence',-174,77,103),('fence',131,151,117),
            ('logs',151,-22,69),('fire',-119,186,55),('fence',-206,-55,142),
            ('balloon',-427,-150,133),('sled',-52,166,75),('boat',77,266,138),
            ('rocks',90,199,66),('boat',459,46,99),('logs',28,-213,88),
            ('grove',-152,-142,105),('fir',-109,-195,72),('fir',-182,-106,106),
            ('fir',-145,38,64),('grove',-180,25,74),('rocks',-52,-94,32),
            ('ridge',-80,-216,129),('grove',69,-195,78),('grove',132,-173,109),
            ('fir',167,-129,95),('grove',186,66,87),('grove',151,126,69),
            ('rocks',58,114,52),('fir',-161,111,75),('grove',-184,139,92),
            ('logs',41,149,58),('fence',-78,125,83),('fence',54,170,75),
            ('grove',-103,220,65),('fir',-76,202,50),('fir',-34,-221,80)]:
            add(name,x,y,w)
        for key,(x,y,w) in geo['caches'].items():
            add(dict(watch='tower',hangar='depot',tent='camp',sloop='boat')[key],x,y,w)
        for x,y in [(-49,-104),(-85,-21),(74,-27),(62,86),(-51,115),(-231,68),(183,-99),
                    (-28,215),(43,192),(16,-226),(-89,174),(-357,-12),(325,-70)]:
            add('lantern',x,y,75)
    for _ in range(5200 if world else 4530):
        x,y=pick(-950,950),pick(-950,950)
        i,j=xy(x,y)
        d=z[j,i]
        if d<14: continue
        if not world and (x/310)**2+((y+1)/216)**2 <1: continue
        if any(((x-u)/w)**2+((y-v-6)*1.14/w)**2<.39 for u,v,w in poi):continue
        ridge=abs(sin(x/76)*cos(y/101)+.26*sin(y/28+x/17))
        n=rand.choices(['fir','grove','rocks','ridge','peak'],[47,23,19,9,2])[0]
        w={'fir':pick(36,117),'grove':pick(55,125),'rocks':pick(21,62),'ridge':pick(71,165),'peak':pick(143,240)}[n]
        if world:w*=.72
        if not world and abs(x)<184 and -345<y<-224 and n=='peak':continue
        if ridge<.33 and n!='rocks' and rand.random()<.94:continue
        if any((u-x)**2+((v-y)*1.25)**2 < (.17*(w+l))**2 for _,u,v,l in things):continue
        add(n,x,y,w)
    for name,x,y,w in sorted(things,key=lambda a:a[2]):
        size=round(w*S)
        tile=tiles[name].resize((size,size),Image.Resampling.LANCZOS)
        if rand.randrange(2) and name in ('fir','grove','rocks','peak','ridge'):tile=tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        u,v=xy(x,y)
        fx,fy=(.15,.095) if name=='fir' else (.26,.125)
        if name=='lantern':fx,fy=.044,.032
        for scale in (1.32,1.12,.95,.76,.58):
            dx,dy=scale*fx*size,scale*fy*size
            pen.ellipse((u-dx*.81,v-dy*.95,u+dx*1.16,v+dy),(30,62,103,28))
        alpha=tile.getchannel('A')
        # A long, blue cast shadow onto snow to the north-east.
        alpha=alpha.transform(tile.size,Image.Transform.AFFINE,(1,1.25,-size*.8625,.0,1.8,-size*.552)).filter(ImageFilter.GaussianBlur(2.1))
        layer=Image.new('RGBA',tile.size,(30,70,133,0))
        layer.putalpha(alpha.point(lambda p:p*.51))
        place=(round(u-size*.5),round(v-size*.69))
        paper.paste(layer,place,layer)
        paper.paste(tile,place,tile)
        if name in ('lantern','fire'):
            r=round(w*.38*S)
            glow=Image.new('RGBA',(2*r+1,2*r+1),(255,169,42,0))
            ImageDraw.Draw(glow).ellipse((r//2,r//2,r*1.5,r*1.5),(255,180,69,139))
            glow=glow.filter(ImageFilter.GaussianBlur(r*.29))
            paper.paste(glow,(u-r,v-r-int(size*.18)),glow)

for world in (False,True):
    z=coast(world)
    # Draw on RGB to blend the translucent scuffs and shadows with the ground.
    paper=water(z).convert('RGB')
    pen=ImageDraw.Draw(paper,'RGBA')
    decorate(z)
    populate(world,z)
    paper.save(assets/('ocean.webp' if world else 'shore.webp'),quality=92,method=5)
