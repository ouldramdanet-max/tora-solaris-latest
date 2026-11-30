import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { extraTranslations } from "./translations";
import { supplementalTranslations } from "./supplementalTranslations";

const TRANSLATIONS = { ...extraTranslations, ...supplementalTranslations };

export type Language = "ar" | "fr" | "kab" | "en";
export type Theme = "dark" | "light";

export const LANGUAGE_OPTIONS: {
  code: Language;
  label: string;
  short: string;
}[] = [
  { code: "ar", label: "العربية", short: "AR" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "kab", label: "Taqbaylit", short: "KAB" },
  { code: "en", label: "English", short: "EN" },
];

type PreferencesContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  theme: Theme;
  toggleTheme: () => void;
  t: (ar: string, fr: string, en?: string, kab?: string) => string;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("tora_language");
    const frenchDefaultApplied = localStorage.getItem("tora_language_default") === "fr-v1";
    if (!frenchDefaultApplied) return "fr";
    return LANGUAGE_OPTIONS.some(option => option.code === saved)
      ? (saved as Language)
      : "fr";
  });
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("tora_theme");
    return saved === "light" || saved === "dark" ? saved : "dark";
  });

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    localStorage.setItem("tora_language", language);
    localStorage.setItem("tora_language_default", "fr-v1");
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("tora_theme", theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      theme,
      toggleTheme: () =>
        setTheme(current => (current === "dark" ? "light" : "dark")),
      t: (ar: string, fr: string, en?: string, kab?: string) => {
        if (language === "ar") return ar;
        if (language === "fr") return fr;
        const translated = TRANSLATIONS[fr];
        if (language === "en") return en || translated?.en || fr;
        return kab || translated?.kab || fr;
      },
    }),
    [language, theme]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("PreferencesProvider missing");
  return context;
}
