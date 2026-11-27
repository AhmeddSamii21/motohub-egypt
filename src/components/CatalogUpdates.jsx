import { useLang } from '../i18n/LanguageContext'
import { getCatalogUpdates } from '../data/catalogUpdates'
import './CatalogUpdates.css'

/**
 * «تحديثات الأسعار» — الصدق أولًا:
 * - المعروض هو تغيّرات الأسعار المُتحقَّقة فقط: سعر الكتالوج المُجمَّد (إصدار أقدم مُصدَر)
 *   مقابل السعر الحالي من آخر مزامنة مع ملف المعرض (Stock أو قائمة الأسعار).
 * - لا تواريخ تغيّر لكل موديل ولا سجل إضافة موديلات في المصادر — لا تُعرض تواريخ مُختلقة،
 *   ويُصرَّح بذلك على الصفحة. الطابع الموثوق الوحيد: تاريخ توليد بيانات الأسعار الحالية.
 * - موديلات needsReview (*) مستبعدة من المقارنة ولا تُقدَّم أسعارها كتغيير مُتحقَّق.
 */

/** ISO ⇒ «YYYY/MM/DD HH:MM» بصيغة ثابتة بلا Intl — قيم غير صالحة تُرجع نص الخام */
function formatIsoDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function CatalogUpdates() {
  const { t } = useLang()
  const result = getCatalogUpdates()
  const generatedAtDisplay = result.generatedAt ? formatIsoDate(result.generatedAt) : null

  return (
    <section className="section catalog-updates" id="updates-model">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.updates')}</p>
          <h2 className="section-title">{t('prices.title')}</h2>
          <p className="section-sub">{t('prices.sub')}</p>
        </div>

        <div className="upd-panel">
          <div className="upd-meta">
            <p className="upd-count" aria-live="polite">
              {result.changedCount === 0
                ? t('prices.countNone')
                : t('prices.countChanged', { changed: result.changedCount, checked: result.checkedCount })}
            </p>
            {generatedAtDisplay && (
              <p className="upd-timestamp">
                {t('prices.timestamp')}
                <span dir="ltr">{generatedAtDisplay}</span>
              </p>
            )}
            <p className="upd-note">{t('prices.note')}</p>
          </div>

          {result.changedCount > 0 && (
            <ul className="upd-list">
              {result.changes.map((change) => (
                <li className="upd-row" key={`${change.brand}|${change.name}`}>
                  <div className="upd-model">
                    <span className="upd-brand">{change.brand}</span>
                    <span className="upd-name">{change.name}</span>
                  </div>
                  <div className="upd-prices">
                    <span className="upd-old">
                      {t('prices.oldPrice', { price: change.oldDisplay, currency: t('common.currency') })}
                    </span>
                    <span className={`upd-arrow ${change.direction === 'up' ? 'is-up' : 'is-down'}`} aria-hidden="true">
                      {change.direction === 'up' ? '▲' : '▼'}
                    </span>
                    <span className="upd-new">
                      {t('prices.newPrice', { price: change.newDisplay, currency: t('common.currency') })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="upd-disclaimer">{t('prices.disclaimer')}</p>
        </div>
      </div>
    </section>
  )
}

export default CatalogUpdates
