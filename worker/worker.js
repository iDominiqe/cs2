import { DurableObject } from 'cloudflare:workers';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export class LiveHubDO extends DurableObject {
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected Upgrade: websocket', { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    const online = this.ctx.getWebSockets().length;

    try {
      server.send(JSON.stringify({ type: 'welcome', online }));
    } catch {}

    await this.broadcast({ type: 'presence', online });

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    try {
      const data = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
      if (data?.type === 'ping') {
        ws.send(
          JSON.stringify({
            type: 'pong',
            clientTs: data.clientTs || Date.now(),
            online: this.ctx.getWebSockets().length,
          })
        );
      }
    } catch {}
  }

  async webSocketClose(ws, code, reason) {
    if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) {
      ws.close(code, reason);
    } else {
      ws.close();
    }
    await this.broadcast({ type: 'presence', online: Math.max(0, this.ctx.getWebSockets().length - 1) });
  }

  async broadcast(event) {
    const payload = JSON.stringify(event);
    for (const sock of this.ctx.getWebSockets()) {
      try {
        sock.send(payload);
      } catch {}
    }
  }
}

async function ensureSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS lobbies (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS market_listings (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS live_drops (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS cs2_servers (
      id TEXT PRIMARY KEY,
      addr TEXT UNIQUE NOT NULL,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`),
  ]);
}

const DEFAULT_SERVERS = [
  {
    id: 'srv-aegis-eu1',
    addr: 'play.cs2.idominiqe.com:27015',
    name: 'AEGIS // EU FRANKFURT 5v5 COMPETITIVE #01',
    map: 'de_mirage',
    mode: '5v5',
    players: 10,
    maxPlayers: 10,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: true,
    pingMs: 18,
    country: 'DE',
    source: 'steam-cloud',
    addedBy: 'AEGIS',
  },
  {
    id: 'srv-cybershoke-dm',
    addr: '46.174.52.18:27204',
    name: 'COMMUNITY ARENA // MULTIGAME DM #04',
    map: 'de_dust2',
    mode: 'DM',
    players: 18,
    maxPlayers: 24,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: true,
    pingMs: 31,
    country: 'RU',
    source: 'steam-cloud',
    addedBy: 'Community',
  },
  {
    id: 'srv-valve-eu-west',
    addr: '155.133.248.34:27015',
    name: 'VALVE EU WEST // 128-SUBTICK RETAKE HUB',
    map: 'de_inferno',
    mode: 'Retake',
    players: 8,
    maxPlayers: 9,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: true,
    pingMs: 26,
    country: 'NL',
    source: 'steam-cloud',
    addedBy: 'Valve SDR',
  },
  {
    id: 'srv-waw-5v5',
    addr: '185.248.102.210:27015',
    name: 'WARSAW PRIME // 5v5 FAIR-PLAY SCRIM',
    map: 'de_ancient',
    mode: '5v5',
    players: 7,
    maxPlayers: 10,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: true,
    pingMs: 22,
    country: 'PL',
    source: 'steam-cloud',
    addedBy: 'k1rill_Subtick',
  },
  {
    id: 'srv-sto-kz',
    addr: '185.225.233.42:27016',
    name: 'NORDIC MOVEMENT // KZ & BHOP 128T',
    map: 'kz_checkmate',
    mode: 'Surf/KZ',
    players: 14,
    maxPlayers: 32,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: false,
    pingMs: 35,
    country: 'SE',
    source: 'steam-cloud',
    addedBy: 'Sova_128',
  },
  {
    id: 'srv-md-pub',
    addr: '193.226.140.15:27015',
    name: 'CHISINAU PUBLIC // MIRAGE ONLY 24/7',
    map: 'de_mirage',
    mode: 'Public',
    players: 21,
    maxPlayers: 24,
    bots: 0,
    vac: true,
    online: true,
    steamVerified: false,
    pingMs: 14,
    country: 'MD',
    source: 'steam-cloud',
    addedBy: 'Artyom_Clean',
  },
];

async function querySteamMaster(addr) {
  const hostOnly = String(addr).split(':')[0];
  try {
    const res = await fetch(
      `https://api.steampowered.com/ISteamApps/GetServersAtAddress/v0001/?addr=${encodeURIComponent(addr)}`,
      { cf: { cacheTtl: 15 } }
    );
    if (!res.ok) return { online: false, steamVerified: false };
    const data = await res.json();
    let list = data?.response?.servers || [];
    if (list.length === 0 && hostOnly && hostOnly !== addr) {
      const res2 = await fetch(
        `https://api.steampowered.com/ISteamApps/GetServersAtAddress/v0001/?addr=${encodeURIComponent(hostOnly)}`
      );
      if (res2.ok) {
        const d2 = await res2.json();
        list = d2?.response?.servers || [];
      }
    }
    const exact = list.find((s) => s.addr === addr) || list[0];
    if (!exact) return { online: false, steamVerified: false };
    return {
      online: true,
      steamVerified: true,
      secure: Boolean(exact.secure),
      appid: exact.appid,
      gamedir: exact.gamedir,
      region: exact.region,
      matchedAddr: exact.addr,
    };
  } catch {
    return { online: false, steamVerified: false };
  }
}

function broadcastEvent(env, ctx, event) {
  if (!env.LIVE_HUB) return;
  const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName('global-hub'));
  ctx.waitUntil(stub.broadcast(event).catch(() => {}));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (url.pathname === '/api/ws') {
      if (!env.LIVE_HUB) return json({ error: 'LIVE_HUB binding missing' }, 500);
      const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName('global-hub'));
      return stub.fetch(request);
    }

    if (url.pathname === '/api/img-proxy' && request.method === 'GET') {
      const target = url.searchParams.get('url') || '';
      try {
        const parsed = new URL(target);
        if (
          parsed.protocol !== 'https:' ||
          (parsed.hostname !== 'community.akamai.steamstatic.com' &&
            parsed.hostname !== 'cdn.steamstatic.com')
        ) {
          return json({ error: 'Disallowed host' }, 403);
        }
        const upstream = await fetch(parsed.toString(), {
          cf: { cacheEverything: true, cacheTtl: 604800 },
        });
        if (!upstream.ok) return new Response('Upstream error', { status: upstream.status });
        const headers = new Headers();
        headers.set('content-type', upstream.headers.get('content-type') || 'image/png');
        headers.set('access-control-allow-origin', '*');
        headers.set('cache-control', 'public, max-age=604800');
        return new Response(upstream.body, { status: 200, headers });
      } catch {
        return json({ error: 'Invalid url' }, 400);
      }
    }

    const db = env.DB;
    if (!db) {
      return json({ error: 'D1 binding missing' }, 500);
    }

    try {
      await ensureSchema(db);

      if (url.pathname === '/api/bootstrap' && request.method === 'GET') {
        const [lobbiesRes, marketRes, dropsRes] = await Promise.all([
          db.prepare('SELECT payload FROM lobbies ORDER BY created_at DESC LIMIT 20').all(),
          db
            .prepare("SELECT payload FROM market_listings WHERE status = 'active' ORDER BY created_at DESC LIMIT 40")
            .all(),
          db.prepare('SELECT payload FROM live_drops ORDER BY created_at DESC LIMIT 20').all(),
        ]);

        return json({
          lobbies: (lobbiesRes.results || []).map((r) => JSON.parse(r.payload)),
          marketListings: (marketRes.results || []).map((r) => JSON.parse(r.payload)),
          liveDrops: (dropsRes.results || []).map((r) => JSON.parse(r.payload)),
        });
      }

      if (url.pathname === '/api/lobbies' && request.method === 'POST') {
        const body = await request.json();
        const id = String(body.id || `lob-${Date.now()}`).slice(0, 64);
        const createdAt = Number(body.createdAt) || Date.now();
        const lobby = { ...body, id, createdAt };
        await db
          .prepare('INSERT OR REPLACE INTO lobbies (id, payload, created_at) VALUES (?, ?, ?)')
          .bind(id, JSON.stringify(lobby), createdAt)
          .run();
        broadcastEvent(env, ctx, { type: 'lobby_upsert', lobby });
        return json({ ok: true, lobby }, 201);
      }

      if (url.pathname === '/api/lobbies/join' && request.method === 'POST') {
        const { lobbyId, member } = await request.json();
        const row = await db.prepare('SELECT payload FROM lobbies WHERE id = ?').bind(String(lobbyId)).first();
        if (!row) return json({ error: 'Lobby not found' }, 404);
        const lobby = JSON.parse(row.payload);
        if (lobby.slotsFilled >= lobby.maxSlots) {
          return json({ error: 'Lobby full' }, 409);
        }
        const already = (lobby.members || []).some((m) => m.nickname === member?.nickname);
        if (!already && member) {
          lobby.members = [...(lobby.members || []), member];
          lobby.slotsFilled = lobby.members.length;
        }
        await db
          .prepare('UPDATE lobbies SET payload = ? WHERE id = ?')
          .bind(JSON.stringify(lobby), lobby.id)
          .run();
        broadcastEvent(env, ctx, { type: 'lobby_upsert', lobby });
        return json({ ok: true, lobby });
      }

      if (url.pathname === '/api/market/list' && request.method === 'POST') {
        const body = await request.json();
        const id = String(body.id || `mkt-${Date.now()}`).slice(0, 64);
        const createdAt = Number(body.createdAt) || Date.now();
        const listing = { ...body, id, createdAt };
        await db
          .prepare("INSERT OR REPLACE INTO market_listings (id, payload, status, created_at) VALUES (?, ?, 'active', ?)")
          .bind(id, JSON.stringify(listing), createdAt)
          .run();
        broadcastEvent(env, ctx, { type: 'market_listed', listing });
        return json({ ok: true, listing }, 201);
      }

      if (url.pathname === '/api/market/buy' && request.method === 'POST') {
        const { listingId } = await request.json();
        const res = await db
          .prepare("UPDATE market_listings SET status = 'sold' WHERE id = ? AND status = 'active'")
          .bind(String(listingId))
          .run();
        if (!res.meta || res.meta.changes === 0) {
          return json({ error: 'Listing unavailable' }, 409);
        }
        broadcastEvent(env, ctx, { type: 'market_sold', listingId: String(listingId) });
        return json({ ok: true });
      }

      if (url.pathname === '/api/drops' && request.method === 'POST') {
        const body = await request.json();
        const id = String(body.id || `drp-${Date.now()}`).slice(0, 64);
        const createdAt = Number(body.createdAt) || Date.now();
        const drop = { ...body, id, createdAt };
        await db
          .prepare('INSERT OR REPLACE INTO live_drops (id, payload, created_at) VALUES (?, ?, ?)')
          .bind(id, JSON.stringify(drop), createdAt)
          .run();
        broadcastEvent(env, ctx, { type: 'drop', drop });
        return json({ ok: true, drop }, 201);
      }

      if (url.pathname === '/api/servers' && request.method === 'GET') {
        let res = await db.prepare('SELECT payload FROM cs2_servers ORDER BY created_at DESC LIMIT 60').all();
        if (!res.results || res.results.length === 0) {
          const now = Date.now();
          for (let i = 0; i < DEFAULT_SERVERS.length; i++) {
            const s = { ...DEFAULT_SERVERS[i], checkedAt: now };
            await db
              .prepare('INSERT OR IGNORE INTO cs2_servers (id, addr, payload, created_at) VALUES (?, ?, ?, ?)')
              .bind(s.id, s.addr, JSON.stringify(s), now - i * 1000)
              .run();
          }
          res = await db.prepare('SELECT payload FROM cs2_servers ORDER BY created_at DESC LIMIT 60').all();
        }
        return json({ servers: (res.results || []).map((r) => JSON.parse(r.payload)) });
      }

      if (url.pathname === '/api/servers' && request.method === 'POST') {
        const body = await request.json();
        const rawAddr = String(body.addr || '').trim();
        const match = rawAddr.match(/^([a-zA-Z0-9.-]+):(\d{1,5})$/);
        if (!match) {
          return json({ error: 'Invalid address format. Expected host:port (e.g. 46.174.52.18:27204)' }, 400);
        }
        const port = Number(match[2]);
        if (port < 1 || port > 65535) {
          return json({ error: 'Port must be 1-65535' }, 400);
        }

        const steamCheck = await querySteamMaster(rawAddr);
        const now = Date.now();
        const id = `srv-${now}-${Math.random().toString(36).slice(2, 6)}`;
        const server = {
          id,
          addr: rawAddr,
          name: String(body.name || `CS2 Server (${rawAddr})`).slice(0, 72),
          map: String(body.map || 'de_mirage').slice(0, 32),
          mode: ['5v5', 'Retake', 'DM', 'Surf/KZ', 'Public'].includes(body.mode) ? body.mode : '5v5',
          players: 0,
          maxPlayers: Math.min(64, Math.max(2, Number(body.maxPlayers) || 10)),
          bots: 0,
          vac: steamCheck.secure ?? true,
          online: steamCheck.online,
          steamVerified: steamCheck.steamVerified,
          pingMs: null,
          country: String(body.country || 'EU').slice(0, 4).toUpperCase(),
          source: steamCheck.steamVerified ? 'steam-cloud' : 'unverified',
          addedBy: String(body.addedBy || 'Guest').slice(0, 24),
          checkedAt: now,
        };

        await db
          .prepare('INSERT OR REPLACE INTO cs2_servers (id, addr, payload, created_at) VALUES (?, ?, ?, ?)')
          .bind(id, rawAddr, JSON.stringify(server), now)
          .run();

        broadcastEvent(env, ctx, { type: 'server_added', server });
        return json({ ok: true, server }, 201);
      }

      if (url.pathname === '/api/servers/check' && request.method === 'GET') {
        const addr = url.searchParams.get('addr') || '';
        if (!addr) return json({ error: 'Missing addr query' }, 400);
        const steam = await querySteamMaster(addr);
        return json({
          ok: true,
          addr,
          ...steam,
          checkedAt: Date.now(),
        });
      }

      return json({ error: 'Not found' }, 404);
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'Server error' }, 500);
    }
  },
};
