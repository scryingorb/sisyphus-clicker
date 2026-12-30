# Sisyphus · Casino Clicker

The Olympus machine powers the climb. Start a fresh save with three spins. Match symbols anywhere for a larger payout. Every spin pays Obols and pushes the boulder up the mountain. There are no purchases or cash stakes.

## How to play

- **Spin** or press **Enter** to use one spin. Tap **Stop** to see the settled outcome immediately. **Rapid** spends up to ten stored spins and shows the total. The pay table shows combination odds and recent results.
- **Push** the boulder or hold **Space** to fill spin energy. At 100 energy you earn a spin. With no spins left, the gold button becomes a second push target. Release when a spin is ready. A held input never spends spins.
- **Match streak** lights a diamond for a pair or better. Three consecutive matching spins bank a bonus. Your next accepted push collects all banked bonuses. A miss clears only unfinished diamonds. Checkpoint receipts do not affect streaks.
- **Tyche’s Die** unlocks after 12 accepted pushes. Bank a guaranteed spin or roll 3+ for two, 4+ for four and 5+ for twelve. A miss costs the current die’s unbanked prize. Defiance temporarily boosts worker power and push energy.
- **Workers** keep climbing and earn energy. Tap the portrait for a purchase preview or the price to buy. Choose **Upgrades → Worker training** to improve a tier. Equip two relics and earn permanent upgrades through **Gods**.
- **The live mountain** is always visible, including on phone shop tabs. Click or hold the slope to push Sisyphus and his rolling boulder. Use Closer/Wide view (the mountain icon on phones) to change the framing without hiding the climb. The record book opens your wardrobe, run statistics, stories and achievements.
- **P** pauses or resumes. **Escape** closes a panel or pauses the game. Settings include sound, reduced motion, save transfer and a confirmed reset.

## Building this version

Use Node 24 and run `npm ci` followed by `npm run dev`. Build the web directory with `npm run build` or the self-contained offline edition with `npm run build:portable-web`. Open `release/Sisyphus-Clicker.html` directly. Windows packaging uses `npm run package:win`.

Run `npm test` for the simulation, save and view tests. After building both web targets, install Playwright Chromium and run `npm run test:fortune` and `node scripts/unified-arcade-smoke.mjs`. The browser tests use isolated profile data. They exercise new saves, the dice ladder, single and batch payouts, summit transitions, keyboard holds, worker purchases and the real animated climb (including the offline HTML and phone shop view).

## Progress and compatibility

The game still uses `sysyphus-clicker-v1`. Existing saves retain their progression and spin balance. New streak fields default to zero. The three opening spins apply only to a new game or confirmed reset. For a different browser, device or downloaded HTML path, export a JSON backup in Settings and import it into the new build. Workers earn up to eight hours of offline progress.

The [previous release](https://github.com/scryingorb/sisyphus-clicker/releases/tag/v1.3.0) and the [published browser build](https://scryingorb.github.io/sisyphus-clicker/) may differ from this branch. The [previous guide](docs/previous-guide.md) records earlier controls and balancing work.
