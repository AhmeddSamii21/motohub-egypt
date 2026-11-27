import { useEffect, useState } from 'react'
import {
  recommendPerfectModels,
  PURPOSES,
  PERFECT_SHOW_LIMIT,
} from '../data/recommender.js'
import { TYPE_VALUES } from '../data/catalogDiscovery.js'
import { toggleCompareKey, readCompareKeys, COMPARE_EVENT, COMPARE_LIMIT } from '../data/compareStore.js'
import { readFavorites, toggleFavorite, FAVORITES_EVENT } from '../data/favoritesStore.js'
import { useLang } from '../i18n/LanguageContext'
import './Recommender.css'

/**
 * «اكتشف موتوسيكلك المناسب» — استبيان قصير بخطوات + نتائج مشروحة.
 * المنطق (الترشيح والترجيح والشرح) حصرًا في src/data/recommender.js القابل للاختبار —
 * هذا المكوّن عرض فقط: خطوات قابلة للتخطي، شرائح اختيار، ونتائج بروابط واتساب/حجز/
 * مقارنة/مفضلة (كلها المسارات القائمة نفسها بلا تكرار). بلا أي بيانات مخترعة.
 */

const onlyDigits = (value) => value.replace(/[^\d]/g, '')

const CAPACITY_BANDS = [
  { id: '', label: 'لا يهم', min: null, max: null },
  { id: 'small', label: 'حتى 150cc', min: null, max: 150 },
  { id: 'mid', label: 'أكبر من 150 حتى 200cc', min: 150, max: 200 },
  { id: 'big', label: 'أكبر من 200cc', min: 200, max: null },
]

const STEPS = ['الميزانية', 'الغرض', 'النوع', 'سعة المحرك والمسافة اليومية']

function Recommender() {
  const { t } = useLang()
  // ترجمة تسميات العرض فقط: المعرّفات والقيم الحدّية المستخدمة في الترشيح تبقى كما هي.
  const purposeLabels = {
    '': t('helpMe.purposeGeneral'),
    commute: t('helpMe.purposeCommute'),
    delivery: t('helpMe.purposeDelivery'),
    touring: t('helpMe.purposeTouring'),
  }
  const typeLabels = {
    'سكوتر': t('discover.typeScooter'),
    'موتوسيكل': t('discover.typeMotorcycle'),
    'بيتش باجي': t('discover.typeBuggy'),
    'جولف كار': t('discover.typeGolfCart'),
  }
  const capacityLabels = {
    '': t('helpMe.capacityAny'),
    small: t('helpMe.capacitySmall'),
    mid: t('helpMe.capacityMid'),
    big: t('helpMe.capacityBig'),
  }
  const [step, setStep] = useState(0) // 0..3 أسئلة، 4 = النتائج
  const [budget, setBudget] = useState('')
  const [purpose, setPurpose] = useState('')
  const [type, setType] = useState('')
  const [bandId, setBandId] = useState('')
  const [dailyKm, setDailyKm] = useState('')

  // تحديد المقارنة والمفضلة: المخازن المشتركة نفسها المستخدمة في الكتالوج وصفحة المقارنة
  const [compareKeys, setCompareKeys] = useState(readCompareKeys)
  useEffect(() => {
    const refresh = () => setCompareKeys(readCompareKeys())
    window.addEventListener(COMPARE_EVENT, refresh)
    return () => window.removeEventListener(COMPARE_EVENT, refresh)
  }, [])
  const [favKeys, setFavKeys] = useState(() => new Set(readFavorites().map((item) => `${item.brand}|${item.name}`)))
  useEffect(() => {
    const refresh = () => setFavKeys(new Set(readFavorites().map((item) => `${item.brand}|${item.name}`)))
    window.addEventListener(FAVORITES_EVENT, refresh)
    return () => window.removeEventListener(FAVORITES_EVENT, refresh)
  }, [])

  const band = CAPACITY_BANDS.find((b) => b.id === bandId)
  const bandActive = Boolean(band && (band.min != null || band.max != null))
  const result = recommendPerfectModels({
    budget,
    purpose,
    type: type || null,
    capacityBand: bandActive ? { min: band.min, max: band.max } : null,
    dailyKm,
  })
  const budgetReady = budget !== '' && Number(budget) > 0

  const stepVisible = step <= 3

  return (
    <section className="section recommender" id="recommend-model">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('helpMe.kicker')}</p>
          <h2 className="section-title">{t('helpMe.title')}</h2>
          <p className="section-sub">{t('helpMe.intro')}</p>
        </div>

        <div className="rec-panel">
          {stepVisible && (
            <div
              className="rec-steps"
              role="group"
              aria-label={t('helpMe.step', { current: step + 1, total: STEPS.length })}
            >
              <p className="rec-step-count">{t('helpMe.step', { current: step + 1, total: STEPS.length })}</p>
              <div className="rec-progress" aria-hidden="true">
                {STEPS.map((label, index) => (
                  <span key={label} className={`rec-progress-dot ${index <= step ? 'is-done' : ''}`} />
                ))}
              </div>

              {step === 0 && (
                <div className="rec-step">
                  <label className="rec-label" htmlFor="rec-budget">
                    {t('helpMe.budgetLabel', { currency: t('common.currency') })}
                  </label>
                  <input
                    id="rec-budget"
                    className="rec-input"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder={t('helpMe.budgetPlaceholder')}
                    value={budget}
                    onChange={(event) => setBudget(onlyDigits(event.target.value))}
                  />
                  {!budgetReady && <p className="rec-hint">{t('helpMe.budgetRequiredHint')}</p>}
                </div>
              )}

              {step === 1 && (
                <div className="rec-step">
                  <span className="rec-label" id="rec-purpose-label">{t('helpMe.purposeLabel')}</span>
                  <div className="rec-chips" role="group" aria-labelledby="rec-purpose-label">
                    {PURPOSES.map((p) => (
                      <button
                        key={p.id || 'general'}
                        type="button"
                        className={`rec-chip ${purpose === p.id ? 'is-active' : ''}`}
                        aria-pressed={purpose === p.id}
                        onClick={() => setPurpose(p.id)}
                      >
                        {purposeLabels[p.id]}
                      </button>
                    ))}
                  </div>
                  <p className="rec-hint">{t('helpMe.purposeHint')}</p>
                </div>
              )}

              {step === 2 && (
                <div className="rec-step">
                  <span className="rec-label" id="rec-type-label">{t('helpMe.typeLabel')}</span>
                  <div className="rec-chips" role="group" aria-labelledby="rec-type-label">
                    <button
                      type="button"
                      className={`rec-chip ${type === '' ? 'is-active' : ''}`}
                      aria-pressed={type === ''}
                      onClick={() => setType('')}
                    >
                      {t('helpMe.anyType')}
                    </button>
                    {TYPE_VALUES.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`rec-chip ${type === value ? 'is-active' : ''}`}
                        aria-pressed={type === value}
                        onClick={() => setType(value)}
                      >
                        {typeLabels[value] ?? value}
                      </button>
                    ))}
                  </div>
                  <p className="rec-hint">{t('helpMe.typeHint')}</p>
                </div>
              )}

              {step === 3 && (
                <div className="rec-step">
                  <span className="rec-label" id="rec-band-label">{t('helpMe.capacityLabel')}</span>
                  <div className="rec-chips" role="group" aria-labelledby="rec-band-label">
                    {CAPACITY_BANDS.map((b) => (
                      <button
                        key={b.id || 'any'}
                        type="button"
                        className={`rec-chip ${bandId === b.id ? 'is-active' : ''}`}
                        aria-pressed={bandId === b.id}
                        onClick={() => setBandId(b.id)}
                      >
                        {capacityLabels[b.id]}
                      </button>
                    ))}
                  </div>
                  <label className="rec-label rec-label-km" htmlFor="rec-km">
                    {t('helpMe.dailyKmLabel')}
                  </label>
                  <input
                    id="rec-km"
                    className="rec-input rec-input-km"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder={t('helpMe.dailyKmPlaceholder')}
                    value={dailyKm}
                    onChange={(event) => setDailyKm(onlyDigits(event.target.value))}
                  />
                  <p className="rec-hint">{t('helpMe.dailyKmHint')}</p>
                </div>
              )}

              <div className="rec-step-actions">
                {step > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
                    {t('helpMe.previous')}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary rec-next"
                  disabled={step === 0 && !budgetReady}
                  onClick={() => setStep(step + 1)}
                >
                  {step === 3 ? t('helpMe.showResults') : t('helpMe.next')}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="rec-results" aria-live="polite">
              <div className="rec-step-actions rec-step-actions-top">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(3)}>
                  {t('helpMe.editAnswers')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setPurpose('')
                    setType('')
                    setBandId('')
                    setDailyKm('')
                    setStep(1)
                  }}
                >
                  {t('helpMe.startOver')}
                </button>
              </div>

              {!result.ok ? (
                <p className="rec-hint">{result.error}</p>
              ) : result.totalCount === 0 ? (
                <div className="rec-empty">
                  <p>{t('helpMe.emptyTitle')}</p>
                  <ul>
                    <li>
                      {result.excluded.overBudget === 1
                        ? t('helpMe.emptyOverBudgetOne', { count: result.excluded.overBudget })
                        : t('helpMe.emptyOverBudgetMany', { count: result.excluded.overBudget })}
                    </li>
                    {bandActive && (
                      <li>
                        {result.excluded.noCapacity === 1
                          ? t('helpMe.emptyNoCapacityOne', { count: result.excluded.noCapacity })
                          : t('helpMe.emptyNoCapacityMany', { count: result.excluded.noCapacity })}
                      </li>
                    )}
                    {type && (
                      <li>
                        {result.excluded.missingType === 1
                          ? t('helpMe.emptyTypeOne', { mismatch: result.excluded.typeMismatch })
                          : t('helpMe.emptyTypeMany', {
                              missing: result.excluded.missingType,
                              mismatch: result.excluded.typeMismatch,
                            })}
                      </li>
                    )}
                  </ul>
                  <p>{t('helpMe.emptyHint')}</p>
                </div>
              ) : (
                <>
                  <p className="rec-count">
                    {result.totalCount === 1
                      ? t('helpMe.budgetCountOne')
                      : t('budget.summaryAffordable', { count: result.totalCount })}
                    {result.totalCount > PERFECT_SHOW_LIMIT
                      ? t('helpMe.countTopSuffix', { limit: PERFECT_SHOW_LIMIT })
                      : t('helpMe.countMatchSuffix')}
                  </p>
                  {bandActive && result.excluded.noCapacity > 0 && (
                    <p className="rec-note">
                      {result.excluded.noCapacity === 1
                        ? t('helpMe.excludedCapacityOne', { count: result.excluded.noCapacity })
                        : t('helpMe.excludedCapacityMany', { count: result.excluded.noCapacity })}
                    </p>
                  )}
                  <p className="rec-note">{t('helpMe.orderNote')}</p>
                  <div className="rec-grid">
                    {result.matches.map((m) => {
                      const key = `${m.brand}|${m.name}`
                      const compared = compareKeys.includes(key)
                      const fav = favKeys.has(key)
                      return (
                        <article className="rec-card" key={key}>
                          <p className="rec-card-brand">{m.brand}</p>
                          <h4 className="rec-card-name">{m.name}</h4>
                          <p className="rec-card-price">
                            <b>{m.displayPrice}</b> <span>{t('common.currency')}</span>
                            {m.needsReview && (
                              <span className="rec-card-review" title={t('common.needsReviewTitle')}>
                                *
                              </span>
                            )}
                          </p>
                          <ul className="rec-card-reasons">
                            {m.reasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                          {m.keySpecs.length > 0 && (
                            <p className="rec-card-specs">
                              {m.keySpecs.map((spec) => (
                                <span key={spec.label} className="rec-card-spec" title={spec.label}>
                                  {spec.value}
                                </span>
                              ))}
                            </p>
                          )}
                          <div className="rec-card-actions">
                            {m.href && (
                              <a className="rec-card-link" href={m.href}>
                                {t('common.details')}
                              </a>
                            )}
                            <button
                              type="button"
                              className="rec-card-tool"
                              disabled={!compared && compareKeys.length >= COMPARE_LIMIT}
                              onClick={() => toggleCompareKey(key)}
                            >
                              {compared ? t('discover.inCompare') : t('budget.compare')}
                            </button>
                            <button
                              type="button"
                              className={`rec-card-tool ${fav ? 'is-active' : ''}`}
                              onClick={() => toggleFavorite(m.brand, m.name)}
                            >
                              {fav ? t('helpMe.inFavorites') : t('helpMe.addFavorite')}
                            </button>
                            <a href="#book" className="rec-card-tool rec-card-book">
                              {t('common.bookViewing')}
                            </a>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <p className="rec-disclaimer">{t('helpMe.disclaimer')}</p>
      </div>
    </section>
  )
}

export default Recommender
