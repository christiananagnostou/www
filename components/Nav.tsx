import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'

import { getBreadcrumbStructuredData } from '../lib/structured/breadcrumbs'
import { getSiteNavigationStructuredData } from '../lib/structured/navigation'
import A from './SVG/A'
import DownArrow from './SVG/DownArrow'

import styles from './Nav.module.css'

interface SubLink {
  href: string
  title: string
}
export type NavLinks = Array<{
  href?: string
  title: string
  subLinks?: SubLink[]
}>

const NAV_LINKS: NavLinks = [
  { href: '/', title: 'Home' },
  {
    title: 'Works',
    subLinks: [
      { href: '/fitness', title: 'Fitness' },
      { href: '/articles', title: 'Articles' },
      { href: '/projects', title: 'Projects' },
      { href: '/art', title: 'Photography' },
      { href: '/bookmarklets', title: 'Bookmarklets' },
      { href: '/lab', title: 'Lab' },
    ],
  },
  { href: '/contact', title: 'Contact' },
]

const Nav = () => {
  const router = useRouter()
  // Optional catch-all pages still belong to their index in the navigation and breadcrumbs.
  const pathname = router.pathname.split('/[[...')[0]

  const [hidden, setHidden] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null)
  const hamburger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let lastScrollY = window.pageYOffset
    let ticking = false

    const updateHidden = () => {
      const scrollY = window.pageYOffset
      setHidden(scrollY > lastScrollY)
      if (menuOpen) {
        setMenuOpen(false)
        setOpenSubmenu(null)
      }
      lastScrollY = scrollY > 0 ? scrollY : 0
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHidden)
        ticking = true
      }
    }

    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [menuOpen])

  // Discard an open disclosure when switching layouts or navigating. CSS chooses the layout.
  useEffect(() => {
    const desktopQuery = window.matchMedia('(width >= 768px)')
    const closeMenus = () => {
      setMenuOpen(false)
      setOpenSubmenu(null)
    }

    desktopQuery.addEventListener('change', closeMenus)
    router.events.on('routeChangeStart', closeMenus)
    return () => {
      desktopQuery.removeEventListener('change', closeMenus)
      router.events.off('routeChangeStart', closeMenus)
    }
  }, [router.events])

  const siteNavigationData = getSiteNavigationStructuredData(NAV_LINKS)
  const breadcrumbData = getBreadcrumbStructuredData(NAV_LINKS, pathname)

  return (
    <>
      {/* Skip link for accessibility */}
      <a className={styles.skipLink} href="#main-content">
        Skip to main content
      </a>

      {/* Structured Data for Navigation */}
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(siteNavigationData) }} type="application/ld+json" />
      {/* Breadcrumb structured data */}
      {breadcrumbData.itemListElement.length > 1 && (
        <script dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData) }} type="application/ld+json" />
      )}

      <nav
        className={styles.nav}
        aria-label="Main Navigation"
        data-scrolled-away={hidden}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            setMenuOpen(false)
            hamburger.current?.focus()
          }
        }}
        itemScope
        itemType="https://schema.org/SiteNavigationElement"
      >
        <div className={`${styles.inner} max-w-screen`}>
          <Link className={styles.logoWrapper} aria-label="Home" href="/">
            <A height="30px" width="30px" />
          </Link>

          <ul className={styles.menu} id="main-navigation-list" data-menu-open={menuOpen}>
            {NAV_LINKS.map(({ href, title, subLinks }) => {
              if (!subLinks) {
                return (
                  <li className={styles.menuItem} key={title}>
                    <Link aria-current={href === pathname ? 'page' : undefined} href={href!}>
                      {title}
                    </Link>
                  </li>
                )
              }
              const isSubmenuOpen = openSubmenu === title
              const submenuId = `nav-${title.toLowerCase()}-links`

              return (
                <li
                  className={styles.menuItem}
                  key={title}
                  onPointerEnter={(event) => {
                    if (!menuOpen && event.pointerType === 'mouse') setOpenSubmenu(title)
                  }}
                  onPointerLeave={(event) => {
                    if (
                      !menuOpen &&
                      event.pointerType === 'mouse' &&
                      !event.currentTarget.contains(document.activeElement)
                    ) {
                      setOpenSubmenu(null)
                    }
                  }}
                  onBlur={(event) => {
                    if (isSubmenuOpen && !event.currentTarget.contains(event.relatedTarget)) setOpenSubmenu(null)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && isSubmenuOpen) {
                      event.stopPropagation()
                      setOpenSubmenu(null)
                      event.currentTarget.querySelector('button')?.focus()
                    }
                  }}
                >
                  <button
                    className={styles.dropdownToggle}
                    aria-expanded={isSubmenuOpen}
                    aria-controls={submenuId}
                    type="button"
                    onClick={() => setOpenSubmenu(isSubmenuOpen ? null : title)}
                  >
                    {title}
                    <DownArrow />
                  </button>
                  <div className={styles.submenu} id={submenuId} inert={!isSubmenuOpen}>
                    <ul aria-label={`${title} Submenu`}>
                      {subLinks.map((sub) => (
                        <li key={sub.href}>
                          <Link
                            aria-current={sub.href === pathname ? 'page' : undefined}
                            href={sub.href}
                            prefetch={isSubmenuOpen ? undefined : false}
                          >
                            {sub.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Hamburger (mobile) */}
          <button
            className={styles.hamburger}
            ref={hamburger}
            aria-controls="main-navigation-list"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => {
              setMenuOpen((open) => !open)
              setOpenSubmenu(null)
            }}
            type="button"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>
    </>
  )
}

export default Nav
