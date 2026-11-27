/**
 * اختبارات «تسليم وبدء» — الصدق والتخزين المستقل:
 * كل معرف بند صحيح وفريد، التنظيف الصارم يُسقط المجهول والمكرر والتالف،
 * التبديل والإعادة والملخص حتمية، وبنية التخزين version:1،
 * ولا يُرمى استثناء أبدًا مهما كان التخزين تالفًا — وبلا أي مساس بمفتاح المرآب.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  FIRST_RIDE_DISCLAIMER,
  FIRST_RIDE_STEPS,
  GARAGE_TRANSITION_NOTE,
  HANDOVER_EVENT,
  HANDOVER_GROUPS,
  HANDOVER_SCOPE_NOTE,
  HANDOVER_STORAGE_KEY,
  handoverSummary,
  knownHandoverItemIds,
  readHandoverChecked,
  resetHandover,
  toggleHandoverItem,
} from '../src/data/handoverStore.js'

/** بيئة DOM دنيا للتخزين المحلي وبناء الحدث — على مستوى الاختبار فقط */
const listeners = new Map()
if (typeof localStorage === 'undefined') {
  const backing = new Map()
  globalThis.localStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  }
  globalThis.window = {
    dispatchEvent: (event) => {
      for (const fn of listeners.get(event.type) || []) fn()
    },
    addEventListener: (type, fn) => {
      const arr = listeners.get(type) || []
      arr.push(fn)
      listeners.set(type, arr)
    },
    removeEventListener: (type, fn) => {
      listeners.set(type, (listeners.get(type) || []).filter((f) => f !== fn))
    },
  }
  globalThis.CustomEvent = class CustomEvent {
    constructor(type) {
      this.type = type
    }
  }
}

function seed(raw) {
  if (raw === undefined) localStorage.removeItem(HANDOVER_STORAGE_KEY)
  else localStorage.setItem(HANDOVER_STORAGE_KEY, typeof raw === 'string' ? raw : JSON.stringify(raw))
}

test('بنية البيانات: كل معرف بند صالح وفريد ويتبع نمط مجوعة-اسم', () => {
  const ids = knownHandoverItemIds()
  assert.ok(ids.length >= 10)
  assert.equal(new Set(ids).size, ids.length, 'معرّفات مكرّرة')
  for (const group of HANDOVER_GROUPS) {
    assert.match(group.id, /^[a-z]+$/)
    assert.ok(Array.isArray(group.items) && group.items.length > 0, `مجموعة ${group.id} فاضية`)
    for (const item of group.items) {
      assert.match(item.id, new RegExp(`^${group.id}-[a-z]+$`), `معرف بند خارج نمط مجموعته: ${item.id}`)
      assert.equal(typeof item.text, 'string')
      assert.ok(item.text.trim().length > 20, `نص بند قصير جدًا: ${item.id}`)
    }
  }
})

test('النصوص المستقرة الوعود: ملاحظات النطاق والتحوّل والإخلاء الصدقي', () => {
  for (const note of [HANDOVER_SCOPE_NOTE, GARAGE_TRANSITION_NOTE, FIRST_RIDE_DISCLAIMER]) {
    assert.equal(typeof note, 'string')
    assert.ok(note.trim().length > 50)
  }
  assert.ok(GARAGE_TRANSITION_NOTE.includes('لا ينشئ') || GARAGE_TRANSITION_NOTE.includes('لا يوجد'), 'لا يفهم وعد التحوّل')
  assert.ok(FIRST_RIDE_STEPS.length >= 4)
})

test('القراءة الأولية بلا تخزين: قائمة فاضية بلا استثناء', () => {
  seed(undefined)
  assert.deepEqual(readHandoverChecked(), [])
  assert.deepEqual(handoverSummary([]).complete, false)
})

test('التنظيف الصارم: إسقاط المجهول والمكرر وغير النصي وعنصر نسبة checked تالف', () => {
  const ids = knownHandoverItemIds()
  const first = ids[0]
  seed({
    version: 1,
    checked: [first, first, ids[1], 'unknown-item', 42, null, { id: first }],
  })
  assert.deepEqual(readHandoverChecked(), [first, ids[1]])
})

test('نص تخزين تالف: قائمة فاضية بلا استثناء', () => {
  seed('{corrupted json')
  assert.deepEqual(readHandoverChecked(), [])
  seed({ version: 1, checked: 'not-an-array' })
  assert.deepEqual(readHandoverChecked(), [])
})

test('التبديل معرّف مجهول = بلا تغيير حفظ', () => {
  seed({ version: 1, checked: [] })
  const after = toggleHandoverItem('unknown-item')
  assert.deepEqual(after, [])
  assert.deepEqual((JSON.parse(localStorage.getItem(HANDOVER_STORAGE_KEY) || '{}').checked) || [], [])
})

test('التبديل يضيف ثم يزيل بندين ويحفظ البنية version:1', () => {
  const ids = knownHandoverItemIds()
  seed(undefined)
  const added = toggleHandoverItem(ids[0])
  assert.deepEqual(added, [ids[0]])
  let stored = JSON.parse(localStorage.getItem(HANDOVER_STORAGE_KEY))
  assert.equal(stored.version, 1)
  assert.deepEqual(stored.checked, [ids[0]])
  toggleHandoverItem(ids[1])
  toggleHandoverItem(ids[1])
  stored = JSON.parse(localStorage.getItem(HANDOVER_STORAGE_KEY))
  const expected = ids[0]
  assert.ok(stored.checked.includes(expected))
  assert.equal(stored.checked.includes(ids[1]), false)
})

test('إعادة الضبط تفرّغ المستوى المحلي', () => {
  const ids = knownHandoverItemIds()
  seed(undefined)
  toggleHandoverItem(ids[0])
  const after = resetHandover()
  assert.deepEqual(after, [])
  assert.deepEqual(JSON.parse(localStorage.getItem(HANDOVER_STORAGE_KEY)).checked, [])
})

test('الملخص: أعداد حتمية من الحالة والبيانات الثابتة', () => {
  seed(undefined)
  const summary = { totalCount: knownHandoverItemIds().length }
  assert.equal(summary.totalCount, handoverSummary([]).totalCount)
  assert.equal(summary.totalCount > 0, true)
  assert.equal(summary.totalCount, 11)
})

test('الحدث المخصص: HANDOVER_EVENT نص بلا مساس بحدث المرآب', () => {
  assert.equal(HANDOVER_EVENT, 'motohub:handover-changed')
  assert.notEqual(HANDOVER_EVENT, 'motohub:garage-changed')
  assert.notEqual(HANDOVER_STORAGE_KEY, 'motohub.garage', 'مفتاح مستقل بلا مساس بالمرآب')
})
