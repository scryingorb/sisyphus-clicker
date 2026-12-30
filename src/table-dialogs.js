import {mountain, format, COLLECTION, cosmeticUnlocked, ACHIEVEMENTS, STORIES, WORKERS, UPGRADES, TIER_UPGRADES, DIVINE, purchasePreview, crossDescription, favorGain, prestigeRequirement} from './progression.js'
import {clickSpinEnergy, reelOdds, COMBINATIONS, FATES} from './casino.js'
import {casinoRewardScale} from './casino-rewards.js'
import {RELICS} from './relics.js'
import {value, compact} from './table-view.js'

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const btn=(k,label,mode='',off=false)=>`<button type="button" id="${['settings','paytable','odds','rules'].includes(k)?'panel-'+k:k}" data-key="${k}" class="${mode}" ${off?'disabled':''}>${esc(label)}</button>`
const buttons=(...nodes)=>`<div class="buttons">${nodes.join('')}</div>`
const p=t=>`<p>${esc(t)}</p>`,h=t=>`<h2>${esc(t)}</h2>`
const row=(a,b)=>`<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`
const head=(a,b)=>btn('dismiss','×','close')+`<small>${esc(a)}</small><h1 id="panel-title">${esc(b)}</h1>`
const end=()=>buttons(btn('resume','Back to casino','primary'))
function dialogBody(name,s,ui,settings,results,unsaved,extra){
 const amount=[1,10,'max'][ui.qty], i=Number(name.slice(-1))
 if(name==='pause')return head('Sisyphus','Game paused')+p(extra||`${mountain(s).name} · ${value(s.climbPushes)}%`)+buttons(btn('resume','Resume','primary'),btn('settings','Settings'))
 if(name==='away')return head('While you were away','Welcome back')+p(extra)+end()
 if(name==='settings'){
 const checkbox=(id,label)=>`<label>${label}<input type="checkbox" id="${id}" ${settings[id]?'checked':''}></label>`
 const volume=(id,label)=>`<label>${label}<input id="${id}" type="range" min="0" max="100" value="${Math.round(settings[id]*100)}"></label>`
 return head('Preferences','Settings & saves')+checkbox('muted','Mute sound')+volume('volume','Master volume')+volume('sfxVolume','Sound effects')+checkbox('reducedMotion','Reduce motion')+h('Save data')+p(unsaved?'Local saving is unavailable. Export to keep progress.':'Progress saves automatically on this device.')+buttons(btn('export','Export save'),btn('import','Import save'))+'<p role="status" id="backup"></p>'+buttons(btn('restart','Reset progress','danger'),btn('resume','Back to casino','primary'))
 }
 if(name==='restart')return head('Reset save','Begin again?')+p('This permanently clears your climbs, workers, spins, dice and Favor on this device.')+buttons(btn('settings','Cancel'),btn('reset-confirm','Clear progress','danger'))
 if(name==='import')return head('Import save','Replace this game?')+p(extra)+p('The selected file will replace your current progress.')+buttons(btn('settings','Cancel'),btn('import-confirm','Import','primary'))
 if(name==='paytable'){
 const odds=reelOdds(),base=casinoRewardScale(s).base
 return head('Olympus','Pay table')+p('Match symbols anywhere. Every spin pays Obols and moves the boulder. Stop reveals the settled result sooner.')+row('Base payout',`${value(base)} Obols`)+Object.entries(COMBINATIONS).map(([k,v])=>row(v.label,`${v.factor}×  ·  ${(odds[k]*100).toFixed(2)}%`)).join('')+p('Five independent reels draw from eight equal symbols. An extra 0.3% chance aligns all five on a player spin. The odds above include that chance.')+h('Jackpot')+p('Earn 1 point per spin. From Mountain 4, checkpoints add 5 and summits add 10. At 100 points you win an extra payout. A player spin that crosses 100 pays a bonus of 20× its base.')+h('Recent payouts')+(results.length?results.map(v=>p(v.caption+' · '+v.detail)).join(''):p('Your spins and checkpoints will appear here.'))+end()
 }
 if(name==='rules')return head('Casino clicker','How to play')+h('Spin for height')+p('Tap Spin or press Enter. Obols buy stronger pushes and workers. Rapid uses up to 10 stored spins and shows one combined result.')+h('Connect three wins')+p('Get a pair or better on three spins in a row to earn a free spin. Push once to collect all saved streak prizes. An unmatched spin clears the three diamonds but keeps earned prizes.')+h('Push for spins')+p(`Tap the slope, hold Push or use Space. Each push adds ${value(clickSpinEnergy(s))} energy. At 100 you earn a spin. Workers earn energy and climb while you’re away.`)+h('Defiance and dice')+p('After 12 pushes, gain a die and 12 seconds of stronger workers and push energy. Defiance can charge again after 60 seconds. Tap the mountain icon or Live climb to watch the crew.')+buttons(btn('paytable','Pay table'),btn('odds','Die odds'),btn('resume','Play','primary'))
 if(name==='odds')return head('Fortune','Tyche’s Die')+p('Defiance gives one die. Bank the current prize or roll to increase it. A miss loses only this die’s unbanked prize.')+row('3+  ·  4 in 6','1 → 2 spins')+row('4+  ·  3 in 6','2 → 4 spins')+row('5+  ·  2 in 6','4 → 12 spins')+p('Twelve spins bank automatically. The chance of winning all three rolls is 1 in 9.')+end()
 if(name==='stats'){
 const outfits=COLLECTION.map((item,index)=>{
   const picked=s.cosmetics.includes(item.id),unlocked=cosmeticUnlocked(s,item.id)
   return btn('wear'+index,item.name+(unlocked?picked?' ✓':'':` · ${item.at} summits`),picked?'primary':'',!unlocked||picked)
 })
 return head('Your record','The eternal ascent')+row('Current mountain',mountain(s).name)+row('Climbs this run',`${s.runSummits} / ${prestigeRequirement(s)}`)+row('Lifetime summits',format(s.completedClimbs))+row('Pushes',format(s.totalPushes))+row('Player spins',format(s.activeSpins))+row('Streak prizes',format(s.streakWins))+row('Jackpots',format(s.jackpotWins))+row('Lifetime Obols',format(s.earned))+row('Dice in hand',format(s.dice))+row('Stored Favor',format(s.favor))+h('Wardrobe')+p('Equip a look to see it in the live climb.')+buttons(...outfits.slice(0,3))+buttons(...outfits.slice(3))+`<details><summary>Achievements · ${s.achievements.length} / ${ACHIEVEMENTS.length}</summary>${ACHIEVEMENTS.map(a=>row(a.name,s.achievements.includes(a.name)?'Complete':a.description)).join('')}</details><details><summary>Stories · ${s.discoveries.length}</summary>${STORIES.filter(a=>s.discoveries.includes(a.title)).map(a=>h(a.title)+p(a.text)).join('')||p('Reach the first summit to meet Charon.')}</details>`+buttons(btn('rules','Guide'),btn('paytable','Payouts'),btn('resume','Back','primary'))
 }
 if(name==='prestige'){
   const favor=favorGain(s)
   return head('Gods','Prestige')+row('Summits this run',`${s.runSummits} / ${prestigeRequirement(s)}`)+row('Favor gained',favor)+p('Return to Mountain 1. Lose Obols, workers, training and ordinary upgrades. Keep divine upgrades, spins, dice, relics, looks and lifetime records.')+buttons(btn('resume','Cancel'),btn('prestige-confirm',favor?`Prestige for ${favor} Favor`:'More summits needed','primary',!favor))
 }
 if(name==='fate')return head('Gods','Choose a blessing')+p(s.blessingRemaining>0?`${s.blessing} · ${Math.ceil(s.blessingRemaining)}s left`:`${s.fatePending} available. Reach every fifth summit from Mountain 5 to earn a choice.`)+FATES.map((f,j)=>buttons(btn('bless'+j,f.name,'',!s.fatePending||s.blessingRemaining>0))+p(f.effect)).join('')+end()
 if(name.startsWith('detail')){
   const kind=ui.tab===0?'worker':ui.training?'tier':'upgrade'
   const item=[ui.tab===0?WORKERS:[],ui.training?TIER_UPGRADES:UPGRADES,RELICS,DIVINE][ui.tab][i]
   if(!item)return head('Workers','Training')+p('Each level permanently improves one tier for this run.')+buttons(btn('training','View training','primary'))
   let z=head(['Workers','Upgrades','Relics','Gods'][ui.tab],item.name||item)
   if(ui.tab<=1){
     const offer=purchasePreview(s,kind,i,amount)
     if(kind==='worker'){
       const count=s.workers[i],next=[10,25,50,100].find(x=>x>count)
       z+=p(item.description)+row('Hired',count)+(next?row('Double power at',next):'')+p(crossDescription(i))
     }else z+=p(item.effect||'+50% output per level for '+WORKERS[i].name)
     if(!offer.count)return z+p(offer.reason)+end()
     z+=row('Cost',compact(offer.cost)+' Obols')+row('Workforce',`${value(offer.beforePower)} → ${value(offer.afterPower)}`)+row('Push',`${value(offer.beforeClick)} → ${value(offer.afterClick)}`)+row('Idle Obols/s',`${value(offer.beforeIncome)} → ${value(offer.afterIncome)}`)
     if(kind==='upgrade'&&i===1)z+=row('Gravity',`${value(100*offer.beforeGravity)}% → ${value(100*offer.afterGravity)}%`)
     if(offer.reason)return z+p(offer.reason)+end()
     return z+buttons(btn('resume','Back'),btn('purchase'+i,`Buy ${offer.count}`,'primary'))
   }
   if(ui.tab===2)z+=p(item.description)+row('Cost',compact(item.cost)+' Obols')+row('Relic slots',s.activeRelics.length+' / 2')+p(`Available at ${item.at} lifetime summits.`)
   else z+=p(['+20% manual impulse','+20% worker power','+20% height earnings','+0.25× Defiance worker multiplier'][i]+' per level, carried across prestige.')+row('Next level',compact(2**(s.divine[i]+1))+' Favor')
   return z+end()
 }
 return head('Olympus','The ascent')+end()
}

export {dialogBody}
