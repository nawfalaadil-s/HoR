import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { en } from "@/i18n/en";
import { hi } from "@/i18n/hi";

type Lang = "en" | "hi";
type Translations = typeof en;

const translations: Record<Lang, Translations> = { en, hi };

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
  const [lang, setLangState] = useState<Lang>(
    (localStorage.getItem("lang") as Lang) || "en"
  );

  // Sync language from profile once it loads from Supabase
  useEffect(() => {
    if (profile?.language && profile.language !== lang) {
      setLangState(profile.language as Lang);
      document.documentElement.lang = profile.language;
    }
  }, [profile?.language]);

  const setLang = useCallback(async (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("lang", newLang);
    document.documentElement.lang = newLang;
    if (user) {
      await supabase.from("profiles").update({ language: newLang }).eq("user_id", user.id);
    }
  }, [user]);

  const t = useCallback((key: keyof Translations): string => {
    return translations[lang][key] ?? translations.en[key] ?? (key as string);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
