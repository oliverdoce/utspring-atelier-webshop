import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { ShoppingCart, Star, Heart, Plus, Minus, ArrowLeft, Truck, Shield, RotateCcw } from 'lucide-react'
import { useAppContext } from '../context/AppContext.jsx'
import { getProduct } from '../services/adminService.js'
// NEW IMPORTS FOR REVIEW SYSTEM
import ReviewSummary from '../components/ReviewSummary'
import ReviewList from '../components/ReviewList'
import ReviewForm from '../components/ReviewForm'
import { canUserReview } from '../services/reviewService'

import { fallbackProducts } from '../data/catalog.js'
const ProductPage = () => {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  
  // NEW STATE FOR REVIEW SYSTEM
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [canReview, setCanReview] = useState({ canReview: false, reason: '' })
  const [reviewRefresh, setReviewRefresh] = useState(0)

  // FIXED: Access user from auth object
  const { cart, favorites, auth } = useAppContext()
  const { addToCart } = cart
  const { toggleFavorite, isFavorite } = favorites
  const { user, isAuthenticated } = auth // Get user from auth

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      try {
        const result = await getProduct(id)
        if (result.success) {
          setProduct(result.data)
        } else {
          console.error('Failed to fetch product for ProductPage:', result.error)
          setProduct(fallbackProducts[id] || null)
        }
      } catch (error) {
        console.error('Error fetching product for ProductPage:', error)
        setProduct(fallbackProducts[id] || null)
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchProduct()
    }
  }, [id])

  // NEW EFFECT TO CHECK IF USER CAN REVIEW
  useEffect(() => {
    const checkCanReview = async () => {
      // FIXED: Check isAuthenticated and user exists and not anonymous
      if (isAuthenticated && user && !user.isAnonymous) {
        const result = await canUserReview(product.id)
        setCanReview(result)
      }
    }
    
    if (product) {
      checkCanReview()
    }
  }, [isAuthenticated, user, product])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar produkt...</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Produkten hittades inte</h1>
          <Link to="/">
            <Button>Tillbaka till startsidan</Button>
          </Link>
        </div>
      </div>
    )
  }

  const handleAddToCart = () => {
    addToCart(product, quantity)
  }

  const handleToggleFavorite = () => {
    toggleFavorite(product)
  }

  const incrementQuantity = () => setQuantity(prev => prev + 1)
  const decrementQuantity = () => setQuantity(prev => Math.max(1, prev - 1))

  const productImages = product.images && product.images.length > 0 ? product.images : [product.image];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Back Button */}
      <div className="mb-6">
        <Link to="/">
          <Button variant="ghost">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Tillbaka till kollektionen
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-12">
        {/* Product Image */}
        <div className="space-y-4">
          <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {productImages.map((image, index) => (
              <div key={index} className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-transparent hover:border-[#c83b3b] cursor-pointer">
                <img
                  src={image}
                  alt={`${product.name} ${index}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          {/* Badges */}
          <div className="flex gap-2">
            {product.isNew && (
              <Badge className="bg-green-500 text-white">Nyhet</Badge>
            )}
            {product.isPopular && (
              <Badge className="bg-blue-500 text-white">Populär</Badge>
            )}
            {product.isBestSeller && (
              <Badge className="bg-purple-500 text-white">Bästsäljare</Badge>
            )}
          </div>

          {/* Title */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <p className="text-lg text-gray-600">{product.description}</p>
          </div>

          {/* Rating - UPDATED TO USE REAL REVIEW DATA */}
          <div className="flex items-center gap-4">
            <div className="flex items-center">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`w-5 h-5 ${
                    i < Math.floor(product.averageRating || product.rating || 0) 
                      ? 'text-yellow-400 fill-yellow-400' 
                      : 'text-gray-300'
                  }`}
                />
              ))}
              <span className="font-semibold ml-2">
                {product.averageRating ? product.averageRating.toFixed(1) : 0}
              </span>
            </div>
            <span className="text-gray-500">
              ({product.reviewCount || 0} recensioner)
            </span>
          </div>

          <div className="flex items-center gap-3"><span className="font-semibold">Personalisering:</span><span className="text-gray-500">Välj storlek, färg och brodyr efter din stil.</span></div>
          {/* Price */}
          <div className="flex items-center gap-3">
            <span className="text-4xl font-bold text-[#c83b3b]">{product.price} kr</span>
            {product.originalPrice && (
              <span className="text-xl text-gray-500 line-through">{product.originalPrice} kr</span>
            )}
            {product.originalPrice && (
              <Badge variant="destructive" className="bg-[#c83b3b]">
                Spara {product.originalPrice - product.price} kr
              </Badge>
            )}
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center gap-4">
            <span className="font-semibold">Antal:</span>
            <div className="flex items-center border rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={decrementQuantity}
                disabled={quantity <= 1}
                className="px-3"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="px-4 py-2 font-semibold">{quantity}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={incrementQuantity}
                className="px-3"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleAddToCart}
              className="flex-1 bg-[#14233b] hover:bg-[#c83b3b] text-white py-3 text-lg"
              disabled={!product.inStock}
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Lägg i kasse - {(product.price * quantity)} kr
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              onClick={handleToggleFavorite}
            >
              <Heart className={`w-5 h-5 ${isFavorite(product.id) ? 'fill-current text-[#c83b3b]' : ''}`} />
            </Button>
          </div>

          {/* Stock Status */}
          <div className="text-sm">
            {product.inStock ? (
              <span className="text-green-600 font-medium">✓ I lager - Skickas inom 2–5 vardagar</span>
            ) : (
              <span className="text-[#a52d2d] font-medium">✗ Slutsåld</span>
            )}
          </div>

          {/* Delivery Cost */}
          {product.deliveryCost !== null && product.deliveryCost !== undefined && (
            <div className="text-sm mt-2">
              <span className="font-medium">Frakt: </span>
              <span className="text-gray-600">{product.deliveryCost} kr</span>
            </div>
          )}

          {/* Features */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t">
            <div className="text-center">
              <Truck className="w-6 h-6 text-[#c83b3b] mx-auto mb-2" />
              <p className="text-sm font-medium">Snabb leverans</p>
              <p className="text-xs text-gray-600">1-3 dagar</p>
            </div>
            <div className="text-center">
              <Shield className="w-6 h-6 text-[#c83b3b] mx-auto mb-2" />
              <p className="text-sm font-medium">Säker betalning</p>
              <p className="text-xs text-gray-600">SSL-krypterad</p>
            </div>
            <div className="text-center">
              <RotateCcw className="w-6 h-6 text-[#c83b3b] mx-auto mb-2" />
              <p className="text-sm font-medium">30 dagars retur</p>
              <p className="text-xs text-gray-600">Öppet köp</p>
            </div>
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Product Description */}
        <Card>
          <CardHeader>
            <CardTitle>Produktbeskrivning</CardTitle>
          </CardHeader>
          <CardContent>
            {product.longDescription ? (
              <p className="text-lg leading-relaxed mb-4 whitespace-pre-line">{product.longDescription}</p>
            ) : (
              <p className="text-lg leading-relaxed mb-4">{product.description}</p>
            )}
          </CardContent>
        </Card>

        {/* Product Details */}
        <Card>
          <CardHeader>
            <CardTitle>Produktinformation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Material & detaljer</h4>
              <p className="text-gray-600 text-sm">{product.materials || product.ingredients}</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Passform</h4>
              <p className="text-gray-600 text-sm">{product.fit || product.nutrition}</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Personalisering</h4>
              <p className="text-gray-600 text-sm">{product.personalization || product.allergens}</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Leverans</h4>
              <p className="text-gray-600 text-sm">{product.delivery || product.storage}</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Tillverkning</h4>
              <p className="text-gray-600 text-sm">{product.origin}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ==================== UPDATED REVIEWS SECTION ==================== */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Kundrecensioner</CardTitle>
            {/* FIXED: Check isAuthenticated and user exists and not anonymous */}
            {isAuthenticated && user && !user.isAnonymous && canReview.canReview && !showReviewForm && (
              <Button onClick={() => setShowReviewForm(true)}>
                Skriv en recension
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Review Summary */}
          <ReviewSummary productId={product.id} key={reviewRefresh} />
          
          {/* Review Form (if user can review) */}
          {showReviewForm && (
            <div className="mt-6">
              <ReviewForm
                productId={product.id}
                onSuccess={(message) => {
                  alert(message)
                  setShowReviewForm(false)
                  setReviewRefresh(prev => prev + 1) // Refresh reviews
                }}
                onCancel={() => setShowReviewForm(false)}
              />
            </div>
          )}
          
          {/* Show message if user can't review */}
          {/* FIXED: Check isAuthenticated and user exists and not anonymous */}
          {isAuthenticated && user && !user.isAnonymous && !canReview.canReview && !showReviewForm && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg text-center text-gray-600">
              {canReview.reason}
            </div>
          )}
          
          {/* Show login prompt if not logged in or anonymous */}
          {/* FIXED: Check if NOT authenticated OR user is anonymous */}
          {(!isAuthenticated || !user || user.isAnonymous) && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-gray-600 mb-2">
                Logga in för att lämna en recension
              </p>
              <Link to="/login">
                <Button variant="outline">
                  Logga in
                </Button>
              </Link>
            </div>
          )}
          
          {/* Review List */}
          <div className="mt-6">
            <ReviewList productId={product.id} key={reviewRefresh} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductPage
