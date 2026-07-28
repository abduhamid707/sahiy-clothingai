import { OutfitPart } from '../services/openai';

export interface Style {
  id: string;
  name: string;
  nameUz: string;
  /** Erkaklar uchun prompt */
  prompt: string;
  /** Ayollar uchun prompt (bo'lmasa `prompt` ishlatiladi) */
  promptFemale?: string;
  image?: any;
}

export interface Product {
  id: string;
  name: string;
  image: string;
  category: string;
  price?: number;
  platform?: string;
  sourceUrl?: string;
}

export interface LookResult {
  id: string;
  style: Style;
  generatedImage: string;
  products: Product[];
  outfitParts?: OutfitPart[];
}

export type AppScreen =
  | 'start'
  | 'camera'
  | 'style-selection'
  | 'ai-generation'
  | 'result'
  | 'product-detail';
