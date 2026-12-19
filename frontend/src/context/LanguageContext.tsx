// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/services/supabaseClient";
import { en } from "@/i18n/en";
import { hi } from "@/i18n/hi";

export const SUPPORTED_LANGUAGES = [
  { code: "en" as const, label: "English", native: "English" },
  { code: "hi" as const, label: "Hindi", native: "हिन्दी" },
];

type Lang = (typeof SUPPORTED_LANGUAGES)[number]["code"];
type Translations = typeof en;

const translations: Record<Lang, Translations> = { en, hi };

function isSupportedLang(value: unknown): value is Lang {
  return value === "en" || value === "hi";
}

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: keyof Translations) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en", setLang: () => {}, t: (k) => k as string,
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const { user, profile } = useAuth();
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem("lang");
      return isSupportedLang(stored) ? stored : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Sync language only when profile?.language changes from backend/Supabase
  useEffect(() => {
    if (isSupportedLang(profile?.language)) {
      setLangState(profile.language);
      try {
        localStorage.setItem("lang", profile.language);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = profile.language;
    }
  }, [profile?.language]);

  const setLang = useCallback(async (newLang: Lang) => {
    const normalized: Lang = isSupportedLang(newLang) ? newLang : "en";
    setLangState(normalized);
    try {
      localStorage.setItem("lang", normalized);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.lang = normalized;
    if (user) {
      await supabase.from("profiles").update({ language: normalized }).eq("user_id", user.id);
    }
  }, [user]);

  const t = useCallback((key: keyof Translations): string => {
    return translations[lang]?.[key] ?? translations.en[key] ?? (key as string);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
