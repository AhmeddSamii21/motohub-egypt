/**
 * «تسليم وبدء» — واجهة العميل لتسليم الموتوسيكل وبدء الاستخدام.
 *
 * التكامل:
 *  - داخل `OwnershipCompanion.jsx` كتبويب جديد «تسليم وبدء»
 *  - يستخدم `handoverStore.js` للقراءة/الكتابة المحلية فقط (مفتاح مستقل)
 *  - يعرض قوائم التحقق المجمَّعة مع مربعات اختيار تفاعلية
 *  - يعرض خطوات الرحلة الأولى مع تنبيهات وعدم مسؤولية
 *  - يعرض كتلة الانتقال إلى المرآب مع زر للتبديل إلى لوحة الملكية
 *  - RTL، تصميم موتو هاب، متجاوب، إضافات CSS محدودة فقط
 */

import React, { useState } from 'react'
import { 
  HANDOVER_GROUPS, 
  FIRST_RIDE_STEPS, 
  FIRST_RIDE_DISCLAIMER,
  HANDOVER_SCOPE_NOTE,
  GARAGE_TRANSITION_NOTE,
  readHandoverChecked,
  toggleHandoverItem,
  resetHandover,
  handoverSummary
} from '../data/handoverStore.js'
import { useLang } from '../i18n/LanguageContext'

export default function HandoverStart({ onGoTab }) {
  const [checked, setChecked] = useState(readHandoverChecked())
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const { t } = useLang()

  // التعامل مع تبديل خانة الاختيار
  const handleToggle = (itemId) => {
    const updated = toggleHandoverItem(itemId)
    setChecked(updated)
  }

  // التعامل مع إعادة الضبط
  const handleReset = () => {
    resetHandover()
    setChecked([])
    setShowResetConfirm(false)
  }

  // ملخص التقدم
  const summary = handoverSummary(checked)

  return (
    <div className="garage-handover-container">
      {/* ملاحظة النطاق */}
      <div className="garage-handover-scope-note">
        {HANDOVER_SCOPE_NOTE}
      </div>

      {/* قوائم التحقق المجمَّعة */}
      <div className="garage-handover-groups">
        {HANDOVER_GROUPS.map((group) => (
          <div key={group.id} className="garage-handover-group">
            <h3 className="garage-handover-group-title">
              {group.title}
            </h3>
            <div className="garage-handover-items">
              {group.items.map((item) => (
                <label 
                  key={item.id} 
                  className={`garage-handover-item ${checked.includes(item.id) ? 'checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked.includes(item.id)}
                    onChange={() => handleToggle(item.id)}
                    className="garage-handover-checkbox"
                  />
                  <span className="garage-handover-item-text">
                    {item.text}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* شريط التقدم */}
      <div className="garage-handover-progress">
        <div 
          className="garage-handover-progress-bar"
          role="progressbar"
          aria-valuenow={summary.checkedCount}
          aria-valuemin={0}
          aria-valuemax={summary.totalCount}
          style={{ width: `${summary.totalCount > 0 ? (summary.checkedCount / summary.totalCount) * 100 : 0}%` }}
        />
        <span className="garage-handover-progress-text">
          {t('companion.handover.progress', { checked: summary.checkedCount, total: summary.totalCount })}
        </span>
      </div>
      
      {/* الحالة المكتملة */}
      {summary.complete && (
        <div className="garage-handover-complete">
          {t('companion.handover.complete')}
        </div>
      )}

      {/* إعادة الضبط */}
      <div className="garage-handover-reset">
        <button 
          type="button"
          className="garage-btn garage-btn-secondary"
          onClick={() => setShowResetConfirm(true)}
        >
          {t('companion.handover.reset')}
        </button>
        {showResetConfirm && (
          <div className="garage-handover-reset-confirm">
            <p>{t('companion.handover.resetConfirm')}</p>
            <div className="garage-handover-reset-actions">
              <button 
                type="button"
                className="garage-btn garage-btn-danger"
                onClick={handleReset}
              >
                {t('companion.handover.resetConfirmButton')}
              </button>
              <button 
                type="button"
                className="garage-btn garage-btn-secondary"
                onClick={() => setShowResetConfirm(false)}
              >
                {t('companion.action.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* إرشاد أول استخدام */}
      <div className="garage-handover-first-ride">
        <h3 className="garage-handover-section-title">
          {t('companion.handover.firstRideTitle')}
        </h3>
        <ul className="garage-handover-steps">
          {FIRST_RIDE_STEPS.map((step, index) => (
            <li key={index} className="garage-handover-step">
              {step}
            </li>
          ))}
        </ul>
        <div className="garage-handover-disclaimer">
          {FIRST_RIDE_DISCLAIMER}
        </div>
        <div className="garage-handover-care-guide-reference">
          <p>
            {t('companion.handover.guideBefore')} <button 
              type="button"
              className="garage-handover-care-guide-link"
              onClick={() => onGoTab('care')}
            >
              {t('companion.handover.guideTab')}
            </button>
          </p>
        </div>
      </div>

      {/* الانتقال إلى المرآب */}
      <div className="garage-handover-transition">
        <h3 className="garage-handover-section-title">
          {t('companion.handover.transitionTitle')}
        </h3>
        <div className="garage-handover-transition-note">
          {GARAGE_TRANSITION_NOTE}
        </div>
        <button 
          type="button"
          className="garage-btn garage-btn-primary"
          onClick={() => onGoTab('dashboard')}
        >
          {t('companion.handover.goDashboard')}
        </button>
      </div>
    </div>
  )
}