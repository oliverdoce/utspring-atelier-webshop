import { Link } from 'react-router-dom'
import { ArrowRight, Heart, ShoppingBag, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { useAppContext } from '../context/AppContext.jsx'

const FavoritesPage = () => {
  const { cart, favorites } = useAppContext()
  const { addToCart } = cart
  const { favorites: favoriteItems, removeFromFavorites, clearFavorites } = favorites

  if (!favoriteItems.length) return <div className="page-frame empty-results favorites-empty"><Heart size={34} /><span className="eyebrow">Sparat för senare</span><h1>Din lista är tom</h1><p>Hjärtmarkera en mössa när du hittar en som känns rätt.</p><Link to="/search"><Button>Utforska kollektionen <ArrowRight size={16} /></Button></Link></div>

  return (
    <div className="page-frame favorites-page">
      <div className="search-page-header"><div><span className="eyebrow">Din lista</span><h1>Sparade favoriter</h1><p>{favoriteItems.length} {favoriteItems.length === 1 ? 'favorit' : 'favoriter'} att återvända till.</p></div><Button variant="outline" onClick={clearFavorites}><Trash2 size={15} /> Rensa listan</Button></div>
      <div className="favorites-grid">{favoriteItems.map((product) => <article className="collection-card" key={product.id}><div className="collection-image"><img src={product.image} alt={product.name} /><Badge>{product.badge || 'Sparad'}</Badge><button type="button" className="favorite-button is-favorite" onClick={() => removeFromFavorites(product.id)} aria-label="Ta bort favorit"><Heart size={17} fill="currentColor" /></button></div><div className="collection-card-body"><div className="cap-card-meta"><span>Studentmössa</span><span className="rating"><Star size={13} fill="currentColor" /> {product.rating || 4.9}</span></div><h2>{product.name}</h2><p>{product.description}</p><div className="collection-card-footer"><strong>{product.price} kr</strong><Button onClick={() => addToCart(product, 1)}><ShoppingBag size={15} /> Lägg i kasse</Button></div></div></article>)}</div>
    </div>
  )
}

export default FavoritesPage
