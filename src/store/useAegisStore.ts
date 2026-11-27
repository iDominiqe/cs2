import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EquippedMedal,
  InventoryItem,
  Language,
  LiveDrop,
  NavTab,
  SquadMember,
} from '../types';
import { INITIAL_INVENTORY, INITIAL_LIVE_DROPS } from '../data/seed';
import { CASES_CATALOG, resolveSkinImageUrl } from '../data/skins';
import {
  generateGuestIdentity,
  getOrCreateSessionIdentity,
  saveSessionIdentity,
} from '../utils/identity';
import { soundFX } from '../utils/sound';

export type WsStatus = 'connecting' | 'connected' | 'reconnecting';
export type QueueStatus = 'idle' | 'searching' | 'ready' | 'veto';

interface AegisState {
  lang: Language;
  activeTab: NavTab;
  muted: boolean;
  balance: number;
  inventory: InventoryItem[];
  equippedMedal: EquippedMedal | null;
  currentUser: SquadMember;
  squad: SquadMember[];
  queueStatus: QueueStatus;
  joinedLobbyIds: string[];
  selectedCaseId: string;
  liveDrops: LiveDrop[];
  latestDropId: string | null;
  wsStatus: WsStatus;
  wsPingMs: number | null;
  onlinePeers: number;

  setLang: (lang: Language) => void;
  setActiveTab: (tab: NavTab) => void;
  toggleMute: () => void;
  topUpBalance: (amount?: number) => void;
  spendBalance: (amount: number) => boolean;
  addBalance: (amount: number) => void;
  addInventoryItems: (items: InventoryItem[]) => void;
  removeInventoryItem: (uid: string) => void;
  replaceInventoryItem: (removeUid: string, wonItem: InventoryItem | null) => void;
  sellInstant: (uid: string) => void;
  setEquippedMedal: (medal: EquippedMedal | null) => void;
  rerollIdentity: () => void;
  renameUser: (newName: string) => void;
  inviteToSquad: (member: SquadMember) => void;
  removeFromSquad: (id: string) => void;
  setQueueStatus: (status: QueueStatus) => void;
  markLobbyJoined: (lobbyId: string) => void;
  setSelectedCaseId: (caseId: string) => void;
  setLiveDrops: (drops: LiveDrop[]) => void;
  prependLiveDrop: (drop: LiveDrop) => void;
  setWsTelemetry: (patch: Partial<{ wsStatus: WsStatus; wsPingMs: number | null; onlinePeers: number }>) => void;
}

const initialUser = getOrCreateSessionIdentity();

export const useAegisStore = create<AegisState>()(
  persist(
    (set, get) => ({
      lang: 'ru',
      activeTab: 'play',
      muted: false,
      balance: 250,
      inventory: INITIAL_INVENTORY,
      equippedMedal: null,
      currentUser: initialUser,
      squad: [initialUser],
      queueStatus: 'idle',
      joinedLobbyIds: [],
      selectedCaseId: CASES_CATALOG[0].id,
      liveDrops: INITIAL_LIVE_DROPS,
      latestDropId: null,
      wsStatus: 'connecting',
      wsPingMs: null,
      onlinePeers: 1,

      setLang: (lang) => set({ lang }),
      setActiveTab: (activeTab) => set({ activeTab }),
      toggleMute: () =>
        set((s) => {
          const next = !s.muted;
          soundFX.muted = next;
          return { muted: next };
        }),

      topUpBalance: (amount = 250) => {
        soundFX.playAction();
        set((s) => ({ balance: Number((s.balance + amount).toFixed(2)) }));
      },

      spendBalance: (amount) => {
        if (get().balance < amount) return false;
        set((s) => ({ balance: Number((s.balance - amount).toFixed(2)) }));
        return true;
      },

      addBalance: (amount) =>
        set((s) => ({ balance: Number((s.balance + amount).toFixed(2)) })),

      addInventoryItems: (items) =>
        set((s) => ({
          inventory: [
            ...items.map((item) => ({ ...item, imageUrl: resolveSkinImageUrl(item) })),
            ...s.inventory,
          ],
        })),

      removeInventoryItem: (uid) =>
        set((s) => ({ inventory: s.inventory.filter((i) => i.uid !== uid) })),

      replaceInventoryItem: (removeUid, wonItem) =>
        set((s) => {
          const rest = s.inventory.filter((i) => i.uid !== removeUid);
          return {
            inventory: wonItem
              ? [{ ...wonItem, imageUrl: resolveSkinImageUrl(wonItem) }, ...rest]
              : rest,
          };
        }),

      sellInstant: (uid) => {
        const item = get().inventory.find((i) => i.uid === uid);
        if (!item) return;
        set((s) => ({
          inventory: s.inventory.filter((i) => i.uid !== uid),
          balance: Number((s.balance + item.price).toFixed(2)),
        }));
      },

      setEquippedMedal: (equippedMedal) => set({ equippedMedal }),

      rerollIdentity: () => {
        soundFX.playAction();
        const fresh = generateGuestIdentity();
        saveSessionIdentity(fresh);
        set((s) => ({
          currentUser: fresh,
          squad: [fresh, ...s.squad.filter((m) => !m.isSelf)],
        }));
      },

      renameUser: (newName) => {
        soundFX.playAction();
        set((s) => {
          const updated: SquadMember = {
            ...s.currentUser,
            nickname: newName.slice(0, 22),
          };
          saveSessionIdentity(updated);
          return {
            currentUser: updated,
            squad: [updated, ...s.squad.filter((m) => !m.isSelf)],
          };
        });
      },

      inviteToSquad: (member) =>
        set((s) => {
          if (s.squad.length >= 5 || s.squad.some((x) => x.id === member.id)) return s;
          return { squad: [...s.squad, member] };
        }),

      removeFromSquad: (id) =>
        set((s) => ({ squad: s.squad.filter((x) => x.id !== id) })),

      setQueueStatus: (queueStatus) => set({ queueStatus }),

      markLobbyJoined: (lobbyId) =>
        set((s) => ({
          joinedLobbyIds: s.joinedLobbyIds.includes(lobbyId)
            ? s.joinedLobbyIds
            : [...s.joinedLobbyIds, lobbyId],
        })),

      setSelectedCaseId: (selectedCaseId) => set({ selectedCaseId }),

      setLiveDrops: (drops) =>
        set({
          liveDrops: drops.map((d) => ({ ...d, imageUrl: resolveSkinImageUrl(d) })),
        }),

      prependLiveDrop: (drop) =>
        set((s) => {
          const resolved: LiveDrop = { ...drop, imageUrl: resolveSkinImageUrl(drop) };
          if (s.liveDrops.some((d) => d.id === resolved.id)) return s;
          return {
            liveDrops: [resolved, ...s.liveDrops].slice(0, 24),
            latestDropId: resolved.id,
          };
        }),

      setWsTelemetry: (patch) => set((s) => ({ ...s, ...patch })),
    }),
    {
      name: 'aegis_cs2_user_state_v1',
      partialize: (s) => ({
        balance: s.balance,
        inventory: s.inventory,
        equippedMedal: s.equippedMedal,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<AegisState>;
        const inv = Array.isArray(persisted.inventory)
          ? persisted.inventory.map((item) => ({
              ...item,
              imageUrl: resolveSkinImageUrl(item),
            }))
          : currentState.inventory;
        return {
          ...currentState,
          ...persisted,
          inventory: inv,
        };
      },
    }
  )
);
