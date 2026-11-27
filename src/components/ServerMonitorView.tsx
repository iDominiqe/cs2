import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Server,
  Plus,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  Download,
  ShieldCheck,
  Wifi,
  WifiOff,
  Search,
  Activity,
  ExternalLink,
  X,
  Play,
} from 'lucide-react';
import { Cs2ServerEntry, Language } from '../types';
import { apiCheckServerEdge } from '../utils/api';
import { useAddServerMutation, useServersQuery } from '../hooks/useAegisQueries';
import { soundFX } from '../utils/sound';

interface ServerMonitorViewProps {
  lang: Language;
  currentNickname: string;
}

interface LocalCheckResp {
  addr: string;
  online: boolean;
  pingMs: number | null;
  name?: string;
  map?: string;
  players?: number;
  maxPlayers?: number;
  bots?: number;
  vac?: boolean;
  appId?: number;
  error?: string;
  checkedAt?: number;
}

export const ServerMonitorView: React.FC<ServerMonitorViewProps> = ({ lang, currentNickname }) => {
  const qc = useQueryClient();
  const serversQuery = useServersQuery();
  const addServerMut = useAddServerMutation();

  const servers = serversQuery.data?.servers ?? [];
  const dbSource = serversQuery.data?.source ?? 'local';

  const setServersCache = (updater: (prev: Cs2ServerEntry[]) => Cs2ServerEntry[]) => {
    qc.setQueryData<{ servers: Cs2ServerEntry[]; source: 'd1' | 'local' }>(['servers'], (old) => {
      if (!old) return old;
      return { ...old, servers: updater(old.servers) };
    });
  };
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'ALL' | Cs2ServerEntry['mode']>('ALL');

  // Local client API host checker state
  const [checkerUrl, setCheckerUrl] = useState('http://127.0.0.1:27080');
  const [checkerOnline, setCheckerOnline] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [checkerGuideOpen, setCheckerGuideOpen] = useState(false);

  // Instant Host Checker tester input
  const [probeAddr, setProbeAddr] = useState('46.174.52.18:27204');
  const [probeBusy, setProbeBusy] = useState(false);
  const [probeResult, setProbeResult] = useState<string | null>(null);

  // Add server modal
  const [addOpen, setAddOpen] = useState(false);
  const [newAddr, setNewAddr] = useState('');
  const [newName, setNewName] = useState('');
  const [newMap, setNewMap] = useState('de_mirage');
  const [newMode, setNewMode] = useState<Cs2ServerEntry['mode']>('5v5');
  const [newMaxPlayers, setNewMaxPlayers] = useState(10);
  const [newCountry, setNewCountry] = useState('DE');
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const checkLocalHealth = async (baseUrl = checkerUrl): Promise<boolean> => {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1400);
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/health`, { signal: ctrl.signal });
      clearTimeout(t);
      const ok = res.ok;
      setCheckerOnline(ok);
      return ok;
    } catch {
      setCheckerOnline(false);
      return false;
    }
  };

  const refreshServersStatus = async (list: Cs2ServerEntry[], useLocal: boolean) => {
    if (list.length === 0) return;
    setCheckingAll(true);
    try {
      if (useLocal) {
        const res = await fetch(`${checkerUrl.replace(/\/$/, '')}/check-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ addrs: list.map((s) => s.addr) }),
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.results)) {
          const mapByAddr = new Map<string, LocalCheckResp>(
            data.results.map((r: LocalCheckResp) => [r.addr, r])
          );
          setServersCache((prev) =>
            prev.map((srv) => {
              const hit = mapByAddr.get(srv.addr);
              if (!hit) return srv;
              return {
                ...srv,
                online: hit.online,
                pingMs: hit.pingMs ?? srv.pingMs,
                name: hit.name || srv.name,
                map: hit.map || srv.map,
                players: hit.players ?? srv.players,
                maxPlayers: hit.maxPlayers ?? srv.maxPlayers,
                bots: hit.bots ?? srv.bots,
                vac: hit.vac ?? srv.vac,
                source: 'local-a2s',
                checkedAt: hit.checkedAt || Date.now(),
              };
            })
          );
          return;
        }
      }

      // Edge fallback via /api/servers/check (Valve Steam Master API)
      const checks = await Promise.all(list.slice(0, 12).map((s) => apiCheckServerEdge(s.addr)));
      const byAddr = new Map(checks.map((c) => [c.addr, c]));
      setServersCache((prev) =>
        prev.map((srv) => {
          const hit = byAddr.get(srv.addr);
          if (!hit) return srv;
          return {
            ...srv,
            online: hit.steamVerified ? hit.online : srv.online,
            steamVerified: hit.steamVerified || srv.steamVerified,
            vac: hit.secure ?? srv.vac,
            pingMs: srv.pingMs ?? hit.pingMs ?? null,
            source: hit.steamVerified ? 'steam-cloud' : srv.source,
            checkedAt: hit.checkedAt || Date.now(),
          };
        })
      );
    } catch {
      // Ignore transient check failure
    } finally {
      setCheckingAll(false);
    }
  };

  useEffect(() => {
    checkLocalHealth().then((localOk) => {
      if (localOk && servers.length > 0) {
        refreshServersStatus(servers, true);
      }
    });
  }, [servers.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return servers.filter((s) => {
      if (modeFilter !== 'ALL' && s.mode !== modeFilter) return false;
      if (q && !`${s.name} ${s.addr} ${s.map} ${s.country}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [servers, search, modeFilter]);

  const handleProbeHost = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = probeAddr.trim();
    if (!target) return;
    setProbeBusy(true);
    setProbeResult(null);
    soundFX.playAction();

    const localOk = await checkLocalHealth();
    if (localOk) {
      try {
        const res = await fetch(`${checkerUrl.replace(/\/$/, '')}/check?addr=${encodeURIComponent(target)}`);
        const data: LocalCheckResp = await res.json();
        setProbeResult(
          data.online
            ? `LOCAL UDP A2S // ONLINE (${data.pingMs} ms) — ${data.name} | ${data.map} | ${data.players}/${data.maxPlayers} | VAC: ${data.vac ? 'ON' : 'OFF'}`
            : `LOCAL UDP A2S // ${data.error || 'Offline / Timeout'} (${target})`
        );
        setProbeBusy(false);
        return;
      } catch {}
    }

    const edge = await apiCheckServerEdge(target);
    setProbeResult(
      edge.steamVerified
        ? `STEAM MASTER API // VERIFIED ONLINE (AppID ${edge.appid ?? 730}, gamedir: ${edge.gamedir ?? 'csgo'}, VAC: ${edge.secure ? 'ON' : 'OFF'}, edge RTT ${edge.pingMs ?? '?'} ms)`
        : lang === 'ru'
        ? `STEAM MASTER API // Сервер ${target} не найден в публичном списке Steam (для прямого UDP-пинга запустите локальный Host Checker)`
        : `STEAM MASTER API // ${target} not listed in Steam Master (run Local Host Checker for direct UDP A2S query)`
    );
    setProbeBusy(false);
  };

  const handleAddServer = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const addr = newAddr.trim();
    if (!/^[a-zA-Z0-9.-]+:\d{1,5}$/.test(addr)) {
      setAddError(
        lang === 'ru'
          ? 'Введите адрес в формате IP:PORT (например 46.174.52.18:27204)'
          : 'Enter address as IP:PORT (e.g. 46.174.52.18:27204)'
      );
      return;
    }

    setAdding(true);
    soundFX.playAction();
    const res = await addServerMut.mutateAsync({
      addr,
      name: newName.trim() || `CS2 Server (${addr})`,
      map: newMap.trim() || 'de_mirage',
      mode: newMode,
      maxPlayers: newMaxPlayers,
      country: newCountry.trim() || 'EU',
      addedBy: currentNickname,
    });
    setAdding(false);

    if (!res.ok || !res.server) {
      setAddError(res.error || 'Error');
      return;
    }

    let created = res.server;
    if (checkerOnline) {
      try {
        const r = await fetch(`${checkerUrl.replace(/\/$/, '')}/check?addr=${encodeURIComponent(addr)}`);
        const a2s: LocalCheckResp = await r.json();
        if (a2s.online) {
          created = {
            ...created,
            online: true,
            pingMs: a2s.pingMs,
            name: a2s.name || created.name,
            map: a2s.map || created.map,
            players: a2s.players ?? created.players,
            maxPlayers: a2s.maxPlayers ?? created.maxPlayers,
            vac: a2s.vac ?? created.vac,
            source: 'local-a2s',
          };
          setServersCache((prev) => [created, ...prev.filter((x) => x.addr !== created.addr)]);
        }
      } catch {}
    }

    setAddOpen(false);
    setNewAddr('');
    setNewName('');
  };

  const copyConnect = (id: string, addr: string) => {
    navigator.clipboard?.writeText(`connect ${addr}`);
    soundFX.playAction();
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Local Host Checker Status */}
      <section className="hud-glass rounded-2xl border border-cyan-500/25 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${
                  checkerOnline
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {checkerOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {checkerOnline
                  ? lang === 'ru'
                    ? 'LOCAL HOST CHECKER: ПОДКЛЮЧЕН (UDP A2S)'
                    : 'LOCAL HOST CHECKER: CONNECTED (UDP A2S)'
                  : lang === 'ru'
                  ? 'CLOUD STEAM API РЕЖИМ (ЛОКАЛЬНЫЙ ЧЕКЕР ОФФЛАЙН)'
                  : 'CLOUD STEAM API MODE (LOCAL CHECKER OFFLINE)'}
              </span>
              <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-400">
                DB: {dbSource.toUpperCase()}
              </span>
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
              {lang === 'ru' ? 'МОНИТОРИНГ СЕРВЕРОВ CS2 & HOST CHECKER' : 'CS2 SERVER MONITOR & HOST CHECKER'}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {lang === 'ru'
                ? 'Прямая проверка пинга, карты, онлайна и VAC через локальный UDP A2S_INFO API на вашем ПК или через облачный Steam Master API.'
                : 'Check live ping, map, player count, and VAC via the local UDP A2S_INFO Host Checker on your PC or Cloud Steam Master API.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCheckerGuideOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 font-display text-xs font-bold uppercase text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Terminal className="h-4 w-4" />
              {lang === 'ru' ? 'API Host Checker (Локально)' : 'Local API Host Checker'}
            </button>

            <button
              disabled={checkingAll}
              onClick={async () => {
                soundFX.playAction();
                const ok = await checkLocalHealth();
                await refreshServersStatus(servers, ok);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-200 hover:border-cyan-400"
            >
              <RefreshCw className={`h-4 w-4 ${checkingAll ? 'animate-spin text-cyan-400' : ''}`} />
              {lang === 'ru' ? 'Проверить все' : 'Refresh All'}
            </button>

            <button
              onClick={() => setAddOpen(true)}
              className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-5 py-2.5 font-display text-xs font-bold uppercase text-white shadow-[0_0_20px_rgba(255,85,0,0.35)] hover:bg-[#ff6d24]"
            >
              <Plus className="h-4 w-4" />
              {lang === 'ru' ? 'Добавить сервер' : 'Add Server'}
            </button>
          </div>
        </div>

        {/* Collapsible Local API Host Checker Setup & Quick Probe */}
        {checkerGuideOpen && (
          <div className="mt-5 grid gap-4 rounded-xl border border-cyan-500/30 bg-[#060a14] p-4 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-7">
              <div className="font-display text-sm font-bold uppercase text-cyan-300">
                {lang === 'ru'
                  ? 'Локальный клиентский API Host Checker (Node.js UDP A2S_INFO)'
                  : 'Local Client API Host Checker (Node.js UDP A2S_INFO)'}
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                {lang === 'ru'
                  ? 'Браузеры не умеют отправлять сырые UDP-пакеты напрямую. Запустите наш лёгкий локальный скрипт на Node.js — он поднимет API на 127.0.0.1:27080 с CORS-доступом для cs2.idominiqe.com и будет пинговать CS2-серверы прямо с вашего компьютера!'
                  : 'Browsers cannot send raw UDP packets directly. Run our lightweight local Node.js script on 127.0.0.1:27080 with CORS enabled for cs2.idominiqe.com to query real UDP A2S_INFO from your PC.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <code className="rounded border border-slate-800 bg-slate-950 px-3 py-1.5 text-emerald-300">
                  node aegis-host-checker.mjs
                </code>
                <a
                  href="/aegis-host-checker.mjs"
                  download="aegis-host-checker.mjs"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/30"
                >
                  <Download className="h-3.5 w-3.5" />
                  {lang === 'ru' ? 'Скачать aegis-host-checker.mjs' : 'Download aegis-host-checker.mjs'}
                </a>
              </div>
            </div>

            <div className="space-y-2 lg:col-span-5">
              <label className="block font-mono text-[11px] uppercase text-slate-400">
                {lang === 'ru' ? 'Адрес локального Checker API' : 'Local Checker API URL'}
              </label>
              <div className="flex gap-2">
                <input
                  value={checkerUrl}
                  onChange={(e) => setCheckerUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
                <button
                  onClick={async () => {
                    const ok = await checkLocalHealth(checkerUrl);
                    if (ok) refreshServersStatus(servers, true);
                  }}
                  className="rounded-lg bg-cyan-500 px-3 py-2 font-display text-xs font-bold uppercase text-slate-950 hover:bg-cyan-400"
                >
                  {lang === 'ru' ? 'Подключить' : 'Connect'}
                </button>
              </div>
              <div className="font-mono text-[10px] text-slate-500">
                Endpoints: GET /health • GET /check?addr=IP:PORT • POST /check-batch
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Instant Host Checker Probe + Filters */}
      <div className="grid gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleProbeHost}
          className="hud-glass flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 p-3.5 lg:col-span-6"
        >
          <Activity className="h-4 w-4 shrink-0 text-[#ff5500]" />
          <input
            value={probeAddr}
            onChange={(e) => setProbeAddr(e.target.value)}
            placeholder="IP:PORT (46.174.52.18:27204)"
            className="min-w-[170px] flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
          <button
            disabled={probeBusy}
            type="submit"
            className="rounded-lg bg-cyan-500/20 border border-cyan-400/50 px-4 py-2 font-display text-xs font-bold uppercase text-cyan-200 hover:bg-cyan-500/30"
          >
            {probeBusy ? '...' : lang === 'ru' ? 'Проверить хост' : 'Check Host'}
          </button>
          {probeResult && (
            <div className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 font-mono text-[11px] text-emerald-300">
              {probeResult}
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#080c16] p-3.5 lg:col-span-6">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ru' ? 'Поиск сервера, IP или карты...' : 'Search server, IP or map...'}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['ALL', '5v5', 'Retake', 'DM', 'Surf/KZ', 'Public'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setModeFilter(m)}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
                  modeFilter === m
                    ? 'border-[#ff5500] bg-[#ff5500]/20 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {m === 'ALL' ? (lang === 'ru' ? 'Все' : 'All') : m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Servers Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((srv) => {
          const fillPct = Math.min(100, Math.round((srv.players / Math.max(1, srv.maxPlayers)) * 100));
          const pingColor =
            srv.pingMs === null
              ? 'text-slate-400'
              : srv.pingMs <= 35
              ? 'text-emerald-400'
              : srv.pingMs <= 70
              ? 'text-amber-400'
              : 'text-rose-400';

          return (
            <div
              key={srv.id}
              className="hud-glass flex flex-col justify-between rounded-2xl border border-slate-800/90 p-5 transition hover:border-cyan-500/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        srv.online
                          ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                          : 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                      }`}
                    />
                    <span className={srv.online ? 'font-bold text-emerald-300' : 'font-bold text-rose-400'}>
                      {srv.online ? 'ONLINE' : 'OFFLINE'}
                    </span>
                    <span className="rounded bg-[#ff5500]/20 px-1.5 py-0.5 font-bold text-[#ff5500]">
                      {srv.mode}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">{srv.country}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {srv.vac && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" /> VAC
                      </span>
                    )}
                    <span className={`font-bold ${pingColor}`}>
                      {srv.pingMs !== null ? `${srv.pingMs} ms` : '-- ms'}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-white">{srv.name}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                  <span className="text-cyan-300">{srv.addr}</span>
                  <span>•</span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-200">{srv.map}</span>
                </div>

                {/* Players bar */}
                <div className="mt-4">
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-slate-400">
                      {lang === 'ru' ? 'Игроки:' : 'Players:'}{' '}
                      <span className="font-bold text-white">
                        {srv.players}/{srv.maxPlayers}
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {srv.source === 'local-a2s'
                        ? 'UDP A2S'
                        : srv.steamVerified
                        ? 'STEAM VERIFIED'
                        : `by ${srv.addedBy}`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-[#ff5500]"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                <button
                  onClick={() => copyConnect(srv.id, srv.addr)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 py-2 font-mono text-xs text-slate-200 transition hover:border-cyan-400"
                >
                  {copiedId === srv.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === srv.id ? (lang === 'ru' ? 'Скопировано' : 'Copied') : 'connect'}
                </button>

                <a
                  href={`steam://connect/${srv.addr}`}
                  className="hud-btn inline-flex items-center gap-1.5 bg-[#ff5500] px-4 py-2 font-display text-xs font-bold uppercase text-white hover:bg-[#ff6d24]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {lang === 'ru' ? 'Играть' : 'Join'}
                  <ExternalLink className="h-3 w-3 opacity-80" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Server Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleAddServer}
            className="hud-chamfer w-full max-w-md border border-cyan-500/40 bg-[#080d18] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
                <Server className="h-5 w-5 text-[#ff5500]" />
                {lang === 'ru' ? 'ДОБАВИТЬ СЕРВЕР CS2' : 'ADD CS2 SERVER'}
              </h3>
              <button type="button" onClick={() => setAddOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-mono text-slate-400">IP:PORT *</label>
                <input
                  required
                  value={newAddr}
                  onChange={(e) => setNewAddr(e.target.value)}
                  placeholder="46.174.52.18:27204"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-slate-400">
                  {lang === 'ru' ? 'Название сервера' : 'Server Name'}
                </label>
                <input
                  required
                  maxLength={70}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="AEGIS // MY 5v5 SCRIM SERVER"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Режим' : 'Mode'}
                  </label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value as Cs2ServerEntry['mode'])}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    <option value="5v5">5v5</option>
                    <option value="Retake">Retake</option>
                    <option value="DM">DM</option>
                    <option value="Surf/KZ">Surf/KZ</option>
                    <option value="Public">Public</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Карта' : 'Map'}
                  </label>
                  <input
                    value={newMap}
                    onChange={(e) => setNewMap(e.target.value)}
                    placeholder="de_mirage"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Макс. слотов' : 'Max Slots'}
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={64}
                    value={newMaxPlayers}
                    onChange={(e) => setNewMaxPlayers(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-slate-400">
                    {lang === 'ru' ? 'Страна (ISO)' : 'Country'}
                  </label>
                  <input
                    maxLength={4}
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    placeholder="DE"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-white uppercase"
                  />
                </div>
              </div>

              {addError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 font-mono text-rose-300">
                  {addError}
                </div>
              )}
            </div>

            <button
              disabled={adding}
              type="submit"
              className="hud-btn mt-5 w-full bg-[#ff5500] py-3 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#ff6d24] disabled:opacity-50"
            >
              {adding
                ? lang === 'ru'
                  ? 'Проверка через Steam API...'
                  : 'Verifying via Steam API...'
                : lang === 'ru'
                ? 'Сохранить и проверить сервер'
                : 'Save & Verify Server'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
