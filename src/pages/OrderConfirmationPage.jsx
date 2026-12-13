import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { 
  CheckCircle, 
  Package, 
  Truck, 
  MapPin, 
  CreditCard, 
  Calendar,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Download,
  Share2,
  Phone,
  Mail
} from 'lucide-react'
import { useOrderHistory } from '../hooks/useOrderHistory.js'
import { useAppContext } from '../context/AppContext.jsx'
import { formatDate } from '../utils/dateFormatter.js'

const OrderConfirmationPage = () => {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { auth } = useAppContext() // ✅ Get auth with isLoading state
  const { getOrderById } = useOrderHistory()
  
  const [order, setOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  // ✅ FIX: Wait for auth to be ready before loading order
  useEffect(() => {
    if (orderId && !auth.isLoading) {
      loadOrder()
    }
  }, [orderId, auth.isLoading])

  const loadOrder = async () => {
    setIsLoading(true)
    setError('')

    try {
      console.log('🔍 Loading order:', orderId, 'Auth ready:', !auth.isLoading, 'GuestId:', auth.guestId)
      
      // Simply try to load the order - it should already exist
      const result = await getOrderById(orderId)
      
      if (result.success) {
        console.log('✅ Order found in database')
        setOrder(result.data)
        // Clear any leftover session data
        sessionStorage.removeItem('pendingOrderData')
      } else {
        console.error('❌ Order not found in database:', result.error)
        setError(result.error || 'Beställningen kunde inte hittas')
      }
    } catch (error) {
      console.error('Error loading order:', error)
      setError('Ett fel uppstod vid laddning av beställningen')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'processing':
        return <Package className="w-5 h-5 text-yellow-500" />
      case 'shipped':
        return <Truck className="w-5 h-5 text-blue-500" />
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      default:
        return <Package className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusText = (status) => {
    const statusMap = {
      'processing': 'Behandlas',
      'shipped': 'Skickad',
      'delivered': 'Levererad',
      'cancelled': 'Avbruten'
    }
    return statusMap[status] || 'Okänd status'
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'processing':
        return 'bg-yellow-100 text-yellow-800'
      case 'shipped':
        return 'bg-blue-100 text-blue-800'
      case 'delivered':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-[#f8dedd] text-[#7b2222]'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Beställning #${order.orderId}`,
          text: `Min beställning från Utspring Atelier`,
          url: window.location.href
        })
      } catch (error) {
        console.log('Error sharing:', error)
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      alert('Länk kopierad till urklipp!')
    }
  }

  // ✅ Show loading while auth is initializing OR order is loading
  if (isLoading || auth.isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin mr-2" />
          <span>Laddar beställning...</span>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-16">
            <AlertCircle className="w-16 h-16 mx-auto text-[#c83b3b] mb-4" />
            <h2 className="text-2xl font-bold mb-2">Beställningen kunde inte hittas</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <div className="space-x-4">
              <Button onClick={() => navigate('/account')}>
                Mina beställningar
              </Button>
              <Button variant="outline" onClick={() => navigate('/')}>
                Tillbaka till startsidan
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/account')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Tillbaka till mitt konto
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Orderbekräftelse</h1>
            <p className="text-gray-600">Tack för din beställning!</p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="w-4 h-4 mr-2" />
              Dela
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Download className="w-4 h-4 mr-2" />
              Skriv ut
            </Button>
          </div>
        </div>
      </div>

      {/* Success Message */}
      <Alert className="mb-6 border-green-200 bg-green-50">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          Din beställning har tagits emot och behandlas nu. {/* Du kommer att få en bekräftelse via e-post. */}
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  {getStatusIcon(order.deliveryStatus)}
                  <span className="ml-2">Beställningsstatus</span>
                </span>
                <Badge className={getStatusColor(order.deliveryStatus)}>
                  {getStatusText(order.deliveryStatus)}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Beställningsnummer</p>
                  <p className="font-medium">#{order.orderId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Beställningsdatum</p>
                  <p className="font-medium">{formatDate(order.createdAt)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Betalningsstatus</p>
                  <p className="font-medium capitalize text-green-600">
                    {order.paymentStatus === 'completed' ? 'Betald' : order.paymentStatus}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Beräknad leverans</p>
                  <p className="font-medium">
                    {order.estimatedDelivery ? formatDate(order.estimatedDelivery) : '2-3 arbetsdagar'}
                  </p>
                </div>
              </div>

              {order.trackingNumber && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Truck className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-800">Spårningsnummer</p>
                      <p className="text-blue-600">{order.trackingNumber}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Beställda produkter
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items?.map((item, index) => (
                  <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium">{item.name}</h3>
                      <p className="text-sm text-gray-600">
                        Antal: {item.quantity} × {item.price} kr
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{item.quantity * item.price} kr</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Leveransadress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="font-medium">{order.shippingAddress?.name}</p>
                <p>{order.shippingAddress?.street}</p>
                <p>{order.shippingAddress?.postalCode} {order.shippingAddress?.city}</p>
                <p>{order.shippingAddress?.country || 'Sverige'}</p>
                {order.customerEmail && (
                  <p className="mt-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4 inline mr-1" />
                    {order.customerEmail}
                  </p>
                )}
              </div>
              
              {order.customerNotes && (
                <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
                  <p className="text-sm font-medium text-yellow-800 mb-1">Kundnotering</p>
                  <p className="text-sm text-yellow-700">{order.customerNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="w-5 h-5 mr-2" />
                Betalningsmetod
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="font-medium capitalize">{order.paymentMethod || 'Stripe'}</p>
                {order.paymentIntentId && (
                  <p className="text-sm text-gray-600 mt-1">
                    Transaktions-ID: {order.paymentIntentId}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Ordersammanfattning</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Delsumma</span>
                <span className="font-medium">{order.subtotal} kr</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Frakt</span>
                <span className="font-medium">{order.shipping} kr</span>
              </div>
              {order.tax > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Moms</span>
                  <span className="font-medium">{order.tax} kr</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between">
                <span className="font-bold">Totalt</span>
                <span className="font-bold text-lg">{order.total} kr</span>
              </div>
            </CardContent>
          </Card>

          {/* Customer Support */}
          <Card>
            <CardHeader>
              <CardTitle>Behöver du hjälp?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-gray-600">
                Kontakta vår kundservice om du har några frågor om din beställning.
              </p>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Mail className="w-4 h-4 mr-2" />
                  hej@utspringatelier.se
                </Button>
                {/*<Button variant="outline" className="w-full justify-start" size="sm">
                  <Phone className="w-4 h-4 mr-2" />
                  +46 123 456 789
                </Button>*/}
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card>
            <CardHeader>
              <CardTitle>Nästa steg</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm">
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center mr-2 mt-0.5">
                    1
                  </span>
                  <span>Du får en orderbekräftelse via e-post</span>
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mr-2 mt-0.5">
                    2
                  </span>
                  <span>Vi packar och skickar din beställning</span>
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mr-2 mt-0.5">
                    3
                  </span>
                  <span>Du får ett spårningsnummer när paketet är på väg</span>
                </li>
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default OrderConfirmationPage
