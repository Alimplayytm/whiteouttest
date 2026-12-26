export const works = ['mill', 'mine', 'pier'] as const
export const sites = ['light', 'home', ...works] as const
export const resources = ['wood', 'coal', 'fish'] as const
export const routes = ['lens', 'grove', 'depot', 'camp'] as const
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
  pier: [[7, 0], [12, 1]]
}
export const yieldOf: Record<Work, Resource> = { mill:'wood', mine:'coal', pier:'fish' }
export const names: Record<Site, string> = {
  light: 'Маяк', mill:'Лесопилка', mine:'Шахта', home:'Жильё', pier:'Причал'
}
export const routeNames: Record<Route,string> = {
  lens:'Старый створ', grove:'Сосновый бор', depot:'Угольный склад', camp:'Лагерь на льду'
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
  trip: Route | null
  outcome: Outcome
  log: string[]
}

export function newGame(): State {
  return {
    day:1, stock:{wood:18, coal:12, fish:10}, people:6,
    levels:{ light:1, mill:1, mine:1, home:1, pier:1 }, jobs:{ mill:2, mine:2, pier:2 },
    lens:false, rescuedCamp:false, trip:null, outcome:'playing',
    log:['День 1. Радио ожило. Через семь ночей ледокол войдёт в пролив. Только наш маяк может вывести его из ледяных полей.']
  }
}

export const free = (s:State) => s.people - works.reduce((n,k) => n+s.jobs[k],0)
export const housing = (s:State) => 4 + 2*s.levels.home
export const slots = (level:number) => level+2
export const rate = (work:Work, level:number) => level+(work==='pier'?2:1)
export const output = (s:State, work:Work) => s.jobs[work]*rate(work,s.levels[work])
export const heating = (s:State, day=s.day) => Math.max(1,weather[day-1].fuel-2*(s.levels.home-1))
export const tripCost = (r:Route) => r==='lens' ? 5 : r==='camp' ? 3 : 4
export const cost = (s:State, id:Site) => upgrades[id][s.levels[id]-1] as [number,number] | undefined

export function canUpgrade(s:State, id:Site) {
  const c = cost(s,id)
  return !!c && s.stock.wood>=c[0] && s.stock.coal>=c[1] &&
         (id!=='light' || s.levels.light!==2 || s.lens)
}

export function tripBlock(s:State, r:Route): string | null {
  if (s.trip) return 'Завтра будет новая вылазка'
  if (r==='lens') {
    if (s.lens) return 'Линза найдена'
    if (s.levels.light < 2) return 'Нужен маяк 2-го уровня'
  }
  if (r==='camp') {
    if (s.rescuedCamp) return 'Лагерь пуст'
    if (housing(s)-s.people<2) return 'Нужно 2 свободных места в жилье'
  }
  if (s.stock.fish<tripCost(r)) return 'Мало рыбы для пути'
  return null
}

/** Project the whole night without mutating state. Both the UI and the turn use this ledger. */
export function forecast(s:State) {
  const income = {wood: output(s,'mill'), coal: output(s,'mine'), fish: output(s,'pier')}
  const heat = heating(s)
  const coal = s.stock.coal+income.coal-heat
  const fish = s.stock.fish+income.fish-s.people
  const wood = s.stock.wood+income.wood
  const logs = Math.min(Math.floor(wood/2), Math.max(0,-coal)) * 2
  const hungry = Math.max(0,-fish)
  const cold = Math.max(0, -coal-logs/2)
  const lost = Math.min(s.people,hungry+cold)
  const final = s.day===lastDay
  const signal = final && s.levels.light===3 && coal>=beaconCost && lost<s.people
  const stock = { wood: wood-logs, coal: Math.max(0,coal)-(signal?beaconCost:0), fish:Math.max(0,fish) }
  return {income,heat,logs,hungry,cold,lost,final,signal,stock,coalForBeacon:Math.max(0,coal)}
}

export type Action =
  | {type:'assign',work:Work, amount:1|-1}
  | {type:'build',site:Site}
  | {type:'trip',route:Route}
  | {type:'night'}

export function play(s:State, a:Action): State {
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
      const level = s.levels[a.site]+1
      return {...s, levels:{...s.levels,[a.site]:level},
        stock:{...s.stock,wood:s.stock.wood-c[0],coal:s.stock.coal-c[1]},
        log:note(`${names[a.site]}: уровень ${level}.`)}
    }
    case 'trip': {
      const r = a.route
      if (tripBlock(s,r)) return s
      const stock = {...s.stock,fish:s.stock.fish-tripCost(r)}
      if (r==='grove') stock.wood+=9
      if (r==='depot') stock.coal+=7
      const info = {grove:'привезли 9 брёвен',depot:'нашли 7 ед. угля',
        lens:'вернули линзу маяка',camp:'два полярника присоединились к нам'}
      return {...s, trip:r, stock, lens:s.lens||r==='lens', rescuedCamp:s.rescuedCamp||r==='camp',
        people:s.people+(r==='camp'?2:0), log:note(`${routeNames[r]}: ${info[r]}.`)}
    }
    case 'night': {
      const n = forecast(s)
      const people = s.people-n.lost
      const jobs = {...s.jobs}
      // Remove unassigned residents first, then reduce the largest crew.
      while (free({...s,people,jobs})<0) {
        const k = works.reduce((a,b)=>jobs[b]>jobs[a]?b:a)
        jobs[k]--
      }
      const outcome = !people ? 'abandoned' : !n.final ? 'playing' : n.signal ? 'rescued' : 'dark'
      const log = note(`Ночь, ${weather[s.day-1].temp} °C. ${n.lost?`Ушли из посёлка: ${n.lost}.`:'Все в тепле и сыты.'}`+
        (n.logs?` На отопление ушло брёвен: ${n.logs}.`:'')+(n.signal?' Ледокол прошёл пролив!':''))
      return {...s, jobs,people,stock:n.stock,outcome,log,trip:null,day:s.day+(outcome==='playing'?1:0)}
    }
  }
}

export function isSave(s:State) {
  const integer = (n:number,min:number,max:number) => Number.isInteger(n) && n>=min && n<=max
  return s && integer(s.day,1,lastDay) && sites.every(k=>integer(s.levels?.[k],1,3)) &&
    resources.every(k=>integer(s.stock?.[k],0,1000)) && integer(s.people,0,housing(s)) &&
    works.every(k=>integer(s.jobs?.[k],0,slots(s.levels[k]))) && free(s)>=0 &&
    typeof s.lens==='boolean' && typeof s.rescuedCamp==='boolean' &&
    (s.trip===null||routes.includes(s.trip)) && ['playing','rescued','abandoned','dark'].includes(s.outcome) &&
    Array.isArray(s.log) && s.log.every(line=>typeof line==='string')
}
