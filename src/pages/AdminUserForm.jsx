import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { ArrowLeft, Save, Users } from 'lucide-react'
import { getUserProfile, updateUserProfile } from '../services/firebaseService.js'
import { toast } from 'sonner'

const AdminUserForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'customer',
    address: {
      street: '',
      postalCode: '',
      city: '',
      country: 'Sverige'
    }
  })

  useEffect(() => {
    if (id) {
      loadUserData()
    }
  }, [id])

  const loadUserData = async () => {
    setLoading(true)
    try {
      const result = await getUserProfile(id)
      if (result.success) {
        setFormData({
          name: result.data.name || '',
          email: result.data.email || '',
          phone: result.data.phone || '',
          role: result.data.role || (result.data.isAdmin ? 'admin' : 'customer'),
          address: {
            street: result.data.address?.street || '',
            postalCode: result.data.address?.postalCode || '',
            city: result.data.address?.city || '',
            country: result.data.address?.country || 'Sverige'
          }
        })
      } else {
        toast.error('Kunde inte ladda användardata')
        navigate('/admin/users')
      }
    } catch (error) {
      console.error('Error loading user:', error)
      toast.error('Fel vid laddning av användare')
      navigate('/admin/users')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      // Prepare update data
      const updateData = {
        name: formData.name,
        phone: formData.phone,
        role: formData.role,
        isAdmin: formData.role === 'admin',
        address: formData.address,
        updatedAt: new Date().toISOString()
      }

      const result = await updateUserProfile(id, updateData)
      
      if (result.success) {
        toast.success('Användare uppdaterad!')
        navigate(`/admin/users/${id}`)
      } else {
        toast.error(result.error || 'Kunde inte uppdatera användare')
      }
    } catch (error) {
      console.error('Error updating user:', error)
      toast.error('Fel vid uppdatering av användare')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (field, value) => {
    if (field.startsWith('address.')) {
      const addressField = field.split('.')[1]
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar användare...</p>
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
                onClick={() => navigate(`/admin/users/${id}`)}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka
              </Button>
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Redigera användare
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Användarinformation</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name */}
              <div>
                <Label htmlFor="name">Namn *</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                />
              </div>

              {/* Email (read-only) */}
              <div>
                <Label htmlFor="email">E-post</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  disabled
                  className="bg-gray-100"
                />
                <p className="text-xs text-gray-500 mt-1">
                  E-postadressen kan inte ändras
                </p>
              </div>

              {/* Phone */}
              <div>
                <Label htmlFor="phone">Telefon</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="070-123 45 67"
                />
              </div>

              {/* Role */}
              <div>
                <Label htmlFor="role">Roll *</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(value) => handleChange('role', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Välj roll" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Kund</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Address Section */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold mb-4">Adress</h3>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="street">Gatuadress</Label>
                    <Input
                      id="street"
                      type="text"
                      value={formData.address.street}
                      onChange={(e) => handleChange('address.street', e.target.value)}
                      placeholder="Exempelgatan 123"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="postalCode">Postnummer</Label>
                      <Input
                        id="postalCode"
                        type="text"
                        value={formData.address.postalCode}
                        onChange={(e) => handleChange('address.postalCode', e.target.value)}
                        placeholder="123 45"
                      />
                    </div>

                    <div>
                      <Label htmlFor="city">Stad</Label>
                      <Input
                        id="city"
                        type="text"
                        value={formData.address.city}
                        onChange={(e) => handleChange('address.city', e.target.value)}
                        placeholder="Stockholm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="country">Land</Label>
                    <Input
                      id="country"
                      type="text"
                      value={formData.address.country}
                      onChange={(e) => handleChange('address.country', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/admin/users/${id}`)}
                  disabled={saving}
                >
                  Avbryt
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Sparar...' : 'Spara ändringar'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminUserForm