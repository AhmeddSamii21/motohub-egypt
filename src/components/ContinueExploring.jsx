import { useEffect, useState } from 'react'
import {
  readRecentlyViewed,
  removeRecentlyViewed,
  clearRecentlyViewed,
  RECENTLY_VIEWED_EVENT,
} from '../data/recentlyViewedStore'
import { readFavorites, FAVORITES_EVENT } from '../data/favoritesStore'
import { readCompareKeys, COMPARE_EVENT } from '../data/compareStore'
import { CATALOG } from '../data/catalog'
import { GENERATED_BY_KEY, formatDisplayPrice } from '../data/modelDisplay'
import { modelHref } from '../data/modelSlug'
import { AVAILABILITY_NOTE, LAST_RECORDED_PRICE_NOTE } from '../data/generatedStock'
import { useLang } from '../i18n/LanguageContext'
import './ContinueExploring.css'

/**
 * «واصل استكشافك» — قسم عودة على الصفحة الرئيسية يجمع: «شوهد مؤخرًا» (الحزمة B)
 * واختصارات: المفضلة / المقارنة / دليل الشراء / الكتالوج (الحزمة D).
 * كل شيء من المخازن المحلية القائمة (لا تكرار أنظمة) وبلا أي بيانات شخصية أو تتبع.
 */

/** سعر الكتالوج المُجمَّد كخط احتياطي لو غاب سجل المولَّد — كما ورد حرفيًا */
const CATALOG_PRICE_BY_KEY = new Map()
for (const group of CATALOG) {
  if (!group || !Array.isArray(group.models)) continue
  for (const model of group.models) {
    if (model && typeof model.name === 'string') CATALOG_PRICE_BY_KEY.set(`${group.brand}|${model.name}`, model.price)
  }
}

function ContinueExploring() {
  const { t } = useLang()
  const [recent, setRecent] = useState(() => readRecentlyViewed())
  const [favCount, setFavCount] = useState(() => readFavorites().length)
  const [compareCount, setCompareCount] = useState(() => readCompareKeys().length)
  // تأكيد التفريغ في خطوتين — لا تفريغ بخطوة واحدة
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    const refreshRecent = () => setRecent(readRecentlyViewed())
    const refreshFav = () => setFavCount(readFavorites().length)
    const refreshCompare = () => setCompareCount(readCompareKeys().length)
    window.addEventListener(RECENTLY_VIEWED_EVENT, refreshRecent)
    window.addEventListener(FAVORITES_EVENT, refreshFav)
    window.addEventListener(COMPARE_EVENT, refreshCompare)
    return () => {
      window.removeEventListener(RECENTLY_VIEWED_EVENT, refreshRecent)
      window.removeEventListener(FAVORITES_EVENT, refreshFav)
      window.removeEventListener(COMPARE_EVENT, refreshCompare)
    }
  }, [])

  const clearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3500)
      return
    }
    clearRecentlyViewed()
    setConfirmClear(false)
  }

  return (
    <section className="section rx" id="continue-exploring" aria-label={t('explore.aria')}>
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('explore.kicker')}</p>
          <h2 className="section-title">{t('explore.title')}</h2>
          <p className="section-sub">{t('explore.sub')}</p>
        </div>

        <div className="rx-panel">
          {/* —— شوهد مؤخرًا —— */}
          <div className="rx-recent" aria-label={t('explore.recentAria')}>
            <div className="rx-recent-head">
              <h3 className="rx-recent-title">{t('explore.recentTitle')}</h3>
              {recent.length > 0 && (
                <button
                  type="button"
                  className={`rx-clear ${confirmClear ? 'is-confirm' : ''}`}
                  onClick={clearAll}
                  title={confirmClear ? t('explore.confirmClear') : t('explore.clearAllTitle')}
                >
                  {confirmClear ? t('explore.confirmClear') : t('explore.clearAll')}
                </button>
              )}
            </div>

            {recent.length === 0 ? (
              <div className="rx-empty">
                <p className="rx-empty-title">{t('explore.emptyTitle')}</p>
                <p className="rx-empty-sub">{t('explore.emptySub')}</p>
                <a className="btn btn-ghost rx-empty-link" href="#catalog">
                  {t('common.browseCatalog')}
                </a>
              </div>
            ) : (
              <>
                <p className="rx-count" aria-live="polite">
                  {t('explore.count', { count: recent.length })}
                </p>
                <ul className="rx-grid">
                  {recent.map((item) => {
                    const key = `${item.brand}|${item.name}`
                    const info = GENERATED_BY_KEY.get(key)
                    const needsReview = Boolean(info && info.needsReview)
                    const availability = info && info.stockUnits > 0 ? AVAILABILITY_NOTE : LAST_RECORDED_PRICE_NOTE
                    const priceDisplay = info
                      ? formatDisplayPrice(info.price, info.source)
                      : CATALOG_PRICE_BY_KEY.get(key) ?? ''
                    return (
                      <li className="rx-card" key={key}>
                        <p className="rx-card-brand">{item.brand}</p>
                        <h4 className="rx-card-name">{item.name}</h4>
                        <p className="rx-card-price">
                          <b>{priceDisplay}</b> <span>{t('common.currency')}</span>
                          {needsReview && (
                            <span className="catalog-card-review" title={t('common.needsReviewTitle')}>
                              *
                            </span>
                          )}
                        </p>
                        <p className="rx-card-availability">{availability}</p>
                        <div className="rx-card-actions">
                          <a className="rx-card-link" href={modelHref(item.brand, item.name)}>
                            {t('common.details')}
                          </a>
                          <button
                            type="button"
                            className="rx-card-remove"
                            onClick={() => removeRecentlyViewed(item.brand, item.name)}
                            aria-label={t('explore.removeAria', { brand: item.brand, name: item.name })}
                          >
                            {t('common.remove')}
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>

          {/* —— اختصارات العودة —— */}
          <nav className="rx-shortcuts" aria-label={t('explore.shortcutsAria')}>
            <h3 className="rx-recent-title">{t('explore.shortcutsTitle')}</h3>
            <ul className="rx-shortcut-list">
              <li>
                <a className="rx-shortcut" href="#favorites">
                  <span className="rx-shortcut-label">{t('nav.favorites')}</span>
                  <span className="rx-shortcut-meta">
                    {favCount > 0 ? t('explore.favoritesSaved', { count: favCount }) : t('explore.favoritesEmpty')}
                  </span>
                </a>
              </li>
              <li>
                <a className="rx-shortcut" href="#compare">
                  <span className="rx-shortcut-label">{t('footer.comparePage')}</span>
                  <span className="rx-shortcut-meta">
                    {compareCount > 0 ? t('explore.compareCount', { count: compareCount }) : t('explore.compareEmpty')}
                  </span>
                </a>
              </li>
              <li>
                <a className="rx-shortcut" href="#guide">
                  <span className="rx-shortcut-label">{t('footer.buyingGuide')}</span>
                  <span className="rx-shortcut-meta">{t('explore.guideMeta')}</span>
                </a>
              </li>
              <li>
                <a className="rx-shortcut" href="#catalog">
                  <span className="rx-shortcut-label">{t('common.catalog')}</span>
                  <span className="rx-shortcut-meta">{t('explore.catalogMeta')}</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </section>
  )
}

export default ContinueExploring
