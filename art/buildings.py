"""Layered settlement sprites. The local origin of each building is its door sill."""
from math import cos, sin, tau
from random import Random
from pixels import Pad, mix

ink, steel, sky, snow, white = '#101e3e','#344468','#6091c7','#a1d9fa','#ebfcff'
red, orange, gold, fire = '#a53639','#f05230','#ffb43f','#fff7a4'
log, bark, oak = '#553244','#8f5043','#cb7751'


def flag(d,x,y,h):
    d.l(ink,x,y,x,y-h,w=2)
    d.l('#fbad54',x,y-h,x,y-h+5)
    y -= h
    d.p('#92293b',x+1,y,x+12,y+2,x+19,y+1,x+15,y+6,x+18,y+10,x+11,y+11,x+1,y+9)
    d.p('#f84429',x+1,y,x+10,y+1,x+18,y,x+14,y+4,x+16,y+7,x+9,y+8,x+1,y+6)
    d.l('#ff9760',x+1,y,x+9,y+1,x+17,y)
    d.l('#ffcf70',x+5,y+2,x+5,y+6)
    d.l('#ffcf70',x+3,y+4,x+7,y+4)


def window(d,x,y,w=8,h=10):
    d.r(ink,x-2,y-2,x+w+2,y+h+2)
    d.r(oak,x-1,y-1,x+w+1,y+h+1)
    d.r('#ff792b',x,y,x+w,y+h)
    d.r('#ffca44',x+1,y+1,x+w-1,y+h-1)
    d.r('#fff599',x+1,y+2,x+w-1,y+h-3)
    if w >=6:
        d.l('#63303a',x+w//2,y,x+w//2,y+h)
    d.l('#992d23',x,y+h//2,x+w,y+h//2)
    d.l(snow,x-1,y+h+2,x+w+2,y+h+2)
    d.glow('#ff9826',x+w//2,y+h//2,w*2+3,h*2,76)


def chimney(d,x,y):
    d.r(ink,x-1,y-15,x+7,y+8)
    d.r(log,x,y-14,x+4,y+6)
    d.l(oak,x+4,y-13,x+4,y)
    for j in range(-13,1,4):
        d.l('#ae5d48',x+1,y+j,x+3,y+j)
    d.r(steel,x-2,y-16,x+8,y-13)
    d.r(white,x-1,y-17,x+7,y-16)


def cabin(d, rng, x, y, w, h, depth, roof, wall, roofcolor, lit=True):
    """Gable end at x, ridge receding to the right."""
    dx = x+w
    L,R = x-w,x+w+depth
    top = y-h
    apex = top-roof
    d.p(ink,L-1,top,x,apex,R+1,top-5,R+1,y-4,dx,y+1,L-1,y+1)
    d.p(wall,L,top,x,apex,dx,top,dx,y,L,y)
    d.p(mix(wall,ink,.5),dx,top,R,top-5,R,y-4,dx,y)
    for j in range(1,h+roof-2,4):
        wid = w if j<h else max(0,w-round((j-h)*w/roof))
        d.l(mix(ink,wall,.4),x-wid,y-j,x+wid,y-j)
        d.l(mix(wall,'#ffc06c',.34),x-wid,y-j-2,x+wid,y-j-2)
        if j<h:
            d.l(log,dx,y-j,R,y-j-4)
            d.l(mix(ink,wall,.76),dx,y-j-2,R,y-j-6)
            for u in (L,dx):
                d.r(log,u-1,y-j-3,u+1,y-j-1)
                d.dot(oak,u,y-j-2)
    for u in (L+2,dx-2,R-1):
        d.l(log,u,y-3,u,top-2,w=3)
    if lit:
        window(d,x-4,top+6,9,h-11)
        if roof>=16:
            window(d,x-2,top-7,4,5)
        if depth>=14:
            window(d,dx+5,top+4,6,h-12)
        if depth>=29:
            window(d,R-10,top+2,6,h-12)
    # Deep eaves, edge boards, piled snow and icicles.
    d.p(ink,x,apex-3,x+depth+2,apex-6,R+5,top-5,R+4,top+1,dx+3,top+6)
    d.p(roofcolor,x,apex-3,x+depth+2,apex-5,R+5,top-5,dx+3,top)
    for i in range(0,depth+1,4):
        d.l(mix(ink,roofcolor,.48),x+i,apex-1-4*i/depth,dx+i+2,top-4*i/depth)
    d.l(ink,L-4,top+5,x,apex-2,dx+4,top+4,w=7)
    d.l(oak,L-4,top+3,x,apex-3,dx+4,top+3,w=3)
    c = '#70a2d8'
    d.p(c,x,apex-4,x+depth+2,apex-7,R+5,top-9,R+4,top-6,dx+4,top-1)
    d.p(snow,x,apex-5,x+depth+2,apex-8,R+3,top-11,dx+2,top-5)
    d.l(white,x,apex-5,x+depth+2,apex-8,R+4,top-9,w=3)
    for j in range(8):
        i = rng.uniform(.12,.72)
        u = x+i*w+rng.randint(2,max(2,depth//2))
        v = apex-5+i*roof-2
        d.l('#d1f6ff',u,v,u+depth*.32,v-1,w=2)
    for i in range(0,depth,4):
        k = top-4*i/depth-4
        d.e(snow,dx+1+i,k-2,dx+6+i,k+2)
        if i%3==0:
            d.l('#9dc9ed',dx+3+i,k,dx+3+i,k+rng.randrange(4,8))
    d.l(snow,L-5,top,x,apex-5,dx+5,top,w=5)
    d.l(white,L-5,top-2,x,apex-7,dx+5,top-2,w=3)
    d.l(ink,L-2,y,dx,y,R,y-4,w=3)
    d.l(steel,L-3,y+1,dx,y+1,R,y-3,w=2)
    d.l(snow,L,y+2,L+7,y+2)
    d.l(white,dx-4,y+2,dx+1,y+2)
    if lit:
        d.glow('#ffbd4f',x,y,21,7,160)


def crate(d,x,y):
    d.r(ink,x-6,y-11,x+6,y)
    d.r(bark,x-5,y-10,x+5,y-1)
    d.r(log,x-4,y-8,x+3,y-2)
    d.l(oak,x-4,y-2,x+4,y-9,w=2)
    d.l('#eaa563',x-4,y-10,x+4,y-10)
    d.l(snow,x-6,y-11,x+2,y-11,w=2)


def logs(d,x,y):
    for u,v in [(0,0),(9,0),(18,0),(4,-7),(13,-7),(9,-14)]:
        k,t = x+u,y+v
        d.p(log,k,t-4,k+12,t-8,k+14,t-3,k+2,t+3)
        d.l(oak,k,t-4,k+12,t-8)
        d.e(ink,k-5,t-5,k+5,t+5)
        d.e('#cf7744',k-4,t-4,k+4,t+4)
        d.e('#ffce80',k-3,t-3,k+3,t+3)
        d.e('#b56841',k-2,t-2,k+2,t+2)
        d.dot('#f5a362',k,t)
    d.l(snow,x+7,y-19,x+20,y-23,w=3)
    d.l(white,x+8,y-20,x+19,y-23)


def sawmill(d,rng,lv):
    if lv>1:
        cabin(d,rng,-32,-11,11,25,11,14,log,red,False)
    if lv==3:
        flag(d,-32,-55,19)
    chimney(d,8,-49)
    cabin(d,rng,-14,-4,18,26,34,21,'#aa5133','#ab3433')
    d.r(ink,-23,-24,-5,-5)
    d.r('#582c30',-21,-22,-7,-5)
    d.r('#f16f28',-20,-20,-9,-6)
    d.r(gold,-18,-18,-11,-6)
    for i in range(11):
        a = i*tau/11
        px,py = -14+9*cos(a),-33+9*sin(a)
        d.l(ink,px,py,px+2*cos(a+.8),py+2*sin(a+.8),w=4)
        d.l('#b9e6ef',px,py,px+2*cos(a+.8),py+2*sin(a+.8),w=2)
    d.e('#58718e',-23,-42,-5,-24)
    d.e('#cbebf7',-22,-41,-6,-26)
    d.e(steel,-20,-39,-8,-27)
    d.e('#163153',-17,-36,-11,-30)
    d.e(gold,-15,-34,-13,-32)
    logs(d,10,-3)
    crate(d,-35,-1)
    d.glow('#ff8129',-13,-8,17,14,114)


def mine(d,rng,lv):
    for x,y,r in [(16,-29,26),(-5,-33,24),(-24,-21,23),(26,-18,20),(-4,-13,28)]:
        pts = [(x+r*rng.uniform(.87,1.14)*cos(i*tau/8),
                y+r*rng.uniform(.8,1.18)*sin(i*tau/8)) for i in range(8)]
        for i,col in enumerate([steel,'#344064','#475f87','#283255','#455581','#6c89b2','#485f8f','#2a335a']):
            d.draw.polygon(d.pts([*pts[i],*pts[(i+1)%8],x-2,y-4]),col)
        d.p(sky,*pts[4],*pts[5],*pts[6],*pts[7],x+4,y-r*.42,x-6,y-r*.2,x-9,y-r*.42)
        d.l(white,*pts[4],*pts[5],*pts[6],*pts[7],w=3)
        d.l(snow,*pts[5],x,y-r*.72,x+11,y-r*.55,w=4)
    flag(d,10,-53,18 if lv==1 else 28)
    for a in range(3):
        c = [ink,log,bark][a]
        d.l(c,-28,-5,-28,-30,-7,-42,14,-30,14,-5,w=9-a*2)
    d.p(ink,-24,-5,-24,-26,-7,-37,10,-26,10,-5)
    d.p('#522c43',-21,-5,-21,-22,-7,-31,7,-22,7,-5)
    d.r('#a94d31',-17,-17,4,-5)
    d.r('#f8842e',-15,-13,1,-5)
    d.l(snow,-33,-31,-7,-45,19,-31,w=4)
    d.l(white,-33,-32,-7,-46,19,-32,w=2)
    d.l('#552f37',-33,-25,19,-25,w=5)
    d.l(oak,-32,-26,18,-26,w=2)
    d.r(ink,-12,-29,-3,-19)
    d.r(gold,-10,-27,-5,-21)
    d.r(fire,-9,-26,-6,-22)
    d.glow('#ff8920',-8,-24,23,20,169)
    for y in range(-7,8,4):
        d.l(steel,-17+y,y,2+y,y,w=3)
    for x in [-15,-1]:
        d.l(ink,x+5,-12,x-9,8,w=3)
        d.l('#b3bdd3',x+5,-12,x-9,8)
    if lv>1:
        for x in [24,36]:
            d.l(ink,x,-20,x,-66,w=5)
            d.l(oak,x,-20,x,-66,w=2)
        for y in (-37,-51,-65):
            d.l(log,24,y+12,36,y,24,y,36,y+12,w=2)
        d.r(steel,20,-68,40,-63)
        d.r(snow,18,-69,41,-67)
        if lv==3:
            window(d,26,-61,7,7)
    for x in [19,32]:
        d.e(ink,x-4,-6,x+4,2)
        d.e(sky,x-2,-4,x+2,0)
    for _ in range(17):
        x,y = rng.randint(16,35),rng.randint(-18,-13)
        d.e(ink,x-4,y-4,x+4,y+3)
        d.l('#6f82a9',x-1,y-3,x+1,y-3)
    d.p(ink,11,-15,41,-15,37,-3,15,-3)
    d.p('#48628d',13,-13,39,-13,36,-5,16,-5)
    d.l('#c4ddf8',12,-15,40,-15,w=2)
    d.l('#e99637',15,-9,37,-9,w=2)


def home(d,rng,lv):
    if lv>1:
        cabin(d,rng,-24,-12,14,26,18,17,bark,red)
    if lv==3:
        flag(d,-27,-59,19)
    chimney(d,13,-46)
    cabin(d,rng,-11,-3,18,25,33,23,'#b44b39','#ba4037')
    d.r(ink,11,-23,27,-4)
    d.r('#9c533e',13,-22,25,-5)
    window(d,16,-19,6,6)
    d.dot(gold,23,-8)
    d.l(ink,9,-23,16,-29,27,-30,32,-25,w=4)
    d.l(snow,9,-24,16,-30,27,-31,32,-26,w=3)
    d.r(log,9,-4,29,-1)
    d.r(steel,7,-1,31,1)
    d.l(white,7,-1,20,-1)
    d.glow('#ffb749',20,-4,17,17,106)
    crate(d,-31,-1)
    if lv==1:
        d.l(ink,-41,-5,-39,-28,w=2)
        d.l(ink,-36,-5,-34,-28,w=2)
        d.l(orange,-41,-24,-39,-29,w=2)
        d.l(orange,-36,-24,-34,-29,w=2)


def pier(d,rng,lv):
    for i in range(4):
        d.r(ink,-40,1+i*3,40,5+i*3)
        d.l(bark,-40,1+i*3,40,1+i*3,w=2)
    for i in range(-34,43,23):
        d.r(ink,i-2,6,i+3,22)
        d.r(bark,i-1,6,i+1,20)
        d.r(snow,i-3,5,i+3,7)
    if lv>1:
        chimney(d,4,-38)
    cabin(d,rng,-14,-4,16,20,27,17,'#296386',steel)
    d.l(ink,13,-12,13,-53,w=3)
    d.l(ink,39,2,39,-40,w=3)
    d.l(ink,12,-49,26,-40,40,-38,w=2)
    if lv==3:
        flag(d,13,-50,20)
    for i in range(3):
        x,y = 21+i*7,-44+3*i
        d.l('#c2dfe5',x,y,x,y+7)
        d.p('#f5ad74',x-2,y+5,x+2,y+6,x,y+9)
        d.e(ink,x-3,y+8,x+3,y+20)
        d.e('#f65542',x-2,y+9,x+2,y+19)
        d.l('#ffcd8b',x+1,y+10,x+1,y+16)
        d.dot(ink,x-1,y+17)
    crate(d,12,1)
    crate(d,-34,-1)
    d.p(ink,2,15,51,13,44,26,12,27)
    d.p('#bc392e',5,17,47,15,41,23,13,25)
    d.l('#ffd073',5,17,47,15,w=2)
    d.l('#eefaff',13,22,44,20)
    d.l(ink,26,5,45,24,w=2)
    d.l(oak,25,4,44,23)
    d.l('#95cceb',11,28,47,27)
    d.l('#b8e4f6',31,30,41,30)
    if lv>=2:
        d.r(ink,15,0,29,14)
        window(d,18,2,7,8)


def lighthouse(d,rng,lv):
    if lv>1:
        cabin(d,rng,18,-9,12,20,17,17,'#ac4130',red)
    chimney(d,-34,-39)
    cabin(d,rng,-29,-5,13,23,16,15,'#ab453b',red)
    # Battered stone plinth and curved painted bands.
    d.p(ink,-26,-10,-21,-29,21,-29,26,-10,20,-4,-20,-4)
    d.p(steel,-24,-11,-20,-30,20,-30,24,-11,18,-7,-19,-7)
    for y in range(-83,-15):
        w = int(11+(y+83)*.139)
        palette = (['#852635','#ad3337','#e44532','#ff7541','#ff9e59']
                   if (-y+6)//17%2==1 else ['#6884ac','#98b6cc','#dde6dd','#fff3c8','#f4e0b7'])
        for j,t in enumerate([-1,-.82,-.6,-.3,.24,.68,.85,1]):
            u = int(w*t)
            d.l(([ink]+palette+[palette[1],ink])[j],u,y,w,y)
    for y in [-70,-50,-32]:
        d.r('#643b40',-3,y-4,4,y+4)
        d.r(ink,-2,y-4,3,y+3)
        d.r('#ff8c23',-1,y-3,2,y+2)
        d.l(fire,0,y-3,0,y+1,w=2)
        d.glow('#ffcd4e',0,y,8,10,89)
    d.r(ink,-9,-24,9,-7)
    d.r('#7e3834',-6,-23,6,-6)
    window(d,-4,-21,8,10)
    for i in range(4):
        width = 8+i*2
        d.r(ink,-width,-8+2*i,width,-6+i*2)
        d.l('#ab7564',-width,-8+2*i,width,-8+2*i)
    d.glow('#ffb753',0,-13,23,20,113)
    d.glow('#ffc256',1,-2,26,7,130)
    # Brass lantern room, railing, domed copper roof and signal pennant.
    flag(d,0,-118,20)
    for i in [-1,1]:
        d.l(ink,12*i,-76,20*i,-86,w=3)
    d.r(ink,-21,-87,21,-82)
    d.r('#33527a',-19,-86,19,-84)
    d.r('#ef963e',-20,-87,20,-86)
    d.r(ink,-13,-109,13,-87)
    d.r(orange,-11,-107,11,-89)
    d.r(gold,-10,-106,10,-91)
    d.r(fire,-7,-105,7,-91)
    d.r('#fffdda',-4,-104,4,-92)
    for i in [-21,-16,-11,11,16,21]:
        d.l(ink,i,-95,i,-87,w=2)
        d.dot(white,i,-95)
    d.l(ink,-21,-94,-12,-94,w=2)
    d.l(ink,12,-94,21,-94,w=2)
    for i in [-1,1]:
        d.l('#bf6525',i*6,-107,i*6,-90,w=1)
    d.r(ink,-17,-112,17,-107)
    d.p(ink,-16,-112,-6,-121,0,-125,7,-121,16,-112)
    d.p('#c4372e',-14,-112,-5,-120,0,-122,5,-120,14,-112)
    d.p('#ff8146',-4,-112,0,-122,6,-112)
    d.l(snow,-16,-112,-6,-121,0,-123,7,-120,16,-112,w=2)
    d.l(white,-4,-121,3,-122,w=2)
    d.l('#fa963d',-14,-108,14,-108)
    if lv>1:
        d.l(gold,-21,-85,21,-85,w=2)
        d.l(gold,-20,-94,21,-94)
        for x in [-21,21]:
            d.e(fire,x-2,-96,x+2,-92)
    if lv==3:
        for x in [-1,1]:
            d.l(ink,x*21,-20,x*19,-78,w=3)
            d.l(gold,x*21,-20,x*19,-78)
            for y in [-75,-62,-49,-36]:
                d.e(orange,x*19-3,y-3,x*19+3,y+3)
                d.e(fire,x*19-2,y-2,x*19+2,y+2)
                d.glow('#ffb000',x*19,y,12,12,150)
    d.glow('#ff9326',0,-98,47,40,104+lv*16)
    d.glow('#fff47e',0,-98,27,23,113)


def buildings():
    for name,paint in [('mill',sawmill),('mine',mine),('home',home),('pier',pier),('light',lighthouse)]:
        for level in range(1,4):
            d = Pad((120,190),(60,150))
            if name!='pier':
                d.e('#729bcc',-45,-7,44,1)
                d.e('#5476a7',-42,-8,35,-2)
            paint(d,Random(12),level)
            d.save(name+str(level))
