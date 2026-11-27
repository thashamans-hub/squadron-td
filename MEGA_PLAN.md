# MEGA PLAN v2 — Squadron TD: Next Level

**Analyserad / exekverad:** 2026-11-27  
**Status:** Live på https://squadron-td.onrender.com

## 0. Analys av läget

**Fungerar redan:** 8-spelars multiplayer med rum, auktoritiv server, bots, 12 builders,
31 vågor, mutators, statistik, ljud, partiklar, officiell kart-data, publish på Render.

**Gap som identifierades:**
1. Om en spelare laddar om sidan tappas anslutningen och platsen i rummet.
2. Det finns inget sätt att se öppna rum — man måste gissa rumskoden.
3. Ingen kommunikation mellan spelare i matchen (lagtaktik kräver chat).
4. Wave-intelligensen visar vågens typ men inte vilken skadetyp som kontrar.
5. Inget verktyg för att jämföra tornens effektiva DPS mot nästa våg.

## 1. Server (`server.js`)
- `/mp/rejoin` — återanslut med sparad player-id till samma rum.
- `/mp/chat` — broadcast av meddelanden in i auktoritiv händelseström.
- `chat`-historik sparas i varje MPGame (50 senaste) och ingår i snapshot.

## 2. Klient (`src/mp-client.js`)
- `rejoin()`, `chat()`, `chat` i view.
- Spara `{room,id}` i localStorage per rum.

## 3. UI (`index.html`, `styles.css`, `src/ui.js`)
- Lobby: **RESUME** (återanslut), **BROWSE ROOMS** (lista öppna rum).
- MP-spel: chattfönster med input och skicka.
- Wave-intel: **COUNTER**-rad med bästa skadetyp mot vågens rustning.
- **TOWER CALC**-modal: effektiv DPS per torn mot nästa våg, sorterat.

## 4. Dokumentation & leverans
- `README.md`, `REQUIREMENTS.md`, `CHANGELOG.md` uppdaterade.
- Push till GitHub → Render auto-deploy.
- Zip:ar på skrivbordet uppdaterade.

## 5. Definition of Done
- [x] Analys och plan
- [x] Reconnect + room browser
- [x] Chat
- [x] Counter-intel + tower calculator
- [x] Docs + deploy + zip
