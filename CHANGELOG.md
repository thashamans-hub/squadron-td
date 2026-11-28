# Workspace Changelog

## 2026-11-27 - Squadron TD v5: Performance, Ladder & Fortification
- **Squadron TD**
  - Ny `src/ladder.js`: Elo (K=32) och matcharkiv (cap 50), dedupe per match-id.
  - Servern archiverar avslutade rum och exponerar `/ladder`, `/mp/matches`,
    `/mp/matches/:id` samt rate-limit (60 POST/IP/minut).
  - Ny fristående leadersida `ladder.html` + `src/ladder-ui.js` med live-uppdatering.
  - Renderer: canvas storleksändras bara vid behov, `__lastHp` → WeakMap,
    shake-hoppa vid 0, reduced-motion och positiv skala på smala skärmar.
  - Karriär: export/import med versionsvalidering, per-builder-statistik och medalprogress.
  - `npm test`: 26/26 gröna (nya ladder-, portabilitets- och render-tester).
  - README/REQUIREMENTS/MEGA_PLAN_V5/CHANGELOG uppdaterade.

## 2026-11-27 - AI PC Control v15 "Neural Speed"
- **ai-pc-control**
  - Egen gap-analys och MEGA-plan i `MEGA_PLAN_V15.md` (före kodändring).
  - Ny `core/cache.py`: deterministisk svarscache (prompt + kommando + bildhash, TTL).
  - Ny `core/resilience.py`: circuit breaker med half-open-återhämtning per leverantör.
  - Ombyggd `core/llm.py`: parallell leverantörs-race, token/kostnads-metrik,
    `repair_json()` för ogiltig AI-json, promptcache.
  - Ny `core/macros.py`: `macro:<namn>`, `Ctrl+Alt+M`, `--macro`, `--list-macros`.
  - Nytt `tools/benchmark.py` + `--benchmark`: latens/tokens per leverantör → JSON-rapport.
  - Dashboard: live-sparkline, leverantörspiller, cache-rate och `/api/metrics`.
  - Rättat koordinatkontraktet (absoluta bildpixlar) även för `AIBot`.
  - README, requirements, `.env*`, PROJECT_STATUS uppdaterade. **97/97 tester gröna.**
  - Tre zippar på skrivbordet uppdaterade via `tools/package.py`.

## 2026-11-27 - AI PC Control: OpenAI-stöd och snabbare svar
- **ai-pc-control**
  - Ny leverantör `openai` (`.env`: `OPENAI_API_KEY`, `OPENAI_MODEL=gpt-4o-mini`,
    `OPENAI_BASE_URL`, `OPENAI_IMAGE_DETAIL`) via `/v1/chat/completions` med JSON-läge
    och skärmbilder. Fungerar även som fallback.
  - Snabbare: poolad `requests.Session` (återanvända anslutningar), 2 retries i
    stället för 3, timeout 45 s i stället för 120 s, `GENERATION_MAX_TOKENS=768`.
    En 404 på Ollamas `/v1` går nu direkt till `/api/chat` utan dubbelt anrop.
  - `tools/doctor.py` visar aktiv leverantör/modell och OpenAI-nyckelstatus.
  - README, `.env`, `.env.example` och requirements uppdaterade. Tester: 68/68 gröna.

## 2026-11-27 - Squadron TD Command & Control (v3)
- **Squadron TD (live)**
  - Competitive integrity: räckvidd/aggro i pixel, ability-paritet solo/MP, sköld absorberar
    före HP, F5-targeting skickas till servern, sends går till motståndarens lane.
  - Läckande attackers konsumeras vid SS-träff så vågor avslutas; hourglass-belöning
    och summon-ability reparerade; SS-blink dämpas; `finish()` idempotent.
  - Servern: per-spelare event-cursors, `snapshot.over`-fallback, isolerade room-ticks,
    room-TTL och hårt tak på antal rum; OPTIONS/CORS och kort cache på ES-moduler.
  - Karriär: 12 medals med unlock-toasts och resultatvy; replay metadata-fix.
  - Kvalitet: `npm test` med 17 headless regressionstester (alla gröna).
  - README/REQUIREMENTS/MEGA_PLAN/CHANGELOG uppdaterade.

## 2026-11-28 - Arena UX & Tactical Feedback
- **Squadron TD (live)**
  - Hover-tooltip i arenan for torn/enheter (HP, skada, rustning, typ).
  - Flytande skadetal och lackage-spar mot West SS i Double-H-vyn.
  - Mjuk kamera-lerp vid minimap-klick och MY LANE.
  - BOSS RUSH-flagga i lobbyn (boss var 5:e vaga).
  - Pill-knappar i top-baren radbryts inte.

## 2026-11-27 - UI Finetuning
- **Squadron TD (live)**
  - Double-H-minimap renderas i rutan nere till vanster med klick-panorering
    och Fog of War over motstandarnas H.
  - TEAM STATUS for vara 4 spelare i hogerpanelen.
  - Borttagen dubbel START WAVE-knapp i top-baren (endast bottenpanelen kvar).
  - Radar mellan pris och subtext i WAR CENTER-knapparna.

## 2026-11-27 - Main Game Double-H Map
- **Squadron TD (live)**
  - Huvudspelet anvander nu Double-H-kartan med bevarad isometrisk rymdgrafik,
    3D-enheter och War Center-docka.
  - Tomma plattor utan statiska enheter i golvet; kamera startar pa P1.
  - Interaktiv Double-H-minimap nere till vanster for panorer-ing och lackagevisning.
  - Gron START WAVE-knapp i top-baren bredvid byggtimern.
  - Fix: korrekt isometrisk invers for klick (kol+rad-offset).

## 2026-11-27 - 4v4 Double-H Arena
- **Squadron TD (live)**
  - Ny exakt separat vy `double-h.html` / `double-h.js` med anvandarens
    8-spelare Double-H-topologi (2600x1500), kamera-drag, minimap-pan,
    6x8-rutnat per spelare, 7 AI-spelare och team-SS.
  - Lanken fran huvudlobbyn och Dockerfile uppdaterad.

## 2026-11-27 - Isometric Grid & SC2 HUD Pass
- **Squadron TD (live)**
  - Exakt isometrisk 2.5D-projektion fran anvandaren: origin 0.48/0.44,
    tileW 54, tileH 31, 8x10 rutor, invers matris for musklick, GRID_MASK.
  - Hela granssnittet ombyggt efter SC2-designen: 46px topp, 256px paneler,
    stage med HP-bardar, lobby med builder-tabs och 6 tornkort.
  - npm test 34/34, browser-smoke utan fel.

## 2026-11-27 - Video Analysis Pass
- **Squadron TD (live)**
  - Djupare analys av YouTube-klippet (kapitel + maxres-thumbnail):
    boss "Fatty" v20, massiv Celestial-armé med gula sköldbubblor,
    segmenterade gröna HP-bårdar.
  - Render: sköldbubblor och segmenterade HP-bårdar tillagda.

## 2026-11-27 - Squadron TD Original Screenshots Pass
- **Squadron TD (live)**
  - Select-skarm, kartgolv och kommandokort anvander nu de publika originalskarmbilderna
    fran sc2arcade.com som bakgrund, med spelets enheter och UI ovanpa.
  - Dockerfile och zip inkluderar assets/.

## 2026-11-27 - Squadron TD Visual Fidelity Pass
- **Squadron TD (live)**
  - Kartan ombyggd efter originalskarmbilderna: diamantplattor med metallram,
    blatt rutnat (blå linjer), vägg med röda lampor, War Center med grön glod.
  - Kommandokort i SC2-stil längst ned: 6 tornslots med nummer/kostnad samt
    War Center-panel med Workers/Armor/Speed/Gas-rate.
  - Chattflyttning och kompakt econ-actions så allt ryms.

## 2026-11-27 - Squadron TD Online Rules Pass
- **Squadron TD (live)**
  - SS-orber (Rod/Blad/Grön) med exakt kostnad 80+10*antal, +4 income och
    team-delning i MP; SS:autoattack och grön regen.
  - Gas Cap-formel, 3x-startresurser och Veteran-mutator fran originalets regler.
  - npm test 34/34.

## 2026-11-27 - Squadron TD Deeper Check
- **Squadron TD (live)**
  - Nature: exakta kostnader/attribut fran wiki-tabellen och 3 steg
    (Yggdrasil -> Tree of Life -> Tree of Knowledge).
  - Racial passives simulated: Ancient Ancestry (+8% foes HP som skold)
    och Nature Winter's Grasp (slow-stackar + entangle vid allierad död).
  - Uppgradering pa nivå 2 kan nu byta damage/armor-typ.
  - npm test 30/30.

## 2026-11-27 - Squadron TD Deep Check
- **Squadron TD (live)**
  - Rattade kvarvarande felaktiga tornnamn (Celestial, Elemental, Custom, Random Custom).
  - Spell-vs-Psionic ger nu exakt 0 skada (tidigare minst 0,2).
  - Yggdrasil har 3 steg: Tree of Life → Tree of Knowledge.
  - Ny regresstest: 30/30 grona.

## 2026-11-27 - Squadron TD Endless & Coach
- **Squadron TD (live)**
  - Endlosa vager efter 31 (Crazed Sheep vid 32), bossar och skalning.
  - Officiella lobby-lagen CO-OP och 1v1, bade solo och multiplayer.
  - Replay-import fran JSON och COACH-radgivare med DPS/clear-time.
  - npm test 26/26, browser-smoke utan fel.

## 2026-11-27 - Squadron TD Exakthets-pass
- **Squadron TD (live)**
  - Exakt skade-/rustningstabell fran arkiverad wiki: 6 damage- och 6 armor-typer.
  - Korrekta tornnamn/uppgraderingsvagar for alla builders fran Fandom/Namu/standardof.
  - 3-stegs uppgraderingar (level 0/1/2) i bade single-player och multiplayer.
  - Nya builders: Tal'darim och Random Custom (15 totalt).
  - npm test 17/17, browser-smoke utan fel.

## 2026-11-27 - Squadron TD Career & Teamplay
- **Squadron TD (live)**
  - Career XP/levels + builder-unlock i CAREER-läge, medals och matchhistorik.
  - Command Lab (tier-6-jämförelse), taktisk replay med scrub/export.
  - SAVE/LOAD BUILD per builder, Shift+klick team-ping, bot-övertagande vid disconnect.
  - Inställningar med volymslider; saknade modal-element tillagda och renderbuggar fixade.
  - README/REQUIREMENTS/MEGA_PLAN uppdaterade.

## 2026-11-27 - Squadron TD Next Level
- **Squadron TD (live at squadron-td.onrender.com)**
  - Reconnect/RESUME SESSION, publit rum (BROWSE ROOMS), lagchatt i matchen.
  - Wave-counter (bästa skadetyp mot vågens armor) och TOWER CALC-modal
    (effektiv DPS per mineral mot nästa våg).
  - Render-buggar för snapshot-units åtgärdade (`buff`/`alive` fallback).
  - README/REQUIREMENTS/MEGA_PLAN uppdaterade.

## 2026-11-26 - Squadron TD Public Website
- **Squadron TD (browser tribute)**
  - Publik webbplats: flera rum med rumskoder, join-länkar (`?room=CODE`),
    auto-open lobby, COPY INVITE LINK, `/health` och deploy-configs
    (Docker, Render, Railway, Fly.io, Procfile) + `DEPLOY.md`.
  - Dokumentation uppdaterad.

## 2026-11-26 - Squadron TD Pro Edition + Official API data
- **Squadron TD (browser tribute)**
  - Exakt kartmetadata, attribut, 11 spellägen och patch notes 13.2/13.4/13.6
    inlästa från sc2arcade.com API (`src/official.js`) och visbara i spelet.
  - Nya lägen: Chaos Refined, Classic, Bosses-flagga och Race-val.
  - Dokumentation uppdaterad.
  - 8-spelars multiplayer: auktoritiv HTTP-host, 4v4-lag, lobby, bots för tomma platser
    och synkade snapshots (`src/mp-game.js`, `src/mp-client.js`, `/mp/*` endpoints).
  - Dokumentation uppdaterad: README, REQUIREMENTS, MEGA_PLAN.
  - Nya system: 6 mutatorer, true Chaos-reroll, targeting-priority (F5), 4 difficulty-presets,
    practice-läge, per-våg-statistik med diagram och JSON-export.
  - Proceduralt Web Audio-ljud (M för mute), 1×/2× speed toggle.
  - Rendering: partiklar, skärmskakning, homing-projektiler, status-pip.
  - Docs: `README.md`, `REQUIREMENTS.md`, `MEGA_PLAN.md` uppdaterade.
  - QA: headless multi-builder simulering + webbläsarflöde utan console errors.
  - Leverans: zip på skrivbordet uppdaterad.

## 2026-05-24 - Pro pass 5 (Philips 2.8.0)
- **PhilipsTheOneTvRemote 2.8.0**
  - Inline schema-valideringsfel i UI + tydliga serverfel.
  - `nextScheduleRunAt` i `/api/health` och diagnostics.
  - OpenAPI response-scheman för health/schedules.
  - Tester: 64/64 gröna.
- **GearS3Studio**
  - `release:check` script (check + test + doctor --strict).
- **Workspace**
  - Status-sektion i README, CI verify-mall.

## 2026-05-24 - Pro pass 4 (Philips 2.7.0)
- **PhilipsTheOneTvRemote 2.7.0**
  - Schema-validering: POST `/api/schedules` returnerar 400 med fältfel; UI visar fel.
  - Diagnostics: `schedules`, `nextScheduleRunAt`, `rateLimit`, configFiles.schedules.
  - Tester: 61/61 gröna.
- **GearS3Studio**
  - `doctor --strict` gör varningar till fel; varning för saknad CHANGELOG.
- **Workspace**
  - GitHub Actions CI-mall (`.github/workflows/verify.yml`) kör `npm run verify`.

## 2026-05-24 - Pro pass 3 (Philips 2.6.0)
- **PhilipsTheOneTvRemote 2.6.0**
  - Scheman-UI: redigera, kör nu, pausa/aktivera, ta bort, nästa körning.
  - API: `POST /api/schedules/run`, `nextRunAt` i scheman, schedules-count i `/api/health`.
  - Auth UX: sparad `REMOTE_TOKEN` injiceras automatiskt i alla `/api/*` fetch-anrop och SSE (`?token=`).
  - OpenAPI: request-scheman för schedules/schedules-run.
  - Tester: 58/58 gröna.
- **GearS3Studio**
  - CLI: `doctor --json` för CI-maskinläsbar kontroll.
  - Launcher: inga auto-popups; `Starta Gear Studio.ps1` öppnar fönster bara med `-Open`.
- **Workspace**
  - Root `verify`/`check:all` scripts, README/CHANGELOG-hygien.

## 2026-05-24 - Pro pass 2 (Philips 2.4.0-2.5.0)
- Schemaläggning backend + UI, command-log endpoint, rate-limit metrics, SSE token-query, channel refresh.

## 2026-05-24 - Pro pass 1 (Philips 2.2.0-2.3.0)
- REMOTE_TOKEN auth, SSE, OpenAPI, health, config export/import, command log clear, rate limit, live badge.
