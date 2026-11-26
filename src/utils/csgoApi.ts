import { Language, Rarity, WeaponCategory, WeaponSilhouette, WikiTab } from '../types';

const API_BASE = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en';

const cache = new Map<WikiTab, unknown[]>();
const inflight = new Map<WikiTab, Promise<unknown[]>>();

export async function fetchWikiCategory<T>(tab: WikiTab): Promise<T[]> {
  if (cache.has(tab)) {
    return cache.get(tab) as T[];
  }
  if (inflight.has(tab)) {
    return inflight.get(tab) as Promise<T[]>;
  }

  const req = fetch(`${API_BASE}/${tab}.json`, { headers: { Accept: 'application/json' } })
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Invalid JSON payload');
      cache.set(tab, data);
      inflight.delete(tab);
      return data as T[];
    })
    .catch((err) => {
      inflight.delete(tab);
      throw err;
    });

  inflight.set(tab, req);
  return req as Promise<T[]>;
}

export function getCachedWikiCount(tab: WikiTab): number | null {
  return cache.has(tab) ? cache.get(tab)!.length : null;
}

export function stripHtmlDescription(raw?: string | null): { text: string; quote?: string } {
  if (!raw) return { text: '' };
  let quote: string | undefined;
  const quoteMatch = raw.match(/<i>([\s\S]*?)<\/i>/i);
  if (quoteMatch) {
    quote = quoteMatch[1].replace(/<[^>]+>/g, '').trim();
  }
  const cleaned = raw
    .replace(/<i>[\s\S]*?<\/i>/gi, '')
    .replace(/\\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text: cleaned, quote };
}

const RARITY_RU: Record<string, string> = {
  'Consumer Grade': 'Ширпотреб',
  'Industrial Grade': 'Промышленное',
  'Mil-Spec Grade': 'Армейское',
  Restricted: 'Запрещённое',
  Classified: 'Засекреченное',
  Covert: 'Тайное',
  Extraordinary: 'Экстраординарное',
  Contraband: 'Контрабанда',
  'High Grade': 'Высшего класса',
  Remarkable: 'Примечательное',
  Exotic: 'Экзотичное',
  'Base Grade': 'Базового класса',
  Default: 'Стандарт',
};

const CATEGORY_RU: Record<string, string> = {
  Knives: 'Ножи ★',
  Gloves: 'Перчатки ★',
  Rifles: 'Винтовки',
  Pistols: 'Пистолеты',
  SMGs: 'Пистолеты-пулемёты',
  Heavy: 'Тяжёлое оружие',
  Equipment: 'Снаряжение',
};

const CRATE_TYPE_RU: Record<string, string> = {
  Case: 'Оружейный кейс',
  Souvenir: 'Сувенирный набор',
  'Sticker Capsule': 'Капсула со стикерами',
  'Autograph Capsule': 'Капсула с автографами',
  'Patch Capsule': 'Набор нашивок',
  Pins: 'Набор пинов',
  'Music Kit Box': 'Набор музыки',
  Graffiti: 'Граффити',
  'Souvenir Highlight': 'Сувенирный хайлайт',
};

const EFFECT_RU: Record<string, string> = {
  Holo: 'Голографический',
  Gold: 'Золотой',
  Foil: 'Металлический',
  Glitter: 'Блёстки',
  Lenticular: 'Лентикулярный',
  Embroidered: 'Вышитый',
  Other: 'Бумажный / Обычный',
};

const STICKER_TYPE_RU: Record<string, string> = {
  Team: 'Команда',
  Autograph: 'Автограф игрока',
  Event: 'Турнир / Событие',
  Other: 'Сообщество',
};

const COLLECTIBLE_TYPE_RU: Record<string, string> = {
  'Service Medal': 'Медаль за службу',
  'Operation Coin': 'Монета операции',
  'Premier Season Coin': 'Медаль сезона Premier',
  "Pick'Em Coin": 'Трофей Pick’Em',
  "Old Pick'Em Trophy": 'Трофей Pick’Em (Legacy)',
  'Tournament Finalist Trophy': 'Трофей финалиста Major',
  'Fantasy Trophy': 'Фэнтези-трофей',
  'Operation Pass': 'Пропуск операции',
  'Tournament Pass': 'Пропуск зрителя',
  'Map Contributor Coin': 'Монета автора карты',
  'Souvenir Token': 'Сувенирный жетон',
  'Stars for Operation': 'Звёзды операции',
  Pin: 'Значок / Пин',
};

const WEAR_RU: Record<string, string> = {
  'Factory New': 'Прямо с завода (FN)',
  'Minimal Wear': 'Немного поношенное (MW)',
  'Field-Tested': 'После полевых (FT)',
  'Well-Worn': 'Поношенное (WW)',
  'Battle-Scarred': 'Закалённое в боях (BS)',
};

export const translateRarity = (name: string | undefined, lang: Language) =>
  !name ? '' : lang === 'ru' ? RARITY_RU[name] ?? name : name;

export const translateCategory = (name: string | undefined, lang: Language) =>
  !name ? '' : lang === 'ru' ? CATEGORY_RU[name] ?? name : name;

export const translateCrateType = (name: string | null | undefined, lang: Language) =>
  !name ? (lang === 'ru' ? 'Контейнер' : 'Container') : lang === 'ru' ? CRATE_TYPE_RU[name] ?? name : name;

export const translateStickerEffect = (name: string | null | undefined, lang: Language) =>
  !name ? '' : lang === 'ru' ? EFFECT_RU[name] ?? name : name;

export const translateStickerType = (name: string | null | undefined, lang: Language) =>
  !name ? '' : lang === 'ru' ? STICKER_TYPE_RU[name] ?? name : name;

export const translateCollectibleType = (name: string | null | undefined, lang: Language) =>
  !name ? (lang === 'ru' ? 'Медаль / Значок' : 'Collectible') : lang === 'ru' ? COLLECTIBLE_TYPE_RU[name] ?? name : name;

export const translateWear = (name: string, lang: Language) => (lang === 'ru' ? WEAR_RU[name] ?? name : name);

export function mapWikiRarityToApp(rarityName?: string): Rarity {
  const r = (rarityName || '').toLowerCase();
  if (r.includes('extraordinary') || r.includes('contraband')) return 'gold';
  if (r.includes('covert')) return 'covert';
  if (r.includes('classified') || r.includes('exotic')) return 'classified';
  if (r.includes('restricted') || r.includes('remarkable')) return 'restricted';
  return 'mil-spec';
}

export function mapWikiCategoryToApp(categoryName?: string, weaponName?: string): {
  category: WeaponCategory;
  silhouette: WeaponSilhouette;
} {
  const c = (categoryName || '').toLowerCase();
  const w = (weaponName || '').toLowerCase();
  if (c.includes('knife') || c.includes('knives')) {
    if (w.includes('butterfly')) return { category: 'knife', silhouette: 'butterfly' };
    if (w.includes('m9')) return { category: 'knife', silhouette: 'm9' };
    return { category: 'knife', silhouette: 'karambit' };
  }
  if (c.includes('glove')) return { category: 'gloves', silhouette: 'gloves' };
  if (w.includes('awp') || w.includes('ssg') || w.includes('scar') || w.includes('g3sg1')) {
    return { category: 'sniper', silhouette: 'awp' };
  }
  if (c.includes('pistol')) {
    if (w.includes('deagle') || w.includes('desert eagle')) return { category: 'pistol', silhouette: 'deagle' };
    if (w.includes('usp')) return { category: 'pistol', silhouette: 'usps' };
    return { category: 'pistol', silhouette: 'glock' };
  }
  if (w.includes('m4a1')) return { category: 'rifle', silhouette: 'm4a1s' };
  if (w.includes('m4a4')) return { category: 'rifle', silhouette: 'm4a4' };
  return { category: 'rifle', silhouette: 'ak47' };
}

export function estimatePriceByRarity(rarity: Rarity, isKnifeOrGloves = false): number {
  if (isKnifeOrGloves || rarity === 'gold') return 680;
  if (rarity === 'covert') return 145;
  if (rarity === 'classified') return 42;
  if (rarity === 'restricted') return 11.5;
  return 2.4;
}
