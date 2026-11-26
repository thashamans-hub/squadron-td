# MEGA PLAN — Squadron TD: Pro Edition

**Analyzed / executed:** 2026-11-26  
**Goal:** Ta spelet från "fungerande tribute" till "proffsigt och komplett" — egna system,
djupare strategi, bättre känsla, uppdaterad dokumentation och leverans.

---

## 0. Analys av nuvarande läge

**Styrkor:** Komplett spelbar loop, 12 builders, 31 vågor, korrekt fas-maskin,
PlayerBoard/GridCell[8,14], CombatAI, DamageCalculator, EconomyManager,
LaneAssistSystem, CommandManager, send-system, fiende-AI och fungerande UI.

**Gap som identifierades:**
1. Inga mutators (originalet har t.ex. Glass Cannon, Capitalism, Mini Bosses).
2. Chaos-builder var inte riktigt kaos — statiska torn.
3. Ingen ljuddesign.
4. Ingen statistikhistorik eller export.
5. Ingen targeting-priority (F5 i originalet).
6. Inga svårighets-/practice-lägen.
7. Renderingen saknade partiklar, skärmskakning och "juice".
8. Dokumentationen saknade requirements och plan.

## 1. Dataskikt (`src/data.js`)
- `MUTATORS` med 6 mutatorer och effektparametrar.
- `TARGETING_MODES` med 5 prioriteter.
- `DIFFICULTIES` med 4 presets.

## 2. Motorkikt (`src/engine.js`)
- Mutator-effekter på HP, skada, attack speed, gas, send-kostnad och bossar.
- `rerollChaosTowers()` vid game start och varje våg.
- Targeting-priority i `findTarget()`.
- `MatchStats` per våg + ackumulerade totals.
- Adaptiv fiende-AI via difficulty.ai.
- Practice-läge (ingen fiende-SS-attack, inga AI-sends/fighters).
- Spell immunity för Mini Bosses.

## 3. Ljud (`src/audio.js`)
- WebAudio-syntetiserade SFX: build, upgrade, sell, worker, gas, wave, shot, hit,
  death, leak, send, income, win, lose, click.
- Mute och volym.

## 4. UI (`index.html`, `styles.css`, `src/ui.js`)
- Lobby: mutator-väljare (max 3), difficulty, practice.
- HUD: speed 1×/2×, mute, stats, targeting-priority.
- Statistikmodal med canvas-diagram och tabell.
- Export av match-logg som JSON.
- F5, M och uppdaterad help-text.

## 5. Rendering (`src/render.js`)
- Partikel-system med pool-gräns.
- Skärmskakning vid SS-skada och boss-träff.
- Homing-projektiler med spår.
- Status-pip och förbättrade health/shield-bars.

## 5b. Multiplayer (efter användarens begäran)
- `src/mp-game.js`: auktoritiv 4v4-simulering med 8 `PlayerBoard`:er, team-SS,
  8 banor, send-köer, bots för tomma platser och snapshot-serialisering.
- `server.js`: HTTP-endpoints `/mp/join`, `/mp/ready`, `/mp/start`, `/mp/cmd`,
  `/mp/state`, `/mp/leave` + 20 Hz simulationsloop.
- `src/mp-client.js`: pollar hosten och exponerar ett Game-liknande view-objekt
  så befintlig HUD/render/command-kod fungerar oförändrad.
- UI: lobby-overlay med callsign, builder, ready, start, player slots och leave.

## 5c. Officiell kart-data (från länken sc2arcade.com/map/1/251428/)
- API:n (`/api/maps/1/251428`, `/details`) gav exakt metadata, alla attribut,
  11 spellägen, "How to play" och patch notes för 13.2/13.4/13.6.
- `src/official.js` lagrar allt ordragrant.
- Implementerat: Chaos Refined, Classic (inga mutators), Bosses-flaggan, Race-val
  och in-game patch-notes-visare.

## 5d. Publik webbplats
- Flera rum i servern (`/mp/rooms`, `?room=CODE`), auto-open av lobby via URL.
- Join-länk med rumskod + COPY INVITE LINK, room persist i localStorage.
- Deploy-configs: Dockerfile, render.yaml, railway.json, fly.toml, Procfile.
- `/health`-endpoint och DEPLOY.md med steg-för-steg för Render/Railway/Fly/Docker/LAN.

## 6. Dokumentation & leverans
- `README.md` — alla nya funktioner.
- `REQUIREMENTS.md` — krav och kvalitetsgränser.
- `MEGA_PLAN.md` — denna fil.
- Headless smoke-test och webbläsar-test (inga console errors).
- Zip på skrivbordet.

## 7. Definition of Done
- [x] Analys och plan
- [x] Mutators + chaos-reroll
- [x] Targeting + stats + audio
- [x] UI-kontroller + modal + export
- [x] Render juice
- [x] Docs uppdaterade
- [x] QA: headless + browser
- [x] 8-spelars multiplayer (lobby, 4v4, bots, synk)
- [x] Zip uppdaterad på skrivbordet
