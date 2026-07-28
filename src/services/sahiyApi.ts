import axios from 'axios';
import { Product } from '../types';
import { translateProducts } from './translate';
import { t } from '../i18n';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.sahiy.uz/api/client';
const MARKET_API_BASE = process.env.EXPO_PUBLIC_MARKET_API_BASE_URL || 'https://api.market.sahiy.uz';
const X_UUID = process.env.EXPO_PUBLIC_X_UUID || 'sahiy-ai-kiosk';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'x-uuid': X_UUID,
  },
});

export interface RawProductItem {
  num_iid?: string;
  item_id?: string;
  id?: string;
  title?: string;
  pic_url?: string;
  price?: string | number;
  promotion_price?: string | number;
  detail_url?: string;
  platform?: string;
}

function getProductTitle(item: RawProductItem): string {
  const extra = item as Record<string, unknown>;
  return String(
    extra.title_uz ||
      extra.uz_title ||
      extra.titleUz ||
      extra.translated_title ||
      item.title ||
      t('common.fallbackProduct')
  );
}

function formatProductForCard(item: RawProductItem): Product {
  const id = item.num_iid || item.item_id || item.id || String(Date.now());
  let image = item.pic_url || '';
  if (image && !image.startsWith('http')) {
    image = `https:${image}`;
  }
  let sourceUrl = item.detail_url || '';
  if (sourceUrl && !sourceUrl.startsWith('http')) {
    sourceUrl = `https:${sourceUrl}`;
  }

  return {
    id,
    name: getProductTitle(item),
    image,
    category: '',
    price: item.price ? Number(item.price) : undefined,
    platform: item.platform || '1688',
    sourceUrl: sourceUrl || undefined,
  };
}

async function formatProducts(items: RawProductItem[]): Promise<Product[]> {
  const products = items.map(formatProductForCard);
  return translateProducts(products);
}

/**
 * Tavsiya qilingan mahsulotlarni olish
 */
export async function getRecommendedProducts(
  page: number = 1,
  pageSize: number = 20,
  platform: string = '1688'
): Promise<Product[]> {
  try {
    const response = await api.get('/purchase/recommend/item', {
      params: { page, page_size: pageSize, platform },
    });

    const items = response.data?.data?.items?.item || [];
    return formatProducts(items);
  } catch (error: any) {
    if (platform === 'taobao') {
      return getRecommendedProducts(page, pageSize, '1688');
    }
    console.warn('Recommended products error');
    return [];
  }
}

/**
 * Rasmni MARKET serverga yuklash — imageUrl qaytaradi
 * API: POST https://api.market.sahiy.uz/api/v1/open-uploads/image
 * Field: "file"
 * Header: x-uuid
 */
export async function uploadImage(imageInput: string): Promise<string | null> {
  try {
    const formData = new FormData();

    if (imageInput.startsWith('data:image/')) {
      formData.append('file', {
        uri: imageInput,
        type: 'image/png',
        name: `photo_${Date.now()}.png`,
      } as any);
    } else {
      formData.append('file', {
        uri: imageInput,
        type: 'image/jpeg',
        name: `photo_${Date.now()}.jpg`,
      } as any);
    }

    const response = await fetch(`${MARKET_API_BASE}/api/v1/open-uploads/image`, {
      method: 'POST',
      headers: { 'x-uuid': X_UUID },
      body: formData,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn('Upload HTTP error:', response.status, errText.substring(0, 100));
      return null;
    }

    const data = await response.json();
    console.log('Upload response:', JSON.stringify(data).substring(0, 200));

    // Response: { imageUrl, url, path, location, data }
    const url = data?.imageUrl || data?.url || data?.path || data?.location || data?.data || null;

    if (url && typeof url === 'string') {
      return url.startsWith('http') ? url : `https:${url}`;
    }
    return null;
  } catch (error) {
    console.warn('Image upload exception:', error);
    return null;
  }
}

/**
 * Rasm bo'yicha mahsulot qidirish
 * API: POST /open-purchase/product/image/query
 */
export async function searchByImage(
  imageUrl: string,
  page: number = 1,
  pageSize: number = 20,
  platform: string = '1688'
): Promise<Product[]> {
  try {
    if (!imageUrl || !imageUrl.startsWith('http')) {
      console.warn('searchByImage: invalid URL');
      return [];
    }

    const response = await api.post('/open-purchase/product/image/query', {
      page,
      page_size: pageSize,
      img: imageUrl,
      platform,
    });

    const data = response.data;

    if (data?.ret === 0 && platform === 'taobao') {
      return searchByImage(imageUrl, page, pageSize, '1688');
    }

    if (data?.ret === 0) {
      console.warn('searchByImage ret=0:', data?.msg);
      return [];
    }

    const items =
      data?.data?.items?.item ||
      data?.data?.item ||
      data?.items?.item ||
      data?.item ||
      (Array.isArray(data?.data) ? data.data : []) ||
      (Array.isArray(data) ? data : []);

    return Array.isArray(items) ? formatProducts(items) : [];
  } catch (error: any) {
    console.warn('searchByImage error:', error?.message);
    if (platform === 'taobao') {
      return searchByImage(imageUrl, page, pageSize, '1688');
    }
    return [];
  }
}

export async function findSimilarProducts(aiGeneratedImage: string): Promise<Product[]> {
  try {
    const imageUrl = await uploadImage(aiGeneratedImage);
    if (!imageUrl) return getRecommendedProducts(1, 8);
    const products = await searchByImage(imageUrl, 1, 8);
    return products.length > 0 ? products : getRecommendedProducts(1, 8);
  } catch {
    return getRecommendedProducts(1, 8);
  }
}

export async function searchPartByImage(localUri: string): Promise<Product[]> {
  const imageUrl = await uploadImage(localUri);
  if (!imageUrl) return [];
  return searchByImage(imageUrl, 1, 20);
}

export function getProductUrl(product: Product | string, platform: string = '1688'): string {
  const id = typeof product === 'string' ? product : product.id;
  const plat = typeof product === 'object' && product.platform ? product.platform : platform;
  const sourceUrl = typeof product === 'object' && product.sourceUrl
    ? product.sourceUrl
    : plat === 'taobao'
      ? `https://item.taobao.com/item.htm?id=${id}`
      : `https://detail.1688.com/offer/${id}.html`;
  return `https://sahiy.uz/GoodsDetailView?u=${encodeURIComponent(sourceUrl)}`;
}
