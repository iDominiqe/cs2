import React from 'react';
import { Shield, Radio, Cpu, Wifi } from 'lucide-react';
import { Language, LiveDrop } from '../types';
import { RARITY_META, resolveSkinImageUrl } from '../data/skins';
import { WsStatus } from '../store/useAegisStore';

interface LiveDropsTickerProps {
  drops: LiveDrop[];
  latestDropId: string | null;
  wsStatus: WsStatus;
  wsPingMs: number | null;
  onlinePeers: number;
  lang: Language;
  onSelectCase: (caseId: string) => void;
}

export const LiveDropsTicker: React.FC<LiveDropsTickerProps> = ({
  drops,
  latestDropId,
  wsStatus,
  wsPingMs,
  onlinePeers,
  lang,
  onSelectCase,
}) => {
  const items = [...drops, ...drops];

  return (
    <div className="border-b border-cyan-500/15 bg-[#04060b]/95 text-xs">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-3 py-1.5">
        {/* Live WebSocket + Telemetry Pill */}
        <div className="hidden shrink-0 items-center gap-2.5 border-r border-slate-800 pr-3 sm:flex">
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
              wsStatus === 'connected'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Wifi className="h-3 w-3" />
            {wsStatus === 'connected'
              ? `WS LIVE${wsPingMs !== null ? ` • ${wsPingMs}ms` : ''}`
              : wsStatus === 'reconnecting'
              ? 'WS RECONNECT'
              : 'WS CONNECT'}
          </span>

          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            {1427 + onlinePeers} {lang === 'ru' ? 'ОНЛАЙН' : 'ONLINE'}
          </span>
          <span className="hidden items-center gap-1 font-mono text-[11px] text-cyan-400 xl:inline-flex">
            <Shield className="h-3 w-3" />
            AEGIS AC v4.2
          </span>
          <span className="hidden items-center gap-1 font-mono text-[11px] text-slate-400 2xl:inline-flex">
            <Cpu className="h-3 w-3 text-[#ff5500]" />
            128-SUBTICK
          </span>
        </div>

        {/* Live Drop Label */}
        <div className="flex shrink-0 items-center gap-1.5 font-display text-[11px] font-bold tracking-wider text-amber-400">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          <span>{lang === 'ru' ? 'LIVE ДРОП' : 'LIVE DROPS'}</span>
        </div>

        {/* Marquee */}
        <div className="relative flex-1 overflow-hidden">
          <div className="flex w-max animate-marquee items-center gap-2 hover:[animation-play-state:paused]">
            {items.map((d, idx) => {
              const r = RARITY_META[d.rarity];
              const imgUrl = resolveSkinImageUrl({
                imageUrl: d.imageUrl,
                weapon: d.weapon,
                skinName: d.skinName,
              });
              const isFresh = d.id === latestDropId && idx < drops.length;
              return (
                <button
                  key={`${d.id}-${idx}`}
                  onClick={() => onSelectCase(d.caseId)}
                  className={`group flex shrink-0 items-center gap-2 rounded border px-2.5 py-1 transition hover:border-cyan-400/50 hover:bg-slate-800/80 ${
                    isFresh
                      ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                      : 'border-slate-800/90 bg-slate-900/70'
                  }`}
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt=""
                      className="h-5 w-7 object-contain"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: r.color, boxShadow: `0 0 8px ${r.color}` }}
                    />
                  )}
                  <span className="font-mono text-[11px] font-semibold text-slate-300">{d.player}</span>
                  <span className="text-[11px] text-slate-500">→</span>
                  <span className="font-display text-[11px] font-bold" style={{ color: r.color }}>
                    {d.statTrak ? 'ST™ ' : ''}
                    {d.weapon} | {d.skinName}
                  </span>
                  <span className="font-mono text-[10px] text-emerald-400">${d.price.toFixed(0)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
