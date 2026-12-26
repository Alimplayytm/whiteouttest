import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame, play, isSave, forecast, free, lastDay, works} from '../src/game.ts'

const night = {type:'night'}
const build = site=>({type:'build',site})
const trip = route=>({type:'trip',route})
const assign = (work,amount)=>({type:'assign',work,amount})

test('one trip per day; housing, lens and crews constrain actions',()=>{
  const s = newGame()
  for (const a of [trip('camp'),trip('lens'),assign('mill',1)]) assert.equal(play(s,a),s)
  const t = play(play(s,build('home')),trip('camp'))
  assert.equal(free(t),2)
  assert.equal(play(t,trip('grove')),t)
  assert.equal(free(play(t,assign('mine',1))),1)
  assert.equal(s.people,6)
  assert.equal(play(t,night).trip,null)
  const u = play(s,build('light'))
  const funded = {...u,stock:{wood:50,coal:50,fish:50}}
  assert.equal(play(funded,build('light')),funded)
  assert.equal(play(play(funded,trip('lens')),build('light')).levels.light,3)
})

test('full rescue from default balance, including the final beacon expense',()=>{
  let s = newGame()
  for (const a of [build('light'),build('mine'),trip('lens'),assign('mill',-1),assign('pier',1),
                    night,trip('grove'),build('home'),night,trip('grove'),night,
                    assign('pier',-1),assign('mill',1),trip('depot'),night,night,night,build('light')]) {
    const t = play(s,a)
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
        s=play(s,pick([assign(work,-1),assign(work,1),build(pick(['light','home',...works])),
                        trip(pick(['grove','depot','camp','lens']))]))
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
