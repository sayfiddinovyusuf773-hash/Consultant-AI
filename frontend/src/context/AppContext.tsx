import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LanguageCode, ThemeMode, User } from '../types';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';
import { TRANSLATIONS } from '../i18n/translations';

interface AppContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  t: (typeof TRANSLATIONS)['uz'];
  qrSource: string | null;
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getOrCreateSessionToken(): string {
  const key = 'mirzaobod_session_token';
  let tok = sessionStorage.getItem(key);
  if (!tok) {
    tok = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(key, tok);
  }
  return tok;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default and initial language is Uzbek ('uz')
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('mirzaobod_lang') as LanguageCode | null;
    return saved && ['uz', 'en', 'ru'].includes(saved) ? saved : 'uz';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('mirzaobod_theme') as ThemeMode | null;
    return saved && ['dark', 'light'].includes(saved) ? saved : 'dark';
  });

  const [qrSource, setQrSource] = useState<string | null>(() => {
    return sessionStorage.getItem('mirzaobod_qr_source');
  });
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('mirzaobod_lang', lang);
  };

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem('mirzaobod_theme', next);
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qrParam = params.get('qr');
    const sessionToken = getOrCreateSessionToken();
    if (qrParam) {
      sessionStorage.setItem('mirzaobod_qr_source', qrParam);
      setQrSource(qrParam);
      apiRequest('/qr/track', {
        method: 'POST',
        body: JSON.stringify({
          qr_slug: qrParam,
          language,
          landing_path: window.location.pathname,
          session_token: sessionToken,
        }),
      }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    apiRequest<User>('/auth/me', {}, true)
      .then((u) => setUser(u))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiRequest<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      theme,
      setTheme,
      toggleTheme,
      t: TRANSLATIONS[language],
      qrSource,
      user,
      authLoading,
      login,
      logout,
    }),
    [language, theme, qrSource, user, authLoading]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
