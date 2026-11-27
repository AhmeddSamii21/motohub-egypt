import { useEffect, useState } from 'react'
import './Header.css'

/**
 * روابط التنقل بين أقسام الموقع (توجيه الهاز في App):
 * الرئيسية / الكتالوج / ساعدني أختار موتوسيكل / تحديثات الأسعار / حاسبة الأقساط / حاسبة التشغيل / رفيق الملكية / عن المعرض / المفضلة (بشارة العدد) / عربة الشراء (بشارة عدد القطع) / احجز الآن (زر مثبّت أسفل قائمة الجوال).
 * القسم النشِط يُعلَّم بـ aria-current للوصولية وللتبويب المرئي.
 */
import { CART_EVENT, cartCount } from '../data/cartStore'
import { FAVORITES_EVENT, favoritesCount } from '../data/favoritesStore'
import { SHORTLIST_EVENT, shortlistCount as readShortlistCount } from '../data/shortlistStore'
import { useLang } from '../i18n/LanguageContext'
import LanguageToggle from '../i18n/LanguageToggle'

// روابط القائمة مجمّعة كما تظهر في قائمة الجوال؛ الأيقونات مسارات SVG بسيطة بلا مكتبة خارجية.
// النصوص تُترجم من مفردات i18n؛ مفاتيح المسارات/المشاهد تبقى كما هي.
const NAV_GROUPS = [
  {
    titleKey: 'nav.explore',
    items: [
      { href: '#home', labelKey: 'nav.home', view: 'home', icon: ['M3 10.5 12 3l9 7.5', 'M5.5 9.5V20h13V9.5', 'M9.5 20v-6h5v6'] },
      { href: '#catalog', labelKey: 'nav.catalog', view: 'catalog', icon: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'] },
      { href: '#finder', labelKey: 'nav.discoverModel', view: 'finder', icon: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z', 'M15.5 15.5 21 21'] },
      { href: '#recommend', labelKey: 'nav.helpChoose', view: 'recommend', icon: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', 'M18.5 16l.6 1.9L21 18.5l-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9z'] },
    ],
  },
  {
    titleKey: 'nav.tools',
    items: [
      { href: '#calc', labelKey: 'nav.calculator', view: 'calc', icon: ['M5 3h14v18H5z', 'M8 7h8v3H8z', 'M8 13h2v2H8z', 'M14 13h2v2h-2z', 'M8 17h2v2H8z', 'M14 17h2v2h-2z'] },
      { href: '#cost', labelKey: 'nav.runningCost', view: 'cost', icon: ['M6 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16', 'M4 21h14', 'M7.5 9h7', 'M16 8h3l2 3v6a2 2 0 0 1-4 0v-4h-1'] },
      { href: '#budget', labelKey: 'nav.budget', view: 'budget', icon: ['M3 7h18v13H3z', 'M3 7V5a2 2 0 0 1 2-2h13', 'M15.5 13.5H21v4h-5.5a2 2 0 0 1 0-4z'] },
      { href: '#updates', labelKey: 'nav.updates', view: 'updates', icon: ['M18 9a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8z', 'M10 21h4'] },
      { href: '#garage', labelKey: 'nav.garage', view: 'garage', icon: ['M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4L15 12l-3-3 2.7-2.7z'] },
    ],
  },
  {
    titleKey: 'nav.more',
    items: [
      { href: '#offers', labelKey: 'nav.offers', view: 'offers', icon: ['M20 13l-7 7a2 2 0 0 1-2.8 0L4 13.8V4h9.8L20 10.2a2 2 0 0 1 0 2.8z', 'M8.5 8.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z'] },
      { href: '#showroom', labelKey: 'nav.showroom', view: 'showroom', icon: ['M4 10v10h16V10', 'M3 10l2-6h14l2 6', 'M9 20v-6h6v6'] },
      { href: '#shortlist', labelKey: 'nav.shortlist', view: 'shortlist', badge: 'shortlist', icon: ['M4 6h16', 'M4 12h9', 'M4 18h9', 'M18 13v6', 'M15 16h6'] },
      { href: '#favorites', labelKey: 'nav.favorites', view: 'favorites', badge: 'favorites', icon: ['M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z'] },
      { href: '#cart', labelKey: 'nav.cart', view: 'cart', badge: 'cart', icon: ['M3 4h2l2.5 11h11l2.5-8H6', 'M9.5 20a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M18.5 20a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'] },
    ],
  },
]

function Header({ view = 'home' }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  // عدد القطع الإجمالي (مجموع الكميات) — يتحدّث فورًا عبر حدث السلة المخصص
  const [cartItems, setCartItems] = useState(() => cartCount())
  // عدد الموديلات المفضَّلة — يتحدّث فورًا عبر حدث المفضلة المخصص
  const [favCount, setFavCount] = useState(() => favoritesCount())
  // عدد الموديلات في القائمة القابلة للمشاركة — يتحدّث فورًا عبر حدث القائمة المخصص
  const [shortlistCount, setShortlistCount] = useState(() => readShortlistCount())

  const badgeInfo = (key) => {
    if (key === 'shortlist') return [shortlistCount, t('nav.badgeShortlist', { count: shortlistCount })]
    if (key === 'favorites') return [favCount, t('nav.badgeFavorites', { count: favCount })]
    if (key === 'cart') return [cartItems, t('nav.badgeCart', { count: cartItems })]
    return [0, '']
  }

  useEffect(() => {
    const refresh = () => {
      setCartItems(cartCount())
      setFavCount(favoritesCount())
      setShortlistCount(readShortlistCount())
    }
    window.addEventListener(CART_EVENT, refresh)
    window.addEventListener(FAVORITES_EVENT, refresh)
    window.addEventListener(SHORTLIST_EVENT, refresh)
    return () => {
      window.removeEventListener(CART_EVENT, refresh)
      window.removeEventListener(FAVORITES_EVENT, refresh)
      window.removeEventListener(SHORTLIST_EVENT, refresh)
    }
  }, [])

  return (
    <header className="site-header" id="home">
      <div className="container header-inner">
        <a href="#home" className="site-logo" aria-label={`MotoHub Egypt — ${t('nav.home')}`}>
          <span className="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 17h3m8 0h3" />
              <circle cx="5.5" cy="17" r="3" />
              <circle cx="18.5" cy="17" r="3" />
              <path d="M8.5 17l3-6-2-2h3l2.5 5 3-1" />
            </svg>
          </span>
          <span className="logo-text">
            MotoHub <em>Egypt</em>
          </span>
        </a>

        <LanguageToggle />
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{t('nav.menu')}</span>
          <span className={`nav-toggle-bar ${open ? 'is-open' : ''}`} aria-hidden="true" />
        </button>

        <nav id="primary-nav" className={`site-nav ${open ? 'is-open' : ''}`}>
          <div className="site-nav-scroll">
            {NAV_GROUPS.map((group) => (
              <section className="nav-group" key={group.titleKey}>
                <h2 className="nav-group-title">{t(group.titleKey)}</h2>
                <ul className="nav-group-list">
                  {group.items.map((item) => {
                    const [count, badgeLabel] = badgeInfo(item.badge)
                    return (
                      <li key={item.href}>
                        <a
                          className="nav-row"
                          href={item.href}
                          aria-current={view === item.view ? 'page' : undefined}
                          onClick={() => setOpen(false)}
                        >
                          <svg className="nav-row-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            {item.icon.map((d) => <path key={d} d={d} />)}
                          </svg>
                          <span className="nav-row-label">{t(item.labelKey)}</span>
                          {count > 0 && (
                            <span className="nav-cart-badge" aria-label={badgeLabel}>{count}</span>
                          )}
                          <svg className="nav-row-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M15 18l-6-6 6-6" />
                          </svg>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
          <LanguageToggle menu />
          <a
            href="#book"
            className="btn btn-primary nav-cta nav-book-sticky"
            aria-current={view === 'book' ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            {t('common.bookNow')}
          </a>
        </nav>
      </div>
    </header>
  )
}

export default Header
