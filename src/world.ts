import layouts from '../assets/layouts.json'
import { names, sites, type State, type Site } from './game.ts'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const snow = Array.from({length:400},(_,i)=>({
  x: Math.random(), y:Math.random(), speed: 10+Math.random()*21, size:i%9===0?2:1
}))

function sprite(name:string) {
  const img = new Image()
  img.src = `assets/${name}.png`
  return img
}

export function world(read:()=>State) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const ctx = canvas.getContext('2d',{alpha:false})!
  const layer = document.querySelector<HTMLElement>('#locations')!
  const images = new Map<string,HTMLImageElement>()
  for (const id of sites)
    for (const lv of [1,2,3]) images.set(id+lv,sprite(id+lv))
  for (const l of layouts) images.set(l.id,sprite(l.id))

  let layout = layouts[0], w = 300, last = 0, request = 0
  let animation = '', started = -10000
  const buttons = new Map<Site,HTMLButtonElement>()
  for(const id of sites) {
    const b = document.createElement('button')
    b.className = 'spot'
    b.dataset.open = id
    layer.append(b)
    buttons.set(id,b)
  }
  function resize() {
    const rect = layer.getBoundingClientRect()
    w = 2*Math.round(Math.max(286,Math.min(1600,rect.width/rect.height*600))/2)
    layout = layouts[w<405 ? 0 : w<680 ? 1 : 2]
    canvas.width = w
    canvas.height = 600
    ctx.imageSmoothingEnabled = false
    for (const [id,b] of buttons) {
      const [x,y] = layout[id]
      b.style.left = `${50+x*100/w}%`
      b.style.top = `${(y+6)*100/600}%`
      b.style.width = `${90*layout.zoom*100/w}%`
      b.style.setProperty('--hit', `${(id==='light'?123:62)*layout.zoom*rect.height/600}px`)
    }
    draw(performance.now())
  }

  function walker(x:number,y:number,t:number,coat:string) {
    x=Math.round(x); y=Math.round(y)
    const k = layout.zoom
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(k,k)
    const step = Math.round(Math.sin(t*7))
    function box(c:string,x:number,y:number,width:number,h:number) {
      ctx.fillStyle=c
      ctx.fillRect(x,y,width,h)
    }
    box('#6287b7',-4,0,9,2)
    box('#142744',-3,-4,2,4+step)
    box('#142744',1,-4,2,4-step)
    box('#162241',-4,-10,8,7)
    box(coat,-3,-9,6,5)
    box('#ffd868',0,-8,1,3)
    box('#172947',-3,-14,6,6)
    box('#ffb575',-2,-12,4,3)
    box('#3a283c',0,-12,1,1)
    box(coat,-3,-15,6,3)
    box('#fff3bc',-3,-13,6,1)
    box('#fff3bc',-1,-16,2,2)
    ctx.restore()
  }

  function draw(now:number) {
    const bg = images.get(layout.id)!
    if (!bg.naturalWidth) return
    const s = read(), k = layout.zoom, m = w/2
    const t = reduced.matches?0:now/1000
    const elapsed = now-started
    ctx.drawImage(bg,(w-layout.width)/2,0)
    const lx = m, ly = layout.light[1]-98*k
    // Swing two cones out from the lantern. Their width tracks the lens upgrade.
    for (const sign of [-1,1]) {
      const length = Math.min(m*1.25,250*k)*(1+(s.levels.light-1)*.28)
      const g = ctx.createLinearGradient(lx,ly,lx+sign*length,ly)
      g.addColorStop(0,'rgba(255,244,142,.88)')
      g.addColorStop(1,'rgba(255,244,167,0)')
      ctx.fillStyle=g
      const angle = -.27+sign*Math.sin(t*.58)*.1
      ctx.beginPath()
      ctx.moveTo(lx,ly-3)
      ctx.lineTo(lx+sign*length,ly+length*(angle-.14))
      ctx.lineTo(lx+sign*length,ly+length*(angle+.14))
      ctx.lineTo(lx,ly+4)
      ctx.fill()
    }
    function building(site:Site) {
      const [x,y] = layout[site]
      const img = images.get(site+s.levels[site])!
      const z = k*(animation===site && elapsed<460 ? 1+Math.sin(elapsed*.00683)*.11:1)
      if (img.naturalWidth) ctx.drawImage(img,Math.round(m+x-60*z),Math.round(y-150*z),Math.round(120*z),Math.round(190*z))
    }
    building('mill')
    building('mine')
    building('light')
    for(let i=0;i<Math.min(s.people,4);i++){
      const a = i<2?layout.light:layout[i===2?'mill':'mine']
      const b = layout[i%2?'pier':'home']
      const progress = .49+.22*Math.sin(t*.36+i*2.7+.3)
      const dx = (b[0]-a[0])*progress
      walker(m+a[0]+dx, a[1]+(b[1]-a[1])*progress+(i<2?18:1),t+i,
        ['#fa6626','#2c75c1','#e6a233','#d03437'][i])
    }
    building('home')
    building('pier')
    for(const [id,x,y] of [['mill',11,-67],['home',16,-64],['light',-31,-57]] as const) {
      for(let j=0;j<7;j++){
        const f = (t*.35 + j/7)%1
        ctx.fillStyle=`rgba(222,239,255,${.48*(1-f)})`
        const r = Math.round((3+4*f)*k)
        const u = Math.round(m+layout[id][0]+(x-14*f+2*Math.sin(f*12))*k-r/2)
        const v = Math.round(layout[id][1]+(y-38*f)*k)
        ctx.fillRect(u,v,r,r)
      }
    }
    const glow = ctx.createRadialGradient(m,ly,0,m,ly,48*k)
    glow.addColorStop(0,`rgba(255,251,165,${.72+Math.sin(t*3)*.17})`)
    glow.addColorStop(.32,'rgba(255,192,50,.28)')
    glow.addColorStop(1,'rgba(255,153,19,0)')
    ctx.fillStyle=glow
    ctx.fillRect(m-50*k,ly-50*k,100*k,100*k)

    for(let i=0;i<44;i++) {
      ctx.fillStyle=`rgba(255,223,131,${.35*(.55+.45*Math.sin(i+t*2))})`
      ctx.fillRect(m+Math.round(Math.sin(i*12.3)*20),layout.pier[1]+39+2*i,4+i%6,1)
    }
    if (s.day>4) {
      ctx.fillStyle=`rgba(32,42,99,${(s.day-4)*.063})`
      ctx.fillRect(0,0,w,600)
    }
    const wind = s.day<5?1:s.day-3
    for(const flake of snow.slice(0,Math.floor(w*(.14+.057*wind)))) {
      const y = (flake.y*600 + t*flake.speed*wind)%600
      const x = (w*flake.x+Math.sin(t+flake.speed)*6+wind*wind*t*6)%w
      ctx.fillStyle = `rgba(246,253,255,${flake.size===1?.71:.8})`
      ctx.fillRect(Math.round(x),Math.round(y),flake.size,flake.size)
    }
    if (animation==='night' && elapsed<1300) {
      ctx.fillStyle=`rgba(8,16,58,${.75*Math.sin(elapsed*Math.PI/1300)})`
      ctx.fillRect(0,0,w,600)
    }
  }
  function frame(now:number) {
    if (now-last>1000/30) {
      draw(now)
      last=now
    }
    if (!reduced.matches && !document.hidden) request=requestAnimationFrame(frame)
  }
  function resume() {
    cancelAnimationFrame(request)
    draw(performance.now())
    if (!document.hidden && !reduced.matches) request=requestAnimationFrame(frame)
  }
  new ResizeObserver(resize).observe(layer)
  document.addEventListener('visibilitychange',resume)
  reduced.addEventListener('change',resume)
  for (const im of images.values()) im.addEventListener('load',()=>draw(performance.now()))
  resize()
  resume()
  return (effect='') => {
    for (const [id,b] of buttons) {
      const level = read().levels[id]
      b.innerHTML=`<span>${names[id]}<b>${level}</b></span>`
      b.ariaLabel=`${names[id]}, уровень ${level}`
    }
    if (effect && !reduced.matches) {
      animation=effect
      started=performance.now()
    }
    draw(performance.now())
  }
}
