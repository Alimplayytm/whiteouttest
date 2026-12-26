import { beaconCost, canUpgrade, cost, forecast, free, heating, housing, isSave, lastDay,
  names, newGame, output, play, rate, resources, routeNames, routes, sites, slots, tripBlock,
  tripCost, weather, works, yieldOf, type Action, type Resource, type Route, type Site, type State, type Work
} from './game.ts'
import {world} from './world.ts'

declare global {
  interface Window {
    webkit?: {messageHandlers?: {pulse?: {postMessage: (effect:string)=>void}}}
  }
}
const $ = <T extends HTMLElement=HTMLElement>(selector:string) => document.querySelector<T>(selector)!
const sheet = $<HTMLDialogElement>('#sheet')
const key = 'proliv.v1'
let s = newGame(), sound = true, saveFailed = false
try {
  const raw = localStorage.getItem(key)
  if (raw) {
    const saved = JSON.parse(raw)
    if(isSave(saved.state)) {
      s=saved.state
      sound=saved.sound !== false
    }
  }
} catch { saveFailed=true }

const redraw = world(()=>s)
const icon = (id:string) => `<img alt="" class="icon" src="assets/${id}.png">`
const amount = (id:string,n:number|string) => `<span class="amount">${icon(id)}${n}</span>`
const signed = (n:number) => n>0?`+${n}`:n.toString().replace('-','−')
const stockName:Record<Resource,string> = {wood:'Дерево',coal:'Уголь',fish:'Рыба'}
const disable = (blocked:boolean) => blocked?' disabled':''
const escape = (t:string)=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const go = (to:string,text:string,primary=true) =>
  `<button class="${primary?'primary':'secondary'} wide" data-open="${to}">${text}</button>`
const note = (text:string,warn=false) => `<p class="note${warn?' warn':''}">${text}</p>`
const row = (topic:string, detail:string) => `<div class="row"><span>${topic}</span><b>${detail}</b></div>`
const title = (index:number) => ['Улучшите маяк','Найдите линзу','Установите линзу','Переживите бурю'][index]
const step = () => s.levels.light===1 ? 0 : !s.lens ? 1 : s.levels.light<3 ? 2 : 3
let current = '', timeout = 0
let audio:AudioContext|undefined

// A short filtered noise burst for a button, construction or snowstorm.
function feedback(event='tap') {
  window.webkit?.messageHandlers?.pulse?.postMessage(event)
  if(!sound || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended') void audio.resume()
    const time = event==='night'?.85:event==='build'?.18:.049
    const buf = audio.createBuffer(1,Math.floor(audio.sampleRate*time),audio.sampleRate)
    const samples = buf.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)
    const node=audio.createBufferSource(), gain=audio.createGain(), filter=audio.createBiquadFilter()
    node.buffer=buf
    filter.type='lowpass'
    filter.frequency.value=event==='night'?570:event==='build'?760:1350
    const now=audio.currentTime
    gain.gain.setValueAtTime(.001,now)
    gain.gain.linearRampToValueAtTime(.28,now+time*.09)
    gain.gain.exponentialRampToValueAtTime(.001,now+time)
    node.connect(filter).connect(gain).connect(audio.destination)
    node.start()
  } catch { /* Devices can suspend audio during a call. */ }
}
function toast(text:string) {
  const t = $('#toast')
  t.textContent=text
  t.classList.add('show')
  clearTimeout(timeout)
  timeout = window.setTimeout(()=>t.classList.remove('show'),2700)
}
function save() {
  try {
    localStorage.setItem(key,JSON.stringify({state:s,sound}))
    saveFailed=false
  } catch {
    saveFailed=true
    toast('Память недоступна. Прогресс сохранится только до закрытия.')
  }
}

function render(effect='') {
  redraw(effect)
  $('#day').textContent=`День ${s.day} из ${lastDay}`
  $('#temp').textContent=`−${Math.abs(weather[s.day-1].temp)}°C`
  $('#resources').innerHTML=resources.map(r=>`<button data-open="stock" aria-label="${stockName[r]}: ${s.stock[r]}">${amount(r,s.stock[r])}</button>`).join('')+
    `<button data-open="workers" aria-label="Жители: ${s.people} из ${housing(s)}">${amount('people',`${s.people}<small>/${housing(s)}</small>`)}</button>`
  const index = step()
  const over = s.outcome!=='playing'
  $('#objective').innerHTML=`${icon('compass')}<span><small>${over?'Итоги':`Цель ${index+1} / 4`}</small><b>${over?'Конец пути':title(index)}</b></span><i>›</i>`
  $('#objective').dataset.open=over?'end':'mission'
  $('#night span').textContent=over?'Итоги':s.day===lastDay?'Встретить бурю':'Завершить день'
  $('#night').dataset.open=over?'end':'night'
  $('#dot').hidden=over || routes.every(r=>tripBlock(s,r)!==null)
}

function assignment(work:Work) {
  const n=s.jobs[work]
  return `<div class="crew"><div><b>${names[work]}</b>
    <small>${amount(yieldOf[work],'+'+output(s,work))} за день</small></div>
    <button class="adjust" data-minus="${work}" aria-label="Убрать работника: ${names[work]}"${disable(n===0)}>−</button>
    <b>${n}<small>/${slots(s.levels[work])}</small></b>
    <button class="adjust" data-plus="${work}" aria-label="Назначить работника: ${names[work]}"${disable(free(s)===0 || n>=slots(s.levels[work]))}>+</button></div>`
}
function workers() {
  return row('Жителей',`${s.people} из ${housing(s)}`)+row('Без работы',String(free(s)))+
    works.map(assignment).join('')+
    note(free(s)?'Нажмите «+», чтобы занять свободных жителей.':'Освободите жителя кнопкой «−», затем отправьте на другую работу кнопкой «+».')+
    go('stock','Запасы к ночи',false)
}
function building(id:Site) {
  const lv = s.levels[id], c = cost(s,id)
  const isWork = id!=='light' && id!=='home'
  const summary = id==='light'
    ? ['Слабый огонь теряется в тумане. Усильте его, и станет виден путь к старому створу.',
       'Для луча, который пробьётся сквозь бурю, нужна линза со старого створа.',
       `Линза на месте. После отопления в седьмую ночь для сигнала нужно ещё ${beaconCost} ед. угля.`][lv-1]
    : id==='home' ? 'Утепление экономит до 2 ед. угля за ночь на каждом новом уровне и даёт два дополнительных места.'
    : 'В конце дня каждый работник приносит ресурсы. Улучшение повышает добычу и добавляет рабочее место.'
  const next = (value:number,after:number)=>`${value}${c?` <em>→ ${after}</em>`:''}`
  let html=`<div class="building lead"><img src="assets/${id}${lv}.png" alt=""><b>Уровень ${lv} / 3</b></div><p>${summary}</p>`
  if(isWork) html+=row('На работника',amount(yieldOf[id],next(rate(id,lv),rate(id,lv+1))))+assignment(id)
  if(id==='home') html+=row('Всего мест',next(housing(s),housing(s)+2))+
    row('На обогрев сегодня',amount('coal',next(heating(s),Math.max(1,heating(s)-2))))
  if(id==='light' && lv===2) html+=s.lens?note('Линза найдена. Осталось установить её.'):go('trip','За линзой',false)
  if(c) {
    const enough = canUpgrade(s,id)
    const lacks = []
    if(s.stock.wood<c[0]) lacks.push(`дерево: ${c[0]-s.stock.wood}`)
    if(s.stock.coal<c[1]) lacks.push(`уголь: ${c[1]-s.stock.coal}`)
    if(id==='light'&& lv===2&&!s.lens) lacks.push('линза')
    if (!enough) html+=note('Не хватает: '+lacks.join(', ')+'.',true)
    html+=`<button class="primary wide" data-build="${id}"${disable(!enough)}>Улучшить ${amount('wood',c[0])}${c[1]?amount('coal',c[1]):''}</button>`
  } else html+=note('Достигнут максимальный уровень.')
  return html
}

function ledger() {
  const n = forecast(s)
  const expenses = {wood:n.logs,coal:Math.min(n.heat,s.stock.coal+n.income.coal)+(n.signal?beaconCost:0),fish:Math.min(s.people,s.stock.fish+n.income.fish)}
  return `<div class="ledger"><small>Запас</small><small>Добыча</small><small>Расход</small><small>Остаток</small>
    ${resources.map(r=>`${amount(r,s.stock[r])}<em>+${n.income[r]}</em><span>${signed(-expenses[r])}</span><b>${n.stock[r]}</b>`).join('')}</div>
    ${row('Обогрев',amount('coal',n.heat))}
    ${row('Ужин',amount('fish',s.people))}
    ${n.logs?note(`Вместо недостающего угля сожжём брёвна: ${n.logs}. Обмен 2 к 1.`):''}
    ${n.lost?note(`Из-за нехватки еды или тепла уйдут жители: ${n.lost}.`,true):''}
    ${n.final?note(n.signal?`На сигнал отложено ${beaconCost} ед. угля. Ледокол увидит свет.`:
      s.levels.light<3?'Для победы нужен маяк 3-го уровня.':n.lost===s.people?'Маяк останется без смотрителей.':
      `Для сигнала после обогрева не хватает ${beaconCost-n.coalForBeacon} ед. угля.`,!n.signal):''}`
}

function trip() {
  const rewards = {lens:'Линза для маяка',grove:amount('wood','+9'),depot:amount('coal','+7'),camp:amount('people','+2')}
  if(s.trip) return `<div class="lead">${icon('map')}<b>${routeNames[s.trip]}</b></div>
    ${row('Уже получено',rewards[s.trip])}${note('Сегодня вы уже вернулись из вылазки. Новый путь можно выбрать завтра.')}`+go('journal','Читать журнал',false)
  return `<p>Раз в день капитан может выйти за припасами. Рыба на дорогу списывается сразу.</p>`+
    routes.filter(r=>!(r==='lens'&&s.lens || r==='camp'&&s.rescuedCamp))
    .map(r=>{
      const block = tripBlock(s,r)
      return `<button class="choice" data-route="${r}"${disable(!!block)}>
        <span>${routeNames[r]}<small>${block ?? rewards[r]}</small></span>${amount('fish','−'+tripCost(r))}</button>`
    }).join('')
}
function mission() {
  const i = step()
  const text = [
    'Поднимите маяк до 2-го уровня. Усиленный огонь откроет маршрут к старому створу.',
    'Старый створ теперь виден. Возьмите 5 рыб и отправляйтесь за линзой. В день доступна одна вылазка.',
    'Линза у вас. Улучшите маяк до 3-го уровня, чтобы луч мог пробиться сквозь метель.',
    `Сохраните хотя бы одного жителя и ${beaconCost} ед. угля для луча после обогрева в седьмую ночь.`
  ]
  return `<p>Через пролив идёт ледокол. Зажгите сигнальный огонь в седьмую ночь и выведите корабль из бури.</p>
   <ol>${text.map((v,j)=>`<li class="${j===i?'now':j<i?'done':''}">${title(j)}${j===i?`<p>${v}</p>`:''}</li>`).join('')}</ol>`+
    go(['light','trip','light','stock'][i],['К маяку','К вылазкам','К маяку','Проверить запасы'][i])
}
function content(id:string):[string,string] {
  const n=forecast(s)
  if(sites.includes(id as Site)) return [names[id as Site],building(id as Site)]
  switch(id) {
    case 'workers': return ['Жители',workers()]
    case 'mission': return ['Сигнал ледоколу',mission()]
    case 'trip': return ['Вылазка',trip()]
    case 'stock': return ['Запасы к ночи',ledger()+note('Добыча поступает перед ужином. На каждого жителя нужна одна рыба. При нехватке угля два бревна заменяют одну единицу топлива.')+go('workers','Распределить жителей',false)]
    case 'night': return [`Ночь ${s.day} из ${lastDay}`,row(weather[s.day-1].name,`−${Math.abs(weather[s.day-1].temp)} °C`)+ledger()+
        (free(s)?note(`Жителей без работы: ${free(s)}.`,true):'')+
        `<button class="primary wide" data-night>${n.final&&!n.signal||n.lost?'Всё равно продолжить':n.final?'Зажечь маяк':'Начать ночь'}</button>`+go('close','Вернуться в посёлок',false)]
    case 'buildings': return ['Постройки',sites.map(k=>`<button class="choice" data-open="${k}">
      <span>${names[k]}<small>Уровень ${s.levels[k]} / 3</small></span>
      <small>${!cost(s,k)?'Максимум':canUpgrade(s,k)?'Можно улучшить':'Подробнее'} ›</small></button>`).join('')]
    case 'weather': return ['Прогноз погоды',`<p>Расход угля с учётом утепления жилья. В последнюю ночь для сигнала нужно ещё ${beaconCost} ед.</p>`+
      weather.map((day,i)=>`<div class="row ${s.day===i+1?'today':''}"><span>${i+1}. ${day.name}</span><b>−${Math.abs(day.temp)}°C</b>${amount('coal',heating(s,i+1))}</div>`).join('')+go('home','Утеплить жильё',false)]
    case 'journal': return ['Журнал капитана',s.log.map(line=>`<p class="entry">${escape(line)}</p>`).join('')]
    case 'guide': return ['Огни пролива',`<div class="lead">${icon('captain')}<b>Мыс Зори · День ${s.day}</b></div>
      <p>У вас семь дней, чтобы подготовить маяк и спасти ледокол. Время идёт только по вашей команде.</p>
      <p>Нажимайте на дома для улучшения. В «Жителях» распределяйте работу. Раз в день можно обменять рыбу на припасы в вылазке.</p>
      <p>Перед ночью проверьте запасы. За каждую недостающую порцию еды или тепла один человек покинет посёлок.</p>`+go('mission','Цели похода')]
    case 'settings': return ['Настройки',`<button class="choice" data-sound aria-pressed="${sound}">Звуковые эффекты <em>${sound?'Вкл.':'Выкл.'}</em></button>
      ${go('guide','Как играть',false)}${go('restart','Начать заново',false)}
      <p class="muted">Огни пролива · v0.1<br>${saveFailed?'Сохранение недоступно':'Прогресс сохраняется на этом устройстве.'}</p>`]
    case 'restart': return ['Начать заново?',`<p>Текущий поход и записи в журнале будут удалены.</p>
      <button class="primary wide" data-reset>Новый поход</button>${go('close','Отмена',false)}`]
    case 'end': {
      const win = s.outcome==='rescued'
      const result = win?'Ваш луч пробился сквозь бурю. Ледокол ответил гудком и вошёл в бухту с припасами.':
        s.outcome==='abandoned'?'Последние жители ушли в поисках еды и тепла. Попробуйте увеличить добычу или утеплить жильё раньше.':
        s.levels.light<3?'Ледокол повернул назад. В следующий раз найдите линзу и поднимите маяк до 3-го уровня.':
        `Ледокол не увидел луч. После обогрева в седьмую ночь должно остаться ${beaconCost} ед. угля.`
      return [win?'Ледокол спасён!':'Сигнал погас',`<div class="lead">${icon('icon-180')}<b>Мыс Зори</b></div><p>${result}</p>`+
        row('Жителей осталось',String(s.people))+row('Уровень маяка',String(s.levels.light))+`<button class="primary wide" data-reset>Новый поход</button>`+go('journal','Журнал капитана',false)]
    }
    default: throw new Error('Unknown view')
  }
}

function open(id:string) {
  if(id==='close') {sheet.close(); return}
  if(s.outcome!=='playing' && !['end','journal','settings','restart'].includes(id)) id='end'
  const [heading,body]=content(id)
  const y = current===id && sheet.open ? sheet.scrollTop : 0
  current=id
  sheet.innerHTML=`<div class="bar"><h1 id="heading">${heading}</h1>
    <button aria-label="Закрыть" class="adjust" data-open="close">×</button></div><div class="body">${body}</div>`
  if(!sheet.open) sheet.showModal()
  sheet.scrollTop=y
}

document.addEventListener('click',e=>{
  if(e.target===sheet) {
    const box=sheet.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) sheet.close()
    return
  }
  const b = (e.target as HTMLElement).closest('button')
  if(!b||b.disabled) return
  const d=b.dataset
  if(d.open) {feedback();open(d.open);return}
  if('sound' in d) {sound=!sound; feedback();save();open('settings');return}
  if('reset' in d) {feedback();s=newGame();save();render();sheet.close();toast('День 1. Начинаем вахту!');return}
  let action:Action
  if(d.build) action={type:'build',site:d.build as Site}
  else if(d.route) action={type:'trip',route:d.route as Route}
  else if(d.plus||d.minus) action={type:'assign',work:(d.plus||d.minus) as Work,amount:d.plus?1:-1}
  else if('night' in d) action={type:'night'}
  else return
  const prev=s, next=play(s,action)
  if(next===s) return
  s=next
  feedback(action.type)
  save()
  render(d.build||action.type)
  if(action.type==='assign') {open(current);return}
  sheet.close()
  if(s.outcome!=='playing') {open('end');return}
  if(action.type==='build') toast(`${names[action.site]} · Уровень ${s.levels[action.site]}`)
  if(action.type==='trip') toast(s.log[0].slice(s.log[0].indexOf('.')+2))
  if(action.type==='night') toast(`День ${s.day} · ${prev.people>s.people?`Ушло жителей: ${prev.people-s.people}`:'Все пережили ночь'}`)
})
render()
if(s.outcome!=='playing') open('end')
if(saveFailed) toast('Сохранение недоступно')
if(location.protocol==='https:' || location.protocol==='http:') {
  const manifest = document.createElement('link')
  manifest.rel = 'manifest'
  manifest.href = 'manifest.webmanifest'
  document.head.append(manifest)
  if ('serviceWorker' in navigator && location.protocol==='https:') void navigator.serviceWorker.register('./sw.js')
}
