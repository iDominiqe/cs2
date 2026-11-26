import React, { useState } from 'react';
import { Backpack, Sparkles, Tag, DollarSign, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { InventoryItem, Language } from '../types';
import { RARITY_META, SKINS_CATALOG, wearFromFloat, priceForRoll } from '../data/skins';
import { WeaponArtwork } from './WeaponArtwork';
import { soundFX } from '../utils/sound';

interface InventoryViewProps {
  lang: Language;
  inventory: InventoryItem[];
  onSellInstant: (uid: string) => void;
  onListOnMarket: (item: InventoryItem, price: number) => Promise<void>;
  onReplaceItem: (removeUid: string, wonItem: InventoryItem | null) => void;
  playerNickname: string;
  trustScore: number;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  lang,
  inventory,
  onSellInstant,
  onListOnMarket,
  onReplaceItem,
  playerNickname,
  trustScore,
}) => {
  const [upgradeSourceUid, setUpgradeSourceUid] = useState<string>(inventory[0]?.uid ?? '');
  const [multiplier, setMultiplier] = useState<2 | 5>(2);
  const [upgradeMsg, setUpgradeMsg] = useState<string | null>(null);
  const totalValue = inventory.reduce((s, i) => s + i.price, 0);

  const sourceItem = inventory.find((i) => i.uid === upgradeSourceUid) ?? inventory[0];

  const runUpgrade = () => {
    if (!sourceItem) return;
    const chance = multiplier === 2 ? 0.48 : 0.19;
    const won = Math.random() < chance;
    if (won) {
      const targetMin = sourceItem.price * multiplier * 0.85;
      const candidates = SKINS_CATALOG.filter((s) => s.basePrice >= targetMin);
      const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? SKINS_CATALOG[0];
      const f = Number((0.02 + Math.random() * 0.12).toFixed(4));
      const w = wearFromFloat(f);
      const newItem: InventoryItem = {
        uid: `upg-${Date.now()}`,
        templateId: picked.id,
        weapon: picked.weapon,
        skinName: picked.skinName,
        category: picked.category,
        silhouette: picked.silhouette,
        rarity: picked.rarity,
        palette: picked.palette,
        patternStyle: picked.patternStyle,
        holo: picked.holo,
        imageUrl: picked.imageUrl,
        floatValue: f,
        wear: w,
        patternSeed: Math.floor(1 + Math.random() * 999),
        statTrak: Math.random() < 0.2,
        price: priceForRoll(picked.basePrice, w, false),
        collection: picked.collection,
        acquiredFrom: `Aegis ${multiplier}x Upgrade`,
        createdAt: Date.now(),
      };
      soundFX.playRareDrop(newItem.rarity === 'gold');
      onReplaceItem(sourceItem.uid, newItem);
      setUpgradeSourceUid(newItem.uid);
      setUpgradeMsg(
        lang === 'ru'
          ? `УСПЕХ! Вы улучшили скин до ${newItem.weapon} | ${newItem.skinName} ($${newItem.price.toFixed(2)})`
          : `SUCCESS! Upgraded to ${newItem.weapon} | ${newItem.skinName} ($${newItem.price.toFixed(2)})`
      );
    } else {
      soundFX.playVetoBan();
      onReplaceItem(sourceItem.uid, null);
      setUpgradeMsg(lang === 'ru' ? 'Апгрейд не сработал — попробуйте другой скин.' : 'Upgrade missed — try another skin.');
    }
    setTimeout(() => setUpgradeMsg(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="hud-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 p-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>{playerNickname} • TRUST {trustScore}% • AEGIS ESCROW</span>
          </div>
          <h2 className="mt-1 flex items-center gap-2 font-display text-2xl font-bold uppercase text-white">
            <Backpack className="h-6 w-6 text-[#ff5500]" />
            {lang === 'ru' ? `ИНВЕНТАРЬ (${inventory.length})` : `INVENTORY (${inventory.length})`}
          </h2>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-right">
          <div className="font-mono text-[10px] uppercase text-emerald-300">
            {lang === 'ru' ? 'Общая стоимость' : 'Total Value'}
          </div>
          <div className="font-display text-xl font-bold text-white">${totalValue.toFixed(2)}</div>
        </div>
      </div>

      {/* Tactical Skin Upgrader */}
      {inventory.length > 0 && (
        <section className="hud-glass rounded-2xl border border-cyan-500/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase text-cyan-400">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                {lang === 'ru' ? 'КОНТРАКТ АПГРЕЙДА СКИНОВ' : 'TACTICAL SKIN UPGRADER'}
              </span>
              <h3 className="mt-1 font-display text-lg font-bold text-white">
                {lang === 'ru' ? 'Рискните скином для 2x или 5x апгрейда' : 'Upgrade a skin for 2x or 5x value'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sourceItem?.uid ?? ''}
                onChange={(e) => setUpgradeSourceUid(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              >
                {inventory.map((i) => (
                  <option key={i.uid} value={i.uid}>
                    {i.weapon} | {i.skinName} (${i.price.toFixed(2)})
                  </option>
                ))}
              </select>

              <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-1">
                {([2, 5] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMultiplier(m)}
                    className={`rounded px-2.5 py-1 font-mono text-xs font-bold ${
                      multiplier === m ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    {m}x ({m === 2 ? '48%' : '19%'})
                  </button>
                ))}
              </div>

              <button
                onClick={runUpgrade}
                className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
              >
                <ArrowUpRight className="h-4 w-4" />
                {lang === 'ru' ? 'Апгрейд' : 'Upgrade'}
              </button>
            </div>
          </div>

          {upgradeMsg && (
            <div className="mt-3 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 font-mono text-xs text-cyan-200">
              {upgradeMsg}
            </div>
          )}
        </section>
      )}

      {/* Inventory Grid */}
      {inventory.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 py-16 text-center text-slate-400">
          {lang === 'ru'
            ? 'Инвентарь пуст. Откройте кейсы или купите скины на торговой площадке!'
            : 'Inventory is empty. Open cases or buy skins from the marketplace!'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {inventory.map((item) => {
            const rm = RARITY_META[item.rarity];
            return (
              <div
                key={item.uid}
                className="flex flex-col justify-between rounded-2xl border bg-[#090e1a] p-4"
                style={{ borderColor: rm.border }}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="rounded px-2 py-0.5 font-bold" style={{ color: rm.color, backgroundColor: rm.bg }}>
                      {item.wear} • {item.floatValue.toFixed(4)}
                    </span>
                    {item.statTrak && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-bold text-amber-300">ST™</span>
                    )}
                  </div>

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
                    interactive3D
                    className="my-2 h-28 w-full"
                  />

                  <div className="font-mono text-[11px] text-slate-400">{item.weapon}</div>
                  <div className="font-display text-base font-bold text-white">{item.skinName}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500">{item.acquiredFrom}</div>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-400">{lang === 'ru' ? 'Цена:' : 'Value:'}</span>
                    <span className="font-display text-base font-bold text-emerald-300">${item.price.toFixed(2)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        soundFX.playAction();
                        onSellInstant(item.uid);
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-2 font-display text-[11px] font-bold uppercase text-slate-200 hover:border-amber-400 hover:text-amber-300"
                    >
                      <DollarSign className="h-3.5 w-3.5" />
                      {lang === 'ru' ? 'Продать' : 'Quick Sell'}
                    </button>
                    <button
                      onClick={() => {
                        soundFX.playAction();
                        onListOnMarket(item, item.price);
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 py-2 font-display text-[11px] font-bold uppercase text-emerald-300 hover:bg-emerald-500/30"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {lang === 'ru' ? 'На маркет' : 'List P2P'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
