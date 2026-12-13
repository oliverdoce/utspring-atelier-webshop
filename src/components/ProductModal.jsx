import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Star, ShoppingCart, Heart, Plus, Minus } from 'lucide-react'

const ProductModal = ({ product, isOpen, onClose, onAddToCart, onToggleFavorite, isFavorite }) => {
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)

  // Reset quantity when product changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setSelectedImage(0);
    }
  }, [isOpen, product]);

  if (!product) return null

  const handleAddToCart = () => {
    onAddToCart(product, quantity)
    onClose()
  }

  const incrementQuantity = () => setQuantity(prev => prev + 1)
  const decrementQuantity = () => setQuantity(prev => Math.max(1, prev - 1))

  // Use product.image directly, assuming it's a URL from Firebase Storage
  // If you have multiple images per product, product.images should be an array
  const productImages = product.images && product.images.length > 0 ? product.images : [product.image];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-900">
            {product.name}
          </DialogTitle>
          <DialogDescription>
            {product.description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
              <img
                src={productImages[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Display multiple images if available */}
            {productImages.length > 1 && (
              <div className="flex gap-2">
                {productImages.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 ${
                      selectedImage === index ? 'border-[#c83b3b]' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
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

            {/* Description */}
            <p className="text-gray-600 text-lg">{product.description}</p>
            {product.longDescription && (
              <div className="mt-4">
                <h3 className="text-lg font-semibold mb-2">Detaljerad beskrivning</h3>
                <p className="text-gray-700 whitespace-pre-line">{product.longDescription}</p>
              </div>
            )}

            <div className="flex items-center gap-3"><span className="font-semibold">Personalisering:</span><span className="text-sm text-gray-500">Välj brodyr, färg och storlek efter din stil.</span></div>
            {/* Rating */}
            <div className="flex items-center gap-3">
              <div className="flex items-center">
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                <span className="text-sm font-medium ml-1">
                  {product.averageRating ? product.averageRating.toFixed(1) : 0}
                </span>
              </div>
              <span className="text-sm text-gray-500">
                ({product.reviewCount || 0} recensioner)
              </span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-3">
              <span className="text-3xl font-bold text-[#c83b3b]">{product.price} kr</span>
              {product.originalPrice && (
                <span className="text-lg text-gray-500 line-through">{product.originalPrice} kr</span>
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
                className="flex-1 bg-[#14233b] hover:bg-[#c83b3b] text-white py-3"
                disabled={!product.inStock}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                Lägg i kasse - {(product.price * quantity)} kr
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="px-4"
                onClick={() => onToggleFavorite && onToggleFavorite(product)}
              >
                <Heart className={`w-5 h-5 ${isFavorite && isFavorite(product.id) ? 'text-[#c83b3b] fill-red-500' : 'text-gray-500'}`} />
              </Button>
            </div>

            {/* Stock Status */}
            <div className="text-sm">
              {product.inStock ? (
                <span className="text-green-600 font-medium">✓ I lager</span>
              ) : (
                <span className="text-[#a52d2d] font-medium">✗ Slutsåld</span>
              )}
            </div>

            {/* Delivery Cost */}
            {product.deliveryCost !== null && product.deliveryCost !== undefined && (
              <div className="text-sm">
                <span className="font-medium">Frakt: </span>
                <span className="text-gray-600">{product.deliveryCost} kr</span>
              </div>
            )}
          </div>
        </div>

        {/* Product Details Tabs */}
        <div className="mt-8 border-t pt-8">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Material & detaljer</h3>
              <p className="text-gray-600">{product.materials || product.ingredients || 'Vit bomullskrona, marinblått band och förstärkt skärm.'}</p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">Passform</h3>
              <p className="text-gray-600">{product.fit || product.nutrition || 'Storlekar 52–64. Se storleksguiden före beställning.'}</p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">Personalisering</h3>
              <p className="text-gray-600">{product.personalization || product.allergens || 'Välj namn, klass, program eller årtal för personlig brodyr.'}</p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">Leverans</h3>
              <p className="text-gray-600">{product.delivery || product.storage || 'Leverans inom 2–5 vardagar. Digital korrektur vid personlig brodyr.'}</p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">Tillverkning</h3>
              <p className="text-gray-600">{product.origin || 'Designad i Sverige och producerad med fokus på lång användning.'}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ProductModal
