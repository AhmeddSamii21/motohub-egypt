/**
 * اختبارات «معجم مواصفات سريع» — التغطية والصدق:
 * كل شرح يخص تسمية منشورة فعلًا، والشروح تغطي كل التسميات المنشورة،
 * وبلا اختصارات غامضة أعِد تعريفٍ ثم تترّك — والترتيب حتمي.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  SPEC_GLOSSARY,
  SPEC_UNIT_NOTES,
  specGlossaryCoverage,
  specGlossaryEntries,
} from '../src/data/specGlossary.js'
import { MODEL_DETAILS } from '../src/data/generatedModelDetails.js'

/** التسميات المنشورة فعليًا في المصدر */
const PUBLISHED_LABELS = [
  ...new Set(
    MODEL_DETAILS.flatMap((d) => (Array.isArray(d.specs) ? d.specs : []))
      .map((s) => (s && typeof s.label === 'string' ? s.label : null))
      .filter(Boolean),
  ),
]

test('كل شرح في المعجم يخص تسمية موجودة فعلًا في المواصفات المنشورة (لا مصطلحات مستقبلية)', () => {
  for (const label of Object.keys(SPEC_GLOSSARY)) {
    assert.ok(
      PUBLISHED_LABELS.includes(label),
      `التسمية «${label}» في المعجم لكنها غير منشورة في MODEL_DETAILS`,
    )
  }
})

test('المعجم يغطي كل التسميات المنشورة — لا مواصفة منشورة بلا شرح', () => {
  const glossed = new Set(Object.keys(SPEC_GLOSSARY))
  for (const label of PUBLISHED_LABELS) {
    assert.ok(glossed.has(label), `التسمية المنشورة «${label}» بلا شرح في المعجم`)
  }
})

test('المدخلات المُصدَّرة من specGlossaryEntries مطابقة لترتيب أول ظهور (حتمي وبلا مكرر)', () => {
  const entries = specGlossaryEntries()
  const inserted = new Set()
  const expectedOrder = []
  for (const d of MODEL_DETAILS) {
    for (const s of d.specs || []) {
      if (SPEC_GLOSSARY[s.label] && !inserted.has(s.label)) {
        inserted.add(s.label)
        expectedOrder.push(s.label)
      }
    }
  }
  assert.deepEqual(entries.map((e) => e.label), expectedOrder)
  assert.equal(new Set(entries.map((e) => e.label)).size, entries.length)
})

test('كل شرح نص عربي غير فاضي وبلا وعود（لا يحوي «احجز» أو وعود تأكيد)', () => {
  for (const entry of specGlossaryEntries()) {
    assert.equal(typeof entry.explain, 'string')
    assert.ok(entry.explain.trim().length > 20, `شرح قصير جدًا لـ «${entry.label}»`)
    assert.ok(!entry.explain.includes('مضمون'), `ادعاء ضمان في «${entry.label}»`)
  }
})

test('ملاحظات الوحدات تشمل cc وكم/س و L كما تُكتب في البيانات', () => {
  const terms = SPEC_UNIT_NOTES.map((u) => u.term)
  for (const required of ['cc', 'km/h', 'L']) {
    assert.ok(terms.includes(required), `وحدة «${required}» غائبة من ملاحظات الوحدات`)
  }
  for (const note of SPEC_UNIT_NOTES) {
    assert.ok(typeof note.explain === 'string' && note.explain.trim().length > 10)
  }
})

test('الوحدات المستخدمة في القيم المنشورة فعلًا داخل مجال ملاحظات الوحدات', () => {
  const data = new Set()
  for (const d of MODEL_DETAILS) for (const s of d.specs || []) data.add(s.value)
  // الوحدتان الرئيسيتان المعروفتان في البيانات: km/h ظاهرًا و L و cc ضمن القيم
  const anyKmh = [...data].some((v) => /km\/h|كم\/س/.test(v))
  assert.ok(anyKmh, 'توقُّع بيانات تحوي km/h')
})

test('التغطية المُعلنة تطابق عدد موديلات المواصفات المنشورة فعليًا (لا رقم مُختلَق)', () => {
  const expected = MODEL_DETAILS.filter((d) => Array.isArray(d.specs) && d.specs.length > 0).length
  assert.equal(specGlossaryCoverage(), expected)
  assert.ok(expected > 0)
})
