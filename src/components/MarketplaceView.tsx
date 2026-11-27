import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Search,
  ShoppingCart,
  ShieldCheck,
  Eye,
  Tag,
  X,
  Sparkles,
  Check,
  Box,
} from 'lucide-react';
import { InventoryItem, Language, MarketListing, Rarity, WeaponCategory } from '../types';
import { RARITY_META } from '../data/skins';
import { WeaponArtwork } from './WeaponArtwork';
import { soundFX } from '../utils/sound';

const ThreeSkinStage = lazy(() => import('./ThreeSkinStage'));

interface MarketplaceViewProps {
  lang: Language;
  listings: MarketListing[];
  inventory: InventoryItem[];
  balance: number;
  onBuyListing: (item: MarketListing) => Promise<boolean>;
  onListFromInventory: (item: InventoryItem, price: number) => Promise<void>;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  lang,
  listings,
  inventory,
  balance,
  onBuyListing,
  onListFromInventory,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | WeaponCategory>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [statTrakOnly, setStatTrakOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'price-desc' | 'price-asc' | 'float-asc'>('price-desc');
  const [inspectItem, setInspectItem] = useState<MarketListing | null>(null);
  const [inspectMode, setInspectMode] = useState<'3d' | '2d'>('3d');
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [selectedInvUid, setSelectedInvUid] = useState<string>(inventory[0]?.uid ?? '');
  const [sellPrice, setSellPrice] = useState<string>('99.00');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return listings
      .filter((l) => {
        if (category !== 'all' && l.category !== category) return false;
        if (rarityFilter !== 'all' && l.rarity !== rarityFilter) return false;
        if (statTrakOnly && !l.statTrak) return false;
        if (
          search &&
          !`${l.weapon} ${l.skinName}`.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'float-asc') return a.floatValue - b.floatValue;
        return b.price - a.price;
      });
  }, [listings, category, rarityFilter, statTrakOnly, search, sortBy]);

  const handleBuy = async (item: MarketListing) => {
    if (balance < item.price) {
      setFeedback(lang === 'ru' ? 'Недостаточно средств! Пополните баланс вверху (+).' : 'Insufficient balance! Use + in navbar.');
      setTimeout(() => setFeedback(null), 3000);
      return;
    }
    setBuyingId(item.id);
    const ok = await onBuyListing(item);
    setBuyingId(null);
    if (ok) {
      soundFX.playRareDrop(item.rarity === 'gold');
      setFeedback(
        lang === 'ru'
          ? `Куплено: ${item.weapon} | ${item.skinName} (добавлено в инвентарь)`
          : `Purchased: ${item.weapon} | ${item.skinName}`
      );
      setInspectItem(null);
      setTimeout(() => setFeedback(null), 3200);
    }
  };

  const handleSellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = inventory.find((i) => i.uid === selectedInvUid);
    const parsed = Number(sellPrice);
    if (!inv || !Number.isFinite(parsed) || parsed <= 0) return;
    soundFX.playAction();
    await onListFromInventory(inv, Number(parsed.toFixed(2)));
    setSellModalOpen(false);
    setFeedback(
      lang === 'ru'
        ? `Скин ${inv.weapon} | ${inv.skinName} выставлен за $${parsed.toFixed(2)}!`
        : `Listed ${inv.weapon} | ${inv.skinName} for $${parsed.toFixed(2)}!`
    );
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="hud-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 p-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>
              {lang === 'ru'
                ? 'P2P ТОРГОВАЯ ПЛОЩАДКА • 0% КОМИССИИ ДЛЯ 98%+ TRUST'
                : 'P2P SKIN MARKETPLACE • 0% FEE FOR 98%+ TRUST'}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-white">
            {lang === 'ru' ? 'ТОРГОВАЯ ПЛОЩАДКА AEGIS' : 'AEGIS SKIN MARKETPLACE'}
          </h2>
        </div>

        <button
          onClick={() => {
            if (inventory.length > 0) {
              setSelectedInvUid(inventory[0].uid);
              setSellPrice(inventory[0].price.toFixed(2));
            }
            setSellModalOpen(true);
          }}
          className="hud-btn inline-flex items-center gap-2 border border-emerald-400/60 bg-emerald-500/15 px-5 py-3 font-display text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-500/25"
        >
          <Tag className="h-4 w-4" />
          {lang === 'ru' ? `Продать скин (${inventory.length})` : `Sell Skin (${inventory.length})`}
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-2.5 font-mono text-xs text-emerald-200">
          <Check className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800/80 bg-[#080c16] p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ru' ? 'Поиск скина (AK-47, Karambit, Lore...)' : 'Search skin (AK-47, Karambit...)'}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', lang === 'ru' ? 'Все' : 'All'],
              ['knife', lang === 'ru' ? 'Ножи' : 'Knives'],
              ['gloves', lang === 'ru' ? 'Перчатки' : 'Gloves'],
              ['rifle', lang === 'ru' ? 'Винтовки' : 'Rifles'],
              ['sniper', 'AWP'],
              ['pistol', lang === 'ru' ? 'Пистолеты' : 'Pistols'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setCategory(id)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                category === id
                  ? 'border-[#ff5500] bg-[#ff5500]/20 text-white'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={rarityFilter}
          onChange={(e) => setRarityFilter(e.target.value as typeof rarityFilter)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-200"
        >
          <option value="all">{lang === 'ru' ? 'Любая редкость' : 'All Rarities'}</option>
          <option value="gold">★ Rare Special</option>
          <option value="covert">Covert</option>
          <option value="classified">Classified</option>
          <option value="restricted">Restricted</option>
          <option value="mil-spec">Mil-Spec</option>
        </select>

        <button
          onClick={() => setStatTrakOnly((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
            statTrakOnly
              ? 'border-amber-400 bg-amber-500/20 text-amber-300'
              : 'border-slate-800 bg-slate-900 text-slate-400'
          }`}
        >
          StatTrak™
        </button>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-cyan-300"
        >
          <option value="price-desc">{lang === 'ru' ? 'Сначала дорогие' : 'Price: High to Low'}</option>
          <option value="price-asc">{lang === 'ru' ? 'Сначала дешёвые' : 'Price: Low to High'}</option>
          <option value="float-asc">{lang === 'ru' ? 'Лучший Float' : 'Lowest Float'}</option>
        </select>
      </div>

      {/* Market Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((item) => {
          const rMeta = RARITY_META[item.rarity];
          return (
            <div
              key={item.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#090e1a] p-4 transition-all hover:-translate-y-0.5"
              style={{ borderColor: rMeta.border }}
            >
              {/* Top Tags */}
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span
                  className="rounded px-2 py-0.5 font-bold uppercase"
                  style={{ color: rMeta.color, backgroundColor: rMeta.bg }}
                >
                  {lang === 'ru' ? rMeta.labelRu : rMeta.labelEn}
                </span>
                <div className="flex items-center gap-1.5">
                  {item.statTrak && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-bold text-amber-300">ST™</span>
                  )}
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-200">{item.wear}</span>
                </div>
              </div>

              {/* 3D Artwork */}
              <div className="relative my-2">
                <WeaponArtwork
                  silhouette={item.silhouette}
                  palette={item.palette}
                  patternStyle={item.patternStyle}
                  rarity={item.rarity}
                  imageUrl={item.imageUrl}
                  templateId={item.templateId}
                  weaponName={item.weapon}
                  skinName={item.skinName}
                  holo={item.holo}
                  className="h-32 w-full"
                />
                <button
                  onClick={() => setInspectItem(item)}
                  className="absolute bottom-1 right-1 flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950/85 px-2 py-1 font-mono text-[10px] text-cyan-300 opacity-90 transition hover:border-cyan-400"
                >
                  <Eye className="h-3 w-3" /> 3D
                </button>
              </div>

              {/* Info */}
              <div>
                <div className="font-mono text-[11px] text-slate-400">{item.weapon}</div>
                <div className="font-display text-base font-bold text-white">{item.skinName}</div>

                {/* Float Spectrum Bar */}
                <div className="mt-2.5">
                  <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-400">
                    <span>Float: {item.floatValue.toFixed(4)}</span>
                    <span>Seed #{item.patternSeed}</span>
                  </div>
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500">
                    <div
                      className="absolute top-0 h-full w-1 bg-white shadow-[0_0_6px_#fff]"
                      style={{ left: `${Math.min(98, item.floatValue * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Seller + Buy */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-800/90 pt-3">
                  <div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {item.seller} • <span className="text-emerald-400">{item.sellerTrust}%</span>
                    </div>
                    <div className="font-display text-lg font-bold text-emerald-300">${item.price.toFixed(2)}</div>
                  </div>
                  <button
                    disabled={buyingId === item.id}
                    onClick={() => handleBuy(item)}
                    className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2 font-display text-xs font-bold uppercase text-white transition hover:bg-[#ff6d24] disabled:opacity-50"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    {buyingId === item.id ? '...' : lang === 'ru' ? 'Купить' : 'Buy'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3D Inspect Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="hud-chamfer w-full max-w-xl border border-cyan-500/40 bg-[#080d18] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs text-cyan-400">3D HOLOGRAPHIC INSPECT // {inspectItem.collection}</span>
                <h3 className="mt-0.5 font-display text-2xl font-bold text-white">
                  {inspectItem.statTrak ? 'StatTrak™ ' : ''}
                  {inspectItem.weapon} | {inspectItem.skinName}
                </h3>
              </div>
              <button onClick={() => setInspectItem(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 rounded-xl border border-slate-800 bg-[#050811] p-4">
              <div className="mb-2 flex justify-end gap-1.5">
                {(['3d', '2d'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setInspectMode(m)}
                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                      inspectMode === m
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    {m === '3d' ? '3D WebGL' : '2D HD'}
                  </button>
                ))}
              </div>
              {inspectMode === '3d' && inspectItem.imageUrl ? (
                <Suspense
                  fallback={
                    <div className="flex h-56 items-center justify-center font-mono text-xs text-cyan-300">
                      Loading Three.js 3D Stage...
                    </div>
                  }
                >
                  <ThreeSkinStage
                    imageUrl={inspectItem.imageUrl}
                    rarityColor={RARITY_META[inspectItem.rarity].color}
                    className="h-56 w-full"
                  />
                </Suspense>
              ) : (
                <WeaponArtwork
                  silhouette={inspectItem.silhouette}
                  palette={inspectItem.palette}
                  patternStyle={inspectItem.patternStyle}
                  rarity={inspectItem.rarity}
                  imageUrl={inspectItem.imageUrl}
                  templateId={inspectItem.templateId}
                  weaponName={inspectItem.weapon}
                  skinName={inspectItem.skinName}
                  holo
                  interactive3D
                  className="h-56 w-full cursor-grab"
                />
              )}
              <p className="mt-2 text-center font-mono text-[10px] text-slate-500">
                <Sparkles className="mr-1 inline h-3 w-3 text-cyan-400" />
                {lang === 'ru' ? 'Наведите курсор для 3D-осмотра' : 'Move cursor for 3D tilt inspection'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] text-slate-400">FLOAT</div>
                <div className="font-bold text-white">{inspectItem.floatValue.toFixed(6)}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] text-slate-400">PATTERN SEED</div>
                <div className="font-bold text-cyan-300">#{inspectItem.patternSeed}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] text-slate-400">ESCROW</div>
                <div className="font-bold text-emerald-400">AEGIS SAFE</div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div className="font-display text-2xl font-bold text-emerald-300">${inspectItem.price.toFixed(2)}</div>
              <button
                onClick={() => handleBuy(inspectItem)}
                className="hud-btn bg-[#ff5500] px-6 py-3 font-display text-sm font-bold uppercase text-white hover:bg-[#ff6d24]"
              >
                {lang === 'ru' ? 'Купить мгновенно' : 'Instant Buy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sell Modal */}
      {sellModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSellSubmit}
            className="hud-chamfer w-full max-w-md border border-emerald-500/40 bg-[#080d18] p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-white">
                {lang === 'ru' ? 'ВЫСТАВИТЬ СКИН НА МАРКЕТ' : 'LIST SKIN ON MARKET'}
              </h3>
              <button type="button" onClick={() => setSellModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {inventory.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                {lang === 'ru'
                  ? 'Ваш инвентарь пуст — откройте кейсы или купите скин!'
                  : 'Your inventory is empty — open a case first!'}
              </p>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Выберите скин из инвентаря' : 'Select skin from inventory'}
                  </label>
                  <select
                    value={selectedInvUid}
                    onChange={(e) => {
                      setSelectedInvUid(e.target.value);
                      const found = inventory.find((i) => i.uid === e.target.value);
                      if (found) setSellPrice(found.price.toFixed(2));
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-white"
                  >
                    {inventory.map((item) => (
                      <option key={item.uid} value={item.uid}>
                        {item.statTrak ? 'ST™ ' : ''}
                        {item.weapon} | {item.skinName} ({item.wear}) — ~${item.price.toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Цена продажи ($)' : 'Listing Price ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.5"
                    max="25000"
                    required
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-emerald-300"
                  />
                </div>

                <button
                  type="submit"
                  className="hud-btn w-full bg-emerald-500 py-3 font-display text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-emerald-400"
                >
                  {lang === 'ru' ? 'Выставить на торговую площадку' : 'Publish Listing'}
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
