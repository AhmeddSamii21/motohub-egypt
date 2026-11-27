import { useEffect, useState } from 'react'
import { CATALOG } from '../data/catalog'
import { 
  GARAGE_EVENT, 
  addVehicle, 
  readGarage, 
  removeVehicle, 
  updateVehicleOdometer, 
  exportGarage, 
  parseGarageBackup, 
  restoreGarage 
} from '../data/garageStore'
import { formatAmount, formatDate, sortReminders, summarizeExpenses, summarizeReminders, todayISO } from '../data/garageStats'
import MaintenancePlanner from './MaintenancePlanner'
import ServiceHistory from './ServiceHistory'
import ExpenseTracker from './ExpenseTracker'
import CareGuide from './CareGuide'
import SmartOwnershipDashboard from './SmartOwnershipDashboard'
import HandoverStart from './HandoverStart'
import './OwnershipCompanion.css'
import { useLang } from '../i18n/LanguageContext'

/**
 * «رفيق الملكية» — أدوات العميل بعد الشراء: مخطط صيانة، سجل خدمات، متتبّع مصاريف،
 * ودليل عناية عام. كل البيانات محلية (localStorage) ولا تُرسل لأي خدمة خارجية.
 * لا توجد فترات صيانة مصنّعة: كل تذكير يُنشئه العميل ويُوسم بذلك صراحة.
 */

const TABS = [
  { id: 'dashboard', labelKey: 'companion.tabs.dashboard' },
  { id: 'handover', labelKey: 'companion.tabs.handover' },
  { id: 'maintenance', labelKey: 'companion.tabs.maintenance' },
  { id: 'services', labelKey: 'companion.tabs.services' },
  { id: 'expenses', labelKey: 'companion.tabs.expenses' },
  { id: 'guide', labelKey: 'companion.tabs.guide' },
]

const BRANDS = CATALOG.map((group) => group.brand)

function AddVehicleForm({ onAdded }) {
  const [brand, setBrand] = useState(BRANDS[0] || '')
  const [name, setName] = useState('')
  const [odometer, setOdometer] = useState('')
  const [error, setError] = useState('')
  const { t } = useLang()

  const models = CATALOG.find((group) => group.brand === brand)?.models || []

  const submit = (event) => {
    event.preventDefault()
    const result = addVehicle({ brand, name, odometer })
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    setName('')
    setOdometer('')
    if (onAdded) onAdded(result.record.vehicleKey)
  }

  return (
    <form className="garage-add-form" onSubmit={submit} noValidate>
      <h3 className="garage-subhead">{t('companion.add.title')}</h3>
      <p className="garage-hint">{t('companion.add.sub')}</p>
      <div className="garage-form-grid">
        <div className="garage-field">
          <label className="garage-label" htmlFor="garage-add-brand">
            {t('budget.brandLabel')}
          </label>
          <select
            id="garage-add-brand"
            className="garage-select"
            value={brand}
            onChange={(event) => {
              setBrand(event.target.value)
              setName('')
            }}
          >
            {BRANDS.map((brandName) => (
              <option key={brandName} value={brandName}>
                {brandName}
              </option>
            ))}
          </select>
        </div>
        <div className="garage-field">
          <label className="garage-label" htmlFor="garage-add-model">
            {t('companion.add.model')}
          </label>
          <select
            id="garage-add-model"
            className="garage-select"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          >
            <option value="">{t('companion.add.selectModel')}</option>
            {models.map((model) => (
              <option key={model.name} value={model.name}>
                {model.name}
              </option>
            ))}
          </select>
        </div>
        <div className="garage-field">
          <label className="garage-label" htmlFor="garage-add-odometer">
            {t('companion.add.odometerOptional')}
          </label>
          <input
            id="garage-add-odometer"
            className="garage-input"
            type="text"
            inputMode="numeric"
            value={odometer}
            onChange={(event) => setOdometer(event.target.value.replace(/[^\d]/g, ''))}
            placeholder={t('companion.placeholderExample', { value: 1200 })}
          />
        </div>
      </div>
      {error && (
        <p className="garage-error" role="alert">
          {error}
        </p>
      )}
      <div className="garage-actions">
        <button type="submit" className="garage-btn garage-btn-primary">
          {t('companion.add.submit')}
        </button>
      </div>
    </form>
  )
}

function OdometerEditor({ vehicle }) {
  const [value, setValue] = useState(vehicle.odometer === null ? '' : String(vehicle.odometer))
  const [error, setError] = useState('')
  const { t } = useLang()

  const submit = (event) => {
    event.preventDefault()
    const result = updateVehicleOdometer(vehicle.id, value)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
  }

  return (
    <form className="garage-odometer" onSubmit={submit} noValidate>
      <div className="garage-field">
        <label className="garage-label" htmlFor="garage-odometer">
          {t('companion.odometer.current')}
        </label>
        <input
          id="garage-odometer"
          className="garage-input"
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(event) => setValue(event.target.value.replace(/[^\d]/g, ''))}
          placeholder={t('companion.placeholderExample', { value: 1200 })}
        />
      </div>
      <button type="submit" className="garage-btn garage-btn-primary">
        {t('companion.odometer.update')}
      </button>
      {vehicle.odometer !== null && (
        <p className="garage-hint garage-odometer-hint">
          {vehicle.odometerUpdatedAt
            ? t('companion.odometer.lastSavedDate', {
                amount: formatAmount(vehicle.odometer),
                date: formatDate(vehicle.odometerUpdatedAt.slice(0, 10)),
              })
            : t('companion.odometer.lastSaved', { amount: formatAmount(vehicle.odometer) })}
        </p>
      )}
      {error && (
        <p className="garage-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

function RemoveVehicle({ vehicle }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const { t } = useLang()

  if (!confirming) {
    return (
      <button type="button" className="garage-btn garage-btn-danger" onClick={() => setConfirming(true)}>
        {t('companion.vehicle.remove')}
      </button>
    )
  }

  const confirm = () => {
    const result = removeVehicle(vehicle.id)
    setConfirming(false)
    if (!result.ok) setError(result.error)
  }

  return (
    <div className="garage-confirm" role="group" aria-label={t('companion.vehicle.removeConfirmAria')}>
      <p>{t('companion.vehicle.removeWarning')}</p>
      <div className="garage-actions">
        <button type="button" className="garage-btn garage-btn-small garage-btn-danger" onClick={confirm}>
          {t('companion.vehicle.removeConfirm')}
        </button>
        <button type="button" className="garage-btn garage-btn-small" onClick={() => setConfirming(false)}>
          {t('companion.action.cancel')}
        </button>
      </div>
      {error && (
        <p className="garage-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function GarageBackupRestore() {
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const { t } = useLang()

  const garage = readGarage()
  const currentCounts = {
    vehicles: garage.vehicles.length,
    reminders: garage.reminders.length,
    services: garage.services.length,
    expenses: garage.expenses.length,
  }

  const handleExport = () => {
    setExporting(true)
    setError('')
    
    try {
      const result = exportGarage()
      if (!result.ok) {
        setError(result.error)
        return
      }
      
      // Create download link
      const a = document.createElement('a')
      a.href = result.payload
      a.download = result.filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      
      setSuccess(t('companion.backup.exported', { filename: result.filename }))
      URL.revokeObjectURL(result.payload)
    } catch {
      setError(t('companion.backup.exportFailed'))
    } finally {
      setExporting(false)
    }
  }

  const handleFileSelect = (event) => {
    const file = event.target.files[0]
    if (!file) return

    setImporting(true)
    setError('')
    setPreview(null)
    setSuccess('')

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const result = parseGarageBackup(e.target.result)
        if (!result.ok) {
          setError(result.error)
          return
        }
        
        setPreview(result)
        setSuccess(t('companion.backup.parsed', {
          vehicles: result.counts.vehicles,
          reminders: result.counts.reminders,
          services: result.counts.services,
          expenses: result.counts.expenses,
        }))
      } catch {
        setError(t('companion.backup.readFailed'))
      } finally {
        setImporting(false)
      }
    }
    reader.onerror = () => {
      setError(t('companion.backup.readFailed'))
      setImporting(false)
    }
    reader.readAsText(file)
    
    // Reset file input
    event.target.value = ''
  }

  const handleConfirm = () => {
    if (!preview) return

    try {
      const result = restoreGarage(preview.sanitized)
      if (!result.ok) {
        setError(result.error)
        return
      }
      
      setSuccess(t('companion.backup.restored'))
      setPreview(null)
      setError('')
    } catch {
      setError(t('companion.backup.restoreFailed'))
    }
  }

  const handleCancel = () => {
    setPreview(null)
    setSuccess('')
    setError('')
  }

  return (
    <div className="garage-backup">
      <div className="garage-backup-actions">
        <button 
          type="button" 
          className="garage-btn garage-btn-secondary"
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? t('companion.backup.exporting') : t('companion.backup.export')}
        </button>
        
        <label className="garage-btn garage-btn-secondary">
          {t('companion.backup.import')}
          <input
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            disabled={importing}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {error && (
        <p className="garage-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="garage-success" role="status">
          {success}
        </p>
      )}

      {preview && (
        <div className="garage-backup-preview">
          <h3 className="garage-subhead">{t('companion.backup.reviewTitle')}</h3>
          
          <div className="garage-backup-stats">
            <div className="garage-backup-stat">
              <span className="garage-backup-stat-label">{t('companion.backup.importedLabel')}</span>
              <b>{t('companion.backup.importedCount', { count: preview.counts.vehicles })}</b>
            </div>
            <div className="garage-backup-stat">
              <span className="garage-backup-stat-label">{t('companion.backup.currentLabel')}</span>
              <b>{t('companion.backup.currentCount', { count: currentCounts.vehicles })}</b>
            </div>
            <div className="garage-backup-stat">
              <span className="garage-backup-stat-label">{t('companion.backup.date')}</span>
              <b>{formatDate(String(preview.exportedAt).slice(0, 10))}</b>
            </div>
          </div>

          <div className="garage-backup-notice">
            <p className="garage-warning">{t('companion.backup.replaceWarning')}</p>
          </div>

          <div className="garage-actions">
            <button 
              type="button" 
              className="garage-btn garage-btn-primary garage-btn-danger"
              onClick={handleConfirm}
            >
              {t('companion.backup.confirmReplace')}
            </button>
            <button 
              type="button" 
              className="garage-btn garage-btn-small"
              onClick={handleCancel}
            >
              {t('companion.action.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function OwnershipCompanion() {
  const [garage, setGarage] = useState(() => readGarage())
  const [activeKey, setActiveKey] = useState('')
  const [tab, setTab] = useState('dashboard')
  const { t } = useLang()

  useEffect(() => {
    const refresh = () => setGarage(readGarage())
    window.addEventListener(GARAGE_EVENT, refresh)
    return () => window.removeEventListener(GARAGE_EVENT, refresh)
  }, [])

  const vehicles = garage.vehicles
  const activeVehicle = vehicles.find((vehicle) => vehicle.vehicleKey === activeKey) || vehicles[0] || null
  const today = todayISO()

  const odometerByKey = {}
  for (const vehicle of vehicles) odometerByKey[vehicle.vehicleKey] = vehicle.odometer

  const activeReminders = activeVehicle
    ? sortReminders(
        garage.reminders.filter((reminder) => reminder.vehicleKey === activeVehicle.vehicleKey),
        { today, odometerByKey },
      )
    : []
  const reminderSummary = summarizeReminders(activeReminders)
  const activeServices = activeVehicle
    ? garage.services.filter((service) => service.vehicleKey === activeVehicle.vehicleKey)
    : []
  const serviceTotal = activeServices.reduce((sum, service) => sum + (Number.isFinite(service.cost) ? service.cost : 0), 0)
  const allExpenses = summarizeExpenses(garage.expenses, { today })
  const urgentCount = reminderSummary.overdue + reminderSummary.due
  const tabIsGuide = tab === 'guide'

  return (
    <section className="section garage" id="garage">
      <div className="container">
        <div className="section-head">
          <p className="section-kicker">{t('nav.garage')}</p>
          <h2 className="section-title">{t('companion.title')}</h2>
          <p className="section-sub">{t('companion.sub')}</p>
        </div>

        <p className="garage-privacy" role="note">
          <b>{t('companion.privacyLabel')}</b> {t('companion.privacy')}
        </p>

        {activeVehicle ? (
          <div className="garage-vehicle-bar">
            <div className="garage-field garage-vehicle-select">
              <label className="garage-label" htmlFor="garage-active-vehicle">
                {t('companion.vehicle.current')}
              </label>
              <select
                id="garage-active-vehicle"
                className="garage-select"
                value={activeVehicle.vehicleKey}
                onChange={(event) => setActiveKey(event.target.value)}
              >
                {vehicles.map((vehicle) => (
                  <option key={vehicle.vehicleKey} value={vehicle.vehicleKey}>
                    {vehicle.brand} — {vehicle.name}
                  </option>
                ))}
              </select>
            </div>
            <OdometerEditor key={activeVehicle.id} vehicle={activeVehicle} />
            <RemoveVehicle key={`remove-${activeVehicle.id}`} vehicle={activeVehicle} />
            <GarageBackupRestore />
          </div>
        ) : null}

        {vehicles.length === 0 ? (
          <div className="garage-onboarding">
            <AddVehicleForm onAdded={(vehicleKey) => setActiveKey(vehicleKey)} />
            <div className="garage-empty">
              <p className="garage-empty-title">{t('companion.empty.startTitle')}</p>
              <p className="garage-empty-sub">{t('companion.empty.startSub')}</p>
            </div>
          </div>
        ) : (
          <details className="garage-add">
            <summary>{t('companion.vehicle.addAnother')}</summary>
            <AddVehicleForm onAdded={(vehicleKey) => setActiveKey(vehicleKey)} />
          </details>
        )}

        {activeVehicle && (
          <>
            <div className="garage-stat-grid">
              <div className="garage-stat">
                <span className="garage-stat-label">{t('companion.stats.urgentReminders')}</span>
                <b>{urgentCount}</b>
                <small>{t('companion.mine.shortNote')}</small>
              </div>
              <div className="garage-stat">
                <span className="garage-stat-label">{t('companion.stats.soonReminders')}</span>
                <b>{reminderSummary.soon}</b>
                <small>{t('companion.stats.soonWindow', { days: 14, km: 500 })}</small>
              </div>
              <div className="garage-stat">
                <span className="garage-stat-label">{t('companion.stats.serviceCosts')}</span>
                <b>{formatAmount(Math.round(serviceTotal * 100) / 100)} {t('common.currency')}</b>
                <small>{t('companion.stats.serviceRecords', { count: activeServices.length })}</small>
              </div>
              <div className="garage-stat">
                <span className="garage-stat-label">{t('companion.stats.monthExpenses')}</span>
                <b>{formatAmount(allExpenses.currentMonth)} {t('common.currency')}</b>
                <small>{t('companion.stats.totalExpenseRecords', { count: allExpenses.count })}</small>
              </div>
            </div>
            {reminderSummary['need-odometer'] > 0 && (
              <p className="garage-warning" role="status">
                {t('companion.stats.needOdometerWarning', { count: reminderSummary['need-odometer'] })}
              </p>
            )}
          </>
        )}

        <div className="garage-tabs" role="tablist" aria-label={t('companion.tabs.aria')}>
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`garage-tab-${entry.id}`}
              aria-selected={tab === entry.id}
              aria-controls={`garage-panel-${entry.id}`}
              className={`garage-tab ${tab === entry.id ? 'is-active' : ''}`}
              disabled={!activeVehicle && entry.id !== 'guide' && entry.id !== 'dashboard' && entry.id !== 'handover'}
              onClick={() => setTab(entry.id)}
            >
              {t(entry.labelKey)}
            </button>
          ))}
        </div>

        <div
          className="garage-tab-panel"
          role="tabpanel"
          id={`garage-panel-${tab}`}
          aria-labelledby={`garage-tab-${tab}`}
        >
          {!activeVehicle && tab === 'dashboard' && <SmartOwnershipDashboard />}
          {!activeVehicle && tab === 'handover' && <HandoverStart onGoTab={setTab} />}
          {!activeVehicle && !tabIsGuide && tab !== 'dashboard' && tab !== 'handover' && (
            <div className="garage-empty">
              <p className="garage-empty-title">{t('companion.empty.addToStartTitle')}</p>
              <p className="garage-empty-sub">{t('companion.empty.addToStartSub')}</p>
            </div>
          )}
          {!activeVehicle && tabIsGuide && <CareGuide />}
          {activeVehicle && tab === 'dashboard' && <SmartOwnershipDashboard />}
          {activeVehicle && tab === 'handover' && <HandoverStart onGoTab={setTab} />}
          {activeVehicle && tab === 'maintenance' && (
            <MaintenancePlanner key={activeVehicle.vehicleKey} vehicle={activeVehicle} garage={garage} />
          )}
          {activeVehicle && tab === 'services' && (
            <ServiceHistory key={activeVehicle.vehicleKey} vehicle={activeVehicle} garage={garage} />
          )}
          {activeVehicle && tab === 'expenses' && (
            <ExpenseTracker
              key={activeVehicle.vehicleKey}
              garage={garage}
              defaultVehicleKey={activeVehicle.vehicleKey}
            />
          )}
          {activeVehicle && tabIsGuide && <CareGuide />}
        </div>
      </div>
    </section>
  )
}

export default OwnershipCompanion
