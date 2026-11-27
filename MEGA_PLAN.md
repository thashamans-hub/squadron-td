# MEGA PLAN v3 — Squadron TD: Command & Control

**Analyserad / exekverad:** 2026-11-27
**Status:** PLAN → EXEKVERING → LEVERANS
**Arv:** v2 levererade reconnect, room browser, chat, counter-intel och tower calc.

---

## 0. Analys av läget (självanalys)

### Vad som redan är starkt
- Auktoritiv 8-spelars server (20 Hz), 4v4,rum, bots, snapshots.
- Deterministisk-ish single-player simulation med `CommandManager`-validering.
- 12 builders / 31 vågor / official API-data / mutatorer / statistik / export.

### Konkreta gap jag hittade i koden (med plats)

| # | Gap | Bevis | Konsekvens |
|---|-----|-------|-----------|
| G1 | Hourglass-belöningen är död kod | `engine.js:804` jämför `lastAttacker === lane.ss`, men `lastAttacker` sätts alltid till en `UnitEntity` (`engine.js:771`) | Enemy income Delas aldrig ut vid läcka |
| G2 | MP-simuleringen saknar nästan alla abilities | `mp-game.js:224` sätter aldrig `evade/reflect/dr/slowOnHit/summon/...`; `attack()` har bara 5 ability-typer | Flera torn är svagare i MP än i single-player |
| G3 | Targeting priority fungerar inte i MP | `mp-game.js:382` använder alltid `-d`; `ui.js:569` sätter `mp.targeting` lokalt men skickar aldrig kommando | F5 är kosmetiskt i multiplayer |
| G4 | Sköld absorberar fel i MP | `mp-game.js:445` drar full skada från HP även när skölden absorberar | Sköldtorn/SS dör för tidigt i MP |
| G5 | Gas-slow ticks fel | `mp-game.js:273` minskar `workerSlow` inne i `while`-loopen | Läcka-slow varar felaktigt beroende på tick |
| G6 | Bots är triviala | `mp-game.js:493` placesår bara torn, aldrig upgrade/gas/supply | Bots tappar mot erfarna spelare |
| G7 | Ingen metaprogression | - | Inget att spela för mellan matcher; låg retention |
| G8 | Ingen replay | Export är bara JSON-logg utan positioner | Kan inte granska eller visa matcher |
| G9 | Inget cross-builder-teori-verktyg | Tower Calc visar bara den egna buildern | Svårt att jämföra 12 builders |

### Strategiskt val
Fyra sammanhängande pelare som gör spelet **mer tävlingvärdigt (pro)** och **mer minnesvärt (cool)**:

1. **Competitive Integrity** — fixa G1–G6. MP ska vara samma spel som single-player.
2. **Career & Achievements** — beständig profil i `localStorage` (G7).
3. **Tactical Replay** — spela in och spela upp matcher med tidslinje (G8).
4. **Command Lab** — jämför alla 12 builders mot vald armor (G9).

---

## 1. Competitive Integrity

### `src/engine.js`
- `onDeath`: ersätt död `lastAttacker === lane.ss`-kontroll med `u.leaked`-flagga.

### `src/mp-game.js`
- Porta `applyAbility()` + full ability-cast-logik från `engine.js` (dot, stun, amp, blast, aoeDot, shield, splash, evade, reflect, slow, summon, asBuff).
- `findTarget()` respekterar `u.targeting` (från `p.targeting`).
- Korrekt sköldabsorption: `absorbed = min(shield, dmg); shield -= absorbed; hp -= dmg - absorbed`.
- `workerSlow` dekrementeras en gång per sekund, utanför while-loopen.
- Smartare bots: arbetare → gas → supply → torn-spridning → upgrades → sends.
- Snapshot inkluderar `targeting` per spelare.

### `src/mp-client.js` + `src/ui.js`
- `MPClient.setTargeting(mode)` skickar `target`-kommandot; `cycleTargeting()` kör den i MP-läge.

## 2. Career & Achievements — `src/profile.js` (ny)
- `ProfileManager` med versionshanterad `localStorage`-schema, try/catch-fallback.
- Räknare: games, wins, losses, kills, leaks, damage, bestWave, totalWaves, builderWins, recent[10].
- 12 achievements med predikat-testbara villkor.
- `recordMatch(result)` returnerar nyupplåsta achievements.
- UI: CAREER-modal på select-skärmen, medaljer på end-screen, unlock-toasts, reset.

## 3. Tactical Replay — `src/replay.js` (ny)
- `ReplayRecorder.sample(game, dt)` — kompakt frame var 0.3 s, cap 2400 frames.
- `Replay.frameAt(t)` + `Replay.view(t)` — game-shaped vy återanvändbar av `render()`.
- `toJSON()` / `static fromJSON()`.
- UI: REPLAY-knapp i HUD + end-screen + select-skärm, overlay med canvas, play/pause,
  hastighet (0.5/1/2/4), scrubber, tidslinje, export.

## 4. Command Lab
- Ny modal med armor-väljare och tabell över alla 12 builders' tier-6 torn:
  DPS, uppgraderad DPS, DPS/100 mineral, bästa damage-typ, ability. Sorterbart.

## 5. Dokumentation & QA
- `README.md`, `REQUIREMENTS.md`, `CHANGELOG.md`, `package.json` uppdaterade.
- `tests/` med `node --test`: engine, mp-game, profile, replay.
- `npm test` måste vara grönt.
- Zip på skrivbordet (`SquadronTD_Pro_Edition.zip`) uppdaterad med `squadron-td/` + `qa/`.

## 6. Definition of Done
- [x] Analys och plan
- [x] Competitive integrity fixes (G1–G6 + hittade buggar: C0 scope-crash, SP-sköld,
      summon, pixel-räckvidd, SS-flash, leak-konsumtion, idempotent finish)
- [x] Career & achievements (12 medals, XP/levels, resultatvy)
- [x] Tactical replay (inspelning, scrub, export, metadata)
- [x] Command Lab
- [x] Docs + tests (17/17 gröna, browser-smoke utan console errors)
- [x] Zip uppdaterad (`SquadronTD_Pro_Edition.zip`, 98 entries: 31 spel + 67 QA)

## 7. Tillägg funna under exekveringen
- **C0:** `const b` i gas-loopen var block-scopad → servern kraschade varje tick. Fixad.
- **M1:** Sends spawnade i eget lag → nu motståndarlanen.
- **M2:** `events.splice(0)` gjorde att bara en pollande klient fick `gameOver`.
  Ersatt med per-spelare event-cursors + `snapshot.over`-fallback i UI.
- **Klient:** `selectedTier` nollställdes var 180 ms i MP; snapshot-torn saknade `def`
  → klick på torn kraschade. Båda fixade.
- **Tangentbord:** input-fokus guard så chatten inte triggar ekonomin.
- **Server:** room-TTL, hårt tak, OPTIONS/CORS, kort cache på moduler, felisolering.

## 8. Tilläggspass — Career & Teamplay (samma dag)
- Progression XP/level med builder-unlocks i nytt CAREER-läge (`src/progression.js`).
- Build presets: SAVE BUILD / LOAD BUILD per builder; laddning via kommandon.
- Team ping: Shift+klick pa banan -> /mp/ping -> auktoritiv handelse + ring i renderingen.
- Bot takeover: inaktiva spelare (>45 s) och spelare som lammar under match blir bots.
- Settings: volymslider i modal, sparad i localStorage.
- Saknade modal-element for Career/Lab/Replay tillagda i index.html (UI.init kraschade).
- Render-fixar: snapshot-units saknar buff()/alive() -> fallbacks; ping-radius klampad.
- onGameOver ansluten sa medals/replay faktiskt spelas in.
- Verifierat: npm test 17/17, webblasare utan console errors, headless bot-takeover.
