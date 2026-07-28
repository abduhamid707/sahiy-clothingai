import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { extractOutfitPanels } from './outfitDetection';
import { Gender } from './prefs';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export {
  OutfitPart,
  OUTFIT_IMG_W,
  OUTFIT_IMG_H,
  OUTFIT_IMG_ASPECT,
  normalizeOutfitPart,
  filterAndSortParts,
  getOutfitCropStyle,
  getCategory,
} from './outfitParts';

async function photoToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:image/')) {
    const base64 = uri.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    if (base64) return base64;
  }

  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1024 } }],
      { base64: true, compress: 0.85, format: ImageManipulator.SaveFormat.JPEG }
    );
    if (result.base64) return result.base64;
  } catch (manipError) {
    console.warn('ImageManipulator failed, attempting direct FileSystem base64 read:', manipError);
    try {
      const base64Data = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (base64Data) return base64Data;
    } catch (fsError) {
      console.error('FileSystem direct read also failed:', fsError);
    }
  }
  throw new Error('BASE64_CONVERSION_FAILED');
}

function buildGenderContract(gender: Gender): string {
  if (gender === 'female') {
    return `TARGET GENDER — WOMAN (explicitly selected by the user, do not infer it from the photo):
- Dress the person in a women's version of the requested style.
- Reinterpret every requested garment as its refined women's counterpart (women's coats, blazers with a softer shoulder, blouses, knitwear, tailored trousers or midi skirts, ladies' shoes, handbag and fine jewellery).
- Cut and proportion each piece for a female body: defined waist, hip line, sleeve and hem length made for women's sizing.
- Keep the look elegant, premium and culturally appropriate: modest necklines, covered shoulders, sleeves, hemlines below the knee, no tight, sheer or revealing styling.
- If she wears a headscarf or any head covering in the photo, keep it exactly and style the whole outfit coherently around it (matching colours, long sleeves, longer hemlines).
- Style the hair, footwear and accessories as a women's editorial fashion shoot, not as a men's look.
- Absolutely DO NOT dress her in masculine/men's clothing, men's shoes or men's accessories.`;
  }
  return `TARGET GENDER — MAN (explicitly selected by the user, do not infer it from the photo):
- Dress the person in a men's version of the requested style, keeping the original cuts and design direction.
- Absolutely DO NOT dress him in feminine/women's clothing.`;
}

function buildPrompt(stylePrompt: string, gender: Gender): string {
  const replaceBackground = stylePrompt.includes('[BACKGROUND_MODE: REPLACE]');
  const sceneContract = replaceBackground
    ? `BACKGROUND MODE — EDITORIAL REPLACEMENT:
- Replace only the environment/background as requested in the style direction.
- Keep the person's original pose, camera angle, body proportions, face, hair, and identity unchanged.
- Re-light the new environment and outfit coherently, but do not beautify or reshape the person.
- Match perspective, contact shadows, light direction, and color temperature photorealistically.`
    : `BACKGROUND MODE — PRESERVE:
- Preserve the original scene and background.
- Do not replace, redesign, blur, or stylize the environment.`;

  return `TASK: Perform a photorealistic VIRTUAL TRY-ON, then create ONE final 1024x1536 portrait composite image for an automated outfit-search pipeline.

${buildGenderContract(gender)}
- Requested style direction: ${stylePrompt}

PRIMARY GOAL — THE PERSON MUST ACTUALLY WEAR THE NEW OUTFIT:
- Completely remove and replace ALL original visible clothing and footwear.
- Dress the person in this new style: ${stylePrompt}
- The new garments must be visibly worn on the person's body with correct anatomy, fit, fabric drape, folds, lighting, shadows, and occlusion.
- Preserve the person's identity, face, hair, natural skin, real body shape and proportions, pose, and hands.
- DO NOT preserve, copy, recolor, or reuse the original shirt, polo, sweater, jacket, pants, or shoes.
- The result is invalid if the left panel still shows any original garment.
- The result is invalid if catalog products appear on the right but are not being worn by the person on the left.
- Before returning the image, verify that every right-panel product corresponds exactly to a newly worn garment in the left panel.

MACHINE-READABLE LAYOUT (exact):
- LEFT 70% (x=0% to 70%): one full-body styled photograph of the input person.
- RIGHT 30% (x=70% to 100%): a clean white product-extraction panel with exactly FOUR equal-height slots.
- Slot 1 (top 25%): standalone outerwear/coat.
- Slot 2 (25%-50%): standalone shirt/top.
- Slot 3 (50%-75%): standalone pants/bottom.
- Slot 4 (bottom 25%): standalone pair of shoes.

RIGHT PANEL EXTRACTION CONTRACT:
- Reconstruct every garment as a complete standalone ecommerce catalog product image.
- Center the full item with comfortable white margin; nothing may be clipped.
- Use a pure white or clean near-white background.
- Product only: no person, mannequin, body, face, torso, arms, hands, legs, feet, skin, hair, or original background.
- ABSOLUTELY DO NOT crop, copy, or cut pixels from the person's body.
- Do not show worn garments. Re-render each item flat-lay or ghost-mannequin style.
- No text, labels, captions, borders, dividers, logos, watermarks, UI, cards, or decorations.
- Keep each item entirely inside its own slot and do not merge items across slots.

LEFT PANEL IDENTITY CONTRACT:
- Preserve the input face, expression, eyes, mouth, skin texture, hair, age, and identity exactly.
- No beautification, smoothing, or face enhancement.
- Show the complete person from head to shoes; extend the scene naturally if needed.
- CHANGE CLOTHING AND FOOTWEAR ONLY. Identity preservation must never be interpreted as preserving the original clothes.

${sceneContract}

The four right-panel items must exactly match the outfit worn in the left panel.
Return only the single finished 70/30 composite image.`;
}

async function generateLookWithGemini(
  userPhotoUri: string,
  stylePrompt: string,
  gender: Gender
): Promise<string> {
  if (!GEMINI_API_KEY) throw new Error('GEMINI_KEY_MISSING');
  const base64 = await photoToBase64(userPhotoUri);

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': GEMINI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemini-3.1-flash-image',
        input: [
          { type: 'text', text: buildPrompt(stylePrompt, gender) },
          { type: 'image', mime_type: 'image/jpeg', data: base64 },
        ],
      }),
    });
    if (response.ok) {
      const data = await response.json();
      const image = data.output_image?.data ??
        (data.steps ?? []).flatMap((step: any) => step.content ?? [])
          .find((content: any) => content.type === 'image')?.data;
      if (image) return `data:image/png;base64,${image}`;
    } else {
      console.warn('Gemini Interactions API failed:', response.status);
    }
  } catch (error) {
    console.warn('Gemini Interactions API error:', error);
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: buildPrompt(stylePrompt, gender) },
          { inline_data: { mime_type: 'image/jpeg', data: base64 } },
        ] }],
        generationConfig: { responseModalities: ['IMAGE'], temperature: 1 },
      }),
    }
  );
  if (!response.ok) throw new Error(`GEMINI_ERROR:${response.status}`);
  const data = await response.json();
  const imagePart = (data.candidates?.[0]?.content?.parts ?? []).find((part: any) =>
    part.inlineData?.mimeType?.startsWith('image/') ||
    part.inline_data?.mime_type?.startsWith('image/')
  );
  if (!imagePart) throw new Error('GEMINI_NO_IMAGE');
  const image = imagePart.inlineData ?? imagePart.inline_data;
  return `data:${image.mimeType ?? image.mime_type};base64,${image.data}`;
}

async function persistGeneratedImage(uri: string): Promise<string> {
  const saved = await ImageManipulator.manipulateAsync(
    uri, [], { format: ImageManipulator.SaveFormat.PNG, compress: 1 }
  );
  console.log(`[AI Outfit] Generated composite: ${saved.uri}`);
  return saved.uri;
}

export async function generateLook(
  userPhotoUri: string,
  stylePrompt: string,
  gender: Gender = 'male'
): Promise<string> {
  if (GEMINI_API_KEY) {
    try {
      return await persistGeneratedImage(
        await generateLookWithGemini(userPhotoUri, stylePrompt, gender)
      );
    } catch (error) {
      console.warn('Gemini generation failed; using OpenAI fallback:', error);
    }
  }

  if (!OPENAI_API_KEY) throw new Error('OPENAI_KEY_MISSING');
  const formData = new FormData();
  formData.append('image', { uri: userPhotoUri, type: 'image/jpeg', name: 'photo.jpg' } as any);
  formData.append('model', 'gpt-image-1');
  formData.append('prompt', buildPrompt(stylePrompt, gender));
  formData.append('size', '1024x1536');
  formData.append('quality', 'high');
  formData.append('input_fidelity', 'high');

  const response = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: formData,
  });
  if (!response.ok) {
    const error = await response.text();
    if (/billing_hard_limit/i.test(error)) throw new Error('OPENAI_BILLING_LIMIT');
    if (/insufficient_quota|exceeded|quota/i.test(error)) throw new Error('OPENAI_QUOTA');
    throw new Error(`OPENAI_ERROR:${response.status}`);
  }
  const data = await response.json();
  const result = data.data[0];
  return persistGeneratedImage(result.b64_json
    ? `data:image/png;base64,${result.b64_json}`
    : result.url);
}

export function analyzeOutfitParts(generatedImageUri: string, gender: Gender = 'male') {
  return extractOutfitPanels(generatedImageUri, gender);
}
