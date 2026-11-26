# AEGIS // CS2 — Fair-Play 5v5 Hub, Server Monitor, CS2 Wiki, Marketplace & Cases

Live deployment: **https://cs2.idominiqe.com**

## Features
- **Fair-Play 5v5 Matchmaking & Squad Builder** — 5-slot party builder, server region & HWID anti-smurf filter, ready check (`10/10`), and interactive Captain Map Veto room.
- **LFG Community Finder** — Filterable open 5v5 lobbies and free-agent players by role, level, language, and Trust Score.
- **CS2 Server Monitor & Local API Host Checker** — Monitor CS2 servers, add new servers (`host:port`), verify via Valve Steam Master API (`/api/servers/check`), or run the zero-dependency local UDP `A2S_INFO` host checker (`npm run checker` / `node checker/aegis-host-checker.mjs`) on `127.0.0.1:27080` to query real local UDP ping, map, players, and VAC directly from the browser.
- **CS2 Wiki Database (`15,000+` items)** — Browse Skins, Cases & Capsules, Stickers, Patches, and Medals/Coins powered by `ByMykel/CSGO-API` & Steam Economy CDN with 3D inspect, crate contents viewer, and built-in crate simulator.
- **P2P Skin Marketplace & Provably Fair Case Opening** — Instant buy/sell with Cloudflare D1 persistence, smooth `requestAnimationFrame` roulette physics, multi-case (`1x`–`5x`) unboxing, and 2x/5x Skin Upgrader.
- **Temporary Guest Session Identity** — Unique random tactical callsign per browser session with 1-click reroll/rename.

## Development
```bash
npm install
npm run dev
```

## Local UDP Host Checker (`A2S_INFO`)
```bash
npm run checker
# or download aegis-host-checker.mjs and run:
node aegis-host-checker.mjs
```
