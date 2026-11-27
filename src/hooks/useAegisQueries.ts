import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Cs2ServerEntry,
  Lobby5v5,
  MarketListing,
  WikiTab,
} from '../types';
import {
  apiAddServer,
  apiBuySkin,
  apiCreateLobby,
  apiJoinLobby,
  apiListSkin,
  BootstrapPayload,
  fetchBootstrap,
  fetchServers,
} from '../utils/api';
import { fetchWikiCategory } from '../utils/csgoApi';

export function useBootstrapQuery() {
  return useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrap,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useServersQuery() {
  return useQuery({
    queryKey: ['servers'],
    queryFn: fetchServers,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useWikiCategoryQuery<T>(tab: WikiTab) {
  return useQuery({
    queryKey: ['wiki', tab],
    queryFn: () => fetchWikiCategory<T>(tab),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });
}

export function useCreateLobbyMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiCreateLobby,
    onSuccess: (saved) => {
      qc.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
        if (!old) return old;
        const exists = old.lobbies.some((l) => l.id === saved.id);
        return {
          ...old,
          lobbies: exists
            ? old.lobbies.map((l) => (l.id === saved.id ? saved : l))
            : [saved, ...old.lobbies],
        };
      });
    },
  });
}

export function useJoinLobbyMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      lobbyId: string;
      member: { nickname: string; level: number; elo: number; role: string; trustScore: number };
    }) => {
      const updated = await apiJoinLobby(vars.lobbyId, vars.member);
      return { lobbyId: vars.lobbyId, member: vars.member, updated };
    },
    onSuccess: ({ lobbyId, member, updated }) => {
      qc.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
        if (!old) return old;
        return {
          ...old,
          lobbies: old.lobbies.map((l) => {
            if (l.id !== lobbyId) return l;
            if (updated) return updated;
            if (l.slotsFilled >= l.maxSlots) return l;
            return {
              ...l,
              slotsFilled: l.slotsFilled + 1,
              members: [
                ...l.members,
                { ...member, role: member.role as Lobby5v5['members'][number]['role'] },
              ],
            };
          }),
        };
      });
    },
  });
}

export function useListSkinMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiListSkin,
    onSuccess: (saved) => {
      qc.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
        if (!old) return old;
        const exists = old.marketListings.some((m) => m.id === saved.id);
        return {
          ...old,
          marketListings: exists ? old.marketListings : [saved, ...old.marketListings],
        };
      });
    },
  });
}

export function useBuySkinMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (listing: MarketListing) => {
      const res = await apiBuySkin(listing.id);
      return { listing, res };
    },
    onSuccess: ({ listing }) => {
      qc.setQueryData<BootstrapPayload>(['bootstrap'], (old) => {
        if (!old) return old;
        return {
          ...old,
          marketListings: old.marketListings.filter((x) => x.id !== listing.id),
        };
      });
    },
  });
}

export function useAddServerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiAddServer,
    onSuccess: (res) => {
      if (!res.ok || !res.server) return;
      const created = res.server;
      qc.setQueryData<{ servers: Cs2ServerEntry[]; source: 'd1' | 'local' }>(['servers'], (old) => {
        if (!old) return { servers: [created], source: 'local' };
        return {
          ...old,
          servers: [created, ...old.servers.filter((x) => x.addr !== created.addr)],
        };
      });
    },
  });
}
