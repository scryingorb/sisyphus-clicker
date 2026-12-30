import './table.css'
import sceneArt from './assets/ascent.png'
import symbols from './assets/symbols.png'
import { loadState, saveState, SAVE_KEY, newState } from './state.js'
import { GameSession } from './session.js'
import { settleAndSave } from './simulation.js'
import { GameScene } from './scene.js'
import { BoulderAudio } from './audio.js'
import { Cabinet, rollOffset } from './cabinet.js'
import { tableView, value, size, compact } from './table-view.js'
import { PushInput } from './push-input.js'
import { playDie, PRIZES } from './tyche.js'
import { startTable } from './streak.js'
import { chooseFate, FATES } from './casino.js'
import { RELICS, acquireRelic, selectRelic } from './relics.js'
import { discover, quote, buy, buyDivine, prestige, manualPower, mountain, WORKERS, UPGRADES, TIER_UPGRADES, DIVINE, COLLECTION, cosmeticUnlocked, format } from './progression.js'
import { dialogBody } from './table-dialogs.js'
import { updateSvgLayer } from './svg-update.js'


const $=id=>document.getElementById(id)
const root=$('game'),board=$('board'),panel=$('panel'),canvas=$('trail-view')
$('scene').setAttribute('href',sceneArt)
$('sprites').setAttribute('href',symbols)
let storage, fresh=true
try { storage=window.localStorage; fresh=!storage.getItem(SAVE_KEY) }catch{}
const s=loadState(storage)
if(fresh)startTable(s,crypto.getRandomValues(new Uint32Array(3)))
const game=new GameSession(s)
const settings={muted:false,volume:.35,sfxVolume:.8,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}
let closeFraming=false
try{
 const old=JSON.parse(storage.getItem('sisyphus-settings-v1')||'null')
 if(old&&typeof old.muted==='boolean')settings.muted=old.muted
 if(old&&Number.isFinite(old.volume))settings.volume=Math.min(1,Math.max(0,old.volume))
 closeFraming=storage.getItem('sisyphus-framing')==='close'
}catch{}
Object.assign(settings,s.settings)
const away=settleAndSave(s,storage)
const audio=new BoulderAudio(settings)
const ui={tab:0,qty:0,deck:false,training:false,closeFraming}
const mobile=matchMedia('(max-width: 800px) and (orientation:portrait), (max-width:590px)')
let scene=null,toastUntil=0,noteUntil=0,feedbackUntil=0,previousFrame=0,lastPaint=0,lastSave=0,unsaved=false
let dialogName='',pending=null,announcement='',checked=0,lastGold=0,heldPointer=null
let frozen=null,lastSceneDraw=-Infinity
function tell(text,duration=2.25){
 $('toast').textContent=text
 $('toast').hidden=!text
 toastUntil=game.time+duration
}
function save(){
 s.settings={...settings}
 const ok=saveState(storage,s,game.paused?s.lastSeen||Date.now():Date.now())
 if(!ok&&!unsaved)tell('Local saving unavailable. Export a backup in Settings.',5)
 unsaved=!ok
 lastSave=game.time
}
function burst(big=false){
 if(settings.reducedMotion||mobile.matches&&ui.deck)return
 const target=$('sparks')
 for(let i=0;i<(big?38:14);i++){
  const part=document.createElement('i')
  part.style.left=(mobile.matches?50:34.5)+'%'
  part.style.top=(mobile.matches?44:56)+'%'
  part.style.setProperty('--dx',((Math.random()-.5)*(mobile.matches?300:600))+'px')
  part.style.setProperty('--dy',((Math.random()-.62)*(mobile.matches?210:320))+'px')
  part.style.setProperty('--c',['#ffe39a','#f99842','#c891ff','#fff4ea'][i%4])
  target.append(part);setTimeout(()=>part.remove(),1050)
 }
}
const cabinet=new Cabinet(game,{
 save,
 checkpoint(auto){if(!cabinet.active)tell(`Checkpoint · +${value(auto.total)} Obols`);audio.cue(auto.jackpot?'jackpot':'milestone')},
 start(event){
   scene?.deferCasinoPush(event.push)
   audio.cue('reelStart')
   paint()
 },
 land(i){audio.reelStop(i)},
 finish(e,result){
   frozen=null
   scene?.revealCasinoPush(game.time)
   const big=e.jackpot||e.mega||e.jackpotTotal||e.count>=4&&!e.batch
   audio.cue(big?'jackpot':e.count>=2?'power':'consolation')
   if(big||e.count>=2){scene?.celebrate(big?'jackpot':'combo',undefined,game.time);burst(big)}
   announcement=result.caption+' · '+result.detail
   $('announce').textContent=announcement
   feedbackUntil=game.time+6
   paint()
 }
})
const cache=new Map()
let phone=null
function fitScene(){
 // The original animated mountain is the playing field, never a toggleable decoration.
 canvas.hidden=false
 if(!scene){
   const atlas=new Image()
   atlas.src=symbols
   const portraits=[0,1,2,3].map(index=>({atlas,index}))
   scene=new GameScene(canvas,s,portraits)
   scene.arcadeFraming=true;scene.compactNotifications=true
 }
 scene.reduced=settings.reducedMotion
 scene.tableFraming=true
 scene.closeFraming=ui.closeFraming
 scene.resize()
 scene.draw(game.time*1000,game.resetElapsed)
}
function paint(){
 const m=mobile.matches
 if(m!==phone){
   phone=m
   root.classList.toggle('phone',m)
   for(const node of [board,$('backdrop')])node.setAttribute('viewBox','0 0 '+size(m).join(' '))
   fitScene()
 }
 const receipt=cabinet.active
 // Delay visible reward until the last reel lands. Engine settlement already happened.
 const snapshot=frozen&&cabinet.busy?frozen:null
 ui.wallet=snapshot?Math.min(s.obols,snapshot.obols):s.obols
 ui.stock=snapshot?snapshot.spins:s.spins
 ui.jackpot=snapshot?snapshot.jackpotMeter:s.jackpotMeter
 ui.streak=snapshot?snapshot.matchStreak:s.matchStreak
 ui.height=snapshot?snapshot.height:s.climbPushes
 ui.symbols=receipt?.symbols??cabinet.lastSymbols
 ui.spinning=cabinet.busy
 ui.muted=settings.muted
 ui.result=game.time<feedbackUntil?cabinet.result:null
 if(game.time>noteUntil)ui.dieNote=''
 document.body.classList.toggle('still',settings.reducedMotion)
 const view=tableView(s,ui,m)
 for(const [id,entry] of cache)if(!(id in view)){entry.node.remove();cache.delete(id)}
 for(const [id,html] of Object.entries(view)){
   let entry=cache.get(id)
   if(!entry){
     const group=document.createElementNS('http://www.w3.org/2000/svg','g')
     group.id='layer-'+id
     ;(id==='background'||id==='vista'?$('backdrop'):$('layers')).append(group)
     entry={node:group}
     cache.set(id,entry)
   }
   if(entry.html===html)continue
   const old=entry.node.contains(document.activeElement)?document.activeElement.id:null
   updateSvgLayer(entry.node,html)
   entry.html=html
   if(old&&document.activeElement?.id!==old)$(old)?.focus({preventScroll:true})
 }
 lastPaint=game.time
}
function reels(){
 if(!cabinet.active||settings.reducedMotion||mobile.matches&&ui.deck)return
 for(let i=0;i<5;i++){
   const y=rollOffset(cabinet.age,i)*(mobile.matches?69:118)
   $('wheel'+i)?.setAttribute('transform',`translate(0 ${y.toFixed(2)})`)
 }
 audio.reelTick()
}
function push(){
 const bonus=s.streakBank,boost=s.boost,stock=s.spins
 if(!game.push())return
 scene?.push(game.time*1000,1)
 audio.push({charge:s.defiance,boost:s.boost>0,intensity:1})
 if(!settings.reducedMotion){
   const fx=document.createElement('b')
   fx.textContent='+'+value(manualPower(s))
   fx.style.left=(mobile.matches?52:45)+'%';fx.style.top=(mobile.matches?18:25)+'%'
   $('sparks').append(fx);setTimeout(()=>fx.remove(),900)
 }
 if(bonus)tell(`Streak collected · +${compact(bonus)} ${bonus===1?'spin':'spins'}`)
 else if(!boost&&s.boost){tell('Defiance! +1 die and boosted energy for 12s');audio.cue('defiance')}
 else if(!stock&&s.spins){audio.cue('bank');tell('Spin ready',1)}
 if(stock!==s.spins)feedbackUntil=0
 save();paint()
}
const input=new PushInput(push)
function spin(rapid){
 if(cabinet.busy){if(!rapid)cabinet.finish();return}
 if(!s.spins&&!rapid){push();return}
 frozen={obols:s.obols,spins:Math.max(0,s.spins-(rapid?Math.min(10,s.spins):1)),jackpotMeter:s.jackpotMeter,matchStreak:s.matchStreak,height:s.climbPushes}
 if(!cabinet.spin(rapid))frozen=null
}
function die(action){
 const outcome=playDie(s,action)
 if(!outcome)return
 const {face,paid,complete}=outcome
 ui.dieNote=!complete?`Rolled ${face} · ${PRIZES[s.dieStage]} spins on the table`:paid?`Banked ${paid} spin${paid===1?'':'s'}`:`Rolled ${face} · No prize`
 audio.cue(paid?'bank':complete?'consolation':'risk')
 if(paid>=4)burst(true)
 noteUntil=game.time+4
 $('announce').textContent=ui.dieNote
 save()
}


function purchase(i){
 if(ui.tab===1&&!ui.training&&i===3){ui.training=true;return}
 if(cabinet.busy){tell('Finish the spin first');return}
 let ok=false,name='',message=''
 if(ui.tab<2){
   const kind=ui.tab===0?'worker':ui.training?'tier':'upgrade'
   const quantity=[1,10,'max'][ui.qty]
   const offer=quote(s,kind,i,quantity)
   if(offer.reason){tell(offer.reason);return}
   name=(kind==='worker'?WORKERS:kind==='tier'?TIER_UPGRADES:UPGRADES)[i].name
   ok=buy(s,kind,i,quantity)
   if(ok&&kind==='worker'){scene?.arrive(i,game.time);audio.cue('recruit')}
   message=`+${offer.count} ${name}`
 }else if(ui.tab===2){
   const relic=RELICS[i]
   name=relic.name
   if(s.relics.includes(relic.id)){
     ok=selectRelic(s,relic.id)
     message=ok?(s.activeRelics.includes(relic.id)?'Equipped ':'Unequipped ')+name:'Unequip another relic first'
   }else{
     ok=acquireRelic(s,relic.id)
     message=ok?name+' acquired':s.completedClimbs<BigInt(relic.at)?`Reach ${relic.at} lifetime summits`:`Need ${value(relic.cost-s.obols)} more Obols`
   }
 }else{
   name=DIVINE[i];ok=buyDivine(s,i)
   message=ok?`${name} · Level ${s.divine[i]}`:'Earn more Favor through prestige'
 }
 if(ok){audio.cue('purchase');discover(s);save()}
 tell(message||'Unavailable')
}
function show(name,extra=''){
 input.release()
 dialogName=name
 if(!game.paused){save();game.pause();audio.update(0,true)}
 panel.innerHTML=dialogBody(name,s,ui,settings,cabinet.results,unsaved,extra)
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 $('resume')?.focus({preventScroll:true})
}
function resume(){
 if(document.hidden)return
 panel.close();dialogName='';pending=null
 previousFrame=0;game.resume();audio.update(0,false)
 save();paint()
}
function resetPresentation(){
 frozen=null;feedbackUntil=noteUntil=0
 cabinet.reset();scene?.clearFeedback();scene?.finishReset()
 game.resetElapsed=s.isResetting?0:null
 ui.deck=false;ui.tab=0;ui.training=false;ui.qty=0;ui.dieNote=''
 tell('');fitScene();save();paint()
}
function toggleFraming(){
 ui.closeFraming=!ui.closeFraming
 try{storage.setItem('sisyphus-framing',ui.closeFraming?'close':'wide')}catch{}
 fitScene()
}
async function exportGame(){
 const json=JSON.stringify({...s,totalPushes:String(s.totalPushes),completedClimbs:String(s.completedClimbs)},null,2)
 let msg='Save exported.'
 try{
   if(window.desktop){if(!await window.desktop.exportSave(json))msg='Export canceled.'}
   else{
     const link=document.createElement('a')
     const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
     link.href=url;link.download='sisyphus-save.json';panel.append(link);link.click();link.remove()
     setTimeout(()=>URL.revokeObjectURL(url),2000)
   }
 }catch{msg='Could not write the save file.'}
 if($('backup'))$('backup').textContent=msg
}
$('import-file').addEventListener('change',async event=>{
 const file=event.target.files[0]
 event.target.value=''
 if(!file)return
 try{
   if(file.size>500000)throw Error()
   const raw=await file.text(),d=JSON.parse(raw)
   if(!/^\d+$/.test(String(d.totalPushes))||!/^\d+$/.test(String(d.completedClimbs))||!Number.isFinite(d.climbPushes)||d.climbPushes<0||d.climbPushes>100)throw Error()
   pending=loadState({getItem:()=>raw})
   if(pending.totalPushes!==BigInt(d.totalPushes)||pending.completedClimbs!==BigInt(d.completedClimbs)||pending.climbPushes!==d.climbPushes)throw Error()
   show('import',`${format(pending.totalPushes)} pushes · ${format(pending.completedClimbs)} lifetime summits`)
 }catch{pending=null;if($('backup'))$('backup').textContent='Choose a valid Sisyphus JSON save.'}
})
panel.addEventListener('input',event=>{
 const node=event.target
 if(!['muted','reducedMotion','volume','sfxVolume'].includes(node.id))return
 settings[node.id]=node.type==='checkbox'?node.checked:Number(node.value)/100
 if(scene)scene.reduced=settings.reducedMotion
 audio.update(0,true);save();paint()
})
panel.addEventListener('click',e=>{
 const key=e.target.closest('[data-key]')?.dataset.key
 if(!key)return
 audio.unlock()
 if(key==='resume'||key==='dismiss')resume()
 else if(key==='export')exportGame()
 else if(key==='import')$('import-file').click()
 else if(key==='reset-confirm'){
   game.restart();startTable(s,crypto.getRandomValues(new Uint32Array(3)))
   resetPresentation();resume()
 }else if(key==='import-confirm'&&pending){
   Object.assign(s,newState(),pending)
   s.lastSeen=Date.now()
   if(s.settings)Object.assign(settings,s.settings)
   resetPresentation();resume();tell('Save imported')
 }else if(key==='prestige-confirm'){
   if(!cabinet.busy&&prestige(s)){resetPresentation();resume();audio.cue('prestige');tell('Prestige · Divine upgrades retained')}
   else {resume();tell('Complete the spin and reach the required summit')}
 }else if(key.startsWith('bless')){
   if(chooseFate(s,FATES[Number(key.at(-1))].id)){resume();audio.cue('blessing');tell('Blessing active for 120s')}
 }else if(key.startsWith('wear')){
   const item=COLLECTION[Number(key.at(-1))]
   if(cosmeticUnlocked(s,item.id)){s.cosmetics[item.kind==='boulder'?0:1]=item.id;save();show('stats')}
 }else if(key==='training'){ui.training=true;resume()}
 else if(key.startsWith('purchase')){resume();purchase(Number(key.at(-1)));paint()}
 else show(key)
})
panel.addEventListener('cancel',e=>{e.preventDefault();resume()})
async function fullscreen(){
 try{
   if(window.desktop)await window.desktop.toggleFullscreen()
   else if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{tell('Fullscreen is unavailable here')}
}
function act(k){
 if(game.paused||!k)return
 audio.unlock()
 if(k==='spin-ready'||k==='rapid')spin(k==='rapid')
 else if(k==='push'||k==='slope')push()
 else if(k==='home'){ui.deck=false;fitScene()}
 else if(k==='trail')toggleFraming()
 else if(k==='mute'){settings.muted=!settings.muted;audio.update(0,false);save()}
 else if(k==='fullscreen')fullscreen()
 else if(/^tab\d$/.test(k)){ui.tab=Number(k.at(-1));ui.training=false;ui.qty=0;ui.deck=mobile.matches;fitScene()}
 else if(k==='back')ui.training=false
 else if(k.startsWith('qty'))ui.qty=Number(k.at(-1))
 else if(k.startsWith('buy'))purchase(Number(k.at(-1)))
 else if(k.startsWith('die-'))die(k.slice(4))
 else show(({jackpot:'paytable',defiance:'rules',help:'rules',wardrobe:'stats',records:'stats',strength:'stats',statsMobile:'stats'})[k]||k)
 paint()
}
const actionAt=target=>target?.closest?.('[data-action]:not(.off)')?.dataset.action
function isPush(k){return k==='push'||k==='slope'||k==='spin-ready'&&!s.spins&&!cabinet.busy}
board.addEventListener('pointerdown',e=>{
 if(e.button||!e.isPrimary||game.paused)return
 const key=actionAt(e.target)
 if(!key)return
 audio.unlock()
 board.setPointerCapture(e.pointerId)
 heldPointer={id:e.pointerId,key,x:e.clientX,y:e.clientY,holding:isPush(key)}
 if(heldPointer.holding){
   e.preventDefault();input.start(e.pointerId,game.time)
 }
})
board.addEventListener('pointerup',e=>{
 const held=heldPointer
 if(!held||held.id!==e.pointerId)return
 input.release(held.id);heldPointer=null
 if(!held.holding&&Math.hypot(held.x-e.clientX,held.y-e.clientY)<18)act(held.key)
})
for(const kind of ['pointercancel','lostpointercapture'])board.addEventListener(kind,e=>{
 if(heldPointer?.id===e.pointerId)heldPointer=null
 input.release(e.pointerId)
})
board.addEventListener('click',e=>{if(!e.detail)act(actionAt(e.target))})
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='F11'){e.preventDefault();if(!e.repeat)fullscreen();return}
 if(panel.open){
   if(e.code==='KeyP'&&dialogName==='pause'&&!e.repeat)resume()
   return
 }
 const target=actionAt(e.target)
 if(e.code==='Space'||e.code==='Enter'){
   e.preventDefault()
   if(e.repeat)return
   audio.unlock()
   if(e.code==='Space')input.start('space',game.time)
   else act(target||'spin-ready')
 }else if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){e.preventDefault();show('pause')}
})
window.addEventListener('keyup',e=>{if(e.code==='Space')input.release('space')})
function inactive(){
 input.release();heldPointer=null
 if(!panel.open)show('pause','Your progress is safe.')
}
window.addEventListener('blur',inactive)
window.desktop?.onPause(inactive)
document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()})
window.addEventListener('pagehide',save)
window.addEventListener('beforeunload',save)
window.addEventListener('resize',()=>{paint();fitScene()})
function frame(now){
 const delta=previousFrame?Math.max(0,(now-previousFrame)/1000):0
 previousFrame=now
 if(!game.paused){
   const prior=game.time
   const summit=game.tick(delta)
   if(summit){
     scene?.finishReset();audio.cue('summit')
     tell('Summit '+s.runSummits+' · '+mountain(s).name)
     save()
   }
   if(!lastGold&&s.goldenBoost){tell('Golden Boulder · 20s power boost');audio.cue('golden')}
   lastGold=s.goldenBoost
   input.tick(game.time,game.paused||s.isResetting)
   cabinet.tick(game.time-prior,settings.reducedMotion)
   if(game.time-checked>=.35||game.time<checked){
     const old=s.achievements.length;discover(s)
     if(old<s.achievements.length){tell(s.achievements.at(-1)+' · Free spin');save()}
     checked=game.time
   }
   if(game.time>=toastUntil)$('toast').hidden=true
   if(game.time-lastPaint>=.10)paint()
   reels()
   if(scene&&(game.time-lastSceneDraw>=1/30||game.time<lastSceneDraw)){
     scene.draw(game.time*1000,game.resetElapsed);lastSceneDraw=game.time
   }
   audio.update(s.isResetting?0:s.boulderVelocity,false)
   if(game.time-lastSave>=1)save()
 }
 requestAnimationFrame(frame)
}
game.resume()
paint()
save()
if(away.seconds>60&&(away.obols>0||away.mountains>0||away.spins>0)){
 show('away',`+${value(away.obols)} Obols · +${compact(away.spins)} spins · ${away.mountains} summits`)
}
requestAnimationFrame(frame)
