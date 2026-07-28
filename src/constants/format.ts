/**
 * Narxni sahiy.uz formatida ko'rsatadi.
 *
 * 1688 API yuandagi narxlarni qaytaradi (masalan 19.31, 56).
 * sahiy.uz esa so'mdagi narxlarni ko'rsatadi.
 *
 * Qoidalar:
 *  - Narx < 10 000 → yuan deb hisoblanadi, so'mga konvert qilinadi
 *  - Narx >= 10 000 → allaqachon so'mda deb hisoblanadi
 *
 * Natija formati:  "250 000 so'm"
 */

import { t } from '../i18n';

// Taxminiy 1 yuan = 1 800 so'm (sahiy.uz backend bilan mos)
const YUAN_TO_SOM = 1800;

export function fmtPrice(price: number | undefined | null): string | null {
  if (price == null || isNaN(price)) return null;

  // Yuan yoki so'm?
  let priceInSom: number;
  if (price < 10_000) {
    // 1688 yuan narxi → so'mga konvert
    priceInSom = Math.round(price * YUAN_TO_SOM);
  } else {
    // Allaqachon so'mda
    priceInSom = Math.round(price);
  }

  // Minglar bo'yicha bo'shliq bilan formatlash (sahiy.uz format)
  const formatted = priceInSom.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} ${t('common.currency')}`;
}
