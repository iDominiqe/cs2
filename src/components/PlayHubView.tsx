import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Radio,
  UserPlus,
  X,
  Server,
  Lock,
  CheckCircle2,
  Ban,
  Copy,
  Check,
  Crosshair,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { Language, NavTab, SquadMember } from '../types';
import { CS2_MAPS, ONLINE_FAIR_PLAYERS } from '../data/seed';
import { EloBadge } from './EloBadge';
import { soundFX } from '../utils/sound';

interface PlayHubViewProps {
  lang: Language;
  squad: SquadMember[];
  onInviteMember: (m: SquadMember) => void;
  onRemoveMember: (id: string) => void;
  queueStatus: 'idle' | 'searching' | 'ready' | 'veto';
  setQueueStatus: (s: 'idle' | 'searching' | 'ready' | 'veto') => void;
  onNavigate: (t: NavTab) => void;
}

const SERVERS = [
  { id: 'fra', name: 'Frankfurt', ping: 14, tick: '128-Subtick' },
  { id: 'waw', name: 'Warsaw', ping: 22, tick: '128-Subtick' },
  { id: 'ams', name: 'Amsterdam', ping: 19, tick: '128-Subtick' },
  { id: 'sto', name: 'Stockholm', ping: 28, tick: '128-Subtick' },
];

export const PlayHubView: React.FC<PlayHubViewProps> = ({
  lang,
  squad,
  onInviteMember,
  onRemoveMember,
  queueStatus,
  setQueueStatus,
  onNavigate,
}) => {
  const [mode, setMode] = useState<'5v5 Fair-Play Ranked' | '5v5 Super Match (98%+ Trust)' | '5v5 Captain Pro Draft'>(
    '5v5 Fair-Play Ranked'
  );
  const [server, setServer] = useState('fra');
  const [hwidLock, setHwidLock] = useState(true);
  const [searchSec, setSearchSec] = useState(0);
  const [readyAccepted, setReadyAccepted] = useState(false);
  const [acceptedCount, setAcceptedCount] = useState(7);
  const [bannedMaps, setBannedMaps] = useState<string[]>([]);
  const [copiedIp, setCopiedIp] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const avgElo = useMemo(
    () => Math.round(squad.reduce((s, m) => s + m.elo, 0) / Math.max(1, squad.length)),
    [squad]
  );

  // Queue timer -> Match Ready after 4s
  useEffect(() => {
    if (queueStatus !== 'searching') {
      setSearchSec(0);
      return;
    }
    const timer = setInterval(() => {
      setSearchSec((s) => {
        if (s >= 3) {
          clearInterval(timer);
          soundFX.playMatchFound();
          setAcceptedCount(7);
          setReadyAccepted(false);
          setQueueStatus('ready');
          return 4;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [queueStatus, setQueueStatus]);

  // Simulate remaining players accepting once user clicks Accept
  useEffect(() => {
    if (queueStatus !== 'ready' || !readyAccepted) return;
    const t = setInterval(() => {
      setAcceptedCount((c) => {
        if (c >= 9) {
          clearInterval(t);
          setBannedMaps([]);
          setQueueStatus('veto');
          return 10;
        }
        soundFX.playTick(880);
        return c + 1;
      });
    }, 450);
    return () => clearInterval(t);
  }, [queueStatus, readyAccepted, setQueueStatus]);

  const remainingMaps = CS2_MAPS.filter((m) => !bannedMaps.includes(m.id));
  const pickedMap = remainingMaps.length === 1 ? remainingMaps[0] : null;

  const handleBanMap = (mapId: string) => {
    if (remainingMaps.length <= 1 || bannedMaps.includes(mapId)) return;
    soundFX.playVetoBan();
    const nextBanned = [...bannedMaps, mapId];
    setBannedMaps(nextBanned);

    // Opponent captain auto-bans after 550ms if > 1 map remains
    const leftAfterUser = CS2_MAPS.filter((m) => !nextBanned.includes(m.id));
    if (leftAfterUser.length > 1) {
      setTimeout(() => {
        const oppPick = leftAfterUser[Math.floor(Math.random() * leftAfterUser.length)];
        soundFX.playVetoBan();
        setBannedMaps((prev) => (prev.includes(oppPick.id) || CS2_MAPS.length - prev.length <= 1 ? prev : [...prev, oppPick.id]));
      }, 500);
    }
  };

  const copyConnect = () => {
    navigator.clipboard?.writeText('connect play.cs2.idominiqe.com:27015; password aegis');
    setCopiedIp(true);
    soundFX.playAction();
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const availableToInvite = ONLINE_FAIR_PLAYERS.filter((p) => !squad.some((s) => s.id === p.id));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#0b1222] via-[#070b14] to-[#120b09] p-6 shadow-2xl md:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#ff5500]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === 'ru' ? 'AEGIS KERNEL AC + HWID ПРОВЕРКА' : 'AEGIS KERNEL AC + HWID LOCK'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-300">
                <Wifi className="h-3.5 w-3.5" />
                128-SUBTICK EU SERVERS
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              {lang === 'ru' ? (
                <>
                  ЧЕСТНЫЙ <span className="text-[#ff5500]">5 ПРОТИВ 5</span> В CS2 БЕЗ ЧИТЕРОВ И СМУРФОВ
                </>
              ) : (
                <>
                  FAIR-PLAY <span className="text-[#ff5500]">5v5 CS2</span> WITH ZERO CHEATERS & SMURFS
                </>
              )}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {lang === 'ru'
                ? 'Платформа нового поколения на базе cs2.idominiqe.com: собирайте проверенный отряд по Trust Score, играйте 5x5 на серверах с античитом уровня ядра, торгуйте скинами на P2P-маркете и открывайте Provably Fair кейсы.'
                : 'Next-gen competitive CS2 platform at cs2.idominiqe.com: build Trust-verified 5v5 squads, play on kernel-protected servers, trade skins P2P, and unbox Provably Fair cases.'}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => onNavigate('lfg')}
                className="hud-btn border border-cyan-400/50 bg-cyan-500/15 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/25"
              >
                {lang === 'ru' ? 'Найти тиммейтов 5x5' : 'Find 5v5 Teammates'}
              </button>
              <button
                onClick={() => onNavigate('cases')}
                className="hud-btn border border-amber-400/50 bg-amber-500/15 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25"
              >
                {lang === 'ru' ? 'Открыть кейсы' : 'Open Cases'}
              </button>
              <button
                onClick={() => onNavigate('market')}
                className="hud-btn border border-slate-700 bg-slate-900/80 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-slate-500"
              >
                {lang === 'ru' ? 'Торговая площадка' : 'Skin Marketplace'}
              </button>
              <button
                onClick={() => onNavigate('servers')}
                className="hud-btn border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-emerald-200 transition hover:bg-emerald-500/20"
              >
                {lang === 'ru' ? 'Мониторинг серверов' : 'Server Monitor'}
              </button>
              <button
                onClick={() => onNavigate('wiki')}
                className="hud-btn border border-cyan-500/40 bg-slate-900/80 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:border-cyan-400"
              >
                {lang === 'ru' ? 'База CS2 (15K+)' : 'CS2 Wiki (15K+)'}
              </button>
            </div>
          </div>

          {/* Right Live Fair-Play Telemetry Card */}
          <div className="hud-chamfer border border-slate-800 bg-[#070b13]/90 p-5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="font-display text-xs font-bold uppercase tracking-widest text-cyan-400">
                {lang === 'ru' ? 'ТЕЛЕМЕТРИЯ ПЛАТФОРМЫ' : 'PLATFORM TELEMETRY'}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                ONLINE
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  {lang === 'ru' ? 'АКТИВНЫХ МАТЧЕЙ 5x5' : 'ACTIVE 5v5 MATCHES'}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-white">342</div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  {lang === 'ru' ? 'БАНЫ ЧИТЕРОВ (24Ч)' : 'CHEATERS BANNED (24H)'}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-rose-400">29</div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  {lang === 'ru' ? 'СРЕДНЕЕ ВРЕМЯ ПОИСКА' : 'AVG QUEUE TIME'}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-cyan-300">0:24</div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  {lang === 'ru' ? 'ВОЗВРАТ ELO ЗА ЧИТЕРОВ' : 'ELO REFUND RATE'}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-emerald-400">100%</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 5v5 Squad & Queue Command Center */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 5-Slot Squad Builder */}
        <div className="hud-glass rounded-2xl border border-slate-800/90 p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-white">
                {lang === 'ru' ? 'ВАШ ОТРЯД 5x5' : 'YOUR 5v5 SQUAD'} ({squad.length}/5)
              </h2>
              <p className="font-mono text-xs text-slate-400">
                {lang === 'ru'
                  ? `Средний рейтинг пати: ${avgElo} ELO • Все слоты проверены AEGIS AC`
                  : `Party avg rating: ${avgElo} ELO • All slots AEGIS AC verified`}
              </p>
            </div>
            {squad.length < 5 && (
              <button
                onClick={() => setInviteOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-display text-xs font-bold uppercase text-cyan-300 transition hover:bg-cyan-500/20"
              >
                <UserPlus className="h-4 w-4" />
                {lang === 'ru' ? 'Пригласить игрока' : 'Invite Player'}
              </button>
            )}
          </div>

          {/* Quick Invite Drawer */}
          {inviteOpen && squad.length < 5 && (
            <div className="mb-4 rounded-xl border border-cyan-500/30 bg-[#080d18] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-cyan-300">
                  {lang === 'ru' ? 'ИГРОКИ ОНЛАЙН (96%+ TRUST SCORE):' : 'ONLINE FAIR-PLAY AGENTS (96%+ TRUST):'}
                </span>
                <button onClick={() => setInviteOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {availableToInvite.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <EloBadge level={p.level} size="sm" />
                      <div>
                        <div className="font-display text-xs font-bold text-white">
                          {p.nickname} <span className="text-[10px] text-cyan-400">[{p.role}]</span>
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {p.elo} ELO • {p.trustScore}% Trust • {p.kd} K/D
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        soundFX.playAction();
                        onInviteMember(p);
                      }}
                      className="rounded bg-[#ff5500] px-2.5 py-1 font-display text-[11px] font-bold uppercase text-white transition hover:bg-[#ff6a1a]"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5 Slots Grid */}
          <div className="grid gap-3 sm:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => {
              const member = squad[i];
              if (!member) {
                return (
                  <button
                    key={`empty-${i}`}
                    onClick={() => setInviteOpen(true)}
                    className="flex min-h-[170px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700/80 bg-slate-900/30 p-3 text-slate-500 transition hover:border-cyan-400/50 hover:bg-cyan-500/5 hover:text-cyan-300"
                  >
                    <UserPlus className="h-6 w-6" />
                    <span className="font-display text-xs font-bold uppercase">
                      {lang === 'ru' ? 'Пустой слот' : 'Open Slot'}
                    </span>
                    <span className="font-mono text-[10px]">
                      {lang === 'ru' ? 'Нажмите для инвайта' : 'Click to invite'}
                    </span>
                  </button>
                );
              }

              return (
                <div
                  key={member.id}
                  className={`relative flex min-h-[170px] flex-col justify-between rounded-xl border p-3.5 ${
                    member.isSelf
                      ? 'border-[#ff5500]/60 bg-gradient-to-b from-[#ff5500]/15 to-slate-900/90'
                      : 'border-slate-700/80 bg-slate-900/75'
                  }`}
                >
                  {!member.isSelf && (
                    <button
                      onClick={() => onRemoveMember(member.id)}
                      title="Remove"
                      className="absolute right-2 top-2 rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <div className="flex flex-col items-center text-center">
                    <EloBadge level={member.level} size="md" />
                    <div className="mt-2 font-display text-sm font-bold text-white">{member.nickname}</div>
                    <span className="mt-0.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                      {member.role} • {member.country}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-slate-800/90 pt-2 font-mono text-[10px]">
                    <div className="flex justify-between text-slate-300">
                      <span>ELO</span>
                      <span className="font-bold text-[#ff5500]">{member.elo}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Trust</span>
                      <span className="font-bold text-emerald-400">{member.trustScore}%</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 pt-0.5 text-emerald-400">
                      <ShieldCheck className="h-3 w-3" />
                      <span>AC READY</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Matchmaking Queue Control */}
        <div className="hud-glass flex flex-col justify-between rounded-2xl border border-slate-800/90 p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold uppercase tracking-wider text-white">
                {lang === 'ru' ? 'НАСТРОЙКИ МАТЧА' : 'QUEUE SETTINGS'}
              </h3>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                PRIME VERIFIED
              </span>
            </div>

            {/* Mode */}
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase text-slate-400">
                {lang === 'ru' ? 'Режим игры' : 'Match Mode'}
              </label>
              <div className="space-y-1.5">
                {(['5v5 Fair-Play Ranked', '5v5 Super Match (98%+ Trust)', '5v5 Captain Pro Draft'] as const).map(
                  (m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                        mode === m
                          ? 'border-[#ff5500] bg-[#ff5500]/15 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>{m}</span>
                      {mode === m && <CheckCircle2 className="h-4 w-4 text-[#ff5500]" />}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Server */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase text-slate-400">
                <Server className="h-3.5 w-3.5 text-cyan-400" />
                {lang === 'ru' ? 'Локация сервера' : 'Server Region'}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SERVERS.map((sv) => (
                  <button
                    key={sv.id}
                    onClick={() => setServer(sv.id)}
                    className={`rounded-lg border px-2.5 py-2 text-left transition ${
                      server === sv.id
                        ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="font-display text-xs font-bold">{sv.name}</div>
                    <div className="font-mono text-[10px] text-emerald-400">{sv.ping} ms</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Anti-Smurf Lock */}
            <button
              onClick={() => setHwidLock((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2.5 text-xs"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-200">
                <Lock className="h-4 w-4 text-emerald-400" />
                {lang === 'ru' ? 'Фильтр против смурфов (HWID)' : 'Anti-Smurf Hardware Filter'}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                  hwidLock ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {hwidLock ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Action CTA */}
          <div className="mt-5">
            {queueStatus === 'idle' && (
              <button
                onClick={() => {
                  soundFX.playAction();
                  setQueueStatus('searching');
                }}
                className="hud-btn flex w-full items-center justify-center gap-2 bg-gradient-to-r from-[#ff5500] to-[#ff7b00] py-3.5 font-display text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_28px_rgba(255,85,0,0.45)] transition hover:brightness-110"
              >
                <Crosshair className="h-5 w-5" />
                {lang === 'ru' ? 'НАЧАТЬ ПОИСК 5x5' : 'FIND 5v5 MATCH'}
              </button>
            )}

            {queueStatus === 'searching' && (
              <div className="space-y-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3.5 text-center">
                <div className="flex items-center justify-center gap-2 font-display text-sm font-bold uppercase text-cyan-300">
                  <Radio className="h-4 w-4 animate-spin" />
                  {lang === 'ru' ? 'ПОИСК ЧЕСТНЫХ ИГРОКОВ...' : 'SEARCHING FAIR PLAYERS...'}
                </div>
                <div className="font-mono text-lg font-bold text-white">00:0{searchSec}</div>
                <button
                  onClick={() => setQueueStatus('idle')}
                  className="w-full rounded-lg border border-rose-500/40 bg-rose-500/15 py-1.5 font-display text-xs font-bold uppercase text-rose-300 hover:bg-rose-500/25"
                >
                  {lang === 'ru' ? 'Отменить поиск' : 'Cancel Queue'}
                </button>
              </div>
            )}

            {(queueStatus === 'ready' || queueStatus === 'veto') && (
              <button
                onClick={() => setQueueStatus('idle')}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 font-display text-xs font-bold uppercase text-slate-300 hover:border-slate-500"
              >
                {lang === 'ru' ? 'Сбросить комнату матча' : 'Leave Match Room'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Match Ready Modal */}
      {queueStatus === 'ready' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="hud-chamfer w-full max-w-md border border-[#ff5500]/70 bg-[#080d18] p-6 text-center shadow-[0_0_50px_rgba(255,85,0,0.35)]">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#ff5500]/60 bg-[#ff5500]/15">
              <Sparkles className="h-7 w-7 animate-pulse text-[#ff5500]" />
            </div>
            <h3 className="font-display text-2xl font-bold uppercase tracking-wider text-white">
              {lang === 'ru' ? 'МАТЧ НАЙДЕН!' : 'MATCH FOUND!'}
            </h3>
            <p className="mt-1 font-mono text-xs text-cyan-300">
              {mode} • {SERVERS.find((s) => s.id === server)?.name} • 128-Subtick
            </p>

            {/* 10 Player Slots Accept Indicators */}
            <div className="my-5 flex justify-center gap-1.5">
              {Array.from({ length: 10 }).map((_, idx) => {
                const ok = idx < acceptedCount;
                return (
                  <div
                    key={idx}
                    className={`h-8 w-5 rounded border transition-all ${
                      ok
                        ? 'border-emerald-400 bg-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  />
                );
              })}
            </div>
            <div className="mb-5 font-mono text-xs text-slate-400">
              {acceptedCount}/10 {lang === 'ru' ? 'игроков подтвердили готовность' : 'players ready'}
            </div>

            {!readyAccepted ? (
              <button
                onClick={() => {
                  soundFX.playAction();
                  setReadyAccepted(true);
                  setAcceptedCount((c) => c + 1);
                }}
                className="hud-btn w-full bg-gradient-to-r from-emerald-500 to-teal-400 py-3.5 font-display text-base font-bold uppercase tracking-widest text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.5)] transition hover:brightness-110"
              >
                {lang === 'ru' ? 'ПРИНЯТЬ МАТЧ' : 'ACCEPT MATCH'}
              </button>
            ) : (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 py-3 font-display text-sm font-bold uppercase text-emerald-300">
                {lang === 'ru' ? 'Ожидание остальных игроков...' : 'Waiting for remaining players...'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Captain Map Veto Room */}
      {queueStatus === 'veto' && (
        <section className="hud-glass rounded-2xl border border-cyan-500/40 p-6 shadow-[0_0_35px_rgba(0,240,255,0.12)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase text-cyan-400">
                {lang === 'ru' ? 'КОМНАТА МАТЧА #AG-9421 • 5 ПРОТИВ 5' : 'MATCH ROOM #AG-9421 • 5v5'}
              </span>
              <h3 className="font-display text-xl font-bold uppercase text-white">
                {pickedMap
                  ? `${lang === 'ru' ? 'ВЫБРАНА КАРТА' : 'SELECTED MAP'}: ${pickedMap.name.toUpperCase()}`
                  : lang === 'ru'
                  ? 'ПИК / БАН КАРТ КАПИТАНАМИ (НАЖМИТЕ ДЛЯ БАНА)'
                  : 'CAPTAIN MAP VETO (CLICK TO BAN)'}
              </h3>
            </div>
            <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2 font-mono text-xs">
              <div>
                <span className="text-cyan-400">TEAM ALPHA:</span>{' '}
                <span className="font-bold text-white">{avgElo} ELO</span>
              </div>
              <span className="text-slate-600">VS</span>
              <div>
                <span className="text-[#ff5500]">TEAM OMEGA:</span>{' '}
                <span className="font-bold text-white">{avgElo + 14} ELO</span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {CS2_MAPS.map((map) => {
              const isBanned = bannedMaps.includes(map.id);
              const isPicked = pickedMap?.id === map.id;
              return (
                <button
                  key={map.id}
                  disabled={isBanned || Boolean(pickedMap)}
                  onClick={() => handleBanMap(map.id)}
                  className={`relative overflow-hidden rounded-xl border p-3 text-left transition-all ${
                    isPicked
                      ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_24px_rgba(16,185,129,0.4)]'
                      : isBanned
                      ? 'border-slate-800/70 bg-slate-950/80 opacity-40'
                      : 'border-slate-700 bg-slate-900/80 hover:border-rose-500/70 hover:bg-rose-500/10'
                  }`}
                >
                  <div
                    className="mb-2 h-1.5 w-full rounded-full"
                    style={{ backgroundColor: isBanned ? '#334155' : map.accent }}
                  />
                  <div className="font-display text-sm font-bold text-white">{map.name}</div>
                  <div className="font-mono text-[10px] text-slate-400">{map.code}</div>
                  <div className="mt-2 font-mono text-[10px] font-bold">
                    {isPicked ? (
                      <span className="text-emerald-300">LOCKED</span>
                    ) : isBanned ? (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        <Ban className="h-3 w-3" /> BANNED
                      </span>
                    ) : (
                      <span className="text-slate-400">{lang === 'ru' ? 'Нажмите: БАН' : 'Click to BAN'}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {pickedMap && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div>
                <div className="font-display text-sm font-bold uppercase text-emerald-300">
                  {lang === 'ru'
                    ? 'СЕРВЕР ГОТОВ! ANTI-CHEAT HEARTBEAT АКТИВЕН'
                    : 'SERVER READY! ANTI-CHEAT HEARTBEAT ACTIVE'}
                </div>
                <code className="mt-1 block font-mono text-xs text-white">
                  connect play.cs2.idominiqe.com:27015; password aegis
                </code>
              </div>
              <button
                onClick={copyConnect}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 font-display text-xs font-bold uppercase text-slate-950 transition hover:bg-emerald-400"
              >
                {copiedIp ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedIp ? (lang === 'ru' ? 'Скопировано' : 'Copied') : lang === 'ru' ? 'Скопировать IP' : 'Copy IP'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
