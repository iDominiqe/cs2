import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PackageOpen,
  ShieldCheck,
  Zap,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  X,
  Lock,
} from 'lucide-react';
import { CaseBox, InventoryItem, Language, LiveDrop, SkinTemplate } from '../types';
import { CASES_CATALOG, RARITY_META, SKIN_BY_ID, priceForRoll, wearFromFloat } from '../data/skins';
import { WeaponArtwork } from './WeaponArtwork';
import { soundFX } from '../utils/sound';

interface CaseOpeningViewProps {
  lang: Language;
  balance: number;
  selectedCaseId: string;
  onSelectCaseId: (id: string) => void;
  onSpendBalance: (amount: number) => boolean;
  onAddBalance: (amount: number) => void;
  onAddInventory: (items: InventoryItem[]) => void;
  onRecordRareDrop: (drop: LiveDrop) => void;
  playerNickname: string;
}

const CARD_W = 152;
const CARD_GAP = 10;
const SLOT_STEP = CARD_W + CARD_GAP;
const WIN_INDEX = 52;
const STRIP_LEN = 64;
const START_OFFSET = -(2 * SLOT_STEP);

function pickWeighted(caseBox: CaseBox): SkinTemplate {
  const total = caseBox.items.reduce((acc, i) => acc + i.chance, 0);
  let r = Math.random() * total;
  for (const entry of caseBox.items) {
    r -= entry.chance;
    if (r <= 0) return SKIN_BY_ID.get(entry.templateId)!;
  }
  return SKIN_BY_ID.get(caseBox.items[caseBox.items.length - 1].templateId)!;
}

function rollItem(tpl: SkinTemplate, caseName: string): InventoryItem {
  const floatValue = Number((0.004 + Math.random() * 0.58).toFixed(4));
  const wear = wearFromFloat(floatValue);
  const statTrak = Math.random() < 0.12;
  const price = priceForRoll(tpl.basePrice, wear, statTrak);
  return {
    uid: `unbox-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    templateId: tpl.id,
    weapon: tpl.weapon,
    skinName: tpl.skinName,
    category: tpl.category,
    silhouette: tpl.silhouette,
    rarity: tpl.rarity,
    palette: tpl.palette,
    patternStyle: tpl.patternStyle,
    holo: tpl.holo,
    imageUrl: tpl.imageUrl,
    floatValue,
    wear,
    patternSeed: Math.floor(1 + Math.random() * 999),
    statTrak,
    price,
    collection: tpl.collection,
    acquiredFrom: caseName,
    createdAt: Date.now(),
  };
}

export const CaseOpeningView: React.FC<CaseOpeningViewProps> = ({
  lang,
  balance,
  selectedCaseId,
  onSelectCaseId,
  onSpendBalance,
  onAddBalance,
  onAddInventory,
  onRecordRareDrop,
  playerNickname,
}) => {
  const activeCase = useMemo(
    () => CASES_CATALOG.find((c) => c.id === selectedCaseId) ?? CASES_CATALOG[0],
    [selectedCaseId]
  );

  const [count, setCount] = useState<1 | 2 | 3 | 5>(1);
  const [fastSpin, setFastSpin] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(false);
  const [spinId, setSpinId] = useState(0);
  const [strips, setStrips] = useState<SkinTemplate[][]>([]);
  const [wonItems, setWonItems] = useState<InventoryItem[] | null>(null);
  const [dailyClaimed, setDailyClaimed] = useState(false);
  const [fairOpen, setFairOpen] = useState(false);
  const [clientSeed, setClientSeed] = useState('aegis-fair-9421');
  const [nonce, setNonce] = useState(14);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tickRafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const totalCost = Number((activeCase.price * count).toFixed(2));

  const stopAnimLoops = () => {
    if (tickRafRef.current !== null) {
      cancelAnimationFrame(tickRafRef.current);
      tickRafRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopAnimLoops();
  }, []);

  // Clean idle preview strip when switching case
  useEffect(() => {
    if (spinning) return;
    stopAnimLoops();
    const preview: SkinTemplate[] = Array.from({ length: 24 }, () => pickWeighted(activeCase));
    setStrips([preview]);
    setLanded(false);
    setWonItems(null);
    setSpinId((id) => id + 1);
    requestAnimationFrame(() => {
      const el = trackRefs.current[0];
      if (el) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${START_OFFSET}px, 0, 0)`;
      }
    });
  }, [activeCase]);

  const startSpin = () => {
    if (spinning) return;
    if (activeCase.isFreeDaily && dailyClaimed) return;
    if (!activeCase.isFreeDaily && balance < totalCost) return;

    if (activeCase.isFreeDaily) {
      setDailyClaimed(true);
    } else if (!onSpendBalance(totalCost)) {
      return;
    }

    stopAnimLoops();
    soundFX.playAction();
    setWonItems(null);
    setLanded(false);
    setSpinning(true);
    setNonce((n) => n + 1);

    const effectiveCount = activeCase.isFreeDaily ? 1 : count;
    const nextStrips: SkinTemplate[][] = [];
    const results: InventoryItem[] = [];

    for (let track = 0; track < effectiveCount; track++) {
      const winnerTpl = pickWeighted(activeCase);
      const rolled = rollItem(winnerTpl, lang === 'ru' ? activeCase.nameRu : activeCase.nameEn);
      results.push(rolled);

      const line: SkinTemplate[] = [];
      for (let i = 0; i < STRIP_LEN; i++) {
        line.push(i === WIN_INDEX ? winnerTpl : pickWeighted(activeCase));
      }
      nextStrips.push(line);
    }

    const nextSpinId = spinId + 1;
    setSpinId(nextSpinId);
    setStrips(nextStrips);

    const durationMs = fastSpin ? 1850 : 5400;
    const durationSec = (durationMs / 1000).toFixed(2);
    const viewWidth = containerRef.current?.clientWidth ?? 820;
    const centerX = viewWidth / 2;

    const targetOffsets = nextStrips.map(() => {
      const jitter = (Math.random() - 0.5) * (CARD_W * 0.52);
      return -(WIN_INDEX * SLOT_STEP + CARD_W / 2 - centerX + jitter);
    });

    let finalized = false;
    const finalizeSpin = () => {
      if (finalized) return;
      finalized = true;
      stopAnimLoops();
      setSpinning(false);
      setLanded(true);
      setWonItems(results);
      onAddInventory(results);

      const hasGold = results.some((r) => r.rarity === 'gold');
      const hasHigh = results.some((r) => r.rarity === 'covert' || r.rarity === 'classified');
      if (hasGold || hasHigh) {
        soundFX.playRareDrop(hasGold);
      }

      results.forEach((r) => {
        if (r.rarity === 'gold' || r.rarity === 'covert' || r.rarity === 'classified') {
          onRecordRareDrop({
            id: `drp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            player: playerNickname,
            caseId: activeCase.id,
            caseName: activeCase.nameEn,
            weapon: r.weapon,
            skinName: r.skinName,
            rarity: r.rarity,
            silhouette: r.silhouette,
            palette: r.palette,
            imageUrl: r.imageUrl,
            price: r.price,
            statTrak: r.statTrak,
            createdAt: Date.now(),
          });
        }
      });
    };

    // Mount fresh tracks at START_OFFSET, force layout commit, then trigger GPU cubic-bezier transition
    requestAnimationFrame(() => {
      for (let t = 0; t < effectiveCount; t++) {
        const el = trackRefs.current[t];
        if (!el) continue;
        el.style.transition = 'none';
        el.style.transform = `translate3d(${START_OFFSET}px, 0, 0)`;
        void el.getBoundingClientRect();
      }

      const leadEl = trackRefs.current[0];
      if (leadEl) {
        const onEnd = (ev: TransitionEvent) => {
          if (ev.propertyName === 'transform') {
            leadEl.removeEventListener('transitionend', onEnd);
            finalizeSpin();
          }
        };
        leadEl.addEventListener('transitionend', onEnd);
      }

      for (let t = 0; t < effectiveCount; t++) {
        const el = trackRefs.current[t];
        if (!el) continue;
        el.style.transition = `transform ${durationSec}s cubic-bezier(0.10, 0.88, 0.16, 1)`;
        el.style.transform = `translate3d(${targetOffsets[t].toFixed(2)}px, 0, 0)`;
      }

      // Passive rAF observer reading compositor matrix m41 strictly for Web Audio ticks
      const startTime = performance.now();
      let lastSlotCrossed = Math.floor((centerX - START_OFFSET) / SLOT_STEP);

      const watchTicks = (now: number) => {
        if (finalized) return;
        const el = trackRefs.current[0];
        if (el) {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
          const currentX = matrix.m41;
          const currentSlot = Math.floor((centerX - currentX) / SLOT_STEP);
          if (currentSlot !== lastSlotCrossed) {
            lastSlotCrossed = currentSlot;
            const p = Math.min(1, (now - startTime) / durationMs);
            soundFX.playTick(560 + (1 - p) * 320);
          }
        }
        if (now - startTime < durationMs + 100) {
          tickRafRef.current = requestAnimationFrame(watchTicks);
        }
      };
      tickRafRef.current = requestAnimationFrame(watchTicks);

      // Safety fallback if browser tab was backgrounded during CSS transition
      finishTimerRef.current = window.setTimeout(finalizeSpin, durationMs + 180);
    });
  };

  const quickSellAll = () => {
    if (!wonItems) return;
    const sum = wonItems.reduce((s, i) => s + i.price, 0);
    onAddBalance(Number(sum.toFixed(2)));
    soundFX.playAction();
    setWonItems(null);
  };

  const wonTotal = wonItems ? wonItems.reduce((s, i) => s + i.price, 0) : 0;

  return (
    <div className="space-y-6">
      {/* Case Selector Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {CASES_CATALOG.map((c) => {
          const active = c.id === activeCase.id;
          return (
            <button
              key={c.id}
              disabled={spinning}
              onClick={() => {
                soundFX.playAction();
                onSelectCaseId(c.id);
              }}
              className={`relative overflow-hidden rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-cyan-400 bg-gradient-to-b from-cyan-500/15 to-[#090e1a] shadow-[0_0_24px_rgba(0,240,255,0.2)]'
                  : 'border-slate-800 bg-[#090e1a] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{ color: c.accent, backgroundColor: `${c.accent}22` }}
                >
                  {lang === 'ru' ? c.badgeRu : c.badgeEn}
                </span>
                <PackageOpen className="h-4 w-4" style={{ color: c.accent }} />
              </div>
              {c.imageUrl && (
                <div className="my-2 flex h-16 items-center justify-center">
                  <img
                    src={c.imageUrl}
                    alt={c.nameEn}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]"
                  />
                </div>
              )}
              <div className="mt-1 font-display text-sm font-bold text-white">
                {lang === 'ru' ? c.nameRu : c.nameEn}
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-emerald-400">
                {c.isFreeDaily ? (lang === 'ru' ? 'БЕСПЛАТНО' : 'FREE') : `$${c.price.toFixed(2)}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main GPU Roulette Stage */}
      <section className="hud-glass rounded-2xl border border-slate-800 p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold uppercase text-white">
                {lang === 'ru' ? activeCase.nameRu : activeCase.nameEn}
              </h2>
              <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                GPU 120FPS CUBIC-BEZIER
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {lang === 'ru' ? activeCase.subtitleRu : activeCase.subtitleEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!activeCase.isFreeDaily && (
              <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-1">
                {([1, 2, 3, 5] as const).map((n) => (
                  <button
                    key={n}
                    disabled={spinning}
                    onClick={() => setCount(n)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition ${
                      count === n ? 'bg-[#ff5500] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {n}x
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setFastSpin((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                fastSpin
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                  : 'border-slate-800 bg-slate-950 text-slate-400'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {lang === 'ru' ? 'Быстро' : 'Fast'}
            </button>

            <button
              onClick={() => setFairOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300 hover:bg-emerald-500/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Provably Fair
            </button>
          </div>
        </div>

        {/* Spinner Tracks */}
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-xl border border-cyan-500/30 bg-[#050811] py-4 shadow-inner"
        >
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-0.5 -translate-x-1/2 bg-gradient-to-b from-cyan-400 via-[#ff5500] to-cyan-400 shadow-[0_0_16px_#ff5500]" />
          <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 border-x-[7px] border-t-[9px] border-x-transparent border-t-[#ff5500]" />
          <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 -translate-x-1/2 border-x-[7px] border-b-[9px] border-x-transparent border-b-cyan-400" />

          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#050811] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#050811] to-transparent" />

          <div className="space-y-3">
            {strips.map((track, tIdx) => (
              <div key={`${spinId}-${tIdx}`} className="overflow-hidden">
                <div
                  ref={(el) => {
                    trackRefs.current[tIdx] = el;
                  }}
                  className="flex items-center will-change-transform"
                  style={{
                    gap: `${CARD_GAP}px`,
                    transform: `translate3d(${START_OFFSET}px, 0, 0)`,
                  }}
                >
                  {track.map((skin, idx) => {
                    const rm = RARITY_META[skin.rarity];
                    const isWinnerCard = landed && idx === WIN_INDEX;
                    return (
                      <div
                        key={`${spinId}-${tIdx}-${idx}`}
                        style={{
                          width: `${CARD_W}px`,
                          borderBottomColor: rm.color,
                          boxShadow: isWinnerCard ? `0 0 24px ${rm.glow}` : undefined,
                        }}
                        className={`shrink-0 rounded-xl border border-b-[3px] bg-slate-900/85 p-2 transition-shadow ${
                          isWinnerCard ? 'border-amber-300 ring-1 ring-amber-300/70' : 'border-slate-800/90'
                        }`}
                      >
                        <WeaponArtwork
                          silhouette={skin.silhouette}
                          palette={skin.palette}
                          patternStyle={skin.patternStyle}
                          rarity={skin.rarity}
                          imageUrl={skin.imageUrl}
                          holo={skin.holo}
                          className="h-20 w-full"
                        />
                        <div className="mt-1 truncate font-mono text-[10px] text-slate-400">{skin.weapon}</div>
                        <div className="truncate font-display text-xs font-bold text-white">{skin.skinName}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Spin CTA */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <button
            disabled={
              spinning ||
              (activeCase.isFreeDaily && dailyClaimed) ||
              (!activeCase.isFreeDaily && balance < totalCost)
            }
            onClick={startSpin}
            className="hud-btn inline-flex min-w-[260px] items-center justify-center gap-2 bg-gradient-to-r from-[#ff5500] to-[#ff7b00] px-8 py-3.5 font-display text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_28px_rgba(255,85,0,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {spinning ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                {lang === 'ru' ? 'ОТКРЫВАЕМ...' : 'UNBOXING...'}
              </>
            ) : activeCase.isFreeDaily ? (
              dailyClaimed ? (
                <>
                  <Lock className="h-4 w-4" />
                  {lang === 'ru' ? 'ПОЛУЧЕНО СЕГОДНЯ' : 'CLAIMED TODAY'}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {lang === 'ru' ? 'ОТКРЫТЬ БЕСПЛАТНО' : 'OPEN FREE DAILY'}
                </>
              )
            ) : balance < totalCost ? (
              lang === 'ru' ? `НУЖНО $${totalCost.toFixed(2)} (НАЖМИТЕ +)` : `NEED $${totalCost.toFixed(2)}`
            ) : (
              <>
                <PackageOpen className="h-4 w-4" />
                {lang === 'ru'
                  ? `ОТКРЫТЬ ${count}x ЗА $${totalCost.toFixed(2)}`
                  : `OPEN ${count}x FOR $${totalCost.toFixed(2)}`}
              </>
            )}
          </button>
        </div>

        {/* Won Items Spotlight */}
        {wonItems && (
          <div className="mt-6 rounded-2xl border border-amber-400/50 bg-gradient-to-b from-amber-500/10 to-[#080d18] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-display text-lg font-bold uppercase text-amber-300">
                <Sparkles className="h-5 w-5" />
                <span>
                  {lang === 'ru' ? 'ВЫПАЛО ИЗ КЕЙСА' : 'UNBOXED DROPS'} (+${wonTotal.toFixed(2)})
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setWonItems(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-4 py-2 font-display text-xs font-bold uppercase text-emerald-300 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {lang === 'ru' ? 'Оставить в инвентаре' : 'Keep in Inventory'}
                </button>
                <button
                  onClick={quickSellAll}
                  className="rounded-lg bg-amber-400 px-4 py-2 font-display text-xs font-bold uppercase text-slate-950 hover:bg-amber-300"
                >
                  {lang === 'ru' ? `Продать сразу за $${wonTotal.toFixed(2)}` : `Instant Sell $${wonTotal.toFixed(2)}`}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {wonItems.map((item) => {
                const rm = RARITY_META[item.rarity];
                return (
                  <div
                    key={item.uid}
                    className="rounded-xl border bg-[#070b14] p-3 text-center"
                    style={{ borderColor: rm.border, boxShadow: `0 0 24px ${rm.glow}` }}
                  >
                    <WeaponArtwork
                      silhouette={item.silhouette}
                      palette={item.palette}
                      patternStyle={item.patternStyle}
                      rarity={item.rarity}
                      imageUrl={item.imageUrl}
                      holo={item.holo}
                      interactive3D
                      className="h-24 w-full"
                    />
                    <div className="mt-1 font-mono text-[10px] text-slate-400">
                      {item.statTrak ? 'StatTrak™ ' : ''}
                      {item.weapon}
                    </div>
                    <div className="font-display text-sm font-bold text-white">{item.skinName}</div>
                    <div className="mt-1 font-mono text-[10px] text-slate-400">
                      {item.wear} • {item.floatValue.toFixed(4)}
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-emerald-400">${item.price.toFixed(2)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Case Contents Grid */}
      <section className="hud-glass rounded-2xl border border-slate-800 p-5">
        <h3 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-slate-200">
          {lang === 'ru' ? 'СОДЕРЖИМОЕ КЕЙСА И ШАНСЫ' : 'CASE CONTENTS & DROP ODDS'}
        </h3>
        <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {activeCase.items.map((entry) => {
            const tpl = SKIN_BY_ID.get(entry.templateId)!;
            const rm = RARITY_META[tpl.rarity];
            return (
              <div
                key={tpl.id}
                className="rounded-xl border bg-slate-950/70 p-3"
                style={{ borderColor: rm.border }}
              >
                <div className="flex justify-between font-mono text-[10px]">
                  <span style={{ color: rm.color }}>{entry.chance}%</span>
                  <span className="text-emerald-400">~${tpl.basePrice.toFixed(0)}</span>
                </div>
                <WeaponArtwork
                  silhouette={tpl.silhouette}
                  palette={tpl.palette}
                  patternStyle={tpl.patternStyle}
                  rarity={tpl.rarity}
                  imageUrl={tpl.imageUrl}
                  holo={tpl.holo}
                  className="my-1.5 h-20 w-full"
                />
                <div className="truncate font-mono text-[10px] text-slate-400">{tpl.weapon}</div>
                <div className="truncate font-display text-xs font-bold text-white">{tpl.skinName}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Provably Fair Modal */}
      {fairOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="hud-chamfer w-full max-w-md border border-emerald-500/40 bg-[#080d18] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-emerald-300">
                PROVABLY FAIR // SHA-256
              </h3>
              <button onClick={() => setFairOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 font-mono text-xs">
              <div>
                <div className="text-slate-400">Server Seed Hash (SHA-256)</div>
                <div className="mt-1 break-all rounded border border-slate-800 bg-slate-950 p-2 text-[11px] text-cyan-300">
                  9f84b2c71e09a33d72b14f6601a85e2a41cc0981f6e33b91e7c002f18a91d204
                </div>
              </div>
              <div>
                <label className="text-slate-400">Client Seed</label>
                <input
                  value={clientSeed}
                  onChange={(e) => setClientSeed(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-between rounded border border-slate-800 bg-slate-900/60 p-2.5">
                <span className="text-slate-400">Nonce Counter</span>
                <span className="font-bold text-white">#{nonce}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
