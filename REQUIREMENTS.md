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

1. Headless simulation must complete 3+ waves without exceptions for all builders.
2. Browser flow must complete select → build → combat → round end with no console errors.
3. `README.md`, `MEGA_PLAN.md` and this file must be current.
4. Final deliverable zipped to the Desktop.
