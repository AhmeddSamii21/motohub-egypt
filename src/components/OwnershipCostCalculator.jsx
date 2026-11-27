import { useState } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { calculateOwnershipCost } from '../data/ownershipCost'
import './OwnershipCostCalculator.css'

/**
 * حاسبة تكلفة تشغيل الموتوسيكل — استرشادية بالكامل وعلى المتصفح فقط:
 * - كل المدخلات من المستخدم (مسافة/أيام/استهلاك/سعر لتر/صيانة/مصاريف أخرى) — لا نفترض
 *   أي سعر وقود ولا أي رقم استهلاك لموديل معين؛ النتائج حصيلة معادلة على مُدخل
 *   المستخدم وحده.
 * - المسافة: وضعان (يومي × أيام الركوب، أو شهري مباشر) — التبديل لا يضيع البيانات:
 *   كل وضع يحتفظ بقيمته الخاصة في الحالة.
 * - بلا واجهة خلفية ولا تخزين ولا إرسال — حساب فوري في المتصفح، وبلا أي زر إجراء/CTA
 *   (زر «انظر الشرح» الوحيد أسفل الحاسبة يفتح مقارنة التشغيل على نفس القسم).
 * - المدخلات مُرشَّحة (أرقام + نقطة عشرية واحدة) ويظهر أول خطأ تحقق برسالة عربية
 *   مكان النتائج حتى تكتمل القيم الصحيحة.
 */

const formatEGP = (value) => value.toLocaleString('en-US')
const formatLiters = (value) => value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** أرقام + نقطة عشرية واحدة فقط: النقطة الثانية وأي محارف أخرى تُهمَل */
const onlyNumber = (value) => {
  const cleaned = value.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
}

const SHARED_FIELDS = [
  { id: 'cost-efficiency', key: 'kmPerLiter', labelKey: 'runCost.efficiencyLabel', placeholderKey: 'runCost.efficiencyPlaceholder' },
  { id: 'cost-fuel-price', key: 'fuelPrice', labelKey: 'runCost.fuelPriceLabel', placeholderKey: 'runCost.fuelPricePlaceholder' },
  { id: 'cost-maintenance', key: 'maintenance', labelKey: 'runCost.maintenanceLabel', placeholderKey: 'runCost.maintenancePlaceholder' },
  { id: 'cost-other', key: 'otherExpenses', labelKey: 'runCost.otherLabel', placeholderKey: 'runCost.otherPlaceholder' },
]

// رسائل التحقق مولّدة في ownershipCost.js (منطق صرف دون تعديل) — الترجمة عند العرض فقط.
const COST_ERROR_KEYS = {
  'أدخل المسافة الشهرية المقطوعة بالكيلومترات': 'runCost.error.monthlyKmMissing',
  'المسافة الشهرية لا تقبل قيمة سالبة': 'runCost.error.monthlyKmNegative',
  'أدخل مسافة شهرية أكبر من صفر': 'runCost.error.monthlyKmZero',
  'أدخل المسافة اليومية المقطوعة بالكيلومترات': 'runCost.error.dailyKmMissing',
  'المسافة اليومية لا تقبل قيمة سالبة': 'runCost.error.dailyKmNegative',
  'أدخل عدد أيام الركوب في الشهر': 'runCost.error.daysMissing',
  'أيام الركوب يجب أن تكون عددًا صحيحًا من 1 إلى 31': 'runCost.error.daysInteger',
  'أيام الركوب يجب أن تكون بين 1 و31 يومًا في الشهر': 'runCost.error.daysRange',
  'أدخل مسافة أكبر من صفر': 'runCost.error.distanceZero',
  'أدخل المصاريف الأخرى بالجنيه أو اتركها فارغة': 'runCost.error.otherMissing',
  'المصاريف الأخرى لا تقبل قيمة سالبة': 'runCost.error.otherNegative',
  'أدخل استهلاك الموتوسيكل (كم لكل لتر)': 'runCost.error.efficiencyMissing',
  'الاستهلاك يجب أن يكون أكبر من صفر — لا يمكن القسمة على صفر': 'runCost.error.efficiencyZero',
  'أدخل سعر لتر الوقود بالجنيه': 'runCost.error.fuelPriceMissing',
  'سعر اللتر لا يقبل قيمة سالبة': 'runCost.error.fuelPriceNegative',
  'أدخل تكلفة الصيانة والمصاريف الشهرية بالجنيه': 'runCost.error.maintenanceMissing',
  'تكلفة الصيانة والمصاريف لا تقبل قيمة سالبة': 'runCost.error.maintenanceNegative',
  'القيم المُدخلة تُنتج أرقامًا أكبر من أن تُحسب — جرِّب قيمًا أصغر': 'common.overflowError',
}

const translateCostError = (message, t) => {
  const key = COST_ERROR_KEYS[message]
  if (!key) return message
  return key === 'runCost.error.daysRange' ? t(key, { min: 1, max: 31 }) : t(key)
}

function OwnershipCostCalculator() {
  const { t } = useLang()
  const [distanceMode, setDistanceMode] = useState('daily')
  const [values, setValues] = useState({
    dailyKm: '',
    daysPerMonth: '',
    monthlyKm: '',
    kmPerLiter: '',
    fuelPrice: '',
    maintenance: '',
    otherExpenses: '',
  })

  const result = calculateOwnershipCost({ ...values, distanceMode })

  const onChange = (key) => (event) => {
    setValues((prev) => ({ ...prev, [key]: onlyNumber(event.target.value) }))
  }

  return (
    <section className="section ownership" id="ownership-cost">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.runningCost')}</p>
          <h2 className="section-title">{t('runCost.costTitle')}</h2>
          <p className="section-sub">{t('runCost.costSub')}</p>
        </div>

        <div className="cost-panel">
          <div className="cost-controls">
            <div className="cost-field">
              <span className="cost-label" id="cost-mode-label">
                {t('runCost.modeLabel')}
              </span>
              <div className="cost-chips" role="group" aria-labelledby="cost-mode-label">
                <button
                  type="button"
                  className={`cost-chip ${distanceMode === 'daily' ? 'is-active' : ''}`}
                  aria-pressed={distanceMode === 'daily'}
                  onClick={() => setDistanceMode('daily')}
                >
                  {t('runCost.modeDaily')}
                </button>
                <button
                  type="button"
                  className={`cost-chip ${distanceMode === 'monthly' ? 'is-active' : ''}`}
                  aria-pressed={distanceMode === 'monthly'}
                  onClick={() => setDistanceMode('monthly')}
                >
                  {t('runCost.modeMonthly')}
                </button>
              </div>
              <p className="cost-hint">{t('runCost.modeHint')}</p>
            </div>

            {distanceMode === 'daily' ? (
              <>
                <div className="cost-field">
                  <label className="cost-label" htmlFor="cost-daily-km">
                    {t('runCost.dailyKmLabel')}
                  </label>
                  <input
                    id="cost-daily-km"
                    className="cost-input"
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    placeholder={t('runCost.dailyKmPlaceholder')}
                    value={values.dailyKm}
                    onChange={onChange('dailyKm')}
                  />
                </div>
                <div className="cost-field">
                  <label className="cost-label" htmlFor="cost-days">
                    {t('runCost.daysLabel')}
                  </label>
                  <input
                    id="cost-days"
                    className="cost-input"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder={t('runCost.daysPlaceholder')}
                    value={values.daysPerMonth}
                    onChange={onChange('daysPerMonth')}
                  />
                </div>
              </>
            ) : (
              <div className="cost-field">
                <label className="cost-label" htmlFor="cost-monthly-km">
                  {t('runCost.monthlyKmLabel')}
                </label>
                <input
                  id="cost-monthly-km"
                  className="cost-input"
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  placeholder={t('runCost.monthlyKmPlaceholder')}
                  value={values.monthlyKm}
                  onChange={onChange('monthlyKm')}
                />
              </div>
            )}

            {SHARED_FIELDS.map((field) => (
              <div className="cost-field" key={field.key}>
                <label className="cost-label" htmlFor={field.id}>
                  {t(field.labelKey, { currency: t('common.currency') })}
                </label>
                <input
                  id={field.id}
                  className="cost-input"
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  placeholder={t(field.placeholderKey)}
                  value={values[field.key]}
                  onChange={onChange(field.key)}
                />
              </div>
            ))}
          </div>

          <div className="cost-result" aria-live="polite">
            {result.ok ? (
              <>
                <div className="cost-result-grid">
                  <div className="cost-stat">
                    <p className="cost-stat-label">{t('runCost.monthlyDistanceStat')}</p>
                    <p className="cost-stat-value" dir="ltr">
                      {formatEGP(result.monthlyKm)}
                    </p>
                    <p className="cost-stat-unit">{t('runCost.kmPerMonthUnit')}</p>
                  </div>
                  <div className="cost-stat">
                    <p className="cost-stat-label">{t('runCost.monthlyLitersStat')}</p>
                    <p className="cost-stat-value" dir="ltr">
                      {formatLiters(result.monthlyLiters)}
                    </p>
                    <p className="cost-stat-unit">{t('runCost.litersPerMonthUnit')}</p>
                  </div>
                  <div className="cost-stat">
                    <p className="cost-stat-label">{t('runCost.monthlyFuelCostStat')}</p>
                    <p className="cost-stat-value" dir="ltr">
                      {formatEGP(result.monthlyFuelCost)}
                    </p>
                    <p className="cost-stat-unit">{t('runCost.fuelCostUnit', { currency: t('common.currency') })}</p>
                  </div>
                  <div className="cost-stat cost-stat-focus">
                    <p className="cost-stat-label">{t('runCost.monthlyTotalStat')}</p>
                    <p className="cost-stat-value" dir="ltr">
                      {formatEGP(result.monthlyTotal)}
                    </p>
                    <p className="cost-stat-unit">{t('runCost.fuelCostUnit', { currency: t('common.currency') })}</p>
                  </div>
                  <div className="cost-stat">
                    <p className="cost-stat-label">{t('runCost.annualTotalStat')}</p>
                    <p className="cost-stat-value" dir="ltr">
                      {formatEGP(result.annualTotal)}
                    </p>
                    <p className="cost-stat-unit">{t('runCost.annualUnit', { currency: t('common.currency') })}</p>
                  </div>
                </div>

                <p className="cost-note">{t('runCost.note')}</p>
              </>
            ) : (
              <p className="cost-hint">{translateCostError(result.error, t)}</p>
            )}
          </div>
        </div>

        <div className="cost-compare-cta">
          <a href="#running-cost" className="btn btn-ghost">
            {t('runCost.compareCta')}
          </a>
        </div>

        <p className="cost-disclaimer">{t('runCost.disclaimer')}</p>
      </div>
    </section>
  )
}

export default OwnershipCostCalculator
