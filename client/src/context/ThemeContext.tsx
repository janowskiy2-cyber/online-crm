import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Theme = 'dark' | 'light';
export type ThemePalette = 'executive' | 'cashmere' | 'emerald' | 'obsidian';

export interface PaletteMeta {
  id: ThemePalette;
  name: string;
  subtitle: string;
  mode: Theme;
  swatches: [string, string, string, string];
  metaColor: string;
}

export const LUXURY_PALETTES: PaletteMeta[] = [
  {
    id: 'executive',
    name: 'Contrast Executive',
    subtitle: 'Обсидіан · Теплий камінь · Шампань',
    mode: 'light',
    swatches: ['#111318', '#EFECE6', '#FAF8F4', '#B08B57'],
    metaColor: '#0E1015',
  },
  {
    id: 'cashmere',
    name: 'Warm Quiet Luxury',
    subtitle: 'Кашемір · Еспресо · Бронза',
    mode: 'light',
    swatches: ['#E5DFD5', '#F3EFE8', '#FCFBF8', '#9B7445'],
    metaColor: '#DDD6C9',
  },
  {
    id: 'emerald',
    name: 'Smoked Emerald',
    subtitle: 'Хвойний обсидіан · Мінерал · Латунь',
    mode: 'light',
    swatches: ['#0D1816', '#E6EAE7', '#F8FAF9', '#1A5E4E'],
    metaColor: '#091210',
  },
  {
    id: 'obsidian',
    name: 'Midnight Obsidian',
    subtitle: 'Темний кокпіт · Титан · Шампань',
    mode: 'dark',
    swatches: ['#080A0F', '#10131B', '#1B202D', '#D8BC8E'],
    metaColor: '#06070B',
  },
];

interface ThemeContextType {
  theme: Theme;
  palette: ThemePalette;
  palettes: PaletteMeta[];
  setPalette: (palette: ThemePalette) => void;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const PALETTE_STORAGE_KEY = 'crm_luxury_palette_v2026';
const LAST_LIGHT_KEY = 'crm_luxury_last_light_v2026';

const isValidPalette = (val: string | null): val is ThemePalette =>
  val === 'executive' || val === 'cashmere' || val === 'emerald' || val === 'obsidian';

const isLightPalette = (val: string | null): val is Exclude<ThemePalette, 'obsidian'> =>
  val === 'executive' || val === 'cashmere' || val === 'emerald';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [palette, setPaletteState] = useState<ThemePalette>(() => {
    try {
      const saved = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (isValidPalette(saved)) return saved;
    } catch {}
    // Default flagship: Contrast Executive (Obsidian frame + Warm Travertine stone + Champagne)
    return 'executive';
  });

  const [lastLightPalette, setLastLightPalette] = useState<Exclude<ThemePalette, 'obsidian'>>(() => {
    try {
      const saved = localStorage.getItem(LAST_LIGHT_KEY);
      if (isLightPalette(saved)) return saved;
    } catch {}
    return 'executive';
  });

  const theme: Theme = palette === 'obsidian' ? 'dark' : 'light';
  const isDark = theme === 'dark';

  const triggerSmoothMorph = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('crm-theme-morph');
    window.setTimeout(() => {
      root.classList.remove('crm-theme-morph');
    }, 420);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-palette', palette);
    if (palette === 'obsidian') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }

    const metaInfo = LUXURY_PALETTES.find(p => p.id === palette);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && metaInfo) {
      metaTheme.setAttribute('content', metaInfo.metaColor);
    }

    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, palette);
      if (palette !== 'obsidian') {
        localStorage.setItem(LAST_LIGHT_KEY, palette);
      }
    } catch {}
  }, [palette]);

  const setPalette = useCallback(
    (next: ThemePalette) => {
      triggerSmoothMorph();
      if (next !== 'obsidian') {
        setLastLightPalette(next);
      }
      setPaletteState(next);
    },
    [triggerSmoothMorph]
  );

  const toggleTheme = useCallback(() => {
    triggerSmoothMorph();
    setPaletteState(prev => (prev === 'obsidian' ? lastLightPalette : 'obsidian'));
  }, [lastLightPalette, triggerSmoothMorph]);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      triggerSmoothMorph();
      setPaletteState(newTheme === 'dark' ? 'obsidian' : lastLightPalette);
    },
    [lastLightPalette, triggerSmoothMorph]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        palette,
        palettes: LUXURY_PALETTES,
        setPalette,
        toggleTheme,
        setTheme,
        isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
