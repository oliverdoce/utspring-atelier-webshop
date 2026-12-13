import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { 
  ArrowLeft, 
  ShoppingCart, 
  User, 
  MapPin, 
  CreditCard,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Calendar,
  Mail
} from 'lucide-react'
import { getOrder, updateOrderStatus } from '../services/firebaseService.js'
import { formatDateTime } from '../utils/dateFormatter.js'

const AdminOrderDetail = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    loadOrder()
  }, [id])

  const loadOrder = async () => {
    setLoading(true)
    try {
      const result = await getOrder(id)
      if (result.success) {
        setOrder(result.data)
      } else {
        alert('Fel vid laddning av beställning: ' + result.error)
        navigate('/admin/orders')
      }
    } catch (error) {
      console.error('Error loading order:', error)
      alert('Fel vid laddning av beställning')
      navigate('/admin/orders')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (newStatus) => {
    setUpdating(true)
    try {
      const result = await updateOrderStatus(id, newStatus)
      if (result.success) {
        setOrder(prev => ({ ...prev, deliveryStatus: newStatus }))
        alert('Beställningsstatus uppdaterad')
      } else {
        alert('Fel vid uppdatering av status: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating order status:', error)
      alert('Fel vid uppdatering av status')
    } finally {
      setUpdating(false)
    }
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      processing: { variant: 'secondary', label: 'Behandlas', icon: Package },
      shipped: { variant: 'default', label: 'Skickad', icon: Truck },
      delivered: { variant: 'default', label: 'Levererad', icon: CheckCircle },
      cancelled: { variant: 'destructive', label: 'Avbruten', icon: XCircle }
    }

    const config = statusConfig[status] || { variant: 'secondary', label: status, icon: Package }
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    )
  }



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar beställning...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Beställning hittades inte</h1>
          <Button onClick={() => navigate('/admin/orders')}>
            Tillbaka till beställningar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/admin/orders')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka till beställningar
              </Button>
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Beställning #{order.orderId || order.id}
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {getStatusBadge(order.deliveryStatus)}
              <Select 
                value={order.deliveryStatus} 
                onValueChange={handleUpdateStatus}
                disabled={updating}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="processing">Behandlas</SelectItem>
                  <SelectItem value="shipped">Skickad</SelectItem>
                  <SelectItem value="delivered">Levererad</SelectItem>
                  <SelectItem value="cancelled">Avbruten</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Summary */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle>Beställda artiklar</CardTitle>
                <CardDescription>
                  {order.items?.length || 0} artiklar i denna beställning
                </CardDescription>
              </CardHeader>
              <CardContent>
                {order.items && order.items.length > 0 ? (
                  <div className="space-y-4">
                    {order.items.map((item, index) => (
                      <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold">{item.name}</h3>
                          <p className="text-sm text-gray-600">{item.description}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className="text-sm">Antal: {item.quantity}</span>
                            <span className="text-sm">Pris: {item.price} kr</span>
                            <span className="text-sm font-semibold">
                              Totalt: {(item.price * item.quantity).toFixed(2)} kr
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">Inga artiklar hittades</p>
                )}
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Beställningssammanfattning</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Delsumma:</span>
                    <span>{order.subtotal || 0} kr</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Frakt:</span>
                    <span>{order.shipping || 0} kr</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Moms:</span>
                    <span>{(() => {
                      const subtotal = order.subtotal || 0;
                      const shipping = order.shipping || 0;
                      const totalBeforeVat = subtotal + shipping;
                      const vat = Math.round(totalBeforeVat * 0.12 * 100) / 100; // 12% VAT, rounded to nearest öre
                      return vat;
                    })()} kr</span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Totalt:</span>
                      <span>{order.total} kr</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Details */}
          <div className="space-y-6">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Kundinformation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">{order.customerEmail}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">Beställd: {formatDateTime(order.createdAt)}</span>
                </div>
                {order.customerNotes && (
                  <div>
                    <p className="text-sm font-medium">Kundkommentarer:</p>
                    <p className="text-sm text-gray-600">{order.customerNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Shipping Address */}
            {order.shippingAddress && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="w-5 h-5 mr-2" />
                    Leveransadress
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm space-y-1">
                    {order.shippingAddress.name && <div>{order.shippingAddress.name}</div>}
                    {order.shippingAddress.street && <div>{order.shippingAddress.street}</div>}
                    {order.shippingAddress.city && (
                      <div>
                        {order.shippingAddress.postalCode} {order.shippingAddress.city}
                      </div>
                    )}
                    {order.shippingAddress.country && <div>{order.shippingAddress.country}</div>}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payment Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Betalningsinformation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Betalningsmetod:</span>
                  <Badge variant="secondary">{order.paymentMethod || 'Stripe'}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Betalningsstatus:</span>
                  <Badge variant={order.paymentStatus === 'completed' ? 'default' : 'secondary'}>
                    {order.paymentStatus === 'completed' ? 'Betald' : order.paymentStatus}
                  </Badge>
                </div>
                {order.paymentIntentId && (
                  <div className="text-xs text-gray-500">
                    Payment Id: {order.paymentIntentId}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Delivery Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Truck className="w-5 h-5 mr-2" />
                  Leveransinformation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Status:</span>
                  {getStatusBadge(order.deliveryStatus)}
                </div>
                {order.trackingNumber && (
                  <div className="flex justify-between">
                    <span className="text-sm">Spårningsnummer:</span>
                    <span className="text-sm font-mono">{order.trackingNumber}</span>
                  </div>
                )}
                {order.estimatedDelivery && (
                  <div className="flex justify-between">
                    <span className="text-sm">Beräknad leverans:</span>
                    <span className="text-sm">{formatDateTime(order.estimatedDelivery)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminOrderDetail