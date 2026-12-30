import test from 'node:test'
import assert from 'node:assert/strict'
import {newState, saveState, loadState} from '../src/state.js'
import {GameSession} from '../src/session.js'
import {Cabinet, rollOffset, stopTime} from '../src/cabinet.js'
import {startTable,advanceStreak} from '../src/streak.js'
import {settleOffline} from '../src/simulation.js'
import {startSpinBatch} from '../src/casino-batch.js'
import {tableView} from '../src/table-view.js'
import {dialogBody} from '../src/table-dialogs.js'

const fresh=()=>{const s=newState();startTable(s,[92351,1578,924]);return s}
function reload(s){
 let raw
 const storage={getItem:()=>raw,setItem:(_,v)=>raw=v}
 saveState(storage,s,3000)
 return loadState(storage)
}
function events(){
 const counts={start:0,finish:0,save:0,land:0,checkpoint:0}
 const handlers=Object.fromEntries(Object.keys(counts).map(k=>[k,()=>counts[k]++]))
 return {handlers,counts}
}
test('free opening is immediate and never a reload or prestige reward',()=>{
 const s=fresh()
 assert.equal(s.spins,3)
 assert.equal(startTable(s,[1,2,3]),false)
 const g=new GameSession(s);g.resume()
 const table=new Cabinet(g,events().handlers)
 assert.ok(table.spin())
 table.finish()
 assert.equal(s.activeSpins,1)
 assert.ok(s.obols>0&&s.climbPushes>0)
 s.spins=0
 const loaded=reload(s)
 assert.equal(startTable(loaded,[1,2,3]),false)
 assert.equal(loaded.spins,0)
})
test('a match streak banks a push-only spin and a miss only clears partial streaks',()=>{
 const s=fresh()
 for(let i=0;i<2;i++)assert.equal(advanceStreak(s,2),false)
 assert.equal(reload(s).matchStreak,2)
 advanceStreak(s,1)
 assert.equal(s.matchStreak,0)
 for(const count of [2,3,5,2,1])advanceStreak(s,count)
 const saved=reload(s)
 assert.equal(saved.streakBank,1);assert.equal(saved.spins,3)
 settleOffline(saved,13000)
 const g=new GameSession(saved)
 assert.equal(g.push(),false);assert.equal(saved.spins,3)
 g.resume();assert.ok(g.push());assert.equal(saved.spins,4)
 assert.equal(saved.streakBank,0);assert.equal(reload(saved).streakBank,0)
 assert.equal(g.push(),false);assert.equal(saved.spins,4)
})
test('a rapid streak waits for a push even after the completed batch is reloaded',()=>{
 const s=fresh()
 s.casinoTestLuck='good'
 startSpinBatch(s)
 assert.equal(s.spins,0)
 assert.equal(s.streakBank,1);assert.equal(s.activeSpins,3)
 assert.equal(s.pendingReels[0].bonusSpins,1)
 const saved=reload(s)
 const g=new GameSession(saved),e=events(),c=new Cabinet(g,e.handlers)
 g.resume();c.tick(.2);c.finish()
 assert.match(c.result.detail,/Push to claim/)
 assert.equal(saved.activeSpins,3);g.push();assert.equal(saved.spins,1)
})
test('pause, stop and resume of a pending spin reveal the same payout exactly once',()=>{
 const s=fresh(),g=new GameSession(s),e=events(),c=new Cabinet(g,e.handlers)
 assert.equal(c.spin(),false)
 g.resume();c.spin()
 const balance=s.obols,height=s.climbPushes
 assert.equal(e.counts.start,1);assert.equal(s.pendingReels.length,1)
 g.pause();c.tick(5);c.finish();assert.equal(c.age,0)
 const saved=reload(s),restored=new GameSession(saved),d=new Cabinet(restored,e.handlers)
 restored.resume();d.tick(.1);d.spin();d.finish();d.tick(3)
 assert.equal(e.counts.finish,1)
 assert.equal(saved.activeSpins,1);assert.equal(saved.obols,balance)
 assert.equal(saved.climbPushes,height);assert.equal(saved.pendingReels.length,0)
 assert.equal(saved.spins,2)
})
test('five wheels settle on center in sequence and reduced motion skips animation',()=>{
 const g=new GameSession(fresh()),e=events(),c=new Cabinet(g,e.handlers)
 g.resume();c.spin()
 for(let i=0;i<5;i++){
  assert.equal(rollOffset(stopTime(i),i),0)
  c.tick(stopTime(i)-c.age+.001)
  assert.equal(e.counts.land,i+1)
 }
 assert.equal(e.counts.finish,1)
 c.spin();c.tick(.2,true)
 assert.equal(e.counts.land,5);assert.equal(e.counts.finish,2)
})
test('desktop and mobile views support empty, busy, shop, dice, late-game and all panel states',()=>{
 const s=fresh()
 for(const m of [false,true])for(const deck of [false,true])for(let step=0;step<6;step++){
  Object.assign(s,{spins:step,dice:step,dieStage:step%3,runSummits:step*6,workers:[0,2,8,40],obols:step*1234})
  const ui={deck,tab:step%4,qty:step%3,training:step===5,stock:step,spinning:step===4,wallet:s.obols,height:step*12,jackpot:step,streak:step%3}
  const layers=tableView(s,ui,m)
  assert.ok(layers.vista && layers.mountain,'live mountain stays mounted on every shop tab')
  assert.match(layers.mountain,/id="slope"/,'mountain remains an input target')
  const svg=Object.values(layers).join('')
  assert.doesNotMatch(svg,/undefined|NaN|Infinity/)
  const ids=[...svg.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1])
  assert.equal(ids.length,new Set(ids).size,'all ids are unique')
  if(!m||!deck)assert.equal(ids.filter(x=>x.startsWith('wheel')).length,5)
  for(const name of ['stats','paytable','rules','prestige','odds','fate','settings','detail0','detail1','detail2','detail3']){
    const html=dialogBody(name,s,ui,{volume:.25,sfxVolume:.35},[],false)
    assert.doesNotMatch(html,/undefined|NaN|Infinity/)
  }
 }
})

test('smallest opening payout stays visible through the reveal, then gravity returns',()=>{
 const s=Object.assign(fresh(),{casinoTestLuck:'poor'})
 const g=new GameSession(s), c=new Cabinet(g,events().handlers)
 g.resume()
 c.spin()
 const award=s.climbPushes
 assert.ok(award>0&&s.obols<1)
 for(let i=0;i<85;i++){g.tick(1/60);c.tick(1/60)}
 assert.equal(c.active,null)
 assert.equal(s.climbPushes,award)
 assert.match(c.result.caption,/0\.82 Obols/)
 assert.match(tableView(s,{wallet:s.obols,stock:s.spins,height:award,jackpot:1,streak:0}).header,/>0\.82</)
 const again=reload(s)
 assert.ok(again.reelGrip>0 && again.reelGrip<1.1)
 for(let i=0;i<90;i++)g.tick(1/60)
 assert.ok(s.climbPushes<award)
 assert.equal(s.reelGrip,0)
})

test('banked matches survive interruptions and grant no offline presses',()=>{
 const state=fresh()
 for(let i=0;i<9;i++)advanceStreak(state,3)
 const saved=reload(state)
 assert.equal(saved.streakBank,3)
 settleOffline(saved,saved.lastSeen+3600000)
 assert.equal(saved.spins,3)
 assert.equal(saved.streakBank,3)
 const game=new GameSession(saved)
 game.resume();game.push()
 assert.equal(saved.spins,6)
 assert.equal(saved.streakBank,0)
})
