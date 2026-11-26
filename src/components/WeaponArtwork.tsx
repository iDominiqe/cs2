import React, { useEffect, useId, useState } from 'react';
import { Rarity, SkinTemplate, WeaponSilhouette } from '../types';
import { RARITY_META, resolveSkinImageUrl } from '../data/skins';

interface WeaponArtworkProps {
  silhouette: WeaponSilhouette;
  palette: [string, string, string];
  patternStyle: SkinTemplate['patternStyle'];
  rarity: Rarity;
  imageUrl?: string;
  templateId?: string;
  weaponName?: string;
  skinName?: string;
  holo?: boolean;
  interactive3D?: boolean;
  className?: string;
}

export const WeaponArtwork: React.FC<WeaponArtworkProps> = ({
  silhouette,
  palette,
  patternStyle,
  rarity,
  imageUrl,
  templateId,
  weaponName,
  skinName,
  holo = false,
  interactive3D = false,
  className = 'w-full h-36',
}) => {
  const rawId = useId().replace(/:/g, '');
  const gradId = `g-${rawId}`;
  const patId = `p-${rawId}`;
  const glowId = `gl-${rawId}`;
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgError, setImgError] = useState(false);

  const resolvedUrl = resolveSkinImageUrl({
    imageUrl,
    templateId,
    weapon: weaponName,
    skinName,
  });

  useEffect(() => {
    setImgError(false);
  }, [resolvedUrl]);

  const rarityMeta = RARITY_META[rarity];

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive3D) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 18, ry: nx * 24 });
  };

  const resetTilt = () => {
    if (interactive3D) setTilt({ rx: 0, ry: 0 });
  };

  const renderShape = () => {
    switch (silhouette) {
      case 'karambit':
        return (
          <g>
            <path
              d="M78 44 C112 22, 165 24, 198 54 C172 52, 134 55, 102 74 L84 62 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <path d="M108 43 C136 33, 166 36, 188 50" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
            <path
              d="M84 62 L102 74 C92 92, 76 102, 58 106 L44 92 C58 84, 70 74, 84 62 Z"
              fill="#0f172a"
              stroke={palette[1]}
              strokeWidth="1.5"
            />
            <circle cx="44" cy="100" r="14" fill="none" stroke={`url(#${gradId})`} strokeWidth="5" />
            <circle cx="44" cy="100" r="8" fill="#05070c" />
          </g>
        );
      case 'butterfly':
        return (
          <g>
            <path
              d="M116 54 L196 34 C205 32, 208 38, 200 45 L168 62 L116 66 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <path d="M36 46 L112 52 L114 60 L38 56 Z" fill="#0f172a" stroke={palette[0]} strokeWidth="1.5" />
            <path d="M32 72 L112 64 L114 72 L34 82 Z" fill={`url(#${gradId})`} stroke="#cbd5e1" strokeWidth="1.2" />
            <circle cx="114" cy="56" r="2.5" fill="#fff" />
            <circle cx="114" cy="68" r="2.5" fill="#fff" />
          </g>
        );
      case 'm9':
        return (
          <g>
            <path d="M86 50 L196 42 L212 52 L192 64 L86 64 Z" fill={`url(#${patId})`} stroke="#e2e8f0" strokeWidth="1.2" />
            <path d="M110 48 L115 44 L120 47 L125 43 L130 47 L135 43 L140 46" stroke="#f8fafc" strokeWidth="1.3" fill="none" />
            <rect x="80" y="40" width="8" height="36" rx="2" fill={palette[0]} stroke="#e2e8f0" strokeWidth="1" />
            <rect x="34" y="49" width="46" height="16" rx="4" fill="#111827" stroke={palette[1]} strokeWidth="1.4" />
            <line x1="44" y1="49" x2="44" y2="65" stroke={palette[0]} strokeWidth="2" />
            <line x1="56" y1="49" x2="56" y2="65" stroke={palette[0]} strokeWidth="2" />
            <line x1="68" y1="49" x2="68" y2="65" stroke={palette[0]} strokeWidth="2" />
          </g>
        );
      case 'gloves':
        return (
          <g>
            <path
              d="M46 98 L46 60 L54 34 L64 34 L66 56 L72 28 L82 28 L82 54 L90 32 L99 34 L96 58 L108 50 L114 58 L98 84 L96 102 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.4"
            />
            <rect x="52" y="64" width="42" height="10" rx="3" fill="#0f172a" stroke={palette[1]} strokeWidth="1.5" />
            <path
              d="M132 102 L130 84 L114 58 L120 50 L132 58 L129 34 L138 32 L146 54 L146 28 L156 28 L162 56 L164 34 L174 34 L182 60 L182 98 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.4"
            />
            <rect x="134" y="64" width="42" height="10" rx="3" fill="#0f172a" stroke={palette[0]} strokeWidth="1.5" />
          </g>
        );
      case 'awp':
        return (
          <g>
            <rect x="145" y="49" width="84" height="6" rx="1.5" fill="#1e293b" stroke={palette[1]} strokeWidth="1" />
            <rect x="223" y="47" width="10" height="10" rx="1" fill={palette[0]} />
            <path d="M96 34 L152 34 L158 31 L162 31 L162 43 L158 43 L152 40 L96 40 L92 43 L88 43 L88 31 L92 31 Z" fill="#0f172a" stroke={palette[1]} strokeWidth="1.3" />
            <rect x="108" y="40" width="6" height="8" fill="#64748b" />
            <rect x="136" y="40" width="6" height="8" fill="#64748b" />
            <path
              d="M16 54 L66 48 L150 47 L154 62 L120 66 L108 82 L94 82 L94 67 L70 67 L54 78 L18 76 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <rect x="106" y="65" width="16" height="16" rx="2" fill="#0f172a" stroke={palette[0]} strokeWidth="1.2" />
          </g>
        );
      case 'ak47':
        return (
          <g>
            <rect x="148" y="46" width="70" height="5" rx="1" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.9" />
            <rect x="150" y="39" width="42" height="5" rx="1" fill={palette[1]} />
            <path d="M214 44 L222 44 L222 52 L214 52 Z" fill={palette[0]} />
            <path
              d="M66 45 L156 44 L158 60 L114 62 L106 86 L94 84 L96 62 L66 61 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <path d="M18 54 L66 47 L66 60 L20 74 Z" fill={`url(#${gradId})`} stroke="#cbd5e1" strokeWidth="1.1" />
            <path
              d="M118 61 L132 61 C134 78, 140 90, 148 98 L134 102 C125 90, 119 76, 118 61 Z"
              fill="#0f172a"
              stroke={palette[0]}
              strokeWidth="1.5"
            />
          </g>
        );
      case 'm4a1s':
        return (
          <g>
            <rect x="176" y="46" width="52" height="10" rx="2" fill="#0f172a" stroke={palette[1]} strokeWidth="1.4" />
            <rect x="88" y="36" width="38" height="8" rx="1.5" fill="#0f172a" stroke={palette[0]} strokeWidth="1.2" />
            <path
              d="M64 45 L176 45 L176 58 L112 60 L102 86 L91 84 L94 60 L64 59 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <path d="M18 47 L64 47 L64 59 L46 61 L22 72 L18 72 Z" fill={`url(#${gradId})`} stroke="#cbd5e1" strokeWidth="1.1" />
            <path d="M118 59 L132 59 L136 92 L122 92 Z" fill="#0f172a" stroke={palette[1]} strokeWidth="1.4" />
          </g>
        );
      case 'm4a4':
        return (
          <g>
            <rect x="166" y="48" width="46" height="5" fill="#1e293b" stroke={palette[1]} strokeWidth="1" />
            <rect x="86" y="35" width="40" height="8" rx="1.5" fill="#0f172a" stroke={palette[0]} strokeWidth="1.2" />
            <path
              d="M64 45 L168 44 L168 60 L114 61 L104 86 L92 84 L95 61 L64 60 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <path d="M20 46 L64 46 L64 60 L20 72 Z" fill={`url(#${gradId})`} stroke="#cbd5e1" strokeWidth="1.1" />
            <path d="M118 60 L133 60 L138 94 L123 94 Z" fill="#0f172a" stroke={palette[0]} strokeWidth="1.5" />
          </g>
        );
      case 'deagle':
        return (
          <g>
            <path
              d="M58 38 L178 38 L184 50 L178 58 L98 58 L84 98 L56 96 L70 58 L54 54 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.4"
            />
            <rect x="98" y="58" width="18" height="12" rx="2" fill="none" stroke={palette[1]} strokeWidth="1.4" />
            <line x1="72" y1="45" x2="165" y2="45" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
          </g>
        );
      case 'usps':
        return (
          <g>
            <rect x="150" y="42" width="54" height="12" rx="2" fill="#0f172a" stroke={palette[1]} strokeWidth="1.4" />
            <path
              d="M52 40 L150 40 L150 58 L94 58 L80 96 L56 94 L68 58 L50 54 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.3"
            />
            <rect x="92" y="58" width="16" height="10" rx="2" fill="none" stroke={palette[0]} strokeWidth="1.2" />
          </g>
        );
      case 'glock':
      default:
        return (
          <g>
            <path
              d="M58 40 L168 40 L168 56 L96 56 L82 96 L56 94 L68 56 L58 54 Z"
              fill={`url(#${patId})`}
              stroke="#e2e8f0"
              strokeWidth="1.3"
            />
            <rect x="64" y="43" width="96" height="8" rx="1" fill={`url(#${gradId})`} opacity="0.8" />
          </g>
        );
    }
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        perspective: interactive3D ? '900px' : undefined,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background: `radial-gradient(circle at 50% 55%, ${rarityMeta.glow}, transparent 68%)`,
        }}
      />

      {holo && <div className="pointer-events-none absolute inset-0 holo-sheen opacity-60 mix-blend-screen" />}

      {resolvedUrl && !imgError ? (
        <img
          src={resolvedUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="relative z-10 h-full w-full object-contain p-1 transition-transform duration-200 ease-out drop-shadow-[0_12px_20px_rgba(0,0,0,0.85)]"
          style={{
            transform: interactive3D
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.06)`
              : undefined,
          }}
        />
      ) : (
        <svg
          viewBox="0 0 240 128"
          className="relative z-10 h-full w-full transition-transform duration-200 ease-out drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
          style={{
            transform: interactive3D
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.06)`
              : undefined,
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette[0]} />
              <stop offset="52%" stopColor={palette[1]} />
              <stop offset="100%" stopColor={palette[2]} />
            </linearGradient>

            <pattern id={patId} width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
              <rect width="44" height="44" fill={`url(#${gradId})`} />
              {patternStyle === 'asiimov' && (
                <>
                  <polygon points="0,0 24,0 10,24 0,24" fill={palette[1]} opacity="0.92" />
                  <polygon points="24,20 44,10 44,44 16,44" fill={palette[2]} opacity="0.88" />
                  <line x1="0" y1="22" x2="44" y2="22" stroke={palette[0]} strokeWidth="3" />
                </>
              )}
              {patternStyle === 'doppler' && (
                <>
                  <circle cx="14" cy="14" r="14" fill={palette[1]} opacity="0.45" />
                  <circle cx="34" cy="30" r="16" fill={palette[2]} opacity="0.55" />
                </>
              )}
              {patternStyle === 'cyber' && (
                <>
                  <path d="M0 10 H24 L32 18 H44" stroke={palette[1]} strokeWidth="2" fill="none" opacity="0.7" />
                  <path d="M0 32 H16 L24 24 H44" stroke={palette[0]} strokeWidth="2" fill="none" opacity="0.8" />
                </>
              )}
              {patternStyle === 'printstream' && (
                <>
                  <rect width="44" height="44" fill="#f8fafc" opacity="0.88" />
                  <circle cx="22" cy="22" r="7" fill="none" stroke={palette[1]} strokeWidth="1.6" />
                  <line x1="4" y1="8" x2="16" y2="8" stroke="#0f172a" strokeWidth="2" />
                  <line x1="28" y1="36" x2="40" y2="36" stroke={palette[2]} strokeWidth="2" />
                </>
              )}
              {(patternStyle === 'dragon' || patternStyle === 'lore' || patternStyle === 'blaze') && (
                <>
                  <path d="M2 38 C12 18, 28 24, 42 8" stroke={palette[2]} strokeWidth="3" fill="none" opacity="0.7" />
                  <polygon points="8,8 20,4 16,18" fill={palette[0]} opacity="0.6" />
                </>
              )}
              {(patternStyle === 'fade' || patternStyle === 'holo') && (
                <>
                  <rect x="0" y="0" width="22" height="44" fill={palette[0]} opacity="0.45" />
                  <rect x="22" y="0" width="22" height="44" fill={palette[1]} opacity="0.45" />
                </>
              )}
            </pattern>

            <filter id={glowId}>
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g filter={rarity === 'gold' || rarity === 'covert' ? `url(#${glowId})` : undefined}>
            {renderShape()}
          </g>
        </svg>
      )}
    </div>
  );
};
