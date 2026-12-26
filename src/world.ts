import geography from '../assets/map.json'
import pieces from '../assets/pieces.json'
import {caches, canUpgrade, countdown, finds, names, routes, routeNames, routeArt, sites, tripBlock, visible,
        type Cache, type Route, type Site, type State, type Job} from './game.ts'
import {icon} from './icons.ts'

type Area = 'island'|'world'
type Point = {x:number,y:number}
type Camera = Point & {zoom:number}
type Location = Site|Route|Cache|'base'
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const snow = Array.from({length:220},()=>({x:Math.random(),y:Math.random(),v:Math.random()}))
const slots:Record<Location,number[]>={...geography.island,...geography.caches,...geography.world,base:[0,0,168]}
const radius=geography.radius

export function model(id:string) {
  const i=pieces.indexOf(id)
  return `<span class="model" style="background-position:${(i%6)*20}% ${Math.floor(i/6)*25}%"></span>`
}

export function createMap(read:()=>State, open:(panel:string)=>void) {
  const land=document.querySelector<HTMLElement>('#land')!
  const canvas=document.querySelector<HTMLCanvasElement>('#scene')!
  const ctx=canvas.getContext('2d',{alpha:false})!
  const markers=document.querySelector<HTMLElement>('#locations')!
  land.dataset.area='island'
  const texture=(file:string)=>{
    const image=new Image()
    image.src=`assets/${file}.webp`
    image.onload=()=>{dirty=true}
    return image
  }
  const backgrounds={island:texture('shore'),world:texture('ocean')}
  const atlas=texture('pieces')
  const cams:Record<Area,Camera>={island:{x:0,y:0,zoom:1},world:{x:0,y:0,zoom:1}}
  let area:Area='island',cam=cams.island,dirty=true
  let w=0,h=0,ox=0,oy=0,dpr=1,min=0,max=0
  let previous=0,raf=0,anim='',since=0
  let slide: {from:Point,to:Point,start:number}|null=null
  let velocity={x:0,y:0}
  const fingers=new Map<number,Point>()
  let tap:{start:Point,button:HTMLButtonElement|null}|null=null,lastTouch=0
  const buttons=new Map<Location,HTMLButtonElement>()
  const progress=(j:Job<string>)=>clamp((Date.now()-j.start)/(j.end-j.start),0,1)
  const origin=(region:Area)=>region==='island'?clamp(Math.min(w/375,h/677),.68,1.77):clamp(Math.min(w/660,h/1010),.48,1.14)
  const sx=(x:number)=>ox+(x-cam.x)*cam.zoom
  const sy=(y:number)=>oy+(y-cam.y)*cam.zoom
  function limits(){
    min=Math.max(Math.max(w,h)/(radius*2),area==='world'?.37:.56)
    max=Math.max(min,origin(area)*2.65)
    cam.zoom=clamp(cam.zoom,min,max)
    cam.x=clamp(cam.x,-radius+ox/cam.zoom,radius-(w-ox)/cam.zoom)
    cam.y=clamp(cam.y,-radius+oy/cam.zoom,radius-(h-oy)/cam.zoom)
    dirty=true
  }
  function resize(){
    const rect=land.getBoundingClientRect()
    const previousSize:Record<Area,number>={island:origin('island'),world:origin('world')}
    const initial=!w
    w=rect.width;h=rect.height
    ox=w/2
    const availableTop=document.querySelector('header')!.getBoundingClientRect().bottom
    const availableEnd=document.querySelector('footer')!.getBoundingClientRect().top
    oy=(availableTop+availableEnd)/2-6
    dpr=Math.min(devicePixelRatio,2,Math.sqrt(4_000_000/(w*h)))
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    for (const zone of ['world','island'] as const) {
      cams[zone].zoom=origin(zone)*(initial?1:cams[zone].zoom/previousSize[zone])
    }
    limits()
  }
  function zoom(x:number,y:number,change:number,dx=0,dy=0){
    const before=cam.zoom
    cam.zoom=clamp(before*change,min,max)
    cam.x+=(x-ox)/before-(x+dx-ox)/cam.zoom
    cam.y+=(y-oy)/before-(y+dy-oy)/cam.zoom
    limits()
  }
  function stop(){
    velocity={x:0,y:0};slide=null
  }
  function pointAt(target:Location,reset=false,midway=false){
    stop()
    if(reset)cam.zoom=origin(area)
    let [x,y]=slots[target]
    if(midway){
      cam.zoom=Math.min(origin(area),(w-100)/Math.abs(x),(h*.63-60)/Math.abs(y))
      x/=2;y/=2
    }
    if(reduce.matches){cam.x=x;cam.y=y}
    else slide={from:{x:cam.x,y:cam.y},to:{x,y},start:performance.now()}
    limits()
  }
  function jump(next:Area,focus?:Location,midway=false) {
    fingers.clear();tap=null;stop()
    area=next;cam=cams[next];limits()
    if(focus)pointAt(focus,false,midway)
    land.dataset.area=next
  }
  function pointer(e:PointerEvent){return {x:e.clientX,y:e.clientY}}
  land.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    stop()
    const point=pointer(e)
    tap=fingers.size?null:{start:point,button:(e.target as Element).closest('button')}
    fingers.set(e.pointerId,point)
    lastTouch=e.timeStamp
    land.setPointerCapture(e.pointerId)
  })
  land.addEventListener('pointermove',e=>{
    const from=fingers.get(e.pointerId)
    if(!from)return
    const to=pointer(e)
    if(tap&&distance(tap.start,to)<6)return
    tap=null
    fingers.set(e.pointerId,to)
    const dx=to.x-from.x,dy=to.y-from.y
    if(fingers.size>1){
      const other=[...fingers.entries()].find(([id])=>id!==e.pointerId)![1]
      const base=distance(other,from)
      if(base>=10)zoom((from.x+other.x)/2,(from.y+other.y)/2,distance(other,to)/base,dx/2,dy/2)
      stop()
    }else{
      const dt=Math.max(8,e.timeStamp-lastTouch)
      velocity={x:clamp(dx/dt,-2,2),y:clamp(dy/dt,-2,2)}
      cam.x-=dx/cam.zoom;cam.y-=dy/cam.zoom
      limits()
    }
    lastTouch=e.timeStamp
  })
  land.addEventListener('pointerup',e=>{
    if(!fingers.delete(e.pointerId))return
    if(tap?.button && distance(pointer(e),tap.start)<6){
      const id=tap.button.dataset.id!
      open(id)
    }
    if(reduce.matches||e.timeStamp-lastTouch>75)stop()
    tap=null
  })
  function cancel(e:PointerEvent){if(fingers.delete(e.pointerId)){tap=null;stop()}}
  land.addEventListener('pointercancel',cancel)
  land.addEventListener('lostpointercapture',cancel)
  land.addEventListener('click',e=>{
    const id=(e.target as Element).closest('button')?.dataset.id
    if (e.detail===0 && id) open(id)
  })
  land.addEventListener('wheel',e=>{
    e.preventDefault();stop()
    zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015))
  },{passive:false})
  for(const name of ['gesturestart','gesturechange','gestureend','contextmenu'])
    land.addEventListener(name,e=>e.preventDefault())
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return
    const dir=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[e.key]
    if(dir){
      stop();cam.x+=dir[0]*64/cam.zoom;cam.y+=dir[1]*64/cam.zoom;limits()
    }else if(e.key==='+'||e.key==='-'||e.key==='=')zoom(ox,oy,e.key==='-'?.83:1.2)
    else if(e.key==='Home')pointAt(area==='island'?'light':'base',true)
  })

  function sync(effect=''){
    const s=read()
    if(effect&&!reduce.matches){anim=effect;since=performance.now()}
    const list:Location[]=area==='island'?[...sites.filter(k=>visible(s,k)),...caches.filter(k=>!s.found.includes(k))]:['base',...routes]
    buttons.clear()
    markers.replaceChildren()
    for (const id of list) {
      const b=document.createElement('button')
      b.dataset.id=id
      b.className='spot'
      let html=''
      if(area==='world'){
        const r=id as Route
        const label=id==='base'?'Мыс Зори':routeNames[r]
        const lock=id!=='base'&&!!tripBlock(s,r)
        const target=s.sail?.target===r
        b.setAttribute('aria-label',label)
        html=`<span class="map-label ${lock?'blocked':''} ${id==='base'?'base':''}">${label}</span>`
        if(target)html+=timer(s.sail!)
      }else if(caches.some(k=>k===id)){
        b.classList.add('treasure')
        b.setAttribute('aria-label',`Тайник: ${finds[id as Cache].name}`)
        html=`<span>${icon('bag')}</span>`
      }else{
        const k=id as Site,lv=s.levels[k]
        b.setAttribute('aria-label',`${names[k]}, ${lv?'уровень '+lv:'строительство'}`)
        if(s.build?.target===k)html=`<span class="builder">${icon('hammer')}</span>`+timer(s.build)
        else if(!lv) html=`<span class="available">+</span><span class="map-label">${names[k]}</span>`
        else if(k==='light'&&canUpgrade(s,k))html='<span class="rise">❯</span>'
        else if(lv>1)html=`<span class="tier">${lv}</span>`
      }
      b.innerHTML=html
      buttons.set(id,b)
      markers.append(b)
    }
    dirty=true
  }
  function timer(job:Job<string>){
    return `<span class="timer"><i></i><b>${countdown(job)}</b></span>`
  }
  function moveMarkers(){
    for(const [id,b] of buttons){
      const [x,y,size]=slots[id]
      const a=sx(x),v=sy(y),r=size*cam.zoom
      const width=Math.max(48,r*.62),height=Math.max(46,r*(id==='light'?.74:.59))
      b.hidden = a < -width||v < -height||a>w+width||v>h+height
      if(b.hidden)continue
      b.style.width=`${width}px`;b.style.height=`${height}px`
      b.style.transform=`translate3d(${Math.round(a-width/2)}px,${Math.round(v+r*.16-height)}px,0)`
    }
    land.dataset.center=`${Math.round(cam.x)},${Math.round(cam.y)}`
    land.dataset.zoom=cam.zoom.toFixed(2)
  }
  function stamp(name:string,x:number,y:number,w:number,shadow=true){
    const i=pieces.indexOf(name)
    if(i<0||!atlas.naturalWidth)return
    if(shadow) {
      ctx.save()
      ctx.translate(x+w*.045,y);ctx.scale(1,.51)
      const g=ctx.createRadialGradient(0,0,w*.13,0,0,w*.46)
      g.addColorStop(0,'rgba(20,37,77,.8)');g.addColorStop(1,'rgba(20,44,86,0)')
      ctx.fillStyle=g;ctx.fillRect(-w/2,-w/2,w,w)
      ctx.restore()
    }
    ctx.drawImage(atlas,i%6*384,Math.floor(i/6)*384,384,384,x-w*.5,y-w*.69,w,w)
  }
  function aura(x:number,y:number,r:number,col:string){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,'rgba(255,157,31,0)')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  function scaffold(x:number,y:number,size:number){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(size/160,size/160)
    ctx.lineCap='round'
    function beam(x1:number,y1:number,x2:number,y2:number){
      for (const [width,color] of [[4,'#382b2b'],[2,'#b78353']] as const){
        ctx.strokeStyle=color;ctx.lineWidth=width
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
      }
    }
    for (const sign of [-1,1]){
      for (let i=0;i<3;i++){
        const x1=sign*(6+i*16),x2=x1+16*sign,y1=31-i*11
        beam(x1,y1,x1,y1-51)
        beam(x1,y1-19,x2,y1-30)
        beam(x1,y1-44,x2,y1-55)
        beam(x1,y1-3,x2,y1-51)
      }
      beam(sign*54,-2,sign*54,-53)
    }
    ctx.restore()
  }
  function island(s:State, t:number,elapsed:number) {
    const level=s.levels.light
    const spotY=-53-5*level
    ctx.save()
    ctx.translate(0,spotY)
    ctx.rotate(.17*Math.sin(t*.73)-.17)
    const beam=ctx.createLinearGradient(0,0,214,0)
    beam.addColorStop(0,'rgba(255,227,144,.55)')
    beam.addColorStop(1,'rgba(255,224,112,0)')
    ctx.fillStyle=beam
    ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(220,-59);ctx.lineTo(220,43);ctx.lineTo(0,6);ctx.fill()
    ctx.restore()
    const actors:Array<{y:number,paint:()=>void}>=[]
    for (const id of sites){
      if(!visible(s,id)) continue
      const [x,y,width]=slots[id]
      actors.push({y,paint(){
        const lv=s.levels[id]
        const ready=lv>0
        const goal=id==='light'?'light'+lv:id
        const size=width*(1+.035*Math.max(0,lv-1))
        const pop=anim===id && elapsed<520 ? Math.sin(Math.PI*elapsed/520)*.13:0
        stamp(ready?goal:'plot',x,y,size*(1+pop))
        if(id==='light'){
          ctx.globalCompositeOperation='screen'
          aura(x,y+spotY,52+lv*7,`rgba(255,166,43,${.68+.12*Math.sin(t*3)})`)
          ctx.globalCompositeOperation='source-over'
        }
        else if(ready&&id!=='mine') {
          aura(x-10,y-9,24,'rgba(255,158,30,.46)')
          for(let j=0;j<5;j++) {
            const u=(t*.44+j/5)%1
            ctx.fillStyle=`rgba(248,250,255,${.38*(1-u)})`
            ctx.beginPath();ctx.arc(x+size*.1-17*u+Math.sin(u*11)*4,y-size*.34-36*u,2+6*u,0,Math.PI*2);ctx.fill()
          }
        }
        if(id!=='light'&&lv>1)stamp('logs',x+size*.24,y+18,51)
        if(id!=='light'&&lv===3)stamp('lantern',x-31,y+23,77)
        if(s.build?.target===id)scaffold(x,y,size)
      }})
    }
    for(let i=0;i<Math.min(6,s.people);i++){
      const a=slots[(['mine','home','mill','pier','home','mill'] as const)[i]]
      const b=slots[(['home','light','mine','light','pier','light'] as const)[i]]
      const f=.5+.4*Math.sin(t*.39+i*5)
      const x=a[0]+(b[0]-a[0])*f-5,y=a[1]+(b[1]-a[1])*f+29
      actors.push({y,paint(){stamp('scout',x,y+Math.sin(t*7+i)*1.3,36)}})
    }
    actors.sort((a,b)=>a.y-b.y).forEach(obj=>obj.paint())
  }
  function ocean(s:State,t:number) {
    for (const id of routes) {
      const [x,y,size]=slots[id]
      const active=s.sail?.target===id
      ctx.beginPath()
      ctx.moveTo(0,0);ctx.lineTo(x,y)
      ctx.lineWidth=active?5:2.5
      ctx.setLineDash([6,8])
      ctx.lineDashOffset=active?-t*23:0
      ctx.strokeStyle=active?'#ffe787':tripBlock(s,id)?'#37608f8c':'#f6fbffee'
      ctx.stroke();ctx.setLineDash([])
      ctx.beginPath();ctx.ellipse(x,y+2,59,32,0,0,Math.PI*2)
      ctx.lineWidth=3
      ctx.strokeStyle=active?'#ffe06b':'#ffffffae'
      ctx.stroke()
      stamp(routeArt[id],x,y,size)
    }
    stamp('light'+s.levels.light,0,0,slots.base[2])
    aura(0,-53,48,'rgba(255,173,35,.64)')
    if(s.sail){
      const f=1-Math.abs(2*progress(s.sail)-1)
      const [x,y]=slots[s.sail.target]
      stamp('boat',x*f,y*f+3*Math.sin(t*3),114)
    }
  }
  function draw(now:number) {
    const s=read(),t=reduce.matches?0:now/1000
    const bg=backgrounds[area]
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.fillStyle='#618dc0';ctx.fillRect(0,0,w,h)
    ctx.save()
    ctx.translate(sx(0),sy(0));ctx.scale(cam.zoom,cam.zoom)
    if(bg.naturalWidth)ctx.drawImage(bg,-radius,-radius,2*radius,2*radius)
    if(area==='island')island(s,t,now-since)
    else ocean(s,t)
    ctx.restore()
    const wind=s.day>4?s.day-3:1
    ctx.fillStyle=`rgba(31,60,158,${.16+(wind-1)*.056})`
    ctx.fillRect(0,0,w,h)
    if(s.day===2||s.day===5){
      const dusk=ctx.createLinearGradient(0,0,w,h)
      dusk.addColorStop(0,'rgba(239,126,119,.24)')
      dusk.addColorStop(1,'rgba(160,94,159,.14)')
      ctx.fillStyle=dusk;ctx.fillRect(0,0,w,h)
    }
    for(let i=0;i<Math.min(snow.length,Math.floor(w*.13+wind*18));i++){
      const flake=snow[i]
      const x=(flake.x*w+Math.sin(t+flake.y*34)*7+t*wind*15)%w
      const y=(flake.y*h+t*(13+flake.v*37)*wind)%h
      ctx.fillStyle=`rgba(255,255,255,${.31+.53*flake.v})`
      ctx.beginPath();ctx.arc(x,y,flake.v*1.52+.42,0,Math.PI*2);ctx.fill()
    }
    const job=area==='world'?s.sail:s.build
    if(job){
      const time=markers.querySelector<HTMLElement>('.timer')
      if(time){
        time.querySelector('b')!.textContent=countdown(job)
        time.querySelector('i')!.style.width=progress(job)*100+'%'
      }
    }
  }
  function frame(now:number) {
    const dt=Math.min(40,now-previous)
    if(slide){
      const f=clamp((now-slide.start)/360,0,1)
      cam.x=slide.to.x+(slide.from.x-slide.to.x)*(1-f)**3
      cam.y=slide.to.y+(slide.from.y-slide.to.y)*(1-f)**3
      if(f>=1)slide=null
      limits()
    }else if(fingers.size===0 && Math.hypot(velocity.x,velocity.y)>.025){
      cam.x-=velocity.x*dt/cam.zoom;cam.y-=velocity.y*dt/cam.zoom
      velocity.x*=Math.exp(-dt/136);velocity.y*=Math.exp(-dt/136)
      limits()
    }
    if(dirty||now-previous>=(reduce.matches?240:33)){
      if(dirty)moveMarkers()
      if(!document.querySelector('dialog[open]') || dirty) draw(now)
      previous=now;dirty=false
    }
    if(!document.hidden)raf=requestAnimationFrame(frame)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(land);observer.observe(document.querySelector('footer')!)
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);fingers.clear();tap=null;stop()
    if(!document.hidden)raf=requestAnimationFrame(frame)
  })
  resize();sync();raf=requestAnimationFrame(frame)
  return {sync,jump,center:()=>pointAt(area==='island'?'light':'base',true),get area(){return area}}
}
