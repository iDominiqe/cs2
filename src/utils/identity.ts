import { PlayerRole, SquadMember } from '../types';

const SESSION_KEY = 'aegis_guest_session_v1';

const PREFIXES = [
  'Subtick',
  'Mirage',
  'OneTap',
  'Phantom',
  'Cyber',
  'Apex',
  'Shadow',
  'Vortex',
  'Flash',
  'Clutch',
  'Hyper',
  'Neon',
  'Zero',
  'Nova',
  'Pulse',
  'Frost',
];

const SUFFIXES = [
  'Ghost',
  'Peek',
  'AWP',
  'Flick',
  'Sniper',
  'Rifler',
  'Lurk',
  'Rush',
  'Agent',
  'Eagle',
  'Strafe',
  'Tap',
  'Spray',
  'Core',
  'Ace',
  'Wolf',
];

const ROLES: PlayerRole[] = ['AWPer', 'Entry', 'IGL', 'Support', 'Lurker'];
const COUNTRIES = ['MD', 'UA', 'RU', 'DE', 'PL', 'RO', 'SE', 'FI'];

function randInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

export function generateGuestIdentity(customNickname?: string): SquadMember {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  const suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
  const num = randInt(10, 99);
  const nickname = (customNickname?.trim() || `${prefix}${suffix}_${num}`).slice(0, 22);
  const level = randInt(6, 9);
  const eloByLevel: Record<number, [number, number]> = {
    6: [1380, 1540],
    7: [1541, 1710],
    8: [1711, 1890],
    9: [1891, 2040],
  };
  const [minElo, maxElo] = eloByLevel[level] ?? [1480, 1980];
  return {
    id: 'self',
    nickname,
    tag: 'GUEST',
    elo: randInt(minElo, maxElo),
    level,
    trustScore: randInt(98, 100),
    role: ROLES[Math.floor(Math.random() * ROLES.length)],
    country: COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)],
    kd: Number((1.08 + Math.random() * 0.42).toFixed(2)),
    hsPercent: randInt(44, 63),
    verifiedAC: true,
    isSelf: true,
  };
}

export function getOrCreateSessionIdentity(): SquadMember {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SquadMember;
      if (parsed && parsed.nickname) return parsed;
    }
  } catch {}
  const fresh = generateGuestIdentity();
  saveSessionIdentity(fresh);
  return fresh;
}

export function saveSessionIdentity(member: SquadMember): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(member));
  } catch {}
}
