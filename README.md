# AEGIS // CS2 — Fair-Play 5v5 Hub, Server Monitor, CS2 Wiki, Marketplace & Cases (Engine V2)

Live deployment: **https://cs2.idominiqe.com**

## Engine Architecture (V2)
- **Frontend SPA State & Caching**: Vite + React 18 + TypeScript + Tailwind CSS + **Zustand** (persisted wallet, inventory, medals, WS telemetry) + **TanStack Query** (cached bootstrap, servers & 15,000+ item CS2 Wiki queries).
- **Hardware-Accelerated Roulette & 3D WebGL**:
  - GPU compositor **CSS `translate3d` + `cubic-bezier(0.10, 0.88, 0.16, 1)`** roulette strips with passive `DOMMatrixReadOnly` **Web Audio API** tick synchronization.
  - Lazy-loaded **Three.js (`@react-three/fiber`)** interactive 3D holographic skin stage inside Marketplace & CS2 Wiki inspectors (served via CORS-safe `/api/img-proxy`).
- **Real-Time Live Feed (`WebSockets`)**:
  - Native WebSockets (`wss://cs2.idominiqe.com/api/ws`) powered by **Cloudflare Durable Objects Hibernation API (`LiveHubDO`)** broadcasting live case drops, lobbies, marketplace trades, and new CS2 servers in real time.

## Features
- **Fair-Play 5v5 Matchmaking & Squad Builder** — 5-slot party builder, server region & HWID anti-smurf filter, ready check (`10/10`), and interactive Captain Map Veto room.
- **LFG Community Finder** — Filterable open 5v5 lobbies and free-agent players by role, level, language, and Trust Score.
- **CS2 Server Monitor & Local API Host Checker** — Monitor CS2 servers, add new servers (`host:port`), verify via Valve Steam Master API (`/api/servers/check`), or run the zero-dependency local UDP `A2S_INFO` host checker (`npm run checker` / `node checker/aegis-host-checker.mjs`) on `127.0.0.1:27080` to query real local UDP ping, map, players, and VAC directly from the browser.
- **CS2 Wiki Database (`15,000+` items)** — Browse Skins, Cases & Capsules, Stickers, Patches, and Medals/Coins powered by `ByMykel/CSGO-API` & Steam Economy CDN with 3D WebGL inspect, crate contents viewer, and built-in crate simulator.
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
