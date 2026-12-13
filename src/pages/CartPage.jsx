import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Input } from '@/components/ui/input.jsx'
import { ShoppingCart, Plus, Minus, Trash2, Heart, ArrowLeft, Truck, Shield } from 'lucide-react'
import { useAppContext } from '../context/AppContext.jsx'
import { useDelivery } from '../hooks/useDelivery.js'

const CartPage = () => {
  const { cart, favorites } = useAppContext()
  const { cartItems, cartTotal, updateQuantity, removeFromCart, clearCart } = cart
  const { toggleFavorite, isFavorite } = favorites

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const { 
    shippingCost, 
    isFreeShipping, 
    remainingForFreeShipping, 
    deliverySettings,
    isLoading: deliveryLoading 
  } = useDelivery(subtotal)
  
  const totalWithShipping = subtotal + shippingCost

  const handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId)
    } else {
      updateQuantity(productId, newQuantity)
    }
  }

  // ✅ FIXED: Just toggle favorites, don't remove from cart
  const handleToggleFavorite = (product) => {
    toggleFavorite(product)
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-16">
          <ShoppingCart className="w-24 h-24 text-gray-300 mx-auto mb-6" />
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">Din varukorg är tom</h1>
          <p className="text-base sm:text-lg text-gray-600 mb-8">
            Lägg till en studentmössa eller ett tillbehör för att komma igång!
          </p>
          <Link to="/search">
            <Button size="lg" className="bg-[#14233b] hover:bg-[#c83b3b]">
              Börja handla
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Header - RESPONSIVE */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6 sm:mb-8">
        <Link to="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Fortsätt handla
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Din Varukorg</h1>
          <p className="text-sm sm:text-base text-gray-600">
            {cartItems.length} produkt{cartItems.length !== 1 ? 'er' : ''} i varukorgen
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => (
            <Card key={item.id} className="p-3 sm:p-4">
              <div className="flex gap-3 sm:gap-4">
                {/* Product Image - FIXED SIZE */}
                <div 
                  className="flex-shrink-0"
                  style={{
                    width: '80px',
                    height: '80px'
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>

                {/* Product Details - FIXED TO PREVENT OVERLAP */}
                <div 
                  className="flex-1 min-w-0 flex flex-col"
                  style={{ minWidth: 0 }}
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div className="min-w-0 flex-1">
                      <h3 
                        className="font-semibold text-sm sm:text-base text-gray-900"
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          lineHeight: '1.4',
                          maxHeight: '2.8em'
                        }}
                      >
                        {item.name}
                      </h3>
                      <p 
                        className="text-xs sm:text-sm text-gray-600 mt-1"
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          lineHeight: '1.3',
                          maxHeight: '2.6em'
                        }}
                      >
                        {item.description}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFromCart(item.id)}
                      className="text-[#a52d2d] hover:text-[#8f2727] hover:bg-[#fbefee] flex-shrink-0"
                      style={{ padding: '0.25rem' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Price, Quantity, and Favorite */}
                  <div className="flex flex-col gap-2 mt-auto">
                    {/* Price Row */}
                    <div className="flex items-center gap-2">
                      <span className="text-base sm:text-lg font-bold text-[#c83b3b]">
                        {item.price} kr
                      </span>
                      {item.originalPrice && (
                        <span className="text-xs sm:text-sm text-gray-500 line-through">
                          {item.originalPrice} kr
                        </span>
                      )}
                    </div>

                    {/* Quantity and Favorite Controls */}
                    <div className="flex items-center justify-between gap-2">
                      {/* Quantity Controls */}
                      <div className="flex items-center border rounded-lg bg-gray-50">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          className="px-2 h-8"
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value) || 1)}
                          className="w-10 h-8 text-center border-0 focus:ring-0 px-1"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          className="px-2 h-8"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>

                      {/* Move to Favorites - Icon only on mobile */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleFavorite(item)}
                        className={`${
                          isFavorite(item.id) ? 'text-[#c83b3b]' : 'text-gray-600'
                        } hover:text-[#c83b3b] px-2 h-8`}
                        title={isFavorite(item.id) ? 'Ta bort från favoriter' : 'Lägg till i favoriter'}
                      >
                        <Heart className={`w-4 h-4 ${isFavorite(item.id) ? 'fill-current' : ''}`} />
                      </Button>

                      {/* Item Total */}
                      <div className="text-right min-w-[60px]">
                        <div className="font-bold text-sm sm:text-base">
                          {(item.price * item.quantity)} kr
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}

          {/* Clear Cart */}
          <div className="flex justify-end pt-4">
            <Button
              variant="outline"
              onClick={clearCart}
              className="text-[#a52d2d] hover:text-[#8f2727] hover:bg-[#fbefee]"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Töm varukorg
            </Button>
          </div>
        </div>

        {/* Order Summary Sidebar - RESPONSIVE */}
        <div className="lg:col-span-1">
          <Card className="p-4 sm:p-6 sticky top-20 sm:top-24">
            <CardHeader className="p-0 mb-6">
              <CardTitle className="text-lg sm:text-xl">Ordersammanfattning</CardTitle>
            </CardHeader>
            
            <CardContent className="p-0 space-y-4">
              {/* Subtotal */}
              <div className="flex justify-between text-sm sm:text-base">
                <span>Delsumma</span>
                <span>{cartTotal} kr</span>
              </div>

              {/* Shipping */}
              <div className="flex justify-between text-sm sm:text-base">
                <span>Frakt</span>
                <span>
                  {deliveryLoading ? (
                    <span className="text-gray-400">Laddar...</span>
                  ) : isFreeShipping ? (
                    <span className="text-green-600 font-medium">Gratis</span>
                  ) : (
                    `${shippingCost} kr`
                  )}
                </span>
              </div>

              {/* Free Shipping Progress */}
              {!deliveryLoading && !isFreeShipping && remainingForFreeShipping > 0 && (
                <div className="bg-[#f7f3ec] p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="w-4 h-4 text-[#c83b3b] flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium">
                      Handla för {remainingForFreeShipping} kr till för fri frakt!
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-[#14233b] h-2 rounded-full transition-all"
                      style={{ 
                        width: `${Math.min((subtotal / deliverySettings.freeShippingThreshold) * 100, 100)}%` 
                      }}
                    ></div>
                  </div>
                </div>
              )}

              {/* Free Shipping Achievement */}
              {!deliveryLoading && isFreeShipping && (
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span className="text-xs sm:text-sm font-medium text-green-700">
                      🎉 Du har kvalificerat dig för fri frakt!
                    </span>
                  </div>
                </div>
              )}

              <hr className="border-gray-200" />

              {/* Total */}
              <div className="flex justify-between text-base sm:text-lg font-bold">
                <span>Totalt</span>
                <span>{totalWithShipping} kr</span>
              </div>

              {/* Checkout Button */}
              <Link to="/checkout" className="block">
                <Button className="w-full bg-[#14233b] hover:bg-[#c83b3b] text-white py-2 sm:py-3 text-base">
                  Gå till kassan
                </Button>
              </Link>

              {/* Security Badge */}
              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-gray-600 pt-4">
                <Shield className="w-4 h-4 flex-shrink-0" />
                <span>Säker betalning</span>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Info */}
          <Card className="p-3 sm:p-4 mt-4 sm:mt-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#c83b3b] flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium">Snabb leverans</span>
              </div>
              <p className="text-xs text-gray-600">
                Beställningar före 14:00 skickas samma dag
              </p>
              
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#c83b3b] flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium">30 dagars öppet köp</span>
              </div>
              <p className="text-xs text-gray-600">
                Inte nöjd? Returnera enkelt inom 30 dagar
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default CartPage
