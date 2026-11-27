import { CATALOG } from '../data/catalog'
import { useLang } from '../i18n/LanguageContext'
import './Hero.css'

// إحصائيات الـHero مشتقة ديناميكيًا من الكتالوج — تتحدث تلقائيًا لو تغيّرت البيانات
const TOTAL_MODELS = CATALOG.reduce((sum, group) => sum + group.models.length, 0)
const TOTAL_BRANDS = CATALOG.length

function Hero() {
  const { t } = useLang()
  return (
    <section className="hero">
      <div className="hero-backdrop" aria-hidden="true">
        <div className="hero-track hero-track-1" />
        <div className="hero-track hero-track-2" />
        <div className="hero-glow" />
      </div>

      <div className="container hero-inner">
        <p className="hero-kicker">{t('hero.kicker')}</p>
        <h1 className="hero-title">
          {t('hero.titleLead')} <span>{t('hero.titleAccent')}</span>
        </h1>
        <p className="hero-sub">
          {t('hero.sub1')}
          {' '}
          {t('hero.sub2')}
        </p>

        <div className="hero-actions">
          <a href="#catalog" className="btn btn-primary">{t('hero.viewCatalog')}</a>
          <a href="#calc" className="btn btn-ghost">{t('hero.calculateInstallments')}</a>
        </div>

        <dl className="hero-stats">
          <div>
            <dt>{t('hero.statModels')}</dt>
            <dd>{TOTAL_MODELS}</dd>
          </div>
          <div>
            <dt>{t('hero.statBrands')}</dt>
            <dd>{TOTAL_BRANDS}</dd>
          </div>
          <div>
            <dt>{t('hero.statPrice')}</dt>
            <dd>2026</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

export default Hero
