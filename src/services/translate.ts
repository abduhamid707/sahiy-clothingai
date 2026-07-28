import { Product } from '../types';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const titleCache = new Map<string, string>();

function needsTranslation(text: string): boolean {
  return /[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/.test(text);
}

async function batchTranslateTitles(titles: string[]): Promise<string[]> {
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
          content: `Translate these product titles from Chinese/English to natural Uzbek (Latin script).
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

export async function translateProductsToUzbek(products: Product[]): Promise<Product[]> {
  if (products.length === 0) return products;

  const result = products.map((p) => ({ ...p }));
  const toTranslate: { index: number; title: string }[] = [];

  result.forEach((p, index) => {
    if (!needsTranslation(p.name)) return;
    if (titleCache.has(p.name)) {
      result[index].name = titleCache.get(p.name)!;
      return;
    }
    toTranslate.push({ index, title: p.name });
  });

  if (toTranslate.length === 0) return result;

  try {
    const titles = toTranslate.map((t) => t.title);
    const translated = await batchTranslateTitles(titles);
    toTranslate.forEach(({ index, title }, i) => {
      const uz = translated[i] || title;
      titleCache.set(title, uz);
      result[index].name = uz;
    });
  } catch {
    toTranslate.forEach(({ index }) => {
      if (needsTranslation(result[index].name)) {
        result[index].name = 'Kiyim mahsuloti';
      }
    });
  }

  return result;
}
