import type { ThemeId, ThemePalette } from '../types';

export const THEMES: Record<ThemeId, ThemePalette> = {
  classic: {
    id: 'classic',
    label: 'Classic Holiday',
    tagline: 'Emerald pine, crimson & gold ornaments, radiant star',
    bg: '#050508',
    accentHex: '#35f284',
    secondaryHex: '#ffd859',
    foliagePrimary: [34, 214, 108],
    foliageSecondary: [18, 150, 78],
    foliageHighlight: [120, 255, 172],
    letterColor: [215, 255, 228],
    starCore: [255, 244, 175],
    starGlow: [255, 204, 56],
    trunk: [184, 118, 62],
    snow: [218, 236, 255],
    ornaments: [
      [255, 68, 88],   // Festive crimson
      [255, 214, 68],  // Warm gold
      [64, 232, 255],  // Icy cyan
      [255, 132, 224], // Candy pink
    ],
    garland: [255, 225, 122],
    giftBoxes: [
      { box: [232, 58, 76], ribbon: [255, 222, 89] },
      { box: [42, 172, 245], ribbon: [245, 250, 255] },
      { box: [238, 178, 46], ribbon: [235, 54, 72] },
      { box: [158, 82, 245], ribbon: [110, 250, 190] },
    ],
    glitchIntensity: 0,
    bloomStrength: 1.0,
  },

  aurora: {
    id: 'aurora',
    label: 'Frost & Aurora',
    tagline: 'Icy cyan, electric blue, crisp snow & polar violet',
    bg: '#050508',
    accentHex: '#4df3ff',
    secondaryHex: '#b48eff',
    foliagePrimary: [56, 224, 255],
    foliageSecondary: [46, 128, 245],
    foliageHighlight: [214, 252, 255],
    letterColor: [240, 253, 255],
    starCore: [238, 252, 255],
    starGlow: [112, 238, 255],
    trunk: [120, 152, 194],
    snow: [226, 246, 255],
    ornaments: [
      [186, 130, 255], // Aurora violet
      [255, 255, 255], // Pure frost
      [82, 255, 212],  // Polar mint
      [112, 168, 255], // Glacial sapphire
    ],
    garland: [192, 245, 255],
    giftBoxes: [
      { box: [68, 148, 255], ribbon: [224, 252, 255] },
      { box: [152, 102, 255], ribbon: [98, 248, 255] },
      { box: [44, 206, 224], ribbon: [255, 255, 255] },
      { box: [96, 122, 235], ribbon: [168, 255, 228] },
    ],
    glitchIntensity: 0,
    bloomStrength: 1.12,
  },

  gold: {
    id: 'gold',
    label: 'Champagne Gold',
    tagline: 'Luminous gold, warm champagne, amber & soft ivory',
    bg: '#050508',
    accentHex: '#ffd46b',
    secondaryHex: '#fff2cc',
    foliagePrimary: [242, 192, 86],
    foliageSecondary: [186, 126, 42],
    foliageHighlight: [255, 240, 188],
    letterColor: [255, 250, 232],
    starCore: [255, 252, 228],
    starGlow: [255, 210, 92],
    trunk: [156, 108, 58],
    snow: [255, 244, 218],
    ornaments: [
      [255, 252, 236], // Pearl ivory
      [255, 162, 54],  // Rich amber
      [255, 220, 120], // Champagne
      [255, 122, 78],  // Copper glow
    ],
    garland: [255, 244, 204],
    giftBoxes: [
      { box: [218, 164, 62], ribbon: [255, 248, 224] },
      { box: [148, 104, 46], ribbon: [255, 215, 108] },
      { box: [238, 196, 112], ribbon: [186, 98, 38] },
      { box: [192, 134, 54], ribbon: [255, 242, 196] },
    ],
    glitchIntensity: 0,
    bloomStrength: 1.08,
  },

  cyberpunk: {
    id: 'cyberpunk',
    label: 'Cyberpunk Neon',
    tagline: 'Hot magenta, electric cyan, deep purple & synth glitch',
    bg: '#050508',
    accentHex: '#ff2ec4',
    secondaryHex: '#00f6ff',
    foliagePrimary: [255, 48, 192],
    foliageSecondary: [138, 42, 255],
    foliageHighlight: [0, 248, 255],
    letterColor: [180, 255, 255],
    starCore: [255, 255, 255],
    starGlow: [0, 248, 255],
    trunk: [152, 64, 224],
    snow: [176, 238, 255],
    ornaments: [
      [0, 248, 255],   // Cyber cyan
      [255, 234, 46],  // Voltage yellow
      [255, 42, 168],  // Laser pink
      [168, 92, 255],  // Ultraviolet
    ],
    garland: [0, 248, 255],
    giftBoxes: [
      { box: [242, 36, 172], ribbon: [0, 248, 255] },
      { box: [0, 204, 238], ribbon: [255, 238, 56] },
      { box: [138, 48, 255], ribbon: [255, 62, 198] },
      { box: [255, 82, 142], ribbon: [152, 255, 252] },
    ],
    glitchIntensity: 1.0,
    bloomStrength: 1.22,
  },

  sakura: {
    id: 'sakura',
    label: 'Winter Sakura',
    tagline: 'Soft blossom pink, snow white & warm golden accents',
    bg: '#050508',
    accentHex: '#ff8ec6',
    secondaryHex: '#ffe08a',
    foliagePrimary: [255, 142, 198],
    foliageSecondary: [208, 86, 148],
    foliageHighlight: [255, 228, 242],
    letterColor: [255, 246, 250],
    starCore: [255, 248, 212],
    starGlow: [255, 212, 118],
    trunk: [168, 116, 108],
    snow: [255, 236, 246],
    ornaments: [
      [255, 250, 252], // Snow petal
      [255, 216, 116], // Warm gold
      [255, 108, 168], // Deep rose
      [255, 196, 224], // Soft sakura
    ],
    garland: [255, 228, 156],
    giftBoxes: [
      { box: [242, 126, 182], ribbon: [255, 246, 250] },
      { box: [255, 212, 122], ribbon: [236, 98, 162] },
      { box: [204, 96, 156], ribbon: [255, 226, 148] },
      { box: [255, 174, 210], ribbon: [255, 255, 255] },
    ],
    glitchIntensity: 0,
    bloomStrength: 1.1,
  },
};

export const THEME_LIST: readonly ThemePalette[] = [
  THEMES.classic,
  THEMES.aurora,
  THEMES.gold,
  THEMES.cyberpunk,
  THEMES.sakura,
];

export function isValidThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(THEMES, value)
  );
}
