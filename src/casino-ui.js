import {startSpinBatch} from './casino-batch.js';
import { comboTiming } from './feedback.js';
import { takeCheckpoints, nextReveal, completeReveal, reelMotion } from './reel-presentation.js';
import { COMBINATIONS,SYMBOLS,SYMBOL_NAMES,FATES,chooseFate,spinEarned,reelOdds,clickSpinEnergy,workerSpinEnergy } from './casino.js';
import { relicIcon } from './relic-art.js';
import { comboRows } from './combo-ui.js';
import { format } from './progression.js';
const extra={lyre:'<path d="M14 10Q8 41 32 48Q56 41 50 10M19 12H45M22 15V41M32 15V46M42 15V41M25 48V55H40" fill="none" stroke="#ffd166" stroke-width="5"/><path d="M12 8H22M42 8H52" stroke="#a77bff" stroke-width="5"/>',trident:'<path d="M32 6V58M12 13V28Q32 45 52 28V13M7 19L12 9L17 19M27 13L32 3L37 13M47 19L52 9L57 19" fill="none" stroke="#55e6f2" stroke-width="4"/><path d="M24 48H40" stroke="#ffd166" stroke-width="4"/>',laurel:'<path fill="#7be495" d="M27 54C5 43 9 15 25 8L21 20 14 23 23 27 15 33 25 36 22 43 31 49Zm10 0C59 43 55 15 39 8l4 12 7 3-9 4 8 6-10 3 3 7-9 6Z"/><path fill="#ffd166" d="m32 15 4 9 10 1-8 7 2 10-8-5-8 5 2-10-8-7 10-1Z"/>',boulder:'<path fill="#ada3bd" stroke="#ffd166" stroke-width="3" d="m19 7 25 1 13 19-4 23-24 9L9 46 5 24Z"/><path fill="none" stroke="#5a456b" stroke-width="5" d="m20 10 10 15-5 10 17 16"/>',flame:'<path fill="#ffaa33" d="M34 3c4 17 20 20 20 35 0 25-43 27-43 1 0-9 6-17 12-22-2 11 0 13 3 15 9-10 8-19 8-29Z"/><path fill="#fff4df" d="M34 25c0 13 9 16 7 23-4 11-20 6-17-3 3-6 8-10 10-20Z"/>'};
export function symbolArt(id){const mapped={lightning:'zeus',coin:'toll',hourglass:'chronos'}[id];return mapped?relicIcon(mapped):`<svg viewBox="0 0 64 64" aria-hidden="true">${extra[id]||extra.laurel}</svg>`;}
export function createCasinoUI(s,settings,audio,persist,onReward){
  let noticeUntil=0, guideKey='';
  let seen=s.casinoRolls,event=null,started=0,clock=0,beat=-1,tick=-1,finished=false,summaryKey='',choiceKey='',skipped=false,pausedNow=true,stops=Array(5).fill(null),controlKey='initial',energyKey='',freeSeen=s.freeSpinsEarned||0,lastBatch=0,lastBatchBeat=-1;
  const cabinet=document.createElement('section');cabinet.id='casino-cabinet';cabinet.setAttribute('aria-label','Olympus Casino');cabinet.innerHTML='<h2>OLYMPUS CASINO</h2><p class="casino-tagline">Earn spins. Win power. Conquer Olympus.</p><div id="spin-energy"></div>';document.querySelector('#game').after(cabinet);const quickPush=document.createElement('button');quickPush.id='casino-push';quickPush.textContent='PUSH TO EARN SPIN ENERGY';cabinet.querySelector('#spin-energy').before(quickPush);quickPush.onclick=()=>document.querySelector('#push').click();
  const jump=document.createElement('button');jump.id='casino-jump';jump.textContent='CASINO';document.querySelector('#game footer').append(jump);jump.onclick=()=>cabinet.scrollIntoView({block:'start',behavior:'instant'});
  const status=document.createElement('details');status.id='casino-status';
  status.innerHTML='<summary><span>OLYMPUS JACKPOT</span><b id="jackpot-value"></b><progress id="jackpot-meter" max="100" value="0" aria-label="Olympus Jackpot"></progress></summary><div id="casino-info"></div><div id="fates-choice"></div>';
  cabinet.append(status);
  const ready=document.createElement('button');ready.id='spin-ready';ready.type='button';status.before(ready);const batch=document.createElement('button');batch.id='spin-batch';batch.type='button';status.before(batch);batch.onclick=()=>{if(pausedNow||batch.disabled||s.spinBatch||nextReveal(s)||event&&!finished)return;const started=startSpinBatch(s);if(!started)return;persist();onReward(started,true);if(!s.spinBatch&&nextReveal(s)?.spinBatch){lastBatch=s.casinoEvent.id;ready.onclick();}};const freeNotice=document.createElement('p');freeNotice.id='free-spin-notice';freeNotice.setAttribute('role','status');status.before(freeNotice);
  const panel=document.createElement('section');panel.id='divine-reels';panel.hidden=true;panel.setAttribute('aria-label','Earned Divine Reels reward');
  panel.innerHTML='<div class="chain-heading"><strong id="reel-title">DIVINE REELS</strong><button id="reel-skip" aria-label="Reveal or dismiss reel result">Skip</button></div><div class="machine-marquee">OLYMPUS | EARNED REWARDS</div><div id="reel-symbols"></div><div id="reel-result" role="status"></div><div id="reel-calculation"></div><p id="casino-push-impact" role="status"></p>';
  cabinet.append(panel);panel.hidden=false;const timingHint=document.createElement('p');timingHint.className='casino-timing-hint';timingHint.textContent='STOP reveals early. Odds stay the same.';panel.after(timingHint);
  const slots=SYMBOLS.slice(0,5).map(()=>{const el=document.createElement('div');el.className='reel-slot';el.innerHTML='<div class="reel-window"><div class="reel-strip"></div></div><small class="reel-label"></small>';panel.querySelector('#reel-symbols').append(el);return el;});
  slots.forEach((el,i)=>{const button=document.createElement('button');button.textContent='STOP '+(i+1);button.className='reel-stop';button.type='button';el.append(button);button.onclick=()=>{if(!event||finished||pausedNow||el.dataset.stopped==='true')return;const age=(clock-started)*1.5;stops[i]={at:age,from:reelMotion(age,i,event.summit).position};};});
  const decisions=document.createElement('div');decisions.id='casino-decisions';cabinet.append(decisions);
  const rules=document.createElement('details');rules.id='casino-rules';rules.innerHTML='<summary>Odds &amp; cabinet rules</summary><p>STOP changes reveal timing only. Outcomes are seeded before animation. No wagers or purchased spins.</p><p>Tyche’s die: each Defiance grants one die worth a spin. Bank it now or risk its prize. Roll 3+ to reach 2 spins (4 in 6), then 4+ for 4 (3 in 6), then 5+ for 12 (2 in 6). The last prize banks automatically. Missing costs this die only. Dice and prizes carry over.</p><p>100 energy earns a spin. Every accepted push generates energy, improved by click upgrades and Defiance. Workers generate energy continuously, with offline spin energy at 25% of the live rate for up to eight hours. Live rates appear above.</p><p>Stored spins have no gameplay cap. Lifetime worker, training and achievement milestones add spins directly. From mountain 4, checkpoints add 15 energy and summits 30 during live play. SPIN x10 settles up to ten independent spins through the same reward engine, waiting through summit returns. Unspent batch spins resume after reload; paid rewards never replay.</p><p>Eight equally weighted symbols (12.5% each). Earned spins have a separate 0.3% five-symbol alignment. Exact combined odds appear below.</p><p>Five of any symbol pays 48x base (no extra stacked Mega burst) and replaces the temporary reel bonus with x1.2 earnings for 20s. Each earned spin also adds 1% to the guaranteed jackpot meter; checkpoint and summit contributions remain unchanged.</p>';cabinet.append(rules);
  function idle(){event=null;guideKey='';panel.querySelector('#casino-push-impact').hidden=true;panel.hidden=false;panel.style.opacity='1';panel.dataset.phase='idle';panel.dataset.complete='false';panel.querySelector('.machine-marquee').textContent='OLYMPUS | EARNED REWARDS';panel.querySelector('#reel-title').textContent='DIVINE REELS';panel.querySelector('#reel-result').textContent='Push to charge';panel.querySelector('#reel-calculation').textContent='';panel.querySelector('#reel-skip').hidden=true;slots.forEach((el,i)=>{el.hidden=false;el.dataset.held='false';el.classList.remove('matched');el.querySelector('.reel-strip').innerHTML='<div class="reel-cell">'+symbolArt(s.lastSymbols[i]||SYMBOLS[i])+'</div>';el.querySelector('.reel-strip').style.transform='none';el.querySelector('.reel-strip').style.top='16px';el.querySelector('.reel-label').textContent=SYMBOL_NAMES[SYMBOLS.indexOf(s.lastSymbols[i]||SYMBOLS[i])];el.querySelector('.reel-stop').disabled=true;});}
  idle();
  ready.onclick=()=>{if(pausedNow||s.spinBatch||event&&!finished)return;if(!nextReveal(s)){const secured=spinEarned(s);if(!secured)return;persist();onReward(secured,true);}const pending=nextReveal(s);if(!pending)return;stops=Array(5).fill(null);panel.querySelector('#reel-skip').hidden=false;event=structuredClone(pending);panel.querySelector('#casino-push-impact').hidden=true;panel.dataset.tier=event.combination||'legacy';panel.querySelector('#casino-push-impact').textContent=event.spinBatch?`Divine Push  +${format(event.distance)} m across ${event.count} spins`:event.push?.percent>0?`Divine Push  +${format(event.push.percent)}%  ·  ${format(event.push.distance)} m`:event.push?'Ascent reward capped at the summit':'';started=clock;lastBatchBeat=-1;beat=-1;tick=-1;finished=false;skipped=false;panel.hidden=false;panel.style.opacity='1';panel.dataset.batch=String(!!event.batch);panel.querySelector('.machine-marquee').textContent='OLYMPUS | EARNED REWARDS';audio.unlock();audio.cue('reelStart');if(matchMedia('(max-width:720px)').matches)cabinet.scrollIntoView({behavior:'instant',block:'start'});
    slots.forEach((el,i)=>{el.hidden=i>=event.symbols.length;el.querySelector('.reel-strip').style.top='';const cells=18+i*2;el.querySelector('.reel-strip').innerHTML=Array.from({length:cells+3},(_,n)=>{const id=n===cells+1?event.symbols[i]:SYMBOLS[(n+i)%SYMBOLS.length];return '<div class="reel-cell">'+symbolArt(id)+'</div>';}).join('');el.dataset.stopped='false';el.dataset.symbol='';el.querySelector('.reel-label').textContent='Spinning';el.classList.remove('matched');});
  };
  panel.querySelector('#reel-skip').onclick=()=>{if(finished){idle();}else skipped=true;};
  status.addEventListener('click',e=>{const button=e.target.closest('[data-fate]');if(button&&chooseFate(s,button.dataset.fate)){audio.cue('blessing');persist();summaryKey='';}});
  function sync(){
    seen=s.casinoRolls;freeSeen=s.freeSpinsEarned;lastBatch=0;noticeUntil=0;freeNotice.textContent='';
    idle();summaryKey='';controlKey='initial';
  }
  function guide() {
    const count=Math.max(1,Math.ceil((100-s.spinEnergy)/clickSpinEnergy(s)));
    const key=[count,s.spins,s.dice,s.defiance,s.defianceCooldown>0,s.workers[0],s.runSummits,s.fatePending].join('|');
    if (key===guideKey) return;
    guideKey=key;
    panel.querySelector('#reel-title').textContent=s.spins?'SPINS READY':'DIVINE REELS';
    panel.querySelector('#reel-result').textContent=s.spins?format(s.spins)+' available':count+(count===1?' push':' pushes')+' at current rate';
    panel.querySelector('#reel-calculation').textContent=s.dice?'Tyche’s die is ready. Bank a spin or roll for more.':
      s.fatePending?'Open Olympus Jackpot to choose a blessing.':
      s.spins?'Match symbols for Obols and a boost up the mountain.':
      !s.defianceCooldown?(12-s.defiance)+' pushes to earn a die. Hold PUSH or Space to climb.':
      !s.workers[0]?'Hire a Shade for 55 Obols to climb and charge spins while idle.':
      s.runSummits<3?'Reach mountain 4 for extra rolls at every checkpoint.':'Your crew charges the reels. Push to charge faster.';
  }
  function render(time,paused){
    clock=time;pausedNow=paused;quickPush.disabled=paused||s.isResetting;
    const decisionKey=s.activeRelics.join('|');
    if(decisionKey!==controlKey){controlKey=decisionKey;const odds=reelOdds();
      decisions.innerHTML='<small>Spin odds: '+Object.entries(COMBINATIONS).map(([id,c])=>c.label+' '+(odds[id]*100).toFixed(id==='five'?3:1)+'%').join(' | ')+'</small><p>Matching equipped relic: x1.15 (one synergy maximum)</p>';
    }
    if(time>=noticeUntil&&freeNotice.textContent)freeNotice.textContent='';
    if((s.freeSpinsEarned||0)>freeSeen){noticeUntil=time+3;const count=s.freeSpinsEarned-freeSeen;freeSeen=s.freeSpinsEarned;cabinet.dataset.freeUntil=String(time+1);audio.cue('milestone');cabinet.querySelector('#free-spin-notice').textContent='MILESTONE COMPLETE! '+s.freeSpinNotice+' | +'+count+' FREE SPIN'+(count>1?'S':'');}cabinet.classList.toggle('free-spin-pulse',!settings.reducedMotion&&Number(cabinet.dataset.freeUntil)>time);
    const perClick=clickSpinEnergy(s),perSecond=workerSpinEnergy(s);
    const nextEnergyKey=[s.spins,Math.floor(s.spinEnergy),perClick.toFixed(2),perSecond.toFixed(2)].join('|');if(nextEnergyKey!==energyKey){energyKey=nextEnergyKey;cabinet.querySelector('#spin-energy').innerHTML='<strong title="'+s.spins.toLocaleString('en-US')+' spins">'+format(s.spins)+' SPINS</strong><progress max="100" value="'+s.spinEnergy+'" aria-label="Spin Energy"></progress><small>'+Math.floor(s.spinEnergy)+' / 100 ENERGY</small><small>+'+format(perClick)+' energy / push | +'+format(perSecond)+' / sec from workers'+'</small>';}
    if (!paused && (!event || finished)) {
      const receipt=takeCheckpoints(s);
      if (receipt) {
        noticeUntil=time+2.8;
        freeNotice.textContent=(receipt.jackpot?'JACKPOT':'CHECKPOINT')+'  +'+format(receipt.total)+' Obols collected';
        audio.cue(receipt.jackpot?'jackpot':'bank');
        persist();
      }
    }
    if (!event) guide();
    const pendingCount=(s.pendingReels?.length||0)+(s.reelOverflow?.count||0);
    ready.textContent=s.spinBatch?`BATCH ${s.spinBatch.count} / ${s.spinBatch.requested} | SUMMIT RETURN`:pendingCount?`REVEAL ${pendingCount} SECURED REWARDS`:s.spins?'SPIN ×1':s.dice?'BANK OR ROLL A DIE':'CHARGE TO SPIN';
    ready.disabled=paused||!!s.spinBatch||(!pendingCount&&(!s.spins||s.isResetting))||(!!event&&!finished);
    batch.textContent=s.spins>=2?'SPIN ×'+Math.min(10,s.spins)+'  ·  RAPID':'RAPID  ·  2+ SPINS';batch.disabled=ready.disabled||s.spins<2||s.isResetting||pendingCount>0;
    // Only resume a queued result. A dismissed batch may still be the latest
    // casino event, but must never dispatch another spin on pause/resume.
    const queued=nextReveal(s);
    if(!paused && queued?.spinBatch && queued.id!==lastBatch && !s.spinBatch && (!event||finished)){
      lastBatch=queued.id;
      onReward(queued,true);
      persist();
      ready.onclick();
    }
    if(s.casinoRolls!==seen){seen=s.casinoRolls;persist();}
    const key=[s.runSummits,s.jackpotMeter,s.fatePending,s.blessing,Math.ceil(s.blessingRemaining),s.reelEffect,s.reelStrength,Math.ceil(s.reelRemaining)].join('|');
    if(key!==summaryKey){summaryKey=key;
      status.querySelector('#jackpot-value').textContent=`${s.jackpotMeter}%${s.fatePending?' · Choose a Fate':''}${s.reelRemaining>0?` · ×${s.reelStrength} ${s.reelEffect} ${Math.ceil(s.reelRemaining)}s`:''}${s.blessingRemaining>0?` · ${s.blessing} ${Math.ceil(s.blessingRemaining)}s`:''}`;status.querySelector('#jackpot-meter').value=s.jackpotMeter;
      status.querySelector('#casino-info').textContent='From mountain 4, extra rolls pay automatically at 25/50/75% and at the summit. +5% meter per checkpoint, +10% per summit, +1% per earned spin. Every roll pays; no wagers. '+(s.reelRemaining>0?`Reels: ×${s.reelStrength} ${s.reelEffect} · ${Math.ceil(s.reelRemaining)}s. `:'')+(s.blessingRemaining>0?`${FATES.find(x=>x.id===s.blessing)?.name} · ${Math.ceil(s.blessingRemaining)}s. `:'')+'Checkpoint base: 0.2% of mountain height earnings; energy-spin base: 40 seconds of stable production adjusted by mountain pace, capped at 1.2% of mountain height earnings times pace. Reference uses permanent workforce or one push/second, whichever is stronger; temporary boosts never inflate it. Consolation 0.65x; pair 3x; two pair 6x; triple 10x; full house 16x; four 28x; five 48x Mega. Divine Push is an ascent reward from each earned spin: half the total Obol payout as a percentage of the mountain stable height earnings, with a 0.25% minimum for every spin including no-match results, capped at 18% or the remaining climb. Jackpot and relic payouts count; larger wins grant more ascent until the cap. Manual PUSH earns energy, not Divine Push. No duplicate height Obols. Checkpoint rolls do not produce Casino Pushes. Matching relic: 1.15x maximum. Checkpoint jackpot: greater of 4% mountain height earnings or ten regular bases. Completing the meter on an earned spin pays twenty bases. Offline rolls settle without animation.';
      const choices=status.querySelector('#fates-choice');
      const nextChoice=[s.fatePending,s.blessingRemaining>0].join('|');
      if(nextChoice!==choiceKey){choiceKey=nextChoice;if(s.fatePending){choices.innerHTML=`<p>FATES’ CHOICE · ${s.fatePending} earned. Choose one for 120s; unchosen tokens remain across mountains and prestige.</p>${FATES.map((f,i)=>`<button data-fate="${f.id}" ${s.blessingRemaining>0?'disabled':''}>${symbolArt(['boulder','laurel','hourglass'][i])}<span><strong>${f.name}</strong><small>${f.effect}</small></span></button>`).join('')}`;}
      else if(s.blessingRemaining>0){const blessing=FATES.find(f=>f.id===s.blessing);choices.innerHTML=`<p class="fate-active">ACTIVE · ${blessing.name}<br>${blessing.effect}</p>`;}
      else choices.textContent='Earn a Fates’ Choice every fifth summit. No automatic selection.';
      }
    }
    if(!event)return false;
    const elapsed=Math.max(0,time-started);
    const stoppedAll=stops.every(stop=>stop && elapsed*1.5>=stop.at+.12);
    const batchDuration=(event.rounds?.length||0)*.18,batchRunning=event.spinBatch&&!settings.reducedMotion&&!skipped&&elapsed<batchDuration,age=settings.reducedMotion||skipped||stoppedAll||event.batch&&!event.spinBatch?10:event.spinBatch?(batchRunning?0:10):elapsed*1.5,stop=Array.from({length:event.symbols.length||5},(_,i)=>(event.summit?1.35:1.15)+i*.25),resolve=stop.at(-1)+.08,timing=comboTiming(event,resolve);
    const stage=stop.filter(t=>age>=t).length,step=age>=resolve?Math.min(Math.max(1,event.steps.length),Math.floor((age-resolve)/timing.beat)+1):0;
    const frame=Math.floor(age*(age<1?12:6));
    if(stage<stop.length&&frame!==tick&&!paused){tick=frame;if(frame%2===0)audio.reelTick();}
    slots.forEach((el,i)=>{let motion=reelMotion(age,i,event.summit,settings.reducedMotion);el.dataset.held='false';if(stops[i]&&!settings.reducedMotion&&!skipped){const t=Math.min(1,Math.max(0,(age-stops[i].at)/.12));motion={position:stops[i].from+(18+i*2-stops[i].from)*(1-(1-t)**3),stopped:t===1};}el.querySelector('.reel-stop').disabled=paused||motion.stopped||finished;el.querySelector('.reel-strip').style.transform=`translateY(${-motion.position*64}px)`;
      if(el.dataset.stopped!==String(motion.stopped)){el.dataset.stopped=String(motion.stopped);el.dataset.symbol=event.symbols[i]||'';el.querySelector('.reel-label').textContent=motion.stopped?(SYMBOL_NAMES[SYMBOLS.indexOf(event.symbols[i])]||'Settled'):'Spinning';el.classList.toggle('matched',motion.stopped&&event.count>1&&(event.matched?.length?event.matched.includes(event.symbols[i]):event.symbols[i]===event.symbol));if(motion.stopped&&!paused)audio.reelStop(i);}
    });
    if(batchRunning){
      const index=Math.min(event.rounds.length-1,Math.floor(elapsed/.18)),round=event.rounds[index],previous=event.rounds[Math.max(0,index-1)],phase=(elapsed/.18-index);
      slots.forEach((el,i)=>{el.hidden=false;const strip=el.querySelector('.reel-strip');strip.style.top='16px';if(strip.dataset.batchRound!==event.id+':'+index){strip.dataset.batchRound=event.id+':'+index;strip.innerHTML='<div class="reel-cell">'+symbolArt(previous.symbols[i])+'</div><div class="reel-cell">'+symbolArt(round.symbols[i])+'</div>';}strip.style.transform=`translateY(${-64*(1-(1-phase)**3)}px)`;el.querySelector('.reel-stop').disabled=true;el.querySelector('.reel-label').textContent=SYMBOL_NAMES[SYMBOLS.indexOf(round.symbols[i])];el.classList.toggle('matched',round.symbols.filter(x=>x===round.symbols[i]).length>1);});
      if(lastBatchBeat!==index){lastBatchBeat=index;if(!paused)audio.reelStop(index%5);}
    }else if(event.spinBatch){slots.forEach((el,i)=>{if(!event.symbols[i])return;const strip=el.querySelector('.reel-strip');if(strip.dataset.batchRound!==event.id+':final'){strip.dataset.batchRound=event.id+':final';strip.innerHTML='<div class="reel-cell">'+symbolArt(event.symbols[i])+'</div>';}strip.style.top='16px';strip.style.transform='none';});}
    const newBeat=stage*10+step;
    const changed=newBeat!==beat;if(changed){beat=newBeat;if(!paused){if(step&&event.combination!=='unmatched')audio.chain(step,step===event.steps.length,event.count);else if(step===1&&event.combination==='unmatched')audio.cue('consolation');}}
    panel.dataset.complete=String(step===Math.max(1,event.steps.length));panel.dataset.phase=step?'result':'spinning';panel.querySelector('#reel-title').textContent=!step?(event.push?.percent>0?'SPINNING':'DIVINE REELS'):event.spinBatch?'BATCH / LAST REELS':event.batch?'SETTLED REWARDS':event.mega?'OLYMPUS MEGA JACKPOT':event.jackpot?'OLYMPUS JACKPOT':event.label?event.label.toUpperCase():event.count===3?'LEGACY TRIPLE MATCH':event.count===2?'LEGACY MATCH':'DIVINE REELS';panel.dataset.jackpot=String(event.jackpot>0||event.mega);
    if(step){
      if(step===Math.max(1,event.steps.length)&&!finished){finished=true;completeReveal(s,event);persist();onReward(event);panel.querySelector('#casino-push-impact').hidden=false;}
      const target=finished?event.total+event.jackpot:event.steps[step-1]?.result||event.total,previous=step>1?event.steps[step-2].result:0,fraction=Math.min(1,Math.max(0,(age-resolve-(step-1)*timing.beat)/.3));
      panel.querySelector('#reel-result').textContent=`+${format(previous+(target-previous)*(1-(1-fraction)**3))} OBOLS`;
      panel.querySelector('.machine-marquee').textContent=event.effect?`Already credited | ${event.strength}x ${event.effect} awarded for ${event.duration}s`:'ALREADY CREDITED | EARNED THROUGH CLIMBING';
      if(changed)panel.querySelector('#reel-calculation').innerHTML=(event.spinBatch?`<details class="batch-breakdown"><summary>${event.count} SPINS SETTLED / Breakdown</summary><p>${Object.entries(event.combinations).map(([k,n])=>COMBINATIONS[k].label+' x'+n).join(' | ')}</p><small>Includes checkpoint rewards triggered by Casino Push${event.jackpotTotal?' | Jackpot winnings '+format(event.jackpotTotal):''}.</small></details>`:event.batch?`<small>${event.count} additional earned rolls, already paid. Individual reveals condensed.</small>`:comboRows(event,step-1))+(event.rewardScale?.referenceIncome>0&&event.rewardScale.fullValue>0?`<small class="reward-equivalent">${format(event.total/event.rewardScale.referenceIncome)}s stable production | ${format(100*event.total/event.rewardScale.fullValue)}% mountain height earnings from the Obol payout. Priced on mountain ${event.rewardScale.mountain}.</small>`:'')+(event.jackpot?`<small>${event.mega?'Mega jackpot':'Guaranteed jackpot'} +${format(event.jackpot)} Obols</small>`:'')+(event.compressed>1?`<small>${event.compressed} rolls settled; showing the latest.</small>`:'');
      panel.querySelector('#reel-skip').textContent=finished?'Close':'Skip';
    }else {panel.querySelector('#reel-result').textContent='Good luck!';panel.querySelector('#reel-calculation').textContent='';panel.querySelector('#reel-skip').textContent='Skip';}
    if(batchRunning){const index=Math.floor(elapsed/.18),round=event.rounds[index];panel.querySelector('#reel-title').textContent=`SPIN ${index+1} / ${event.count}`;panel.querySelector('#reel-result').textContent=`+${format(round.total)} OBOLS`;panel.querySelector('#reel-calculation').textContent=COMBINATIONS[round.combination].label;}
    panel.style.opacity=String(settings.reducedMotion?1:Math.min(1,(timing.duration-elapsed)/.35));
    if(elapsed>=timing.duration){idle();return false;}
    return true;
  }
  return {render,sync};
}
