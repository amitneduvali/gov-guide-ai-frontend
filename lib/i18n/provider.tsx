"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import en from "./locales/en.json"
import hi from "./locales/hi.json"
import te from "./locales/te.json"
import ta from "./locales/ta.json"
import kn from "./locales/kn.json"
import ml from "./locales/ml.json"
import mr from "./locales/mr.json"
import bn from "./locales/bn.json"
import gu from "./locales/gu.json"
import pa from "./locales/pa.json"
import or from "./locales/or.json"

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", label: "മലയാളം (Malayalam)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "bn", label: "বাংলা (Bengali)" },
  { code: "gu", label: "ગુજરાતી (Gujarati)" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "or", label: "ଓଡ଼ିଆ (Odia)" },
] as const

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"]

const LOCALE_MAP: Record<string, Record<string, string>> = {
  en: en as Record<string, string>,
  hi: hi as Record<string, string>,
  te: te as Record<string, string>,
  ta: ta as Record<string, string>,
  kn: kn as Record<string, string>,
  ml: ml as Record<string, string>,
  mr: mr as Record<string, string>,
  bn: bn as Record<string, string>,
  gu: gu as Record<string, string>,
  pa: pa as Record<string, string>,
  or: or as Record<string, string>,
}

type I18nContextValue = {
  language: LanguageCode
  setLanguage: (code: LanguageCode) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("en")

  useEffect(() => {
    const saved = localStorage.getItem("preferredLanguage") as LanguageCode | null
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      setLanguageState(saved)
    }

    const onSettings = () => {
      const updated = localStorage.getItem("preferredLanguage") as LanguageCode | null
      if (updated && SUPPORTED_LANGUAGES.some((l) => l.code === updated)) {
        setLanguageState(updated)
      }
    }
    window.addEventListener("settingsUpdated", onSettings)
    return () => window.removeEventListener("settingsUpdated", onSettings)
  }, [])

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code)
    localStorage.setItem("preferredLanguage", code)
    document.documentElement.lang = code
  }, [])

  const t = useCallback(
    (key: string) => {
      const locale = LOCALE_MAP[language] ?? LOCALE_MAP.en
      return locale[key] ?? LOCALE_MAP.en[key] ?? key
    },
    [language]
  )

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation() {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    return {
      language: "en" as LanguageCode,
      setLanguage: () => {},
      t: (key: string) => (LOCALE_MAP.en[key] ?? key),
    }
  }
  return ctx
}
