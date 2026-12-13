import { siteConfig } from '../config/site.js'
import { useState } from 'react'
import { Link, useNavigate, Outlet } from 'react-router-dom'
import { Search, ShoppingBag, UserRound, Heart, Menu, ArrowUpRight, Instagram } from 'lucide-react'
import { Badge } from '@/components/ui/badge.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Button } from '@/components/ui/button.jsx'
import MobileMenu from './MobileMenu.jsx'
import { GuestSessionWarning } from './GuestSessionWarning.jsx'
import { useAppContext } from '../context/AppContext.jsx'
import { Toaster } from '@/components/ui/sonner.jsx'

const Layout = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()
  const { cart } = useAppContext()
  const { cartCount } = cart

  const handleSearch = (event) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (query) navigate(`/search?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className="site-shell min-h-screen flex flex-col">
      <div className="utility-bar">
        <div className="page-frame utility-inner">
          <span>Fri storleksguide · Leverans inom 2–5 vardagar</span>
          <span className="hidden sm:inline">Gjord för ditt utspring i Sverige</span>
        </div>
      </div>

      <header className="site-header sticky top-0 z-50">
        <div className="page-frame">
          <div className="header-main">
            <div className="header-start">
              <MobileMenu cartItems={cartCount} />
              <Link to="/" className="brand-lockup" aria-label="Utspring Atelier hem">
                <span className="brand-mark">✦</span>
                <span>
                  <strong>Utspring</strong>
                  <small>Atelier</small>
                </span>
              </Link>
            </div>

            <nav className="desktop-nav" aria-label="Huvudmeny">
              <Link to="/search?category=classic">Studentmössor</Link>
              <Link to="/search?category=personalized">Personliga detaljer</Link>
              <Link to="/search?category=accessories">Tillbehör</Link>
              <Link to="/about">Så fungerar det</Link>
            </nav>

            <div className="header-actions">
              <form onSubmit={handleSearch} className="header-search hidden lg:flex">
                <Search size={16} />
                <Input
                  aria-label="Sök produkter"
                  placeholder="Sök mössa eller skola"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </form>
              <Link to="/favorites" className="icon-link hidden sm:inline-flex" aria-label="Favoriter">
                <Heart size={19} />
              </Link>
              <Link to="/account" className="icon-link hidden sm:inline-flex" aria-label="Mitt konto">
                <UserRound size={19} />
              </Link>
              <Link to="/cart" className="bag-link" aria-label="Varukorg">
                <ShoppingBag size={19} />
                <span className="hidden sm:inline">Kasse</span>
                {cartCount > 0 && <Badge className="cart-badge">{cartCount}</Badge>}
              </Link>
            </div>
          </div>

          <div className="mobile-search lg:hidden">
            <form onSubmit={handleSearch} className="search-field">
              <Search size={17} />
              <Input
                aria-label="Sök produkter"
                placeholder="Sök mössa, skola eller program"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="site-footer">
        <div className="page-frame footer-grid">
          <div className="footer-intro">
            <Link to="/" className="brand-lockup footer-brand">
              <span className="brand-mark">✦</span>
              <span><strong>Utspring</strong><small>Atelier</small></span>
            </Link>
            <p>Studentmössor med känsla för detaljer. Skapade för bilderna, talen och ögonblicket du aldrig glömmer.</p>
            <div className="footer-social"><Instagram size={16} /> <span>@utspringatelier</span></div>
          </div>
          <div><h3>Handla</h3><Link to="/search?category=classic">Klassiska mössor</Link><Link to="/search?category=personalized">Personliga detaljer</Link><Link to="/search?category=accessories">Tillbehör</Link><Link to="/favorites">Sparade favoriter</Link></div>
          <div><h3>Hjälp</h3><Link to="/faq">Vanliga frågor</Link><Link to="/shipping">Leverans & storlek</Link><Link to="/returns">Byten & returer</Link><Link to="/contact">Kontakta oss</Link></div>
          <div className="footer-note"><span className="eyebrow">Ditt utspring börjar här</span><p>Osäker på storlek eller brodyr? Vi hjälper dig hela vägen.</p><Link to="/contact" className="text-link">Prata med oss <ArrowUpRight size={15} /></Link></div>
        </div>
        <div className="page-frame footer-bottom"><span>© {siteConfig.year} Utspring Atelier</span><span>Designad för svenska studentfiranden</span><span className="hidden sm:inline">Integritet · Villkor</span></div>
      </footer>

      <GuestSessionWarning />
      <Toaster position="bottom-right" expand={false} richColors closeButton duration={3000} />
    </div>
  )
}

export default Layout
