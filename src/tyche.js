// One earned die per Defiance. Only the current die can be lost.
// Separate randomness keeps banking or rolling from changing the next reel.
export const PRIZES = [1, 2, 4, 12];
export const TARGETS = [3, 4, 5];
const cap = Number.MAX_SAFE_INTEGER;

export function diceState(data = {}) {
  const dice = Number.isSafeInteger(data.dice) && data.dice > 0 ? data.dice : 0;
  const stage = dice && [1, 2].includes(data.dieStage) ? data.dieStage : 0;
  const face = Number.isInteger(data.dieFace) && data.dieFace >= 1 && data.dieFace <= 6 ? data.dieFace : 0;
  return {
    dice, dieStage: stage, dieFace: face,
    dieSeed: Number.isInteger(data.dieSeed) ? data.dieSeed >>> 0 : 945131,
    dieSpins: Number.isSafeInteger(data.dieSpins) && data.dieSpins > 0 ? data.dieSpins : 0
  };
}

export function earnDie(s) {
  if (s.casinoDisabled || s.casinoOffline) return;
  s.dice = Math.min(cap, s.dice + 1);
}

function settle(s, amount, face) {
  s.dice--;
  s.dieStage = 0;
  const paid = Math.min(cap - s.spins, amount);
  s.spins += paid;
  s.dieSpins = Math.min(cap, s.dieSpins + paid);
  return { face, paid, complete: true };
}

export function playDie(s, action) {
  if (!s.dice || s.casinoDisabled || s.casinoOffline || s.isResetting || s.spins === cap) return null;
  if (action === 'bank') return settle(s, PRIZES[s.dieStage], 0);
  if (action !== 'roll') return null;
  s.dieSeed = (Math.imul(s.dieSeed, 1664525) + 1013904223) >>> 0;
  const face = s.dieFace = 1 + Math.floor(s.dieSeed * 6 / 4294967296);
  if (face < TARGETS[s.dieStage]) return settle(s, 0, face);
  s.dieStage++;
  if (s.dieStage === TARGETS.length) return settle(s, PRIZES[s.dieStage], face);
  return { face, paid: 0, complete: false };
}
