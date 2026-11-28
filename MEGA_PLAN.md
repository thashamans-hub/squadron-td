# MEGA PLAN v4 — Exakthets-pass: rutnät, rustning, uppgraderingar, raser

**Analyserad / exekverad:** 2026-11-27

## 0. Djupforskning (källor)
- `sc2arcade.com/api/maps/1/251428/details` — officiella attribut, 11 spellägen, patch notes 13.2/13.4/13.6.
- `r.jina.ai/.../squadtd.fandom.com/wiki/*?action=raw` — arkiverade builder-sidor:
  Ghost, NATURE, Elemental, Mechanical, Shadow, Celestial, Ancient, Automaton, Soul, Sylphy, Custom, Random.
- `standardof.net/.../starcraft-2-squadron-td-ghost-builder-tower-guide` — kompletta Ghost-tornstatistik med
  kostnader, supply, HP, skada, attack speed, räckvidd och abilities.
- Användarens egen arkitekturspec: `GridCell[8, 14]` (behålls oförändrat).

## 1. Analys / gap
| # | Gap | Åtgärd |
|---|-----|--------|
| G1 | Damage/armor-tabellen var fel (5 typer, fel multiplikatorer) | Exakt 6 damage-typer och 6 armor-typer från Fandom |
| G2 | Tornnamn och uppgraderingsvägar var delvis påhittade | Ersätt med wiki/standardof-namn för alla builders |
| G3 | Bara 2 upgrade-steg; originalet har 3 för vissa torn | Lägg till `up2` och stöd för nivå 2 i motor/UI |
| G4 | Builder-passives var approximerade | Exakta passives från builder-sidorna |
| G5 | Tal'darim och Random Custom saknades | Lägg till som builders |
| G6 | Anti-typ 'Spell'/'Psionic' saknades | Lägg till och påverka skada |

## 2. Exekvering
- `src/data.js`: exakt DAMAGE_TYPES/ARMOR_TYPES + 6 typer; uppdatera BUILDERS med korrekta
  tornnamn, `cost/upCost/up2`, passives; lägg till Tal'darim + Random Custom.
- `src/engine.js`: stöd för 3 upgrade-nivåer (`level` 0/1/2), korrekt `up2`-statistik,
  Spell-skada ignorerar Psionic.
- `src/ui.js`: visa `up2` i select/inspect/tooltip; upgrade-knapp cyklar 0→1→2.
- `src/mp-game.js`: samma upgrade-nivåer i multiplayer.
- QA: `npm test`, headless sim, browser smoke.
- Docs + push + manuell Render-deploy + zip.

## 3. Done
- [x] Research
- [ ] Exakt tabell + builders
- [ ] 3-stegs uppgraderingar
- [ ] Nya builders
- [ ] QA + docs + deploy + zip

## 9. Exakthets-pass v4 — genomford
- Exakt damage/armor-tabell: 6 damage-typer (Piercing/Normal/Magic/Siege/Chaos/Spell)
  och 6 armor-typer (Massive/Light/Armored/Mechanical/Biological/Psionic/Heroic);
  Spell g_or 0 mot Psionic.
- Ghost-torn namn/stats fran standardof-guiden, inkl. 3-stegs
  Spectre -> Wraith -> Mercurial och Wanderer -> Soul of Hero/Soul of Villain.
- Tornnamn for Elemental, Mechanical, Nature, Shadow, Ancient, Automaton, Soul, Sylphy
  ersatta med arkiverade wiki-namn.
- Nya builders: TAL'DARIM och RANDOM CUSTOM (nu 15 valbara).
- 3-stegs upgrade-system i bade single-player och multiplayer
  (level 0/1/2, korrekt kostnad, supply, HP, skada och ability).
- Verifierat: npm test 17/17 och browser smoke (Spectre -> Wraith -> Mercurial).

---

# MEGA PLAN v5 — Endless, Coach, Modes & Replay IO

## 0. Sjalvanalys
- Grundspelet ar nu exaktare (6x6 skadetabell, wiki-namn, 3-stegsuppgraderingar, 15 builders).
- Gap: bara 31 vagor sedan slut; inga officiella lag-lagen (Co-op/1v1);
  replay kan exporteras men inte importeras; inget aktivt bygg-radgive.

## 1. Endless waves (efter v31)
- `WAVES[31..]` genereras deterministiskt: HP/skada skalar, boss var 5:e vaga,
  ny "Crazed Sheep" som wiki/namu nmner (round 32).
- Game/MPGame: `waveFor(n)` returnerar genererad vaga nar n>31; finish() sker inte.

## 2. Officiella lobby-lagen
- COOPERATIVE: alla spelare i samma lag, delad SS, inga sends mellan lag.
- ONE ON ONE: max 2 spelare, 1v1, SS 3000.
- Valve i select-screen (LOBBY: ARCADE / CAREER / PRACTICE / CO-OP / 1V1)
  och i MP-lobbyn (gameMode i /mp/join).

## 3. Replay IO
- File input "IMPORT REPLAY" i select-screen; las JSON, validera, oppna viewer.

## 4. Coach-panel
- HUD-knapp "COACH"; rattar nuvarande vaga + egna torn,
  visar rekommenderad damage-typ, vilken tier som har bast DPS/mineral
  och varning om for lite DPS mot vagens totala HP.

## 5. Leverans
- npm test, browser smoke, README/REQUIREMENTS/CHANGELOG, push, zip.
- Deploy: Manual Deploy nar browse-ar ansluten.

## 6. Genomfort v5
- Endless waves via getWave(n) i data.js; motorer och UI anvander den.
- CO-OP/1v1 i select-screen och MP-lobby (gameMode i /mp/join, MPGame.mode).
- Replay-import via FileReader, COACH-panel med damage/armor/DPS-radgivning.
- Verifierat: npm test 26/26, headless v32->33, browser smoke (coach) utan fel.

---

# MEGA PLAN v6 — Online-granskning mot originalkallorna

## 0. Nya fynd (kallor: Fandom raw via Jina)
- Security System: 3 orb-typer (Rod/Blad/Grön), +4 income, kostnad 80+10*antal
  av samma farg; team-delat. 10 infusion-kombinationer med 3-stegs bonusar.
- Mode Selections: 3x ger 3x creeps + 2x startmineral +5 supply; Veteran
  (starkare creeps, +50% gas); Gas Cap formel per wave; Reflex (SP).
- Creep-tabellen bekraftar v1-31 (v31 Unarmoured = Biological, v17 Mech = Mechanical).

## 1. Atgarder
- SS-orbs med exakt kostnad/effekt i solo + MP, team-delat.
- Gas Cap per wave (10*w+40, 20*w+80, 30*w+160, v31 none).
- 3x-start: 600 mineral, 15 supply.
- Veteran-lage: +20% creep-HP per 5 wave, +50% gas.
- Verifiering: tester, browser, push, deploy, zip.

---

# MEGA PLAN v7 — Arena UX & Tactical Feedback

## 0. Sjalvanalys
- Kartan, kameran, minimappen med Fog of War, teamstatus och UI ar pa plats.
- Gap: ingen hover-information om enheter i arenan, inga skadetal/lackageffekter,
  kameran hoppar i stallet for mjuk panorerin, och Bosses-flaggan ar inte synlig i lobbyn.

## 1. Atgarder
- dhHitTest(sx,sy,game): hover/click pa torn och enheter i arenan ->
  tooltip med namn, HP, skada, rustning, typer.
- Render: flytande skadetal, ringar och lackage-spar langs H-bryggan.
- Kamera: mjuk lerp mot target vid minimap-klick / MY LANE.
- Lobby: BOSS RUSH-flagga (var 5:e vaga boss) kopplad till flag:'bosses'.
- TEAM STATUS: allierade torn antal vaxer med vagan (4v4-kansla).

## 2. Leverans
- npm test, browser smoke, README/REQUIREMENTS/CHANGELOG, push, deploy, zip.
