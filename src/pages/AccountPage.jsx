import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { 
  User, 
  Package, 
  Heart, 
  Settings, 
  LogOut, 
  Edit, 
  Save, 
  X, 
  Eye,
  Truck,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  ShoppingBag,
  Calendar,
  CreditCard,
  Key,
  Trash2,
  Shield
} from 'lucide-react'
import { useAuth } from '../hooks/useFirebaseAuth.jsx'
import { useOrderHistory } from '../hooks/useOrderHistory.js'
import { useAppContext } from '../context/AppContext.jsx'
import { updateUserProfile } from '../services/firebaseService.js'

const AccountPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, logout, changePassword, deleteAccount, updateUser } = useAuth()
  const { orders, isLoading: ordersLoading, getAnalytics, formatOrder } = useOrderHistory()
  const { favorites } = useAppContext()
  
  // Get active tab from URL or default to 'profile'
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'profile')
  
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [analytics, setAnalytics] = useState(null)
  
  // Password change state
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  
  // Delete account state
  const [showDeleteForm, setShowDeleteForm] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteMessage, setDeleteMessage] = useState('')
  
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    address: {
      street: '',
      city: '',
      postalCode: '',
      country: 'Sverige'
    }
  })

  // Update active tab when URL parameter changes
  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  // Load user data on mount
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || user.displayName || '',
        email: user.email || '',
        phone: user.profile?.phone || '',
        address: {
          street: user.profile?.address?.street || '',
          city: user.profile?.address?.city || '',
          postalCode: user.profile?.address?.postalCode || '',
          country: user.profile?.address?.country || 'Sverige'
        }
      })
      
      // Load analytics
      loadAnalytics()
    }
  }, [user])

  const loadAnalytics = async () => {
    try {
      const result = await getAnalytics(90) // Last 90 days
      if (result.success) {
        setAnalytics(result.data)
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
    }
  }

  const handleSaveProfile = async () => {
    setIsLoading(true)
    setMessage('')

    try {
      // Update user profile in Firebase
      const result = await updateUserProfile(user.id, {
        name: profileData.name,
        phone: profileData.phone,
        address: profileData.address
      })

      if (result.success) {
        // Update local auth state
        await updateUser({
          name: profileData.name,
          profile: {
            ...user.profile,
            phone: profileData.phone,
            address: profileData.address
          }
        })

        setMessage('Profil uppdaterad!')
        setIsEditing(false)
      } else {
        throw new Error(result.error || 'Failed to update profile')
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      setMessage('Fel vid uppdatering av profil')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/')
    } catch (error) {
      console.error('Error logging out:', error)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordLoading(true)
    setPasswordMessage('')

    // Validate passwords
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage('Nya lösenord matchar inte')
      setPasswordLoading(false)
      return
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordMessage('Nytt lösenord måste vara minst 6 tecken')
      setPasswordLoading(false)
      return
    }

    try {
      const result = await changePassword(passwordData.currentPassword, passwordData.newPassword)
      
      if (result.success) {
        setPasswordMessage('Lösenordet har ändrats!')
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
        setShowPasswordForm(false)
      } else {
        setPasswordMessage(result.error)
      }
    } catch (error) {
      console.error('Error changing password:', error)
      setPasswordMessage('Ett fel uppstod vid ändring av lösenord')
    } finally {
      setPasswordLoading(false)
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    setDeleteLoading(true)
    setDeleteMessage('')

    try {
      // Pass password only for non-Google users
      const isGoogleUser = user.isGoogleUser || user.profile?.isGoogleUser
      const result = await deleteAccount(isGoogleUser ? null : deletePassword)
      
      if (result.success) {
        setDeleteMessage('Kontot har raderats. Du kommer att omdirigeras...')
        setTimeout(() => {
          navigate('/')
        }, 2000)
      } else {
        setDeleteMessage(result.error)
      }
    } catch (error) {
      console.error('Error deleting account:', error)
      setDeleteMessage('Ett fel uppstod vid radering av konto')
    } finally {
      setDeleteLoading(false)
    }
  }

  // Format last login date
  const formatLastLogin = (timestamp) => {
    if (!timestamp) return 'Aldrig'
    
    try {
      let date
      
      // Handle different timestamp formats
      if (timestamp && typeof timestamp === 'object') {
        if (timestamp.toDate && typeof timestamp.toDate === 'function') {
          // Firestore Timestamp object
          date = timestamp.toDate()
        } else if (timestamp.seconds && typeof timestamp.seconds === 'number') {
          // Firestore timestamp with seconds property
          date = new Date(timestamp.seconds * 1000)
        } else if (timestamp.nanoseconds !== undefined) {
          // Firestore timestamp with nanoseconds
          const seconds = timestamp.seconds || 0
          date = new Date(seconds * 1000)
        } else if (timestamp instanceof Date) {
          // Already a Date object
          date = timestamp
        } else {
          // Try to parse as object with _seconds property
          const seconds = timestamp._seconds || timestamp.seconds
          if (seconds) {
            date = new Date(seconds * 1000)
          } else {
            date = new Date(timestamp)
          }
        }
      } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
        date = new Date(timestamp)
      } else {
        return 'Ogiltigt datum'
      }
      
      // Check if date is valid
      if (!date || isNaN(date.getTime())) {
        return 'Ogiltigt datum'
      }
      
      // Format the date
      return new Intl.DateTimeFormat('sv-SE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date)
    } catch (error) {
      console.error('Error formatting last login:', error)
      return 'Ogiltigt datum'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'processing':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'shipped':
        return <Truck className="w-4 h-4 text-blue-500" />
      case 'delivered':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'cancelled':
        return <X className="w-4 h-4 text-[#c83b3b]" />
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />
    }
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

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-600 mb-4">Du måste vara inloggad för att se ditt konto</p>
            <Button onClick={() => navigate('/login')}>
              Logga in
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Mitt Konto</h1>
        <p className="text-gray-600">Hantera din profil och dina beställningar</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="profile" className="flex items-center space-x-2">
            <User className="w-4 h-4" />
            <span>Profil</span>
          </TabsTrigger>
          <TabsTrigger value="orders" className="flex items-center space-x-2">
            <Package className="w-4 h-4" />
            <span>Beställningar</span>
          </TabsTrigger>
          <TabsTrigger value="favorites" className="flex items-center space-x-2">
            <Heart className="w-4 h-4" />
            <span>Favoriter</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center space-x-2">
            <Shield className="w-4 h-4" />
            <span>Säkerhet</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center space-x-2">
            <ShoppingBag className="w-4 h-4" />
            <span>Statistik</span>
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      Profilinformation
                    </span>
                    {!isEditing ? (
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                        <Edit className="w-4 h-4 mr-2" />
                        Redigera
                      </Button>
                    ) : (
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                          <X className="w-4 h-4" />
                        </Button>
                        <Button size="sm" onClick={handleSaveProfile} disabled={isLoading}>
                          {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Namn</Label>
                      <Input
                        id="name"
                        value={profileData.name}
                        onChange={(e) => setProfileData(prev => ({...prev, name: e.target.value}))}
                        disabled={!isEditing}
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">E-post</Label>
                      <Input
                        id="email"
                        value={profileData.email}
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="phone">Telefon</Label>
                    <Input
                      id="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData(prev => ({...prev, phone: e.target.value}))}
                      disabled={!isEditing}
                      placeholder="+46 70 123 45 67"
                    />
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-4">
                    <h4 className="font-medium">Adress</h4>
                    <div>
                      <Label htmlFor="street">Gatuadress</Label>
                      <Input
                        id="street"
                        value={profileData.address.street}
                        onChange={(e) => setProfileData(prev => ({
                          ...prev, 
                          address: {...prev.address, street: e.target.value}
                        }))}
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">Stad</Label>
                        <Input
                          id="city"
                          value={profileData.address.city}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev, 
                            address: {...prev.address, city: e.target.value}
                          }))}
                          disabled={!isEditing}
                        />
                      </div>
                      <div>
                        <Label htmlFor="postalCode">Postnummer</Label>
                        <Input
                          id="postalCode"
                          value={profileData.address.postalCode}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev, 
                            address: {...prev.address, postalCode: e.target.value}
                          }))}
                          disabled={!isEditing}
                        />
                      </div>
                    </div>
                  </div>

                  {message && (
                    <Alert>
                      <AlertDescription>{message}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    Kontoinställningar
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <p><strong>Medlem sedan:</strong></p>
                    <p>{formatLastLogin(user.profile?.createdAt)}</p>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    <p><strong>Senast inloggad:</strong></p>
                    <p>{formatLastLogin(user.profile?.previousLogin || user.profile?.lastLogin)}</p>
                  </div>

                  <Separator />

                  <Button 
                    variant="destructive" 
                    className="w-full"
                    onClick={handleLogout}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logga ut
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Mina Beställningar
              </CardTitle>
              <CardDescription>
                Här ser du alla dina beställningar och deras status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin mr-2" />
                  <span>Laddar beställningar...</span>
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-600 mb-4">Du har inga beställningar än</p>
                  <Button onClick={() => navigate('/')}>
                    Börja handla
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const formattedOrder = formatOrder(order)
                    return (
                      <div key={order.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div>
                              <p className="font-medium">Beställning #{order.orderId}</p>
                              <p className="text-sm text-gray-600">
                                {formattedOrder.formattedDate}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge className={getStatusColor(order.deliveryStatus)}>
                              <div className="flex items-center space-x-1">
                                {getStatusIcon(order.deliveryStatus)}
                                <span>{formattedOrder.statusText}</span>
                              </div>
                            </Badge>
                            <p className="font-medium">{formattedOrder.formattedTotal}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600">Antal produkter:</p>
                            <p className="font-medium">{formattedOrder.itemCount} st</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Betalningsmetod:</p>
                            <p className="font-medium capitalize">{order.paymentMethod || 'Stripe'}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Leveransadress:</p>
                            <p className="font-medium">
                              {order.shippingAddress?.city || 'N/A'}
                            </p>
                          </div>
                        </div>

                        {order.trackingNumber && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm text-blue-800">
                              <strong>Spårningsnummer:</strong> {order.trackingNumber}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex justify-end">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => navigate(`/order-confirmation/${order.id}`)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Visa detaljer
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Favorites Tab */}
        <TabsContent value="favorites">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Heart className="w-5 h-5 mr-2" />
                Mina Favoriter
              </CardTitle>
              <CardDescription>
                Produkter du har markerat som favoriter
              </CardDescription>
            </CardHeader>
            <CardContent>
              {favorites.favorites.length === 0 ? (
                <div className="text-center py-8">
                  <Heart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-600 mb-4">Du har inga favoriter än</p>
                  <Button onClick={() => navigate('/')}>
                    Utforska produkter
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favorites.favorites.map((product) => (
                    <div key={product.id} className="border rounded-lg p-4">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-32 object-cover rounded mb-3"
                      />
                      <h3 className="font-medium mb-2">{product.name}</h3>
                      <p className="text-lg font-bold text-[#c83b3b] mb-3">
                        {product.price} kr
                      </p>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          className="flex-1"
                          onClick={() => navigate(`/product/${product.id}`)}
                        >
                          Visa
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => favorites.removeFromFavorites(product.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Totala beställningar</p>
                    <p className="text-2xl font-bold">{analytics?.orderCount || orders.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CreditCard className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total spenderat</p>
                    <p className="text-2xl font-bold">{Math.round(analytics?.totalSpent || 0)} kr</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-[#e9e2d4] rounded-lg">
                    <ShoppingBag className="w-6 h-6 text-[#c83b3b]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Genomsnittligt ordervärde</p>
                    <p className="text-2xl font-bold">{Math.round(analytics?.averageOrderValue || 0)} kr</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Senaste aktivitet</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.slice(0, 5).map((order) => {
                const formattedOrder = formatOrder(order)
                return (
                  <div key={order.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <div>
                        <p className="font-medium">Beställning #{order.orderId}</p>
                        <p className="text-sm text-gray-600">{formattedOrder.formattedDate}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formattedOrder.formattedTotal}</p>
                      <Badge className={getStatusColor(order.deliveryStatus)} size="sm">
                        {formattedOrder.statusText}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Change Password */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Key className="w-5 h-5 mr-2" />
                  Ändra lösenord
                </CardTitle>
                <CardDescription>
                  Uppdatera ditt lösenord för att hålla ditt konto säkert
                </CardDescription>
              </CardHeader>
              <CardContent>
                {(user.isGoogleUser || user.profile?.isGoogleUser) ? (
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">
                      Du är inloggad med Google-konto
                    </p>
                    <p className="text-xs text-gray-500">
                      För att ändra lösenord, gå till dina Google-kontoinställningar
                    </p>
                  </div>
                ) : !showPasswordForm ? (
                  <Button onClick={() => setShowPasswordForm(true)} className="w-full">
                    <Key className="w-4 h-4 mr-2" />
                    Ändra lösenord
                  </Button>
                ) : (
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                      <Label htmlFor="currentPassword">Nuvarande lösenord</Label>
                      <Input
                        id="currentPassword"
                        type="password"
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, currentPassword: e.target.value}))}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="newPassword">Nytt lösenord</Label>
                      <Input
                        id="newPassword"
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, newPassword: e.target.value}))}
                        required
                        minLength={6}
                      />
                    </div>
                    <div>
                      <Label htmlFor="confirmPassword">Bekräfta nytt lösenord</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, confirmPassword: e.target.value}))}
                        required
                        minLength={6}
                      />
                    </div>
                    
                    {passwordMessage && (
                      <Alert variant={passwordMessage.includes('ändrats') ? 'default' : 'destructive'}>
                        <AlertDescription>{passwordMessage}</AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="flex space-x-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setShowPasswordForm(false)
                          setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
                          setPasswordMessage('')
                        }}
                        className="flex-1"
                      >
                        Avbryt
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={passwordLoading}
                        className="flex-1"
                      >
                        {passwordLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        Spara
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>

            {/* Delete Account */}
            <Card className="border-[#efc1bf]">
              <CardHeader>
                <CardTitle className="flex items-center text-[#a52d2d]">
                  <Trash2 className="w-5 h-5 mr-2" />
                  Radera konto
                </CardTitle>
                <CardDescription>
                  Permanent radering av ditt konto och all associerad data
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!showDeleteForm ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-[#fbefee] border border-[#efc1bf] rounded-lg">
                      <p className="text-sm text-[#7b2222]">
                        <strong>Varning:</strong> Denna åtgärd kan inte ångras. All din data kommer att raderas permanent.
                      </p>
                    </div>
                    <Button 
                      variant="destructive" 
                      onClick={() => setShowDeleteForm(true)}
                      className="w-full"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Radera mitt konto
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleDeleteAccount} className="space-y-4">
                    <div className="p-4 bg-[#fbefee] border border-[#efc1bf] rounded-lg">
                      <p className="text-sm text-[#7b2222] mb-2">
                        <strong>Bekräfta radering</strong>
                      </p>
                      <p className="text-sm text-[#8f2727]">
                        {(user.isGoogleUser || user.profile?.isGoogleUser)
                          ? 'Klicka på "Radera permanent" för att bekräfta att du vill radera ditt konto permanent.'
                          : 'Ange ditt lösenord för att bekräfta att du vill radera ditt konto permanent.'
                        }
                      </p>
                    </div>
                    
                    {!(user.isGoogleUser || user.profile?.isGoogleUser) && (
                      <div>
                        <Label htmlFor="deletePassword">Ditt lösenord</Label>
                        <Input
                          id="deletePassword"
                          type="password"
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          required
                          placeholder="Ange ditt lösenord"
                        />
                      </div>
                    )}
                    
                    {deleteMessage && (
                      <Alert variant={deleteMessage.includes('raderats') ? 'default' : 'destructive'}>
                        <AlertDescription>{deleteMessage}</AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="flex space-x-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setShowDeleteForm(false)
                          setDeletePassword('')
                          setDeleteMessage('')
                        }}
                        className="flex-1"
                      >
                        Avbryt
                      </Button>
                      <Button 
                        type="submit" 
                        variant="destructive"
                        disabled={deleteLoading}
                        className="flex-1"
                      >
                        {deleteLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Trash2 className="w-4 h-4 mr-2" />
                        )}
                        Radera permanent
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AccountPage
