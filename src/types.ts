export type Language = 'ru' | 'en';

export type NavTab = 'play' | 'lfg' | 'servers' | 'wiki' | 'market' | 'cases' | 'inventory' | 'leaderboard';

export type Rarity = 'mil-spec' | 'restricted' | 'classified' | 'covert' | 'gold';

export type WeaponCategory = 'knife' | 'gloves' | 'rifle' | 'sniper' | 'pistol';

export type WeaponSilhouette =
  | 'karambit'
  | 'butterfly'
  | 'm9'
  | 'gloves'
  | 'ak47'
  | 'm4a1s'
  | 'm4a4'
  | 'awp'
  | 'deagle'
  | 'usps'
  | 'glock';

export type WearCode = 'FN' | 'MW' | 'FT' | 'WW' | 'BS';

export type PlayerRole = 'AWPer' | 'Entry' | 'IGL' | 'Support' | 'Lurker';

export interface SkinTemplate {
  id: string;
  weapon: string;
  skinName: string;
  category: WeaponCategory;
  silhouette: WeaponSilhouette;
  rarity: Rarity;
  basePrice: number;
  collection: string;
  palette: [string, string, string];
  patternStyle: 'doppler' | 'fade' | 'asiimov' | 'printstream' | 'dragon' | 'cyber' | 'lore' | 'holo' | 'blaze';
  holo?: boolean;
  imageUrl?: string;
}

export interface InventoryItem {
  uid: string;
  templateId: string;
  weapon: string;
  skinName: string;
  category: WeaponCategory;
  silhouette: WeaponSilhouette;
  rarity: Rarity;
  palette: [string, string, string];
  patternStyle: SkinTemplate['patternStyle'];
  holo?: boolean;
  imageUrl?: string;
  floatValue: number;
  wear: WearCode;
  patternSeed: number;
  statTrak: boolean;
  price: number;
  collection: string;
  acquiredFrom: string;
  createdAt: number;
}

export interface CaseDropEntry {
  templateId: string;
  chance: number;
}

export interface CaseBox {
  id: string;
  nameRu: string;
  nameEn: string;
  subtitleRu: string;
  subtitleEn: string;
  price: number;
  isFreeDaily?: boolean;
  accent: string;
  badgeRu: string;
  badgeEn: string;
  imageUrl?: string;
  items: CaseDropEntry[];
}

export interface SquadMember {
  id: string;
  nickname: string;
  tag: string;
  elo: number;
  level: number;
  trustScore: number;
  role: PlayerRole;
  country: string;
  kd: number;
  hsPercent: number;
  verifiedAC: boolean;
  isSelf?: boolean;
}

export interface Lobby5v5 {
  id: string;
  title: string;
  captain: string;
  captainElo: number;
  captainLevel: number;
  mode: '5v5 Fair-Play' | '5v5 Super Match' | '5v5 Pro Draft';
  server: string;
  lang: 'RU' | 'EN' | 'EU Mix';
  minLevel: number;
  minTrust: number;
  micRequired: boolean;
  rules: string;
  maps: string[];
  slotsFilled: number;
  maxSlots: number;
  members: Array<{ nickname: string; level: number; elo: number; role: PlayerRole; trustScore: number }>;
  createdAt: number;
}

export interface MarketListing {
  id: string;
  templateId: string;
  weapon: string;
  skinName: string;
  category: WeaponCategory;
  silhouette: WeaponSilhouette;
  rarity: Rarity;
  palette: [string, string, string];
  patternStyle: SkinTemplate['patternStyle'];
  holo?: boolean;
  imageUrl?: string;
  floatValue: number;
  wear: WearCode;
  patternSeed: number;
  statTrak: boolean;
  price: number;
  seller: string;
  sellerTrust: number;
  collection: string;
  createdAt: number;
}

export interface LiveDrop {
  id: string;
  player: string;
  caseId: string;
  caseName: string;
  weapon: string;
  skinName: string;
  rarity: Rarity;
  silhouette: WeaponSilhouette;
  palette: [string, string, string];
  imageUrl?: string;
  price: number;
  statTrak: boolean;
  createdAt: number;
}

export interface LeaderboardPlayer {
  rank: number;
  nickname: string;
  country: string;
  elo: number;
  level: number;
  winRate: number;
  kd: number;
  hsPercent: number;
  matches: number;
  trustScore: number;
  role: PlayerRole;
  streak: number;
}

export interface AntiCheatLog {
  id: string;
  player: string;
  reasonRu: string;
  reasonEn: string;
  eloRefunded: number;
  affectedMatches: number;
  timestamp: string;
}

export interface MapInfo {
  id: string;
  name: string;
  code: string;
  accent: string;
  tier: string;
}

export interface EquippedMedal {
  id: string;
  name: string;
  image: string;
}

export interface Cs2ServerEntry {
  id: string;
  addr: string;
  name: string;
  map: string;
  mode: '5v5' | 'Retake' | 'DM' | 'Surf/KZ' | 'Public';
  players: number;
  maxPlayers: number;
  bots: number;
  vac: boolean;
  online: boolean;
  steamVerified: boolean;
  pingMs: number | null;
  country: string;
  source: 'local-a2s' | 'steam-cloud' | 'unverified';
  addedBy: string;
  checkedAt: number;
}

// CS2 Wiki / ByMykel CSGO-API types
export type WikiTab = 'skins' | 'crates' | 'stickers' | 'patches' | 'collectibles';

export interface WikiRarity {
  id: string;
  name: string;
  color: string;
}

export interface WikiRefItem {
  id: string;
  name: string;
  image?: string;
  rarity?: WikiRarity;
  paint_index?: string | null;
  phase?: string | null;
}

export interface WikiSkinItem {
  id: string;
  name: string;
  description?: string | null;
  weapon?: { id: string; weapon_id?: number; name: string };
  category?: { id: string; name: string };
  pattern?: { id: string; name: string };
  min_float?: number | null;
  max_float?: number | null;
  rarity?: WikiRarity;
  stattrak?: boolean;
  souvenir?: boolean;
  paint_index?: string | null;
  phase?: string | null;
  wears?: Array<{ id: string; name: string }>;
  collections?: Array<{ id: string; name: string; image?: string }>;
  crates?: WikiRefItem[];
  team?: { id: string; name: string };
  image: string;
}

export interface WikiCrateItem {
  id: string;
  name: string;
  description?: string | null;
  type?: string | null;
  first_sale_date?: string | null;
  rarity?: WikiRarity;
  contains?: WikiRefItem[];
  contains_rare?: WikiRefItem[];
  market_hash_name?: string | null;
  rental?: boolean;
  image: string;
}

export interface WikiStickerItem {
  id: string;
  name: string;
  description?: string | null;
  rarity?: WikiRarity;
  crates?: WikiRefItem[];
  collections?: Array<{ id: string; name: string; image?: string }>;
  type?: string | null;
  effect?: string | null;
  tournament?: { id: number; name: string } | null;
  market_hash_name?: string | null;
  image: string;
}

export interface WikiPatchItem {
  id: string;
  name: string;
  description?: string | null;
  rarity?: WikiRarity;
  market_hash_name?: string | null;
  image: string;
}

export interface WikiCollectibleItem {
  id: string;
  name: string;
  description?: string | null;
  rarity?: WikiRarity;
  type?: string | null;
  genuine?: boolean;
  market_hash_name?: string | null;
  image: string;
}
