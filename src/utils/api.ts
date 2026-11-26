import { Cs2ServerEntry, LiveDrop, Lobby5v5, MarketListing } from '../types';
import {
  INITIAL_CS2_SERVERS,
  INITIAL_LIVE_DROPS,
  INITIAL_LOBBIES,
  INITIAL_MARKET_LISTINGS,
} from '../data/seed';
import { resolveSkinImageUrl } from '../data/skins';

export interface BootstrapPayload {
  lobbies: Lobby5v5[];
  marketListings: MarketListing[];
  liveDrops: LiveDrop[];
  source: 'd1' | 'local';
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  try {
    const res = await fetch('/api/bootstrap', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Bootstrap HTTP ' + res.status);
    const data = await res.json();
    const rawListings: MarketListing[] =
      Array.isArray(data.marketListings) && data.marketListings.length > 0
        ? data.marketListings
        : INITIAL_MARKET_LISTINGS;
    const rawDrops: LiveDrop[] =
      Array.isArray(data.liveDrops) && data.liveDrops.length > 0 ? data.liveDrops : INITIAL_LIVE_DROPS;

    return {
      lobbies: Array.isArray(data.lobbies) && data.lobbies.length > 0 ? data.lobbies : INITIAL_LOBBIES,
      marketListings: rawListings.map((m) => ({ ...m, imageUrl: resolveSkinImageUrl(m) })),
      liveDrops: rawDrops.map((d) => ({ ...d, imageUrl: resolveSkinImageUrl(d) })),
      source: 'd1',
    };
  } catch {
    return {
      lobbies: INITIAL_LOBBIES,
      marketListings: INITIAL_MARKET_LISTINGS,
      liveDrops: INITIAL_LIVE_DROPS,
      source: 'local',
    };
  }
}

export async function apiCreateLobby(lobby: Lobby5v5): Promise<Lobby5v5> {
  try {
    const res = await fetch('/api/lobbies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lobby),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return data.lobby ?? lobby;
  } catch {
    return lobby;
  }
}

export async function apiJoinLobby(
  lobbyId: string,
  member: { nickname: string; level: number; elo: number; role: string; trustScore: number }
): Promise<Lobby5v5 | null> {
  try {
    const res = await fetch('/api/lobbies/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lobbyId, member }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.lobby ?? null;
  } catch {
    return null;
  }
}

export async function apiListSkin(listing: MarketListing): Promise<MarketListing> {
  try {
    const res = await fetch('/api/market/list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(listing),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return data.listing ?? listing;
  } catch {
    return listing;
  }
}

export async function apiBuySkin(listingId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/market/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId }),
    });
    if (!res.ok) {
      if (res.status === 404 || res.status === 409) {
        return { ok: false, error: 'Already sold' };
      }
      return { ok: true };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function apiRecordDrop(drop: LiveDrop): Promise<void> {
  try {
    await fetch('/api/drops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(drop),
    });
  } catch {}
}

export async function fetchServers(): Promise<{ servers: Cs2ServerEntry[]; source: 'd1' | 'local' }> {
  try {
    const res = await fetch('/api/servers', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return {
      servers: Array.isArray(data.servers) && data.servers.length > 0 ? data.servers : INITIAL_CS2_SERVERS,
      source: 'd1',
    };
  } catch {
    return { servers: INITIAL_CS2_SERVERS, source: 'local' };
  }
}

export async function apiAddServer(input: {
  addr: string;
  name: string;
  map: string;
  mode: Cs2ServerEntry['mode'];
  maxPlayers: number;
  country: string;
  addedBy: string;
}): Promise<{ ok: boolean; server?: Cs2ServerEntry; error?: string }> {
  try {
    const res = await fetch('/api/servers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to add server' };
    return { ok: true, server: data.server };
  } catch {
    const fallback: Cs2ServerEntry = {
      id: `srv-${Date.now()}`,
      addr: input.addr,
      name: input.name,
      map: input.map || 'de_mirage',
      mode: input.mode,
      players: 0,
      maxPlayers: input.maxPlayers || 10,
      bots: 0,
      vac: true,
      online: true,
      steamVerified: false,
      pingMs: null,
      country: input.country || 'EU',
      source: 'unverified',
      addedBy: input.addedBy,
      checkedAt: Date.now(),
    };
    return { ok: true, server: fallback };
  }
}

export interface EdgeServerCheckResult {
  ok: boolean;
  addr: string;
  online: boolean;
  steamVerified: boolean;
  secure?: boolean;
  appid?: number;
  gamedir?: string;
  region?: number;
  pingMs?: number;
  checkedAt: number;
}

export async function apiCheckServerEdge(addr: string): Promise<EdgeServerCheckResult> {
  const t0 = performance.now();
  try {
    const res = await fetch(`/api/servers/check?addr=${encodeURIComponent(addr)}`);
    const rtt = Math.max(1, Math.round(performance.now() - t0));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return { ...data, pingMs: rtt };
  } catch {
    return {
      ok: false,
      addr,
      online: false,
      steamVerified: false,
      pingMs: undefined,
      checkedAt: Date.now(),
    };
  }
}
