import { useState } from 'react'
import { addService, removeService, updateService } from '../data/garageStore'
import { formatAmount, formatDate, sortServices, sumServiceCosts, todayISO } from '../data/garageStats'
import { useLang } from '../i18n/LanguageContext'

/**
 * سجل الخدمات — سجل شخصي أنشأه العميل، وليس سجلًا رسميًا من المعرض.
 * يُرتَّب زمنيًا (الأحدث أولًا)، والمجموع يعرض التكاليف المسجَّلة فعلًا فقط.
 */

const SERVICE_TYPES = ['صيانة دورية', 'تغيير زيت', 'فحص فرامل', 'إطارات', 'سلسلة أو حزام', 'كهرباء', 'إصلاح', 'أخرى']

function emptyForm(vehicle) {
  return {
    serviceDate: todayISO(),
    odometer: vehicle.odometer === null ? '' : String(vehicle.odometer),
    serviceType: SERVICE_TYPES[0],
    description: '',
    cost: '',
    notes: '',
  }
}

function ServiceHistory({ vehicle, garage }) {
  const [form, setForm] = useState(() => emptyForm(vehicle))
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const { t } = useLang()

  const services = sortServices(garage.services.filter((service) => service.vehicleKey === vehicle.vehicleKey))
  const totals = sumServiceCosts(services)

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
    const result = editingId ? updateService(editingId, payload) : addService(payload)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    setNotice(editingId ? t('companion.service.updated') : t('companion.service.added'))
    resetForm()
  }

  const startEdit = (service) => {
    setEditingId(service.id)
    setError('')
    setNotice('')
    setForm({
      serviceDate: service.serviceDate,
      odometer: String(service.odometer),
      serviceType: service.serviceType,
      description: service.description,
      cost: service.cost === null ? '' : String(service.cost),
      notes: service.notes || '',
    })
  }

  const remove = (serviceId) => {
    const result = removeService(serviceId)
    setConfirmId('')
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (editingId === serviceId) resetForm()
    setNotice(t('companion.service.deleted'))
  }

  return (
    <section className="garage-section" aria-labelledby="garage-services-title">
      <div className="garage-section-head">
        <h3 className="garage-subhead" id="garage-services-title">
          {t('companion.tabs.services')}
        </h3>
        <p className="garage-hint">{t('companion.service.sub')}</p>
      </div>

      <form className="garage-form" onSubmit={submit} noValidate>
        <h4 className="garage-form-title">{editingId ? t('companion.service.editTitle') : t('companion.service.newTitle')}</h4>
        <div className="garage-form-grid">
          <div className="garage-field">
            <label className="garage-label" htmlFor="service-date">
              {t('companion.service.date')}
            </label>
            <input
              id="service-date"
              className="garage-input"
              type="date"
              value={form.serviceDate}
              onChange={setField('serviceDate')}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="service-odometer">
              {t('companion.service.odometer')}
            </label>
            <input
              id="service-odometer"
              className="garage-input"
              type="text"
              inputMode="numeric"
              value={form.odometer}
              onChange={setNumberField('odometer')}
              placeholder={t('companion.placeholderExample', { value: 4500 })}
              required
            />
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="service-type">
              {t('companion.service.type')}
            </label>
            <select
              id="service-type"
              className="garage-select"
              value={form.serviceType}
              onChange={setField('serviceType')}
            >
              {SERVICE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="garage-field">
            <label className="garage-label" htmlFor="service-cost">
              {t('companion.service.costOptional', { currency: t('common.currency') })}
            </label>
            <input
              id="service-cost"
              className="garage-input"
              type="text"
              inputMode="decimal"
              value={form.cost}
              onChange={setField('cost')}
              placeholder={t('companion.placeholderExample', { value: 350 })}
            />
          </div>
          <div className="garage-field garage-field-wide">
            <label className="garage-label" htmlFor="service-description">
              {t('companion.service.description')}
            </label>
            <input
              id="service-description"
              className="garage-input"
              type="text"
              value={form.description}
              onChange={setField('description')}
              placeholder={t('companion.service.descriptionPlaceholder')}
              maxLength={1000}
              required
            />
          </div>
          <div className="garage-field garage-field-wide">
            <label className="garage-label" htmlFor="service-notes">
              {t('companion.form.notesOptional')}
            </label>
            <textarea
              id="service-notes"
              className="garage-input garage-textarea"
              value={form.notes}
              onChange={setField('notes')}
              maxLength={1000}
              rows={2}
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
            {editingId ? t('companion.action.save') : t('companion.service.add')}
          </button>
          {editingId && (
            <button type="button" className="garage-btn" onClick={resetForm}>
              {t('companion.action.cancelEdit')}
            </button>
          )}
        </div>
      </form>

      <div className="garage-stat-grid">
        <div className="garage-stat">
          <span className="garage-stat-label">{t('companion.service.totalLabel')}</span>
          <b>{formatAmount(totals.total)} {t('common.currency')}</b>
          <small>{t('companion.service.countLine', { count: totals.count, withCost: totals.withCost })}</small>
        </div>
        <div className="garage-stat">
          <span className="garage-stat-label">{t('companion.service.lastLabel')}</span>
          <b>{services.length > 0 ? formatDate(services[0].serviceDate) : '—'}</b>
          <small>{services.length > 0 ? services[0].serviceType : t('companion.service.noRecordsYet')}</small>
        </div>
      </div>

      <p className="garage-hint">{t('companion.service.totalHint')}</p>

      {services.length === 0 ? (
        <div className="garage-empty">
          <p className="garage-empty-title">{t('companion.service.emptyTitle')}</p>
          <p className="garage-empty-sub">{t('companion.service.emptySub')}</p>
        </div>
      ) : (
        <ul className="garage-list">
          {services.map((service) => (
            <li className="garage-item" key={service.id}>
              <div className="garage-item-head">
                <h4>{service.serviceType}</h4>
                <span className="garage-badge garage-badge-mine">{t('companion.service.personalBadge')}</span>
              </div>
              <ul className="garage-meta">
                <li>{t('companion.meta.date', { date: formatDate(service.serviceDate) })}</li>
                <li>{t('companion.service.odometerLine', { amount: formatAmount(service.odometer) })}</li>
                <li>
                  {t('companion.service.costLine', {
                    cost: service.cost === null
                      ? t('companion.service.costNotRecorded')
                      : `${formatAmount(service.cost)} ${t('common.currency')}`,
                  })}
                </li>
              </ul>
              <p className="garage-description">{service.description}</p>
              {service.notes && <p className="garage-notes">{service.notes}</p>}
              <div className="garage-item-actions">
                <button type="button" className="garage-btn garage-btn-small" onClick={() => startEdit(service)}>
                  {t('companion.action.edit')}
                </button>
                {confirmId === service.id ? (
                  <>
                    <button
                      type="button"
                      className="garage-btn garage-btn-small garage-btn-danger"
                      onClick={() => remove(service.id)}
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
                    onClick={() => setConfirmId(service.id)}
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

export default ServiceHistory
