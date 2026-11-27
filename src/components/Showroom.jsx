import { useLang } from '../i18n/LanguageContext'
import { WHATSAPP_NUMBER } from '../data/contact'
import { LAST_RECORDED_PRICE_NOTE } from '../data/generatedStock'
import './Showroom.css'

/**
 * «عن المعرض» — صفحة معلومات المعرض بصدق كامل:
 * - المضمّن هنا تفاصيل مُتحقَّقة منها فقط: رقم واتساب المعتمد (ملف التواصل المُجمَّد،
 *   قراءة فقط)، مسار الحجز/الطلب الموجود أصلًا، وقواعد البيع التي أكدها صاحب المعرض
 *   (الدفعة المقدمة الثابتة 5,000 ج.م، مراجعة التوفر/السعر النهائي/رسوم التوصيل،
 *   التقديم ليس تأكيدًا، الباقي عند التسليم، الأسعار كما تظهر الآن، أسعار * مرجعية).
 * - غير المنشور في أي مصدر (العنوان، أوقات العمل، الهاتف/البريد الآخَر، رابط الخريطة،
 *   خدمات ما بعد البيع) يُعرض كقسم «بانتظار تأكيد المعرض» بصياغة واضحة ووسم حالة موحّد —
 *   بلا أي اختلاق، وستُضاف هذه التفاصيل فور اعتمادها من إدارة المعرض.
 * - بلا أي CTA يغيّر الحجز: الروابط هي نفس مسارات #book الموجودة.
 */

const SHOWROOM_WHATSAPP_HREF = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'أهلاً، أريد الاستفسار عن المعرض والموديلات المتاحة.',
)}`

function Showroom() {
  const { t } = useLang()
  // نص المخزون المُولَّد يُعرض كما هو في مصدره؛ نُترجمه وقت العرض فقط دون تعديل البيانات
  const lastPriceNote =
    LAST_RECORDED_PRICE_NOTE === 'ده آخر سعر مسجل، يُرجى التواصل مع الفرع للتأكد من التوفر والسعر الحالي'
      ? t('model.lastPriceNote')
      : LAST_RECORDED_PRICE_NOTE

  return (
    <section className="section showroom" id="showroom-model">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('footer.about')}</p>
          <h2 className="section-title">{t('about.title')}</h2>
          <p className="section-sub">{t('about.sub')}</p>
        </div>

        <div className="showroom-grid">
          <div className="showroom-card">
            <h3>{t('about.contactTitle')}</h3>
            <p className="showroom-text">{t('about.contactText')}</p>
            <div className="showroom-actions">
              <a
                className="showroom-whatsapp"
                href={SHOWROOM_WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                </svg>
                {t('about.whatsappInquiry')}
              </a>
              <a className="catalog-card-cta" href="#book">
                {t('common.bookViewing')}
              </a>
            </div>
          </div>

          <div className="showroom-card">
            <h3>{t('about.howToBuyTitle')}</h3>
            <ol className="showroom-steps">
              <li>{t('about.stepBrowse')}</li>
              <li>{t('about.stepAdd')}</li>
              <li>{t('about.stepReview')}</li>
              <li>{t('about.stepDeposit', { deposit: '5,000', currency: t('common.currency') })}</li>
              <li>{t('about.stepBalance')}</li>
            </ol>
          </div>

          <div className="showroom-card">
            <h3>{t('about.pricePolicyTitle')}</h3>
            <ul className="showroom-list">
              <li>{t('about.priceCurrent')}</li>
              <li>{t('about.priceStar')}</li>
              <li>{t('about.priceLastRecorded', { note: lastPriceNote })}</li>
              <li>{t('about.priceUpdates', { updates: t('nav.updates') })}</li>
            </ul>
          </div>

          <div className="showroom-card showroom-missing">
            <h3>{t('about.pendingTitle')}</h3>
            <p className="showroom-text">{t('about.pendingText')}</p>
            <ul className="showroom-list showroom-pending-list">
              <li>
                <span>{t('about.pendingAddress')}</span>
                <span className="showroom-pending-tag">{t('about.pendingTag')}</span>
              </li>
              <li>
                <span>{t('about.pendingHours')}</span>
                <span className="showroom-pending-tag">{t('about.pendingTag')}</span>
              </li>
              <li>
                <span>{t('about.pendingContact')}</span>
                <span className="showroom-pending-tag">{t('about.pendingTag')}</span>
              </li>
              <li>
                <span>{t('about.pendingAfterSales')}</span>
                <span className="showroom-pending-tag">{t('about.pendingTag')}</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="showroom-disclaimer">{t('about.disclaimer')}</p>
      </div>
    </section>
  )
}

export default Showroom
