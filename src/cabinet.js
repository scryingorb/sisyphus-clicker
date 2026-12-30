import { spinEarned } from './casino.js'
import { startSpinBatch } from './casino-batch.js'
import { nextReveal, completeReveal, takeCheckpoints } from './reel-presentation.js'
import { value } from './table-view.js'
import { format } from './progression.js'

const stopTime = i => .58 + i * .19
const duration = stopTime(4)
function rollOffset(age, wheel) {
  const t = Math.min(1, age / stopTime(wheel))
  const distance = (3 + Math.floor(wheel / 2)) * 3
  // Strip repeats every three symbols. Decelerate to an exact center.
  const at = (1 - (1-t)**2) * distance
  return (at + 1.5) % 3 - 1.5
}
function receipt(e){
 const money=value(e.total+e.jackpot), bonus=e.bonusSpins||Number(e.freeSpin||0)
 const name=e.mega?'Mega jackpot':e.jackpot||e.jackpotTotal?'Jackpot':e.batch?`${e.count} spins`:e.label||'Reels'
 const distance=e.distance??e.push?.distance
 const line=distance?`+${value(distance)} m`:e.batch?'Batch complete':'Reward collected'
 const extra=bonus?`${bonus} bonus ${bonus===1?'spin':'spins'} · Push to claim`:e.effect?`${({click:'Push',worker:'Crew',earn:'Obols'})[e.effect]} ×${format(e.strength)} for ${e.duration}s`:''
 return {caption:`${name}   ·   +${money} Obols`,detail:[line,extra].filter(Boolean).join('   ·   ')}
}
// Only this class consumes receipts. Rewards and randomness belong to the engine.
// Neither stopping, skipping nor restoring a reveal can rerun its payment.
class Cabinet {
 constructor(session,events){
   this.game=session
   this.events=events
   this.reset()
 }
 reset(){
   this.active=null
   this.age=0
   this.results=[]
   this.result=null
   this.stopped=0
   this.lastSymbols=this.game.state.lastSymbols
 }
 get busy(){ return !!(this.active || this.game.state.spinBatch) }
 spin(rapid=false){
   const s=this.game.state
   if(this.game.paused||s.spinBatch)return false
   if(this.active){
     if(!rapid)this.finish()
     return false
   }
   this.pump()
   if(this.busy||s.isResetting||s.spins<1)return false
   const e=rapid?startSpinBatch(s):spinEarned(s)
   if(!e)return false
   this.events.save()
   this.pump()
   return true
 }
 pump(){
   const s=this.game.state
   if(this.active||this.game.paused)return
   const auto=takeCheckpoints(s)
   if(auto){
     this.remember({caption:`${auto.jackpot?'Jackpot':'Checkpoint'} · +${value(auto.total)} Obols`,detail:`${auto.count} automatic reward${auto.count===1?'':'s'}`})
     this.events.checkpoint(auto)
   }
   const next=nextReveal(s)
   if(!next)return
   this.active=next
   this.stopped=0
   this.age=0
   this.result=null
   this.events.start(next)
 }
 remember(line){
   this.results.unshift(line)
   if(this.results.length>12)this.results.pop()
 }
 finish(){
   const event=this.active
   if(!event||this.game.paused)return
   this.active=null
   if(!completeReveal(this.game.state,event))return
   if(event.symbols.length===5)this.lastSymbols=event.symbols
   this.result=receipt(event)
   this.remember(this.result)
   this.events.save()
   this.events.finish(event,this.result)
 }
 tick(dt,reduced=false){
   if(this.game.paused)return
   this.pump()
   if(!this.active)return
   this.age+=dt
   if(!reduced)while(this.stopped<5 && this.age>=stopTime(this.stopped))this.events.land(this.stopped++)
   if(this.age>=(reduced?.16:duration))this.finish()
 }
}

export {Cabinet, rollOffset, stopTime, receipt}
