import { useEffect, useState } from 'react'
import { WHATSAPP_NUMBER } from '../data/contact'
import { useLang } from '../i18n/LanguageContext'
import './Footer.css'

/**
 * سنة الحقوق محسوبة لحظة التركيب (وفي كل عودة للصفحة) لتظل صحيحة
 * لو ظل التبويب مفتوحًا مع بداية سنة جديدة — بدون استدعاءات غير نقية أثناء الرندر.
 */
function getCurrentYear() {
  return new Date().getFullYear()
}

function Footer() {
  const { t } = useLang()
  const [year, setYear] = useState(() => getCurrentYear())

  // تحديث السنة لو ظل التبويب مفتوحًا عبر بداية سنة جديدة.
  // هذه مزامنة مع نظام خارجي (حالة إظهار التبويب) — لا تحدث أثناء الرندر.
  useEffect(() => {
    const syncYear = () => setYear(getCurrentYear())
    document.addEventListener('visibilitychange', syncYear)
    return () => document.removeEventListener('visibilitychange', syncYear)
  }, [])

  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-inner">
        <div className="footer-brand">
          <span className="footer-logo">
            MotoHub <em>Egypt</em>
          </span>
          <p className="footer-note">
            {t('footer.note')}
          </p>
        </div>

        <nav aria-label={t('footer.quickLinks')} className="footer-col">
          <h3>{t('footer.quickLinks')}</h3>
          <ul>
            <li><a href="#home">{t('nav.home')}</a></li>
            <li><a href="#catalog">{t('nav.catalog')}</a></li>
            <li><a href="#finder">{t('nav.discoverModel')}</a></li>
            <li><a href="#guide">{t('footer.buyingGuide')}</a></li>
            <li><a href="#favorites">{t('nav.favorites')}</a></li>
            <li><a href="#compare">{t('footer.comparePage')}</a></li>
            <li><a href="#calc">{t('nav.calculator')}</a></li>
            <li><a href="#book">{t('footer.bookViewing')}</a></li>
          </ul>
        </nav>

        <div className="footer-col">
          <h3>{t('footer.contact')}</h3>
          <ul>
            <li>
              {/* القناة الوحيدة المؤكَّدة (contact.js) — بلا هاتف/بريد/عنوان تجريبي */}
              <a
                className="footer-whatsapp"
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span aria-hidden="true">💬</span>
                {t('footer.whatsapp')}
                <span dir="ltr">{WHATSAPP_NUMBER}</span>
              </a>
            </li>
            <li><a href="#showroom">{t('footer.about')}</a></li>
          </ul>
        </div>
      </div>

      <div className="container footer-bar">
        <p>© {year} MotoHub Egypt — {t('footer.copyright')}</p>
      </div>
    </footer>
  )
}

export default Footer
