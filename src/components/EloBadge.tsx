import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface EloBadgeProps {
  level: number;
  elo?: number;
  trustScore?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const EloBadge: React.FC<EloBadgeProps> = ({ level, elo, trustScore, size = 'md' }) => {
  const clamped = Math.max(1, Math.min(10, level));

  const levelColor =
    clamped >= 10
      ? '#ff3b30'
      : clamped >= 8
      ? '#ff5500'
      : clamped >= 5
      ? '#f59e0b'
      : '#10b981';

  const dim = size === 'sm' ? 28 : size === 'lg' ? 48 : 36;
  const textSize = size === 'sm' ? 'text-[11px]' : size === 'lg' ? 'text-lg' : 'text-sm';
  const dashOffset = 100 - clamped * 10;

  return (
    <div className="inline-flex items-center gap-2">
      <div className="relative inline-flex items-center justify-center" style={{ width: dim, height: dim }}>
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="15" fill="#090e1a" stroke="#1e293b" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke={levelColor}
            strokeWidth="3"
            strokeDasharray="100"
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
        <span
          className={`absolute font-display font-bold leading-none ${textSize}`}
          style={{ color: levelColor }}
        >
          {clamped}
        </span>
      </div>

      {(elo !== undefined || trustScore !== undefined) && (
        <div className="flex flex-col leading-tight">
          {elo !== undefined && (
            <span className="font-mono text-xs font-semibold text-slate-100">{elo} ELO</span>
          )}
          {trustScore !== undefined && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
              <ShieldCheck className="h-3 w-3" />
              {trustScore}% TRUST
            </span>
          )}
        </div>
      )}
    </div>
  );
};
