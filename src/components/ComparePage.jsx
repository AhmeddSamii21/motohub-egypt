import { useEffect, useState } from 'react'
import {
  readCompareKeys,
  removeCompareKey,
  clearCompareKeys,
  COMPARE_EVENT,
  COMPARE_LIMIT,
} from '../data/compareStore'
import {
  COMPARE_PAGE_TITLE,
  MISSING_VALUE_LABEL,
  LEGEND_BETTER,
  LEGEND_EQUAL,
  LEGEND_MISSING,
  PRICE_REVIEW_NOTE,
  SUMMARY_NONE,
  buildCompareItems,
  buildCompareRows,
  buildSummaries,
} from '../data/compareTable'
import { modelHref } from '../data/modelSlug'
import { useLang } from '../i18n/LanguageContext'
import './ComparePage.css'

// النصوص العربية تأتي من compareTable/specGroups (مصادر مُجمَّدة) — نُترجمها عند العرض فقط.
const COMPARISON_LABEL_KEYS = {
  [COMPARE_PAGE_TITLE]: 'compare.pageTitle',
  [LEGEND_BETTER]: 'compare.legendBetter',
  [LEGEND_EQUAL]: 'compare.legendEqual',
  [LEGEND_MISSING]: 'compare.missingValue',
  [MISSING_VALUE_LABEL]: 'compare.missingValue',
  [PRICE_REVIEW_NOTE]: 'compare.priceReviewNote',
  [SUMMARY_NONE]: 'compare.summaryNone',
  'السعر': 'compare.priceLabel',
}
const WIN_LABEL_KEYS = {
  'سعر أقل': 'compare.winLowerPrice',
  'سرعة قصوى أعلى': 'compare.winHigherSpeed',
  'سعة وقود أكبر (مدى أطول)': 'compare.winFuelCapacity',
}
const SPEC_GROUP_TITLE_KEYS = {
  'المحرك والأداء': 'model.specGroupEngine',
  'الفرامل والتعليق': 'model.specGroupBrakes',
  'العجلات والإطارات': 'model.specGroupWheels',
  'التجهيزات والمواصفات الإضافية': 'model.specGroupExtras',
}
const SUMMARY_PREFIX = 'يتفوق في: '

const comparisonLabel = (value, t) => {
  const key = COMPARISON_LABEL_KEYS[value]
  return key ? t(key) : value
}
const specGroupTitle = (title, t) => {
  const key = SPEC_GROUP_TITLE_KEYS[title]
  return key ? t(key) : title
}
const summaryText = (summary, t) => {
  if (summary === SUMMARY_NONE) return t('compare.summaryNone')
  if (!summary.startsWith(SUMMARY_PREFIX)) return summary
  const points = summary.slice(SUMMARY_PREFIX.length).split(' · ').map((point) => {
    const key = WIN_LABEL_KEYS[point]
    return key ? t(key) : point
  })
  return t('compare.summaryWins', { points: points.join(' · ') })
}

/**
 * صفحة المقارنة الكاملة — جدول حقيقي <table>: عمود لكل موتوسيكل وصف واحد لكل مواصفة.
 * ضمان المحاذاة بنيوي: الصف يُبنى مرة واحدة من التسمية نفسها فتُقرأ كل الخلايا من
 * مواصفة التسمية ذاتها عبر كل الأعمدة — لا انزياح ممكن (خلاف البطاقات المنفصلة).
 * عمود التسميات مثبّت بـ position:sticky داخل تمرير أفقي آمن على الجوال.
 */
function ComparePage() {
  const { t } = useLang()
  const [keys, setKeys] = useState(readCompareKeys)

  useEffect(() => {
    const refresh = () => setKeys(readCompareKeys())
    window.addEventListener(COMPARE_EVENT, refresh)
    return () => window.removeEventListener(COMPARE_EVENT, refresh)
  }, [])

  const items = buildCompareItems(keys)

  if (items.length === 0) {
    return (
      <section className="section compare-page" aria-labelledby="compare-page-title">
        <div className="container">
          <h1 className="compare-page-title" id="compare-page-title">{comparisonLabel(COMPARE_PAGE_TITLE, t)}</h1>
          <div className="compare-empty">
            <p>{t('compare.emptyTitle')}</p>
            <p>
              {t('compare.emptyBefore')} <a href="#catalog">{t('common.catalog')}</a>{' '}
              {t('compare.emptyAfter', { limit: COMPARE_LIMIT })}
            </p>
            <a className="btn btn-primary" href="#catalog">{t('common.browseCatalog')}</a>
          </div>
        </div>
      </section>
    )
  }

  if (items.length < 2) {
    const only = items[0]
    return (
      <section className="section compare-page" aria-labelledby="compare-page-title">
        <div className="container">
          <h1 className="compare-page-title" id="compare-page-title">{comparisonLabel(COMPARE_PAGE_TITLE, t)}</h1>
          <div className="compare-empty">
            <p>{t('compare.oneSelected', { brand: only.brand, name: only.name })}</p>
            <p>
              {t('compare.addAnotherBefore')} <a href="#catalog">{t('common.catalog')}</a>{' '}
              {t('compare.addAnotherAfter')}
            </p>
            <div className="compare-empty-actions">
              <a className="btn btn-primary" href="#catalog">{t('common.browseCatalog')}</a>
              <button type="button" className="btn btn-ghost" onClick={() => clearCompareKeys()}>
                {t('compare.clearSelection')}
              </button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const rows = buildCompareRows(items)
  const summaries = buildSummaries(items, rows)

  return (
    <section className="section compare-page" aria-labelledby="compare-page-title">
      <div className="container">
        <h1 className="compare-page-title" id="compare-page-title">{comparisonLabel(COMPARE_PAGE_TITLE, t)}</h1>

        <ul className="compare-legend" aria-label={t('compare.legendAria')}>
          <li><span className="compare-cell better" aria-hidden="true" /> {comparisonLabel(LEGEND_BETTER, t)}</li>
          <li><span className="compare-cell equal" aria-hidden="true" /> {comparisonLabel(LEGEND_EQUAL, t)}</li>
          <li>{comparisonLabel(MISSING_VALUE_LABEL, t)} — {comparisonLabel(LEGEND_MISSING, t)}</li>
        </ul>

        <p className="compare-note">
          {comparisonLabel(PRICE_REVIEW_NOTE, t)} {t('compare.noteValues', { missing: comparisonLabel(MISSING_VALUE_LABEL, t) })}
        </p>

        <div className="compare-scroll" role="region" aria-label={t('compare.tableAria')} tabIndex={0}>
          <table className="compare-table">
            <caption className="sr-only">{t('compare.caption', { title: comparisonLabel(COMPARE_PAGE_TITLE, t) })}</caption>
            <colgroup>
              <col className="compare-col-labels" />
              {items.map((item) => <col key={item.key} />)}
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className="compare-corner">
                  <span className="sr-only">{t('compare.specColumn')}</span>
                </th>
                {items.map((item) => {
                  const href = modelHref(item.brand, item.name)
                  return (
                    <th scope="col" key={item.key} className="compare-head">
                      <button
                        type="button"
                        className="compare-head-remove"
                        onClick={() => removeCompareKey(item.key)}
                        aria-label={t('compare.removeAria', { name: item.name })}
                      >
                        {t('common.remove')} ×
                      </button>
                      <p className="compare-head-brand">{item.brand}</p>
                      {href ? (
                        <a className="compare-head-name" href={href}>{item.name}</a>
                      ) : (
                        <span className="compare-head-name">{item.name}</span>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              <tr className="compare-group-row" aria-hidden="true">
                <th scope="rowgroup" className="compare-group-cell">{t('compare.priceLabel')}</th>
                {items.map((item) => <td key={item.key} />)}
              </tr>
              <PriceRow row={rows.priceRow} />
              {rows.groups.map((group) => (
                <FragmentRows key={group.id} group={group} items={items} />
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="compare-summary-label">{t('compare.summaryLabel')}</th>
                {items.map((item, index) => (
                  <td key={item.key} className="compare-summary">
                    <p>{summaryText(summaries[index], t)}</p>
                    <a href="#book" className="btn btn-primary compare-cta">{t('common.bookViewing')}</a>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  )
}

/** صف السعر — خلية الصف الكاملة جاهزة من buildCompareRows */
function PriceRow({ row }) {
  const { t } = useLang()
  return (
    <tr className={row.status === 'equal' ? 'is-equal-row' : ''}>
      <th scope="row" className="compare-label">{comparisonLabel(row.label, t)}</th>
      {row.cells.map((cell, index) => (
        <td key={index} className={`compare-cell ${cell.highlight ? `is-${cell.highlight}` : ''}${row.status === 'equal' ? ' is-equal' : ''}`}>
          {comparisonLabel(cell.text, t)}
          {cell.highlight === 'better' && <span className="sr-only"> — {comparisonLabel(LEGEND_BETTER, t)}</span>}
          {row.status === 'equal' && <span className="sr-only"> — {comparisonLabel(LEGEND_EQUAL, t)}</span>}
        </td>
      ))}
    </tr>
  )
}

/** مجموعة مواصفات: صف عنوان المجموعة ثم صفوفها الموجودة فعلًا */
function FragmentRows({ group }) {
  const { t } = useLang()
  return (
    <>
      <tr className="compare-group-row">
        <th scope="rowgroup" colSpan={99} className="compare-group-cell">{specGroupTitle(group.title, t)}</th>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.id ?? row.label}>
          <th scope="row" className="compare-label">{comparisonLabel(row.label, t)}</th>
          {row.cells.map((cell, index) => (
            <td key={index} className={`compare-cell ${cell.highlight ? `is-${cell.highlight}` : ''}${row.status === 'equal' ? ' is-equal' : ''}`}>
              {comparisonLabel(cell.text, t)}
              {cell.highlight === 'better' && <span className="sr-only"> — {comparisonLabel(LEGEND_BETTER, t)}</span>}
              {row.status === 'equal' && <span className="sr-only"> — {comparisonLabel(LEGEND_EQUAL, t)}</span>}
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export default ComparePage
