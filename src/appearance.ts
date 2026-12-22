export type ThemeMode = 'system' | 'light' | 'dark';
export type FontMode = 'system' | 'brand';
export type TextScaleMode = 'normal' | 'large' | 'xlarge';

export interface AppearancePrefs {
  theme: ThemeMode;
  font: FontMode;
  textScale: TextScaleMode;
}

export const APPEARANCE_STORAGE_KEY = 'bc_appearance_v1';

const DEFAULT_PREFS: AppearancePrefs = {
  theme: 'system',
  font: 'system',
  textScale: 'normal',
};

let initialized = false;
let systemDarkQuery: MediaQueryList | null = null;

export function loadAppearance(): AppearancePrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AppearancePrefs>;
    return {
      theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'system',
      font: parsed.font === 'brand' || parsed.font === 'system' ? parsed.font : 'system',
      textScale:
        parsed.textScale === 'large' || parsed.textScale === 'xlarge' || parsed.textScale === 'normal'
          ? parsed.textScale
          : 'normal',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function resolveIsDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function updateThemeColorMeta(isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const color = isDark ? '#0d1411' : '#f5f7f6';
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  metas.forEach((meta) => {
    const media = meta.getAttribute('media');
    if (!media) {
      meta.setAttribute('content', color);
    } else if (media.includes('dark')) {
      meta.setAttribute('content', isDark ? '#0d1411' : '#0d1411');
    } else if (media.includes('light')) {
      meta.setAttribute('content', isDark ? '#0d1411' : '#f5f7f6');
    }
  });
}

export function applyAppearance(prefs: AppearancePrefs = loadAppearance()): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.theme);
  root.setAttribute('data-font', prefs.font);
  root.setAttribute('data-text-scale', prefs.textScale);
  const isDark = resolveIsDark(prefs.theme);
  root.setAttribute('data-resolved-theme', isDark ? 'dark' : 'light');
  root.style.colorScheme = isDark ? 'dark' : 'light';
  updateThemeColorMeta(isDark);
}

export function saveAppearance(next: AppearancePrefs): AppearancePrefs {
  const sanitized: AppearancePrefs = {
    theme: next.theme === 'light' || next.theme === 'dark' || next.theme === 'system' ? next.theme : 'system',
    font: next.font === 'brand' || next.font === 'system' ? next.font : 'system',
    textScale:
      next.textScale === 'large' || next.textScale === 'xlarge' || next.textScale === 'normal'
        ? next.textScale
        : 'normal',
  };
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage issues cleanly
  }
  applyAppearance(sanitized);
  return sanitized;
}

export function initAppearance(): void {
  applyAppearance(loadAppearance());
  if (initialized || typeof window === 'undefined' || !window.matchMedia) return;
  initialized = true;
  systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    const prefs = loadAppearance();
    if (prefs.theme === 'system') {
      applyAppearance(prefs);
    }
  };
  if (typeof systemDarkQuery.addEventListener === 'function') {
    systemDarkQuery.addEventListener('change', onChange);
  } else if (typeof systemDarkQuery.addListener === 'function') {
    systemDarkQuery.addListener(onChange);
  }
}
