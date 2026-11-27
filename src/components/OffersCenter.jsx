import { useLang } from '../i18n/LanguageContext'
import { VERIFIED_OFFERS, hasVerifiedOffers } from '../data/offers'
import './OffersCenter.css'

/**
 * مركز العروض — يعرض فقط العروض المُتحقَّق منها من مصدر بيانات العروض
 * (offers.js — VERIFIED_OFFERS). حاليًا لا توجد عروض موثوقة في المشروع، فالحالة
 * هي فراغ صادق يوضح ذلك للعميل — بلا خصومات مُختلقة ولا عدّادات ولا حملات وهمية،
 * ولا استنتاج أي «خصم» من مقارنة أسعار قديمة/حديثة (لدينا صفحة تحديثات الأسعار
 * المخصصة لذلك في #updates، والتغيّر في سعر ليس عرضًا).
 */
function OffersCenter() {
  const { t } = useLang()
  const hasOffers = hasVerifiedOffers()

  return (
    <section className="section offers" id="offers">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.offers')}</p>
          <h2 className="section-title">{t('offers.title')}</h2>
          <p className="section-sub">{t('offers.sub')}</p>
        </div>

        {hasOffers ? (
          <ul className="offers-grid">
            {VERIFIED_OFFERS.map((offer) => (
              <li className="offers-card" key={offer.id}>
                <p className="offers-card-brand">{offer.brand}</p>
                <h3 className="offers-card-name">{offer.name}</h3>
                <p className="offers-card-details">{offer.details}</p>
                {(offer.validFrom || offer.validUntil) && (
                  <p className="offers-card-validity" dir="ltr">
                    {offer.validFrom ? t('offers.validFrom', { date: offer.validFrom }) : ''}
                    {offer.validFrom && offer.validUntil ? ' — ' : ''}
                    {offer.validUntil ? t('offers.validUntil', { date: offer.validUntil }) : ''}
                  </p>
                )}
                {offer.terms && <p className="offers-card-terms">{offer.terms}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="offers-empty" role="status">
            <p className="offers-empty-title">{t('offers.emptyTitle')}</p>
            <p className="offers-empty-sub">
              {t('offers.emptyBefore')}{' '}
              <a href="#catalog">{t('common.catalog')}</a>{' '}
              {t('offers.emptyBetween')}{' '}
              <a href="#updates">{t('offers.updatesPage')}</a>.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

export default OffersCenter
