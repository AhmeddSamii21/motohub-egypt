import { useState } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { CATALOG } from '../data/catalog'
import { GENERATED_BY_KEY } from '../data/modelDisplay'
import { calculateInstallmentPlan } from '../data/installmentMath'
import { storeRequestedModel, REQUESTED_MODEL_EVENT } from '../data/requestedModel'
import './InstallmentCalculator.css'

/**
 * حاسبة أقساط استرشادية بالكامل — مخطط تخطيط، لا عرض تمويل:
 * - السعر المُعبَّأ تلقائيًا يأتي من الأسعار الحالية المولّدة من دفتر العمل
 *   (generatedStock عبر GENERATED_BY_KEY، مفتاح brand|name) للمصادر الموثوقة فقط
 *   (stock / price-list)؛ وما ليس كذلك يبقى على سعر الكتالوج المُثبَّت،
 *   وموديلات الـ needsReview الأربعة تُعلَّم "سعر مرجعي غير مُتحقَّق" ولا تُقدَّم كسعر موثوق.
 * - الدفعة الأولى تُدخَل مباشرة بالجنيه المصري (فارغة = 0) — التحقق: سعر > 0 ودفعة ≥ 0
 *   ولا تتجاوز السعر.
 * - معدل الفائدة السنوي والرسوم مُدخلان من العميل (فارغان = 0) — لا يُفترض معدل ولا
 *   رسم صامتًا أبدًا. السيناريوهان منفصلان صراحةً: بلا فائدة (تقسيط بسيط) وبفائدة
 *   (فائدة متناقصة — معادلة الأنّوية الموثقة في installmentMath.js).
 * - مصدر جهات التمويل (Google Sheets للقراءة فقط) غير مُهيأ بعد — لا يوجد أي عرض تمويل
 *   حقيقي مُسترجَع هنا، والنواتج تقديرات تخطيط لا ضمان قبول من أي جهة.
 */
const TENORS = [6, 12, 18, 24, 36]

const parsePrice = (price) => Number(String(price).replace(/,/g, ''))
const formatEGP = (value) => value.toLocaleString('en-US')
const onlyDigits = (value) => value.replace(/[^\d]/g, '')
/** نسبة مئوية: أرقام + نقطة عشرية واحدة */
const onlyPercent = (value) => {
  const cleaned = value.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
}

// نص التحقق يأتي من installmentMath.js (منطق صرف لم يُعد كتابته) — نُترجمه هنا عند العرض فقط.
const CALC_ERROR_KEYS = {
  'أدخل سعر الموتوسيكل بالجنيه المصري': 'calc.error.priceMissing',
  'السعر يجب أن يكون أكبر من صفر': 'calc.error.pricePositive',
  'أدخل مدة التقسيط بالأشهر': 'calc.error.monthsMissing',
  'مدة التقسيط يجب أن تكون عددًا صحيحًا من الأشهر': 'calc.error.monthsInteger',
  'مدة التقسيط يجب أن تكون بين 1 و120 شهرًا': 'calc.error.monthsRange',
  'أدخل الدفعة الأولى بالجنيه أو اتركها فارغة': 'calc.error.downMissing',
  'الدفعة الأولى لا تقبل قيمة سالبة': 'calc.error.downNegative',
  'الدفعة الأولى لا تتجاوز سعر الموتوسيكل': 'calc.error.downExceeds',
  'أدخل الرسوم الإضافية بالجنيه أو اتركها فارغة': 'calc.error.feesMissing',
  'الرسوم الإضافية لا تقبل قيمة سالبة': 'calc.error.feesNegative',
  'أدخل معدل الفائدة السنوي كنسبة مئوية أو اتركه فارغًا': 'calc.error.rateMissing',
  'معدل الفائدة لا يقبل قيمة سالبة': 'calc.error.rateNegative',
  'معدل الفائدة أكبر من المعقول — تأكد من النسبة المئوية': 'calc.error.rateTooHigh',
  'القيم المُدخلة تُنتج أرقامًا أكبر من أن تُحسب — جرِّب قيمًا أصغر': 'common.overflowError',
}

const translateCalcError = (message, t) => {
  const key = CALC_ERROR_KEYS[message]
  if (!key) return message
  return key === 'calc.error.monthsRange' ? t(key, { min: 1, max: 120 }) : t(key)
}

function InstallmentCalculator() {
  const { t } = useLang()
  const [model, setModel] = useState('')
  const [price, setPrice] = useState('')
  const [downAmount, setDownAmount] = useState('')
  const [annualRate, setAnnualRate] = useState('')
  const [fees, setFees] = useState('')
  const [customMonths, setCustomMonths] = useState('')
  const [tenor, setTenor] = useState(12)
  const [needsReview, setNeedsReview] = useState(false)

  const onModelChange = (name) => {
    setModel(name)
    setNeedsReview(false)
    if (!name) return
    const group = CATALOG.find((g) => g.models.some((m) => m.name === name))
    const found = group?.models.find((m) => m.name === name)
    if (!group || !found) return
    // السعر الحالي المولّد للمصادر الموثوقة فقط؛ المحتاج للمراجعة أو الغائب يعود لسعر الكتالوج المُثبَّت
    const generated = GENERATED_BY_KEY.get(`${group.brand}|${name}`)
    if (generated && (generated.source === 'stock' || generated.source === 'price-list')) {
      setPrice(generated.price) // أرقام صرفة بلا فواصل — دون تغيير طريقة عرض أسعار الكتالوج
    } else {
      const marked = Boolean(generated?.needsReview)
      setNeedsReview(marked)
      setPrice(String(parsePrice(found.price))) // سلسلة الكتالوج كما هي بعد إزالة الفواصل — لا اختراع سعر
    }
  }

  // المدة: إدخال حر، والشرائح اختصارات تملأ نفس الإدخال — مصدر الحقيقة واحد
  const months = customMonths === '' ? tenor : Number(customMonths)
  const result = calculateInstallmentPlan({
    price,
    downPayment: downAmount,
    annualRatePercent: annualRate,
    months,
    fees,
  })
  const isValid = result.ok
  const interestBearing = isValid && result.scenario === 'interest-bearing'

  const onCtaClick = () => {
    if (!model) return
    storeRequestedModel(model)
    window.dispatchEvent(new CustomEvent(REQUESTED_MODEL_EVENT))
  }

  const pickTenor = (value) => {
    setTenor(value)
    setCustomMonths('')
  }

  return (
    <section className="section finance" id="installments">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.calculator')}</p>
          <h2 className="section-title">{t('calc.title')}</h2>
          <p className="section-sub">{t('calc.sub')}</p>
        </div>

        <div className="calc-panel">
          <div className="calc-controls">
            <div className="calc-field">
              <label className="calc-label" htmlFor="calc-model">
                {t('calc.modelLabel')}
              </label>
              <select
                id="calc-model"
                className="calc-select"
                value={model}
                onChange={(event) => onModelChange(event.target.value)}
              >
                <option value="">{t('calc.modelOption')}</option>
                {CATALOG.map((group) => (
                  <optgroup key={group.brand} label={group.brand}>
                    {group.models.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.name} — {item.price} {t('common.currency')}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="calc-field">
              <label className="calc-label" htmlFor="calc-price">
                {t('calc.priceLabel', { currency: t('common.currency') })}
                {model ? t('calc.priceAutoFilled') : ''}
              </label>
              <input
                id="calc-price"
                className="calc-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder={model ? '' : t('calc.pricePlaceholder')}
                value={price}
                onChange={(event) => setPrice(onlyDigits(event.target.value))}
              />
              {needsReview && (
                <p className="calc-down-value">{t('calc.needsReviewNote')}</p>
              )}
            </div>

            <div className="calc-field">
              <label className="calc-label" htmlFor="calc-down">
                {t('calc.downLabel', { currency: t('common.currency') })}
              </label>
              <input
                id="calc-down"
                className="calc-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder={t('calc.downPlaceholder')}
                value={downAmount}
                onChange={(event) => setDownAmount(onlyDigits(event.target.value))}
              />
              {isValid && downAmount !== '' && result.downPayment > 0 && (
                <p className="calc-down-value">
                  {t('calc.downValueLine', {
                    amount: formatEGP(result.downPayment),
                    financed: formatEGP(result.financed),
                    currency: t('common.currency'),
                  })}
                </p>
              )}
            </div>

            <div className="calc-field">
              <label className="calc-label" htmlFor="calc-rate">
                {t('calc.rateLabel')}
              </label>
              <input
                id="calc-rate"
                className="calc-input"
                type="text"
                inputMode="decimal"
                dir="ltr"
                placeholder={t('calc.ratePlaceholder')}
                value={annualRate}
                onChange={(event) => setAnnualRate(onlyPercent(event.target.value))}
              />
            </div>

            <div className="calc-field">
              <label className="calc-label" htmlFor="calc-fees">
                {t('calc.feesLabel', { currency: t('common.currency') })}
              </label>
              <input
                id="calc-fees"
                className="calc-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder={t('calc.feesPlaceholder')}
                value={fees}
                onChange={(event) => setFees(onlyDigits(event.target.value))}
              />
            </div>

            <div className="calc-field">
              <span className="calc-label" id="calc-tenor-label">
                {t('calc.tenorLabel')}
              </span>
              <div className="calc-tenor-chips" role="group" aria-labelledby="calc-tenor-label">
                {TENORS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`calc-chip ${customMonths === '' && tenor === value ? 'is-active' : ''}`}
                    aria-pressed={customMonths === '' && tenor === value}
                    onClick={() => pickTenor(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <input
                className="calc-input calc-tenor-custom"
                type="text"
                inputMode="numeric"
                dir="ltr"
                aria-label={t('calc.customMonthsLabel')}
                placeholder={t('calc.customMonthsPlaceholder')}
                value={customMonths}
                onChange={(event) => setCustomMonths(onlyDigits(event.target.value))}
              />
            </div>
          </div>

          <div className="calc-result" aria-live="polite">
            {isValid ? (
              <>
                <div className="calc-result-grid">
                  <div className="calc-stat calc-stat-focus">
                    <p className="calc-stat-label">{t('calc.monthlyLabel')}</p>
                    <p className="calc-stat-value" dir="ltr">
                      {formatEGP(result.monthly)}
                    </p>
                    <p className="calc-stat-unit">
                      {t('calc.monthlyUnit', { currency: t('common.currency'), months: result.months })}
                    </p>
                  </div>
                  <div className="calc-stat">
                    <p className="calc-stat-label">{t('calc.financedLabel')}</p>
                    <p className="calc-stat-value" dir="ltr">
                      {formatEGP(result.financed)}
                    </p>
                    <p className="calc-stat-unit">{t('common.currency')}</p>
                  </div>
                  <div className="calc-stat">
                    <p className="calc-stat-label">{t('calc.totalInstallmentsLabel')}</p>
                    <p className="calc-stat-value" dir="ltr">
                      {formatEGP(result.totalInstallments)}
                    </p>
                    <p className="calc-stat-unit">{t('common.currency')}</p>
                  </div>
                  <div className="calc-stat">
                    <p className="calc-stat-label">{t('calc.totalPaidLabel')}</p>
                    <p className="calc-stat-value" dir="ltr">
                      {formatEGP(result.totalPaid)}
                    </p>
                    <p className="calc-stat-unit">
                      {t('calc.totalPaidUnit', {
                        currency: t('common.currency'),
                        feesPart: result.fees > 0 ? t('calc.feesPart') : '',
                      })}
                    </p>
                  </div>
                </div>

                {interestBearing && (
                  <p className="calc-cost-line">
                    {t('calc.financingCostLine', {
                      amount: formatEGP(result.financingCost),
                      currency: t('common.currency'),
                    })}
                    {result.fees > 0 && (
                      <>{t('calc.financingCostFees', { amount: formatEGP(result.fees), currency: t('common.currency') })}</>
                    )}
                  </p>
                )}

                <p className="calc-note">
                  {interestBearing ? t('calc.noteInterest') : t('calc.noteZero')}{' '}
                  {result.fees > 0 && t('calc.noteFees')}
                  {t('calc.noteTail')}
                </p>

                <div className="calc-actions">
                  <a
                    href="#book"
                    className="btn btn-primary calc-cta"
                    onClick={onCtaClick}
                  >
                    {model ? t('calc.ctaWithFinancing') : t('common.bookViewing')}
                  </a>
                </div>
              </>
            ) : (
              <>
                <p className="calc-cta-hint">{translateCalcError(result.error, t)}</p>
                <div className="calc-actions">
                  <a
                    href="#book"
                    className="btn btn-primary calc-cta"
                    onClick={onCtaClick}
                  >
                    {model ? t('calc.ctaWithFinancing') : t('common.bookViewing')}
                  </a>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="calc-disclaimer">{t('calc.disclaimer')}</p>
      </div>
    </section>
  )
}

export default InstallmentCalculator
