export type ThemeId = 'classic' | 'aurora' | 'gold' | 'cyberpunk' | 'sakura';

export type RGB = readonly [number, number, number];

export interface ThemePalette {
  id: ThemeId;
  label: string;
  tagline: string;
  bg: string;
  accentHex: string;
  secondaryHex: string;
  foliagePrimary: RGB;
  foliageSecondary: RGB;
  foliageHighlight: RGB;
  letterColor: RGB;
  starCore: RGB;
  starGlow: RGB;
  trunk: RGB;
  snow: RGB;
  ornaments: readonly RGB[];
  garland: RGB;
  giftBoxes: readonly {
    box: RGB;
    ribbon: RGB;
  }[];
  glitchIntensity: number;
  bloomStrength: number;
}

export type MusicStyle = 'chime' | 'rock';

export interface RecipientConfig {
  name: string;
  message: string;
  theme: ThemeId;
  treeText?: string;
  music?: boolean;
  musicStyle?: MusicStyle;
  customCode?: string;
  lang?: 'en' | 'pl';
  greetingLabel?: string;
  familyBanner?: string;
}

export interface ResolvedRoute {
  mode: 'view' | 'create' | 'pl-gate';
  slug: string | null;
  recipient: RecipientConfig;
}
