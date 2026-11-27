import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Database,
  Layers,
  PackageOpen,
  Sticker,
  Award,
  Shield,
  Sparkles,
  ExternalLink,
  Plus,
  X,
  RefreshCw,
  CheckCircle2,
  ChevronDown,
  Crown,
  Box,
} from 'lucide-react';
import {
  EquippedMedal,
  InventoryItem,
  Language,
  LiveDrop,
  WikiCollectibleItem,
  WikiCrateItem,
  WikiPatchItem,
  WikiRefItem,
  WikiSkinItem,
  WikiStickerItem,
  WikiTab,
} from '../types';
import {
  estimatePriceByRarity,
  fetchWikiCategory,
  getCachedWikiCount,
  mapWikiCategoryToApp,
  mapWikiRarityToApp,
  stripHtmlDescription,
  translateCategory,
  translateCollectibleType,
  translateCrateType,
  translateRarity,
  translateStickerEffect,
  translateStickerType,
  translateWear,
} from '../utils/csgoApi';
import { priceForRoll, wearFromFloat } from '../data/skins';
import { soundFX } from '../utils/sound';
import { useWikiCategoryQuery } from '../hooks/useAegisQueries';

const ThreeSkinStage = lazy(() => import('./ThreeSkinStage'));

interface WikiDatabaseViewProps {
  lang: Language;
  onAddToInventory: (item: InventoryItem) => void;
  onRecordRareDrop: (drop: LiveDrop) => void;
  equippedMedal: EquippedMedal | null;
  onEquipMedal: (medal: EquippedMedal) => void;
  playerNickname: string;
}

const PAGE_SIZE = 48;

type SelectedWikiEntry =
  | { kind: 'skins'; item: WikiSkinItem }
  | { kind: 'crates'; item: WikiCrateItem }
  | { kind: 'stickers'; item: WikiStickerItem }
  | { kind: 'patches'; item: WikiPatchItem }
  | { kind: 'collectibles'; item: WikiCollectibleItem };

export const WikiDatabaseView: React.FC<WikiDatabaseViewProps> = ({
  lang,
  onAddToInventory,
  onRecordRareDrop,
  equippedMedal,
  onEquipMedal,
  playerNickname,
}) => {
  const qc = useQueryClient();
  const [tab, setTab] = useState<WikiTab>('skins');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const skinsQuery = useWikiCategoryQuery<WikiSkinItem>('skins');
  const cratesQuery = useWikiCategoryQuery<WikiCrateItem>('crates');
  const stickersQuery = useWikiCategoryQuery<WikiStickerItem>('stickers');
  const patchesQuery = useWikiCategoryQuery<WikiPatchItem>('patches');
  const collectiblesQuery = useWikiCategoryQuery<WikiCollectibleItem>('collectibles');

  const skins = skinsQuery.data ?? [];
  const crates = cratesQuery.data ?? [];
  const stickers = stickersQuery.data ?? [];
  const patches = patchesQuery.data ?? [];
  const collectibles = collectiblesQuery.data ?? [];

  const activeQuery =
    tab === 'skins'
      ? skinsQuery
      : tab === 'crates'
      ? cratesQuery
      : tab === 'stickers'
      ? stickersQuery
      : tab === 'patches'
      ? patchesQuery
      : collectiblesQuery;

  const loading = activeQuery.isLoading || activeQuery.isFetching;
  const error = activeQuery.error instanceof Error ? activeQuery.error.message : activeQuery.error ? 'Failed to load CS2 API' : null;
  const [inspectMode, setInspectMode] = useState<'3d' | '2d'>('3d');

  // Common filters
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');

  // Skin-specific filters
  const [skinCategory, setSkinCategory] = useState('ALL');
  const [skinWeapon, setSkinWeapon] = useState('ALL');
  const [statTrakOnly, setStatTrakOnly] = useState(false);
  const [souvenirOnly, setSouvenirOnly] = useState(false);

  // Crate-specific filters
  const [crateType, setCrateType] = useState('ALL');
  const [crateSort, setCrateSort] = useState<'newest' | 'oldest' | 'az'>('newest');

  // Sticker-specific filters
  const [stickerEffect, setStickerEffect] = useState('ALL');
  const [stickerType, setStickerType] = useState('ALL');
  const [stickerTournament, setStickerTournament] = useState('ALL');

  // Collectible-specific filters
  const [collectibleType, setCollectibleType] = useState('ALL');
  const [genuineOnly, setGenuineOnly] = useState(false);

  // Modal Inspector state
  const [selected, setSelected] = useState<SelectedWikiEntry | null>(null);
  const [crateSubTab, setCrateSubTab] = useState<'contains' | 'rare'>('contains');
  const [unboxedPreview, setUnboxedPreview] = useState<WikiRefItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const loadCategory = async (target: WikiTab) => {
    if (target === 'skins') await skinsQuery.refetch();
    else if (target === 'crates') await cratesQuery.refetch();
    else if (target === 'stickers') await stickersQuery.refetch();
    else if (target === 'patches') await patchesQuery.refetch();
    else await collectiblesQuery.refetch();
  };

  useEffect(() => {
    setLimit(PAGE_SIZE);
    setRarityFilter('ALL');
  }, [tab]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Current active array for rarity pills
  const activeItemsRaw = useMemo(() => {
    if (tab === 'skins') return skins;
    if (tab === 'crates') return crates;
    if (tab === 'stickers') return stickers;
    if (tab === 'patches') return patches;
    return collectibles;
  }, [tab, skins, crates, stickers, patches, collectibles]);

  const availableRarities = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const item of activeItemsRaw) {
      if (item.rarity?.name) {
        map.set(item.rarity.name, { name: item.rarity.name, color: item.rarity.color || '#94a3b8' });
      }
    }
    return Array.from(map.values());
  }, [activeItemsRaw]);

  const availableWeapons = useMemo(() => {
    const set = new Set<string>();
    for (const s of skins) {
      if (skinCategory !== 'ALL' && s.category?.name !== skinCategory) continue;
      if (s.weapon?.name) set.add(s.weapon.name);
    }
    return Array.from(set).sort();
  }, [skins, skinCategory]);

  const availableTournaments = useMemo(() => {
    const set = new Set<string>();
    for (const st of stickers) {
      if (st.tournament?.name) set.add(st.tournament.name);
    }
    return Array.from(set).sort().reverse();
  }, [stickers]);

  const availableCollectibleTypes = useMemo(() => {
    const set = new Set<string>();
    for (const c of collectibles) {
      if (c.type) set.add(c.type);
    }
    return Array.from(set).sort();
  }, [collectibles]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (tab === 'skins') {
      return skins.filter((s) => {
        if (rarityFilter !== 'ALL' && s.rarity?.name !== rarityFilter) return false;
        if (skinCategory !== 'ALL' && s.category?.name !== skinCategory) return false;
        if (skinWeapon !== 'ALL' && s.weapon?.name !== skinWeapon) return false;
        if (statTrakOnly && !s.stattrak) return false;
        if (souvenirOnly && !s.souvenir) return false;
        if (q) {
          const hay = `${s.name} ${s.pattern?.name ?? ''} ${s.paint_index ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    if (tab === 'crates') {
      const list = crates.filter((c) => {
        if (rarityFilter !== 'ALL' && c.rarity?.name !== rarityFilter) return false;
        if (crateType !== 'ALL' && (c.type ?? 'Other') !== crateType) return false;
        if (q && !c.name.toLowerCase().includes(q)) return false;
        return true;
      });
      return [...list].sort((a, b) => {
        if (crateSort === 'az') return a.name.localeCompare(b.name);
        const da = a.first_sale_date || '0000/00/00';
        const db = b.first_sale_date || '0000/00/00';
        return crateSort === 'newest' ? db.localeCompare(da) : da.localeCompare(db);
      });
    }

    if (tab === 'stickers') {
      return stickers.filter((s) => {
        if (rarityFilter !== 'ALL' && s.rarity?.name !== rarityFilter) return false;
        if (stickerEffect !== 'ALL' && (s.effect ?? 'Other') !== stickerEffect) return false;
        if (stickerType !== 'ALL' && (s.type ?? 'Other') !== stickerType) return false;
        if (stickerTournament !== 'ALL' && s.tournament?.name !== stickerTournament) return false;
        if (q) {
          const hay = `${s.name} ${s.tournament?.name ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    if (tab === 'patches') {
      return patches.filter((p) => {
        if (rarityFilter !== 'ALL' && p.rarity?.name !== rarityFilter) return false;
        if (q && !p.name.toLowerCase().includes(q)) return false;
        return true;
      });
    }

    return collectibles.filter((c) => {
      if (rarityFilter !== 'ALL' && c.rarity?.name !== rarityFilter) return false;
      if (collectibleType !== 'ALL' && c.type !== collectibleType) return false;
      if (genuineOnly && !c.genuine) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [
    tab,
    skins,
    crates,
    stickers,
    patches,
    collectibles,
    search,
    rarityFilter,
    skinCategory,
    skinWeapon,
    statTrakOnly,
    souvenirOnly,
    crateType,
    crateSort,
    stickerEffect,
    stickerType,
    stickerTournament,
    collectibleType,
    genuineOnly,
  ]);

  const visibleItems = useMemo(() => filteredList.slice(0, limit), [filteredList, limit]);

  const openCrateById = async (crateId: string) => {
    let list = crates;
    if (list.length === 0) {
      list = await qc.fetchQuery({
        queryKey: ['wiki', 'crates'],
        queryFn: () => fetchWikiCategory<WikiCrateItem>('crates'),
        staleTime: Infinity,
      });
    }
    const found = list.find((c) => c.id === crateId);
    if (found) {
      setUnboxedPreview(null);
      setCrateSubTab('contains');
      setSelected({ kind: 'crates', item: found });
      soundFX.playAction();
    }
  };

  const addSkinToInventory = (s: WikiSkinItem, fromLabel = 'CS2 Wiki Database') => {
    const minF = s.min_float ?? 0.01;
    const maxF = s.max_float ?? 0.75;
    const f = Number((minF + Math.random() * Math.max(0.01, maxF - minF)).toFixed(4));
    const wear = wearFromFloat(f);
    const rarity = mapWikiRarityToApp(s.rarity?.name);
    const { category, silhouette } = mapWikiCategoryToApp(s.category?.name, s.weapon?.name);
    const statTrak = Boolean(s.stattrak) && Math.random() < 0.25;
    const base = estimatePriceByRarity(rarity, category === 'knife' || category === 'gloves');
    const parts = s.name.split('|').map((x) => x.trim());
    const weapon = parts[0] || s.weapon?.name || s.name;
    const skinName = parts[1] || s.pattern?.name || 'Standard';

    const item: InventoryItem = {
      uid: `wiki-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: s.id,
      weapon,
      skinName,
      category,
      silhouette,
      rarity,
      palette: [s.rarity?.color || '#00f0ff', '#1e293b', '#05070c'],
      patternStyle: 'holo',
      holo: rarity === 'gold' || rarity === 'covert',
      imageUrl: s.image,
      floatValue: f,
      wear,
      patternSeed: Math.floor(1 + Math.random() * 999),
      statTrak,
      price: priceForRoll(base, wear, statTrak),
      collection: s.collections?.[0]?.name || 'CS2 Official',
      acquiredFrom: fromLabel,
      createdAt: Date.now(),
    };
    onAddToInventory(item);
    soundFX.playAction();
    showToast(
      lang === 'ru'
        ? `Добавлено в инвентарь: ${item.weapon} | ${item.skinName}`
        : `Added to inventory: ${item.weapon} | ${item.skinName}`
    );
  };

  const addGenericToInventory = (
    id: string,
    fullName: string,
    image: string,
    rarityName: string | undefined,
    rarityColor: string | undefined,
    kindLabel: string
  ) => {
    const rarity = mapWikiRarityToApp(rarityName);
    const price = estimatePriceByRarity(rarity, false);
    const [prefix, ...rest] = fullName.split('|').map((p) => p.trim());
    const item: InventoryItem = {
      uid: `wiki-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: id,
      weapon: rest.length > 0 ? prefix : kindLabel,
      skinName: rest.length > 0 ? rest.join(' | ') : fullName,
      category: 'pistol',
      silhouette: 'glock',
      rarity,
      palette: [rarityColor || '#00f0ff', '#1e293b', '#05070c'],
      patternStyle: 'holo',
      holo: fullName.toLowerCase().includes('holo') || fullName.toLowerCase().includes('gold'),
      imageUrl: image,
      floatValue: 0.0001,
      wear: 'FN',
      patternSeed: 1,
      statTrak: false,
      price,
      collection: kindLabel,
      acquiredFrom: 'CS2 Wiki Collection',
      createdAt: Date.now(),
    };
    onAddToInventory(item);
    soundFX.playAction();
    showToast(lang === 'ru' ? `Добавлено в инвентарь: ${fullName}` : `Added to inventory: ${fullName}`);
  };

  const simulateCrateOpen = (crate: WikiCrateItem) => {
    const pool = crate.contains ?? [];
    const rarePool = crate.contains_rare ?? [];
    if (pool.length === 0 && rarePool.length === 0) return;

    // 2.5% chance for rare special if crate has rare items
    const hitRare = rarePool.length > 0 && Math.random() < 0.04;
    const picked: WikiRefItem = hitRare
      ? rarePool[Math.floor(Math.random() * rarePool.length)]
      : pool[Math.floor(Math.random() * pool.length)];

    setUnboxedPreview(picked);

    const appRarity = hitRare ? 'gold' : mapWikiRarityToApp(picked.rarity?.name);
    const isRareOrHigh = appRarity === 'gold' || appRarity === 'covert' || appRarity === 'classified';
    if (isRareOrHigh) {
      soundFX.playRareDrop(appRarity === 'gold');
    } else {
      soundFX.playTick(760);
    }

    const parts = picked.name.split('|').map((x) => x.trim());
    const weapon = parts[0] || picked.name;
    const skinName = parts[1] || (hitRare ? 'Rare Special' : crate.name);
    const { category, silhouette } = mapWikiCategoryToApp(
      hitRare ? 'Knives' : 'Rifles',
      weapon
    );
    const f = Number((0.02 + Math.random() * 0.4).toFixed(4));
    const wear = wearFromFloat(f);
    const statTrak = Math.random() < 0.1;
    const price = priceForRoll(estimatePriceByRarity(appRarity, hitRare), wear, statTrak);

    const invItem: InventoryItem = {
      uid: `crate-sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: picked.id,
      weapon,
      skinName,
      category,
      silhouette,
      rarity: appRarity,
      palette: [picked.rarity?.color || '#fbbf24', '#1e293b', '#05070c'],
      patternStyle: 'holo',
      holo: appRarity === 'gold' || appRarity === 'covert',
      imageUrl: picked.image,
      floatValue: f,
      wear,
      patternSeed: Math.floor(1 + Math.random() * 999),
      statTrak,
      price,
      collection: crate.name,
      acquiredFrom: `Wiki Sim: ${crate.name}`,
      createdAt: Date.now(),
    };

    onAddToInventory(invItem);

    if (isRareOrHigh) {
      onRecordRareDrop({
        id: `drp-${Date.now()}`,
        player: playerNickname,
        caseId: 'aegis-prime-vault',
        caseName: crate.name,
        weapon,
        skinName,
        rarity: appRarity,
        silhouette,
        palette: [picked.rarity?.color || '#fbbf24', '#1e293b', '#05070c'],
        imageUrl: picked.image,
        price,
        statTrak,
        createdAt: Date.now(),
      });
    }
  };

  const tabsMeta: Array<{
    id: WikiTab;
    labelRu: string;
    labelEn: string;
    fallbackCount: string;
    icon: React.ReactNode;
  }> = [
    { id: 'skins', labelRu: 'Скины', labelEn: 'Skins', fallbackCount: '2,246', icon: <Layers className="h-4 w-4" /> },
    { id: 'crates', labelRu: 'Кейсы и капсулы', labelEn: 'Cases & Capsules', fallbackCount: '485', icon: <PackageOpen className="h-4 w-4" /> },
    { id: 'stickers', labelRu: 'Стикеры', labelEn: 'Stickers', fallbackCount: '11,907', icon: <Sticker className="h-4 w-4" /> },
    { id: 'patches', labelRu: 'Нашивки', labelEn: 'Patches', fallbackCount: '112', icon: <Shield className="h-4 w-4" /> },
    { id: 'collectibles', labelRu: 'Медали и монеты', labelEn: 'Medals & Pins', fallbackCount: '677', icon: <Award className="h-4 w-4" /> },
  ];

  const handleModalMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 16, ry: nx * 22 });
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section className="hud-glass relative overflow-hidden rounded-2xl border border-cyan-500/25 p-5 md:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] text-cyan-300">
              <Database className="h-3.5 w-3.5" />
              <span>BYMYKEL CSGO-API + STEAM ECONOMY CDN // WIKI.CS.MONEY STYLE</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">
              {lang === 'ru'
                ? 'ПОЛНАЯ БАЗА CS2: СКИНЫ, КЕЙСЫ, СТИКЕРЫ, НАШИВКИ И МЕДАЛИ'
                : 'COMPLETE CS2 DATABASE: SKINS, CASES, STICKERS, PATCHES & MEDALS'}
            </h2>
            <p className="mt-1 max-w-3xl text-xs text-slate-400 sm:text-sm">
              {lang === 'ru'
                ? 'Более 15 000 официальных предметов Counter-Strike 2 с оригинальными PNG-рендерами Valve, диапазонами Float, содержимым кейсов и симулятором открытия.'
                : 'Over 15,000 official Counter-Strike 2 items with original Valve Steam CDN renders, float ranges, crate contents, and built-in unbox simulator.'}
            </p>
          </div>

          {equippedMedal && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2">
              <img src={equippedMedal.image} alt={equippedMedal.name} className="h-10 w-10 object-contain" />
              <div>
                <div className="font-mono text-[10px] uppercase text-amber-300">
                  {lang === 'ru' ? 'Медаль в профиле' : 'Equipped Medal'}
                </div>
                <div className="font-display text-xs font-bold text-white">{equippedMedal.name}</div>
              </div>
            </div>
          )}
        </div>

        {/* 5 Category Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {tabsMeta.map((t) => {
            const active = tab === t.id;
            const liveCount = getCachedWikiCount(t.id);
            return (
              <button
                key={t.id}
                onClick={() => {
                  soundFX.playAction();
                  setTab(t.id);
                }}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_20px_rgba(0,240,255,0.2)]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <span className={active ? 'text-cyan-300' : 'text-slate-400'}>{t.icon}</span>
                <span>{lang === 'ru' ? t.labelRu : t.labelEn}</span>
                <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                  {liveCount !== null ? liveCount.toLocaleString() : t.fallbackCount}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-2.5 font-mono text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Contextual Filter Bar */}
      <div className="space-y-3 rounded-xl border border-slate-800/90 bg-[#080c16] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder={
                lang === 'ru'
                  ? 'Поиск по названию, паттерну, турниру или #paint_index...'
                  : 'Search name, pattern, tournament, or #paint_index...'
              }
              className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {/* Skin-specific controls */}
          {tab === 'skins' && (
            <>
              <select
                value={skinCategory}
                onChange={(e) => {
                  setSkinCategory(e.target.value);
                  setSkinWeapon('ALL');
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Все категории' : 'All Categories'}</option>
                {['Knives', 'Gloves', 'Rifles', 'Pistols', 'SMGs', 'Heavy', 'Equipment'].map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c, lang)}
                  </option>
                ))}
              </select>

              <select
                value={skinWeapon}
                onChange={(e) => {
                  setSkinWeapon(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Любое оружие' : 'All Weapons'}</option>
                {availableWeapons.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setStatTrakOnly((v) => !v)}
                className={`rounded-lg border px-3 py-2 font-mono text-xs transition ${
                  statTrakOnly
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                StatTrak™
              </button>

              <button
                onClick={() => setSouvenirOnly((v) => !v)}
                className={`rounded-lg border px-3 py-2 font-mono text-xs transition ${
                  souvenirOnly
                    ? 'border-yellow-400 bg-yellow-500/20 text-yellow-200'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                Souvenir
              </button>
            </>
          )}

          {/* Crate-specific controls */}
          {tab === 'crates' && (
            <>
              <select
                value={crateType}
                onChange={(e) => {
                  setCrateType(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Все типы контейнеров' : 'All Container Types'}</option>
                {[
                  'Case',
                  'Souvenir',
                  'Sticker Capsule',
                  'Autograph Capsule',
                  'Patch Capsule',
                  'Pins',
                  'Music Kit Box',
                  'Graffiti',
                ].map((ct) => (
                  <option key={ct} value={ct}>
                    {translateCrateType(ct, lang)}
                  </option>
                ))}
              </select>

              <select
                value={crateSort}
                onChange={(e) => setCrateSort(e.target.value as typeof crateSort)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-cyan-300"
              >
                <option value="newest">{lang === 'ru' ? 'Сначала новые' : 'Newest First'}</option>
                <option value="oldest">{lang === 'ru' ? 'Сначала старые' : 'Oldest First'}</option>
                <option value="az">{lang === 'ru' ? 'По алфавиту' : 'A - Z'}</option>
              </select>
            </>
          )}

          {/* Sticker-specific controls */}
          {tab === 'stickers' && (
            <>
              <select
                value={stickerEffect}
                onChange={(e) => {
                  setStickerEffect(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Все эффекты' : 'All Effects'}</option>
                {['Holo', 'Gold', 'Foil', 'Glitter', 'Lenticular', 'Embroidered', 'Other'].map((ef) => (
                  <option key={ef} value={ef}>
                    {translateStickerEffect(ef, lang)}
                  </option>
                ))}
              </select>

              <select
                value={stickerType}
                onChange={(e) => {
                  setStickerType(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Все типы стикеров' : 'All Types'}</option>
                {['Team', 'Autograph', 'Event', 'Other'].map((st) => (
                  <option key={st} value={st}>
                    {translateStickerType(st, lang)}
                  </option>
                ))}
              </select>

              <select
                value={stickerTournament}
                onChange={(e) => {
                  setStickerTournament(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="max-w-[220px] rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-cyan-300"
              >
                <option value="ALL">{lang === 'ru' ? 'Все турниры' : 'All Tournaments'}</option>
                {availableTournaments.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </>
          )}

          {/* Collectibles-specific controls */}
          {tab === 'collectibles' && (
            <>
              <select
                value={collectibleType}
                onChange={(e) => {
                  setCollectibleType(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
              >
                <option value="ALL">{lang === 'ru' ? 'Все медали и значки' : 'All Collectibles'}</option>
                {availableCollectibleTypes.map((ct) => (
                  <option key={ct} value={ct}>
                    {translateCollectibleType(ct, lang)}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setGenuineOnly((v) => !v)}
                className={`rounded-lg border px-3 py-2 font-mono text-xs transition ${
                  genuineOnly
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                Genuine ★
              </button>
            </>
          )}
        </div>

        {/* Rarity pills + result count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setRarityFilter('ALL')}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                rarityFilter === 'ALL'
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'ru' ? 'Все редкости' : 'All Rarities'}
            </button>
            {availableRarities.map((r) => (
              <button
                key={r.name}
                onClick={() => {
                  setRarityFilter(r.name);
                  setLimit(PAGE_SIZE);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                  rarityFilter === r.name
                    ? 'border-white/50 bg-slate-800 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
                <span>{translateRarity(r.name, lang)}</span>
              </button>
            ))}
          </div>

          <div className="font-mono text-xs text-slate-400">
            {lang === 'ru' ? 'Найдено:' : 'Found:'}{' '}
            <span className="font-bold text-cyan-300">{filteredList.length.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <span>
            {lang === 'ru' ? 'Не удалось загрузить базу CS2:' : 'Failed to load CS2 API:'} {error}
          </span>
          <button
            onClick={() => loadCategory(tab)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 font-display font-bold uppercase text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {lang === 'ru' ? 'Повторить' : 'Retry'}
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && activeItemsRaw.length === 0 ? (
        <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {Array.from({ length: 18 }).map((_, idx) => (
            <div key={idx} className="h-52 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-3" />
          ))}
        </div>
      ) : (
        <>
          {/* Cards Grid */}
          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {visibleItems.map((raw) => {
              const item = raw as
                | WikiSkinItem
                | WikiCrateItem
                | WikiStickerItem
                | WikiPatchItem
                | WikiCollectibleItem;
              const rColor = item.rarity?.color || '#4b69ff';
              const rName = translateRarity(item.rarity?.name, lang);

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    soundFX.playAction();
                    setUnboxedPreview(null);
                    setCrateSubTab('contains');
                    setSelected({ kind: tab, item } as SelectedWikiEntry);
                  }}
                  style={{ borderBottomColor: rColor }}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800/90 border-b-[3px] bg-[#090e1a] p-3 text-left transition-all hover:-translate-y-0.5 hover:border-cyan-400/50"
                >
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                    <span
                      className="truncate rounded px-1.5 py-0.5 font-bold"
                      style={{ color: rColor, backgroundColor: `${rColor}1f` }}
                    >
                      {rName || 'CS2'}
                    </span>

                    <div className="flex shrink-0 items-center gap-1">
                      {tab === 'skins' && (item as WikiSkinItem).stattrak && (
                        <span className="rounded bg-amber-500/20 px-1 py-0.5 font-bold text-amber-300">ST</span>
                      )}
                      {tab === 'skins' && (item as WikiSkinItem).souvenir && (
                        <span className="rounded bg-yellow-500/20 px-1 py-0.5 font-bold text-yellow-200">SV</span>
                      )}
                      {tab === 'stickers' && (item as WikiStickerItem).effect && (item as WikiStickerItem).effect !== 'Other' && (
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-bold text-cyan-300">
                          {(item as WikiStickerItem).effect}
                        </span>
                      )}
                      {tab === 'crates' && (item as WikiCrateItem).first_sale_date && (
                        <span className="text-slate-400">
                          {(item as WikiCrateItem).first_sale_date?.slice(0, 4)}
                        </span>
                      )}
                      {tab === 'collectibles' && (item as WikiCollectibleItem).genuine && (
                        <span className="rounded bg-emerald-500/20 px-1 py-0.5 font-bold text-emerald-300">★</span>
                      )}
                    </div>
                  </div>

                  {/* Artwork */}
                  <div className="relative my-2 flex h-28 items-center justify-center">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-45 transition group-hover:opacity-80"
                      style={{
                        background: `radial-gradient(circle at 50% 55%, ${rColor}44, transparent 68%)`,
                      }}
                    />
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="relative z-10 h-full w-full object-contain transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_10px_14px_rgba(0,0,0,0.85)]"
                    />
                  </div>

                  {/* Footer Meta */}
                  <div>
                    <div className="line-clamp-2 min-h-[2.25rem] font-display text-xs font-bold leading-snug text-white">
                      {item.name}
                    </div>

                    {tab === 'skins' && (
                      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                        <span>
                          {((item as WikiSkinItem).min_float ?? 0).toFixed(2)}–
                          {((item as WikiSkinItem).max_float ?? 1).toFixed(2)}
                        </span>
                        {(item as WikiSkinItem).paint_index && (
                          <span className="text-cyan-400">#{(item as WikiSkinItem).paint_index}</span>
                        )}
                      </div>
                    )}

                    {tab === 'crates' && (
                      <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                        {translateCrateType((item as WikiCrateItem).type, lang)} •{' '}
                        <span className="text-cyan-300">
                          {(item as WikiCrateItem).contains?.length ?? 0}{' '}
                          {lang === 'ru' ? 'предм.' : 'items'}
                        </span>
                      </div>
                    )}

                    {tab === 'stickers' && (
                      <div className="mt-1.5 truncate font-mono text-[10px] text-slate-400">
                        {(item as WikiStickerItem).tournament?.name ||
                          translateStickerType((item as WikiStickerItem).type, lang)}
                      </div>
                    )}

                    {tab === 'collectibles' && (
                      <div className="mt-1.5 truncate font-mono text-[10px] text-slate-400">
                        {translateCollectibleType((item as WikiCollectibleItem).type, lang)}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Load More Pagination */}
          {visibleItems.length < filteredList.length && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setLimit((l) => l + PAGE_SIZE)}
                className="hud-btn inline-flex items-center gap-2 border border-cyan-500/40 bg-cyan-500/10 px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <ChevronDown className="h-4 w-4" />
                {lang === 'ru'
                  ? `Показать ещё 48 (${visibleItems.length} из ${filteredList.length})`
                  : `Load 48 more (${visibleItems.length} / ${filteredList.length})`}
              </button>
            </div>
          )}
        </>
      )}

      {/* Detailed Wiki Inspector Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="hud-chamfer max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-cyan-500/40 bg-[#080d18] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span
                    className="rounded px-2 py-0.5 font-bold"
                    style={{
                      color: selected.item.rarity?.color || '#00f0ff',
                      backgroundColor: `${selected.item.rarity?.color || '#00f0ff'}22`,
                    }}
                  >
                    {translateRarity(selected.item.rarity?.name, lang) || 'CS2'}
                  </span>
                  {selected.kind === 'skins' && selected.item.paint_index && (
                    <span className="text-cyan-300">Paint Index #{selected.item.paint_index}</span>
                  )}
                  {selected.kind === 'crates' && selected.item.first_sale_date && (
                    <span className="text-slate-400">
                      {lang === 'ru' ? 'Дата выхода:' : 'Released:'} {selected.item.first_sale_date}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">{selected.item.name}</h3>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-12">
              {/* Left 3D Showcase */}
              <div
                onMouseMove={handleModalMove}
                onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
                className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#050811] p-4 md:col-span-5"
                style={{ perspective: '900px' }}
              >
                <div className="mb-2 flex w-full justify-end gap-1">
                  {(['3d', '2d'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setInspectMode(m)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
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

                {inspectMode === '3d' && selected.item.image ? (
                  <Suspense
                    fallback={
                      <div className="flex h-48 w-full items-center justify-center font-mono text-xs text-cyan-300">
                        Loading Three.js 3D...
                      </div>
                    }
                  >
                    <ThreeSkinStage
                      imageUrl={selected.item.image}
                      rarityColor={selected.item.rarity?.color || '#00f0ff'}
                      className="h-48 w-full"
                    />
                  </Suspense>
                ) : (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 opacity-60"
                      style={{
                        background: `radial-gradient(circle at 50% 50%, ${
                          selected.item.rarity?.color || '#00f0ff'
                        }44, transparent 70%)`,
                      }}
                    />
                    <img
                      src={selected.item.image}
                      alt={selected.item.name}
                      referrerPolicy="no-referrer"
                      className="relative z-10 h-44 w-full object-contain transition-transform duration-150 ease-out drop-shadow-[0_14px_24px_rgba(0,0,0,0.9)]"
                      style={{
                        transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.06)`,
                      }}
                    />
                  </>
                )}

                <span className="mt-2 font-mono text-[10px] text-slate-500">
                  <Sparkles className="mr-1 inline h-3 w-3 text-cyan-400" />
                  {lang === 'ru' ? 'Наведите для 3D-осмотра' : 'Move cursor for 3D tilt'}
                </span>
              </div>

              {/* Right Details */}
              <div className="space-y-4 md:col-span-7">
                {(() => {
                  const parsed = stripHtmlDescription(selected.item.description);
                  return (
                    <div className="space-y-2 text-xs leading-relaxed text-slate-300">
                      {parsed.text && <p>{parsed.text}</p>}
                      {parsed.quote && (
                        <p className="border-l-2 border-[#ff5500] pl-3 italic text-amber-200/80">
                          “{parsed.quote}”
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* SKIN SPECS */}
                {selected.kind === 'skins' && (
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between font-mono text-[11px] text-slate-400">
                        <span>
                          Float Range: {(selected.item.min_float ?? 0).toFixed(2)} –{' '}
                          {(selected.item.max_float ?? 1).toFixed(2)}
                        </span>
                        {selected.item.phase && <span className="text-cyan-300">{selected.item.phase}</span>}
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="absolute top-0 h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
                          style={{
                            left: `${(selected.item.min_float ?? 0) * 100}%`,
                            width: `${Math.max(
                              3,
                              ((selected.item.max_float ?? 1) - (selected.item.min_float ?? 0)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {selected.item.wears && selected.item.wears.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {selected.item.wears.map((w) => (
                          <span
                            key={w.id}
                            className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                          >
                            {translateWear(w.name, lang)}
                          </span>
                        ))}
                      </div>
                    )}

                    {selected.item.collections && selected.item.collections.length > 0 && (
                      <div className="flex items-center gap-2 border-t border-slate-800 pt-2">
                        {selected.item.collections[0].image && (
                          <img
                            src={selected.item.collections[0].image}
                            alt=""
                            className="h-6 w-6 object-contain"
                          />
                        )}
                        <span className="font-mono text-[11px] text-cyan-300">
                          {selected.item.collections[0].name}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* STICKER SPECS */}
                {selected.kind === 'stickers' && (
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                      <div className="text-[10px] text-slate-400">{lang === 'ru' ? 'Эффект' : 'Effect'}</div>
                      <div className="font-bold text-cyan-300">
                        {translateStickerEffect(selected.item.effect, lang) || 'Paper'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                      <div className="text-[10px] text-slate-400">{lang === 'ru' ? 'Тип / Турнир' : 'Type'}</div>
                      <div className="truncate font-bold text-white">
                        {selected.item.tournament?.name || translateStickerType(selected.item.type, lang)}
                      </div>
                    </div>
                  </div>
                )}

                {/* COLLECTIBLE SPECS */}
                {selected.kind === 'collectibles' && (
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                      <div className="text-[10px] text-slate-400">{lang === 'ru' ? 'Категория' : 'Type'}</div>
                      <div className="font-bold text-cyan-300">
                        {translateCollectibleType(selected.item.type, lang)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                      <div className="text-[10px] text-slate-400">Genuine</div>
                      <div className="font-bold text-emerald-300">
                        {selected.item.genuine ? 'Yes ★' : 'Standard'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {selected.kind === 'skins' && (
                    <button
                      onClick={() => addSkinToInventory(selected.item)}
                      className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2.5 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
                    >
                      <Plus className="h-4 w-4" />
                      {lang === 'ru' ? 'В демо-инвентарь' : 'Add to Inventory'}
                    </button>
                  )}

                  {selected.kind === 'stickers' && (
                    <button
                      onClick={() =>
                        addGenericToInventory(
                          selected.item.id,
                          selected.item.name,
                          selected.item.image,
                          selected.item.rarity?.name,
                          selected.item.rarity?.color,
                          'Sticker'
                        )
                      }
                      className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2.5 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
                    >
                      <Plus className="h-4 w-4" />
                      {lang === 'ru' ? 'Добавить стикер в инвентарь' : 'Add Sticker to Inventory'}
                    </button>
                  )}

                  {selected.kind === 'patches' && (
                    <button
                      onClick={() =>
                        addGenericToInventory(
                          selected.item.id,
                          selected.item.name,
                          selected.item.image,
                          selected.item.rarity?.name,
                          selected.item.rarity?.color,
                          'Patch'
                        )
                      }
                      className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2.5 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
                    >
                      <Plus className="h-4 w-4" />
                      {lang === 'ru' ? 'Добавить нашивку в инвентарь' : 'Add Patch to Inventory'}
                    </button>
                  )}

                  {selected.kind === 'collectibles' && (
                    <button
                      onClick={() => {
                        soundFX.playAction();
                        onEquipMedal({
                          id: selected.item.id,
                          name: selected.item.name,
                          image: selected.item.image,
                        });
                        showToast(
                          lang === 'ru'
                            ? `Медаль экипирована в профиль 5v5: ${selected.item.name}`
                            : `Equipped medal: ${selected.item.name}`
                        );
                      }}
                      className="hud-btn inline-flex items-center gap-1.5 bg-amber-400 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-950 hover:bg-amber-300"
                    >
                      <Crown className="h-4 w-4" />
                      {lang === 'ru' ? 'Надеть медаль в профиль 5v5' : 'Equip Medal to 5v5 Profile'}
                    </button>
                  )}

                  {selected.kind === 'crates' &&
                    ((selected.item.contains?.length ?? 0) > 0 ||
                      (selected.item.contains_rare?.length ?? 0) > 0) && (
                      <button
                        onClick={() => simulateCrateOpen(selected.item)}
                        className="hud-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-[#ff5500] to-amber-500 px-4 py-2.5 font-display text-xs font-bold uppercase text-white shadow-[0_0_20px_rgba(255,85,0,0.4)] hover:brightness-110"
                      >
                        <PackageOpen className="h-4 w-4" />
                        {lang === 'ru' ? 'Открыть этот кейс (Симулятор)' : 'Open This Case (Sim)'}
                      </button>
                    )}

                  <a
                    href={`https://steamcommunity.com/market/search?appid=730&q=${encodeURIComponent(
                      selected.item.name
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Steam Market
                  </a>
                </div>
              </div>
            </div>

            {/* Unboxed Preview inside Crate Modal */}
            {selected.kind === 'crates' && unboxedPreview && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/60 bg-amber-500/10 p-4">
                <div className="flex items-center gap-3">
                  {unboxedPreview.image && (
                    <img
                      src={unboxedPreview.image}
                      alt={unboxedPreview.name}
                      className="h-16 w-24 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]"
                    />
                  )}
                  <div>
                    <div className="font-mono text-[10px] uppercase text-amber-300">
                      {lang === 'ru' ? 'ВЫПАЛО И ДОБАВЛЕНО В ИНВЕНТАРЬ!' : 'UNBOXED & SAVED TO INVENTORY!'}
                    </div>
                    <div className="font-display text-base font-bold text-white">{unboxedPreview.name}</div>
                    <div
                      className="font-mono text-xs"
                      style={{ color: unboxedPreview.rarity?.color || '#fbbf24' }}
                    >
                      {translateRarity(unboxedPreview.rarity?.name, lang)}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => simulateCrateOpen(selected.item)}
                  className="rounded-lg bg-[#ff5500] px-4 py-2 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
                >
                  {lang === 'ru' ? 'Крутить ещё раз' : 'Spin Again'}
                </button>
              </div>
            )}

            {/* Drops From Crates (for Skins / Stickers) */}
            {(selected.kind === 'skins' || selected.kind === 'stickers') &&
              selected.item.crates &&
              selected.item.crates.length > 0 && (
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <div className="mb-2.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
                    {lang === 'ru' ? 'Где выпадает (нажмите для просмотра):' : 'Drops From (click to inspect):'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selected.item.crates.slice(0, 12).map((cr) => (
                      <button
                        key={cr.id}
                        onClick={() => openCrateById(cr.id)}
                        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left text-xs transition hover:border-cyan-400"
                      >
                        {cr.image && <img src={cr.image} alt="" className="h-6 w-8 object-contain" />}
                        <span className="font-mono text-[11px] text-slate-200">{cr.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {/* Crate Contents Explorer */}
            {selected.kind === 'crates' && (
              <div className="mt-5 border-t border-slate-800 pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCrateSubTab('contains')}
                      className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase ${
                        crateSubTab === 'contains'
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {lang === 'ru' ? 'Содержимое' : 'Contains'} ({selected.item.contains?.length ?? 0})
                    </button>
                    {(selected.item.contains_rare?.length ?? 0) > 0 && (
                      <button
                        onClick={() => setCrateSubTab('rare')}
                        className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase ${
                          crateSubTab === 'rare'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                            : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        ★ {lang === 'ru' ? 'Редкие (Ножи / Перчатки)' : 'Rare Special'} (
                        {selected.item.contains_rare?.length ?? 0})
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid max-h-64 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                  {(crateSubTab === 'contains'
                    ? selected.item.contains ?? []
                    : selected.item.contains_rare ?? []
                  ).map((sub) => {
                    const rc = sub.rarity?.color || '#fbbf24';
                    return (
                      <div
                        key={sub.id}
                        style={{ borderBottomColor: rc }}
                        className="rounded-xl border border-slate-800 border-b-2 bg-slate-950/80 p-2 text-center"
                      >
                        {sub.image && (
                          <img
                            src={sub.image}
                            alt={sub.name}
                            loading="lazy"
                            className="mx-auto h-16 w-24 object-contain"
                          />
                        )}
                        <div className="mt-1 line-clamp-2 font-display text-[11px] font-bold text-white">
                          {sub.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
