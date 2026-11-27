import { useEffect, useState } from 'react'
import { readFavorites, removeFavorite, FAVORITES_EVENT } from '../data/favoritesStore'
import { CATALOG } from '../data/catalog'
import { GENERATED_BY_KEY, formatDisplayPrice } from '../data/modelDisplay'
import { modelHref } from '../data/modelSlug'
import { AVAILABILITY_NOTE, LAST_RECORDED_PRICE_NOTE } from '../data/generatedStock'
import { useLang } from '../i18n/LanguageContext'
import './Favorites.css'

/**
 * «المفضلة» — عرض قائمة الموديلات المفضَّلة من التخزين المحلي الدائم:
 * - القراءة عند كل تغيير عبر حدث المفضلة؛ البيانات من الكتالوج والمصدر المولَّد فقط
 *   (السعر بنفس منطق بطاقات الكتالوج، والتوفر بنفس القاعدتين المتاح/آخر سعر مسجل).
 * - بلا أي علاقة بالسلة أو الشراء: الإزالة هنا تُغيّر المفضلة فقط.
 * - قائمة فاضية ⇒ حالة فراغ صادقة مع رابط العودة للكتالوج.
 */

const STOCK_NOTE_KEYS = {
  [AVAILABILITY_NOTE]: 'catalog.noteInStock',
  [LAST_RECORDED_PRICE_NOTE]: 'catalog.noteLastPrice',
}

const stockNote = (note, t) => {
  const key = STOCK_NOTE_KEYS[note]
  return key ? t(key) : note
}

/** سعر الكتالوج المُجمَّد كخط احتياطي لو غاب سجل المولَّد — كما ورد حرفيًا بلا تنسيق إضافي */
const CATALOG_PRICE_BY_KEY = new Map()
for (const group of CATALOG) {
  if (!group || !Array.isArray(group.models)) continue
  for (const model of group.models) {
    if (model && typeof model.name === 'string') CATALOG_PRICE_BY_KEY.set(`${group.brand}|${model.name}`, model.price)
  }
}

function Favorites() {
  const { t } = useLang()
  const [favorites, setFavorites] = useState(() => readFavorites())

  useEffect(() => {
    const refresh = () => setFavorites(readFavorites())
    window.addEventListener(FAVORITES_EVENT, refresh)
    return () => window.removeEventListener(FAVORITES_EVENT, refresh)
  }, [])

  return (
    <section className="section favorites" id="favorites-model">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.favorites')}</p>
          <h2 className="section-title">{t('favs.title')}</h2>
          <p className="section-sub">{t('favs.sub')}</p>
        </div>

        <div className="fav-panel">
          <p className="fav-count" aria-live="polite">
            {favorites.length === 0
              ? t('favs.countEmpty')
              : t('nav.badgeFavorites', { count: favorites.length })}
          </p>

          {favorites.length === 0 ? (
            <div className="fav-empty">
              <p className="fav-empty-title">{t('favs.emptyTitle')}</p>
              <p className="fav-empty-sub">{t('favs.emptySub')}</p>
              <a className="btn btn-ghost fav-empty-link" href="#catalog">
                {t('common.browseCatalog')}
              </a>
            </div>
          ) : (
            <ul className="fav-grid">
              {favorites.map((item) => {
                const key = `${item.brand}|${item.name}`
                const info = GENERATED_BY_KEY.get(key)
                const needsReview = Boolean(info && info.needsReview)
                const availability = info && info.stockUnits > 0 ? AVAILABILITY_NOTE : LAST_RECORDED_PRICE_NOTE
                const priceDisplay = info
                  ? formatDisplayPrice(info.price, info.source)
                  : CATALOG_PRICE_BY_KEY.get(key) ?? ''
                return (
                  <li className="fav-card" key={key}>
                    <p className="fav-card-brand">{item.brand}</p>
                    <h4 className="fav-card-name">{item.name}</h4>
                    <p className="fav-card-price">
                      <b>{priceDisplay}</b> <span>{t('common.currency')}</span>
                      {needsReview && (
                        <span className="catalog-card-review" title={t('common.needsReviewTitle')}>
                          *
                        </span>
                      )}
                    </p>
                    <p className="fav-card-availability">{stockNote(availability, t)}</p>
                    <div className="fav-card-actions">
                      <a className="fav-card-link" href={modelHref(item.brand, item.name)}>
                        {t('common.details')}
                      </a>
                      <button
                        type="button"
                        className="fav-card-remove"
                        onClick={() => removeFavorite(item.brand, item.name)}
                        aria-label={t('budget.favRemoveAria', { brand: item.brand, name: item.name })}
                      >
                        {t('common.remove')}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export default Favorites
