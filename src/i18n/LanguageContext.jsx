/* eslint-disable react/only-export-components -- provider + useLang are intentionally colocated */
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { ar } from './ar'
import { en } from './en'

const STORAGE_KEY = 'motohub-lang'

const LanguageContext = createContext(null)

// القاموسات مجمَّعة كائنات متداخلة — المفاتيح النقطية تُحلَّ هنا عند العرض فقط.
const getMessage = (messages, key) =>
  key.split('.').reduce((value, part) => (value && typeof value === 'object' ? value[part] : undefined), messages)

function readStoredLang() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'ar'
  } catch {
    return 'ar'
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readStoredLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  // التبديل فوري بلا إعادة تحميل: خصائص lang/dir تتغير قبل أول رسم.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
  }, [lang, dir])

  const toggleLang = useCallback(() => {
    const next = lang === 'ar' ? 'en' : 'ar'
    setLang(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // التخزين قد يكون غير متاح — اللغة تظل تعمل في هذه الجلسة.
    }
  }, [lang])

  const t = useCallback((key, vars) => {
    const messages = lang === 'ar' ? ar : en
    let text = getMessage(messages, key) ?? key
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value))
      }
    }
    return text
  }, [lang])

  const value = useMemo(() => ({ lang, toggleLang, t, dir }), [lang, toggleLang, t, dir])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLang must be used inside LanguageProvider')
  return context
}
