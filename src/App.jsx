import { useEffect, useLayoutEffect, useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import FeaturedModels from './components/FeaturedModels'
import Catalog from './components/Catalog'
import Finder from './components/Finder'
import Recommender from './components/Recommender'
import CatalogUpdates from './components/CatalogUpdates'
import InstallmentCalculator from './components/InstallmentCalculator'
import OwnershipCostCalculator from './components/OwnershipCostCalculator'
import RunningCostComparison from './components/RunningCostComparison'
import BudgetPlanner from './components/BudgetPlanner'
import OwnershipCompanion from './components/OwnershipCompanion'
import OffersCenter from './components/OffersCenter'
import Showroom from './components/Showroom'
import Features from './components/Features'
import CTA from './components/CTA'
import BookingForm from './components/BookingForm'
import ModelPage from './components/ModelPage'
import ComparePage from './components/ComparePage'
import Cart from './components/Cart'
import Favorites from './components/Favorites'
import BuyingGuide from './components/BuyingGuide'
import ContinueExploring from './components/ContinueExploring'
import Footer from './components/Footer'
import ShortlistShare from './components/ShortlistShare'
import SharedShortlist from './components/SharedShortlist'
import { useLang } from './i18n/LanguageContext'
import './App.css'

/**
 * توجيه بسيط قائم على الهاش بدون أي اعتماديات إضافية.
 * الأقسام تبقى جميعها مُركّبة والغير نشِط مخفي بــ display:none عبر الأصناف —
 * بهذا تنجو حالات التصفية والترتيب ومفاتيح المقارنة من الضياع بين التنقّلات.
 */
const VIEWS = {
  home: 'home',
  catalog: 'catalog',
  finder: 'finder',
  recommend: 'recommend',
  updates: 'updates',
  budget: 'budget',
  calc: 'calc',
  cost: 'cost',
  garage: 'garage',
  offers: 'offers',
  showroom: 'showroom',
  book: 'book',
  model: 'model',
  compare: 'compare',
  cart: 'cart',
  favorites: 'favorites',
  guide: 'guide',
  shortlist: 'shortlist',
  shared: 'shared',
}

/** بادئة روابط صفحات الموديل الفردية — لا ماركة/موديل داخل App؛ الحلّ الدقيق في ModelPage/modelSlug */
const MODEL_ROUTE_PREFIX = '#/m/'

/** الهاشات الحالية والقديمة معًا إلى قسم (view) — الهاش غير المعروف يحافظ على القسم الحالي */
const HASH_TO_VIEW = new Map([
  ['', VIEWS.home],
  ['#home', VIEWS.home],
  ['#brands', VIEWS.home],
  ['#models', VIEWS.home],
  ['#features', VIEWS.home],
  ['#cta', VIEWS.home],
  ['#catalog', VIEWS.catalog],
  ['#finder', VIEWS.finder],
  ['#recommend', VIEWS.recommend],
  ['#updates', VIEWS.updates],
  ['#budget', VIEWS.budget],
  ['#calc', VIEWS.calc],
  ['#installments', VIEWS.calc],
  ['#cost', VIEWS.cost],
  ['#garage', VIEWS.garage],
  ['#offers', VIEWS.offers],
  ['#showroom', VIEWS.showroom],
  ['#book', VIEWS.book],
  ['#cart', VIEWS.cart],
  ['#favorites', VIEWS.favorites],
  ['#compare', VIEWS.compare],
  ['#guide', VIEWS.guide],
  ['#shortlist', VIEWS.shortlist],
])

function viewFromHash(hash) {
  const mapped = HASH_TO_VIEW.get(hash)
  if (mapped) return mapped
  // روابط الموديل المشاركة (#/m/...) تذهب لصفحة الموديل — الحلّ الدقيق والرجوع
  // إلى #catalog عند عدم التطابق يُدار داخل ModelPage (بلا تخمين).
  if (hash && hash.startsWith(MODEL_ROUTE_PREFIX)) return VIEWS.model
  // روابط القائمة المشاركة (#shared/...) تذهب لصفحة العرض
  if (hash && hash.startsWith('#shared/')) return VIEWS.shared
  return null
}

function App() {
  const { t } = useLang()
  const [view, setView] = useState(() => viewFromHash(window.location.hash) ?? VIEWS.home)

  useEffect(() => {
    const onHashChange = () => {
      const next = viewFromHash(window.location.hash)
      if (next) setView(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // عند التنقّل بين الأقسام (أهداف الهاز على مستوى القسم): أعلى الصفحة تمامًا (0,0)
  // لتلعب حركة view-in من الأعلى طبيعيًا — useLayoutEffect يُطبِّق التمرير قبل أي رسم
  // فلا وميض ولا اعتماد على إيقاع الإطارات، وما عدا مراسٍ عناصر داخلية نادرة
  useLayoutEffect(() => {
    const hash = window.location.hash
    if (HASH_TO_VIEW.has(hash)) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    const target = document.getElementById(hash.slice(1))
    if (target && target.offsetParent !== null) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [view])

  return (
    <div className="app">
      <a href="#page" className="skip-link">
        {t('app.skipToContent')}
      </a>
      <Header view={view} />
      <main className="app-main" id="page">
        <div className={`view-panel ${view === VIEWS.home ? 'is-active' : ''}`}>
          <Hero />
          <FeaturedModels />
          <ContinueExploring />
          <Features />
          <CTA />
        </div>
        <div className={`view-panel ${view === VIEWS.catalog ? 'is-active' : ''}`}>
          <Catalog />
        </div>
        <div className={`view-panel ${view === VIEWS.finder ? 'is-active' : ''}`}>
          <Finder />
        </div>
        <div className={`view-panel ${view === VIEWS.recommend ? 'is-active' : ''}`}>
          <Recommender />
        </div>
        <div className={`view-panel ${view === VIEWS.updates ? 'is-active' : ''}`}>
          <CatalogUpdates />
        </div>
        <div className={`view-panel ${view === VIEWS.budget ? 'is-active' : ''}`}>
          <BudgetPlanner />
        </div>
        <div className={`view-panel ${view === VIEWS.calc ? 'is-active' : ''}`}>
          <InstallmentCalculator />
        </div>
        <div className={`view-panel ${view === VIEWS.cost ? 'is-active' : ''}`}>
          <OwnershipCostCalculator />
          <RunningCostComparison />
        </div>
        <div className={`view-panel ${view === VIEWS.garage ? 'is-active' : ''}`}>
          <OwnershipCompanion />
        </div>
        <div className={`view-panel ${view === VIEWS.offers ? 'is-active' : ''}`}>
          <OffersCenter />
        </div>
        <div className={`view-panel ${view === VIEWS.showroom ? 'is-active' : ''}`}>
          <Showroom />
        </div>
        <div className={`view-panel ${view === VIEWS.book ? 'is-active' : ''}`}>
          <BookingForm />
        </div>
        <div className={`view-panel ${view === VIEWS.model ? 'is-active' : ''}`}>
          <ModelPage />
        </div>
        <div className={`view-panel ${view === VIEWS.cart ? 'is-active' : ''}`}>
          <Cart />
        </div>
        <div className={`view-panel ${view === VIEWS.favorites ? 'is-active' : ''}`}>
          <Favorites />
        </div>
        <div className={`view-panel ${view === VIEWS.compare ? 'is-active' : ''}`}>
          <ComparePage />
        </div>
        <div className={`view-panel ${view === VIEWS.guide ? 'is-active' : ''}`}>
          <BuyingGuide />
        </div>
        <div className={`view-panel ${view === VIEWS.shortlist ? 'is-active' : ''}`}>
          <ShortlistShare />
        </div>
        <div className={`view-panel ${view === VIEWS.shared ? 'is-active' : ''}`}>
          <SharedShortlist />
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default App
