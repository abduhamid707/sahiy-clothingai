import { Style } from '../types';

export const FASHION_STYLES: Style[] = [
  {
    id: 'classic',
    name: 'Classic',
    nameUz: 'Rasmiy va nafis',
    prompt: 'classic elegant outfit with tailored blazer, dress shirt, and well-fitted trousers',
  },
  {
    id: 'old-money',
    name: 'Old Money',
    nameUz: 'Premium estetika',
    prompt: 'old money aesthetic outfit with cashmere sweater, polo shirt, chinos, and loafers',
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual',
    nameUz: 'Ishga va hayotga',
    prompt: 'smart casual outfit with fitted jeans, clean sneakers, and a button-down shirt',
  },
  {
    id: 'travel',
    name: 'Travel',
    nameUz: 'Sayohat uchun',
    prompt: 'stylish travel outfit with comfortable yet fashionable clothing, light jacket and versatile pants',
  },
  {
    id: 'summer',
    name: 'Summer',
    nameUz: 'Yengil va qulay',
    prompt: 'summer outfit with light linen shirt, shorts or light pants, and sandals or white sneakers',
  },
  {
    id: 'streetwear',
    name: 'Streetwear',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'modern streetwear outfit with oversized hoodie, cargo pants, and trendy sneakers',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    nameUz: 'Hashamatli',
    prompt: 'elegant modern outfit with premium coat, turtleneck, tailored pants and leather shoes',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    nameUz: 'Sodda va toza',
    prompt: 'minimalist outfit with clean lines, neutral colors, simple t-shirt and tailored pants',
  },
  {
    id: 'sporty',
    name: 'Sporty',
    nameUz: 'Faol hayot',
    prompt: 'athletic sporty outfit with joggers, performance sneakers, and a modern sport jacket',
  },
];

// V2 - Detailed styling: multi-layer, detailed fabrics, rich accessories, body-aware fit (skin undertone, hair, belly/body shape)
export const FASHION_STYLES_V2: Style[] = [
  {
    id: 'classic',
    name: 'Classic Premium',
    nameUz: 'Rasmiy va nafis',
    prompt: 'highly sophisticated classic attire. Tailored double-breasted charcoal blazer, premium Egyptian cotton dress shirt with French cuffs and cufflinks, silk tie, fine wool trousers, luxury watch, leather belt, oxford shoes. The fit, shoulder width, and jacket drape must be carefully styled to perfectly suit the person\'s face shape, hair color, skin undertone, and body proportions (belly size, height, weight) for a handsome, high-end, and extremely flattering look.',
  },
  {
    id: 'old-money',
    name: 'Old Money Premium',
    nameUz: 'Premium estetika',
    prompt: 'luxurious old money style. Premium cashmere cable-knit crewneck sweater layered over a crisp cotton polo, high-quality tailored cream chinos, luxury leather belt, suede loafers, classic luxury watch. The colors (navy, beige, cream) and drape of the sweater must harmonize beautifully with the person\'s skin undertone, hair color, and natural body frame (belly/waist shape) to look rich, elegant, and perfectly fitted.',
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual Premium',
    nameUz: 'Ishga va hayotga',
    prompt: 'contemporary smart-casual look. Premium structured linen blazer, soft-knit knitwear shirt, dark-wash premium denim jeans, clean minimal leather sneakers, designer cardholder, minimal silver watch. The collar styling, color contrast, and blazer length must be proportioned to look highly attractive and flattering on the person\'s neck length, face structure, and body build.',
  },
  {
    id: 'travel',
    name: 'Travel Premium',
    nameUz: 'Sayohat uchun',
    prompt: 'high-end comfortable travel outfit. Premium designer suede bomber jacket, soft organic cotton t-shirt, tech-fabric stretch cargo trousers, retro-running sneakers, luxury travel duffel bag, dark sunglasses. Cut and layered to perfectly fit the person\'s height, shoulder width, and body shape for a sleek, active, and flattering look.',
  },
  {
    id: 'summer',
    name: 'Summer Premium',
    nameUz: 'Yengil va qulay',
    prompt: 'breezy summer resort wear. Light linen camp-collar shirt, tailored light linen trousers, premium leather slide sandals, summer sunglasses, woven fabric bracelet. The light neutral colors and linen drape must be selected to look great against the person\'s skin tone and hair color, fitting their body frame beautifully.',
  },
  {
    id: 'streetwear',
    name: 'Streetwear Premium',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, tactical multi-pocket cargo pants, hyped high-top sneakers, silver cuban chain, designer crossbody bag. The oversized silhouette must be proportioned correctly to fit the person\'s body frame (slim or muscular or heavy-set) stylishly.',
  },
  {
    id: 'elegant',
    name: 'Elegant Premium',
    nameUz: 'Hashamatli',
    prompt: 'ultra-luxurious elegant winter/fall look. Premium double-breasted long wool coat, fine cashmere turtleneck sweater, tailored wool trousers, luxury leather dress shoes, leather gloves, luxury watch. The coat silhouette and neckline must be chosen to look extremely handsome and flattering for the person\'s face, neck, and body type.',
  },
  {
    id: 'minimal',
    name: 'Minimal Premium',
    nameUz: 'Sodda va toza',
    prompt: 'high-end minimalist look. Premium heavyweight mock-neck t-shirt, tailored minimalist trousers, clean white leather cupsole sneakers, minimal silver ring, leather watch. Colors are clean earth tones (olive, sand, off-white) that complement the person\'s skin undertone and hair color, tailored to their exact physical frame.',
  },
  {
    id: 'sporty',
    name: 'Sporty Premium',
    nameUz: 'Faol hayot',
    prompt: 'premium athletic sportswear. High-tech breathable quarter-zip pullover, premium athletic jogger pants with zipper pockets, performance running sneakers, fitness smart watch, sports gym bag. The athletic fit must contour the person\'s physique, accommodating their body shape to look fit, active, and energized.',
  },
];

// V3 - Detailed styling + photorealistic matching background replacement
export const FASHION_STYLES_3: Style[] = [
  {
    id: 'classic',
    name: 'Classic Cinematic',
    nameUz: 'Rasmiy va nafis',
    prompt: 'highly sophisticated classic attire. Tailored double-breasted charcoal blazer, premium Egyptian cotton dress shirt with French cuffs and cufflinks, silk tie, fine wool trousers, luxury watch, leather belt, oxford shoes. The fit must suit the person\'s face shape, hair color, skin undertone, and body proportions. [BACKGROUND_MODE: REPLACE] Set inside a luxurious modern high-end office lobby, warm professional studio lighting, editorial portrait atmosphere.',
  },
  {
    id: 'old-money',
    name: 'Old Money Cinematic',
    nameUz: 'Premium estetika',
    prompt: 'luxurious old money style. Premium cashmere cable-knit crewneck sweater layered over a crisp cotton polo, high-quality tailored cream chinos, luxury leather belt, suede loafers, classic luxury watch. The styling must harmonize with the person\'s skin undertone, hair, and body frame. [BACKGROUND_MODE: REPLACE] Set on a sunny terrace of a premium golf club or yacht club resort with lush green lawns and marble floors.',
  },
  {
    id: 'smart-casual',
    name: 'Smart Casual Cinematic',
    nameUz: 'Ishga va hayotga',
    prompt: 'contemporary smart-casual look. Premium structured linen blazer, soft-knit knitwear shirt, dark-wash premium denim jeans, clean minimal leather sneakers, designer cardholder, minimal silver watch. Flattering on the person\'s face and body shape. [BACKGROUND_MODE: REPLACE] Set in a modern, stylish loft coffee shop with warm ambient lighting and soft-focus background.',
  },
  {
    id: 'travel',
    name: 'Travel Cinematic',
    nameUz: 'Sayohat uchun',
    prompt: 'high-end comfortable travel outfit. Premium designer suede bomber jacket, soft organic cotton t-shirt, tech-fabric stretch cargo trousers, retro-running sneakers, luxury travel duffel bag, dark sunglasses. Flattering look. [BACKGROUND_MODE: REPLACE] Set inside a modern airport terminal lounge with huge glass windows showing airplanes in the background.',
  },
  {
    id: 'summer',
    name: 'Summer Cinematic',
    nameUz: 'Yengil va qulay',
    prompt: 'breezy summer resort wear. Light linen camp-collar shirt, tailored light linen trousers, premium leather slide sandals, summer sunglasses, woven fabric bracelet. Look great against skin tone and hair color. [BACKGROUND_MODE: REPLACE] Set on a sunny beach path at sunset, with palm trees and ocean waves in a warm tropical background.',
  },
  {
    id: 'streetwear',
    name: 'Streetwear Cinematic',
    nameUz: 'Ko\'cha uslubi',
    prompt: 'hypebeast streetwear fashion. Oversized heavy-knit hoodie with graphic print, tactical multi-pocket cargo pants, hyped high-top sneakers, silver cuban chain, designer crossbody bag. Silhouetted correctly to fit body frame. [BACKGROUND_MODE: REPLACE] Set in a neon-lit futuristic street alley at night with colorful graffiti and wet pavement reflections.',
  },
  {
    id: 'elegant',
    name: 'Elegant Cinematic',
    nameUz: 'Hashamatli',
    prompt: 'ultra-luxurious elegant winter/fall look. Premium double-breasted long wool coat, fine cashmere turtleneck sweater, tailored wool trousers, luxury leather dress shoes, leather gloves, luxury watch. Flatters face and body type. [BACKGROUND_MODE: REPLACE] Set in a snowy, beautifully lit Parisian street at night with classic historical architecture.',
  },
  {
    id: 'minimal',
    name: 'Minimal Cinematic',
    nameUz: 'Sodda va toza',
    prompt: 'high-end minimalist look. Premium heavyweight mock-neck t-shirt, tailored minimalist trousers, clean white leather cupsole sneakers, minimal silver ring, leather watch. Complements skin undertone and body frame. [BACKGROUND_MODE: REPLACE] Set in an architectural concrete art gallery with clean lines, large skylight, and minimalist modern art.',
  },
  {
    id: 'sporty',
    name: 'Sporty Cinematic',
    nameUz: 'Faol hayot',
    prompt: 'premium athletic sportswear. High-tech breathable quarter-zip pullover, premium athletic jogger pants with zipper pockets, performance running sneakers, fitness smart watch, sports gym bag. Contours physique. [BACKGROUND_MODE: REPLACE] Set in a sleek modern fitness center or an indoor running track with dynamic neon lighting.',
  },
];

// Alias for backwards compatibility
export const FASHION_STYLES_V3 = FASHION_STYLES_3;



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
