import test from 'node:test';
import assert from 'node:assert/strict';
import {newState,saveState,loadState} from '../src/state.js';
import {GameSession} from '../src/session.js';
import {PushInput} from '../src/push-input.js';
import {playDie,earnDie,diceState} from '../src/tyche.js';
import {spinEarned,casinoCheckpoints} from '../src/casino.js';
import {completeReveal,takeCheckpoints} from '../src/reel-presentation.js';
import {startSpinBatch} from '../src/casino-batch.js';
import {buy,manualPower,prestige,purchasePreview,production} from '../src/progression.js';
import {settleOffline} from '../src/simulation.js';

function roundTrip(s) {
  let raw;
  const store={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  assert.ok(saveState(store,s,1000));
  return loadState(store);
}
function play(seconds,game,input) {
  for(let i=0;i<Math.round(seconds*60);i++) {
    game.tick(1/60);
    input?.tick(game.time,game.paused||game.state.isResetting);
  }
}

test('opening hold earns a die without repeat input, then banks a playable first-mountain spin',()=>{
  const s=newState(), g=new GameSession(s), hold=new PushInput(()=>g.push());
  g.resume(); hold.start('space',0); hold.start('space',0);
  assert.equal(s.totalPushes,1n);
  play(3,g,hold);
  assert.equal(s.totalPushes,12n);
  assert.equal(s.dice,1);assert.equal(s.spinEnergy,48);assert.equal(s.spins,0);
  assert.ok(s.boost>0);
  hold.release('space'); play(.7,g,hold);assert.equal(s.totalPushes,12n);
  assert.equal(playDie(s,'bank').paid,1);assert.equal(playDie(s,'bank'),null);
  const event=spinEarned(s);
  assert.ok(event.push.percent>0);assert.equal(event.push.mountain,1);assert.equal(s.spins,0);
  assert.equal(s.dieSpins,1);assert.equal(s.spinsEarned,0);
  const loaded=roundTrip(s);
  assert.equal(loaded.obols,s.obols);assert.equal(loaded.dice,0);assert.equal(loaded.dieSpins,1);
  assert.equal(playDie(loaded,'roll'),null);
});

test('pause, pointer loss, stalls and rejected presses cannot manufacture pushes or dice',()=>{
  const s=newState(),g=new GameSession(s),hold=new PushInput(()=>g.push());g.resume();
  hold.start(17,0);hold.release(18);hold.tick(4,false);
  assert.equal(s.totalPushes,1n);
  play(.2,g);hold.tick(40,false);assert.equal(s.totalPushes,2n);
  g.pause();play(2,g,hold);g.resume();play(2,g,hold);assert.equal(s.totalPushes,2n);
  hold.start(23,g.time);hold.release(23);play(1,g,hold);assert.equal(s.totalPushes,3n);
  s.isResetting=true;s.returnRemaining=2.9;hold.start('space',g.time);play(4,g,hold);
  assert.equal(s.totalPushes,3n);assert.equal(s.dice,0);
});

test('each new Defiance grants one stored die and cannot replace a live prize',()=>{
  const s=newState(),g=new GameSession(s),hold=new PushInput(()=>g.push());
  g.resume();hold.start('space',0);play(6,g,hold);
  assert.equal(s.dice,1);assert.ok(s.spins>0);
  s.dieSeed=1000;assert.equal(playDie(s,'roll').complete,false);
  assert.equal(s.dieStage,1);
  play(58,g);assert.equal(s.dice,1);
  hold.release();hold.start('space',g.time);play(3.5,g,hold);
  assert.equal(s.dice,2);assert.equal(s.dieStage,1);
  assert.equal(playDie(s,'bank').paid,2);assert.equal(s.dice,1);
  assert.equal(playDie(s,'bank').paid,1);
});

test('all three die thresholds count the right faces and never touch stored wealth or reel RNG',()=>{
  for(const [stage,needed] of [3,4,5].entries()) {
    const faces=new Set();
    for(let seed=0;seed<3000 && faces.size<6;seed++){
      const s=Object.assign(newState(),{dice:2,dieStage:stage,dieSeed:seed,spins:7,obols:81,climbPushes:34});
      const reelSeed=s.casinoSeed;
      const r=playDie(s,'roll'); faces.add(r.face);
      assert.equal(s.casinoSeed,reelSeed);assert.equal(s.obols,81);assert.equal(s.climbPushes,34);
      if (r.face<needed) {
        assert.equal(s.dice,1);assert.equal(s.dieStage,0);assert.equal(s.spins,7);
      } else if (stage===2) {
        assert.equal(r.paid,12);assert.equal(s.spins,19);assert.equal(s.dice,1);assert.equal(s.dieStage,0);
      } else {
        assert.equal(s.dice,2);assert.equal(s.dieStage,stage+1);assert.equal(s.spins,7);
        assert.equal(playDie(s,'bank').paid,stage===0?2:4);
      }
    }
    assert.equal(faces.size,6);
  }
});

test('a live die survives a save, offline work and prestige without a reroll or surprise payment',()=>{
  const s=newState();earnDie(s);s.dieSeed=1000;
  assert.equal(playDie(s,'roll').complete,false);
  const saved=roundTrip(s);assert.deepEqual(diceState(saved),diceState(s));
  saved.workers[0]=1;settleOffline(saved,121000);
  assert.deepEqual(diceState(saved),diceState(s));
  saved.runSummits=28;assert.ok(prestige(saved));assert.equal(saved.dieStage,1);
  assert.deepEqual(playDie(saved,'roll'),playDie(s,'roll'));
  assert.deepEqual(diceState(saved),diceState(s));
});

test('malformed, empty and blocked dice cannot be redeemed',()=>{
  const s=roundTrip({...newState(),dice:-1,dieStage:3,dieSpins:Infinity,dieFace:9});
  assert.equal(s.dice,0);assert.equal(s.dieStage,0);assert.equal(s.dieFace,0);assert.equal(s.dieSpins,0);
  earnDie(s);assert.equal(playDie(s,'bogus'),null);
  for (const flag of ['casinoOffline','casinoDisabled','isResetting']) {
    s[flag]=true;assert.equal(playDie(s,'roll'),null);assert.equal(playDie(s,'bank'),null);
    s[flag]=false;
  }
  assert.equal(s.dice,1);
});

test('a first recruit keeps full manual strength and a shop quote keeps active reel effects',()=>{
  const s=newState();s.obols=200;
  const impulse=manualPower(s);assert.ok(buy(s,'worker',0));assert.equal(manualPower(s),impulse);
  Object.assign(s,{reelEffect:'worker',reelStrength:1.2,reelRemaining:10});
  const quote=purchasePreview(s,'worker',0),before=production(s);
  assert.ok(buy(s,'worker',0));assert.equal(quote.gain,production(s)-before);
  assert.equal(quote.afterPower,production(s));assert.equal(quote.afterClick,impulse);
});

test('checkpoint receipts clear without paying twice or swallowing a saved manual spin',()=>{
  const s=Object.assign(newState(),{runSummits:3,completedClimbs:3n,spins:1,jackpotMeter:95});
  const receipts=casinoCheckpoints(s,0,50,500);
  const earned=spinEarned(s);
  const saved=roundTrip(s),before=saved.obols;
  const result=takeCheckpoints(saved);
  assert.equal(result.count,2);assert.ok(result.jackpot>0);
  assert.equal(result.total,receipts.reduce((a,e)=>a+e.total+e.jackpot,0));
  assert.equal(takeCheckpoints(saved),null);assert.equal(saved.obols,before);
  assert.equal(completeReveal(saved,earned),true);assert.equal(saved.pendingReels.length,0);
});

test('rapid spins work on the opening slope and pause for its return',()=>{
  const s=Object.assign(newState(),{spins:3,climbPushes:99.99,highWater:99.99});
  startSpinBatch(s);assert.equal(s.activeSpins,1);assert.ok(s.spinBatch);
  const loaded=roundTrip(s),game=new GameSession(loaded);game.resume();play(3.2,game);
  assert.equal(loaded.activeSpins,3);assert.equal(loaded.runSummits,1);
  assert.equal(loaded.spinBatch,null);assert.equal(loaded.pendingReels.at(-1).count,3);
});
