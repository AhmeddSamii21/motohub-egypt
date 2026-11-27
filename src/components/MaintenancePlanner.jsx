import { useState } from 'react'
import { addReminder, removeReminder, updateReminder } from '../data/garageStore'
import { formatAmount, formatDate, sortReminders, summarizeReminders, todayISO } from '../data/garageStats'
import { useLang } from '../i18n/LanguageContext'

/**
 * مخطط الصيانة — تذكيرات من إعداد العميل فقط.
 * لا توجد فترات مصنّع موثّقة في مصادر المشروع، لذلك كل تذكير هنا يُعرض
 * بوسم «من إعدادك» بلا أي ادعاء أنه توصية رسمية.
 */

function emptyForm(vehicle) {
  return {
    taskName: '',
    lastServiceDate: todayISO(),
    lastServiceOdometer: vehicle.odometer === null ? '' : String(vehicle.odometer),
    nextDueDate: '',
    nextDueOdometer: '',
    notes: '',
  }
}

function MaintenancePlanner({ vehicle, garage }) {
  const [form, setForm] = useState(() => emptyForm(vehicle))
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const { t } = useLang()

  const today = todayISO()
  const odometerByKey = { [vehicle.vehicleKey]: vehicle.odometer }
  const reminders = sortReminders(
    garage.reminders.filter((reminder) => reminder.vehicleKey === vehicle.vehicleKey),
    { today, odometerByKey },
  )
  const summary = summarizeReminders(reminders)

  const setField = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))
  const setNumberField = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value.replace(/[^\d]/g, '') }))

  const resetForm = () => {
    setEditingId('')
    setError('')
    setForm(emptyForm(vehicle))
  }

  const submit = (event) => {
    event.preventDefault()
    setNotice('')
    const payload = { ...form, vehicleKey: vehicle.vehicleKey }
    const result = editingId ? updateReminder(editingId, payload) : addReminder(payload)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    setNotice(editingId ? t('companion.reminder.updated') : t('companion.reminder.added'))
    resetForm()
  }

  const startEdit = (reminder) => {
    setEditingId(reminder.id)
    setError('')
    setNotice('')
    setForm({
      taskName: reminder.taskName,
      lastServiceDate: reminder.lastServiceDate,
      lastServiceOdometer: String(reminder.lastServiceOdometer),
      nextDueDate: reminder.nextDueDate || '',
      nextDueOdometer: reminder.nextDueOdometer === null ? '' : String(reminder.nextDueOdometer),
      notes: reminder.notes || '',
    })
  }

  const remove = (reminderId) => {
    const result = removeReminder(reminderId)
    setConfirmId('')
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (editingId === reminderId) resetForm()
    setNotice(t('companion.reminder.deleted'))
  }

  return (
    <section className="garage-section" aria-labelledby="garage-maintenance-title">
      <div className="garage-section-head">
        <h3 className="garage-subhead" id="garage-maintenance-title">
          {t('companion.tabs.maintenance')}
        </h3>
        <p className="garage-hint">{t('companion.reminder.sub')}</p>
      </div>

      <div className="garage-honesty" role="note">
        <p>
          <span className="garage-badge garage-badge-mine">{t('companion.mine.badge')}</span> {t('companion.mine.explanation')}
        </p>
        <p>
          <span className="garage-badge garage-badge-verified">{t('companion.mine.verifiedBadge')}</span> {t('companion.mine.noManufacturer')}
        </p>
      </div>

      <form className="garage-form" onSubmit={submit} noValidate>
        <h4 className="garage-form-title">{editingId ? t('companion.reminder.editTitle') : t('companion.reminder.newTitle')}</h4>
        <div className="garage-form-grid">
          <div className="garage-field garage-field-wide">
            <label className="garage-label" htmlFor="reminder-task">
              {t('companion.reminder.task')}
            </label>
            <input
              id="reminder-task"
              className="garage-input"
              type="text"
              value={form.taskName}
              onChange={setField('taskName')}
              placeholder={t('companion.reminder.taskPlaceholder')}
              maxLength={120}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="reminder-last-date">
              {t('companion.reminder.lastDate')}
            </label>
            <input
              id="reminder-last-date"
              className="garage-input"
              type="date"
              value={form.lastServiceDate}
              onChange={setField('lastServiceDate')}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="reminder-last-odo">
              {t('companion.reminder.lastOdometer')}
            </label>
            <input
              id="reminder-last-odo"
              className="garage-input"
              type="text"
              inputMode="numeric"
              value={form.lastServiceOdometer}
              onChange={setNumberField('lastServiceOdometer')}
              placeholder={t('companion.placeholderExample', { value: 4000 })}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="reminder-next-date">
              {t('companion.reminder.nextDate')}
            </label>
            <input
              id="reminder-next-date"
              className="garage-input"
              type="date"
              value={form.nextDueDate}
              onChange={setField('nextDueDate')}
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="reminder-next-odo">
              {t('companion.reminder.nextOdometer')}
            </label>
            <input
              id="reminder-next-odo"
              className="garage-input"
              type="text"
              inputMode="numeric"
              value={form.nextDueOdometer}
              onChange={setNumberField('nextDueOdometer')}
              placeholder={t('companion.placeholderExample', { value: 5000 })}
            />
          </div>
          <div className="garage-field garage-field-wide">
            <label className="garage-label" htmlFor="reminder-notes">
              {t('companion.form.notesOptional')}
            </label>
            <textarea
              id="reminder-notes"
              className="garage-input garage-textarea"
              value={form.notes}
              onChange={setField('notes')}
              maxLength={1000}
              rows={3}
            />
          </div>
        </div>

        <p className="garage-hint">{t('companion.reminder.hint')}</p>
        {error && (
          <p className="garage-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="garage-notice" role="status">
            {notice}
          </p>
        )}

        <div className="garage-actions">
          <button type="submit" className="garage-btn garage-btn-primary">
            {editingId ? t('companion.action.save') : t('companion.reminder.add')}
          </button>
          {editingId && (
            <button type="button" className="garage-btn" onClick={resetForm}>
              {t('companion.action.cancelEdit')}
            </button>
          )}
        </div>
      </form>

      <p className="garage-summary-line" aria-live="polite">
        {reminders.length === 0
          ? t('companion.reminder.noneForVehicle')
          : t('companion.reminder.summary', {
              total: reminders.length,
              overdue: summary.overdue,
              due: summary.due,
              soon: summary.soon,
              needOdometer: summary['need-odometer'],
              upcoming: summary.upcoming,
            })}
      </p>

      {reminders.length === 0 ? (
        <div className="garage-empty">
          <p className="garage-empty-title">{t('companion.reminder.emptyTitle')}</p>
          <p className="garage-empty-sub">{t('companion.reminder.emptySub')}</p>
        </div>
      ) : (
        <ul className="garage-list">
          {reminders.map((reminder) => (
            <li className={`garage-item garage-item-${reminder.status}`} key={reminder.id}>
              <div className="garage-item-head">
                <h4>{reminder.taskName}</h4>
                <span className={`garage-badge garage-badge-${reminder.status}`}>{reminder.statusLabel}</span>
                <span className="garage-badge garage-badge-mine">{t('companion.mine.badge')}</span>
              </div>
              <ul className="garage-meta">
                <li>{t('companion.reminder.lastServiceOn', { date: formatDate(reminder.lastServiceDate) })}</li>
                <li>{t('companion.reminder.lastOdoOn', { amount: formatAmount(reminder.lastServiceOdometer) })}</li>
                {reminder.nextDueDate && <li>{t('companion.reminder.dueOn', { date: formatDate(reminder.nextDueDate) })}</li>}
                {reminder.nextDueOdometer !== null && (
                  <li>{t('companion.reminder.dueOdoOn', { amount: formatAmount(reminder.nextDueOdometer) })}</li>
                )}
              </ul>
              {reminder.statusReasons.length > 0 && (
                <p className="garage-reason">{reminder.statusReasons.join(' • ')}</p>
              )}
              {reminder.notes && <p className="garage-notes">{reminder.notes}</p>}
              <div className="garage-item-actions">
                <button type="button" className="garage-btn garage-btn-small" onClick={() => startEdit(reminder)}>
                  {t('companion.action.edit')}
                </button>
                {confirmId === reminder.id ? (
                  <>
                    <button
                      type="button"
                      className="garage-btn garage-btn-small garage-btn-danger"
                      onClick={() => remove(reminder.id)}
                    >
                      {t('companion.action.confirmDelete')}
                    </button>
                    <button type="button" className="garage-btn garage-btn-small" onClick={() => setConfirmId('')}>
                      {t('companion.action.cancel')}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="garage-btn garage-btn-small garage-btn-danger"
                    onClick={() => setConfirmId(reminder.id)}
                  >
                    {t('companion.action.delete')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default MaintenancePlanner
