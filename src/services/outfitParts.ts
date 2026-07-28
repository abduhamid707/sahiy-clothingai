import { t } from '../i18n';
import { Gender } from './prefs';

export interface OutfitPart {
  name: string;
  nameEn: string;
  color: string;
  description: string;
  searchQuery: string;
  topPct: number;
  leftPct: number;
  widthPct: number;
  heightPct: number;
  croppedUri?: string;
}

export const OUTFIT_IMG_W = 1024;
export const OUTFIT_IMG_H = 1536;
export const OUTFIT_IMG_ASPECT = OUTFIT_IMG_W / OUTFIT_IMG_H;

type RawPart = Record<string, unknown>;

// 1024×1536 portrait full-body photo uchun aniq body zone'lar
function inferBoxFromName(nameEn: string, nameUz: string): Pick<OutfitPart, 'topPct' | 'leftPct' | 'widthPct' | 'heightPct'> {
  const n = `${nameEn} ${nameUz}`.toLowerCase();

  if (/glass|sunglass|ko'?zoynak|eyewear/.test(n)) {
    return { topPct: 11, leftPct: 27, widthPct: 46, heightPct: 8 };
  }
  if (/hat|cap|shlyapa|beanie/.test(n)) {
    return { topPct: 1, leftPct: 30, widthPct: 40, heightPct: 12 };
  }
  if (/watch|soat|bracelet/.test(n)) {
    return { topPct: 48, leftPct: 2, widthPct: 22, heightPct: 8 };
  }
  if (/bag|sumka|backpack|tote/.test(n)) {
    return { topPct: 30, leftPct: 1, widthPct: 28, heightPct: 26 };
  }
  if (/belt|kamar/.test(n)) {
    return { topPct: 47, leftPct: 22, widthPct: 56, heightPct: 5 };
  }
  if (/jacket|kurtka|coat|blazer|outer|trench|parka/.test(n)) {
    return { topPct: 18, leftPct: 10, widthPct: 80, heightPct: 36 };
  }
  if (/hoodie|sviter|sweater|cardigan|futbolka|shirt|ko'?ylak|top|polo|turtleneck|vest/.test(n)) {
    return { topPct: 20, leftPct: 18, widthPct: 64, heightPct: 30 };
  }
  if (/pant|trouser|jean|shim|short|jogger|chino|bottom/.test(n)) {
    return { topPct: 50, leftPct: 16, widthPct: 68, heightPct: 35 };
  }
  if (/skirt|dress/.test(n)) {
    return { topPct: 48, leftPct: 14, widthPct: 72, heightPct: 38 };
  }
  if (/shoe|sneaker|boot|tufli|krossovka|loafer|oxford|footwear/.test(n)) {
    return { topPct: 83, leftPct: 18, widthPct: 64, heightPct: 16 };
  }
  return { topPct: 20, leftPct: 16, widthPct: 68, heightPct: 30 };
}

function clampPct(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function parseBoxFromRaw(raw: RawPart): Pick<OutfitPart, 'topPct' | 'leftPct' | 'widthPct' | 'heightPct'> | null {
  let topPct = Number(raw.topPct ?? raw.top_pct);
  let leftPct = Number(raw.leftPct ?? raw.left_pct);
  let widthPct = Number(raw.widthPct ?? raw.width_pct);
  let heightPct = Number(raw.heightPct ?? raw.height_pct);

  if (Number.isNaN(topPct) && raw.cropY != null) {
    topPct = (Number(raw.cropY) / OUTFIT_IMG_H) * 100;
    leftPct = (Number(raw.cropX) / OUTFIT_IMG_W) * 100;
    widthPct = (Number(raw.cropW) / OUTFIT_IMG_W) * 100;
    heightPct = (Number(raw.cropH) / OUTFIT_IMG_H) * 100;
  }

  if ([topPct, leftPct, widthPct, heightPct].some((v) => Number.isNaN(v))) return null;
  if (widthPct < 4 || heightPct < 4) return null;
  if (topPct + heightPct > 100 || leftPct + widthPct > 100) return null;

  return {
    topPct: clampPct(topPct),
    leftPct: clampPct(leftPct),
    widthPct: clampPct(widthPct, 4, 90),
    heightPct: clampPct(heightPct, 4, 90),
  };
}

function ensureNoFaceInBox(
  box: Pick<OutfitPart, 'topPct' | 'leftPct' | 'widthPct' | 'heightPct'>,
  nameEn: string,
  nameUz: string
): Pick<OutfitPart, 'topPct' | 'leftPct' | 'widthPct' | 'heightPct'> {
  const n = `${nameEn} ${nameUz}`.toLowerCase();
  const isHeadItem = /glass|hat|cap|ko'?zoynak|shlyapa|beanie/.test(n);
  if (isHeadItem) return box;

  // Kiyimlar uchun minimum topPct — kiyim turiga qarab
  // (portrait rasmlarda ham yuz ko'rinmasligi uchun konservativ qiymatlar)
  let minTop = 22;
  if (/jacket|kurtka|coat|blazer|outer/.test(n)) minTop = 20;
  if (/shirt|ko'?ylak|hoodie|sweater|sviter|polo|top|turtleneck/.test(n)) minTop = 24;
  if (/pant|shim|jean|trouser|short|jogger|skirt/.test(n)) minTop = 44;
  if (/shoe|tufli|sneaker|boot|krossovka|loafer/.test(n)) minTop = 70;
  if (/belt|kamar/.test(n)) minTop = 42;
  if (/bag|sumka/.test(n)) minTop = 28;
  if (/watch|soat/.test(n)) minTop = 40;

  if (box.topPct < minTop) {
    const shrink = minTop - box.topPct;
    return {
      ...box,
      topPct: minTop,
      heightPct: Math.max(10, box.heightPct - shrink),
    };
  }
  return box;
}

export function getCategory(nameEn: string, nameUz: string): string {
  const n = `${nameEn} ${nameUz}`.toLowerCase();
  if (/glass|ko'?zoynak/.test(n)) return 'glasses';
  if (/hat|cap|shlyapa/.test(n)) return 'hat';
  if (/watch|soat/.test(n)) return 'watch';
  if (/bag|sumka/.test(n)) return 'bag';
  if (/belt|kamar/.test(n)) return 'belt';
  if (/shoe|tufli|krossovka|boot|sneaker|loafer/.test(n)) return 'shoes';
  if (/pant|shim|jean|short|jogger|trouser|skirt|chino/.test(n)) return 'bottom';
  if (/jacket|kurtka|coat|blazer|outer/.test(n)) return 'outer';
  return 'top';
}

export function normalizeOutfitPart(raw: RawPart, gender: Gender = 'male'): OutfitPart {
  const name = String(raw.name || raw.nameUz || t('part.item'));
  const nameEn = String(raw.nameEn || raw.name_en || raw.type || name);
  const fromGpt = parseBoxFromRaw(raw);
  const inferred = inferBoxFromName(nameEn, name);
  const box = ensureNoFaceInBox(fromGpt ?? inferred, nameEn, name);
  const genderTerm = gender === 'female' ? 'women' : 'men';

  return {
    name,
    nameEn,
    color: String(raw.color || t('part.unknownColor')),
    description: String(raw.description || t('part.lookItem', { name })),
    searchQuery: String(
      raw.searchQuery || raw.search_query || `${nameEn} ${raw.color || ''} ${genderTerm}`.trim()
    ),
    ...box,
  };
}

export function filterAndSortParts(parts: OutfitPart[]): OutfitPart[] {
  const seen = new Set<string>();
  const filtered: OutfitPart[] = [];

  for (const part of parts) {
    const cat = getCategory(part.nameEn, part.name);
    if (seen.has(cat)) continue;
    seen.add(cat);
    filtered.push(part);
  }

  return filtered.sort((a, b) => a.topPct - b.topPct);
}

export function getOutfitCropStyle(
  part: OutfitPart,
  containerW: number,
  _containerH: number
) {
  const topP = part.topPct / 100;
  const leftP = part.leftPct / 100;
  const wP = Math.max(0.12, part.widthPct / 100);

  const imgW = containerW / wP;
  const imgH = imgW / OUTFIT_IMG_ASPECT;

  return {
    position: 'absolute' as const,
    width: imgW,
    height: imgH,
    left: -leftP * imgW,
    top: -topP * imgH,
  };
}
