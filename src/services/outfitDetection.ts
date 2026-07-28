import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { OutfitPart } from './outfitParts';
import { TKey, t } from '../i18n';
import { Gender } from './prefs';

// Image models do not always honor the requested 70/30 boundary exactly.
// Keep a practical safety margin before the generated extraction panel.
const MAIN_PANEL_RATIO = 0.585;
const PRODUCT_PANEL_START_RATIO = 0.7;
const ITEM_SLOTS = [
  { key: 'part.coat' as TKey, nameEn: 'Coat', file: 'item-1-coat.png', query: 'fashion coat' },
  { key: 'part.shirt' as TKey, nameEn: 'Shirt', file: 'item-2-shirt.png', query: 'fashion shirt' },
  { key: 'part.pants' as TKey, nameEn: 'Pants', file: 'item-3-pants.png', query: 'fashion pants' },
  { key: 'part.shoes' as TKey, nameEn: 'Shoes', file: 'item-4-shoes.png', query: 'fashion shoes' },
] as const;

export interface ExtractedOutfit {
  mainImageUri: string;
  rightPanelUri: string;
  outfitParts: OutfitPart[];
}

async function debugCopy(uri: string, fileName: string): Promise<string> {
  if (!__DEV__ || !FileSystem.documentDirectory) return uri;
  const directory = `${FileSystem.documentDirectory}debug/ai-outfit/`;
  const destination = `${directory}${fileName}`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  await FileSystem.deleteAsync(destination, { idempotent: true });
  await FileSystem.copyAsync({ from: uri, to: destination });
  console.log(`[AI Outfit Debug] /debug/ai-outfit/${fileName} -> ${destination}`);
  return destination;
}

async function crop(
  uri: string,
  box: { originX: number; originY: number; width: number; height: number }
): Promise<string> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ crop: box }],
    { compress: 1, format: ImageManipulator.SaveFormat.PNG }
  );
  return result.uri;
}

/** Deterministic 70/30 extraction. Intentionally makes zero AI/network calls. */
export async function extractOutfitPanels(
  generatedImageUri: string,
  gender: Gender = 'male'
): Promise<ExtractedOutfit> {
  const full = await ImageManipulator.manipulateAsync(
    generatedImageUri,
    [],
    { compress: 1, format: ImageManipulator.SaveFormat.PNG }
  );
  await debugCopy(full.uri, 'full-generated-image.png');

  const mainWidth = Math.round(full.width * MAIN_PANEL_RATIO);
  const panelStartX = Math.round(full.width * PRODUCT_PANEL_START_RATIO);
  const rightWidth = full.width - panelStartX;
  const mainImageUri = await crop(full.uri, {
    originX: 0, originY: 0, width: mainWidth, height: full.height,
  });
  const rightPanelTemp = await crop(full.uri, {
    originX: panelStartX, originY: 0, width: rightWidth, height: full.height,
  });
  const rightPanelUri = await debugCopy(rightPanelTemp, 'right-panel-crop.png');

  const outfitParts = await Promise.all(
    ITEM_SLOTS.map(async (slot, index): Promise<OutfitPart> => {
      const slotTop = Math.round((index * full.height) / ITEM_SLOTS.length);
      const slotBottom = Math.round(((index + 1) * full.height) / ITEM_SLOTS.length);
      const itemTemp = await crop(rightPanelTemp, {
        originX: 0,
        originY: slotTop,
        width: rightWidth,
        height: slotBottom - slotTop,
      });
      const croppedUri = await debugCopy(itemTemp, slot.file);
      const name = t(slot.key);
      return {
        name,
        nameEn: slot.nameEn,
        color: '',
        description: t('part.desc', { name }),
        searchQuery: `${gender === 'female' ? 'women' : 'men'} ${slot.query}`,
        topPct: index * 25,
        leftPct: 70,
        widthPct: 30,
        heightPct: 25,
        croppedUri,
      };
    })
  );

  console.log('[AI Outfit] Code-only extraction complete. No extraction AI was called.');
  return { mainImageUri, rightPanelUri, outfitParts };
}
