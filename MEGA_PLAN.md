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
