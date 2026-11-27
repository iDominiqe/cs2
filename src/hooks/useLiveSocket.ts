import { useEffect } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { useAegisStore } from '../store/useAegisStore';
import { BootstrapPayload } from '../utils/api';
import { Cs2ServerEntry, LiveDrop, Lobby5v5, MarketListing } from '../types';
import { resolveSkinImageUrl } from '../data/skins';

type WsEvent =
  | { type: 'welcome'; online: number }
  | { type: 'presence'; online: number }
  | { type: 'pong'; clientTs: number; online?: number }
  | { type: 'drop'; drop: LiveDrop }
  | { type: 'lobby_upsert'; lobby: Lobby5v5 }
  | { type: 'market_listed'; listing: MarketListing }
  | { type: 'market_sold'; listingId: string }
  | { type: 'server_added'; server: Cs2ServerEntry };

export function useLiveSocket(queryClient: QueryClient) {
  useEffect(() => {
    let ws: WebSocket | null = null;
    let closedByUser = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (closedByUser || typeof window === 'undefined') return;
      const isLocalVite =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const wsUrl = isLocalVite
        ? 'wss://cs2.idominiqe.com/api/ws'
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/ws`;

      useAegisStore.getState().setWsTelemetry({
        wsStatus: attempt === 0 ? 'connecting' : 'reconnecting',
      });

      try {
        ws = new WebSocket(wsUrl);
      } catch {
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        useAegisStore.getState().setWsTelemetry({ wsStatus: 'connected' });
        ws?.send(JSON.stringify({ type: 'ping', clientTs: Date.now() }));
        if (pingTimer) window.clearInterval(pingTimer);
        pingTimer = window.setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() }));
          }
        }, 15_000);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data)) as WsEvent;
          const store = useAegisStore.getState();

          if (msg.type === 'welcome' || msg.type === 'presence') {
            store.setWsTelemetry({ onlinePeers: Math.max(1, msg.online || 1) });
            return;
          }

          if (msg.type === 'pong') {
            const rtt = Math.max(1, Date.now() - Number(msg.clientTs || Date.now()));
            store.setWsTelemetry({
              wsPingMs: rtt,
              onlinePeers: msg.online ? Math.max(1, msg.online) : store.onlinePeers,
            });
            return;
          }

          if (msg.type === 'drop' && msg.drop) {
            store.prependLiveDrop(msg.drop);
            return;
          }

          if (msg.type === 'lobby_upsert' && msg.lobby) {
            queryClient.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
              if (!old) return old;
              const exists = old.lobbies.some((l) => l.id === msg.lobby.id);
              return {
                ...old,
                lobbies: exists
                  ? old.lobbies.map((l) => (l.id === msg.lobby.id ? msg.lobby : l))
                  : [msg.lobby, ...old.lobbies],
              };
            });
            return;
          }

          if (msg.type === 'market_listed' && msg.listing) {
            const resolved = { ...msg.listing, imageUrl: resolveSkinImageUrl(msg.listing) };
            queryClient.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
              if (!old) return old;
              if (old.marketListings.some((m) => m.id === resolved.id)) return old;
              return { ...old, marketListings: [resolved, ...old.marketListings] };
            });
            return;
          }

          if (msg.type === 'market_sold' && msg.listingId) {
            queryClient.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
              if (!old) return old;
              return {
                ...old,
                marketListings: old.marketListings.filter((m) => m.id !== msg.listingId),
              };
            });
            return;
          }

          if (msg.type === 'server_added' && msg.server) {
            queryClient.setQueryData<{ servers: Cs2ServerEntry[]; source: 'd1' | 'local' }>(
              ['servers'],
              (old) => {
                if (!old) return old;
                if (old.servers.some((s) => s.addr === msg.server.addr)) return old;
                return { ...old, servers: [msg.server, ...old.servers] };
              }
            );
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (pingTimer) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!closedByUser) scheduleReconnect();
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    const scheduleReconnect = () => {
      attempt += 1;
      const delay = Math.min(15_000, 1000 * Math.pow(1.6, attempt));
      useAegisStore.getState().setWsTelemetry({ wsStatus: 'reconnecting' });
      reconnectTimer = window.setTimeout(connect, delay);
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      ws?.close();
    };
  }, [queryClient]);
}
