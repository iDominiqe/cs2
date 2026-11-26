import React from 'react';
import { Trophy, ShieldAlert, ShieldCheck, Flame, CheckCircle2 } from 'lucide-react';
import { Language, SquadMember } from '../types';
import { ANTICHEAT_LOGS, LEADERBOARD_PLAYERS } from '../data/seed';
import { EloBadge } from './EloBadge';

interface LeaderboardViewProps {
  lang: Language;
  currentUser: SquadMember;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ lang, currentUser }) => {
  const rows = LEADERBOARD_PLAYERS.map((p) =>
    p.rank === 5
      ? {
          ...p,
          nickname: currentUser.nickname,
          country: currentUser.country,
          elo: currentUser.elo,
          level: currentUser.level,
          kd: currentUser.kd,
          hsPercent: currentUser.hsPercent,
          trustScore: currentUser.trustScore,
          role: currentUser.role,
        }
      : p
  );
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* ELO Leaderboard */}
      <section className="hud-glass rounded-2xl border border-slate-800 p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#ff5500]">SEASON 04 // EU FAIR-PLAY LADDER</span>
            <h2 className="mt-0.5 flex items-center gap-2 font-display text-xl font-bold uppercase text-white">
              <Trophy className="h-5 w-5 text-amber-400" />
              {lang === 'ru' ? 'ТОП ИГРОКОВ 5x5' : 'TOP 5v5 FAIR-PLAY PLAYERS'}
            </h2>
          </div>
          <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
            100% AC VERIFIED
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">{lang === 'ru' ? 'Игрок' : 'Player'}</th>
                <th className="py-2.5 pr-3">LVL / ELO</th>
                <th className="py-2.5 pr-3">WIN%</th>
                <th className="py-2.5 pr-3">K/D</th>
                <th className="py-2.5">TRUST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((p) => (
                <tr
                  key={p.rank}
                  className={p.nickname === currentUser.nickname ? 'bg-[#ff5500]/10' : 'hover:bg-slate-900/50'}
                >
                  <td className="py-3 pr-3 font-display font-bold text-slate-300">#{p.rank}</td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-white">{p.nickname}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {p.country}
                      </span>
                      {p.streak >= 4 && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-amber-400">
                          <Flame className="h-3 w-3" /> {p.streak}W
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">{p.role}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <EloBadge level={p.level} elo={p.elo} size="sm" />
                  </td>
                  <td className="py-3 pr-3 font-mono text-emerald-300">{p.winRate}%</td>
                  <td className="py-3 pr-3 font-mono text-slate-200">{p.kd}</td>
                  <td className="py-3 font-mono">
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" /> {p.trustScore}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Anti-Cheat & ELO Rollback Tribunal */}
      <section className="hud-glass rounded-2xl border border-rose-500/25 p-5 lg:col-span-5">
        <div className="mb-4">
          <span className="font-mono text-xs text-rose-400">AEGIS KERNEL WATCHDOG</span>
          <h2 className="mt-0.5 flex items-center gap-2 font-display text-xl font-bold uppercase text-white">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            {lang === 'ru' ? 'ПУБЛИЧНЫЙ ТРИБУНАЛ БАНОВ' : 'LIVE ANTI-CHEAT TRIBUNAL'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'ru'
              ? 'Каждый выявленный читер или смурф получает перманентный HWID-бан, а потерянный ELO автоматически возвращается честным игрокам.'
              : 'Every caught cheater/smurf receives a permanent HWID ban and lost ELO is automatically refunded.'}
          </p>
        </div>

        <div className="space-y-3">
          {ANTICHEAT_LOGS.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-rose-500/25 bg-[#090d16] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-rose-300 line-through">{log.player}</span>
                <span className="font-mono text-[10px] text-slate-500">{log.timestamp}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-300">
                {lang === 'ru' ? log.reasonRu : log.reasonEn}
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {lang === 'ru'
                    ? `Возвращено +${log.eloRefunded} ELO (${log.affectedMatches} матчей)`
                    : `Refunded +${log.eloRefunded} ELO (${log.affectedMatches} matches)`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
