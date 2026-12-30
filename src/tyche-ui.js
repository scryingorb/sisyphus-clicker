import { playDie, PRIZES, TARGETS } from './tyche.js';
import { BALANCE, format } from './progression.js';

const faces = [[], [4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
const spins = n => n+' spin'+(n===1?'':'s');

export function createDiceUI(session, settings, audio, persist, scene) {
  const s = session.state;
  const tray = document.createElement('section');
  tray.id = 'tyche';
  tray.setAttribute('aria-label', "Tyche’s die");
  tray.innerHTML = `
    <div class="die-art" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
    <div class="die-heading"><h2>Tyche’s die</h2><span id="die-stock"></span></div>
    <div class="die-path" aria-label="Prizes in spins">
      ${PRIZES.map(n=>'<b>'+n+'</b>').join('')}
    </div>
    <p id="die-info" role="status" aria-live="polite"></p>
    <div class="die-actions">
      <button id="die-bank" type="button"></button>
      <button id="die-roll" type="button"></button>
    </div>`;
  document.querySelector('#game').after(tray);
  const get = selector => tray.querySelector(selector);
  const bank = get('#die-bank'), roll = get('#die-roll'), art = get('.die-art');
  let key = '', feedback = '', until = 0, readyAt = 0;

  function draw() {
    const t = session.time, level = s.dieStage;
    const active = s.dice > 0, result = t < until ? feedback : '';
    const disabled = session.paused || s.isResetting || s.spins === Number.MAX_SAFE_INTEGER || t < readyAt;
    const next = [active, s.dice, level, s.dieFace, disabled, result, s.defiance, Math.ceil(s.defianceCooldown)].join('|');
    if (next === key) return;
    key = next;
    tray.dataset.active = String(active);
    tray.dataset.state = result ? (result.includes('Miss') ? 'miss' : 'win') : active ? 'ready' : 'idle';
    const face = (level || result) && s.dieFace ? s.dieFace : 5;
    [...art.children].forEach((pip,i) => pip.classList.toggle('pip',faces[face].includes(i)));
    get('#die-stock').textContent = active ? format(s.dice)+' READY' :
      s.defianceCooldown > 0 ? 'RESET IN '+Math.ceil(s.defianceCooldown)+'s' : s.defiance+' / '+BALANCE.defianceClicks;
    tray.querySelectorAll('.die-path b').forEach((step,i) => {
      step.classList.toggle('held',active && i===level);
      step.classList.toggle('next',active && i===level+1);
    });
    const target = TARGETS[level];
    bank.textContent = 'Bank '+spins(PRIZES[level]);
    roll.textContent = 'Roll '+target+'+ for '+PRIZES[level+1];
    roll.setAttribute('aria-label', 'Roll '+target+' or higher to win '+spins(PRIZES[level+1]));
    const hint = active ? (7-target)+'/6 chance. Miss loses this die only.' :
      s.defianceCooldown>0 ? 'Next Defiance earns another die.' : 'Charge Defiance to win 1–12 spins.';
    get('#die-info').textContent = result || hint;
    bank.disabled = roll.disabled = !active || disabled;
  }

  function choose(action) {
    if (session.paused || session.time < readyAt) return;
    const r = playDie(s,action);
    if (!r) return;
    persist();
    const rolled = r.face ? 'Rolled '+r.face+'! ' : '';
    feedback = rolled + (r.paid ? '+'+spins(r.paid)+' banked.' : r.complete ?
      'Miss. Stored spins safe.' : 'Bank '+PRIZES[s.dieStage]+' or go again.');
    const t = session.time;
    until = t + (r.complete ? 3 : 1.7);
    readyAt = t + .4;
    if (r.face && !settings.reducedMotion) {
      art.animate([{transform:'rotate(-12deg)'},{transform:'translateY(-6px) rotate(174deg)'},{transform:'rotate(348deg)'}],
        {duration:360, easing:'ease-out'});
    }
    audio.unlock();
    audio.cue(r.paid===12?'jackpot':r.paid?'bank':r.complete?'consolation':'risk');
    if (r.paid) scene.celebrate(r.paid===12?'jackpot':'milestone',undefined,t);
    draw();
  }
  bank.onclick = () => choose('bank');
  roll.onclick = () => choose('roll');
  return {draw, reset(){ key=''; feedback=''; readyAt=until=0; }};
}
