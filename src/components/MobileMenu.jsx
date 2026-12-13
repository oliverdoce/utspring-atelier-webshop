import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Menu, ArrowUpRight, Heart, UserRound, ShoppingBag, LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useFirebaseAuth.jsx'

const MobileMenu = ({ cartItems }) => {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuth()
  const goTo = (path) => { navigate(path); setIsOpen(false) }
  const items = [
    ['Studentmössor', '/search?category=classic'],
    ['Personlig brodyr', '/search?category=personalized'],
    ['Tillbehör', '/search?category=accessories'],
    ['Så fungerar det', '/about'],
  ]

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="mobile-menu-trigger" aria-label="Öppna meny"><Menu size={21} /></Button></SheetTrigger>
      <SheetContent side="left" className="mobile-drawer">
        <SheetHeader><SheetTitle><span className="brand-mark">✦</span> Utspring Atelier</SheetTitle><SheetDescription>Din studentmössa börjar här.</SheetDescription></SheetHeader>
        <div className="mobile-menu-body">
          {isAuthenticated && user && <div className="mobile-user"><UserRound size={18} /><div><strong>{user.name || 'Student'}</strong><span>{user.email}</span></div></div>}
          <nav className="mobile-nav">{items.map(([label, path]) => <button key={path} type="button" onClick={() => goTo(path)}>{label}<ArrowUpRight size={16} /></button>)}</nav>
          <div className="mobile-links"><button type="button" onClick={() => goTo('/favorites')}><Heart size={17} /> Sparade favoriter</button><button type="button" onClick={() => goTo('/cart')}><ShoppingBag size={17} /> Kasse ({cartItems || 0})</button><button type="button" onClick={() => goTo('/account')}><UserRound size={17} /> Mitt konto</button></div>
          <div className="mobile-auth">{isAuthenticated ? <Button variant="outline" onClick={async () => { await logout(); setIsOpen(false); navigate('/') }}><LogOut size={16} /> Logga ut</Button> : <><Button variant="outline" onClick={() => goTo('/login')}>Logga in</Button><Button onClick={() => goTo('/register')}>Skapa konto</Button></>}</div>
          <p className="mobile-footer-note">Personlig hjälp med storlek, brodyr och leverans.</p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default MobileMenu
