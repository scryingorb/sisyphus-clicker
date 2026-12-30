// Player-initiated spins only. Bank a prize, always collected by a later manual push.
export function advanceStreak(s, count) {
  if (count < 2) { s.matchStreak = 0; return false; }
  s.matchStreak = (s.matchStreak || 0) + 1;
  if (s.matchStreak < 3) return false;
  s.matchStreak = 0;
  s.streakWins = Math.min(Number.MAX_SAFE_INTEGER, (s.streakWins || 0) + 1);
  s.streakBank = Math.min(Number.MAX_SAFE_INTEGER, (s.streakBank || 0) + 1);
  return true;
}

// Called only when starting a new save or after a confirmed full reset.
// Prestige, loading a backup and switching devices never grant a second opening.
export function startTable(s, seeds) {
  if (s.totalPushes || s.completedClimbs || s.activeSpins || s.spins || s.lastSeen || s.earned) return false;
  const [reels,die,golden] = seeds;
  Object.assign(s, {casinoSeed:reels, dieSeed:die, goldenSeed:golden || s.goldenSeed, spins:3});
  return true;
}
