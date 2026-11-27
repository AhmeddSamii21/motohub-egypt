import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { buildDiscoveryModels } from '../data/catalogDiscovery'
import { readCompareKeys, COMPARE_EVENT, COMPARE_LIMIT } from '../data/compareStore'
import { buildRunningCostComparison, costDifference } from '../data/runningCost'
import './RunningCostComparison.css'

/**
 * مقارنة تكاليف التشغيل — تستخدم تحديد المقارنة المشترك نفسه (compareStore، حد 3،
 * بلا تغيير لقواعد الاختيار) لتختار العميل موديلين أو ثلاثة، ثم يُدخل تقديرات
 * الاستهلاك لكل موديل — لأنه لا توجد أي بيانات استهلاك منشورة في مصادر المشروع
 * (تم فحص generatedModelDetails.js)، فكل قيمة استهلاك «تقدير العميل» لا مواصفة موثقة.
 *
 * افتراضات مشتركة واحدة (مسافة شهرية + سعر لتر) لكل الموديلات المُقارَنة.
 * صراحة البيانات: الموديل بلا استهلاك مُدخل يظهر «غير محسوب» ولا يُرتَّب أبدًا كأرخص،
 * والفرق يُحسب فقط بين محسوبين. لا خلط بين سعر الشراء وتكلفة التشغيل.
 */

const formatEGP = (value) => value.toLocaleString('en-US')
const onlyNumber = (value) => {
  const cleaned = value.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
}

const DISCOVERY_MODELS = buildDiscoveryModels()
const MODEL_BY_KEY = new Map(DISCOVERY_MODELS.map((model) => [model.key, model]))

// رسائل runningCost.js تُترجم عند العرض فقط — منطق المقارنة كما هو.
const RUNCOST_ERROR_KEYS = {
  'أدخل المسافة الشهرية بالكيلومترات': 'runCost.error.sharedKmMissing',
  'المسافة الشهرية لا تقبل قيمة سالبة': 'runCost.error.sharedKmNegative',
  'أدخل مسافة شهرية أكبر من صفر': 'runCost.error.sharedKmZero',
  'أدخل سعر لتر الوقود بالجنيه': 'runCost.error.sharedFuelMissing',
  'سعر اللتر لا يقبل قيمة سالبة': 'runCost.error.sharedFuelNegative',
  'أدخل سعر لتر أكبر من صفر': 'runCost.error.sharedFuelZero',
  'الاستهلاك يجب أن يكون أكبر من صفر': 'runCost.error.efficiencyPositive',
  'أدخل تقدير الاستهلاك لهذا الموديل': 'runCost.error.efficiencyEnterForModel',
  'القيم المُدخلة تُنتج أرقامًا أكبر من أن تُحسب — جرِّب قيمًا أصغر': 'common.overflowError',
}

const translateRunCostError = (message, t) => {
  const key = RUNCOST_ERROR_KEYS[message]
  return key ? t(key) : message
}

function RunningCostComparison() {
  const { t } = useLang()
  const [compareKeys, setCompareKeys] = useState(() => readCompareKeys())
  const [monthlyKm, setMonthlyKm] = useState('')
  const [fuelPrice, setFuelPrice] = useState('')
  const [consumption, setConsumption] = useState({})

  useEffect(() => {
    const refresh = () => setCompareKeys(readCompareKeys())
    window.addEventListener(COMPARE_EVENT, refresh)
    return () => window.removeEventListener(COMPARE_EVENT, refresh)
  }, [])

  const selected = useMemo(
    () =>
      compareKeys
        .map((key) => {
          const model = MODEL_BY_KEY.get(key)
          return model ? { key, brand: model.brand, name: model.name } : null
        })
        .filter(Boolean)
        .slice(0, COMPARE_LIMIT),
    [compareKeys],
  )

  // التقديرات المحفوظة (كم/لتر) لكل مفتاح — أفقي مع الاختيار
  const entries = useMemo(
    () => selected.map((item) => ({ ...item, kmPerLiter: consumption[item.key] ?? '' })),
    [selected, consumption],
  )

  const comparison = useMemo(
    () => buildRunningCostComparison(entries, { monthlyKm, fuelPrice }),
    [entries, monthlyKm, fuelPrice],
  )

  return (
    <section className="section runcost" id="running-cost">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('runCost.compareKicker')}</p>
          <h2 className="section-title">{t('runCost.compareTitle')}</h2>
          <p className="section-sub">{t('runCost.compareSub')}</p>
        </div>

        <div className="runcost-shared">
          <div className="runcost-field">
            <label className="runcost-label" htmlFor="runcost-km">
              {t('runCost.sharedKmLabel')}
            </label>
            <input
              id="runcost-km"
              className="runcost-input"
              type="text"
              inputMode="decimal"
              dir="ltr"
              placeholder={t('runCost.sharedKmPlaceholder')}
              value={monthlyKm}
              onChange={(event) => setMonthlyKm(onlyNumber(event.target.value))}
            />
          </div>
          <div className="runcost-field">
            <label className="runcost-label" htmlFor="runcost-price">
              {t('runCost.sharedPriceLabel', { currency: t('common.currency') })}
            </label>
            <input
              id="runcost-price"
              className="runcost-input"
              type="text"
              inputMode="decimal"
              dir="ltr"
              placeholder={t('runCost.sharedPricePlaceholder')}
              value={fuelPrice}
              onChange={(event) => setFuelPrice(onlyNumber(event.target.value))}
            />
          </div>
        </div>

        {selected.length === 0 ? (
          <p className="runcost-empty">
            {t('runCost.compareEmptyBefore')}
            <a href="#catalog">{t('common.catalog')}</a>
            {t('runCost.compareEmptyAfter')}
          </p>
        ) : comparison.ok ? (
          <>
            <div className="runcost-table-wrap">
              <table className="runcost-table">
                <thead>
                  <tr>
                    <th scope="col">{t('runCost.colModel')}</th>
                    <th scope="col">{t('runCost.colEfficiency')}</th>
                    <th scope="col">{t('runCost.monthlyFuelCostStat')}</th>
                    <th scope="col">{t('runCost.colAnnualCost')}</th>
                    <th scope="col" aria-hidden="true" className="runcost-badge-col">
                      {t('runCost.colDiff')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.rows.map((row) => (
                    <tr key={row.key} className={comparison.cheapestKey === row.key ? 'is-cheapest' : ''}>
                      <th scope="row">
                        <span className="runcost-model-brand">{row.brand}</span>
                        <span className="runcost-model-name">{row.name}</span>
                      </th>
                      <td>
                        <input
                          className="runcost-input runcost-input-inline"
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          aria-label={t('runCost.inlineEfficiencyAria', { brand: row.brand, name: row.name })}
                          placeholder={t('runCost.efficiencyPlaceholder')}
                          value={consumption[row.key] ?? ''}
                          onChange={(event) =>
                            setConsumption((prev) => ({ ...prev, [row.key]: onlyNumber(event.target.value) }))
                          }
                        />
                      </td>
                      <td>
                        {row.computed ? (
                          <span dir="ltr">{formatEGP(row.monthlyFuelCost)}</span>
                        ) : (
                          <span className="runcost-missing">{translateRunCostError(row.error, t)}</span>
                        )}
                      </td>
                      <td>
                        {row.computed ? (
                          <span dir="ltr">{formatEGP(row.annualFuelCost)}</span>
                        ) : (
                          <span className="runcost-missing">—</span>
                        )}
                      </td>
                      <td className="runcost-badge-col">
                        {comparison.cheapestKey === row.key && (
                          <span className="runcost-cheapest">{t('runCost.cheapestBadge')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {comparison.cheapestKey && comparison.rows.length >= 2 && (() => {
              const cheapest = comparison.rows.find((row) => row.key === comparison.cheapestKey)
              const others = comparison.rows.filter((row) => row.key !== comparison.cheapestKey && row.computed)
              return others.map((other) => {
                const diff = costDifference(cheapest, other)
                return (
                  <p className="runcost-diff" key={other.key}>
                    {t('runCost.diffLine', {
                      cheapest: cheapest.name,
                      other: other.name,
                      monthly: formatEGP(diff.monthly),
                      annual: formatEGP(diff.annual),
                      currency: t('common.currency'),
                    })}
                  </p>
                )
              })
            })()}

            {comparison.cheapestKey == null && comparison.rows.length >= 2 && (
              <p className="runcost-note">{t('runCost.notAllComputedNote')}</p>
            )}

            <p className="runcost-note">{t('runCost.compareNote')}</p>
          </>
        ) : (
          <p className="runcost-empty">{translateRunCostError(comparison.error, t)}</p>
        )}
      </div>
    </section>
  )
}

export default RunningCostComparison
