import { beaconCost, buildTime, caches, canUpgrade, captains, cost, countdown, finds, forecast, free, gate, giftAmount,
  heating, heroes, housing, isWork, lastDay, loot, names, newGame, output, play, power, rate, resources,
  restore, routeArt, routeNames, routes, settle, sites, slots, tradeItems, travelTime, tripBlock,
  tripCost, tripLimit, visible, weather, works, yieldOf, type Action, type Hero, type Resource, type Route,
  type Cache, type Site, type State, type Supplies, type Work
} from './game.ts'
import {createMap, model} from './world.ts'
import {icon,initIcons} from './icons.ts'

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
    s=restore(saved.state)
    sound=saved.sound !== false
  }
} catch { saveFailed=true }

initIcons()
const map = createMap(()=>s,id=>{feedback();open(id,true)})
const amount = (id:string,n:number|string) => `<span class="amount">${icon(id)}${n}</span>`
const signed = (n:number) => n>0?`+${n}`:n.toString().replace('-','−')
const stockName:Record<Resource,string> = {wood:'Дерево',coal:'Уголь',fish:'Рыба'}
const goods = (stock:Partial<Supplies>) => resources.filter(k=>stock[k]).map(k=>amount(k,stock[k]!)).join(' ')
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

const clock=(q:'sail'|'build')=>`<time data-clock="${q}">${countdown(s[q]!)}</time>`
function render(effect='') {
  map.sync(effect)
  const over=s.outcome!=='playing', world=map.area==='world'
  $('.identity').innerHTML=icon(s.hero)+`<i style="width:${Math.max(4,s.people/housing(s)*90)}%"></i>`
  $('#resources').innerHTML=`<button data-open="night" aria-label="День ${s.day} из ${lastDay}">${icon('night')}${s.day}/${lastDay}</button>
    <button data-open="workers" aria-label="Жители: ${s.people} из ${housing(s)}">${amount('people',`${s.people}/${housing(s)}`)}</button>`+
    resources.map(r=>`<button data-open="stock" aria-label="${stockName[r]}: ${s.stock[r]}">${amount(r,s.stock[r])}</button>`).join('')+
    `<button data-open="trade" aria-label="Получить ресурсы">${icon('plus')}</button>`
  $('#power').innerHTML=icon('power')+power(s).toLocaleString('ru-RU')
  $('#level').innerHTML=icon('rank')+`Ур. ${s.levels.light}`
  $('#temp').textContent=`−${Math.abs(weather[s.day-1].temp)}°C`
  $('#day').textContent=over?'Итоги':s.day===lastDay?'Буря':'Ночь '+s.day
  $('#switch').innerHTML=icon(world?'base':'world')+`<span>${world?'Остров':'Мир'}</span>`
  $('#switch').dataset.open=world?'base':'world'
  $('#objective').innerHTML=`${icon('scroll')}<span>${over?'Итоги похода':world?
      `Вылазки за день (${s.trips.length}/${tripLimit(s)})`:
      ['Улучшите маяк до ур. 2 (1/2)','Найдите линзу (0/1)','Улучшите маяк до ур. 3 (2/3)',`Переживите бурю (${s.day-1}/7)`][step()]}</span>`
  $('#objective').dataset.open=over?'end':world?'trip':'mission'
  const news = s.log.slice(0,2).map(text=>escape(text.replace(/^День \d+\. /,'')))
  $('#news').innerHTML=icon('people')+`<span><b><strong>Капитан:</strong> ${news[0]}</b>
    <b><strong>Вахта:</strong> ${news[1]??'До бури семь ночей. Пора усилить маяк!'}</b></span>`
  $('#orders').innerHTML=(s.build?`<button data-open="${s.build.target}" aria-label="Стройка">${icon('hammer')}${clock('build')}</button>`:'')+
    (s.sail?`<button data-open="${s.sail.target}" aria-label="Вылазка">${icon('compass')}${clock('sail')}</button>`:'')
  const flag=(selector:string,active:boolean)=>$(selector).classList.toggle('notify',!over&&active)
  flag('#gift',!s.gift)
  flag('#queue',!!(s.sail||s.build)&&s.boosts>0)
  flag('#drawer',!s.build&&sites.some(k=>!s.levels[k]&&canUpgrade(s,k)))
  flag('nav [data-open="trip"]',routes.some(r=>!tripBlock(s,r)))
  flag('nav [data-open="buildings"]',sites.some(k=>canUpgrade(s,k)))
  flag('.tools [data-open="workers"]',free(s)>0)
  flag('.tools [data-open="journal"]',s.log.length>1&&current!=='journal')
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
  const summary = id==='light'
    ? ['Усиленный огонь откроет путь к старому створу. На острове появятся площадки мастерской и лазарета.',
       'Для мощного луча нужна линза со старого створа. На третьем уровне откроется радиостанция.',
        `Линза на месте. После отопления в седьмую ночь для сигнала нужно ещё ${beaconCost} ед. угля.`][lv-1]
    : id==='home' ? 'Утепление экономит до 2 ед. угля за ночь на каждом новом уровне и даёт два дополнительных места.'
    : isWork(id) ? 'Улучшение повышает добычу и добавляет рабочее место. Добыча поступает перед ужином.'
    : {store:'Каждый уровень добавляет в ежедневную поставку 2 бревна, 1 уголь и 1 рыбу.',
       forge:'Открывает путь на Снежный перевал. Каждый уровень даёт 2 дополнительных бревна в день.',
       clinic:'Каждый уровень позволяет спасти за ночь ещё одного жителя от голода или холода.',
       radio:'Позволяет выходить в море дважды в день и открывает Дальний порт. Каждый уровень сокращает путь на 1 секунду.'}[id]
  const next = (value:number,after:number)=>`${value}${c?` <em>→ ${after}</em>`:''}`
  let html=`<div class="building lead">${model(id==='light'?id+lv:id)}<b>${lv?`Уровень ${lv} / 3`:'Новая постройка'}</b></div><p>${summary}</p>`
  if(!visible(s,id))return html+note(`Площадка появится, когда маяк достигнет уровня ${gate[id]}.`,true)+go('light','Перейти к маяку')
  if(isWork(id)) html+=row('На работника',amount(yieldOf[id],next(rate(id,lv),rate(id,lv+1))))+assignment(id)
  if(id==='home') html+=row('Всего мест',next(housing(s),housing(s)+2))+
    row('На обогрев сегодня',amount('coal',next(heating(s),Math.max(1,heating(s)-2))))
  if(id==='light' && lv===2) html+=s.lens?note('Линза найдена. Осталось установить её.'):go('lens','На карте мира: старый створ',false)
  if(s.build?.target===id) return html+inProgress('build')
  if(c) {
    const enough = canUpgrade(s,id)
    const lacks = []
    if(s.stock.wood<c[0]) lacks.push(`дерево: ${c[0]-s.stock.wood}`)
    if(s.stock.coal<c[1]) lacks.push(`уголь: ${c[1]-s.stock.coal}`)
    if(id==='light'&& lv===2&&!s.lens) lacks.push('линза')
    if(lacks.length)html+=note('Не хватает: '+lacks.join(', ')+'.',true)
    if(s.build)html+=go('queue','Строители заняты · '+clock('build'),false)
    else html+=row('Время работы',buildTime(s,id)+' с')
    html+=`<button class="primary wide" data-build="${id}"${disable(!enough)}>${lv?'Улучшить':'Построить'} ${amount('wood',c[0])}${c[1]?amount('coal',c[1]):''}</button>`
    if (lacks.length)html+=go(s.gift?'trade':'gift',s.gift?'Обменять ресурсы':'Ежедневные припасы',false)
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
    ${n.saved?note(`Лазарет спасёт жителей: ${n.saved}.`):''}
    ${n.lost?note(`Из-за нехватки еды или тепла уйдут жители: ${n.lost}.`,true):''}
    ${n.final?note(n.signal?`На сигнал отложено ${beaconCost} ед. угля. Ледокол увидит свет.`:
      s.levels.light<3?'Для победы нужен маяк 3-го уровня.':n.lost===s.people?'Маяк останется без смотрителей.':
      `Для сигнала после обогрева не хватает ${beaconCost-n.coalForBeacon} ед. угля.`,!n.signal):''}`
}

function inProgress(q:'build'|'sail') {
  return row(q==='build'?'До конца стройки':'До возвращения',clock(q))+
    `<button class="primary wide" data-boost="${q}"${disable(!s.boosts)}>${s.boosts?`Завершить сейчас · ${s.boosts} ускорение`:'Нет ускорений'}</button>`
}
function queue(){
  return (s.build?go(s.build.target,`${icon('hammer')} ${names[s.build.target]} · ${clock('build')}`,false)+inProgress('build'):
    go('buildings','Строители свободны ›',false))+
    (s.sail?go(s.sail.target,`${icon('compass')} ${routeNames[s.sail.target]} · ${clock('sail')}`,false)+inProgress('sail'):
    go('trip',`Вылазки: ${s.trips.length} из ${tripLimit(s)} ›`,false))+
    note('В начале похода даётся одно ускорение. Строительство и вылазка могут идти одновременно.')
}
function reward(r:Route) {
  return r==='lens'?'Линза маяка':r==='camp'?amount('people','+2'):goods(loot[r])
}
function trip() {
  return row('Вылазки за день',`${s.trips.length} / ${tripLimit(s)}`)+go('world','Карта мира',false)+
    routes.map(r=>`<button class="choice" data-open="${r}">${model(routeArt[r])}
        <span>${routeNames[r]}<small>${s.sail?.target===r?clock('sail'):tripBlock(s,r)??reward(r)}</small></span>›</button>`).join('')+
    (s.trips.length>=tripLimit(s)?go('night','Завершить день'):'')
}
function destination(r:Route){
  const block=tripBlock(s,r), price=tripCost(s,r)
  const flavor={
    grove:'Лесники оставили запас сухих брёвен у промёрзшей реки.',
    camp:'У костра ждут два полярника. Подготовьте им жильё на острове.',
    depot:'За снежным валом сохранился топливный склад.',
    lens:'В старом маяке уцелела линза Френеля. Она нужна для последнего улучшения.',
    shoal:'Под тонкой коркой льда идёт косяк рыбы.',
    wreck:'На отмель выбросило сани с грузом для зимовки.',
    summit:'К угольной жиле можно подняться с инструментами из мастерской.',
    harbor:'Соседняя гавань ответила на радиосигнал. Заберите припасы.'
  }
  let html=`<div class="building lead">${model(routeArt[r])}<b>${reward(r)}</b></div><p>${flavor[r]}</p>`+
    row('Вылазки за день',`${s.trips.length} / ${tripLimit(s)}`)
  if(s.sail?.target===r)return html+inProgress('sail')+go('close','Следить на карте',false)
  html+=row('Путь туда и обратно',`${travelTime[r]-s.levels.radio} с`)+row('В запасе',amount('fish',s.stock.fish))
  if(block)html+=note(block,true)
  html+=`<button class="primary wide" data-route="${r}" ${disable(!!block)}>Отправить отряд ${amount('fish',price)}</button>`
  if(block){
    if(s.sail)html+=go('queue','Отряд в пути',false)
    else if(s.trips.length>=tripLimit(s))html+=go('night','Завершить день',false)
    else if(r==='lens'&&!s.lens || r==='wreck'&&s.levels.light<2)html+=go('light','Перейти к маяку',false)
    else if(r==='camp'&&!s.rescuedCamp)html+=go('home','Улучшить жильё',false)
    else if(r==='summit'&&!s.levels.forge)html+=go('forge','Мастерская',false)
    else if(r==='harbor'&&!s.levels.radio)html+=go('radio','Радиостанция',false)
    else if(s.stock.fish<price)html+=go('trade','Обменять ресурсы',false)
  }
  return html+go('trip','Другие маршруты',false)
}
function mission() {
  const i = step()
  const text = [
    'Поднимите маяк до 2-го уровня. Усиленный огонь откроет маршрут к старому створу.',
    `Старый створ теперь доступен. Для пути за линзой потребуется рыбы: ${tripCost(s,'lens')}.`,
    'Линза у вас. Улучшите маяк до 3-го уровня, чтобы луч мог пробиться сквозь метель.',
    `Сохраните хотя бы одного жителя и ${beaconCost} ед. угля для луча после обогрева в седьмую ночь.`
  ]
  return `<p>Через пролив идёт ледокол. Зажгите сигнальный огонь в седьмую ночь и выведите корабль из бури.</p>
   <ol>${text.map((v,j)=>`<li class="${j===i?'now':j<i?'done':''}">${title(j)}${j===i?`<p>${v}</p>`:''}</li>`).join('')}</ol>`+
    go(['light','lens','light','night'][i],['К маяку','За линзой','К маяку','Проверить запасы'][i])
}
function content(id:string):[string,string] {
  const n=forecast(s)
  if(sites.includes(id as Site)) return [names[id as Site],building(id as Site)]
  if(routes.includes(id as Route))return [routeNames[id as Route],destination(id as Route)]
  if(caches.includes(id as Cache)){
    const cache=finds[id as Cache]
    return [cache.name,`<div class="building lead">${model(cache.model)}${goods(cache.stock)}</div>`+
      note('Под снегом нашёлся ящик с припасами для посёлка.')+
      `<button class="primary wide" data-search="${id}">Забрать припасы</button>`]
  }
  switch(id) {
    case 'workers': return ['Жители',workers()]
    case 'mission': return ['Сигнал ледоколу',mission()]
    case 'trip': return ['Вылазки',trip()]
    case 'queue':return ['Приказы',queue()]
    case 'profile':return ['Мыс Зори',`<div class="lead">${icon(s.hero)}<b>Капитан ${captains[s.hero][0]}</b></div>`+
      row('Мощь посёлка',power(s).toLocaleString('ru-RU'))+row('День',`${s.day} / ${lastDay}`)+
      note(captains[s.hero][1])+go('heroes','Сменить капитана')+go('guide','Как играть',false)+go('settings','Настройки',false)]
    case 'heroes':return ['Герои',`<p>Выберите капитана. Его навык действует, пока он несёт вахту.</p>`+
      heroes.map(h=>`<button class="choice hero${s.hero===h?' selected':''}" data-hero="${h}" aria-pressed="${s.hero===h}">
        ${icon(h)}<span>${captains[h][0]}<small>${captains[h][1]}</small></span>${s.hero===h?'✓':'›'}</button>`).join('')]
    case 'bag':return ['Рюкзак',resources.map(k=>row(stockName[k],amount(k,s.stock[k]))).join('')+
      row('Линза',s.levels.light===3?'Установлена':s.lens?'Найдена':'Не найдена')+
      row('Ускорения',String(s.boosts))+go('queue','Посмотреть приказы',false)+go('stock','Расход на ночь',false)+
      go(s.gift?'trade':'gift',s.gift?'Обмен ресурсов':'Забрать припасы')]
    case 'trade':return ['Лавка',`<div class="lead">${goods(s.stock)}</div><p>Выберите обмен. Припасы сразу попадут в рюкзак.</p>`+
      resources.map(r=>{
        const {pay,price,qty}=tradeItems[r]
        return `<button class="choice" data-trade="${r}"${disable(s.stock[pay]<price)}>${amount(pay,price)} → ${amount(r,qty)}<b>Обменять</b></button>`
      }).join('')+go('gift','Ежедневные припасы',false)+go('trip','Отправиться за припасами',false)]
    case 'gift':return ['Ежедневные припасы',`<div class="lead">${icon('gift')}${goods(giftAmount(s))}</div>`+
      note(s.gift?'Сегодня припасы уже получены. Баржа вернётся завтра.':'Раз в игровой день баржа доставляет припасы. Склад увеличивает груз.')+
      (s.gift?'':'<button class="primary wide" data-gift>Забрать</button>')+go('store',s.levels.store?'Улучшить склад':'Построить склад',false)]
    case 'events':return ['События',row('Путь ледокола',`День ${s.day} / 7`)+
      note('К седьмой ночи подготовьте маяк к полярной буре.')+go('mission','Сигнал ледоколу')+
      go('explore',`Тайники острова · ${s.found.length}/${caches.length}`,false)+
      go('weather','Прогноз погоды',false)+go('camp',s.rescuedCamp?'Полярники спасены':'Спасение полярников',false)+
      go('gift',s.gift?'Припасы получены':'Поставка с баржи',false)]
    case 'explore':return ['Тайники острова',
      note('Передвигайте карту пальцем и ищите светящиеся сундуки. Содержимое каждого тайника можно забрать один раз за поход.')+
      caches.map(k=>row(finds[k].name,s.found.includes(k)?'<em>Найден</em>':`<small>${finds[k].hint}</small>`)).join('')+
      go('base','На остров')]
    case 'stock': return ['Запасы к ночи',ledger()+note('Добыча поступает перед ужином. На каждого жителя нужна одна рыба. При нехватке угля два бревна заменяют одну единицу топлива.')+go('workers','Распределить жителей',false)]
    case 'night': return [`Ночь ${s.day} из ${lastDay}`,row(weather[s.day-1].name,`−${Math.abs(weather[s.day-1].temp)} °C`)+ledger()+
        (free(s)?note(`Жителей без работы: ${free(s)}.`,true):'')+
        (s.sail||s.build?note('Сначала дождитесь завершения приказов.')+queue():
        `<button class="primary wide" data-night>${n.final&&!n.signal||n.lost?'Всё равно продолжить':n.final?'Зажечь маяк':'Начать ночь'}</button>`)+go('close','Вернуться на карту',false)]
    case 'buildings': return ['Постройки',sites.map(k=>`<button class="choice ${visible(s,k)?'':'locked'}" data-open="${k}">
      ${model(k==='light'?k+s.levels.light:k)}
      <span>${names[k]}<small>${!visible(s,k)?`Откроется: маяк ур. ${gate[k]}`:s.build?.target===k?clock('build'):
        s.levels[k]?`Уровень ${s.levels[k]} / 3`:'Свободная площадка'}</small></span>
      <small>${!visible(s,k)?'Закрыто':!cost(s,k)?'Максимум':canUpgrade(s,k)?s.levels[k]?'Улучшить':'Построить':'Детали'} ›</small></button>`).join('')+go('workers','Распределить жителей',false)]
    case 'weather': return ['Прогноз погоды',`<p>Расход угля с учётом утепления жилья. В последнюю ночь для сигнала нужно ещё ${beaconCost} ед.</p>`+
      weather.map((day,i)=>`<div class="row ${s.day===i+1?'today':''}"><span>${i+1}. ${day.name}</span><b>−${Math.abs(day.temp)}°C</b>${amount('coal',heating(s,i+1))}</div>`).join('')+go('home','Утеплить жильё',false)]
    case 'journal': return ['Журнал капитана',s.log.map(line=>`<p class="entry">${escape(line)}</p>`).join('')]
    case 'guide': return ['Огни пролива',`<div class="lead">${icon(s.hero)}<b>Мыс Зори · День ${s.day}</b></div>
      <p>Ведите пальцем по острову. Сведите или разведите два пальца для изменения масштаба. Прицел слева вернёт вас к маяку.</p>
      <p>Касайтесь зданий для улучшения, а площадок с плюсом — для строительства. Новые участки откроются с ростом уровня маяка. Нажмите на счётчик жителей, чтобы распределить работу.</p>
      <p>В разделе «Мир» выберите остров, чтобы отправить отряд. Стройка и поход продолжаются даже после выхода. На стрелке слева — список приказов.</p>
      <p>Нажмите на луну справа, чтобы закончить день. Проверьте запасы перед ночью: голод и холод заставляют жителей уходить.</p>`+go('mission','Цели похода')]
    case 'settings': return ['Настройки',`<button class="choice" data-sound aria-pressed="${sound}">Звуковые эффекты <em>${sound?'Вкл.':'Выкл.'}</em></button>
      ${go('guide','Как играть',false)}${go('restart','Начать заново',false)}
      <p class="muted">Огни пролива · v0.2.0<br>${saveFailed?'Сохранение недоступно':'Прогресс сохраняется на этом устройстве.'}</p>`]
    case 'restart': return ['Начать заново?',`<p>Текущий поход и записи в журнале будут удалены.</p>
      <button class="primary wide" data-reset>Новый поход</button>${go('close','Отмена',false)}`]
    case 'end': {
      const win = s.outcome==='rescued'
      const result = win?'Ваш луч пробился сквозь бурю. Ледокол ответил гудком и вошёл в бухту с припасами.':
        s.outcome==='abandoned'?'Последние жители ушли в поисках еды и тепла. Попробуйте увеличить добычу или утеплить жильё раньше.':
        s.levels.light<3?'Ледокол повернул назад. В следующий раз найдите линзу и поднимите маяк до 3-го уровня.':
        `Ледокол не увидел луч. После обогрева в седьмую ночь должно остаться ${beaconCost} ед. угля.`
      return [win?'Ледокол спасён!':'Сигнал погас',`<div class="lead">${icon('world')}<b>Мыс Зори</b></div><p>${result}</p>`+
        row('Жителей осталось',String(s.people))+row('Уровень маяка',String(s.levels.light))+`<button class="primary wide" data-reset>Новый поход</button>`+go('journal','Журнал капитана',false)]
    }
    default: throw new Error('Unknown view')
  }
}

function open(id:string,fromMap=false) {
  if(id==='close') {sheet.close(); return}
  if(s.outcome!=='playing' && !['end','journal','settings','restart'].includes(id)) id='end'
  if(id==='base'||id==='world'){
    sheet.close()
    map.jump(id==='world'?'world':'island')
    render()
    return
  }
  if(!fromMap&&(!sheet.open||current!==id)){
    if(routes.includes(id as Route)){
      map.jump('world',id as Route)
      render()
    }else if(sites.includes(id as Site) && visible(s,id as Site)){
      map.jump('island',id as Site)
      render()
    }else if(id==='journal')$('.tools [data-open="journal"]').classList.remove('notify')
  }
  const [heading,body]=content(id)
  const y = current===id && sheet.open ? sheet.scrollTop : 0
  current=id
  sheet.innerHTML=`<div class="bar"><h1 id="heading">${heading}</h1>
    <button aria-label="Закрыть" class="adjust" data-open="close">×</button></div><div class="body">${body}</div>`
  if(!sheet.open) sheet.showModal()
  sheet.scrollTop=y
}

function orderReport(previous:State){
  const built=previous.build&&!s.build?previous.build.target:''
  const finished=previous.sail&&!s.sail
  render(built)
  const details=s.log.slice(0,built&&finished?2:1).map(l=>l.replace(/^День \d+\. /,'')).join(' ')
  toast(details+(built==='light'?(s.levels.light===2?' Открыты мастерская и лазарет.':' Открыта радиостанция.'):''))
}
function updateOrders(){
  if(!(s.sail||s.build))return
  const prev=s
  s=settle(s)
  if(prev!==s){
    save()
    orderReport(prev)
    if(sheet.open)open(current)
  }
  document.querySelectorAll<HTMLElement>('[data-clock]').forEach(el=>{
    const job=s[el.dataset.clock as 'sail'|'build']
    if(job)el.textContent=countdown(job)
  })
}
window.setInterval(updateOrders,250)
document.addEventListener('visibilitychange',updateOrders)
window.addEventListener('pageshow',updateOrders)

document.addEventListener('click',e=>{
  if(e.target===sheet) {
    const box=sheet.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) sheet.close()
    return
  }
  const b = (e.target as HTMLElement).closest('button')
  if(!b||b.disabled) return
  const d=b.dataset
  if('center' in d){feedback();map.center();return}
  if(d.open) {feedback();open(d.open);return}
  if('sound' in d) {sound=!sound; feedback();save();open('settings');return}
  if('reset' in d) {feedback();s=newGame();save();map.jump('island');map.center();render();sheet.close();toast('День 1. Начинаем вахту!');return}
  let action:Action
  if(d.build) action={type:'build',site:d.build as Site}
  else if(d.route) action={type:'trip',route:d.route as Route}
  else if(d.plus||d.minus) action={type:'assign',work:(d.plus||d.minus) as Work,amount:d.plus?1:-1}
  else if(d.hero)action={type:'hero',hero:d.hero as Hero}
  else if(d.search)action={type:'search',cache:d.search as Cache}
  else if(d.trade)action={type:'trade',resource:d.trade as Resource}
  else if(d.boost)action={type:'boost',queue:d.boost as 'build'|'sail'}
  else if('gift' in d)action={type:'gift'}
  else if('night' in d) action={type:'night'}
  else return
  const prev=s, next=play(s,action)
  if(next===s) return
  s=next
  feedback(action.type)
  save()
  if(action.type==='trip')map.jump('world',action.route,true)
  if(action.type==='boost'){sheet.close();orderReport(prev);return}
  render()
  if(action.type==='assign'||action.type==='trade'||action.type==='hero') {open(current);return}
  sheet.close()
  if(s.outcome!=='playing') {open('end');return}
  if(action.type==='build') toast(`${names[action.site]} · Идёт строительство`)
  if(action.type==='trip') toast(`Отряд в пути: ${routeNames[action.route]}`)
  if(action.type==='gift'||action.type==='search') toast(s.log[0].replace(/^День \d+\. /,''))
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
