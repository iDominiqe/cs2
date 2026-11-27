import React, { useEffect } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { InventoryItem, LiveDrop, Lobby5v5, MarketListing } from './types';
import {
  INITIAL_LIVE_DROPS,
  INITIAL_LOBBIES,
  INITIAL_MARKET_LISTINGS,
} from './data/seed';
import { resolveSkinImageUrl } from './data/skins';
import { apiRecordDrop } from './utils/api';
import { useAegisStore } from './store/useAegisStore';
import {
  useBootstrapQuery,
  useBuySkinMutation,
  useCreateLobbyMutation,
  useJoinLobbyMutation,
  useListSkinMutation,
} from './hooks/useAegisQueries';
import { useLiveSocket } from './hooks/useLiveSocket';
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

interface AppProps {
  queryClient: QueryClient;
}

export function App({ queryClient }: AppProps) {
  const {
    lang,
    activeTab,
    muted,
    balance,
    inventory,
    equippedMedal,
    currentUser,
    squad,
    queueStatus,
    joinedLobbyIds,
    selectedCaseId,
    liveDrops,
    latestDropId,
    wsStatus,
    wsPingMs,
    onlinePeers,
    setLang,
    setActiveTab,
    toggleMute,
    topUpBalance,
    spendBalance,
    addBalance,
    addInventoryItems,
    removeInventoryItem,
    replaceInventoryItem,
    sellInstant,
    setEquippedMedal,
    rerollIdentity,
    renameUser,
    inviteToSquad,
    removeFromSquad,
    setQueueStatus,
    markLobbyJoined,
    setSelectedCaseId,
    setLiveDrops,
    prependLiveDrop,
  } = useAegisStore();

  // Connect real-time native WebSocket client (Cloudflare Durable Objects Hibernation)
  useLiveSocket(queryClient);

  // TanStack Query server state hydration
  const bootstrapQuery = useBootstrapQuery();
  const createLobbyMut = useCreateLobbyMutation();
  const joinLobbyMut = useJoinLobbyMutation();
  const listSkinMut = useListSkinMutation();
  const buySkinMut = useBuySkinMutation();

  useEffect(() => {
    if (bootstrapQuery.data?.liveDrops?.length) {
      setLiveDrops(bootstrapQuery.data.liveDrops);
    }
  }, [bootstrapQuery.data, setLiveDrops]);

  const lobbies = bootstrapQuery.data?.lobbies ?? INITIAL_LOBBIES;
  const marketListings = bootstrapQuery.data?.marketListings ?? INITIAL_MARKET_LISTINGS;
  const dbMode = bootstrapQuery.data?.source ?? 'local';
  const activeDrops = liveDrops.length > 0 ? liveDrops : INITIAL_LIVE_DROPS;

  const handleCreateLobby = async (lobby: Lobby5v5) => {
    const saved = await createLobbyMut.mutateAsync(lobby);
    markLobbyJoined(saved.id);
  };

  const handleJoinLobby = async (lobbyId: string) => {
    await joinLobbyMut.mutateAsync({
      lobbyId,
      member: {
        nickname: currentUser.nickname,
        level: currentUser.level,
        elo: currentUser.elo,
        role: currentUser.role,
        trustScore: currentUser.trustScore,
      },
    });
    markLobbyJoined(lobbyId);
  };

  const handleBuyListing = async (listing: MarketListing): Promise<boolean> => {
    if (balance < listing.price) return false;
    const { res } = await buySkinMut.mutateAsync(listing);
    if (!res.ok) return false;
    spendBalance(listing.price);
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
    addInventoryItems([bought]);
    return true;
  };

  const handleListFromInventory = async (item: InventoryItem, price: number) => {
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
      imageUrl: resolveSkinImageUrl(item),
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
    await listSkinMut.mutateAsync(newListing);
    removeInventoryItem(item.uid);
  };

  const handleRecordRareDrop = (drop: LiveDrop) => {
    const resolved = { ...drop, imageUrl: resolveSkinImageUrl(drop) };
    prependLiveDrop(resolved);
    apiRecordDrop(resolved);
  };

  return (
    <div className="relative min-h-screen bg-[#05070c] text-slate-100">
      <div className="pointer-events-none fixed inset-0 cyber-grid opacity-75" />
      <div className="pointer-events-none fixed inset-0 scanlines opacity-60" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <LiveDropsTicker
          drops={activeDrops}
          latestDropId={latestDropId}
          wsStatus={wsStatus}
          wsPingMs={wsPingMs}
          onlinePeers={onlinePeers}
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
          onTopUp={() => topUpBalance(250)}
          lang={lang}
          setLang={setLang}
          muted={muted}
          toggleMute={toggleMute}
          inventoryCount={inventory.length}
          queueStatus={queueStatus}
          currentUser={currentUser}
          onRerollIdentity={rerollIdentity}
          onRenameUser={renameUser}
          equippedMedal={equippedMedal}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6">
          {activeTab === 'play' && (
            <PlayHubView
              lang={lang}
              squad={squad}
              onInviteMember={inviteToSquad}
              onRemoveMember={removeFromSquad}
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
                inviteToSquad(m);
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
              onAddToInventory={(item) => addInventoryItems([item])}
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
              onSpendBalance={spendBalance}
              onAddBalance={addBalance}
              onAddInventory={addInventoryItems}
              onRecordRareDrop={handleRecordRareDrop}
              playerNickname={currentUser.nickname}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              lang={lang}
              inventory={inventory}
              onSellInstant={sellInstant}
              onListOnMarket={async (item, price) => {
                await handleListFromInventory(item, price);
                setActiveTab('market');
              }}
              onReplaceItem={replaceInventoryItem}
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
              ENGINE V2: ZUSTAND + TANSTACK QUERY + THREE.JS + WS DO ({wsStatus.toUpperCase()}) •{' '}
              {dbMode === 'd1' ? 'D1 SYNC' : 'LOCAL'}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
