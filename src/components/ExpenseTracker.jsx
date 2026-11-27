import { useState } from 'react'
import { EXPENSE_CATEGORIES, addExpense, removeExpense, updateExpense } from '../data/garageStore'
import { filterExpenses, formatAmount, formatDate, summarizeExpenses, todayISO } from '../data/garageStats'
import { useLang } from '../i18n/LanguageContext'

/**
 * متتبّع مصاريف الملكية — يسجّل مبالغ أنفقها العميل فعلًا.
 * ليس تقديرًا وليس بديلًا عن حاسبة التشغيل: الأرقام هنا من إدخال العميل فقط.
 * الفلترة بالموتوسيكل ونطاق تاريخ شامل، والمجاميع تُحسب من السجلات المفلترة.
 */

function emptyForm(vehicleKey) {
  return { vehicleKey, date: todayISO(), category: 'fuel', amount: '', notes: '' }
}

function ExpenseTracker({ garage, defaultVehicleKey }) {
  const [filters, setFilters] = useState({ vehicleKey: defaultVehicleKey, fromDate: '', toDate: '' })
  const [form, setForm] = useState(() => emptyForm(defaultVehicleKey))
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const { t } = useLang()

  const today = todayISO()
  const filtered = filterExpenses(garage.expenses, filters)
  const summary = summarizeExpenses(filtered, { today })
  const vehicleLabel = (vehicleKey) => {
    const vehicle = garage.vehicles.find((entry) => entry.vehicleKey === vehicleKey)
    return vehicle ? `${vehicle.brand} — ${vehicle.name}` : vehicleKey
  }

  const setFilter = (key) => (event) => setFilters((previous) => ({ ...previous, [key]: event.target.value }))
  const setField = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))
  const setAmount = (event) => setForm((previous) => ({ ...previous, amount: event.target.value.replace(/[^\d.]/g, '') }))

  const resetForm = () => {
    setEditingId('')
    setError('')
    setForm(emptyForm(defaultVehicleKey))
  }

  const submit = (event) => {
    event.preventDefault()
    setNotice('')
    const result = editingId ? updateExpense(editingId, form) : addExpense(form)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    setNotice(editingId ? t('companion.expense.updated') : t('companion.expense.added'))
    resetForm()
  }

  const startEdit = (expense) => {
    setEditingId(expense.id)
    setError('')
    setNotice('')
    setForm({
      vehicleKey: expense.vehicleKey,
      date: expense.date,
      category: expense.category,
      amount: String(expense.amount),
      notes: expense.notes || '',
    })
  }

  const remove = (expenseId) => {
    const result = removeExpense(expenseId)
    setConfirmId('')
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (editingId === expenseId) resetForm()
    setNotice(t('companion.expense.deleted'))
  }

  return (
    <section className="garage-section" aria-labelledby="garage-expenses-title">
      <div className="garage-section-head">
        <h3 className="garage-subhead" id="garage-expenses-title">
          {t('companion.expense.title')}
        </h3>
        <p className="garage-hint">{t('companion.expense.sub')}</p>
      </div>

      <form className="garage-form" onSubmit={submit} noValidate>
        <h4 className="garage-form-title">{editingId ? t('companion.expense.editTitle') : t('companion.expense.newTitle')}</h4>
        <div className="garage-form-grid">
          <div className="garage-field">
            <label className="garage-label" htmlFor="expense-vehicle">
              {t('companion.vehicle.label')}
            </label>
            <select
              id="expense-vehicle"
              className="garage-select"
              value={form.vehicleKey}
              onChange={setField('vehicleKey')}
            >
              {garage.vehicles.map((vehicle) => (
                <option key={vehicle.vehicleKey} value={vehicle.vehicleKey}>
                  {vehicle.brand} — {vehicle.name}
                </option>
              ))}
            </select>
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="expense-date">
              {t('companion.expense.date')}
            </label>
            <input
              id="expense-date"
              className="garage-input"
              type="date"
              value={form.date}
              onChange={setField('date')}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="expense-category">
              {t('companion.expense.category')}
            </label>
            <select
              id="expense-category"
              className="garage-select"
              value={form.category}
              onChange={setField('category')}
            >
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="expense-amount">
              {t('companion.expense.amountLabel', { currency: t('common.currency') })}
            </label>
            <input
              id="expense-amount"
              className="garage-input"
              type="text"
              inputMode="decimal"
              value={form.amount}
              onChange={setAmount}
              placeholder={t('companion.placeholderExample', { value: 250 })}
              required
            />
          </div>
          <div className="garage-field garage-field-wide">
            <label className="garage-label" htmlFor="expense-notes">
              {t('companion.form.notesOptional')}
            </label>
            <input
              id="expense-notes"
              className="garage-input"
              type="text"
              value={form.notes}
              onChange={setField('notes')}
              maxLength={1000}
            />
          </div>
        </div>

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
            {editingId ? t('companion.action.save') : t('companion.expense.add')}
          </button>
          {editingId && (
            <button type="button" className="garage-btn" onClick={resetForm}>
              {t('companion.action.cancelEdit')}
            </button>
          )}
        </div>
      </form>

      <div className="garage-filters" role="group" aria-label={t('companion.expense.filtersAria')}>
        <div className="garage-field">
          <label className="garage-label" htmlFor="expense-filter-vehicle">
            {t('companion.vehicle.label')}
          </label>
          <select
            id="expense-filter-vehicle"
            className="garage-select"
            value={filters.vehicleKey}
            onChange={setFilter('vehicleKey')}
          >
            <option value="">{t('companion.expense.allVehicles')}</option>
            {garage.vehicles.map((vehicle) => (
              <option key={vehicle.vehicleKey} value={vehicle.vehicleKey}>
                {vehicle.brand} — {vehicle.name}
              </option>
            ))}
          </select>
        </div>
        <div className="garage-field">
          <label className="garage-label" htmlFor="expense-filter-from">
            {t('companion.expense.fromDate')}
          </label>
          <input
            id="expense-filter-from"
            className="garage-input"
            type="date"
            value={filters.fromDate}
            onChange={setFilter('fromDate')}
          />
        </div>
        <div className="garage-field">
          <label className="garage-label" htmlFor="expense-filter-to">
            {t('companion.expense.toDate')}
          </label>
          <input
            id="expense-filter-to"
            className="garage-input"
            type="date"
            value={filters.toDate}
            onChange={setFilter('toDate')}
          />
        </div>
        <button
          type="button"
          className="garage-btn"
          onClick={() => setFilters({ vehicleKey: '', fromDate: '', toDate: '' })}
        >
          {t('companion.expense.clearFilters')}
        </button>
      </div>

      <div className="garage-stat-grid">
        <div className="garage-stat">
          <span className="garage-stat-label">{t('companion.expense.totalFiltered')}</span>
          <b>{formatAmount(summary.total)} {t('common.currency')}</b>
          <small>{t('companion.expense.recordCount', { count: summary.count })}</small>
        </div>
        <div className="garage-stat">
          <span className="garage-stat-label">{t('companion.expense.thisMonthFiltered')}</span>
          <b>{formatAmount(summary.currentMonth)} {t('common.currency')}</b>
          <small>{today.slice(0, 7).replace('-', '/')}</small>
        </div>
        <div className="garage-stat">
          <span className="garage-stat-label">{t('companion.expense.thisYearFiltered')}</span>
          <b>{formatAmount(summary.currentYear)} {t('common.currency')}</b>
          <small>{today.slice(0, 4)}</small>
        </div>
      </div>

      {summary.byCategory.length > 0 && (
        <div className="garage-breakdown">
          <h4 className="garage-form-title">{t('companion.expense.byCategory')}</h4>
          <ul>
            {summary.byCategory.map((category) => {
              const percent = summary.total > 0 ? Math.round((category.total / summary.total) * 100) : 0
              return (
                <li key={category.id}>
                  <div className="garage-breakdown-head">
                    <span>
                      {category.label} <small>({category.count})</small>
                    </span>
                    <b>
                      {formatAmount(category.total)} {t('common.currency')} — {percent}%
                    </b>
                  </div>
                  <div className="garage-bar" aria-hidden="true">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {summary.monthly.length > 0 && (
        <div className="garage-totals-grid">
          <div>
            <h4 className="garage-form-title">{t('companion.expense.monthlyTotal')}</h4>
            <ul className="garage-totals">
              {summary.monthly.map((group) => (
                <li key={group.key}>
                  <span>{group.key.replace('-', '/')}</span>
                  <b>{formatAmount(group.total)} {t('common.currency')}</b>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="garage-form-title">{t('companion.expense.yearlyTotal')}</h4>
            <ul className="garage-totals">
              {summary.yearly.map((group) => (
                <li key={group.key}>
                  <span>{group.key}</span>
                  <b>{formatAmount(group.total)} {t('common.currency')}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="garage-empty">
          <p className="garage-empty-title">{t('companion.expense.emptyTitle')}</p>
          <p className="garage-empty-sub">{t('companion.expense.emptySub')}</p>
        </div>
      ) : (
        <ul className="garage-list">
          {filtered
            .slice()
            .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1))
            .map((expense) => {
              const category = EXPENSE_CATEGORIES.find((entry) => entry.id === expense.category)
              return (
                <li className="garage-item" key={expense.id}>
                  <div className="garage-item-head">
                    <h4>{category ? category.label : expense.category}</h4>
                    <b className="garage-amount">{formatAmount(expense.amount)} {t('common.currency')}</b>
                  </div>
                  <ul className="garage-meta">
                    <li>{t('companion.meta.date', { date: formatDate(expense.date) })}</li>
                    <li>{t('companion.meta.vehicle', { vehicle: vehicleLabel(expense.vehicleKey) })}</li>
                  </ul>
                  {expense.notes && <p className="garage-notes">{expense.notes}</p>}
                  <div className="garage-item-actions">
                    <button type="button" className="garage-btn garage-btn-small" onClick={() => startEdit(expense)}>
                      {t('companion.action.edit')}
                    </button>
                    {confirmId === expense.id ? (
                      <>
                        <button
                          type="button"
                          className="garage-btn garage-btn-small garage-btn-danger"
                          onClick={() => remove(expense.id)}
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
                        onClick={() => setConfirmId(expense.id)}
                      >
                        {t('companion.action.delete')}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
        </ul>
      )}

      <p className="garage-hint">{t('companion.expense.disclaimer')}</p>
    </section>
  )
}

export default ExpenseTracker
