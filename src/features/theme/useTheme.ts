import { createContext, useContext } from 'react';

export type ThemePreference = 'light' | 'dark' | 'cobalt' | 'system';
export type ResolvedTheme = 'light' | 'dark' | 'cobalt';

export interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
