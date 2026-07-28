import { Style } from '../types';

// Har bir uslubda `prompt` — erkaklar uchun, `promptFemale` — ayollar uchun.
// Ayollar promptlari nafis, premium va andishali (modest) uslubda yozilgan.
export const FASHION_STYLES: Style[] = [
  {
    id: 'classic',
    name: 'Classic',
    nameUz: 'Rasmiy va nafis',
    prompt: 'classic elegant outfit with tailored blazer, dress shirt, and well-fitted trousers',
    promptFemale: "classic elegant women's outfit with a tailored blazer, silk blouse with a modest neckline, and well-fitted trousers or a below-the-knee pencil skirt with elegant low-heel shoes",
  },
  {
    id: 'old-money',
    name: 'Old Money',
    nameUz: 'Premium estetika',
    prompt: 'old money aesthetic outfit with cashmere sweater, polo shirt, chinos, and loafers',
    promptFemale: "old money aesthetic women's outfit with a cashmere sweater layered over a silk shirt, tailored cream wide-leg trousers, leather belt and suede loafers",
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual',
    nameUz: 'Ishga va hayotga',
    prompt: 'smart casual outfit with fitted jeans, clean sneakers, and a button-down shirt',
    promptFemale: "smart casual women's outfit with well-fitted straight-leg jeans, clean minimal sneakers, a soft knit top and a light blazer",
  },
  {
    id: 'travel',
    name: 'Travel',
    nameUz: 'Sayohat uchun',
    prompt: 'stylish travel outfit with comfortable yet fashionable clothing, light jacket and versatile pants',
    promptFemale: "stylish women's travel outfit with comfortable yet fashionable clothing, a light jacket, versatile wide-leg trousers and comfortable sneakers",
  },
  {
    id: 'summer',
    name: 'Summer',
    nameUz: 'Yengil va qulay',
    prompt: 'summer outfit with light linen shirt, shorts or light pants, and sandals or white sneakers',
    promptFemale: "summer women's outfit with a light linen shirt, a flowing midi skirt or light linen trousers, and elegant flat sandals or white sneakers",
  },
  {
    id: 'streetwear',
    name: 'Streetwear',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'modern streetwear outfit with oversized hoodie, cargo pants, and trendy sneakers',
    promptFemale: "modern women's streetwear outfit with an oversized hoodie, wide cargo pants, and trendy chunky sneakers",
  },
  {
    id: 'elegant',
    name: 'Elegant',
    nameUz: 'Hashamatli',
    prompt: 'elegant modern outfit with premium coat, turtleneck, tailored pants and leather shoes',
    promptFemale: "elegant modern women's outfit with a premium long coat, fine turtleneck, tailored trousers or a long midi skirt and leather boots",
  },
  {
    id: 'minimal',
    name: 'Minimal',
    nameUz: 'Sodda va toza',
    prompt: 'minimalist outfit with clean lines, neutral colors, simple t-shirt and tailored pants',
    promptFemale: "minimalist women's outfit with clean lines, neutral colors, a simple long-sleeve top and tailored straight trousers",
  },
  {
    id: 'sporty',
    name: 'Sporty',
    nameUz: 'Faol hayot',
    prompt: 'athletic sporty outfit with joggers, performance sneakers, and a modern sport jacket',
    promptFemale: "athletic sporty women's outfit with joggers or full-length leggings worn with a longline sport top, performance sneakers, and a modern sport jacket",
  },
];

// V2 - Detailed styling: multi-layer, detailed fabrics, rich accessories, body-aware fit (skin undertone, hair, belly/body shape)
export const FASHION_STYLES_V2: Style[] = [
  {
    id: 'classic',
    name: 'Classic Premium',
    nameUz: 'Rasmiy va nafis',
    prompt: 'highly sophisticated classic attire. Tailored double-breasted charcoal blazer, premium Egyptian cotton dress shirt with French cuffs and cufflinks, silk tie, fine wool trousers, luxury watch, leather belt, oxford shoes. The fit, shoulder width, and jacket drape must be carefully styled to perfectly suit the person\'s face shape, hair color, skin undertone, and body proportions (belly size, height, weight) for a handsome, high-end, and extremely flattering look.',
    promptFemale: "highly sophisticated classic women's attire. Impeccably tailored single-breasted charcoal or navy blazer with softly structured shoulders, premium silk blouse with a modest high neckline, high-waisted fine wool trousers or a below-the-knee pencil skirt, slim leather belt, delicate gold jewellery, structured leather handbag, elegant pointed leather pumps or low block-heel shoes. The cut, shoulder line and waist definition must be styled to perfectly suit the woman's face shape, hair color, skin undertone and body proportions (waist, hips, height, weight) for a graceful, refined, high-end and extremely flattering look. Keep the styling modest and covered — no revealing cuts, no short hemlines.",
  },
  {
    id: 'old-money',
    name: 'Old Money Premium',
    nameUz: 'Premium estetika',
    prompt: 'luxurious old money style. Premium cashmere cable-knit crewneck sweater layered over a crisp cotton polo, high-quality tailored cream chinos, luxury leather belt, suede loafers, classic luxury watch. The colors (navy, beige, cream) and drape of the sweater must harmonize beautifully with the person\'s skin undertone, hair color, and natural body frame (belly/waist shape) to look rich, elegant, and perfectly fitted.',
    promptFemale: "luxurious old money women's style. Premium cashmere cable-knit sweater layered over a crisp silk shirt, high-quality tailored cream or camel wide-leg trousers, fine leather belt, quilted leather handbag, suede loafers, classic slim watch and pearl earrings. The palette (navy, beige, cream, camel) and the drape of the knit must harmonize beautifully with the woman's skin undertone, hair color and natural body frame (waist and hip shape) to look rich, understated, elegant and perfectly fitted. Modest, fully covered and refined throughout.",
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual Premium',
    nameUz: 'Ishga va hayotga',
    prompt: 'contemporary smart-casual look. Premium structured linen blazer, soft-knit knitwear shirt, dark-wash premium denim jeans, clean minimal leather sneakers, designer cardholder, minimal silver watch. The collar styling, color contrast, and blazer length must be proportioned to look highly attractive and flattering on the person\'s neck length, face structure, and body build.',
    promptFemale: "contemporary women's smart-casual look. Premium structured linen blazer, soft-knit top with a modest neckline, dark-wash premium straight-leg denim jeans, clean minimal leather sneakers or loafers, structured leather tote bag, minimal silver watch and fine jewellery. The neckline styling, color contrast and blazer length must be proportioned to look highly elegant and flattering on the woman's neck length, face structure and body build.",
  },
  {
    id: 'travel',
    name: 'Travel Premium',
    nameUz: 'Sayohat uchun',
    prompt: 'high-end comfortable travel outfit. Premium designer suede bomber jacket, soft organic cotton t-shirt, tech-fabric stretch cargo trousers, retro-running sneakers, luxury travel duffel bag, dark sunglasses. Cut and layered to perfectly fit the person\'s height, shoulder width, and body shape for a sleek, active, and flattering look.',
    promptFemale: "high-end comfortable women's travel outfit. Premium designer suede or soft leather bomber jacket, fine organic cotton long-sleeve top, tech-fabric stretch wide-leg trousers, retro-running sneakers, luxury travel duffel bag, elegant sunglasses, light scarf. Cut and layered to perfectly fit the woman's height, shoulder width and body shape for a sleek, comfortable and flattering travel look with modest coverage.",
  },
  {
    id: 'summer',
    name: 'Summer Premium',
    nameUz: 'Yengil va qulay',
    prompt: 'breezy summer resort wear. Light linen camp-collar shirt, tailored light linen trousers, premium leather slide sandals, summer sunglasses, woven fabric bracelet. The light neutral colors and linen drape must be selected to look great against the person\'s skin tone and hair color, fitting their body frame beautifully.',
    promptFemale: "breezy women's summer resort wear. Light linen camp-collar shirt or airy long-sleeve blouse, flowing linen midi skirt or tailored light linen trousers, premium leather flat sandals, straw bag, summer sunglasses, woven bracelet. The light neutral colors and linen drape must be selected to look beautiful against the woman's skin tone and hair color and to fit her body frame gracefully, staying airy yet modest and fully covered.",
  },
  {
    id: 'streetwear',
    name: 'Streetwear Premium',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, tactical multi-pocket cargo pants, hyped high-top sneakers, silver cuban chain, designer crossbody bag. The oversized silhouette must be proportioned correctly to fit the person\'s body frame (slim or muscular or heavy-set) stylishly.',
    promptFemale: "women's hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, wide tactical multi-pocket cargo pants, hyped chunky high-top sneakers, silver chain, designer crossbody bag, cap. The oversized silhouette must be proportioned correctly to fit the woman's body frame stylishly while keeping her fully covered and modest.",
  },
  {
    id: 'elegant',
    name: 'Elegant Premium',
    nameUz: 'Hashamatli',
    prompt: 'ultra-luxurious elegant winter/fall look. Premium double-breasted long wool coat, fine cashmere turtleneck sweater, tailored wool trousers, luxury leather dress shoes, leather gloves, luxury watch. The coat silhouette and neckline must be chosen to look extremely handsome and flattering for the person\'s face, neck, and body type.',
    promptFemale: "ultra-luxurious elegant women's winter/fall look. Premium long belted wool coat, fine cashmere turtleneck sweater, tailored wool trousers or a long midi skirt, luxury leather knee-high boots, leather gloves, structured handbag, elegant watch. The coat silhouette and neckline must be chosen to look extremely graceful and flattering for the woman's face, neck and body type, with a modest and refined overall look.",
  },
  {
    id: 'minimal',
    name: 'Minimal Premium',
    nameUz: 'Sodda va toza',
    prompt: 'high-end minimalist look. Premium heavyweight mock-neck t-shirt, tailored minimalist trousers, clean white leather cupsole sneakers, minimal silver ring, leather watch. Colors are clean earth tones (olive, sand, off-white) that complement the person\'s skin undertone and hair color, tailored to their exact physical frame.',
    promptFemale: "high-end women's minimalist look. Premium heavyweight mock-neck long-sleeve top, tailored minimalist straight trousers, clean white leather sneakers or minimal leather flats, delicate silver jewellery, structured leather bag. Colors are clean earth tones (olive, sand, off-white) that complement the woman's skin undertone and hair color, tailored to her exact physical frame with calm, modest coverage.",
  },
  {
    id: 'sporty',
    name: 'Sporty Premium',
    nameUz: 'Faol hayot',
    prompt: 'premium athletic sportswear. High-tech breathable quarter-zip pullover, premium athletic jogger pants with zipper pockets, performance running sneakers, fitness smart watch, sports gym bag. The athletic fit must contour the person\'s physique, accommodating their body shape to look fit, active, and energized.',
    promptFemale: "premium women's athletic sportswear. High-tech breathable quarter-zip pullover, premium athletic jogger pants or full-length leggings worn with a longline sport top, performance running sneakers, fitness smart watch, sports gym bag. The athletic fit must follow the woman's physique to look fit, active and energized while remaining fully covered, modest and comfortable.",
  },
];

// V3 - Detailed styling + photorealistic matching background replacement
export const FASHION_STYLES_3: Style[] = [
  {
    id: 'classic',
    name: 'Classic Cinematic',
    nameUz: 'Rasmiy va nafis',
    prompt: 'highly sophisticated classic attire. Tailored double-breasted charcoal blazer, premium Egyptian cotton dress shirt with French cuffs and cufflinks, silk tie, fine wool trousers, luxury watch, leather belt, oxford shoes. The fit must suit the person\'s face shape, hair color, skin undertone, and body proportions. [BACKGROUND_MODE: REPLACE] Set inside a luxurious modern high-end office lobby, warm professional studio lighting, editorial portrait atmosphere.',
    promptFemale: "highly sophisticated classic women's attire. Tailored navy or charcoal blazer, premium silk blouse with a modest neckline, high-waisted fine wool trousers or a below-the-knee pencil skirt, delicate gold jewellery, structured handbag, elegant low-heel leather shoes. The fit must suit the woman's face shape, hair color, skin undertone and body proportions, staying modest and fully covered. [BACKGROUND_MODE: REPLACE] Set inside a luxurious modern high-end office lobby, warm professional studio lighting, editorial portrait atmosphere.",
  },
  {
    id: 'old-money',
    name: 'Old Money Cinematic',
    nameUz: 'Premium estetika',
    prompt: 'luxurious old money style. Premium cashmere cable-knit crewneck sweater layered over a crisp cotton polo, high-quality tailored cream chinos, luxury leather belt, suede loafers, classic luxury watch. The styling must harmonize with the person\'s skin undertone, hair, and body frame. [BACKGROUND_MODE: REPLACE] Set on a sunny terrace of a premium golf club or yacht club resort with lush green lawns and marble floors.',
    promptFemale: "luxurious old money women's style. Premium cashmere sweater layered over a crisp silk shirt, tailored cream or camel wide-leg trousers, fine leather belt, quilted leather handbag, suede loafers, pearl earrings. The styling must harmonize with the woman's skin undertone, hair and body frame, modest and refined. [BACKGROUND_MODE: REPLACE] Set on a sunny terrace of a premium golf club or yacht club resort with lush green lawns and marble floors.",
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual Cinematic',
    nameUz: 'Ishga va hayotga',
    prompt: 'contemporary smart-casual look. Premium structured linen blazer, soft-knit knitwear shirt, dark-wash premium denim jeans, clean minimal leather sneakers, designer cardholder, minimal silver watch. Flattering on the person\'s face and body shape. [BACKGROUND_MODE: REPLACE] Set in a modern, stylish loft coffee shop with warm ambient lighting and soft-focus background.',
    promptFemale: "contemporary women's smart-casual look. Premium structured linen blazer, soft-knit top with a modest neckline, dark-wash premium straight-leg jeans, clean minimal leather sneakers or loafers, structured leather tote, minimal silver watch. Flattering on the woman's face and body shape. [BACKGROUND_MODE: REPLACE] Set in a modern, stylish loft coffee shop with warm ambient lighting and soft-focus background.",
  },
  {
    id: 'travel',
    name: 'Travel Cinematic',
    nameUz: 'Sayohat uchun',
    prompt: 'high-end comfortable travel outfit. Premium designer suede bomber jacket, soft organic cotton t-shirt, tech-fabric stretch cargo trousers, retro-running sneakers, luxury travel duffel bag, dark sunglasses. Flattering look. [BACKGROUND_MODE: REPLACE] Set inside a modern airport terminal lounge with huge glass windows showing airplanes in the background.',
    promptFemale: "high-end comfortable women's travel outfit. Premium designer suede bomber jacket, fine cotton long-sleeve top, tech-fabric stretch wide-leg trousers, retro-running sneakers, luxury travel duffel bag, elegant sunglasses and a light scarf. Flattering and modest. [BACKGROUND_MODE: REPLACE] Set inside a modern airport terminal lounge with huge glass windows showing airplanes in the background.",
  },
  {
    id: 'summer',
    name: 'Summer Cinematic',
    nameUz: 'Yengil va qulay',
    prompt: 'breezy summer resort wear. Light linen camp-collar shirt, tailored light linen trousers, premium leather slide sandals, summer sunglasses, woven fabric bracelet. Look great against skin tone and hair color. [BACKGROUND_MODE: REPLACE] Set on a sunny beach path at sunset, with palm trees and ocean waves in a warm tropical background.',
    promptFemale: "breezy women's summer resort wear. Light linen shirt or airy long-sleeve blouse, flowing linen midi skirt or light linen trousers, premium leather flat sandals, straw bag, summer sunglasses. Airy yet modest, looking great against her skin tone and hair color. [BACKGROUND_MODE: REPLACE] Set on a sunny beach path at sunset, with palm trees and ocean waves in a warm tropical background.",
  },
  {
    id: 'streetwear',
    name: 'Streetwear Cinematic',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, tactical multi-pocket cargo pants, hyped high-top sneakers, silver cuban chain, designer crossbody bag. Silhouetted correctly to fit body frame. [BACKGROUND_MODE: REPLACE] Set in a neon-lit futuristic street alley at night with colorful graffiti and wet pavement reflections.',
    promptFemale: "women's hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, wide cargo pants, chunky high-top sneakers, silver chain, designer crossbody bag, cap. Silhouetted correctly to fit her body frame while staying fully covered. [BACKGROUND_MODE: REPLACE] Set in a neon-lit futuristic street alley at night with colorful graffiti and wet pavement reflections.",
  },
  {
    id: 'elegant',
    name: 'Elegant Cinematic',
    nameUz: 'Hashamatli',
    prompt: 'ultra-luxurious elegant winter/fall look. Premium double-breasted long wool coat, fine cashmere turtleneck sweater, tailored wool trousers, luxury leather dress shoes, leather gloves, luxury watch. Flatters face and body type. [BACKGROUND_MODE: REPLACE] Set in a snowy, beautifully lit Parisian street at night with classic historical architecture.',
    promptFemale: "ultra-luxurious elegant women's winter/fall look. Premium long belted wool coat, fine cashmere turtleneck, tailored wool trousers or a long midi skirt, luxury leather knee-high boots, leather gloves, structured handbag. Graceful, modest and flattering for her face and body type. [BACKGROUND_MODE: REPLACE] Set in a snowy, beautifully lit Parisian street at night with classic historical architecture.",
  },
  {
    id: 'minimal',
    name: 'Minimal Cinematic',
    nameUz: 'Sodda va toza',
    prompt: 'high-end minimalist look. Premium heavyweight mock-neck t-shirt, tailored minimalist trousers, clean white leather cupsole sneakers, minimal silver ring, leather watch. Complements skin undertone and body frame. [BACKGROUND_MODE: REPLACE] Set in an architectural concrete art gallery with clean lines, large skylight, and minimalist modern art.',
    promptFemale: "high-end women's minimalist look. Premium heavyweight mock-neck long-sleeve top, tailored minimalist straight trousers, clean white leather sneakers or minimal flats, delicate silver jewellery, structured leather bag. Complements her skin undertone and body frame, calm and modest. [BACKGROUND_MODE: REPLACE] Set in an architectural concrete art gallery with clean lines, large skylight, and minimalist modern art.",
  },
  {
    id: 'sporty',
    name: 'Sporty Cinematic',
    nameUz: 'Faol hayot',
    prompt: 'premium athletic sportswear. High-tech breathable quarter-zip pullover, premium athletic jogger pants with zipper pockets, performance running sneakers, fitness smart watch, sports gym bag. Contours physique. [BACKGROUND_MODE: REPLACE] Set in a sleek modern fitness center or an indoor running track with dynamic neon lighting.',
    promptFemale: "premium women's athletic sportswear. High-tech breathable quarter-zip pullover, athletic jogger pants or full-length leggings with a longline sport top, performance running sneakers, fitness smart watch, sports gym bag. Follows her physique while staying fully covered and modest. [BACKGROUND_MODE: REPLACE] Set in a sleek modern fitness center or an indoor running track with dynamic neon lighting.",
  },
];

// Alias for backwards compatibility
export const FASHION_STYLES_V3 = FASHION_STYLES_3;

/** Tanlangan uslub, daraja (v1/v2/v3) va jinsga mos promptni qaytaradi. */
export function resolveStylePrompt(
  style: Style,
  level: 'v1' | 'v2' | 'v3',
  gender: 'male' | 'female'
): string {
  const table =
    level === 'v3' ? FASHION_STYLES_3 : level === 'v2' ? FASHION_STYLES_V2 : FASHION_STYLES;
  const match = table.find((item) => item.id === style.id) ?? style;
  if (gender === 'female' && match.promptFemale) return match.promptFemale;
  return match.prompt;
}

export const COLORS = {
  primary: '#0A2937',
  primaryHover: '#0D3545',
  secondary: '#155871',
  teal: '#134E5E',
  accent: '#1E546C',
  border: '#214354',
  darkNavy: '#001B26',
  deepBlue: '#0D384C',
  modalBlue: '#0F3445',

  goldDark: '#936A2D',
  goldCream: '#FAECC9',
  goldMid: '#DDB96C',
  goldPale: '#FCE6C7',
  goldHoverDark: '#7A5825',
  goldBright: '#F4D589',
  goldHoverMid: '#C5A55E',
  goldBronze: '#B27533',

  white: '#FFFFFF',
  text: '#1A1A1A',
  textDark: '#1C1C1C',
  textGray: '#808080',
  textMuted: '#8C8C8C',
  textBody: '#4F4F4F',
  oldPrice: '#9CA3AF',
  gray200: '#D0D0D0',
  imageBg: '#F5F5F5',
  inputBg: '#F3F4F6',
  lightBg: '#F8FAFC',
  brandGray: '#F1F5F9',
  brandLight: '#E8F1F5',

  bg: '#0A2937',
  background: '#0A2937',
  surface: '#0D3545',
  surfaceLight: '#155871',
  textLight: '#FAECC9',
  textSecondary: '#9CA3AF',
};

// Gradient tuples typed for expo-linear-gradient (needs ≥2 elements)
type G2 = [string, string];
type G3 = [string, string, string];
type G4 = [string, string, string, string];
type L4 = [number, number, number, number];

export const GOLD = {
  dark: '#936A2D',
  mid: '#DDB96C',
  light: '#FAECC9',
  pale: '#FCE6C7',
  bright: '#F4D589',
  bronze: '#B27533',
  btnGradient: ['#936A2D', '#FAECC9', '#DDB96C', '#FCE6C7'] as G4,
  btnLocations: [0, 0.33, 0.66, 1] as L4,
  smallGradient: ['#936A2D', '#DDB96C'] as G2,
  progressGradient: ['#936A2D', '#FAECC9', '#DDB96C'] as G3,
  premiumGradient: ['#936A2D', '#FAECC9', '#DDB96C', '#FCE6C7'] as G4,
  hoverGradient: ['#7A5825', '#F4D589', '#C5A55E'] as G3,
  textGradient: ['#936A2D', '#DDB96C', '#FAECC9', '#936A2D'] as G4,
};
