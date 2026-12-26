import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame, play, isSave, forecast, free, lastDay, works, settle, visible, restore,
        caches, sites, routes, tripLimit, heating, giftAmount, tripCost, countdown} from '../src/game.ts'

const night = {type:'night'}
const build = site=>({type:'build',site})
const trip = route=>({type:'trip',route})
const assign = (work,amount)=>({type:'assign',work,amount})
const act=(s,a)=>settle(play(s,a,100),20_000)

test('one trip per day; housing, lens and crews constrain actions',()=>{
  const s = newGame()
  for (const a of [trip('camp'),trip('lens'),assign('mill',1)]) assert.equal(play(s,a),s)
  const t = act(act(s,build('home')),trip('camp'))
  assert.equal(free(t),2)
  assert.equal(play(t,trip('grove')),t)
  assert.equal(free(play(t,assign('mine',1))),1)
  assert.equal(s.people,6)
  assert.deepEqual(play(t,night).trips,[])
  const u = act(s,build('light'))
  const funded = {...u,stock:{wood:50,coal:50,fish:50}}
  assert.equal(play(funded,build('light')),funded)
  assert.equal(act(act(funded,trip('lens')),build('light')).levels.light,3)
})

test('full rescue from default balance, including the final beacon expense',()=>{
  let s = newGame()
  for (const a of [build('light'),build('mine'),trip('lens'),assign('mill',-1),assign('pier',1),
                    night,trip('grove'),build('home'),night,trip('grove'),night,
                    assign('pier',-1),assign('mill',1),trip('depot'),night,night,night,build('light')]) {
    const t = act(s,a)
    assert.notEqual(t,s,JSON.stringify(a))
    assert.ok(isSave(t))
    s = t
  }
  assert.equal(s.day,lastDay)
  const n = forecast(s)
  const end = play(s,night)
  assert.equal(end.outcome,'rescued')
  assert.equal(end.people,6)
  assert.equal(end.stock.coal,n.coalForBeacon-5)
  assert.equal(play(end,night),end)
})

test('a dark lighthouse and an empty village are distinct endings',()=>{
  let s = newGame()
  for(let i=0;i<lastDay;i++) s=play(s,night)
  assert.equal(s.outcome,'dark')
  s = {...newGame(),jobs:{mill:0,mine:0,pier:0},stock:{wood:3,coal:0,fish:0}}
  assert.equal(forecast(s).logs,2)
  assert.equal(play(s,night).outcome,'abandoned')
})

test('arbitrary turns conserve workers, valid stocks and exact forecasts',()=>{
  let seed=812
  const pick = arr=>arr[(seed=seed*16807%2147483647)%arr.length]
  for (let i=0;i<350;i++) {
    let s = newGame()
    while (s.outcome==='playing') {
      for (let j=0;j<10;j++) {
        const work=pick(works)
        s=act(s,pick([assign(work,-1),assign(work,1),build(pick(sites)),trip(pick(routes)),
                     {type:'search',cache:pick(caches)},{type:'gift'},{type:'trade',resource:'coal'}]))
        assert.ok(isSave(s))
      }
      const before = JSON.stringify(s)
      const n = forecast(s)
      const next = play(s,night)
      assert.equal(JSON.stringify(s),before)
      assert.deepEqual(next.stock,n.stock)
      assert.ok(isSave(next))
      s=next
    }
  }
})

test('only visible sites can be built; level gates also unlock world destinations',()=>{
  let s={...newGame(),stock:{wood:150,coal:150,fish:150}}
  assert.equal(visible(s,'store'),true)
  assert.equal(visible(s,'clinic'),false)
  assert.equal(play(s,build('forge')),s)
  assert.equal(play(s,trip('wreck')),s)
  s=act(s,build('light'))
  assert.equal(visible(s,'clinic'),true)
  assert.equal(visible(s,'forge'),true)
  assert.equal(visible(s,'radio'),false)
  assert.equal(play(s,build('radio')),s)
  assert.equal(play(s,trip('summit')),s)
  const before=forecast(s)
  s=act(s,build('forge'))
  assert.equal(forecast(s).income.wood,before.income.wood+2)
  assert.equal(act(s,trip('summit')).stock.coal,s.stock.coal+12)
  s=act(act(s,trip('lens')),build('light'))
  assert.equal(visible(s,'radio'),true)
  assert.equal(play(s,trip('harbor')),s)
  s=act(s,build('radio'))
  assert.equal(tripLimit(s),2)
  s=act(s,trip('harbor'))
  assert.deepEqual(s.trips,['lens','harbor'])
  assert.equal(play(s,trip('grove')),s)
  const tomorrow=act(play(s,night),trip('depot'))
  assert.equal(play(tomorrow,trip('depot')),tomorrow)
  assert.ok(isSave(tomorrow))
})

test('parallel orders, one payment and one reward even across a reload',()=>{
  const a=play(newGame(),build('store'),1000)
  const b=play(a,trip('grove'),1000)
  assert.equal(b.stock.wood,14)
  assert.equal(b.stock.fish,7)
  assert.equal(countdown(b.sail,1199),'00:07')
  assert.equal(play(b,night,1500),b)
  assert.equal(play(b,build('light'),1500),b)
  assert.equal(play(b,trip('shoal'),1500),b)
  assert.equal(settle(b,4999),b)
  const c=settle(b,5000)
  assert.equal(c.levels.store,1)
  assert.equal(c.build,null)
  assert.equal(c.sail.target,'grove')
  assert.deepEqual(giftAmount(c),{wood:5,coal:3,fish:3})
  const d=restore(JSON.parse(JSON.stringify(c)))
  assert.equal(d.sail,null)
  assert.deepEqual(d.trips,['grove'])
  assert.equal(d.stock.wood,23)
  assert.equal(settle(d,20000),d)
  assert.equal(restore(d),d)
  assert.ok(isSave(d))
  assert.equal(isSave({...b,build:{...b.build,end:10}}),false)
})

test('daily supply, distinct island caches, trade, captain skills and a single boost',()=>{
  const initial=newGame()
  const a=play(initial,{type:'gift'})
  assert.equal(a.stock.wood,21)
  assert.equal(play(a,{type:'gift'}),a)
  assert.equal(play(a,night).gift,false)
  const b=play(a,{type:'search',cache:'hangar'})
  assert.equal(b.stock.wood,28)
  assert.equal(play(b,{type:'search',cache:'hangar'}),b)
  assert.deepEqual(play(b,night).found,['hangar'])
  const c=play(b,{type:'trade',resource:'fish'})
  assert.deepEqual(c.stock,{wood:24,coal:14,fish:14})
  const d=play(c,{type:'hero',hero:'lars'})
  assert.equal(heating(d),heating(c)-1)
  assert.equal(tripCost(d,'grove'),tripCost(c,'grove')+1)
  const e=play(play(d,build('light'),1000),{type:'boost',queue:'build'},1234)
  assert.equal(e.levels.light,2)
  assert.equal(e.boosts,0)
  const f=play(e,trip('lens'),1000)
  assert.equal(play(f,{type:'boost',queue:'sail'},2000),f)
  assert.equal(settle(f,11000).lens,true)
})

test('clinic protects residents and v0.1 saves keep visited sites and jobs',()=>{
  const a=act(act(newGame(),build('light')),build('clinic'))
  const b={...a,stock:{fish:0,wood:0,coal:0},jobs:{...a.jobs,pier:1}}
  assert.equal(forecast(b).saved,1)
  assert.equal(play(b,night).people,4)
  const {found,trips,build:job,sail,hero,gift,boosts,levels,...old}=newGame()
  const v1={...old,day:3,levels:{light:2,home:1,mill:1,mine:1,pier:1},trip:'grove'}
  const s=restore(v1)
  assert.equal(s.day,3)
  assert.deepEqual(s.trips,['grove'])
  assert.equal(s.levels.light,2)
  assert.equal(s.levels.clinic,0)
  assert.deepEqual(s.jobs,v1.jobs)
  assert.ok(isSave(s))
})
