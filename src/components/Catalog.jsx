import { useEffect, useRef, useState } from 'react'
import { CATALOG } from '../data/catalog'
import { AVAILABILITY_NOTE, LAST_RECORDED_PRICE_NOTE } from '../data/generatedStock'
import { storeRequestedModel, REQUESTED_MODEL_EVENT } from '../data/requestedModel'
import { modelHref } from '../data/modelSlug'
import { GENERATED_BY_KEY, formatDisplayPrice } from '../data/modelDisplay'
import { readFavorites, toggleFavorite, FAVORITES_EVENT } from '../data/favoritesStore'
import {
  readCompareKeys,
  toggleCompareKey,
  clearCompareKeys,
  COMPARE_EVENT,
  COMPARE_LIMIT,
} from '../data/compareStore'
import {
  readShortlistKeys,
  toggleShortlistKey,
  SHORTLIST_EVENT,
} from '../data/shortlistStore'
import {
  buildDiscoveryModels,
  applyDiscoveryFilters,
  sortDiscovery,
  activeFilterChips,
  TYPE_VALUES,
  AVAILABILITY_OPTIONS,
  SORT_OPTIONS,
} from '../data/catalogDiscovery.js'
import { useLang } from '../i18n/LanguageContext'
import ModelCompare from './ModelCompare'
import Brands from './Brands'
import './Catalog.css'

const ALL_BRANDS = 'all'

/** حد أقصى للمقارنة في المرة الواحدة — من المخزن المشترك (يُستخدم في صفحة المقارنة أيضًا) */
const MAX_COMPARE = COMPARE_LIMIT

/** كل موديلات الكتالوج مفهرسة بمفتاح ماركة|اسم لثبات التحديد عبر التصفية والترتيب */
const ALL_MODELS_INDEXED = CATALOG.flatMap((group) =>
  group.models.map((model) => ({
    ...model,
    brand: group.brand,
    key: `${group.brand}|${model.name}`,
  }))
)
const _MODEL_BY_KEY = new Map(ALL_MODELS_INDEXED.map((model) => [model.key, model]))

/**
 * بيانات الاكتشاف المُثراة (سعر رقمي/سعة/سرعة/نوع/توفر) — تُحسب مرة من المصادر
 * المُجمَّدة نفسها (كتالوج + مخزون مُولَّد + مواصفات مُولَّدة) — بلا تكرار لمصدر الحقيقة.
 */
const DISCOVERY_MODELS = buildDiscoveryModels()

const CC_BANDS = [
  { id: '', label: 'كل السعات', min: null, max: null },
  { id: 'small', label: 'حتى 150cc', min: null, max: 150 },
  { id: 'mid', label: 'أكبر من 150 حتى 200cc', min: 150, max: 200 },
  { id: 'big', label: 'أكبر من 200cc', min: 200, max: null },
]

// مفاتيح الترجمة للنصوص المعروضة فقط — القيم/المعرفات المستخدمة في الفلاتر تبقى كما هي.
const CC_BAND_LABEL_KEYS = {
  '': 'catalog.ccAll',
  small: 'catalog.ccSmall',
  mid: 'catalog.ccMid',
  big: 'catalog.ccBig',
}
const TYPE_LABEL_KEYS = {
  'سكوتر': 'catalog.typeScooter',
  'موتوسيكل': 'catalog.typeMotorcycle',
  'بيتش باجي': 'catalog.typeBeachBuggy',
  'جولف كار': 'catalog.typeGolfCart',
}
const AVAILABILITY_OPTION_KEYS = {
  all: 'catalog.availabilityAll',
  'in-stock': 'catalog.availabilityInStock',
  'no-stock': 'catalog.availabilityNoStock',
}
const SORT_LABEL_KEYS = {
  default: 'catalog.sortDefault',
  'price-asc': 'catalog.sortPriceAsc',
  'price-desc': 'catalog.sortPriceDesc',
  'cc-asc': 'catalog.sortCcAsc',
  'speed-desc': 'catalog.sortSpeedDesc',
}
const STOCK_NOTE_KEYS = {
  [AVAILABILITY_NOTE]: 'catalog.noteInStock',
  [LAST_RECORDED_PRICE_NOTE]: 'catalog.noteLastPrice',
}

const translateByKey = (map, value, t, fallback = value) => {
  const key = map[value]
  return key ? t(key) : fallback
}

function ModelCard({ brand, model, compared, onToggleCompare, compareDisabled, fav, onToggleFav, shortlisted, onToggleShortlist }) {
  const { t } = useLang()
  const info = GENERATED_BY_KEY.get(`${brand}|${model.name}`)
  const needsReview = Boolean(info && info.needsReview)
  // موديل بسجل Stock مُطابَق، وبه وحدات مسجّلة: مؤشر «متاح» الموجز (بلا تحذير)
  // وسائر الحالات (قائمة الأسعار أو الكتالوج) | بلا سجل Stock: تحذير آخر سعر مسجل
  // التوفر يبقى مجهولًا ولا يُوصف الموديل بأنه غير متوفر.
  const availability = info && info.stockUnits > 0 ? AVAILABILITY_NOTE : LAST_RECORDED_PRICE_NOTE
  return (
    <li className="catalog-card" data-card-brand={brand}>
      <a
        className="catalog-card-overlay"
        href={modelHref(brand, model.name)}
        aria-label={t('featured.detailsAria', { brand, name: model.name })}
      />
      <div className="catalog-card-top">
        <p className="catalog-card-brand">{brand}</p>
        <div className="catalog-card-tools">
          <button
            type="button"
            className={`catalog-card-compare ${compared ? 'is-selected' : ''}`}
            aria-pressed={compared}
            disabled={compareDisabled && !compared}
            onClick={() => onToggleCompare(`${brand}|${model.name}`)}
          >
            {t('budget.compare')}
          </button>
          <button
            type="button"
            className={`catalog-card-shortlist ${shortlisted ? 'is-selected' : ''}`}
            aria-pressed={shortlisted}
            aria-label={shortlisted
              ? t('catalog.shortlistRemoveAria', { brand, name: model.name })
              : t('catalog.shortlistAddAria', { brand, name: model.name })}
            title={shortlisted ? t('catalog.shortlistInTitle') : t('catalog.shortlistAddTitle')}
            onClick={() => onToggleShortlist(`${brand}|${model.name}`)}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill={shortlisted ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
          </button>
          <button
            type="button"
            className={`catalog-card-fav ${fav ? 'is-active' : ''}`}
            aria-pressed={fav}
            aria-label={fav
              ? t('budget.favRemoveAria', { brand, name: model.name })
              : t('budget.favAddAria', { brand, name: model.name })}
            title={fav ? t('budget.favInTitle') : t('budget.favAddTitle')}
            onClick={() => onToggleFav(brand, model.name)}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill={fav ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
            </svg>
          </button>
        </div>
      </div>
      <h4 className="catalog-card-name">{model.name}</h4>
      <p className="catalog-card-price">
        <b>{formatDisplayPrice(info ? info.price : model.price, info && info.source)}</b> <span>{t('common.currency')}</span>
        {needsReview && <span className="catalog-card-review" title={t('common.needsReviewTitle')}>*</span>}
      </p>
      <p className="catalog-card-availability">{translateByKey(STOCK_NOTE_KEYS, availability, t)}</p>
      <a
        href="#book"
        className="catalog-card-cta"
        onClick={() => {
          storeRequestedModel(model.name)
          // حدث مخصص: الضغط على نفس الهاش (#book مجددًا) لا يُطلق hashchange
          window.dispatchEvent(new CustomEvent(REQUESTED_MODEL_EVENT))
        }}
      >
        {t('common.bookViewing')}
        <svg
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 12H5m7-7l-7 7 7 7" />
        </svg>
      </a>
    </li>
  )
}

function Catalog() {
  const { t } = useLang()
  const [brand, setBrand] = useState(ALL_BRANDS)
  const [query, setQuery] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [ccBand, setCcBand] = useState('')
  const [types, setTypes] = useState([])
  const [availability, setAvailability] = useState('all')
  const [speedMin, setSpeedMin] = useState('')
  const [sort, setSort] = useState('default')
  const [compareOpen, setCompareOpen] = useState(false)

  // تحديد المقارنة: مخزن مشترك دائم (localStorage) تشاركه صفحة المقارنة الكاملة —
  // نفس نمط شارة المفضلة: حالة محلية + حدث مخصص للتحديث الفوري بين المكوّنات
  const [compareKeys, setCompareKeys] = useState([])
  
  useEffect(() => {
    const refresh = () => {
      console.log('Refreshing compareKeys:', readCompareKeys())
      setCompareKeys(readCompareKeys())
    }
    refresh() // Initial load
    window.addEventListener(COMPARE_EVENT, refresh)
    return () => window.removeEventListener(COMPARE_EVENT, refresh)
  }, [])

  // المفضلة: مجموعة المفاتيح الحالية — تُحدَّث عبر حدث المفضلة (نفس نمط شارة السلة)
  const [favKeys, setFavKeys] = useState(() => new Set(readFavorites().map((item) => `${item.brand}|${item.name}`)))
  useEffect(() => {
    const refresh = () => setFavKeys(new Set(readFavorites().map((item) => `${item.brand}|${item.name}`)))
    window.addEventListener(FAVORITES_EVENT, refresh)
    return () => window.removeEventListener(FAVORITES_EVENT, refresh)
  }, [])

  // القائمة القابلة للمشاركة: مجموعة المفاتيح الحالية — تُحدَّث عبر حدث القائمة
  const [shortlistKeys, setShortlistKeys] = useState(() => new Set(readShortlistKeys()))
  useEffect(() => {
    const refresh = () => setShortlistKeys(new Set(readShortlistKeys()))
    window.addEventListener(SHORTLIST_EVENT, refresh)
    return () => window.removeEventListener(SHORTLIST_EVENT, refresh)
  }, [])

  const toggleCompare = (key) => {
    toggleCompareKey(key) // المخزن يطلق الحدث فتتحدث الحالة المحلية بالمعالج أعلاه
  }

  const toggleShortlist = (key) => {
    toggleShortlistKey(key) // المخزن يطلق الحدث فتتحدث الحالة المحلية بالمعالج أعلاه
  }

  // ===== منطق الاكتشاف: فلاتر مجمَّعة + ترتيب — المنطق النقي في catalogDiscovery.js =====
  const numeric = (value) => {
    if (value === '' || value == null) return null
    const parsed = Number(String(value).replace(/,/g, ''))
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  }
  const band = CC_BANDS.find((b) => b.id === ccBand)
  const filters = {
    query,
    brand,
    priceMin: numeric(priceMin),
    priceMax: numeric(priceMax),
    ccMin: band ? band.min : null,
    ccMax: band ? band.max : null,
    types,
    availability,
    speedMin: numeric(speedMin),
  }
  const { items: filteredModels, excludedNoValue } = applyDiscoveryFilters(DISCOVERY_MODELS, filters)
  const results = sortDiscovery(filteredModels, sort)
  const chips = activeFilterChips(filters)
  const clearChip = (clear) => {
    if ('query' in clear) setQuery(clear.query)
    if ('brand' in clear) setBrand(clear.brand)
    if ('priceMin' in clear) { setPriceMin(clear.priceMin == null ? '' : String(clear.priceMin)); setPriceMax(clear.priceMax == null ? '' : String(clear.priceMax)) }
    if ('ccMin' in clear) setCcBand('')
    if ('types' in clear) setTypes(clear.types)
    if ('availability' in clear) setAvailability(clear.availability)
    if ('speedMin' in clear) setSpeedMin(clear.speedMin == null ? '' : String(clear.speedMin))
  }
  const resetFilters = () => {
    setBrand(ALL_BRANDS)
    setQuery('')
    setPriceMin('')
    setPriceMax('')
    setCcBand('')
    setTypes([])
    setAvailability('all')
    setSpeedMin('')
  }
  const filtersActive = chips.length > 0

  // العرض المجمَّع بالماركة يبقى افتراضيًا حين لا فلاتر ولا ترتيب سعري (نفس سلوك التمرير للماركة)؛
  // وإلا قائمة مسطحة من نتائج الاكتشاف (البطاقة تعرض اسم الماركة دائمًا)
  const visibleGroups =
    !filtersActive && sort === 'default'
      ? CATALOG.map((group) => ({
          ...group,
          models: results.filter((model) => model.brand === group.brand),
        })).filter((group) => group.models.length > 0)
      : []
  const visibleCount = results.length

  const compareItems = compareKeys.map((key) => {
    const model = DISCOVERY_MODELS.find(m => m.key === key)
    return model ? {
      ...model,
      brand: model.brand,
      name: model.name,
      key: model.key
    } : null
  }).filter(Boolean)

  const sortedFlatModels = results

  const hasFilters = filtersActive || sort !== 'default'

  // النصوص المعروضة تُترجم عند العرض من المعرفات/القيم نفسها — دون تغيير منطق الفلاتر.
  const ccBandLabel = (id) => translateByKey(CC_BAND_LABEL_KEYS, id, t)
  const typeLabel = (value) => translateByKey(TYPE_LABEL_KEYS, value, t)
  const availabilityLabel = (id) => translateByKey(AVAILABILITY_OPTION_KEYS, id, t)
  const sortLabel = (id) => translateByKey(SORT_LABEL_KEYS, id, t, t('catalog.matchingResults'))
  const chipLabel = (chip) => {
    switch (chip.id) {
      case 'query':
        return t('catalog.chipQuery', { value: query.trim() })
      case 'brand':
        return t('catalog.chipBrand', { value: brand })
      case 'price': {
        const min = numeric(priceMin)
        const max = numeric(priceMax)
        if (min != null && max != null) {
          return t('catalog.chipPriceRange', { min, max, currency: t('common.currency') })
        }
        if (min != null) return t('catalog.chipPriceFrom', { value: min, currency: t('common.currency') })
        return t('catalog.chipPriceTo', { value: max, currency: t('common.currency') })
      }
      case 'cc': {
        const min = band ? band.min : null
        const max = band ? band.max : null
        if (min != null && max != null) return t('catalog.chipCcRange', { min, max })
        if (min != null) return t('catalog.chipCcMin', { value: min })
        return t('catalog.chipCcMax', { value: max })
      }
      case 'types':
        return t('catalog.chipType', { value: types.map(typeLabel).join(' / ') })
      case 'availability':
        return t('catalog.chipAvailability', { value: availabilityLabel(availability) })
      case 'speed':
        return t('catalog.chipSpeed', { value: numeric(speedMin) })
      default:
        return chip.label
    }
  }
  const excludedParts = []
  if (excludedNoValue.cc > 0) excludedParts.push(t('catalog.excludedCc', { count: excludedNoValue.cc }))
  if (excludedNoValue.type > 0) excludedParts.push(t('catalog.excludedType', { count: excludedNoValue.type }))
  if (excludedNoValue.topSpeed > 0) excludedParts.push(t('catalog.excludedSpeed', { count: excludedNoValue.topSpeed }))

  // ===== ماركات داخل المعرض → الكتالوج =====
  // البطاق تعرض ماركة (وليس موديلًا)، لذا الهدف الموثوق: فلتر الماركة + تمرير إلى
  // مجموعة الماركة (الترتيب الأصلي) أو أول بطاقة من موديلاتها (الترتيب السعري).
  // المرجع يُستهلك مرة واحدة بعد إعادة التصيير فيصير التمرير بلا سباقات.
  const pendingBrandScrollRef = useRef(null)

  const handleBrandSelect = (brandName) => {
    pendingBrandScrollRef.current = brandName
    setBrand(brandName)
  }

  useEffect(() => {
    const wanted = pendingBrandScrollRef.current
    if (!wanted) return
    pendingBrandScrollRef.current = null
    const esc = window.CSS ? CSS.escape(wanted) : wanted.replace(/["\\]/g, '\\$&')
    const groupEl = document.querySelector(`.catalog-group[data-brand="${esc}"]`)
    const cardEl = document.querySelector(`.catalog-card[data-card-brand="${esc}"]`)
    const target = sort === 'default' ? (groupEl || cardEl) : (cardEl || groupEl)
    if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [brand, sort])

  return (
    <>
      {/* قائمة الماركات أعلى قسم الكتالوج مباشرة — نظرة فورية على الماركات عند الوصول للقسم */}
      <Brands onBrandSelect={handleBrandSelect} />
      <section className="section catalog" id="catalog">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('catalog.kicker')}</p>
          <h2 className="section-title">{t('catalog.title')}</h2>
          <p className="section-sub">{t('catalog.sub')}</p>
        </div>

        <div className="catalog-tools">
          <label className="catalog-field catalog-field-search">
            <span className="catalog-field-label">{t('catalog.searchLabel')}</span>
            <div className="catalog-search-wrap">
              <input
                type="search"
                className="catalog-search"
                placeholder={t('catalog.searchPlaceholder')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="catalog-search-clear"
                  aria-label={t('catalog.clearSearchAria')}
                  onClick={() => setQuery('')}
                >
                  ×
                </button>
              )}
            </div>
          </label>

          <label className="catalog-field">
            <span className="catalog-field-label">{t('budget.brandLabel')}</span>
            <select
              className="catalog-select"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
            >
              <option value={ALL_BRANDS}>{t('budget.allBrands')}</option>
              {CATALOG.map((group) => (
                <option key={group.brand} value={group.brand}>
                  {group.brand}
                </option>
              ))}
            </select>
          </label>

          <div className="catalog-field catalog-field-price">
            <span className="catalog-field-label" id="catalog-price-label">{t('catalog.priceLabel', { currency: t('common.currency') })}</span>
            <div className="catalog-price-inputs" role="group" aria-labelledby="catalog-price-label">
              <input
                type="text"
                inputMode="numeric"
                className="catalog-input"
                dir="ltr"
                placeholder={t('catalog.priceFromPlaceholder')}
                aria-label={t('catalog.priceMinAria')}
                value={priceMin}
                onChange={(event) => setPriceMin(event.target.value.replace(/[^\d]/g, ''))}
              />
              <span aria-hidden="true">—</span>
              <input
                type="text"
                inputMode="numeric"
                className="catalog-input"
                dir="ltr"
                placeholder={t('catalog.priceToPlaceholder')}
                aria-label={t('catalog.priceMaxAria')}
                value={priceMax}
                onChange={(event) => setPriceMax(event.target.value.replace(/[^\d]/g, ''))}
              />
            </div>
          </div>

          <div className="catalog-field">
            <span className="catalog-field-label" id="catalog-cc-label">{t('catalog.ccLabel')}</span>
            <div className="catalog-chips" role="group" aria-labelledby="catalog-cc-label">
              {CC_BANDS.map((b) => (
                <button
                  key={b.id || 'any'}
                  type="button"
                  className={`catalog-chip ${ccBand === b.id ? 'is-active' : ''}`}
                  aria-pressed={ccBand === b.id}
                  onClick={() => setCcBand(b.id)}
                >
                  {ccBandLabel(b.id)}
                </button>
              ))}
            </div>
          </div>

          <div className="catalog-field">
            <span className="catalog-field-label" id="catalog-type-label">{t('budget.typeLabel')}</span>
            <div className="catalog-chips" role="group" aria-labelledby="catalog-type-label">
              <button
                type="button"
                className={`catalog-chip ${types.length === 0 ? 'is-active' : ''}`}
                aria-pressed={types.length === 0}
                onClick={() => setTypes([])}
              >
                {t('budget.allTypes')}
              </button>
              {TYPE_VALUES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`catalog-chip ${types.includes(type) ? 'is-active' : ''}`}
                  aria-pressed={types.includes(type)}
                  onClick={() =>
                    setTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]))
                  }
                >
                  {typeLabel(type)}
                </button>
              ))}
            </div>
          </div>

          <label className="catalog-field">
            <span className="catalog-field-label">{t('catalog.availabilityLabel')}</span>
            <select
              className="catalog-select"
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
            >
              {AVAILABILITY_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {availabilityLabel(option.id)}
                </option>
              ))}
            </select>
          </label>

          <label className="catalog-field">
            <span className="catalog-field-label">{t('catalog.sortLabel')}</span>
            <select
              className="catalog-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {sortLabel(option.id)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="catalog-results" aria-live="polite">
          {t('catalog.resultsCount', {
            count: visibleCount,
            total: CATALOG.reduce((sum, group) => sum + group.models.length, 0),
          })}
        </p>

        {chips.length > 0 && (
          <div className="catalog-active" role="group" aria-label={t('catalog.activeFiltersAria')}>
            <span className="catalog-active-title">{t('catalog.activeFiltersTitle')}</span>
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="catalog-active-chip"
                onClick={() => clearChip(chip.clear)}
                aria-label={t('catalog.removeFilterAria', { label: chipLabel(chip) })}
              >
                {chipLabel(chip)} <span aria-hidden="true">×</span>
              </button>
            ))}
            <button type="button" className="catalog-active-clear" onClick={resetFilters}>
              {t('catalog.clearAllFilters')}
            </button>
          </div>
        )}

        {filtersActive && excludedNoValue.cc + excludedNoValue.type + excludedNoValue.topSpeed > 0 && (
          <p className="catalog-excluded-note">
            {t('catalog.excludedPrefix')} {excludedParts.join(' · ')} — {t('catalog.excludedTail')}
          </p>
        )}

        {visibleCount === 0 ? (
          <div className="catalog-empty">
            <p className="catalog-empty-title">{t('catalog.emptyTitle')}</p>
            <p className="catalog-empty-sub">{t('catalog.emptySub')}</p>
            {hasFilters && (
              <button type="button" className="btn btn-ghost catalog-empty-reset" onClick={resetFilters}>
                {t('catalog.resetFilters')}
              </button>
            )}
          </div>
        ) : !filtersActive && sort === 'default' ? (
          <div className="catalog-groups">
            {visibleGroups.map((group) => (
              <div className="catalog-group" key={group.brand} data-brand={group.brand}>
                <h3 className="catalog-brand">
                  {group.brand}
                  <span className="catalog-brand-count">{group.models.length}</span>
                </h3>
                <ul className="catalog-grid">
                  {group.models.map((model) => (
                    <ModelCard
                      key={model.name}
                      brand={group.brand}
                      model={model}
                      compared={compareKeys.includes(`${group.brand}|${model.name}`)}
                      onToggleCompare={toggleCompare}
                      compareDisabled={compareKeys.length >= MAX_COMPARE}
                      fav={favKeys.has(`${group.brand}|${model.name}`)}
                      onToggleFav={toggleFavorite}
                      shortlisted={shortlistKeys.has(`${group.brand}|${model.name}`)}
                      onToggleShortlist={toggleShortlist}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="catalog-groups">
            <div className="catalog-group">
              <h3 className="catalog-brand">
                {sort === 'default' || !SORT_LABEL_KEYS[sort] ? t('catalog.matchingResults') : sortLabel(sort)}
                <span className="catalog-brand-count">{visibleCount}</span>
              </h3>
              <ul className="catalog-grid">
                {sortedFlatModels.map((model) => (
                  <ModelCard
                    key={model.name}
                    brand={model.brand}
                    model={model}
                    compared={compareKeys.includes(model.key)}
                    onToggleCompare={toggleCompare}
                    compareDisabled={compareKeys.length >= MAX_COMPARE}
                    fav={favKeys.has(model.key)}
                    onToggleFav={toggleFavorite}
                    shortlisted={shortlistKeys.has(model.key)}
                    onToggleShortlist={toggleShortlist}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}

        <p className="disclaimer">
          {t('catalog.disclaimer')}
        </p>

        {compareItems.length > 0 && !compareOpen && (
          <div className="compare-bar" role="region" aria-label={t('catalog.compareBarAria')}>
            <div className="compare-bar-chips">
              {compareItems.map((item) => (
                <span className="compare-chip" key={item.key}>
                  <span className="compare-chip-name" title={item.brand}>{item.name}</span>
                  <button
                    type="button"
                    className="compare-chip-remove"
                    onClick={() => toggleCompare(item.key)}
                    aria-label={t('catalog.removeFromCompareAria', { name: item.name })}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="compare-bar-actions">
              {compareKeys.length >= MAX_COMPARE && (
                <span className="compare-bar-note">{t('catalog.compareLimitNote', { max: MAX_COMPARE })}</span>
              )}
              <button
                type="button"
                className="btn btn-primary compare-bar-open"
                onClick={() => setCompareOpen(true)}
              >
                {t('catalog.compareButton', { count: compareItems.length })}
              </button>
              <a className="btn btn-ghost compare-bar-page" href="#compare">
                {t('catalog.compareFullPage')}
              </a>
              <button type="button" className="btn btn-ghost compare-bar-clear" onClick={() => clearCompareKeys()}>
                {t('catalog.clear')}
              </button>
            </div>
          </div>
        )}

        <ModelCompare
          open={compareOpen}
          items={compareItems}
          onClose={() => setCompareOpen(false)}
          onRemove={(key) => toggleCompare(key)}
          onClear={() => {
            clearCompareKeys()
            setCompareOpen(false)
          }}
        />
      </div>
    </section>
    </>
  )
}

export default Catalog
