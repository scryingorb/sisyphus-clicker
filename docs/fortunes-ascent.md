# Fortune’s Ascent

## What changed

The previous opening hid the reels until mountain 4. A player following the original one-push-per-second shop strategy spent 246.1 seconds climbing before they could spend a spin. The first worker cut manual impulse by 80%. Activating Defiance early advertised a boost to a crew that the player often did not have yet. From mountain 4, automatic checkpoint receipts could block both single and rapid spins.

The same first 12 accepted pushes now grant a die. Banking it puts a spin in the cabinet immediately. Rolling risks that die’s prize alone. Defiance also boosts energy from pushes by 50% for 12 seconds. Players who skip dice entirely still earn energy on the first slope. Worker purchases preserve full manual impulse. A held input repeats four times per second after a short delay, while taps can still reach eight per second.

A new game seeds the reels, die and Golden Boulder separately. Saves keep the streams separate. A dry spell on the die cannot change or consume a reel outcome. Accepted spins stay paid through reloads. From mountain 4 the cabinet collects new checkpoint receipts in the background, so an earned spin stays one click away. Old saves retain queued results and unspent milestone spins.

## Tyche’s die

One Defiance activation adds one die. Unused dice accumulate. Each uses a fresh prize starting at one spin. Bank at any step, or roll one six-sided die. A miss ends this attempt. The final win banks automatically. There is no time limit to decide.

| Current prize | Successful faces | Chance | Next prize |
| --- | --- | --- | --- |
| 1 spin | 3, 4, 5, 6 | 4/6 | 2 spins |
| 2 spins | 4, 5, 6 | 3/6 | 4 spins |
| 4 spins | 5, 6 | 2/6 | 12 spins |

Taking every roll has a 1 in 9 chance of banking 12. Stopping after the first win trades that for a 2 in 3 chance of banking 2. Both strategies average 4/3 spins per die. Banking before any roll guarantees 1. A miss cannot take stored spins, Obols, purchases or height. A pending prize survives prestige, exports and idle settlement. Offline work cannot roll, bank or generate dice.

## Pacing checks

The deterministic simulation uses the same 50 ms integrator for comparison, visits the shop every 15 seconds, and buys the first manual upgrade, then a Shade, then production upgrades. The active scenario pushes once per second, banks dice and spends one available spin at most every ten seconds. Golden events are off in these comparisons. A real run uses fresh seeds and will vary.

| Scenario | Time to 28 summits | Share of ascent from reels |
| --- | ---: | ---: |
| Regular spins, bank each die | 59 min 18 s | 30.1% |
| Regular spins, roll to the top | 60 min 15 s | 30.2% |
| One spin every three minutes | 108 min 2 s | 4.0% |
| Active control, casino disabled | 128 min 48 s | 0% |
| Stop clicking after recruitment, casino disabled | 175 min 46 s | 0% |

The regular banking run hires its first Shade at 30 seconds. It completes the opening slope at 41.2 seconds. It uses 334 spins, including 50 from dice. The two die strategies change the order of purchases and the timing of checkpoint rolls. One seed cannot establish which strategy is fastest.

Beyond 28 clears, optional climbs ease resistance by two percentage points per mountain up to 20%. In the 40-summit burst test, the longest gap between purchases dropped from 510 to 450 seconds. The first prestige still needs 28 clears for 8 Favor on a fresh save.

## Reproduce

Run `npm test` for engine tests, migration, probabilities, batch accounting, input and the long simulation. The pacing data is in `test-results/overhaul-economy.json`.

Run `npm run build:portable-web` to package the game as one offline HTML file with its scripts, fonts, art and font licenses. The file runs with no server or network dependency. Browser storage belongs to its origin, so use **Settings & Saves** to export before changing devices or moving the file. An old build cannot preserve the new die fields.

Run `npx playwright install chromium` and `npm run test:fortune` for the standalone build’s first play, reload, inputs, banking and viewport checks. The test runs against an isolated local HTTP server with a known seed and uses temporary browser profiles. It never reads a player’s real save.
