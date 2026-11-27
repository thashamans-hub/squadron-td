# Squadron TD — Pro Edition

**LIVE:** https://squadron-td.onrender.com — open `?room=PUBLIC` (or any room code) to join online.
**Source:** https://github.com/thashamans-hub/squadron-td

A complete, dependency-free browser recreation of the StarCraft II arcade map
**Squadron Tower Defense**. Pick a builder, place towers on an 8×14 build grid,
watch them morph into AI-controlled fighters, manage minerals/gas/income, send
units into the enemy lane and protect the shared Security System across 31 waves.

## Run

```bash
npm start
# open http://localhost:3000
```

Node serves static ES modules and hosts multiplayer — no build step, no npm dependencies.

```bash
npm test        # 26 headless checks (engine, multiplayer, ladder, career, replay, render)
npm run check   # same suite, CI-friendly
```

## Competitive integrity (v3)

The solo and online simulations now share the same rules:

- Blueprint abilities (evade, reflect, DoT, stun, amp, blast, lifesteal, summons,
  auras, splash) are applied identically online and offline.
- Ranges are stored in grid cells and converted to pixels for targeting, so ranged
  towers actually out-range melee ones.
- Shields absorb damage before HP; `F5` targeting priority is sent to the server;
  sends march into enemy lanes; leaked attackers are consumed on impact so waves
  resolve instead of stalling.
- Per-player event cursors guarantee every client receives `gameOver`, and the end
  screen also derives from `snapshot.over` as a fallback.
- The authoritative host guards every room tick, expires empty rooms and caps room
  count so a bad room can never crash the server.

## 4v4 Double-H Arena (main game)

The main game now uses the Double-H map while keeping our isometric diamond-tile
space graphics, 3D-style unit models and the SC2 War Center dock. West (P1 + 3 AI)
and East (4 AI) occupy mirrored H platforms linked by a central space bridge.
The camera starts zoomed on P1's platform; drag the arena or click the bottom-left
Double-H minimap to pan across all eight lanes and watch leaks travel to each
team's Security System. A green START WAVE button sits in the top bar beside the
build timer.

`/double-h.html` is the standalone reconstruction of the supplied implementation.

`/double-h.html` is an exact standalone reconstruction of the supplied 8-player
Double-H implementation: 2600×1500 world, four West and four East H-shaped lanes,
camera drag/minimap panning, 6×8 tile grids, AI allies/opponents, team Security
Systems and the SC2 bottom War Center dock. Linked from the main lobby.

## Visual fidelity

The build grid uses the exact isometric 2.5D projection from the original:
origin ratios 0.48/0.44, tile 54×31 px, 8×10 cells with a buildable mask, and the
same inverse matrix for mouse-to-cell snapping (`src/iso.js`).

The arena is drawn from the original map screenshots: diamond metal floor plates,
bright blue build-grid lines, a side wall with red status lights, a green-glowing
War Center and the Security System/warp gate. The bottom command card mirrors the
SC2 UI: six numbered tower slots above a War Center panel showing worker count,
armor, speed and gas rate. The right panel remains the send-unit command card.

## Public website / deployment

Deploy the folder to any Node host — see **DEPLOY.md** for Render, Railway, Fly.io,
Docker and LAN instructions. Configs included: `Dockerfile`, `render.yaml`,
`railway.json`, `fly.toml`, `Procfile`. Health endpoint: `GET /health`.

Share a join link like `https://your-site/?room=PUBLIC`. Room codes are arbitrary
(e.g. `?room=FRIENDS`), every room holds up to 8 players and empty slots are filled
by bots when the match starts.

## Multiplayer (NEW)

The same `npm start` command also launches the **authoritative multiplayer host**
(HTTP polling, zero dependencies). Open the page in 2–8 browsers/tabs:

1. Click **MULTIPLAYER · 8 PLAYERS**
2. Enter a callsign and pick a builder, then **JOIN**
3. Mark **READY**; any player clicks **START MATCH**
4. Empty slots are filled by server-side bots, so you can play 1 human + 7 bots too

All simulation runs on the server (`src/mp-game.js`); clients only send validated
commands and render snapshots (`src/mp-client.js`). Teams are 4v4 (A/B) with a shared
Security System per team. Sends target a random enemy lane.

New in this pass:
- **RESUME SESSION** — reconnect with the same player id after a page reload.
- **BROWSE ROOMS** — list open rooms and click one to join (no need to guess codes).
- **Team chat** in the match (bottom-left panel), with per-team message history.
- **Counter intel** — best damage type against the next wave's armor.
- **TOWER CALC** — blueprints sorted by effective DPS / mineral cost vs the next wave.
- **Career & medals** — persistent XP/levels, builder unlocks (CAREER mode), 12 medals
  and recent-match history.
- **Command Lab** — compare every builder's tier-6 tower against any armor type.
- **Tactical replay** — record a solo match, scrub/play/pause at 0.5–4× and export JSON.
- **Build presets** — SAVE BUILD / LOAD BUILD per builder (costs apply on load).
- **Team ping** — Shift+click on the arena sends a visible ping to your team.
- **Bot takeover** — disconnected players are replaced by bots instead of losing their lane.
- **Settings** — master-volume slider persisted in localStorage.
- **Endless waves** — after wave 31 the game generates deterministic waves forever
  (wave 32 is the archive's "Crazed Sheep"; bosses and scaling continue).
- **Official lobby modes** — CO-OP (one shared team), 1v1 (2 players, no bots) and
  standard 4v4, both solo and multiplayer.
- **Replay import** — load an exported replay JSON from the select screen.
- **COACH** — in-match advisor showing the best damage type against the current wave,
  the strongest tower value in your builder and a DPS/clear-time estimate.

## What's new in Pro Edition

- **8-player multiplayer** with authoritative host, lobby, 4v4 teams and bots.
- **Mutators** (pick up to 3): Glass Cannon, Capitalism, Mini Bosses, Shared Vision,
  Gas Bonanza, Overdrive. Each changes real simulation values.
- **True Chaos builder**: all six tower blueprints are re-rolled from the whole
  builder pool at game start and at every wave.
- **Targeting priority** (`F5`): Closest / Lowest HP / Highest HP / Lowest HP % /
  Most Dangerous, applied to every friendly fighter.
- **Difficulty presets**: Casual / Normal / Hard / Brutal, scaling creep HP, creep
  damage, AI defenders and enemy send aggression.
- **Practice mode**: removes the opposing team and makes the enemy Security System
  invulnerable — ideal for testing builds.
- **Match statistics**: per-wave kills, leaks, damage, income, minerals and SS HP,
  with a live canvas graph and JSON match-log export.
- **Procedural audio**: every sound effect is synthesized with Web Audio
  (no audio files). Toggle with `M`.
- **Visual juice**: particle bursts, screen shake on heavy hits and SS damage,
  homing projectile trails, status pips and improved health/shield bars.
- **Game speed** toggle 1× / 2×.

## Controls

| Input | Action |
|---|---|
| `1`–`6` | Select tower tier |
| Click tile | Place selected tower / inspect tower |
| Click tower again | Upgrade (during build phase) |
| Right-click tower | Sell for 50% refund |
| `W` / `G` / `S` / `A` | Worker / gas flow / worker speed / supply |
| `Enter` | Start wave early |
| `F5` | Cycle targeting priority |
| `M` | Mute |
| `Esc` | Pause |
| `H` | Help |
| Top bar | Speed, sound, statistics, pause, help |

## Architecture

The simulation follows the supplied design:

| Component | File | Notes |
|---|---|---|
| `MatchStateMachine` | `src/engine.js` | `Lobby → BuildPhase → CombatPhase → RoundEndPhase → GameOver`, validated transitions |
| `PlayerBoard` | `src/engine.js` | `GridCell[8,14]`, minerals, gas, income, workers, supply, `incomingSends` |
| `SecuritySystem` | `src/engine.js` | Shared team HP pool with shield and armor |
| `TowerBlueprint` | `src/data.js` | Pure data: cost, upgrade path, HP, damage, speed, range, attributes, ability |
| `UnitEntity` | `src/engine.js` | Building ↔ AI agent, stores `homePosition`, resets at round end |
| `CombatAI` | `src/engine.js` | Re-acquires a target every **0.2 s**, targeting priority, waypoint fallback |
| `DamageCalculator` | `src/engine.js` | `base × attackType↔armorType multiplier × modifiers` |
| `LaneAssistSystem` | `src/engine.js` | Teleports survivors to the assist zone after a clear |
| `EconomyManager` | `src/engine.js` | Fixed **1 s** gas tick; Killem leak slowdown |
| `CommandManager` | `src/engine.js` | Every intent (`CmdPlaceTower`, `CmdBuySend`, …) is validated before mutating state |
| `AudioEngine` | `src/audio.js` | Synthesized SFX via Web Audio, zero assets |

All authoritative simulation runs in one place; rendering (`src/render.js`) and
interface (`src/ui.js`) only read state and issue commands, so the loop can be moved
behind a host/server for multiplayer state sync.

## Game systems

- **12 builders** with 6 tiers each, real wiki tower names, upgrade paths and abilities.
- **31 waves** from the archived creep table; bosses on 10/20/30/31; escalating DR.
- **Damage types:** Normal, Magic, Piercing, Siege, Chaos.
  **Armor types:** Unarmored, Light, Armored, Massive, Mechanical.
- **Abilities:** evade, multi-shot, splash, DoT, stun, slow, amp, lifesteal, shields,
  reflect, summons and auras (attack speed/damage/HP/energy/shield).
- **Economy:** kill minerals, per-round income, gas workers with flow/speed upgrades,
  supply limit, SS upgrades and 10 send units that permanently raise income.
- **Modes:** 1×/3× waves, Select/Chaos builders, Arcade/Practice, 4 difficulties and 6 mutators.

## Official map data (fetched from the SC2 Arcade API)

`src/official.js` contains exact metadata harvested from
`https://sc2arcade.com/api/maps/1/251428/details`:

- Map id/bnet id, author (kelson), version **v13.6**, 8-player arcade map, archive name.
- All game attributes verbatim: Race, Cooperative, Builders (Vote/Standard/Chaos/
  Chaos Refined/Random Refined/Random Draft/Hostile Draft/Full Draft/Classic/
  Classic Refined), Waves (Vote/1x/3x), Flags, Votes and Lobby categories.
- All 11 official game variants (3x Select, 3x Draft, 3x Dynamic, 3x Classic,
  1x Lobby, One on One, Cooperative, 2v2 Cooperative, Practice, Max Eco, Boss Defense).
- The verbatim "How to play" sections and full patch notes for v13.2 / v13.4 / v13.6
  (available in-game via **OFFICIAL PATCH NOTES v13.6**).

Implemented from that data: Chaos Refined (one shared random builder per wave),
Classic (no mutators), Bosses flag (extra bosses every 5th wave), Race selection and
the exact mode labels.

## Data sources

Additional stats and rules came from the archived community wiki (Fandom, via the
Jina text proxy), Namu Wiki, the standardof.net Ghost Builder guide and the Reddit
beginner guide. The exact damage/armor chart now uses all six damage types
(Piercing/Normal/Magic/Siege/Chaos/Spell) and six armor types
(Massive/Light/Armored/Mechanical/Biological/Psionic/Heroic — the wiki text says
"six" but its table lists seven); Spell deals exactly 0 to Psionic. Tower names and upgrade paths follow the archived builder pages, and Ghost/Nature
support the original three-stage upgrades (Spectre → Wraith → Mercurial,
Yggdrasil → Tree of Life → Tree of Knowledge). Nature costs/attributes are taken
verbatim from the wiki table, and the Ancient (Ancestry 8% shields) and Nature
(Winter's Grasp slow/entangle) racial passives are simulated in both solo and MP.

From the Security System and mode-selection wiki pages:
- **Security System orbs** — Red (+12 damage), Blue (+350 shields/energy),
  Green (+1000 life, +2 regen). Each orb costs `80 + 10 × orbs of that colour
  already bought`, grants +4 income, and is team-shared in multiplayer.
- **Gas Cap** — 10×wave+40 (1–10), 20×wave+80 (11–20), 30×wave+160 (21–30),
  uncapped at 31.
- **Three Ex** — triple creeps, 600 starting minerals and 15 supply.
- **Veteran** — mutator with stronger creeps and +50 % refinery gas.
- The Security System auto-attacks nearby leaked creeps and regenerates from green orbs.

For maximum visual fidelity, the selection screen, arena floor and command card use
the **public map-listing screenshots from sc2arcade.com** as backdrops, with our own
game entities and UI layered on top. These are community-published screenshots of the
arcade map, not extracted Blizzard model/texture files. The map archive
itself (`SquadTD.SC2Map`, ~8.2 MB) is not downloadable without a signed-in Battle.net
account.

## Commander ladder & match archive

Multiplayer results are rated automatically with Elo (K=32) and archived in memory:

- `GET /ladder` — top 20 commanders (rating, wins, losses, streak).
- `GET /mp/matches` — recent match metadata.
- `GET /mp/matches/:id` — the full final snapshot for that match.
- **`/ladder.html`** — standalone live leaderboard page (auto-refresh every 15 s).

POST requests to `/mp/*` are rate-limited to 60 per IP/minute. Finished matches are
recorded exactly once, so ratings cannot be farmed by repeated polling.

## Files

```
index.html          screens, HUD, overlays, stats modal
ladder.html         standalone live commander leaderboard
styles.css          SC2-inspired dark/teal interface
src/data.js         builders, towers, waves, sends, mutators, targeting, armor chart
src/engine.js       state machine, boards, combat AI, economy, commands, stats
src/render.js       canvas arena, units, effects, particles, enemy-lane minimap
src/audio.js        procedural Web Audio sound engine
src/ui.js           selection screen, HUD, input, tooltips, stats, export
src/progression.js  XP, levels, builder unlocks (CAREER mode)
src/profile.js      persistent career profile, medals, recent matches
src/replay.js       match recorder and replay-viewer data
src/main.js         bootstrap
src/mp-game.js      authoritative 8-player 4v4 simulation (server)
src/mp-client.js    client adapter: polls host, exposes Game-shaped view
src/profile.js      career stats, 12 achievements, localStorage persistence
src/progression.js  XP/levels and builder unlocks (CAREER mode)
src/replay.js       compact frame recorder, JSON round-trip, replay view for render()
src/ladder.js       pure Elo ladder + capped match archive (server state)
src/ladder-ui.js    leaderboard page controller
tests/              node --test suites for engine, multiplayer, profile and replay
server.js           static server + multiplayer room host (zero dependencies)
Dockerfile          container image for public deployment
render.yaml         Render blueprint
railway.json        Railway config
fly.toml            Fly.io config
DEPLOY.md           step-by-step public deployment guide
MEGA_PLAN.md        self-analysis, roadmap and completion checklist
REQUIREMENTS.md     runtime, environment and quality requirements
```

See `MEGA_PLAN.md` for the self-analysis and delivery plan, and `REQUIREMENTS.md`
for system/quality requirements.
