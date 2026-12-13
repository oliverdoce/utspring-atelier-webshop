import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { ArrowRight, Grid2X2, Heart, List, Search, SlidersHorizontal, Star, X } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Checkbox } from '@/components/ui/checkbox.jsx'
import { useAppContext } from '../context/AppContext.jsx'
import { db } from '../config/firebase.js'

import { catalog as fallbackProducts, categoryOptions } from '../data/catalog.js'
const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [allProducts, setAllProducts] = useState(fallbackProducts)
  const [filteredProducts, setFilteredProducts] = useState(fallbackProducts)
  const [selectedCategories, setSelectedCategories] = useState(searchParams.get('category') ? [searchParams.get('category')] : [])
  const [sortBy, setSortBy] = useState('featured')
  const [priceMax, setPriceMax] = useState(2500)
  const [viewMode, setViewMode] = useState('grid')
  const [showFilters, setShowFilters] = useState(false)
  const { cart, favorites } = useAppContext()
  const { addToCart } = cart
  const { toggleFavorite, isFavorite } = favorites

  useEffect(() => {
    const productsQuery = query(collection(db, 'products'), where('isActive', '==', true), orderBy('createdAt', 'desc'))
    return onSnapshot(productsQuery, (snapshot) => {
      const liveProducts = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      setAllProducts(liveProducts.length ? liveProducts : fallbackProducts)
    }, () => setAllProducts(fallbackProducts))
  }, [])

  useEffect(() => {
    let next = [...allProducts]
    const normalized = searchQuery.trim().toLowerCase()
    if (normalized) next = next.filter((product) => `${product.name} ${product.description || ''} ${(product.tags || []).join(' ')}`.toLowerCase().includes(normalized))
    if (selectedCategories.length) next = next.filter((product) => selectedCategories.includes(product.category))
    next = next.filter((product) => Number(product.price || 0) <= priceMax)
    if (sortBy === 'price-low') next.sort((a, b) => a.price - b.price)
    if (sortBy === 'price-high') next.sort((a, b) => b.price - a.price)
    if (sortBy === 'name') next.sort((a, b) => a.name.localeCompare(b.name))
    setFilteredProducts(next)
  }, [allProducts, searchQuery, selectedCategories, priceMax, sortBy])

  const submitSearch = (event) => {
    event.preventDefault()
    const params = {}
    if (searchQuery.trim()) params.q = searchQuery.trim()
    if (selectedCategories.length) params.category = selectedCategories[0]
    setSearchParams(params)
  }
  const toggleCategory = (id, checked) => setSelectedCategories((current) => checked ? [...new Set([...current, id])] : current.filter((item) => item !== id))
  const clearFilters = () => { setSearchQuery(''); setSelectedCategories([]); setPriceMax(2500); setSortBy('featured'); setSearchParams({}) }

  return (
    <div className="page-frame search-page">
      <div className="search-page-header"><div><span className="eyebrow">Kollektionen</span><h1>{searchQuery ? `Resultat för “${searchQuery}”` : 'Hitta din studentmössa'}</h1><p>Välj en grund och gör den personlig i nästa steg.</p></div><div className="search-count">{filteredProducts.length} produkter</div></div>
      <form onSubmit={submitSearch} className="collection-search"><Search size={18} /><Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Sök mössa, skola, program…" /><Button type="submit">Sök <ArrowRight size={16} /></Button></form>
      <div className="collection-toolbar"><Button variant="outline" className="mobile-filter-button" onClick={() => setShowFilters(true)}><SlidersHorizontal size={16} /> Filter</Button><div className="view-toggle"><Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('grid')} aria-label="Rutnät"><Grid2X2 size={16} /></Button><Button variant={viewMode === 'list' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('list')} aria-label="Lista"><List size={16} /></Button></div><Select value={sortBy} onValueChange={setSortBy}><SelectTrigger className="sort-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="featured">Utvalda först</SelectItem><SelectItem value="price-low">Pris: lägst först</SelectItem><SelectItem value="price-high">Pris: högst först</SelectItem><SelectItem value="name">Namn A–Ö</SelectItem></SelectContent></Select></div>
      <div className="collection-layout">
        <aside className={`collection-filters ${showFilters ? 'is-open' : ''}`}><div className="filter-header"><h2>Filter</h2><button type="button" onClick={() => setShowFilters(false)} className="filter-close"><X size={18} /></button></div><button type="button" className="clear-filter" onClick={clearFilters}>Rensa allt</button><div className="filter-group"><h3>Kategori</h3>{categoryOptions.map((category) => <label key={category.id} className="filter-option"><Checkbox checked={selectedCategories.includes(category.id)} onCheckedChange={(checked) => toggleCategory(category.id, checked)} /> <span>{category.label}</span><small>{allProducts.filter((product) => product.category === category.id).length}</small></label>)}</div><div className="filter-group"><h3>Pris upp till</h3><div className="price-value">{priceMax} kr</div><input type="range" min="500" max="2500" step="50" value={priceMax} onChange={(event) => setPriceMax(Number(event.target.value))} /></div></aside>
        {showFilters && <button type="button" className="filter-overlay" onClick={() => setShowFilters(false)} aria-label="Stäng filter" />}
        <section className={`collection-results ${viewMode === 'list' ? 'list-view' : ''}`}>{filteredProducts.length ? filteredProducts.map((product) => <article className="collection-card" key={product.id}><div className="collection-image"><img src={product.image} alt={product.name} /><Badge>{product.badge || 'Utspring 2026'}</Badge><button type="button" className={`favorite-button ${isFavorite(product.id) ? 'is-favorite' : ''}`} onClick={() => toggleFavorite(product)} aria-label="Spara favorit"><Heart size={17} fill={isFavorite(product.id) ? 'currentColor' : 'none'} /></button></div><div className="collection-card-body"><div className="cap-card-meta"><span>{categoryOptions.find((category) => category.id === product.category)?.label || 'Kollektion'}</span><span className="rating"><Star size={13} fill="currentColor" /> {product.rating || 4.9}</span></div><h2>{product.name}</h2><p>{product.description}</p><div className="collection-card-footer"><strong>{product.price} kr</strong><Button onClick={() => addToCart(product, 1)}>Lägg i kasse <ArrowRight size={15} /></Button></div><Link className="product-link" to={`/product/${product.id}`}>Se detaljer <ArrowRight size={14} /></Link></div></article>) : <div className="empty-results"><Search size={28} /><h2>Vi hittar ingen sådan mössa</h2><p>Testa en annan sökning eller rensa dina filter.</p><Button onClick={clearFilters}>Visa hela kollektionen</Button></div>}</section>
      </div>
    </div>
  )
}

export default SearchPage
