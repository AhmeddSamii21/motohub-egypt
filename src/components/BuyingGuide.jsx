import { useMemo, useState } from 'react'
import {
  GUIDE_SECTIONS,
  JOURNEY_STEPS,
  TRUST_POINTS,
  FAQS,
  FAQ_CATEGORIES,
  searchFaqs,
  GUIDE_META,
} from '../data/buyingGuide'
import { WHATSAPP_NUMBER } from '../data/contact'
import { SPEC_UNIT_NOTES, specGlossaryCoverage, specGlossaryEntries } from '../data/specGlossary'
import { useLang } from '../i18n/LanguageContext'
import './BuyingGuide.css'

/**
 * «دليل الشراء والمساعدة» (#guide) — صفحة واحدة من ثلاثة أقسام:
 * دليل الشراء (إرشاد عام)، رحلة الشراء ونقاط الثقة (ما يفعله الموقع فعليًا وحدوده)،
 * والمساعدة/FAQ قابل للبحث والتصنيف. كل النصوص من data/buyingGuide.js الموثقة،
 * والتواصل عبر واتساب المعرض المعتمد فقط — بلا وعود تأكيد أو دفع أو ضمان.
 */
function BuyingGuide() {
  const { t } = useLang()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')

  // مشتق بالكامل من المدخلات — بلا تأثيرات جانبية
  const visibleFaqs = useMemo(() => {
    const base = category ? searchFaqs(query).filter((f) => f.category === category) : searchFaqs(query)
    return base
  }, [query, category])
  // معجم المواصفات: مشتق من المواصفات المنشورة (حتمي) — بلا حالة وبلا تأثيرات
  const glossaryEntries = useMemo(() => specGlossaryEntries(), [])

  return (
    <section className="section guide" id="guide-top">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('guide.kicker')}</p>
          <h2 className="section-title">{t('footer.buyingGuide')}</h2>
          <p className="section-sub">
            {t('guide.intro', {
              modelCount: GUIDE_META.MODEL_COUNT,
              brandCount: GUIDE_META.BRAND_COUNT,
            })}
          </p>
        </div>

        <p className="guide-note" role="note">{t('guide.note')}</p>

        {/* ==== أ. دليل الشراء ==== */}
        <h3 className="guide-group-title">{t('guide.sectionsTitle')}</h3>
        <ul className="guide-sections">
          {GUIDE_SECTIONS.map((section) => (
            <li className="guide-card" key={section.id}>
              <h4 className="guide-card-title">{section.title}</h4>
              <ul className="guide-card-body">
                {section.body.map((line, i) => (
                  <li key={line.slice(0, 24) + i}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        {/* ==== معجم مواصفات سريع — شروح التسميات المنشورة فعلًا في بيانات الموديلات ==== */}
        <div className="guide-glossary" id="guide-glossary">
          <h4 className="guide-card-title">{t('guide.glossaryTitle')}</h4>
          <p className="guide-glossary-intro" role="note">
            {t('guide.glossaryIntro', { count: specGlossaryCoverage() })}
          </p>
          <ul className="guide-glossary-grid">
            {glossaryEntries.map((entry) => (
              <li className="guide-card guide-glossary-item" key={entry.label}>
                <h5 className="guide-glossary-term">{entry.label}</h5>
                <p className="guide-card-p">{entry.explain}</p>
              </li>
            ))}
          </ul>
          <p className="guide-glossary-units">
            {t('guide.glossaryUnitsLabel')}{' '}
            {SPEC_UNIT_NOTES.map((u) => `${u.term} = ${u.explain}`).join(' • ')}
          </p>
        </div>

        {/* ==== ج. رحلة الشراء ==== */}
        <h3 className="guide-group-title">{t('guide.journeyTitle')}</h3>
        <ol className="guide-journey">
          {JOURNEY_STEPS.map((step, index) => (
            <li className="guide-step" key={step.id}>
              <span className="guide-step-num" aria-hidden="true">{index + 1}</span>
              <div>
                <h4 className="guide-step-title">{step.title}</h4>
                <p className="guide-step-body">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* ==== ج. نقاط الثقة ==== */}
        <h3 className="guide-group-title">{t('guide.trustTitle')}</h3>
        <ul className="guide-trust">
          {TRUST_POINTS.map((point) => (
            <li className="guide-card" key={point.title}>
              <h4 className="guide-card-title">{point.title}</h4>
              <p className="guide-card-p">{point.body}</p>
            </li>
          ))}
        </ul>

        {/* ==== التواصل المعتمد ==== */}
        <div className="guide-contact">
          <p className="guide-card-title">{t('guide.contactTitle')}</p>
          <div className="guide-contact-actions">
            <a
              className="btn btn-ghost guide-contact-link"
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span aria-hidden="true">💬</span>
              {t('footer.whatsapp')} <span dir="ltr">{WHATSAPP_NUMBER}</span>
            </a>
            <a className="btn btn-primary" href="#book">{t('common.bookViewing')}</a>
            <a className="btn btn-ghost" href="#showroom">{t('footer.about')}</a>
          </div>
        </div>

        {/* ==== ب. المساعدة / الأسئلة الشائعة ==== */}
        <h3 className="guide-group-title guide-faq-title">{t('guide.faqTitle')}</h3>
        <div className="guide-faq">
          <div className="guide-faq-tools">
            <input
              type="search"
              className="guide-faq-search"
              placeholder={t('guide.faqSearchPlaceholder')}
              aria-label={t('guide.faqSearchAria')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="guide-faq-chips" role="group" aria-label={t('guide.faqFilterAria')}>
              <button
                type="button"
                className={`guide-faq-chip ${category === '' ? 'is-active' : ''}`}
                aria-pressed={category === ''}
                onClick={() => setCategory('')}
              >
                {t('guide.faqAllCount', { count: FAQS.length })}
              </button>
              {FAQ_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`guide-faq-chip ${category === cat ? 'is-active' : ''}`}
                  aria-pressed={category === cat}
                  onClick={() => setCategory(category === cat ? '' : cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <p className="guide-faq-count" aria-live="polite">
            {visibleFaqs.length === FAQS.length
              ? t('guide.faqCountAll', { count: FAQS.length })
              : visibleFaqs.length === 1
                ? t('guide.faqCountOne', { count: visibleFaqs.length })
                : t('guide.faqCountMany', { count: visibleFaqs.length })}
          </p>

          {visibleFaqs.length === 0 ? (
            <div className="guide-faq-empty">
              <p className="guide-faq-empty-title">{t('guide.faqEmptyTitle')}</p>
              <p className="guide-faq-empty-sub">{t('guide.faqEmptySub')}</p>
            </div>
          ) : (
            <ul className="guide-faq-list">
              {visibleFaqs.map((faq) => (
                <li className="guide-faq-item" key={faq.id}>
                  <details name="motohub-faq" className="guide-faq-details">
                    <summary className="guide-faq-q">
                      <span className="guide-faq-cat" aria-hidden="true">{faq.category}</span>
                      {faq.q}
                    </summary>
                    <p className="guide-faq-a">{faq.a}</p>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export default BuyingGuide
