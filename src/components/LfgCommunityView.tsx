import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  ShieldCheck,
  Mic,
  Search,
  CheckCircle2,
  X,
  UserPlus,
} from 'lucide-react';
import { Language, Lobby5v5, PlayerRole, SquadMember } from '../types';
import { ONLINE_FAIR_PLAYERS } from '../data/seed';
import { EloBadge } from './EloBadge';
import { soundFX } from '../utils/sound';

interface LfgCommunityViewProps {
  lang: Language;
  lobbies: Lobby5v5[];
  onCreateLobby: (lobby: Lobby5v5) => Promise<void>;
  onJoinLobby: (lobbyId: string) => Promise<void>;
  onInviteToSquad: (m: SquadMember) => void;
  joinedLobbyIds: string[];
  currentUser: SquadMember;
}

export const LfgCommunityView: React.FC<LfgCommunityViewProps> = ({
  lang,
  lobbies,
  onCreateLobby,
  onJoinLobby,
  onInviteToSquad,
  joinedLobbyIds,
  currentUser,
}) => {
  const [roleFilter, setRoleFilter] = useState<'ALL' | PlayerRole>('ALL');
  const [minTrust, setMinTrust] = useState(90);
  const [langFilter, setLangFilter] = useState<'ALL' | 'RU' | 'EN' | 'EU Mix'>('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  // Create lobby form
  const [title, setTitle] = useState('5x5 ЧЕСТНАЯ ИГРА // ИЩУ +2 В СТАК');
  const [mode, setMode] = useState<Lobby5v5['mode']>('5v5 Fair-Play');
  const [server, setServer] = useState('Frankfurt 14ms');
  const [lobbyLang, setLobbyLang] = useState<Lobby5v5['lang']>('RU');
  const [rules, setRules] = useState('Только чистые аккаунты, микрофон обязателен, без негатива.');
  const [formMinLevel, setFormMinLevel] = useState(6);
  const [formMinTrust, setFormMinTrust] = useState(95);

  const filteredLobbies = useMemo(() => {
    return lobbies.filter((l) => {
      if (l.minTrust < minTrust && minTrust > 90) return false;
      if (langFilter !== 'ALL' && l.lang !== langFilter) return false;
      if (
        search &&
        !l.title.toLowerCase().includes(search.toLowerCase()) &&
        !l.captain.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [lobbies, minTrust, langFilter, search]);

  const filteredPlayers = useMemo(() => {
    return ONLINE_FAIR_PLAYERS.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (p.trustScore < minTrust) return false;
      if (search && !p.nickname.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [roleFilter, minTrust, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    soundFX.playAction();
    const newLobby: Lobby5v5 = {
      id: `lob-${Date.now()}`,
      title: title.trim() || '5x5 Fair-Play Lobby',
      captain: currentUser.nickname,
      captainElo: currentUser.elo,
      captainLevel: currentUser.level,
      mode,
      server,
      lang: lobbyLang,
      minLevel: formMinLevel,
      minTrust: formMinTrust,
      micRequired: true,
      rules: rules.trim(),
      maps: ['Mirage', 'Inferno', 'Ancient'],
      slotsFilled: 1,
      maxSlots: 5,
      members: [
        {
          nickname: currentUser.nickname,
          level: currentUser.level,
          elo: currentUser.elo,
          role: currentUser.role,
          trustScore: currentUser.trustScore,
        },
      ],
      createdAt: Date.now(),
    };
    await onCreateLobby(newLobby);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="hud-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 p-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>{lang === 'ru' ? 'ТОЛЬКО ВЕРИФИЦИРОВАННЫЕ ИГРОКИ' : 'TRUST-VERIFIED LFG HUB'}</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-white">
            {lang === 'ru' ? 'ПОИСК ЧЕСТНЫХ ИГРОКОВ 5 ПРОТИВ 5' : 'FIND FAIR-PLAY 5v5 PLAYERS & LOBBIES'}
          </h2>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="hud-btn inline-flex items-center gap-2 bg-[#ff5500] px-5 py-3 font-display text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(255,85,0,0.4)] transition hover:bg-[#ff691f]"
        >
          <Plus className="h-4 w-4" />
          {lang === 'ru' ? 'Создать лобби 5x5' : 'Create 5v5 Lobby'}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800/80 bg-[#080c16] p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ru' ? 'Поиск по нику или названию лобби...' : 'Search nickname or lobby...'}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'AWPer', 'Entry', 'IGL', 'Support', 'Lurker'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-2.5 py-1.5 font-mono text-xs transition ${
                roleFilter === r
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {r === 'ALL' ? (lang === 'ru' ? 'Все роли' : 'All Roles') : r}
            </button>
          ))}
        </div>

        <select
          value={minTrust}
          onChange={(e) => setMinTrust(Number(e.target.value))}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-emerald-300 focus:outline-none"
        >
          <option value={90}>Trust 90%+</option>
          <option value={95}>Trust 95%+ Prime</option>
          <option value={98}>Trust 98%+ Elite</option>
        </select>

        <select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as typeof langFilter)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none"
        >
          <option value="ALL">{lang === 'ru' ? 'Все языки' : 'All Langs'}</option>
          <option value="RU">RU</option>
          <option value="EN">EN</option>
          <option value="EU Mix">EU Mix</option>
        </select>
      </div>

      {/* Open 5v5 Lobbies */}
      <div>
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-cyan-300">
          <Users className="h-4 w-4" />
          {lang === 'ru' ? `ОТКРЫТЫЕ ЛОББИ 5x5 (${filteredLobbies.length})` : `OPEN 5v5 LOBBIES (${filteredLobbies.length})`}
        </h3>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredLobbies.map((lob) => {
            const joined = joinedLobbyIds.includes(lob.id);
            const full = lob.slotsFilled >= lob.maxSlots;
            return (
              <div
                key={lob.id}
                className="hud-glass flex flex-col justify-between rounded-2xl border border-slate-800/90 p-5 transition hover:border-cyan-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded border border-[#ff5500]/40 bg-[#ff5500]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ff5500]">
                      {lob.mode}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">{lob.lang}</span>
                      <span>{lob.server}</span>
                    </div>
                  </div>

                  <h4 className="mt-3 font-display text-base font-bold text-white">{lob.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{lob.rules}</p>

                  {/* Badges */}
                  <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                      <ShieldCheck className="h-3 w-3" /> Trust {lob.minTrust}%+
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">LVL {lob.minLevel}+</span>
                    {lob.micRequired && (
                      <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-2 py-0.5 text-cyan-300">
                        <Mic className="h-3 w-3" /> MIC
                      </span>
                    )}
                  </div>

                  {/* Roster slots */}
                  <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3">
                    {lob.members.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <EloBadge level={m.level} size="sm" />
                          <span className="font-semibold text-slate-200">{m.nickname}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          {m.role} • {m.elo}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                  <div className="font-mono text-xs text-slate-300">
                    {lang === 'ru' ? 'Слоты:' : 'Slots:'}{' '}
                    <span className="font-bold text-cyan-300">
                      {lob.slotsFilled}/{lob.maxSlots}
                    </span>
                  </div>

                  <button
                    disabled={joined || full}
                    onClick={() => {
                      soundFX.playAction();
                      onJoinLobby(lob.id);
                    }}
                    className={`rounded-lg px-4 py-2 font-display text-xs font-bold uppercase transition ${
                      joined
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : full
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-[#ff5500] text-white hover:bg-[#ff6d24]'
                    }`}
                  >
                    {joined ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {lang === 'ru' ? 'Вы в лобби' : 'Joined'}
                      </span>
                    ) : full ? (
                      lang === 'ru' ? 'Заполнено' : 'Full'
                    ) : lang === 'ru' ? (
                      'Вступить в лобби'
                    ) : (
                      'Join Lobby'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Individual Fair-Play Players Looking for Squad */}
      <div>
        <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-[#ff5500]">
          {lang === 'ru' ? 'СВОБОДНЫЕ АГЕНТЫ В ПОИСКЕ 5x5' : 'FREE AGENTS LOOKING FOR 5v5'}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlayers.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#090e1a] p-4 transition hover:border-slate-700"
            >
              <div className="flex items-center gap-3">
                <EloBadge level={p.level} elo={p.elo} trustScore={p.trustScore} size="md" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-white">{p.nickname}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {p.country}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {p.role} • {p.kd} K/D • {p.hsPercent}% HS
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  soundFX.playAction();
                  onInviteToSquad(p);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-display text-xs font-bold uppercase text-cyan-300 transition hover:bg-cyan-500/20"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {lang === 'ru' ? 'В пати' : 'Invite'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Create Lobby Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSubmit}
            className="hud-chamfer w-full max-w-lg border border-cyan-500/40 bg-[#090e1a] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-white">
                {lang === 'ru' ? 'СОЗДАТЬ ЛОББИ 5x5' : 'CREATE 5v5 LOBBY'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-mono text-slate-400">
                  {lang === 'ru' ? 'Название лобби' : 'Lobby Title'}
                </label>
                <input
                  required
                  maxLength={70}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Режим' : 'Mode'}
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as Lobby5v5['mode'])}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    <option value="5v5 Fair-Play">5v5 Fair-Play</option>
                    <option value="5v5 Super Match">5v5 Super Match</option>
                    <option value="5v5 Pro Draft">5v5 Pro Draft</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Сервер' : 'Server'}
                  </label>
                  <select
                    value={server}
                    onChange={(e) => setServer(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    <option value="Frankfurt 14ms">Frankfurt 14ms</option>
                    <option value="Warsaw 22ms">Warsaw 22ms</option>
                    <option value="Amsterdam 19ms">Amsterdam 19ms</option>
                    <option value="Stockholm 28ms">Stockholm 28ms</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Язык' : 'Language'}
                  </label>
                  <select
                    value={lobbyLang}
                    onChange={(e) => setLobbyLang(e.target.value as Lobby5v5['lang'])}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    <option value="RU">RU</option>
                    <option value="EN">EN</option>
                    <option value="EU Mix">EU Mix</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-slate-400">Min Level</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formMinLevel}
                    onChange={(e) => setFormMinLevel(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-slate-400">Min Trust %</label>
                  <input
                    type="number"
                    min={80}
                    max={100}
                    value={formMinTrust}
                    onChange={(e) => setFormMinTrust(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-slate-400">
                  {lang === 'ru' ? 'Правила Fair-Play' : 'Fair-Play Rules'}
                </label>
                <textarea
                  rows={2}
                  maxLength={140}
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="hud-btn mt-5 w-full bg-[#ff5500] py-3 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#ff6d24]"
            >
              {lang === 'ru' ? 'Опубликовать лобби 5x5' : 'Publish 5v5 Lobby'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
