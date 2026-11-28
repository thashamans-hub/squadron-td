# Requirements — Squadron TD Pro Edition

## Functional requirements

| ID | Requirement | Status |
|---|---|---|
| FR-01 | Builder selection with 12 builders, 6 tower tiers each | Implemented |
| FR-02 | Build phase with countdown and 8×14 grid | Implemented |
| FR-03 | Towers morph into AI fighters during combat | Implemented |
| FR-04 | Fighters reset to `homePosition` with full HP at round end | Implemented |
| FR-05 | 31 waves with bosses, armor/damage chart and damage reduction | Implemented |
| FR-06 | Mineral kills + cumulative income paid each round | Implemented |
| FR-07 | Gas workers with fixed 1 s tick, gas-flow and speed upgrades | Implemented |
| FR-08 | Supply limit and Security System upgrades | Implemented |
| FR-09 | 10 send units, gas cost, permanent income, enemy-lane spawn | Implemented |
| FR-10 | Adaptive AI opponent with defenders and sends | Implemented |
| FR-11 | Validate every player command before mutating state | Implemented |
| FR-12 | Lane assist teleport after clearing a wave | Implemented |
| FR-13 | Mutators (6) affecting real simulation values | Implemented |
| FR-14 | Chaos builder rerolls towers at start and each wave | Implemented |
| FR-15 | Targeting priority modes (F5) | Implemented |
| FR-16 | Difficulty presets and practice mode | Implemented |
| FR-17 | Per-wave statistics, chart and JSON match-log export | Implemented |
| FR-18 | Procedural audio with mute control | Implemented |
| FR-19 | Speed 1×/2×, pause and help overlays | Implemented |
| FR-20 | Visual particles and screen shake | Implemented |
| FR-21 | 8-player rooms, 4v4 teams and shared team Security Systems | Implemented |
| FR-22 | Authoritative server validates all remote commands | Implemented |
| FR-23 | Lobby with callsign, builder, ready state and host start | Implemented |
| FR-24 | Bots fill empty slots so any player count 1–8 is playable | Implemented |
| FR-25 | Snapshot polling and client-side interpolation-ready view | Implemented |
| FR-26 | Exact official map metadata/attributes/variants/patch notes embedded | Implemented |
| FR-27 | Chaos Refined, Classic and Bosses flag implemented from official options | Implemented |
| FR-28 | In-game patch-notes and how-to-play viewer | Implemented |
| FR-29 | Public deployment: Docker/Render/Railway/Fly configs + `/health` | Implemented |
| FR-30 | Multiple rooms, room codes and shareable invite links | Implemented |
| FR-31 | Session resume after page reload | Implemented |
| FR-32 | Public room browser | Implemented |
| FR-33 | Per-team chat with server-side broadcast | Implemented |
| FR-34 | Damage-type counter intel and effective-DPS tower calculator | Implemented |
| FR-35 | Persistent XP/levels and builder unlocks (CAREER mode) | Implemented |
| FR-36 | Career medals and recent-match history | Implemented |
| FR-37 | Command Lab: tier-6 comparison across all builders/armors | Implemented |
| FR-38 | Tactical replay recording, scrubbing and JSON export | Implemented |
| FR-39 | Build presets (save/load tower layout via commands) | Implemented |
| FR-40 | Team ping and bot takeover on disconnect | Implemented |
| FR-41 | Master-volume setting persisted locally | Implemented |
| FR-42 | Exact 6×6 damage/armor chart incl. Spell vs Psionic | Implemented |
| FR-43 | Wiki-accurate tower names/paths for all builders | Implemented |
| FR-44 | Three-stage upgrades (level 0/1/2) in solo and MP | Implemented |
| FR-45 | Tal'darim and Random Custom builders (15 total) | Implemented |
| FR-46 | Endless generated waves beyond 31 | Implemented |
| FR-47 | Co-op and 1v1 lobby modes (solo + MP) | Implemented |
| FR-48 | Replay import from JSON | Implemented |
| FR-49 | In-match COACH advisor | Implemented |
| FR-50 | Wiki-verified tower names across all 15 builders | Implemented |
| FR-51 | Spell vs Psionic deals exactly 0 damage | Implemented |
| FR-52 | Wiki-exact Nature costs, attributes and three-stage upgrade | Implemented |
| FR-53 | Ancient Ancestry and Nature Winter's Grasp passives (solo + MP) | Implemented |
| FR-54 | Security System orbs with exact colour costs/effects | Implemented |
| FR-55 | Gas Cap formula per wave (solo + MP) | Implemented |
| FR-56 | Three Ex starting resources (600 minerals / 15 supply) | Implemented |
| FR-57 | Veteran mutator (creep scaling + 50% gas) | Implemented |
| FR-58 | SC2-style diamond floor/blue grid and War Center command card | Implemented |
| FR-59 | Original listing screenshots as select/arena/command-card backdrop | Implemented |
| FR-60 | Exact isometric 8×10 grid projection and inverse mouse mapping | Implemented |
| FR-61 | SC2-style 46px header / 256px sidebars / stage HUD | Implemented |
| FR-62 | Standalone 8-player Double-H arena view | Implemented |
| FR-63 | Main game Double-H map with isometric platforms, clean floor, camera + minimap | Implemented |
| FR-64 | Green START WAVE button in top bar | Implemented |
| FR-65 | Arena hover inspector for towers/units | Implemented |
| FR-66 | Floating damage text and leak trails in Double-H view | Implemented |
| FR-67 | Smoothed camera easing on pan/focus | Implemented |
| FR-68 | Boss Rush flag in lobby | Implemented |
| FR-42 | Pixel-space range/aggro conversion from grid-cell data | Implemented |
| FR-43 | Ability parity between solo and authoritative multiplayer | Implemented |
| FR-44 | Targeting priority transmitted to the authoritative host | Implemented |
| FR-45 | Sends spawned in opponent lanes and consumed on SS impact | Implemented |
| FR-46 | Per-player event cursors + `snapshot.over` end-screen fallback | Implemented |
| FR-47 | Fault-isolated room ticks, room TTL and hard room cap | Implemented |
| FR-48 | Headless regression suite (`npm test`, 26 checks) | Implemented |
| FR-49 | Elo ladder and capped match archive from finished MP rooms | Implemented |
| FR-50 | Public live leaderboard page (`/ladder.html`) | Implemented |
| FR-51 | Per-IP rate limit on multiplayer POST endpoints | Implemented |
| FR-52 | Canvas resize only on dimension change; renderer never mutates game state | Implemented |
| FR-53 | Reduced-motion support and positive canvas scale on narrow screens | Implemented |
| FR-54 | Career export/import with schema validation and builder stats | Implemented |

## Non-functional requirements

- **Runtime:** modern browser with ES modules, Canvas 2D and Web Audio (Chrome/Edge/Firefox).
- **Server:** Node.js ≥ 18 for `npm start`; serves static files only.
- **Dependencies:** none. No npm packages, no CDN, no external assets.
- **Performance:** 60 Hz target; simulation capped at 50 ms steps; particle pool capped at 600.
- **Determinism friendly:** all simulation lives in `Game`; UI and rendering never mutate it
  directly. Commands go through `CommandManager`. Safe to relocate to an authoritative host.
- **Accessibility / UX:** visible hotkeys, tooltips, status text, pause, mute and help overlay.
- **Offline:** works without network after files are present.
- **Legal:** original vector visuals; no Blizzard or community map art is bundled.

## Known limitations

- Not a byte-exact copy of the proprietary StarCraft II map: original `.SC2Map`, Galaxy
  scripts and Blizzard art assets are neither available through the public links nor
  distributable here. Some late-game stat values are reconstructed from archived wiki data.
- Multiplayer uses HTTP polling at ~5 Hz rather than WebSockets; suitable for LAN/local play.
- The server keeps no persistent accounts or match history after restart.
- Web Audio requires a user gesture before playback; audio initializes on "Start Game".

## Quality gates

1. `npm test` must pass all 26 headless checks.
2. Headless simulation must complete 3+ waves without exceptions for all builders.
3. Browser flow must complete select → build → combat → round end with no console errors.
4. Career medals, Command Lab and Tactical Replay must open and render in-browser.
5. `README.md`, `MEGA_PLAN.md`, `CHANGELOG.md` and this file must be current.
6. Final deliverable zipped to the Desktop.
