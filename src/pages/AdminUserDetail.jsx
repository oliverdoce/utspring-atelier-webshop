import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { 
  ArrowLeft, 
  Users, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar,
  ShoppingCart,
  Heart,
  Edit
} from 'lucide-react'
import { getUserProfile, getUserOrders } from '../services/firebaseService.js'
import { formatDate } from '../utils/dateFormatter.js'

const AdminUserDetail = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const [user, setUser] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserData()
  }, [id])

  const loadUserData = async () => {
    setLoading(true)
    try {
      // Load user profile
      const userResult = await getUserProfile(id)
      if (userResult.success) {
        setUser(userResult.data)
      }

      // Load user orders
      const ordersResult = await getUserOrders(id, 20)
      if (ordersResult.success) {
        setOrders(ordersResult.data)
      }
    } catch (error) {
      console.error('Error loading user data:', error)
      alert('Fel vid laddning av användardata')
    } finally {
      setLoading(false)
    }
  }

  const getOrderStatusBadge = (status) => {
    const statusConfig = {
      processing: { variant: 'secondary', label: 'Behandlas' },
      shipped: { variant: 'default', label: 'Skickad' },
      delivered: { variant: 'default', label: 'Levererad' },
      cancelled: { variant: 'destructive', label: 'Avbruten' }
    }

    const config = statusConfig[status] || { variant: 'secondary', label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar användardata...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Användare hittades inte</h1>
          <Button onClick={() => navigate('/admin/users')}>
            Tillbaka till användare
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
                onClick={() => navigate('/admin/users')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka till användare
              </Button>
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Användardetaljer
              </h1>
            </div>
            
            <Button 
              variant="outline"
              onClick={() => navigate(`/admin/users/edit/${id}`)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Redigera användare
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* User Profile */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Profil
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-10 h-10 text-gray-500" />
                  </div>
                  <h2 className="text-xl font-semibold">{user.name || 'Namn saknas'}</h2>
                  <Badge variant={user.isAdmin || user.role === 'admin' ? "default" : "secondary"}>
                    {user.isAdmin || user.role === 'admin' ? 'Admin' : 'Användare'}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{user.email}</span>
                  </div>

                  {user.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <span className="text-sm">{user.phone}</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">Registrerad: {formatDate(user.createdAt)}</span>
                  </div>

                  {user.address && (user.address.street || user.address.city) && (
                    <div className="flex items-start space-x-2">
                      <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                      <div className="text-sm">
                        {user.address.street && <div>{user.address.street}</div>}
                        {user.address.city && (
                          <div>
                            {user.address.postalCode} {user.address.city}
                          </div>
                        )}
                        {user.address.country && <div>{user.address.country}</div>}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Statistics */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Statistik</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShoppingCart className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">Totala beställningar</span>
                  </div>
                  <Badge variant="secondary">{user.orderCount || 0}</Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">💰</span>
                    <span className="text-sm">Totalt spenderat</span>
                  </div>
                  <Badge variant="secondary">
                    {user.totalSpent ? `${user.totalSpent.toLocaleString()} kr` : '0 kr'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Heart className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">Favoriter</span>
                  </div>
                  <Badge variant="secondary">
                    {user.favoriteProducts?.length || 0}
                  </Badge>
                </div>

                {user.orderCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Genomsnittlig ordervolym</span>
                    <Badge variant="secondary">
                      {Math.round(user.totalSpent / user.orderCount)} kr
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Orders History */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Beställningshistorik ({orders.length})</CardTitle>
                <CardDescription>
                  Senaste beställningar från denna användare
                </CardDescription>
              </CardHeader>
              <CardContent>
                {orders.length === 0 ? (
                  <div className="text-center py-8">
                    <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Inga beställningar ännu</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div 
                        key={order.id}
                        className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold">
                              #{order.orderId || order.id}
                            </h3>
                            {getOrderStatusBadge(order.deliveryStatus)}
                          </div>
                          <span className="text-sm text-gray-500">
                            {formatDate(order.createdAt)}
                          </span>
                        </div>
                        
                        <div className="text-sm text-gray-600 space-y-1">
                          <p><strong>Totalt:</strong> {order.total} kr</p>
                          <p><strong>Betalning:</strong> {order.paymentStatus}</p>
                          {order.items && (
                            <p><strong>Artiklar:</strong> {order.items.length} st</p>
                          )}
                        </div>

                        <div className="mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/orders/${order.id}`)}
                          >
                            Visa detaljer
                          </Button>
                        </div>
                      </div>
                    ))}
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

export default AdminUserDetail

