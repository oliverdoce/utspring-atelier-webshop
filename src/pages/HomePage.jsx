import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { onSnapshot, collection, query, orderBy, where } from 'firebase/firestore'
import { ArrowRight, Check, Heart, Plus, Ruler, Sparkles, Star, Truck, Users } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import ProductModal from '../components/ProductModal.jsx'
import { useAppContext } from '../context/AppContext.jsx'
import { db } from '../config/firebase.js'

import { catalog as fallbackProducts } from '../data/catalog.js'
const categories = [
  { label: 'Studentmössor', caption: 'Din grund för dagen', query: 'classic', tone: 'category-navy' },
  { label: 'Personlig brodyr', caption: 'Skriv din historia', query: 'personalized', tone: 'category-red' },
  { label: 'Duo & paket', caption: 'Dela dagen', query: 'duo', tone: 'category-cream' },
]

const ProductCard = ({ product, onOpen, onAdd, isFavorite, onFavorite }) => (
  <article className="cap-card" onClick={() => onOpen(product)}>
    <div className="cap-image-wrap">
      <img src={product.image} alt={product.name} className="cap-image" />
      {product.badge && <Badge className="cap-badge">{product.badge}</Badge>}
      <button type="button" className={`favorite-button ${isFavorite(product.id) ? 'is-favorite' : ''}`} onClick={(event) => { event.stopPropagation(); onFavorite(product) }} aria-label="Spara som favorit">
        <Heart size={17} fill={isFavorite(product.id) ? 'currentColor' : 'none'} />
      </button>
    </div>
    <div className="cap-card-body">
      <div className="cap-card-meta"><span>{product.category === 'personalized' ? 'Personlig' : product.category === 'duo' ? 'Duo & paket' : 'Mössa'}</span><span className="rating"><Star size={13} fill="currentColor" /> {product.rating}</span></div>
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <div className="cap-card-footer"><strong>{product.price} kr</strong><Button size="sm" onClick={(event) => { event.stopPropagation(); onAdd(product) }}><Plus size={15} /> Lägg till</Button></div>
    </div>
  </article>
)

const HomePage = () => {
  const [products, setProducts] = useState(fallbackProducts)
  const [loading, setLoading] = useState(true)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { cart, favorites } = useAppContext()
  const { addToCart } = cart
  const { toggleFavorite, isFavorite } = favorites

  useEffect(() => {
    const productsRef = collection(db, 'products')
    const productsQuery = query(productsRef, where('isActive', '==', true), orderBy('createdAt', 'desc'))
    const unsubscribe = onSnapshot(productsQuery, (snapshot) => {
      const liveProducts = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      setProducts(liveProducts.length ? liveProducts : fallbackProducts)
      setLoading(false)
    }, () => { setProducts(fallbackProducts); setLoading(false) })
    return () => unsubscribe()
  }, [])

  const openProduct = (product) => { setSelectedProduct(product); setIsModalOpen(true) }
  const addProduct = (product, quantity = 1) => addToCart(product, quantity)

  return (
    <div className="home-page">
      <section className="hero-section page-frame">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-star">✦</span> Student 2026</span>
          <h1>Din studentmössa.<br /><em>Din historia.</em></h1>
          <p>Designa en mössa som känns lika mycket du som dagen du tar på dig den. Svensk kvalitet, personlig brodyr och leverans i tid till utspringet.</p>
          <div className="hero-actions"><Link to="/search"><Button size="lg">Börja designa <ArrowRight size={17} /></Button></Link><Link to="/shipping" className="text-link">Hitta din storlek <Ruler size={16} /></Link></div>
          <div className="hero-proof"><div><strong>4.9/5</strong><span>från studenter</span></div><div><strong>2 000+</strong><span>utspring firade</span></div></div>
        </div>
        <div className="hero-art"><img src="/student-cap-hero.jpg" alt="Studentmössa på ett skrivbord med årsbok och svenska band" /><div className="hero-stamp"><span>Skapad</span><strong>för dig</strong><span>sedan 2021</span></div></div>
      </section>

      <section className="category-section page-frame">
        <div className="section-heading"><div><span className="eyebrow">Välj din väg</span><h2>Från klassisk till helt personlig</h2></div><Link to="/search" className="text-link">Se allt <ArrowRight size={15} /></Link></div>
        <div className="category-rail">{categories.map((category, index) => <Link key={category.label} to={`/search?category=${category.query}`} className={`category-tile ${category.tone}`}><span className="category-number">0{index + 1}</span><div><h3>{category.label}</h3><p>{category.caption}</p></div><ArrowRight size={18} /></Link>)}</div>
      </section>

      <section className="products-section page-frame">
        <div className="section-heading"><div><span className="eyebrow">Handplockat för utspringet</span><h2>Populärt just nu</h2></div><Link to="/search" className="text-link">Visa hela kollektionen <ArrowRight size={15} /></Link></div>
        {loading ? <div className="product-loading"><Sparkles size={22} /><span>Plockar fram kollektionen…</span></div> : <div className="cap-grid">{products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onOpen={openProduct} onAdd={addProduct} isFavorite={isFavorite} onFavorite={toggleFavorite} />)}</div>}
      </section>

      <section className="custom-section page-frame">
        <div className="custom-panel"><div className="custom-copy"><span className="eyebrow">01 · Gör den till din</span><h2>Det är detaljerna du kommer minnas.</h2><p>Välj färger, brodyr och uttryck som berättar vem du är. Vi skickar en digital korrektur innan din mössa går till produktion.</p><ul><li><Check size={16} /> Namn, klass, program eller årtal</li><li><Check size={16} /> Svensk brodyr med personlig hjälp</li><li><Check size={16} /> Storleksgaranti på alla mössor</li></ul><Link to="/search?category=personalized"><Button variant="outline">Utforska personlig brodyr <ArrowRight size={16} /></Button></Link></div><div className="custom-visual"><div className="visual-label">Din rad här</div><div className="visual-cap-shape"><span>✦</span></div><div className="visual-ribbon">STUDENT<br /><b>2026</b></div></div></div>
      </section>

      <section className="reassurance-section"><div className="page-frame reassurance-grid"><div><Truck size={21} /><div><strong>Leverans i tid</strong><span>Vi håller koll på din deadline.</span></div></div><div><Ruler size={21} /><div><strong>Rätt storlek</strong><span>En enkel guide gör skillnad.</span></div></div><div><Users size={21} /><div><strong>Personlig service</strong><span>Vi svarar på riktigt.</span></div></div></div></section>

      <ProductModal product={selectedProduct} isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setSelectedProduct(null) }} onAddToCart={addProduct} />
    </div>
  )
}

export default HomePage
