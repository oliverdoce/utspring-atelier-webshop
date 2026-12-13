import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { 
  Users, 
  ShoppingCart, 
  Package, 
  DollarSign, 
  TrendingUp,
  Settings,
  LogOut,
  BarChart3,
  Star // NEW IMPORT FOR REVIEWS
} from 'lucide-react'
import { useAdminAuth } from '../hooks/useAdminAuth.jsx'
import { getAdminAnalytics } from '../services/adminService.js'
import { useAuth } from '../hooks/useFirebaseAuth.jsx'
import { useNavigate } from 'react-router-dom'
// NEW IMPORT FOR REVIEW SYSTEM
import { getPendingReviews } from '../services/reviewService'

const AdminDashboard = () => {
  const { adminProfile, isLoading } = useAdminAuth()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  // NEW STATE FOR PENDING REVIEWS
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0)

  useEffect(() => {
    loadAnalytics()
    loadPendingReviews() // NEW: Load pending reviews count
  }, [])

  const loadAnalytics = async () => {
    setAnalyticsLoading(true)
    try {
      const result = await getAdminAnalytics()
      if (result.success) {
        setAnalytics(result.data)
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  // NEW FUNCTION TO LOAD PENDING REVIEWS
  const loadPendingReviews = async () => {
    try {
      const result = await getPendingReviews()
      if (result.success) {
        setPendingReviewsCount(result.data.length)
      }
    } catch (error) {
      console.error('Error loading pending reviews:', error)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  if (isLoading || analyticsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar admin-panel...</p>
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
              <div className="w-8 h-8 bg-[#14233b] rounded-full flex items-center justify-center">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Utspring Atelier Admin
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {adminProfile?.name || 'Admin'}
                </p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logga ut
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Välkommen till Admin-panelen
          </h2>
          <p className="text-gray-600">
            Hantera din marketplace från denna centrala kontrollpanel.
          </p>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Totala användare</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics?.totalUsers || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Registrerade kunder
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Totala beställningar</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics?.totalOrders || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Alla beställningar
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Produkter</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics?.totalProducts || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Aktiva produkter
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total omsättning</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics?.totalRevenue ? `${analytics.totalRevenue.toLocaleString()} kr` : '0 kr'}
              </div>
              <p className="text-xs text-muted-foreground">
                Alla tider
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions - UPDATED WITH REVIEWS CARD */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2 text-green-500" />
                Användarhantering
              </CardTitle>
              <CardDescription>
                Hantera kundkonton och användarinformation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full"
                onClick={() => navigate('/admin/users')}
              >
                Hantera användare
              </Button>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShoppingCart className="w-5 h-5 mr-2 text-blue-500" />
                Beställningshantering
              </CardTitle>
              <CardDescription>
                Visa och hantera kundbeställningar och leveransstatus.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full"
                onClick={() => navigate('/admin/orders')}
              >
                Hantera beställningar
              </Button>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2 text-[#c83b3b]" />
                Produkthantering
              </CardTitle>
              <CardDescription>
                Lägg till, redigera och hantera produkter i din marketplace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full"
                onClick={() => navigate('/admin/products')}
              >
                Hantera produkter
              </Button>
            </CardContent>
          </Card>

          {/* NEW REVIEWS CARD */}
          <Card className="cursor-pointer hover:shadow-lg transition-shadow relative">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Star className="w-5 h-5 mr-2 text-yellow-500" />
                Recensionshantering
                {pendingReviewsCount > 0 && (
                  <Badge className="ml-2 bg-[#c83b3b]">
                    {pendingReviewsCount}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Granska och godkänn kundrecensioner.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full"
                onClick={() => navigate('/admin/reviews')}
              >
                Hantera recensioner
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Second Row - Delivery Settings moved here */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2 text-purple-500" />
                Leveransinställningar
              </CardTitle>
              <CardDescription>
                Hantera leveranskostnader och fri frakt-gränser.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full"
                onClick={() => navigate('/admin/delivery-settings')}
              >
                Hantera leverans
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Senaste aktivitet
            </CardTitle>
            <CardDescription>
              Översikt över senaste 30 dagarna
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Nya beställningar</span>
                <Badge variant="secondary">
                  {analytics?.recentOrders || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Genomsnittlig ordervolym</span>
                <Badge variant="secondary">
                  {analytics?.totalOrders > 0 
                    ? Math.round(analytics.totalRevenue / analytics.totalOrders) 
                    : 0} kr
                </Badge>
              </div>
              {/* NEW: Pending reviews indicator */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Väntande recensioner</span>
                <Badge variant={pendingReviewsCount > 0 ? "destructive" : "secondary"}>
                  {pendingReviewsCount}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminDashboard
