import { useLang } from '../i18n/LanguageContext'
import './CTA.css'

function CTA() {
  const { t } = useLang()
  return (
    <section className="section cta" id="cta">
      <div className="container">
        <div className="cta-panel">
          <div className="cta-decor" aria-hidden="true" />
          <p className="cta-kicker">{t('cta.kicker')}</p>
          <h2 className="cta-title">{t('cta.title')}</h2>
          <p className="cta-sub">{t('cta.sub')}</p>
          <div className="cta-actions">
            <a href="#book" className="btn btn-primary">{t('common.bookViewing')}</a>
            <a href="#calc" className="btn btn-ghost cta-ghost">{t('cta.calculatePayments')}</a>
          </div>
          <p className="disclaimer">{t('cta.disclaimer')}</p>
        </div>
      </div>
    </section>
  )
}

export default CTA
