import * as FileSystem from 'expo-file-system/legacy';
import { Lang } from '../i18n/translations';

export type Gender = 'male' | 'female';

const PREFS_FILE = `${FileSystem.documentDirectory}app_prefs.json`;

export interface AppPrefs {
  lang: Lang;
  gender: Gender;
}

export const DEFAULT_PREFS: AppPrefs = { lang: 'uz', gender: 'male' };

export async function loadPrefs(): Promise<AppPrefs> {
  try {
    const info = await FileSystem.getInfoAsync(PREFS_FILE);
    if (!info.exists) return DEFAULT_PREFS;
    const raw = await FileSystem.readAsStringAsync(PREFS_FILE);
    const data = JSON.parse(raw);
    return {
      lang: data.lang === 'ru' ? 'ru' : 'uz',
      gender: data.gender === 'female' ? 'female' : 'male',
    };
  } catch (e) {
    console.warn('Failed to load app prefs:', e);
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(patch: Partial<AppPrefs>): Promise<void> {
  try {
    const current = await loadPrefs();
    await FileSystem.writeAsStringAsync(
      PREFS_FILE,
      JSON.stringify({ ...current, ...patch })
    );
  } catch (e) {
    console.warn('Failed to save app prefs:', e);
  }
}
