import React, { useState } from 'react';
import {
  Crosshair,
  Users,
  ShoppingBag,
  PackageOpen,
  Backpack,
  Trophy,
  Volume2,
  VolumeX,
  Plus,
  Globe,
  ShieldCheck,
  Database,
  Server,
  Dices,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { EquippedMedal, Language, NavTab, SquadMember } from '../types';
import { EloBadge } from './EloBadge';

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (t: NavTab) => void;
  balance: number;
  onTopUp: () => void;
  lang: Language;
  setLang: (l: Language) => void;
  muted: boolean;
  toggleMute: () => void;
  inventoryCount: number;
  queueStatus: 'idle' | 'searching' | 'ready' | 'veto';
  currentUser: SquadMember;
  onRerollIdentity: () => void;
  onRenameUser: (newName: string) => void;
  equippedMedal: EquippedMedal | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  balance,
  onTopUp,
  lang,
  setLang,
  muted,
  toggleMute,
  inventoryCount,
  queueStatus,
  currentUser,
  onRerollIdentity,
  onRenameUser,
  equippedMedal,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(currentUser.nickname);

  const navItems: Array<{ id: NavTab; labelRu: string; labelEn: string; icon: React.ReactNode; badge?: string }> = [
    {
      id: 'play',
      labelRu: '5v5 Матчи',
      labelEn: '5v5 Play',
      icon: <Crosshair className="h-4 w-4" />,
      badge: queueStatus === 'searching' ? 'LIVE' : undefined,
    },
    { id: 'lfg', labelRu: 'Поиск игроков', labelEn: 'LFG Squads', icon: <Users className="h-4 w-4" /> },
    { id: 'servers', labelRu: 'Серверы', labelEn: 'Servers', icon: <Server className="h-4 w-4" />, badge: 'A2S' },
    { id: 'wiki', labelRu: 'База CS2', labelEn: 'CS2 Wiki', icon: <Database className="h-4 w-4" />, badge: '15K+' },
    { id: 'market', labelRu: 'Маркет', labelEn: 'Marketplace', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'cases', labelRu: 'Кейсы', labelEn: 'Cases', icon: <PackageOpen className="h-4 w-4" /> },
    {
      id: 'inventory',
      labelRu: 'Инвентарь',
      labelEn: 'Inventory',
      icon: <Backpack className="h-4 w-4" />,
      badge: inventoryCount > 0 ? String(inventoryCount) : undefined,
    },
    { id: 'leaderboard', labelRu: 'Топ & Античит', labelEn: 'Top & AC', icon: <Trophy className="h-4 w-4" /> },
  ];

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim()) {
      onRenameUser(nameDraft.trim());
    }
    setProfileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#05070c]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Brand */}
        <button
          onClick={() => setActiveTab('play')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#ff5500]/50 bg-gradient-to-br from-[#ff5500]/20 to-cyan-500/10 shadow-[0_0_20px_rgba(255,85,0,0.25)]">
            <ShieldCheck className="h-5 w-5 text-[#ff5500]" />
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#05070c] bg-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-wider text-white">
                AEGIS <span className="text-[#ff5500]">//</span> CS2
              </span>
              <span className="hidden rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300 sm:inline">
                cs2.idominiqe.com
              </span>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              {lang === 'ru' ? 'Честный 5v5 • Серверы • Маркет • Кейсы' : 'Fair-Play 5v5 • Servers • Market • Cases'}
            </p>
          </div>
        </button>

        {/* Center Navigation */}
        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-1 lg:order-2 lg:w-auto lg:pb-0">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 font-display text-xs font-bold uppercase tracking-wider transition-all ${
                  active
                    ? 'border border-[#ff5500]/60 bg-[#ff5500]/15 text-white shadow-[0_0_16px_rgba(255,85,0,0.2)]'
                    : 'border border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900/70 hover:text-slate-100'
                }`}
              >
                <span className={active ? 'text-[#ff5500]' : 'text-slate-400'}>{item.icon}</span>
                <span>{lang === 'ru' ? item.labelRu : item.labelEn}</span>
                {item.badge && (
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right HUD Controls */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
          {/* Balance */}
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5">
            <span className="font-mono text-xs font-bold text-emerald-300">${balance.toFixed(2)}</span>
            <button
              onClick={onTopUp}
              title={lang === 'ru' ? 'Пополнить баланс +$250' : 'Top up +$250'}
              className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Language toggle */}
          <button
            onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2 py-1.5 font-mono text-xs font-semibold text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
          >
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <span>{lang.toUpperCase()}</span>
          </button>

          {/* Mute toggle */}
          <button
            onClick={toggleMute}
            aria-label="Toggle sound"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-400" />}
          </button>

          {/* Temporary Random Guest Profile Badge + Reroll / Rename */}
          <div className="relative">
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1">
              <EloBadge level={currentUser.level} size="sm" />
              {equippedMedal && (
                <img
                  src={equippedMedal.image}
                  alt={equippedMedal.name}
                  title={equippedMedal.name}
                  className="h-6 w-6 object-contain"
                />
              )}
              <button
                onClick={() => {
                  setNameDraft(currentUser.nickname);
                  setProfileMenuOpen((v) => !v);
                }}
                className="text-left leading-tight transition hover:opacity-80"
                title={lang === 'ru' ? 'Изменить временный ник' : 'Edit temporary nickname'}
              >
                <div className="flex items-center gap-1 font-display text-xs font-bold text-white">
                  <span>{currentUser.nickname}</span>
                  <Pencil className="h-2.5 w-2.5 text-slate-400" />
                </div>
                <div className="font-mono text-[10px] text-[#ff5500]">{currentUser.elo} ELO</div>
              </button>
              <button
                onClick={onRerollIdentity}
                title={lang === 'ru' ? 'Сгенерировать новый временный ник' : 'Generate random guest nickname'}
                className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-cyan-300 transition hover:bg-cyan-500/20"
              >
                <Dices className="h-3.5 w-3.5" />
              </button>
            </div>

            {profileMenuOpen && (
              <form
                onSubmit={handleRenameSubmit}
                className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-cyan-500/40 bg-[#080d18] p-3 shadow-2xl"
              >
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase text-cyan-300">
                  <span>{lang === 'ru' ? 'Временный ник на сессию' : 'Temporary Session Nick'}</span>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    maxLength={22}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-slate-950 hover:bg-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRerollIdentity();
                    setProfileMenuOpen(false);
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 py-1.5 font-mono text-[11px] text-cyan-300 hover:border-cyan-500/40"
                >
                  <Dices className="h-3.5 w-3.5" />
                  {lang === 'ru' ? 'Рандомный ник' : 'Random Nickname'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
