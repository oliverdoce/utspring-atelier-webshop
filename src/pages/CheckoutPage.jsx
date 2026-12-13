import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Elements } from '@stripe/react-stripe-js'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Checkbox } from '@/components/ui/checkbox.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { ShoppingCart, Truck, CreditCard, User, MapPin, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { useAppContext } from '../context/AppContext.jsx'
import { useDelivery } from '../hooks/useDelivery.js'
import StripePaymentForm from '../components/StripePaymentForm.jsx'
import getStripe, { createPaymentIntent, stripeConfigured } from '../services/stripeService.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// Helper function to send order confirmation email
const sendOrderConfirmationEmail = async (orderData) => {
  try {
    const response = await fetch(`${API_URL}/api/send-order-confirmation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ order: orderData })
    })

    const result = await response.json()
    
    if (result.success) {
      console.log('✅ Order confirmation email sent successfully')
    } else {
      console.error('❌ Failed to send order confirmation email:', result.error)
    }
  } catch (error) {
    console.error('❌ Error sending order confirmation email:', error)
    // Don't throw error - email failure shouldn't block the order flow
  }
}

// RESPONSIVE PROGRESS STEPS COMPONENT
const ProgressSteps = ({ currentStep }) => {
  const steps = [
    { number: 1, label: 'Leveransadress', shortLabel: 'Leverans' },
    { number: 2, label: 'Granska beställning', shortLabel: 'Granska' },
    { number: 3, label: 'Betalning', shortLabel: 'Betala' }
  ]

  return (
    <div className="mt-6 mb-8">
      {/* Mobile View - Vertical Steps */}
      <div className="md:hidden space-y-3">
        {steps.map((step) => (
          <div key={step.number} className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
              currentStep >= step.number
                ? 'bg-[#14233b] text-white'
                : 'bg-gray-200 text-gray-600'
            }`}>
              {step.number}
            </div>
            <span className={`text-sm ${
              currentStep >= step.number ? 'text-[#c83b3b] font-medium' : 'text-gray-500'
            }`}>
              {step.label}
            </span>
            {currentStep === step.number && (
              <div className="w-2 h-2 rounded-full bg-[#14233b] ml-auto flex-shrink-0" />
            )}
          </div>
        ))}
      </div>

      {/* Desktop View - Horizontal Steps */}
      <div className="hidden md:flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= step.number
                  ? 'bg-[#14233b] text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {step.number}
              </div>
              <span className={`mt-2 text-sm text-center ${
                currentStep >= step.number ? 'text-[#c83b3b] font-medium' : 'text-gray-500'
              }`}>
                {step.shortLabel}
              </span>
            </div>
            
            {index < steps.length - 1 && (
              <div className={`flex-1 h-1 mx-4 rounded-full ${
                currentStep > step.number ? 'bg-[#14233b]' : 'bg-gray-300'
              }`} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const CheckoutPage = () => {
  const navigate = useNavigate()
  const { cart, auth, orderHistory } = useAppContext()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [stripePromise, setStripePromise] = useState(null)
  const [clientSecret, setClientSecret] = useState('')
  const [showGuestPrompt, setShowGuestPrompt] = useState(false)

  // Form data
  const [shippingAddress, setShippingAddress] = useState({
    name: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    postalCode: '',
    country: 'Sverige'
  })
  
  const [billingAddress, setBillingAddress] = useState({
    name: '',
    street: '',
    city: '',
    postalCode: '',
    country: 'Sverige'
  })
  
  const [useSameAddress, setUseSameAddress] = useState(true)
  const [customerNotes, setCustomerNotes] = useState('')
  const [isProcessingOrder, setIsProcessingOrder] = useState(false) // Track if we're processing an order

  // Initialize Stripe
  useEffect(() => {
    const initStripe = async () => {
      try {
        const stripe = await getStripe()
        setStripePromise(stripe)
      } catch (error) {
        console.error('Error initializing Stripe:', error)
      }
    }
    initStripe()
  }, [])

  // Check if user needs to choose guest/login
  useEffect(() => {
    if (!auth.isAuthenticated && !auth.guestId && !auth.isLoading) {
      setShowGuestPrompt(true)
    } else {
      setShowGuestPrompt(false)
    }
  }, [auth.isAuthenticated, auth.guestId, auth.isLoading])

  // Pre-fill user data if logged in, but allow guest checkout
  useEffect(() => {
    if (auth.isAuthenticated && auth.user?.profile) {
      const profile = auth.user.profile
      setShippingAddress(prev => ({
        ...prev,
        name: profile.name || auth.user.name,
        email: profile.email || auth.user.email,
        phone: profile.phone || '',
        street: profile.address?.street || '',
        city: profile.address?.city || '',
        postalCode: profile.address?.postalCode || '',
        country: profile.address?.country || 'Sverige'
      }))
    }
    // Guest users can still proceed with empty form
  }, [auth.user])

  // Redirect if cart is empty (but not during order processing)
  useEffect(() => {
    if (!cart.isLoading && cart.cartItems && cart.cartItems.length === 0 && !isProcessingOrder) {
      navigate('/cart')
    }
  }, [cart.cartItems, cart.isLoading, navigate, isProcessingOrder])

  // Calculate totals safely
  const subtotal = cart.cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const { 
    shippingCost, 
    isFreeShipping, 
    remainingForFreeShipping, 
    deliverySettings,
    isLoading: deliveryLoading 
  } = useDelivery(subtotal)
  const tax = Math.round(subtotal * 0.25) // 25% VAT
  const total = subtotal + shippingCost

  const handleContinueAsGuest = () => {
    if (auth.continueAsGuest) {
      auth.continueAsGuest()
    }
    setShowGuestPrompt(false)
  }

  const handleShippingSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validate shipping address
    if (!shippingAddress.name || !shippingAddress.email || !shippingAddress.street || 
        !shippingAddress.city || !shippingAddress.postalCode) {
      setError('Vänligen fyll i alla obligatoriska fält')
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(shippingAddress.email)) {
      setError('Vänligen ange en giltig e-postadress')
      return
    }

    // Copy shipping to billing if same address
    if (useSameAddress) {
      setBillingAddress({
        name: shippingAddress.name,
        street: shippingAddress.street,
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode,
        country: shippingAddress.country
      })
    }

    setCurrentStep(2)
  }

  const handlePaymentSetup = async () => {
    setError('')
    setIsLoading(true)

    try {
      // Create order data (supports both authenticated users and guests)
      const orderData = {
        orderId: `order_${Date.now()}`,
        userId: auth.user?.id || auth.guestId || 'guest',
        isGuestOrder: !auth.isAuthenticated,
        guestId: !auth.isAuthenticated ? auth.guestId : null,
        items: cart.cartItems,
        subtotal,
        shipping: shippingCost,
        tax: 0, // Tax included in Swedish prices
        total,
        shippingAddress,
        billingAddress: useSameAddress ? shippingAddress : billingAddress,
        customerEmail: shippingAddress.email,
        customerNotes,
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days
      }

      // Store order data in sessionStorage for Stripe redirect recovery
      console.log('💾 Storing order data in sessionStorage:', orderData)
      sessionStorage.setItem('pendingOrderData', JSON.stringify(orderData))

      // Create payment intent with real Stripe
      const paymentResult = await createPaymentIntent(orderData)
      
      if (paymentResult.success) {
        setClientSecret(paymentResult.clientSecret)
        setCurrentStep(3)
      } else {
        setError(paymentResult.error || 'Kunde inte initiera betalning. Försök igen.')
      }
    } catch (error) {
      console.error('Error preparing payment:', error)
      setError('Ett fel uppstod vid förberedelse av betalning')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePaymentSuccess = async (paymentIntent) => {
    setIsLoading(true)
    setIsProcessingOrder(true) // Prevent redirect to cart
    
    try {
      // Create order in database (supports guest orders)
      const orderData = {
        items: cart.cartItems,
        subtotal,
        shipping: shippingCost,
        tax: 0,
        total,
        shippingAddress,
        billingAddress: useSameAddress ? shippingAddress : billingAddress,
        isGuestOrder: !auth.isAuthenticated,
        guestId: !auth.isAuthenticated ? auth.guestId : null,
        userId: auth.user?.id || auth.guestId || 'guest',
        customerEmail: shippingAddress.email, // ✅ Make sure email is included
        paymentMethod: 'stripe',
        paymentStatus: 'completed',
        paymentIntentId: paymentIntent.id,
        customerNotes,
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
      }

      const result = await orderHistory.placeOrder(orderData)
      
      if (result.success) {
        // Clear cart after successful order
        cart.clearCart()
        
        // Clear sessionStorage since order was created successfully
        sessionStorage.removeItem('pendingOrderData')
        
        // ✅ NEW: Send order confirmation email
        // Get the complete order data with orderId
        const completeOrderData = {
          ...orderData,
          orderId: result.orderId,
          createdAt: new Date().toISOString(),
          orderDate: new Date().toISOString()
        }
        
        // Send email asynchronously (don't wait for it)
        sendOrderConfirmationEmail(completeOrderData)
          .catch(err => console.error('Email sending failed:', err))
        
        // Redirect to confirmation page
        navigate(`/order-confirmation/${result.orderId}`)
      } else {
        setError('Beställningen kunde inte sparas. Kontakta kundservice.')
      }
    } catch (error) {
      console.error('Error saving order:', error)
      setError('Ett fel uppstod vid sparande av beställningen')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePaymentError = (error) => {
    console.error('Payment error:', error)
    setError(error.message || 'Ett fel uppstod vid betalning')
    setIsLoading(false)
  }

  // Simplified Stripe options to avoid configuration errors
  const stripeOptions = {
    clientSecret,
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#14233b',
        colorBackground: '#ffffff',
        colorText: '#30313d',
        colorDanger: '#df1b41',
        fontFamily: 'system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      }
    },
    locale: 'sv'
  }

  if (cart.isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin mr-2" />
          <span>Laddar...</span>
        </div>
      </div>
    )
  }

  // Safe check for cart items
  const cartItems = cart.cartItems || []

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Header - RESPONSIVE */}
      <div className="mb-6 sm:mb-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/cart')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Tillbaka till varukorg
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">Kassa</h1>
        
        {/* Progress Steps - NOW RESPONSIVE */}
        <ProgressSteps currentStep={currentStep} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Guest Prompt */}
          {showGuestPrompt && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Hur vill du fortsätta?</CardTitle>
                <CardDescription>
                  Du kan handla som gäst eller logga in för att spara dina uppgifter
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={handleContinueAsGuest}
                  className="w-full"
                  size="lg"
                >
                  Fortsätt som gäst
                </Button>
                
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">Eller</span>
                  </div>
                </div>
                
                <Button 
                  onClick={() => navigate('/login')}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  Logga in
                </Button>
                
                <p className="text-sm text-gray-500 text-center">
                  Har du inget konto? <a href="/register" className="text-[#c83b3b] hover:underline">Skapa konto</a>
                </p>
              </CardContent>
            </Card>
          )}

          {/* Step 1: Shipping Address */}
          {!showGuestPrompt && currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg sm:text-xl">
                  <MapPin className="w-5 h-5 mr-2 flex-shrink-0" />
                  Leveransadress
                </CardTitle>
                <CardDescription>
                  Ange var du vill att din beställning ska levereras
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleShippingSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Namn *</Label>
                      <Input
                        id="name"
                        value={shippingAddress.name}
                        onChange={(e) => setShippingAddress(prev => ({...prev, name: e.target.value}))}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">E-post *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={shippingAddress.email}
                        onChange={(e) => setShippingAddress(prev => ({...prev, email: e.target.value}))}
                        required
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="phone">Telefon</Label>
                    <Input
                      id="phone"
                      value={shippingAddress.phone}
                      onChange={(e) => setShippingAddress(prev => ({...prev, phone: e.target.value}))}
                      placeholder="+46 70 123 45 67"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="street">Adress *</Label>
                    <Input
                      id="street"
                      value={shippingAddress.street}
                      onChange={(e) => setShippingAddress(prev => ({...prev, street: e.target.value}))}
                      required
                      placeholder="Gatuadress och nummer"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="city">Stad *</Label>
                      <Input
                        id="city"
                        value={shippingAddress.city}
                        onChange={(e) => setShippingAddress(prev => ({...prev, city: e.target.value}))}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="postalCode">Postnummer *</Label>
                      <Input
                        id="postalCode"
                        value={shippingAddress.postalCode}
                        onChange={(e) => setShippingAddress(prev => ({...prev, postalCode: e.target.value}))}
                        required
                        placeholder="123 45"
                      />
                    </div>
                  </div>

                  {/* Customer Notes */}
                  <div>
                    <Label htmlFor="notes">Meddelande till leverantör (valfritt)</Label>
                    <textarea
                      id="notes"
                      className="w-full p-2 border rounded-md text-sm"
                      rows={3}
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="T.ex. leveransinstruktioner..."
                    />
                  </div>

                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <Button type="submit" className="w-full">
                    Fortsätt till granska beställning
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Review Order */}
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg sm:text-xl">
                  <User className="w-5 h-5 mr-2 flex-shrink-0" />
                  Granska din beställning
                </CardTitle>
                <CardDescription>
                  Kontrollera att allt är korrekt innan du går vidare till betalning
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Shipping Address Review */}
                <div>
                  <h3 className="font-semibold mb-2">Leveransadress</h3>
                  <div className="bg-gray-50 p-4 rounded-lg text-sm">
                    <p className="font-medium">{shippingAddress.name}</p>
                    <p>{shippingAddress.street}</p>
                    <p>{shippingAddress.postalCode} {shippingAddress.city}</p>
                    <p>{shippingAddress.country}</p>
                    {shippingAddress.phone && <p>Tel: {shippingAddress.phone}</p>}
                    <p>E-post: {shippingAddress.email}</p>
                  </div>
                </div>

                {/* Order Items Review */}
                <div>
                  <h3 className="font-semibold mb-2">Dina varor</h3>
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div key={item.id} className="flex items-center space-x-3 bg-gray-50 p-3 rounded-lg">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm sm:text-base">{item.name}</p>
                          <p className="text-xs sm:text-sm text-gray-600">{item.quantity}x {item.price} kr</p>
                        </div>
                        <p className="font-medium text-sm sm:text-base">{item.quantity * item.price} kr</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Billing Address */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sameAddress"
                      checked={useSameAddress}
                      onCheckedChange={setUseSameAddress}
                    />
                    <Label htmlFor="sameAddress" className="text-sm">
                      Fakturaadress samma som leveransadress
                    </Label>
                  </div>

                  {!useSameAddress && (
                    <div className="space-y-4 border p-4 rounded-lg">
                      <h3 className="font-semibold">Fakturaadress</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="billingName">Namn *</Label>
                          <Input
                            id="billingName"
                            value={billingAddress.name}
                            onChange={(e) => setBillingAddress(prev => ({...prev, name: e.target.value}))}
                            required={!useSameAddress}
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingStreet">Adress *</Label>
                          <Input
                            id="billingStreet"
                            value={billingAddress.street}
                            onChange={(e) => setBillingAddress(prev => ({...prev, street: e.target.value}))}
                            required={!useSameAddress}
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingCity">Stad *</Label>
                          <Input
                            id="billingCity"
                            value={billingAddress.city}
                            onChange={(e) => setBillingAddress(prev => ({...prev, city: e.target.value}))}
                            required={!useSameAddress}
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingPostalCode">Postnummer *</Label>
                          <Input
                            id="billingPostalCode"
                            value={billingAddress.postalCode}
                            onChange={(e) => setBillingAddress(prev => ({...prev, postalCode: e.target.value}))}
                            required={!useSameAddress}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(1)}
                    className="flex-1"
                  >
                    Tillbaka
                  </Button>
                  <Button 
                    onClick={handlePaymentSetup}
                    disabled={isLoading}
                    className="flex-1"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Förbereder...
                      </>
                    ) : (
                      'Fortsätt till betalning'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Payment */}
          {currentStep === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg sm:text-xl">
                  <CreditCard className="w-5 h-5 mr-2 flex-shrink-0" />
                  Slutför betalning
                </CardTitle>
                <CardDescription>
                  Ange dina kortuppgifter för att slutföra köpet säkert
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stripePromise && clientSecret ? (
                  <Elements stripe={stripePromise} options={stripeOptions}>
                    <StripePaymentForm
                      orderData={{
                        orderId: `order_${Date.now()}`,
                        items: cart.cartItems,
                        subtotal,
                        shipping: shippingCost,
                        isFreeShipping,
                        total,
                        shippingAddress,
                        billingAddress: useSameAddress ? shippingAddress : billingAddress,
                        customerEmail: shippingAddress.email
                      }}
                      onPaymentSuccess={handlePaymentSuccess}
                      onPaymentError={handlePaymentError}
                      isLoading={isLoading}
                    />
                  </Elements>
                ) : (
                  <div className="rounded-lg bg-[#f7f3ec] p-6 text-center">
                    {stripeConfigured ? <><Loader2 className="w-8 h-8 animate-spin mr-2 inline-block" /><span>Förbereder betalning...</span></> : <><h3 className="font-semibold text-[#14233b]">Betalningen behöver konfigureras</h3><p className="mt-2 text-sm text-gray-600">Administratören behöver lägga in Stripe-nyckeln och API-adressen i frontendens .env-fil innan köp kan slutföras.</p></>}
                  </div>
                )}

                {error && (
                  <Alert variant="destructive" className="mt-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="mt-6">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(2)}
                    disabled={isLoading}
                    className="w-full"
                  >
                    Tillbaka till granska beställning
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order Summary Sidebar - RESPONSIVE */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4 sm:top-20">
            <CardHeader>
              <CardTitle className="flex items-center text-lg sm:text-xl">
                <ShoppingCart className="w-5 h-5 mr-2 flex-shrink-0" />
                Din beställning
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Cart Items */}
              <div className="space-y-3">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center space-x-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs sm:text-sm text-gray-500">{item.quantity}x {item.price} kr</p>
                    </div>
                    <p className="text-xs sm:text-sm font-medium">{item.quantity * item.price} kr</p>
                  </div>
                ))}
              </div>

              <Separator />

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Delsumma:</span>
                  <span>{subtotal} kr</span>
                </div>
                <div className="flex justify-between">
                  <span>Frakt:</span>
                  <span>
                    {deliveryLoading ? (
                      'Laddar...'
                    ) : isFreeShipping ? (
                      'Gratis'
                    ) : (
                      `${shippingCost} kr`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Moms (ingår i priset):</span>
                  <span>{tax} kr</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-base sm:text-lg">
                  <span>Totalt:</span>
                  <span>{total} kr</span>
                </div>
              </div>

              {/* Shipping Info */}
              <div className={`p-3 rounded-lg text-sm ${isFreeShipping ? 'bg-green-50' : 'bg-[#f7f3ec]'}`}>
                <div className={`flex items-center ${isFreeShipping ? 'text-green-700' : 'text-[#14233b]'}`}>
                  <Truck className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="font-medium">
                    {deliveryLoading ? (
                      'Laddar leveransinformation...'
                    ) : isFreeShipping ? (
                      'Fri frakt! 🎉'
                    ) : (
                      `Fri frakt över ${deliverySettings.freeShippingThreshold} kr`
                    )}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${isFreeShipping ? 'text-green-600' : 'text-[#c83b3b]'}`}>
                  {!deliveryLoading && !isFreeShipping && remainingForFreeShipping > 0 ? (
                    `Lägg till för ${remainingForFreeShipping} kr till för fri frakt`
                  ) : (
                    'Leverans inom 1-3 arbetsdagar'
                  )}
                </p>
              </div>

              {/* Security Info */}
              <div className="bg-blue-50 p-3 rounded-lg text-sm">
                <div className="flex items-center text-blue-700">
                  <CreditCard className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="font-medium">Säker betalning</span>
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  Krypterad med SSL. Powered by Stripe.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default CheckoutPage
