export const works = ['mill', 'mine', 'pier'] as const
export const core = ['light', 'home', ...works] as const
export const annexes = ['store','forge','clinic','radio'] as const
export const sites = [...core,...annexes] as const
export const resources = ['wood', 'coal', 'fish'] as const
export const routes = ['lens', 'grove', 'depot', 'camp','shoal','wreck','summit','harbor'] as const
export const heroes = ['marin','bryn','lars'] as const
export const caches = ['watch','hangar','tent','sloop'] as const
export type Cache = typeof caches[number]
export type Hero = typeof heroes[number]
export type Annex = typeof annexes[number]
export type Work = typeof works[number]
export type Site = typeof sites[number]
export type Resource = typeof resources[number]
export type Supplies = Record<Resource, number>
export type Route = typeof routes[number]
export const weather = [
  { temp: -12, fuel: 4, name: 'Ясная ночь' },
  { temp: -15, fuel: 5, name: 'Иней' },
  { temp: -18, fuel: 6, name: 'Снегопад' },
  { temp: -21, fuel: 7, name: 'Северный ветер' },
  { temp: -26, fuel: 9, name: 'Позёмка' },
  { temp: -32, fuel: 11, name: 'Метель' },
  { temp: -40, fuel: 14, name: 'Полярная буря' },
]
export const beaconCost = 5
export const lastDay = weather.length
export const upgrades: Record<Site, [number, number][]> = {
  light: [[10, 4], [22, 7]],
  home: [[10, 0], [16, 1]],
  mill: [[7, 0], [12, 1]],
  mine: [[8, 0], [14, 1]],
  pier: [[7, 0], [12, 1]],
  store: [[4,0],[6,1],[9,2]], forge:[[6,1],[8,2],[10,2]],
  clinic:[[5,1],[7,2],[9,2]], radio:[[4,1],[5,1],[6,2]]
}
export const yieldOf: Record<Work, Resource> = { mill:'wood', mine:'coal', pier:'fish' }
export const names: Record<Site, string> = {
  light: 'Маяк', mill:'Лесопилка', mine:'Шахта', home:'Жильё', pier:'Причал',
  store:'Склад', forge:'Мастерская', clinic:'Лазарет', radio:'Радиостанция'
}
export const routeNames: Record<Route,string> = {
  lens:'Старый створ', grove:'Сосновый бор', depot:'Угольный склад', camp:'Лагерь на льду',
  shoal:'Рыбная отмель',wreck:'Затонувший груз',summit:'Снежный перевал',harbor:'Дальний порт'
}
export const gate:Record<Site,number>={light:1,home:1,mill:1,mine:1,pier:1,store:1,forge:2,clinic:2,radio:3}
export const visible = (s:State,id:Site) => s.levels.light>=gate[id]
export const isAnnex = (id:Site):id is Annex=>annexes.some(a=>a===id)
export const isWork = (id:Site):id is Work=>works.some(a=>a===id)
export const captains:Record<Hero,[string,string]> = {
  marin:['Марин','Каждая вылазка требует на 1 рыбу меньше.'],
  bryn:['Брин','Лесопилка приносит ещё 2 бревна в день, если занята.'],
  lars:['Ларс','Расход на обогрев снижается на 1 уголь.']
}
export const tradeItems = {
  wood: {pay:'fish',price:3,qty:4},
  fish: {pay:'wood',price:4,qty:2},
  coal: {pay:'wood',price:4,qty:3}
} as const
export const finds:Record<Cache,{name:string;hint:string;model:string;stock:Partial<Supplies>}>={
  watch:{name:'Северная вышка',hint:'За скалами к северу от шахты',model:'tower',stock:{coal:3,wood:3}},
  hangar:{name:'Старый склад',hint:'По дороге на запад от лесопилки',model:'depot',stock:{wood:7}},
  tent:{name:'Палатка геолога',hint:'На северо-восточной тропе за жильём',model:'camp',stock:{coal:5}},
  sloop:{name:'Вмёрзший катер',hint:'К юго-западу от причала за костром',model:'boat',stock:{fish:6}}
}
export const loot:Record<Route,Partial<Supplies>>={
  grove:{wood:9}, depot:{coal:7}, lens:{}, camp:{}, shoal:{fish:9},
  wreck:{wood:8,coal:5}, summit:{coal:12}, harbor:{wood:12,fish:6}
}
export const travelTime:Record<Route,number>={grove:7,lens:9,depot:7,camp:8,shoal:10,wreck:13,summit:14,harbor:15}
export const routeArt:Record<Route,string>={grove:'grove',depot:'depot',camp:'camp',lens:'lens',shoal:'boat',wreck:'sled',summit:'ore',harbor:'pier'}
export interface Job<T> {target:T;start:number;end:number}
export function countdown(job:Job<string>, now=Date.now()) {
  const left = Math.max(0,Math.ceil((job.end-now)/1000))
  return `${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`
}

export type Outcome = 'playing' | 'rescued' | 'abandoned' | 'dark'
export interface State {
  day: number
  stock: Supplies
  levels: Record<Site, number>
  jobs: Record<Work, number>
  people: number
  lens: boolean
  rescuedCamp: boolean
  trips: Route[]
  found:Cache[]
  build: Job<Site> | null
  sail: Job<Route> | null
  hero: Hero
  gift:boolean
  boosts:number
  outcome: Outcome
  log: string[]
}

export function newGame(): State {
  return {
    day:1, stock:{wood:18, coal:12, fish:10}, people:6,
    levels:{ light:1, mill:1, mine:1, home:1, pier:1,store:0,forge:0,clinic:0,radio:0 }, jobs:{ mill:2, mine:2, pier:2 },
    lens:false, rescuedCamp:false, trips:[],found:[],build:null,sail:null,hero:'marin',gift:false,boosts:1,outcome:'playing',
    log:['День 1. Радио ожило. Через семь ночей ледокол войдёт в пролив. Только наш маяк может вывести его из ледяных полей.']
  }
}

export const free = (s:State) => s.people - works.reduce((n,k) => n+s.jobs[k],0)
export const housing = (s:State) => 4 + 2*s.levels.home
export const slots = (level:number) => level+2
export const rate = (work:Work, level:number) => level+(work==='pier'?2:1)
export const output = (s:State, work:Work) => s.jobs[work]*rate(work,s.levels[work])+
  (s.hero==='bryn'&& work==='mill'&&s.jobs.mill>0 ? 2:0)
export const heating = (s:State, day=s.day) => Math.max(1,weather[day-1].fuel-2*(s.levels.home-1)-(s.hero==='lars'?1:0))
export const tripCost = (s:State,r:Route) => Math.max(1,({lens:5,camp:3,grove:4,depot:4,shoal:2,wreck:6,summit:6,harbor:6})[r]-(s.hero==='marin'?1:0))
export const tripLimit = (s:State) => s.levels.radio ? 2 : 1
export const cost = (s:State, id:Site) => upgrades[id][s.levels[id]-(isAnnex(id)?0:1)] as [number,number] | undefined
export const buildTime = (s:State,id:Site) => 4+s.levels[id]*2+(id==='light'?2:0)
export const power = (s:State)=>s.people*230+sites.reduce((sum,id)=>sum+s.levels[id]*(id==='light'?750:280),0)
export const giftAmount = (s:State) => ({wood:3+s.levels.store*2,coal:2+s.levels.store,fish:2+s.levels.store})

export function canUpgrade(s:State, id:Site) {
  const c = cost(s,id)
  return visible(s,id) && !s.build && !!c && s.stock.wood>=c[0] && s.stock.coal>=c[1] &&
         (id!=='light' || s.levels.light!==2 || s.lens)
}

export function tripBlock(s:State, r:Route): string | null {
  if (s.sail) return 'Отряд в пути'
  if (s.trips.length>=tripLimit(s)) return 'Все вылазки на сегодня завершены'
  if (s.trips.includes(r)) return 'Здесь уже были сегодня'
  if (r==='lens') {
    if (s.lens) return 'Линза найдена'
    if (s.levels.light < 2) return 'Нужен маяк 2-го уровня'
  }
  if (r==='camp') {
    if (s.rescuedCamp) return 'Лагерь пуст'
    if (housing(s)-s.people<2) return 'Нужно 2 свободных места в жилье'
  }
  if (r==='wreck' && s.levels.light<2) return 'Нужен маяк 2-го уровня'
  if (r==='summit' && !s.levels.forge) return 'Постройте мастерскую'
  if (r==='harbor' && !s.levels.radio) return 'Постройте радиостанцию'
  if (s.stock.fish<tripCost(s,r)) return 'Мало рыбы для пути'
  return null
}

/** Project the whole night without mutating state. Both the UI and the turn use this ledger. */
export function forecast(s:State) {
  const income = {wood: output(s,'mill')+2*s.levels.forge, coal: output(s,'mine'), fish: output(s,'pier')}
  const heat = heating(s)
  const coal = s.stock.coal+income.coal-heat
  const fish = s.stock.fish+income.fish-s.people
  const wood = s.stock.wood+income.wood
  const logs = Math.min(Math.floor(wood/2), Math.max(0,-coal)) * 2
  const hungry = Math.max(0,-fish)
  const cold = Math.max(0, -coal-logs/2)
  const saved = Math.min(s.levels.clinic,hungry+cold)
  const lost = Math.min(s.people,hungry+cold-saved)
  const final = s.day===lastDay
  const signal = final && s.levels.light===3 && coal>=beaconCost && lost<s.people
  const stock = { wood: wood-logs, coal: Math.max(0,coal)-(signal?beaconCost:0), fish:Math.max(0,fish) }
  return {income,heat,logs,hungry,cold,lost,saved,final,signal,stock,coalForBeacon:Math.max(0,coal)}
}

export type Action =
  | {type:'assign',work:Work, amount:1|-1}
  | {type:'build',site:Site}
  | {type:'trip',route:Route}
  | {type:'boost',queue:'build'|'sail'}
  | {type:'gift'}
  | {type:'trade',resource:Resource}
  | {type:'search',cache:Cache}
  | {type:'hero',hero:Hero}
  | {type:'night'}

export function receive(s:Supplies,goods:Partial<Supplies>):Supplies {
  return {wood:s.wood+(goods.wood??0),coal:s.coal+(goods.coal??0),fish:s.fish+(goods.fish??0)}
}

// Orders are paid for on dispatch. Settlement is idempotent on reload and foregrounding.
export function settle(s:State, now=Date.now()):State {
  if(s.build && now>=s.build.end) {
    const id=s.build.target, lv=s.levels[id]+1
    s={...s,build:null,levels:{...s.levels,[id]:lv},log:[`День ${s.day}. ${names[id]}: уровень ${lv}.`,...s.log]}
  }
  if(s.sail && now>=s.sail.end) {
    const r=s.sail.target
    const info={grove:'9 брёвен',depot:'7 ед. угля',lens:'линза маяка',camp:'2 новых жителя',
      shoal:'9 рыб',wreck:'8 брёвен и 5 ед. угля',summit:'12 ед. угля',harbor:'12 брёвен и 6 рыб'}
    s={...s,sail:null,trips:[...s.trips,r],stock:receive(s.stock,loot[r]),lens:s.lens||r==='lens',
      rescuedCamp:s.rescuedCamp||r==='camp',people:s.people+(r==='camp'?2:0),
      log:[`День ${s.day}. ${routeNames[r]}: ${info[r]}.`,...s.log]}
  }
  return s
}

export function play(s:State, a:Action, now=Date.now()): State {
  if (s.outcome!=='playing') return s
  const note = (line:string) => [`День ${s.day}. ${line}`,...s.log]
  switch (a.type) {
    case 'assign': {
      const n = s.jobs[a.work]+a.amount
      if (n<0 || n>slots(s.levels[a.work]) || free(s)<a.amount) return s
      return {...s,jobs:{...s.jobs,[a.work]:n}}
    }
    case 'build': {
      const c = cost(s,a.site)
      if (!c || !canUpgrade(s,a.site)) return s
      return {...s, build:{target:a.site,start:now,end:now+buildTime(s,a.site)*1000},
        stock:{...s.stock,wood:s.stock.wood-c[0],coal:s.stock.coal-c[1]}}
    }
    case 'trip': {
      const r = a.route
      if (tripBlock(s,r)) return s
      const stock = {...s.stock,fish:s.stock.fish-tripCost(s,r)}
      const seconds=travelTime[r]-s.levels.radio
      return {...s, sail:{target:r,start:now,end:now+seconds*1000}, stock}
    }
    case 'boost': {
      const job=s[a.queue]
      if (!job || !s.boosts) return s
      if(now>=job.end)return settle(s,now)
      return settle({...s,boosts:s.boosts-1,[a.queue]:{...job,end:now}},now)
    }
    case 'hero':return {...s,hero:a.hero}
    case 'gift':return s.gift?s:{...s,gift:true,stock:receive(s.stock,giftAmount(s)),log:note('Припасы с баржи доставлены.')}
    case 'search': {
      if(s.found.includes(a.cache))return s
      const {name,stock}=finds[a.cache]
      return {...s,found:[...s.found,a.cache],stock:receive(s.stock,stock),log:note(`${name}: тайник найден.`)}
    }
    case 'trade': {
      const {pay,price,qty}=tradeItems[a.resource]
      if (s.stock[pay]<price) return s
      return {...s,stock:receive(s.stock,{[pay]:-price,[a.resource]:qty})}
    }
    case 'night': {
      if (s.sail || s.build) return s
      const n = forecast(s)
      const people = s.people-n.lost
      const jobs = {...s.jobs}
      // Remove unassigned residents first, then reduce the largest crew.
      while (free({...s,people,jobs})<0) {
        const k = works.reduce((a,b)=>jobs[b]>jobs[a]?b:a)
        jobs[k]--
      }
      const outcome = !people ? 'abandoned' : !n.final ? 'playing' : n.signal ? 'rescued' : 'dark'
      const log = note(`Ночь, ${weather[s.day-1].temp} °C. ${n.lost?`Ушли из посёлка: ${n.lost}.`:n.saved?'Лазарет спас жителей.':'Все в тепле и сыты.'}`+
        (n.logs?` На отопление ушло брёвен: ${n.logs}.`:'')+(n.signal?' Ледокол прошёл пролив!':''))
      return {...s, jobs,people,stock:n.stock,outcome,log,trips:[],gift:false,day:s.day+(outcome==='playing'?1:0)}
    }
  }
}

export function isSave(s:State) {
  const integer = (n:number,min:number,max:number) => Number.isInteger(n) && n>=min && n<=max
  const validTimer=(job:Job<string>|null)=>job===null || job && Number.isFinite(job.start)&&Number.isFinite(job.end)&&
    job.start<job.end&&job.end-job.start<=15000
  return s && integer(s.day,1,lastDay) && sites.every(k=>integer(s.levels?.[k],isAnnex(k)?0:1,3)&&(!s.levels[k]||visible(s,k))) &&
    resources.every(k=>integer(s.stock?.[k],0,1000)) && integer(s.people,0,housing(s)) &&
    works.every(k=>integer(s.jobs?.[k],0,slots(s.levels[k]))) && free(s)>=0 &&
    typeof s.lens==='boolean' && typeof s.rescuedCamp==='boolean' &&
    validTimer(s.build)&&validTimer(s.sail)&&heroes.includes(s.hero)&&integer(s.boosts,0,20)&&typeof s.gift==='boolean'&&
    Array.isArray(s.found)&&s.found.every(k=>caches.includes(k))&&new Set(s.found).size===s.found.length&&
    (!s.build||sites.includes(s.build.target)&&visible(s,s.build.target)&&s.levels[s.build.target]<3)&&
    (!s.sail||routes.includes(s.sail.target))&&Array.isArray(s.trips)&&s.trips.every(r=>routes.includes(r))&&
    s.trips.length+(s.sail?1:0)<=tripLimit(s)&&new Set(s.trips).size===s.trips.length&&
    ['playing','rescued','abandoned','dark'].includes(s.outcome) &&
    Array.isArray(s.log) && s.log.every(line=>typeof line==='string')
}

export function restore(raw:State & {trip?:Route|null}) {
  if(raw && Object.hasOwnProperty.call(raw,'trip')) {
    const {trip,...old}=raw
    const defaults=newGame()
    raw={...defaults,...old,levels:{...defaults.levels,...old.levels},trips:trip?[trip]:[]}
  }
  return isSave(raw)?settle(raw):newGame()
}
