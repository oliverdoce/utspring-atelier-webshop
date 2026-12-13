import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { 
  Search, 
  ArrowLeft,
  ShoppingCart,
  Eye,
  Package,
  Truck,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getAllOrders, updateOrderStatus } from '../services/firebaseService.js'
import { formatDate } from '../utils/dateFormatter.js'

const AdminOrders = () => {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filteredOrders, setFilteredOrders] = useState([])

  useEffect(() => {
    loadOrders()
  }, [])

  useEffect(() => {
    // Filter orders based on search query and status
    let filtered = orders

    if (searchQuery.trim() !== '') {
      filtered = filtered.filter(order =>
        order.orderId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerEmail?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.deliveryStatus === statusFilter)
    }

    setFilteredOrders(filtered)
  }, [searchQuery, statusFilter, orders])

  const loadOrders = async () => {
    setLoading(true)
    try {
      const result = await getAllOrders(200) // Load more orders for admin
      if (result.success) {
        setOrders(result.data)
      }
    } catch (error) {
      console.error('Error loading orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const result = await updateOrderStatus(orderId, newStatus)
      if (result.success) {
        setOrders(orders.map(order => 
          order.id === orderId ? { ...order, deliveryStatus: newStatus } : order
        ))
        alert('Beställningsstatus uppdaterad')
      } else {
        alert('Fel vid uppdatering av status: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating order status:', error)
      alert('Fel vid uppdatering av status')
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
          <p className="mt-4 text-gray-600">Laddar beställningar...</p>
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
                onClick={() => navigate('/admin')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka
              </Button>
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Beställningshantering
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Sök och filtrera</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Sök efter beställnings-ID eller e-post..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrera efter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alla statusar</SelectItem>
                  <SelectItem value="processing">Behandlas</SelectItem>
                  <SelectItem value="shipped">Skickad</SelectItem>
                  <SelectItem value="delivered">Levererad</SelectItem>
                  <SelectItem value="cancelled">Avbruten</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Orders List */}
        <Card>
          <CardHeader>
            <CardTitle>Beställningar ({filteredOrders.length})</CardTitle>
            <CardDescription>
              Hantera alla beställningar i din marketplace
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredOrders.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {searchQuery || statusFilter !== 'all' ? 'Inga beställningar hittades' : 'Inga beställningar ännu'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div 
                    key={order.id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-4">
                          <h3 className="font-semibold text-lg">
                            #{order.orderId || order.id}
                          </h3>
                          {getStatusBadge(order.deliveryStatus)}
                        </div>
                        
                        <div className="text-sm text-gray-600 space-y-1">
                          <p><strong>Kund:</strong> {order.customerEmail}</p>
                          <p><strong>Datum:</strong> {formatDate(order.createdAt)}</p>
                          <p><strong>Totalt:</strong> {order.total} kr</p>
                          <p><strong>Betalning:</strong> {order.paymentStatus}</p>
                          {order.items && (
                            <p><strong>Artiklar:</strong> {order.items.length} st</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Select 
                          value={order.deliveryStatus} 
                          onValueChange={(newStatus) => handleUpdateOrderStatus(order.id, newStatus)}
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
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/admin/orders/${order.id}`)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Visa detaljer
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminOrders

