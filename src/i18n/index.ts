import { useCallback } from 'react';
import { create } from 'zustand';
import { Lang, TKey, translations } from './translations';

export type { Lang, TKey };
export const LANGUAGES: Lang[] = ['uz', 'ru'];

interface I18nState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

/**
 * Til holati alohida store'da — servislar (openai, translate, outfitDetection)
 * uni useAppStore'siz o'qiy oladi va circular import bo'lmaydi.
 */
export const useI18nStore = create<I18nState>((set) => ({
  lang: 'uz',
  setLang: (lang) => set({ lang }),
}));

export function getLang(): Lang {
  return useI18nStore.getState().lang;
}

type Vars = Record<string, string | number>;

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    vars[key] != null ? String(vars[key]) : match
  );
}

export function tr(lang: Lang, key: TKey, vars?: Vars): string {
  const table = translations[lang] ?? translations.uz;
  return interpolate(table[key] ?? translations.uz[key] ?? key, vars);
}

/** React'dan tashqarida (servislarda) tarjima olish uchun. */
export function t(key: TKey, vars?: Vars): string {
  return tr(getLang(), key, vars);
}

/** Komponentlarda: til o'zgarganda avtomatik qayta render bo'ladi. */
export function useT() {
  const lang = useI18nStore((state) => state.lang);
  return useCallback((key: TKey, vars?: Vars) => tr(lang, key, vars), [lang]);
}

export function useLang(): Lang {
  return useI18nStore((state) => state.lang);
}
