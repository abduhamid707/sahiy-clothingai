import { Product } from '../types';
import { Lang, getLang, t } from '../i18n';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

// Cache kaliti tilni ham hisobga oladi: "uz::<title>"
const titleCache = new Map<string, string>();

const TARGET_LANGUAGE: Record<Lang, string> = {
  uz: 'Uzbek (Latin script)',
  ru: 'Russian',
};

function cacheKey(lang: Lang, title: string): string {
  return `${lang}::${title}`;
}

function needsTranslation(text: string): boolean {
  return /[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/.test(text);
}

async function batchTranslateTitles(titles: string[], lang: Lang): Promise<string[]> {
  if (!OPENAI_API_KEY || titles.length === 0) return titles;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: `Translate these product titles from Chinese/English to natural ${TARGET_LANGUAGE[lang]}.
Keep it short — max 8 words per title. Focus on clothing type, color, material.
Return JSON: { "items": ["...", "..."] } — same order, same count (${titles.length} items).

Titles:
${titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}`,
        },
      ],
      max_tokens: 800,
      temperature: 0.2,
    }),
  });

  if (!response.ok) return titles;

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '{}';
  try {
    const parsed = JSON.parse(content);
    const items = parsed.items || parsed.translations || parsed.titles;
    if (Array.isArray(items) && items.length === titles.length) {
      return items.map((t: unknown, i: number) => String(t || titles[i]));
    }
  } catch {
    // fallback
  }
  return titles;
}

/** Mahsulot nomlarini tanlangan tilga (uz/ru) tarjima qiladi. */
export async function translateProducts(products: Product[]): Promise<Product[]> {
  if (products.length === 0) return products;

  const lang = getLang();
  const result = products.map((p) => ({ ...p }));
  const toTranslate: { index: number; title: string }[] = [];

  result.forEach((p, index) => {
    if (!needsTranslation(p.name)) return;
    const cached = titleCache.get(cacheKey(lang, p.name));
    if (cached) {
      result[index].name = cached;
      return;
    }
    toTranslate.push({ index, title: p.name });
  });

  if (toTranslate.length === 0) return result;

  try {
    const titles = toTranslate.map((item) => item.title);
    const translated = await batchTranslateTitles(titles, lang);
    toTranslate.forEach(({ index, title }, i) => {
      const localized = translated[i] || title;
      titleCache.set(cacheKey(lang, title), localized);
      result[index].name = localized;
    });
  } catch {
    toTranslate.forEach(({ index }) => {
      if (needsTranslation(result[index].name)) {
        result[index].name = t('common.fallbackClothing');
      }
    });
  }

  return result;
}

/** @deprecated `translateProducts` ishlating — u tanlangan tilga tarjima qiladi. */
export const translateProductsToUzbek = translateProducts;
