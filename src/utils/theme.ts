import type { FontPresetId, ThemeSettings } from '../types/site';

export const FONT_PRESETS: Array<{
  id: FontPresetId;
  label: string;
  desc: string;
  headingFont: string;
  bodyFont: string;
}> = [
  {
    id: 'editorial',
    label: 'Editorial Klasik',
    desc: 'Playfair Display + Plus Jakarta Sans',
    headingFont: "'Playfair Display', Georgia, Cambria, serif",
    bodyFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'modern',
    label: 'Modern Bersih',
    desc: 'Plus Jakarta Sans + Inter',
    headingFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'minimal',
    label: 'Minimalis Tegas',
    desc: 'Space Grotesk + DM Sans',
    headingFont: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'warm',
    label: 'Elegan Hangat',
    desc: 'Lora + Nunito Sans',
    headingFont: "'Lora', Georgia, serif",
    bodyFont: "'Nunito Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  },
];

export const DEFAULT_THEME: ThemeSettings = {
  fontPreset: 'editorial',
  primaryColor: '#99325A',
  accentColor: '#BC3469',
  borderColor: '#F4CADA',
  backgroundColor: '#FFFAF9',
  textColor: '#3E2333',
  showGridLines: true,
};

export const COLOR_PALETTES: Array<{
  id: string;
  name: string;
  theme: Omit<ThemeSettings, 'fontPreset' | 'showGridLines'>;
}> = [
  {
    id: 'berry-rose',
    name: 'Berry Rose (Bawaan)',
    theme: {
      primaryColor: '#99325A',
      accentColor: '#BC3469',
      borderColor: '#F4CADA',
      backgroundColor: '#FFFAF9',
      textColor: '#3E2333',
    },
  },
  {
    id: 'daysheet-teal',
    name: 'Daysheet Teal & Sky',
    theme: {
      primaryColor: '#0E8A7C',
      accentColor: '#3B82F6',
      borderColor: '#BAE6FD',
      backgroundColor: '#F8FCFC',
      textColor: '#0F292E',
    },
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    theme: {
      primaryColor: '#4338CA',
      accentColor: '#6366F1',
      borderColor: '#C7D2FE',
      backgroundColor: '#FAF9FF',
      textColor: '#1E1B4B',
    },
  },
  {
    id: 'warm-amber',
    name: 'Warm Terracotta',
    theme: {
      primaryColor: '#B45309',
      accentColor: '#D97706',
      borderColor: '#FDE68A',
      backgroundColor: '#FFFDF7',
      textColor: '#3B2314',
    },
  },
  {
    id: 'mono-slate',
    name: 'Monokrom Minimalis',
    theme: {
      primaryColor: '#18181B',
      accentColor: '#3F3F46',
      borderColor: '#D4D4D8',
      backgroundColor: '#FAFAFA',
      textColor: '#18181B',
    },
  },
  {
    id: 'midnight-rose',
    name: 'Gelap Elegan',
    theme: {
      primaryColor: '#E11D48',
      accentColor: '#FB7185',
      borderColor: '#334155',
      backgroundColor: '#0F172A',
      textColor: '#F8FAFC',
    },
  },
];

function isDarkHexColor(hex: string): boolean {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.35;
}

export function resolveTheme(theme?: Partial<ThemeSettings>): ThemeSettings {
  return {
    ...DEFAULT_THEME,
    ...(theme || {}),
  };
}

export function applyThemeToDocument(themeInput?: Partial<ThemeSettings>): void {
  const theme = resolveTheme(themeInput);
  const font = FONT_PRESETS.find((f) => f.id === theme.fontPreset) || FONT_PRESETS[0];
  const root = document.documentElement.style;
  const dark = isDarkHexColor(theme.backgroundColor);

  root.setProperty('--font-heading', font.headingFont);
  root.setProperty('--font-body', font.bodyFont);
  root.setProperty('--theme-bg', theme.backgroundColor);
  root.setProperty('--theme-border', theme.borderColor);
  root.setProperty('--theme-primary', theme.primaryColor);
  root.setProperty('--theme-accent', theme.accentColor);
  root.setProperty('--theme-text', theme.textColor);
  root.setProperty(
    '--theme-surface',
    dark
      ? `color-mix(in srgb, ${theme.backgroundColor} 88%, #ffffff)`
      : `color-mix(in srgb, ${theme.backgroundColor} 35%, #ffffff)`,
  );
  root.setProperty(
    '--theme-surface-glass',
    dark
      ? `color-mix(in srgb, ${theme.backgroundColor} 84%, #ffffff)`
      : `color-mix(in srgb, ${theme.backgroundColor} 35%, rgba(255, 255, 255, 0.94))`,
  );
  root.setProperty(
    '--theme-input-bg',
    dark
      ? `color-mix(in srgb, ${theme.backgroundColor} 92%, #000000)`
      : theme.backgroundColor,
  );
  root.setProperty(
    '--theme-soft',
    dark
      ? `color-mix(in srgb, ${theme.primaryColor} 22%, ${theme.backgroundColor})`
      : `color-mix(in srgb, ${theme.borderColor} 28%, ${theme.backgroundColor})`,
  );
  root.setProperty(
    '--theme-grid-bg',
    theme.showGridLines
      ? `linear-gradient(to right, color-mix(in srgb, ${theme.borderColor} 55%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, ${theme.borderColor} 55%, transparent) 1px, transparent 1px)`
      : 'none',
  );
}
