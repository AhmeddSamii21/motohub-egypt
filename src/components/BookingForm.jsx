import { useState, useEffect } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { CATALOG } from '../data/catalog'
import { REQUESTED_MODEL_EVENT, readRequestedModel, clearRequestedModel } from '../data/requestedModel'
import './BookingForm.css'

/**
 * رابط Google Apps Script Web App — يُرسل إليه الطلب عبر fetch.
 * ملاحظة: مع mode:"no-cors" يكون الرد opaque لذلك نكتفي بغياب خطأ الشبكة كنتيجة نجاح.
 */
const WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbwaqp6PRUhE_cyGUO6MDqLd8VJTyfa9SwCDXHgr76o2mfeZ3E8OC27MnRK1XrjWPwiP9g/exec'

const EMPTY = {
  fullName: '',
  phone: '',
  motorcycleModel: '',
  preferredDate: '',
  notes: '',
}

/**
 * قائمة الموديلات في القائمة المنسدلة: كل موديلات الكتالوج 2026 (82 موديلًا مُتحقَّقًا منه).
 * القيمة المُرسلة للورقة تبقى اسم الموديل كنص كما هو.
 */
const ALL_MODEL_NAMES = CATALOG.flatMap((group) => group.models.map((model) => model.name))

/**
 * تحقق عربي بسيط وواضح — يرجع كائن أخطاء لكل حقل (فارغ = صحيح).
 */
function validate(values, t) {
  const errors = {}

  if (!values.fullName.trim()) {
    errors.fullName = t('booking.errorNameRequired')
  } else if (values.fullName.trim().length < 3) {
    errors.fullName = t('booking.errorNameShort', { min: 3 })
  }

  if (!values.phone.trim()) {
    errors.phone = t('booking.errorPhoneRequired')
  } else {
    const digits = values.phone.replace(/[\s-]/g, '')
    if (!/^\+?\d{8,15}$/.test(digits)) {
      errors.phone = t('booking.errorPhoneInvalid', { min: 8, max: 15 })
    }
  }

  if (!values.motorcycleModel) {
    errors.motorcycleModel = t('booking.errorModelRequired')
  }

  return errors
}

/**
 * حساب أدنى تاريخ مسموح (اليوم) خارج دورة الرندر —
 * يُعاد حسابه عند فتح حقل التاريخ ليبقى صحيحًا لو ظل التبويب مفتوحًا عبر منتصف الليل.
 */
function computeMinDate() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

function BookingForm() {
  const { t } = useLang()
  // نقبل أي موديل سُجِّل من بطاقة الكتالوج قبل أول وصول إلى النموذج (تحميل الصفحة ثم النقر مباشرة)
  const [values, setValues] = useState(() => {
    const requested = readRequestedModel(ALL_MODEL_NAMES)
    return requested ? { ...EMPTY, motorcycleModel: requested } : EMPTY
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | success | error
  const [minDate, setMinDate] = useState(() => computeMinDate())

  const refreshMinDate = () => setMinDate(computeMinDate())

  // لأن النموذج يبقى مُركَّبًا دائمًا في الصفحة: نفرض الموديل المُخزَّن عند أول تحميل
  // وعند كل انتقال عبر hash إلى #book — ومباشرة عند نقر بطاقة كتالوج (اختيار صريح).
  useEffect(() => {
    const applyRequested = () => {
      const requested = readRequestedModel(ALL_MODEL_NAMES)
      if (requested) {
        setValues((prev) => (prev.motorcycleModel ? prev : { ...prev, motorcycleModel: requested }))
      }
    }
    // نقر الصريح على "احجز معاينة" في بطاقة = نية مواضحة بطلب هذا الموديل بالتحديد
    const applyClickedModel = () => {
      const requested = readRequestedModel(ALL_MODEL_NAMES)
      if (requested) {
        setValues((prev) => ({ ...prev, motorcycleModel: requested }))
      }
    }
    applyRequested()
    window.addEventListener('hashchange', applyRequested)
    window.addEventListener(REQUESTED_MODEL_EVENT, applyClickedModel)
    return () => {
      window.removeEventListener('hashchange', applyRequested)
      window.removeEventListener(REQUESTED_MODEL_EVENT, applyClickedModel)
    }
  }, [])

  const handleChange = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }))
    // نشيل رسالة خطأ الحقل أول ما يبدأ المستخدم بتصحيحه
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
    if (status === 'error') setStatus('idle')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validate(values, t)
    setErrors(nextErrors)
    const hasErrors = Object.values(nextErrors).some(Boolean)
    if (hasErrors) return

    setStatus('sending')

    const payload = new URLSearchParams({
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      motorcycleModel: values.motorcycleModel,
      preferredDate: values.preferredDate,
      notes: values.notes.trim(),
    })

    try {
      await fetch(WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: payload,
      })
      // مع no-cors لا يمكن قراءة الرد؛ غياب الشذوذ يعتبر نجاحًا
      clearRequestedModel()
      setValues(EMPTY)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="section booking" id="book">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('booking.kicker')}</p>
          <h2 className="section-title">{t('booking.title')}</h2>
          <p className="section-sub">{t('booking.sub')}</p>
        </div>

        <form className="booking-form" noValidate onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="full-name">{t('booking.nameLabel')} <span className="req">*</span></label>
            <input
              id="full-name"
              name="fullName"
              type="text"
              value={values.fullName}
              onChange={handleChange('fullName')}
              placeholder={t('booking.namePlaceholder')}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'error-full-name' : undefined}
            />
            {errors.fullName && (
              <p className="field-error" id="error-full-name" role="alert">{errors.fullName}</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="phone">{t('booking.phoneLabel')} <span className="req">*</span></label>
            <input
              id="phone"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              value={values.phone}
              onChange={handleChange('phone')}
              placeholder="01xxxxxxxxx"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'error-phone' : undefined}
            />
            {errors.phone && (
              <p className="field-error" id="error-phone" role="alert">{errors.phone}</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="motorcycle-model">{t('booking.modelLabel')} <span className="req">*</span></label>
            <select
              id="motorcycle-model"
              name="motorcycleModel"
              value={values.motorcycleModel}
              onChange={handleChange('motorcycleModel')}
              aria-invalid={Boolean(errors.motorcycleModel)}
              aria-describedby={errors.motorcycleModel ? 'error-motorcycle-model' : undefined}
            >
              <option value="">{t('booking.selectPlaceholder')}</option>
              {ALL_MODEL_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              {/* القيمة العربية تُرسل كما هي للورقة؛ فقط النص المعروض يُترجم */}
              <option value="موديل آخر">{t('booking.modelOtherLabel')}</option>
            </select>
            {errors.motorcycleModel && (
              <p className="field-error" id="error-motorcycle-model" role="alert">
                {errors.motorcycleModel}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="preferred-date">{t('booking.dateLabel')}</label>
            <input
              id="preferred-date"
              name="preferredDate"
              type="date"
              min={minDate}
              value={values.preferredDate}
              onChange={handleChange('preferredDate')}
              onFocus={refreshMinDate}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="notes">{t('booking.notesLabel')}</label>
            <textarea
              id="notes"
              name="notes"
              rows="3"
              value={values.notes}
              onChange={handleChange('notes')}
              placeholder={t('booking.notesPlaceholder')}
            />
          </div>

          <div className="field-full form-footer">
            <button
              type="submit"
              className="btn btn-primary booking-submit"
              disabled={status === 'sending'}
            >
              {status === 'sending' ? t('booking.submitting') : t('booking.submit')}
            </button>

            <p className="disclaimer">{t('booking.disclaimer')}</p>

            <div aria-live="polite">
              {status === 'success' && (
                <p className="form-msg form-msg-success" role="status">
                  {t('booking.success')}
                </p>
              )}
              {status === 'error' && (
                <p className="form-msg form-msg-error" role="alert">
                  {t('booking.error')}
                </p>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  )
}

export default BookingForm
