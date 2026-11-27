import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { CART_EVENT, readCart, updateQty, removeItem, clearCart } from '../data/cartStore'
import { GENERATED_BY_KEY, formatDisplayPrice } from '../data/modelDisplay'
import { CATALOG } from '../data/catalog'
import { generateOrderRef, buildOrderPayload, submitOrder } from '../data/ordersApi'
import { readOrderHistory, saveOrderRecord } from '../data/orderHistory'
import {
  HISTORY_NOTE,
  RETRY_EXPLANATION,
  STATUS_UNKNOWN_LABEL,
  clearStaleResult,
  formatAmount,
  statusLabel,
  successLines,
} from '../data/orderResult'
import {
  applySubmissionOutcome,
  buildPendingAttempt,
  clearPendingAttempt,
  matchesPendingPayload,
  readPendingAttempt,
  savePendingAttempt,
} from '../data/pendingOrderAttempt'
import { WHATSAPP_NUMBER } from '../data/contact'
import './Cart.css'

/**
 * عربة الشراء — عرض ومراجعة المنتجات فقط في هذه المرحلة.
 * السعر المعروض يُقرأ وقت العرض من البيانات الحالية (المُولَّدة ← الكتالوج) بنفس منطق
 * الكتالوج وصفحة الموديل، بلا تخزين قديمة داخل السلة.
 * نموذج بيانات التسليم "قيَدي فقط": يُرسَل الطلب إلى نظام طلبات المعرض (ordersApi) —
 * الأسعار تُحسب على الخادم من ورقة Products، ولا يُرسَل أي سعر من المتصفح.
 */
const CATALOG_BY_KEY = new Map()
for (const group of CATALOG) {
  for (const model of group.models) {
    CATALOG_BY_KEY.set(`${group.brand}|${model.name}`, model)
  }
}

/** سعر الوحدة لكل سطر: {display, numeric, needsReview} أو null لو لا توجد بيانات سعر */
function linePrice(item) {
  const key = `${item.brand}|${item.name}`
  const info = GENERATED_BY_KEY.get(key)
  const base = info ? info.price : CATALOG_BY_KEY.get(key)?.price
  if (base == null) return null
  const display = formatDisplayPrice(base, info && info.source)
  const numeric = Number(String(display).replace(/[^\d]/g, ''))
  return { display, numeric, needsReview: Boolean(info && info.needsReview) }
}

/** تاريخ/وقت الإرسال بصيغة ثابتة (بدون Intl — نفس الشكل على كل الأجهزة) */
function formatOrderDateTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** رابط متابعة الطلب عبر واتساب — الرقم المعتمد من contact.js (قراءة فقط، الملف لا يُعدَّل) */
function orderFollowUpLink(orderRef) {
  const message = `أهلاً، بخصوص طلبي رقم ${orderRef} من MotoHub Egypt — ممكن آخر تحديث؟`
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

/**
 * محاولة الإرسال غير المحسومة عند فتح الصفحة.
 * إن كان مرجعها موجودًا في سجل النجاح المحلي فهي محسومة فعلًا (فشل حذف فقط) ⇒ تُنظَّف بصمت.
 * غير ذلك تبقى محفوظة، ولا يُسمح بطلب جديد من هذه الصفحة قبل حسمها.
 */
function readUnresolvedAttempt() {
  const attempt = readPendingAttempt()
  if (!attempt) return null
  if (readOrderHistory().some((record) => record.orderRef === attempt.orderRef)) {
    clearPendingAttempt()
    return null
  }
  return attempt
}

/** ملخص أسطر المحاولة المحفوظة — من الحِمل نفسه لا من السلة الحالية */
function attemptItemsLabel(attempt) {
  return attempt.payload.items.map((item) => `${item.name} ×${item.qty}`).join('، ')
}

function Cart() {
  const { t } = useLang()
  const [items, setItems] = useState(() => readCart())
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' })
  const [notice, setNotice] = useState('')
  // حالة إرسال الطلب: idle | sending | success | error | unknown
  const [order, setOrder] = useState({ phase: 'idle', message: '', success: null })
  // محاولة غير محسومة (من هذه الجلسة أو بعد إعادة تحميل) — تمنع إنشاء طلب جديد قبل حسمها
  const [pendingAttempt, setPendingAttempt] = useState(() => readUnresolvedAttempt())
  // هل نجح حفظ المحاولة في التخزين؟ false تعني أنها في الذاكرة فقط — لا ادعاء بحفظ دائم
  const [attemptPersisted, setAttemptPersisted] = useState(true)
  // تأكيد صريح قبل تجاهل المحاولة (لا يُترك الأصل يُهمَل بصمت)
  const [discardArmed, setDiscardArmed] = useState(false)
  // سجل الطلبات المحلي — يُحدَّث بعد نجاح الإرسال فقط؛ عرضه يمنع ضياع مرجع الطلب بعد إغلاق الصفحة
  const [history, setHistory] = useState(() => readOrderHistory())
  const [copiedRef, setCopiedRef] = useState('')
  const copyTimerRef = useRef(null)

  useEffect(() => {
    const refresh = () => setItems(readCart())
    window.addEventListener(CART_EVENT, refresh)
    return () => window.removeEventListener(CART_EVENT, refresh)
  }, [])

  useEffect(() => () => clearTimeout(copyTimerRef.current), [])

  /** نسخ المرجع إلى الحافظة مع احتياطي للمتصفحات القديمة — عملية محلية فقط */
  const copyOrderRef = async (orderRef) => {
    let copied = false
    try {
      await navigator.clipboard.writeText(orderRef)
      copied = true
    } catch {
      try {
        const helper = document.createElement('textarea')
        helper.value = orderRef
        document.body.appendChild(helper)
        helper.select()
        copied = document.execCommand('copy')
        helper.remove()
      } catch {
        copied = false
      }
    }
    if (!copied) return
    setCopiedRef(orderRef)
    clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedRef(''), 2000)
  }

  const subtotal = items.reduce((sum, item) => {
    const price = linePrice(item)
    return price && Number.isFinite(price.numeric) ? sum + price.numeric * item.qty : sum
  }, 0)

  const onChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
  }

  /**
   * معالجة نتيجة إرسال مصيرية/غير مؤكدة لنفس المحاولة.
   * - success: حذف المحاولة + سجل محلي + تفريغ السلة (نفس السلوك السابق).
   * - rejected: نتيجة قاطعة من الخادم ⇒ حذف المحاولة والسماح بطلب جديد.
   * - unknown: إبقاء المحاولة (بحالة unknown) وعدم المساس بالسلة — قد يكون الطلب وصل.
   */
  const settleSuccess = (result, attempt, submittedItems) => {
    applySubmissionOutcome(attempt, 'success')
    setPendingAttempt(null)
    setAttemptPersisted(true)
    setDiscardArmed(false)
    setOrder({
      phase: 'success',
      message: '',
      success: {
        orderRef: result.orderRef,
        status: result.status ?? null,
        duplicate: result.duplicate,
        depositRequired: result.depositRequired ?? null,
        depositPaid: result.depositPaid ?? null,
      },
    })
    // نسخة قيادية محلية قبل تفريغ السلة — لا اتصال ولا كتابة خارجية، وفشلها لا يمس نجاح الإرسال
    saveOrderRecord({
      orderRef: result.orderRef,
      // تُحفظ الحالة كما وردت فقط؛ غيابها يبقى null بدل اختراع «قيد المراجعة»
      status: result.status ?? null,
      depositRequired: result.depositRequired ?? null,
      items: submittedItems,
    })
    setHistory(readOrderHistory())
    clearCart()
    setForm({ name: '', phone: '', address: '', notes: '' })
  }

  const settleRejected = (attempt, message) => {
    applySubmissionOutcome(attempt, 'rejected')
    setPendingAttempt(null)
    setAttemptPersisted(true)
    setDiscardArmed(false)
    setOrder({ phase: 'error', message, success: null })
  }

  const settleUnknown = (attempt, message) => {
    const outcome = applySubmissionOutcome(attempt, 'unknown')
    setPendingAttempt(outcome.attempt)
    setAttemptPersisted(outcome.persisted)
    setOrder({ phase: 'unknown', message, success: null })
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    // لا طلب جديد قبل حسم المحاولة السابقة (حتى لو استُدعي المعالج برمجيًا)
    if (order.phase === 'sending' || pendingAttempt) return
    // أي محاولة جديدة تُلغي لافتة فشل/عدم تأكد قديمة — المحاولة المعلّقة نفسها لا تُمس
    setOrder((prev) => clearStaleResult(prev))
    setNotice('')
    const name = form.name.trim()
    const phone = form.phone.trim().replace(/[\s-]/g, '')
    const address = form.address.trim()
    if (!name || !phone || !address) {
      setNotice(t('cart.validationRequired'))
      return
    }
    if (!/^0\d{10}$/.test(phone)) {
      setNotice(t('cart.validationPhone'))
      return
    }
    const orderRef = generateOrderRef()
    const payload = buildOrderPayload(orderRef, { name, phone, address, notes: form.notes.trim() }, items)
    // حفظ المحاولة قبل الإرسال — إن فشل الحفظ نُكمل الإرسال لكن بلا ادعاء بأنها محفوظة
    const attempt = buildPendingAttempt(orderRef, payload)
    if (!attempt || !matchesPendingPayload(attempt, payload)) {
      setNotice(t('cart.attemptPrepareFailed'))
      return
    }
    setPendingAttempt(attempt)
    setAttemptPersisted(Boolean(savePendingAttempt(attempt)))
    setOrder({ phase: 'sending', message: '', success: null })
    try {
      const result = await submitOrder(orderRef, { name, phone, address, notes: form.notes.trim() }, items)
      if (result.ok) settleSuccess(result, attempt, items)
      else if (result.unknown) settleUnknown(attempt, result.error)
      else settleRejected(attempt, result.error)
    } catch {
      settleUnknown(attempt, t('cart.submitFailed'))
    }
  }

  /** إعادة إرسال المحاولة المحفوظة: نفس المرجع ونفس الحِمل حرفيًا — لا يُنشأ مرجع جديد */
  const onRetryPending = async () => {
    if (!pendingAttempt || order.phase === 'sending') return
    setNotice('')
    const attempt = pendingAttempt
    const { payload } = attempt
    // تحقق من الدورة الكاملة: نفس المُدخلات ⇒ نفس الحِمل المحفوظ بالضبط
    const rebuilt = buildOrderPayload(
      attempt.orderRef,
      {
        name: payload.customerName,
        phone: payload.phone,
        address: payload.address,
        notes: payload.customerNotes,
      },
      payload.items,
    )
    if (!matchesPendingPayload(attempt, rebuilt)) {
      setNotice(t('cart.attemptMismatch'))
      return
    }
    setOrder({ phase: 'sending', message: '', success: null })
    try {
      const result = await submitOrder(
        attempt.orderRef,
        {
          name: payload.customerName,
          phone: payload.phone,
          address: payload.address,
          notes: payload.customerNotes,
        },
        payload.items,
      )
      if (result.ok) settleSuccess(result, attempt, payload.items)
      else if (result.unknown) settleUnknown(attempt, result.error)
      else settleRejected(attempt, result.error)
    } catch {
      settleUnknown(attempt, t('cart.submitFailed'))
    }
  }

  /** تجاهل صريح (بتأكيد مزدوج) — لا يحدث إلا بقرار من المستخدم مع تحذير التكرار */
  const onDiscardPending = () => {
    const cleared = clearPendingAttempt()
    setPendingAttempt(null)
    setAttemptPersisted(true)
    setDiscardArmed(false)
    setOrder({ phase: 'idle', message: '', success: null })
    setNotice('')
    if (!cleared) {
      setNotice(t('cart.discardDeleteFailed'))
    }
  }

  return (
    <section className="section cart" id="cart">
      <div className="container">
        <h2 className="cart-title">{t('nav.cart')}</h2>

        {order.phase === 'success' && order.success && (
          <div className="cart-result">
            <p className="cart-result-title">
              {t('cart.successTitle', { orderRef: order.success.orderRef })}
              {order.success.duplicate && t('cart.duplicateNotice')}
            </p>
            {successLines(order.success).map((line) => (
              <p key={line} className="cart-result-line">
                {line}
              </p>
            ))}
          </div>
        )}

        {history.length > 0 && (
          <div className="cart-history">
            <h3>{t('cart.historyTitle')}</h3>
            <p className="cart-history-note">{HISTORY_NOTE}</p>
            <ul className="cart-history-list">
              {history.map((record) => {
                const recordDate = formatOrderDateTime(record.createdAt)
                return (
                  <li key={record.orderRef} className="cart-history-item">
                    <div className="cart-history-info">
                      <span className="cart-history-ref">{record.orderRef}</span>
                      <span className="cart-history-meta">
                        {recordDate && `${recordDate} · `}
                        {record.items.map((item) => `${item.name} ×${item.qty}`).join('، ')} · {t('cart.statusLabel')}{' '}
                        {statusLabel(record.status) || STATUS_UNKNOWN_LABEL}
                        {record.depositRequired != null &&
                          t('cart.historyDeposit', {
                            amount: formatAmount(record.depositRequired),
                            currency: t('common.currency'),
                          })}
                      </span>
                    </div>
                    <div className="cart-history-actions">
                      <button
                        type="button"
                        className="cart-history-copy"
                        aria-label={t('cart.copyRefAria', { orderRef: record.orderRef })}
                        onClick={() => copyOrderRef(record.orderRef)}
                      >
                        {copiedRef === record.orderRef ? t('cart.copiedRef') : t('cart.copyRef')}
                      </button>
                      <a
                        className="cart-history-followup"
                        href={orderFollowUpLink(record.orderRef)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('cart.followUpWhatsapp')}
                      </a>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {pendingAttempt && (
          <div className="cart-checkout cart-recovery">
            <h3>{t('cart.recoveryTitle')}</h3>
            <p className="cart-checkout-status">
              {t('cart.recoveryBeforeRef')}<span dir="ltr">{pendingAttempt.orderRef}</span>{t('cart.recoveryAfterRef')}
            </p>
            <p>{RETRY_EXPLANATION}</p>
            {!attemptPersisted && (
              <p className="cart-notice">
                {t('cart.attemptNotPersisted')}
              </p>
            )}
            <p className="cart-recovery-items">{t('cart.attemptItems', { items: attemptItemsLabel(pendingAttempt) })}</p>
            {order.phase === 'sending' ? (
              <p className="cart-checkout-status">{t('cart.sendingNotice')}</p>
            ) : (
              <div className="cart-recovery-actions">
                <button type="button" className="cart-recovery-retry" onClick={onRetryPending}>
                  {t('cart.retrySameOrder')}
                </button>
                <button
                  type="button"
                  className="cart-recovery-discard"
                  onClick={() => setDiscardArmed((armed) => !armed)}
                >
                  {discardArmed ? t('cart.cancelDiscard') : t('cart.discardAttempt')}
                </button>
              </div>
            )}
            {discardArmed && order.phase !== 'sending' && (
              <div className="cart-recovery-confirm">
                <p className="cart-notice">
                  {t('cart.discardWarning')}
                </p>
                <button type="button" className="cart-recovery-discard" onClick={onDiscardPending}>
                  {t('cart.confirmDiscard')}
                </button>
              </div>
            )}
            {order.phase === 'unknown' && (
              <p className="cart-notice">
                {t('cart.unknownNotice', { message: order.message })}
              </p>
            )}
            {notice && <p className="cart-notice">{notice}</p>}
          </div>
        )}

        {items.length === 0 ? (
          <div className="cart-empty">
            <p>{t('cart.empty')}</p>
            <a href="#catalog" className="catalog-card-cta">{t('common.browseCatalog')}</a>
          </div>
        ) : (
          <>
            <ul className="cart-list">
              {items.map((item) => {
                const price = linePrice(item)
                const lineTotal = price && Number.isFinite(price.numeric) ? price.numeric * item.qty : null
                return (
                  <li key={`${item.brand}|${item.name}`} className="cart-line">
                    <div className="cart-line-info">
                      <span className="cart-line-brand">{item.brand}</span>
                      <span className="cart-line-name">{item.name}</span>
                      <span className="cart-line-price">
                        {price ? price.display : '—'} <span>{t('common.currency')}</span>
                        {price?.needsReview && (
                          <span
                            className="catalog-card-review"
                            title={t('common.needsReviewTitle')}
                          >
                            *
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="cart-line-qty" aria-label={t('cart.qtyAria')}>
                      <button
                        type="button"
                        aria-label={t('cart.qtyDecreaseAria')}
                        disabled={item.qty <= 1 || Boolean(pendingAttempt)}
                        onClick={() => updateQty(item.brand, item.name, item.qty - 1)}
                      >
                        −
                      </button>
                      <span className="cart-line-qty-value">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={t('cart.qtyIncreaseAria')}
                        disabled={Boolean(pendingAttempt)}
                        onClick={() => updateQty(item.brand, item.name, item.qty + 1)}
                      >
                        +
                      </button>
                    </div>
                    <div className="cart-line-total">
                      {lineTotal != null ? formatAmount(lineTotal) : '—'} <span>{t('common.currency')}</span>
                    </div>
                    <button
                      type="button"
                      className="cart-line-remove"
                      disabled={Boolean(pendingAttempt)}
                      onClick={() => removeItem(item.brand, item.name)}
                    >
                      {t('common.remove')}
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="cart-summary">
              <span className="cart-summary-count">
                {t('cart.pieceCount', { count: items.reduce((sum, item) => sum + item.qty, 0) })}
              </span>
              <span className="cart-summary-total">
                {t('cart.approxTotal', { amount: formatAmount(subtotal) })} <span>{t('common.currency')}</span>
              </span>
              <button
                type="button"
                className="cart-clear"
                disabled={Boolean(pendingAttempt)}
                onClick={clearCart}
              >
                {t('cart.clear')}
              </button>
              <p className="cart-summary-note">
                {t('cart.summaryNote')}
              </p>
            </div>

            {!pendingAttempt && (
              <form className="cart-checkout" onSubmit={onSubmit}>
              <h3>{t('cart.deliveryTitle')}</h3>
              <p className="cart-checkout-status">
                {t('cart.checkoutStatus')}
              </p>
              <label>
                {t('cart.nameLabel')}
                <input type="text" value={form.name} onChange={onChange('name')} />
              </label>
              <label>
                {t('cart.phoneLabel')}
                <input type="tel" value={form.phone} onChange={onChange('phone')} />
              </label>
              <label>
                {t('cart.addressLabel')}
                <input type="text" value={form.address} onChange={onChange('address')} />
              </label>
              <label>
                {t('cart.notesLabel')}
                <textarea rows="2" value={form.notes} onChange={onChange('notes')} />
              </label>
              <button type="submit" disabled={order.phase === 'sending'}>
                {order.phase === 'sending' ? t('cart.sendingButton') : t('cart.submitOrder')}
              </button>
              {notice && <p className="cart-notice">{notice}</p>}
              {order.phase === 'error' && (
                <p className="cart-notice">{t('cart.errorNotice', { message: order.message })}</p>
              )}
              </form>
            )}

            <p className="cart-policy">
              {t('cart.policyNote', { deposit: '5,000', currency: t('common.currency') })}
            </p>
          </>
        )}
      </div>
    </section>
  )
}

export default Cart
