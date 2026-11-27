/**
 * «تسليم وبدء» — بيانات قائمة الاستلام وإرشاد أول استخدام.
 *
 * الصدق:
 *  - قائمة عامة للعميل قبل قبول التسليم — ليست فحصًا قانونيًا ولا رسميًا،
 *    والمرجع الملزم دائمًا هو اتفاق الشراء ومستندات العميل ومعرض التسليم.
 *  - لا تدعيم قانوني ولا شروط ضمان ولا ملحقات مضمونة ولا إجراءات معرض —
 *    كل ما هو متفق عليه يتحقق منه العميل من أوراقه واتفاقه.
 *  - إرشاد أول استخدام عام فقط؛ لا فترات تشغيل أولي (break-in) ولا حدود
 *    سرعة أو لفات ولا جدول زيت — تعليمات كل موديل في دليل المالك والمعرض.
 * التخزين: مفتاح محلي مستقل `motohub.handover` — بلا أي مساس بمفتاح المرآب
 * `motohub.garage` أو بنيته (لا قراءة ولا كتابة ولا دمج).
 */

/** بنود الاستلام مرتّبة في مجموعات — معرّفات ثابتة تُستخدم للتخزين فقط */
export const HANDOVER_GROUPS = Object.freeze([
  {
    id: 'identity',
    title: 'الهوية والمستندات',
    items: [
      { id: 'identity-vin', text: 'طابق رقم الموتوسيكل (الشاسيه) كما هو مكتوب على المركبة مع أوراق الاستلام الخاصة بك.' },
      { id: 'identity-model', text: 'تأكد من مطابقة الماركة والموديل والنسخة المُسلَّمة مع ما اتفقت عليه.' },
      { id: 'identity-docs', text: 'اسأل المعرض عن المستندات المطلوبة بعد الاستلام — تفاصيلها من المعرض وأوراقك.' },
    ],
  },
  {
    id: 'body',
    title: 'الهيكل والتجهيزات الظاهرة',
    items: [
      { id: 'body-damage', text: 'افحص الجسم والمرايا والأضواء بحثًا عن خدش أو تلف ظاهر قبل قبول التسليم.' },
      { id: 'body-basic', text: 'جرّب أمام المعرض تشغيل الموتور والإضاءة وإشارات الانعطاف والكلاكس ولوحة العداد.' },
    ],
  },
  {
    id: 'accessories',
    title: 'المفاتيح والملحقات المتفق عليها',
    items: [
      { id: 'accessories-keys', text: 'استلم كل المفاتيح المتفق عليها وجرّبها أمام المعرض قبل مغادرة المكان.' },
      { id: 'accessories-list', text: 'راجع قائمة الملحقات المتفق عليها في اتفاقك — قائمة كل عميل مختلفة والموقع لا يفترض أي ملحق مضمون.' },
    ],
  },
  {
    id: 'manual',
    title: 'دليل المالك والضمان',
    items: [
      { id: 'manual-get', text: 'اسأل المعرض عن دليل المالك الخاص بموديلك — التعليمات التشغيلية والصيانة الرسمية فيه فقط.' },
      { id: 'manual-warranty', text: 'اسأل عن تفاصيل الضمان كما ينطبق على عملية شرائك — إن ورد ضمان موثَّق في صفحة الموديل فنصه المنشور مرجع وقيوده تُتحقق من المعرض.' },
    ],
  },
  {
    id: 'controls',
    title: 'التشغيل والفهم',
    items: [
      { id: 'controls-brief', text: 'اطلب شرحًا عمليًا للتشغيل والفرامل والإشارات والقفل، وكرّر بنفسك قبل قبول التسليم.' },
      { id: 'controls-clarify', text: 'اسأل عن أي نقطة غير محلولة أو غير واضحة قبل توقيع الاستلام — لا تستعجل.' },
    ],
  },
])

/** إرشاد أول استخدام — عام فقط، دون أي تعليمات خاصة بموديل */
export const FIRST_RIDE_STEPS = Object.freeze([
  'ارتدِ خوذة مناسبة لمقاسك مثبَّتة جيدًا، مع ملابس وواقيات مناسبة للقيادة.',
  'تعرَّف على التحكم (الفرامل، المقود، الإشارات، الكلاكس) وأنت واقف والموتوسيكل متوقف.',
  'قبل أول رحلة، راجع «فحص سريع قبل الرحلة» في تبويب «دليل العناية» بنفس الصفحة.',
  'ابدأ في مكان آمن بعيد عن المرور حتى تتعود على التحكم بأمان.',
  'اتبع دليل مالك موديك لكل تعليماته الخاصة — الموقع لا يقدم فترات تشغيل أولي ولا حدود سرعة/لفات ولا جدول زيت.',
])

export const FIRST_RIDE_DISCLAIMER =
  'هذا الإرشاد عام للسلامة ولا يُعوِّض تدريب قيادة مهني أو تعليمات دليل المالك.'

/** ملاحظة النطاق: قائمة عامة — ليست فحصًا رسميًا أو قانونيًا */
export const HANDOVER_SCOPE_NOTE =
  'هذه قائمة مرجعية عامة للعملاء قبل قبول التسليم — ليست فحصًا رسميًا أو قانونيًا. المرجع الملزم دائمًا هو اتفاق الشراء ومستنداتك، والتأكيد يكون مع المعرض نفسه.'

/** الانتقال إلى المرآب الموجود — بلا تسجيل جديد ولا جدولة تلقائية */
export const GARAGE_TRANSITION_NOTE =
  'بعد الاستلام، أضِف موتوسيكلك في تبويب «لوحة الملكية» وأدخِل قراءة العداد الحالية — سجلات الصيانة والخدمات والمصاريف تبقى على جهازك. الموقع لا ينشئ أي جدول صيانة تلقائيًا ولا يستنتج فترات — كل تذكير تصنعه أنت بوضوح.'

/* ======== التخزين المحلي المستقل (بلا مساس بالمرآب) ======== */

export const HANDOVER_STORAGE_KEY = 'motohub.handover'
export const HANDOVER_EVENT = 'motohub:handover-changed'

/** كل معرّفات البنود المعروفة — المرجع الوحيد لقبول حالة مخزّنة */
export function knownHandoverItemIds() {
  const ids = []
  for (const group of HANDOVER_GROUPS) for (const item of group.items) ids.push(item.id)
  return Object.freeze(ids)
}

/** تنظيف صارم: معرفات معروفة فقط، بلا تكرار، وبلا رمي استثناء عند التلف */
function sanitize(raw) {
  if (!Array.isArray(raw)) return []
  const okIds = new Set(knownHandoverItemIds())
  const seen = new Set()
  const out = []
  for (const entry of raw) {
    if (typeof entry === 'string' && okIds.has(entry) && !seen.has(entry)) {
      seen.add(entry)
      out.push(entry)
    }
  }
  return out
}

/** قراءة الحالة — تلف/غياب التخزين ⇒ قائمة فارغة بلا استثناء */
export function readHandoverChecked() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HANDOVER_STORAGE_KEY) || '[]')
    return sanitize(parsed ? parsed.checked : null)
  } catch {
    return []
  }
}

/** حفظ + إطلاق الحدث — فشل الكتابة (وضع خصوصية) يُتجاهل بصمت بلا ادعاء حفظ */
function persistChecked(checked) {
  try {
    localStorage.setItem(HANDOVER_STORAGE_KEY, JSON.stringify({ version: 1, checked }))
  } catch {
    // التخزين غير متاح — التقدُّم يبقى لهذه الصفحة فقط
  }
  window.dispatchEvent(new CustomEvent(HANDOVER_EVENT))
}

/** تبديل عنصر: يعيد القائمة المحدَّثة أو الحالة القائمة إن كان المعرف مجهولًا */
export function toggleHandoverItem(itemId) {
  const current = readHandoverChecked()
  const valid = sanitize([itemId])
  if (valid.length === 0) return current // معرف مجهول — لا تغيير
  const id = valid[0]
  const next = current.includes(id) ? current.filter((k) => k !== id) : [...current, id]
  persistChecked(next)
  return next
}

/** إعادة ضبط صريحة: تفريغ الحالة وإطلاق الحدث */
export function resetHandover() {
  persistChecked([])
  return readHandoverChecked()
}

/** ملخص التقدُّم — أعداد حتمية من البيانات الثابتة والحالة المخزّنة */
export function handoverSummary(checked) {
  const allIds = new Set(knownHandoverItemIds())
  const done = (checked ?? readHandoverChecked()).filter((id) => allIds.has(id)).length
  const total = allIds.size
  return { checkedCount: done, totalCount: total, complete: total > 0 && done === total }
}
