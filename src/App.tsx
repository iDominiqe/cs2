import React, { useEffect, useState } from 'react';
import {
  EquippedMedal,
  InventoryItem,
  Language,
  LiveDrop,
  Lobby5v5,
  MarketListing,
  NavTab,
  SquadMember,
} from './types';
import {
  INITIAL_INVENTORY,
  INITIAL_LIVE_DROPS,
  INITIAL_LOBBIES,
  INITIAL_MARKET_LISTINGS,
} from './data/seed';
import { CASES_CATALOG, resolveSkinImageUrl } from './data/skins';
import {
  apiBuySkin,
  apiCreateLobby,
  apiJoinLobby,
  apiListSkin,
  apiRecordDrop,
  fetchBootstrap,
} from './utils/api';
import {
  generateGuestIdentity,
  getOrCreateSessionIdentity,
  saveSessionIdentity,
} from './utils/identity';
import { soundFX } from './utils/sound';
import { LiveDropsTicker } from './components/LiveDropsTicker';
import { Navbar } from './components/Navbar';
import { PlayHubView } from './components/PlayHubView';
import { LfgCommunityView } from './components/LfgCommunityView';
import { ServerMonitorView } from './components/ServerMonitorView';
import { MarketplaceView } from './components/MarketplaceView';
import { CaseOpeningView } from './components/CaseOpeningView';
import { InventoryView } from './components/InventoryView';
import { LeaderboardView } from './components/LeaderboardView';
import { WikiDatabaseView } from './components/WikiDatabaseView';

const LS_KEY = 'aegis_cs2_user_state_v1';

export function App() {
  const [lang, setLang] = useState<Language>('ru');
  const [activeTab, setActiveTab] = useState<NavTab>('play');
  const [muted, setMuted] = useState(false);

  const [currentUser, setCurrentUser] = useState<SquadMember>(() => getOrCreateSessionIdentity());

  const [balance, setBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) return JSON.parse(saved).balance ?? 250;
    } catch {}
    return 250;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) {
        const list = JSON.parse(saved).inventory;
        if (Array.isArray(list)) {
          return list.map((item: InventoryItem) => ({
            ...item,
            imageUrl: resolveSkinImageUrl(item),
          }));
        }
      }
    } catch {}
    return INITIAL_INVENTORY;
  });

  const [equippedMedal, setEquippedMedal] = useState<EquippedMedal | null>(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) return JSON.parse(saved).equippedMedal ?? null;
    } catch {}
    return null;
  });

  const [squad, setSquad] = useState<SquadMember[]>(() => [currentUser]);
  const [queueStatus, setQueueStatus] = useState<'idle' | 'searching' | 'ready' | 'veto'>('idle');
  const [lobbies, setLobbies] = useState<Lobby5v5[]>(INITIAL_LOBBIES);
  const [joinedLobbyIds, setJoinedLobbyIds] = useState<string[]>([]);
  const [marketListings, setMarketListings] = useState<MarketListing[]>(INITIAL_MARKET_LISTINGS);
  const [liveDrops, setLiveDrops] = useState<LiveDrop[]>(INITIAL_LIVE_DROPS);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(CASES_CATALOG[0].id);
  const [dbMode, setDbMode] = useState<'d1' | 'local'>('local');

  // Keep Squad slot 1 synced with temporary user identity
  useEffect(() => {
    saveSessionIdentity(currentUser);
    setSquad((prev) => {
      const others = prev.filter((m) => !m.isSelf);
      return [currentUser, ...others];
    });
  }, [currentUser]);

  // Persist personal wallet, inventory & equipped medal locally
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ balance, inventory, equippedMedal }));
    } catch {}
  }, [balance, inventory, equippedMedal]);

  // Hydrate shared community lobbies, market & live drops from Cloudflare D1
  useEffect(() => {
    fetchBootstrap().then((data) => {
      setLobbies(data.lobbies);
      setMarketListings(data.marketListings);
      setLiveDrops(data.liveDrops);
      setDbMode(data.source);
    });
  }, []);

  const toggleMute = () => {
    const next = !muted;
    soundFX.muted = next;
    setMuted(next);
  };

  const handleRerollIdentity = () => {
    soundFX.playAction();
    setCurrentUser(generateGuestIdentity());
  };

  const handleRenameUser = (newName: string) => {
    soundFX.playAction();
    setCurrentUser((prev) => ({
      ...prev,
      nickname: newName.slice(0, 22),
    }));
  };

  const handleTopUp = () => {
    soundFX.playAction();
    setBalance((b) => Number((b + 250).toFixed(2)));
  };

  const handleSpendBalance = (amount: number): boolean => {
    if (balance < amount) return false;
    setBalance((b) => Number((b - amount).toFixed(2)));
    return true;
  };

  const handleAddBalance = (amount: number) => {
    setBalance((b) => Number((b + amount).toFixed(2)));
  };

  const handleInviteMember = (m: SquadMember) => {
    setSquad((prev) => {
      if (prev.length >= 5 || prev.some((x) => x.id === m.id)) return prev;
      return [...prev, m];
    });
  };

  const handleRemoveMember = (id: string) => {
    setSquad((prev) => prev.filter((x) => x.id !== id));
  };

  const handleCreateLobby = async (lobby: Lobby5v5) => {
    const saved = await apiCreateLobby(lobby);
    setLobbies((prev) => [saved, ...prev]);
    setJoinedLobbyIds((prev) => [...prev, saved.id]);
  };

  const handleJoinLobby = async (lobbyId: string) => {
    const selfMember = {
      nickname: currentUser.nickname,
      level: currentUser.level,
      elo: currentUser.elo,
      role: currentUser.role,
      trustScore: currentUser.trustScore,
    };
    const updated = await apiJoinLobby(lobbyId, selfMember);
    setLobbies((prev) =>
      prev.map((l) => {
        if (l.id !== lobbyId) return l;
        if (updated) return updated;
        if (l.slotsFilled >= l.maxSlots) return l;
        return {
          ...l,
          slotsFilled: l.slotsFilled + 1,
          members: [...l.members, { ...selfMember, role: currentUser.role }],
        };
      })
    );
    setJoinedLobbyIds((prev) => (prev.includes(lobbyId) ? prev : [...prev, lobbyId]));
  };

  const handleBuyListing = async (listing: MarketListing): Promise<boolean> => {
    if (balance < listing.price) return false;
    const res = await apiBuySkin(listing.id);
    if (!res.ok) {
      setMarketListings((prev) => prev.filter((x) => x.id !== listing.id));
      return false;
    }
    setBalance((b) => Number((b - listing.price).toFixed(2)));
    setMarketListings((prev) => prev.filter((x) => x.id !== listing.id));
    const bought: InventoryItem = {
      uid: `mkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: listing.templateId,
      weapon: listing.weapon,
      skinName: listing.skinName,
      category: listing.category,
      silhouette: listing.silhouette,
      rarity: listing.rarity,
      palette: listing.palette,
      patternStyle: listing.patternStyle,
      holo: listing.holo,
      imageUrl: resolveSkinImageUrl(listing),
      floatValue: listing.floatValue,
      wear: listing.wear,
      patternSeed: listing.patternSeed,
      statTrak: listing.statTrak,
      price: listing.price,
      collection: listing.collection,
      acquiredFrom: `Market (${listing.seller})`,
      createdAt: Date.now(),
    };
    setInventory((prev) => [bought, ...prev]);
    return true;
  };

  const handleListFromInventory = async (item: InventoryItem, price: number) => {
    const resolvedImg = resolveSkinImageUrl(item);
    const newListing: MarketListing = {
      id: `mkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: item.templateId,
      weapon: item.weapon,
      skinName: item.skinName,
      category: item.category,
      silhouette: item.silhouette,
      rarity: item.rarity,
      palette: item.palette,
      patternStyle: item.patternStyle,
      holo: item.holo,
      imageUrl: resolvedImg,
      floatValue: item.floatValue,
      wear: item.wear,
      patternSeed: item.patternSeed,
      statTrak: item.statTrak,
      price,
      seller: currentUser.nickname,
      sellerTrust: currentUser.trustScore,
      collection: item.collection,
      createdAt: Date.now(),
    };
    const saved = await apiListSkin(newListing);
    setMarketListings((prev) => [saved, ...prev]);
    setInventory((prev) => prev.filter((i) => i.uid !== item.uid));
  };

  const handleSellInstant = (uid: string) => {
    const item = inventory.find((i) => i.uid === uid);
    if (!item) return;
    setInventory((prev) => prev.filter((i) => i.uid !== uid));
    setBalance((b) => Number((b + item.price).toFixed(2)));
  };

  const handleReplaceItem = (removeUid: string, wonItem: InventoryItem | null) => {
    setInventory((prev) => {
      const rest = prev.filter((i) => i.uid !== removeUid);
      return wonItem ? [wonItem, ...rest] : rest;
    });
  };

  const handleRecordRareDrop = (drop: LiveDrop) => {
    const resolved = { ...drop, imageUrl: resolveSkinImageUrl(drop) };
    setLiveDrops((prev) => [resolved, ...prev].slice(0, 24));
    apiRecordDrop(resolved);
  };

  return (
    <div className="relative min-h-screen bg-[#05070c] text-slate-100">
      <div className="pointer-events-none fixed inset-0 cyber-grid opacity-75" />
      <div className="pointer-events-none fixed inset-0 scanlines opacity-60" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <LiveDropsTicker
          drops={liveDrops}
          lang={lang}
          onSelectCase={(caseId) => {
            setSelectedCaseId(caseId);
            setActiveTab('cases');
          }}
        />

        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          balance={balance}
          onTopUp={handleTopUp}
          lang={lang}
          setLang={setLang}
          muted={muted}
          toggleMute={toggleMute}
          inventoryCount={inventory.length}
          queueStatus={queueStatus}
          currentUser={currentUser}
          onRerollIdentity={handleRerollIdentity}
          onRenameUser={handleRenameUser}
          equippedMedal={equippedMedal}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6">
          {activeTab === 'play' && (
            <PlayHubView
              lang={lang}
              squad={squad}
              onInviteMember={handleInviteMember}
              onRemoveMember={handleRemoveMember}
              queueStatus={queueStatus}
              setQueueStatus={setQueueStatus}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'lfg' && (
            <LfgCommunityView
              lang={lang}
              lobbies={lobbies}
              onCreateLobby={handleCreateLobby}
              onJoinLobby={handleJoinLobby}
              onInviteToSquad={(m) => {
                handleInviteMember(m);
                setActiveTab('play');
              }}
              joinedLobbyIds={joinedLobbyIds}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'servers' && (
            <ServerMonitorView lang={lang} currentNickname={currentUser.nickname} />
          )}

          {activeTab === 'wiki' && (
            <WikiDatabaseView
              lang={lang}
              onAddToInventory={(item) => setInventory((prev) => [item, ...prev])}
              onRecordRareDrop={handleRecordRareDrop}
              equippedMedal={equippedMedal}
              onEquipMedal={setEquippedMedal}
              playerNickname={currentUser.nickname}
            />
          )}

          {activeTab === 'market' && (
            <MarketplaceView
              lang={lang}
              listings={marketListings}
              inventory={inventory}
              balance={balance}
              onBuyListing={handleBuyListing}
              onListFromInventory={handleListFromInventory}
            />
          )}

          {activeTab === 'cases' && (
            <CaseOpeningView
              lang={lang}
              balance={balance}
              selectedCaseId={selectedCaseId}
              onSelectCaseId={setSelectedCaseId}
              onSpendBalance={handleSpendBalance}
              onAddBalance={handleAddBalance}
              onAddInventory={(items) => setInventory((prev) => [...items, ...prev])}
              onRecordRareDrop={handleRecordRareDrop}
              playerNickname={currentUser.nickname}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              lang={lang}
              inventory={inventory}
              onSellInstant={handleSellInstant}
              onListOnMarket={async (item, price) => {
                await handleListFromInventory(item, price);
                setActiveTab('market');
              }}
              onReplaceItem={handleReplaceItem}
              playerNickname={currentUser.nickname}
              trustScore={currentUser.trustScore}
            />
          )}

          {activeTab === 'leaderboard' && <LeaderboardView lang={lang} currentUser={currentUser} />}
        </main>

        <footer className="border-t border-slate-800/80 bg-[#04060b]/90 py-4 text-xs text-slate-500">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 font-mono">
            <span>
              AEGIS // CS2 FAIR-PLAY HUB — <span className="text-cyan-400">cs2.idominiqe.com</span>
            </span>
            <span className="text-[11px]">
              {dbMode === 'd1' ? 'CLOUDFLARE D1 SYNC: ACTIVE' : 'LOCAL ENGINE'} • 128-SUBTICK • ANTI-CHEAT v4.2
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
