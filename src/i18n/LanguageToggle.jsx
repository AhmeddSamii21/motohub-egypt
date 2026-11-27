import { useLang } from './LanguageContext'

/** زر الكرة الأرضية: يعرض لغة الهدف (EN حين تكون العربية، ع حين تكون الإنجليزية). */
export default function LanguageToggle({ menu = false }) {
  const { lang, toggleLang, t } = useLang()
  const targetLabel = lang === 'ar' ? 'EN' : 'ع'
  const ariaLabel = lang === 'ar' ? t('lang.switchToEnglish') : t('lang.switchToArabic')

  return (
    <button
      type="button"
      className={`lang-toggle${menu ? ' lang-toggle-menu' : ''}`}
      onClick={toggleLang}
      aria-label={ariaLabel}
      title={ariaLabel}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
      </svg>
      <span className="lang-toggle-label" aria-hidden="true">{targetLabel}</span>
    </button>
  )
}
