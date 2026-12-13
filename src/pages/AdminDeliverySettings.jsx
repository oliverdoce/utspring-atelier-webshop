import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { 
  Truck, 
  ArrowLeft, 
  Save, 
  AlertCircle,
  CheckCircle,
  Settings
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getDeliverySettings, updateDeliverySettings } from '../services/firebaseService.js'
import { useAdminAuth } from '../hooks/useAdminAuth.jsx'

const AdminDeliverySettings = () => {
  const navigate = useNavigate()
  const { adminProfile, isLoading: adminLoading } = useAdminAuth()
  
  const [settings, setSettings] = useState({
    deliveryCost: 49,
    freeShippingThreshold: 299
  })
  const [originalSettings, setOriginalSettings] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  useEffect(() => {
    // Check if settings have changed
    const changed = settings.deliveryCost !== originalSettings.deliveryCost ||
                   settings.freeShippingThreshold !== originalSettings.freeShippingThreshold
    setHasChanges(changed)
  }, [settings, originalSettings])

  const loadSettings = async () => {
    setIsLoading(true)
    try {
      const result = await getDeliverySettings()
      if (result.success) {
        setSettings(result.data)
        setOriginalSettings(result.data)
      } else {
        setMessage({ type: 'error', text: 'Kunde inte ladda leveransinställningar' })
      }
    } catch (error) {
      console.error('Error loading delivery settings:', error)
      setMessage({ type: 'error', text: 'Ett fel uppstod vid laddning av inställningar' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    if (!hasChanges) return

    // Validate inputs
    if (settings.deliveryCost < 0) {
      setMessage({ type: 'error', text: 'Leveranskostnad kan inte vara negativ' })
      return
    }
    if (settings.freeShippingThreshold < 0) {
      setMessage({ type: 'error', text: 'Fri frakt-gräns kan inte vara negativ' })
      return
    }

    setIsSaving(true)
    setMessage({ type: '', text: '' })

    try {
      const result = await updateDeliverySettings(settings)
      if (result.success) {
        setOriginalSettings(settings)
        setMessage({ 
          type: 'success', 
          text: 'Leveransinställningar har sparats framgångsrikt!' 
        })
        // Clear success message after 3 seconds
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } else {
        setMessage({ type: 'error', text: result.error || 'Kunde inte spara inställningar' })
      }
    } catch (error) {
      console.error('Error saving delivery settings:', error)
      setMessage({ type: 'error', text: 'Ett fel uppstod vid sparning' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setSettings(originalSettings)
    setMessage({ type: '', text: '' })
  }

  const handleInputChange = (field, value) => {
    const numValue = parseFloat(value) || 0
    setSettings(prev => ({
      ...prev,
      [field]: numValue
    }))
  }

  if (adminLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#c83b3b] mx-auto mb-4"></div>
          <p className="text-gray-600">Laddar leveransinställningar...</p>
        </div>
      </div>
    )
  }

  if (!adminProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-[#c83b3b] mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Åtkomst nekad</h2>
          <p className="text-gray-600 mb-4">Du har inte behörighet att komma åt denna sida.</p>
          <Button onClick={() => navigate('/')}>
            Tillbaka till startsidan
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/admin')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka till Admin
              </Button>
              <div className="flex items-center space-x-2">
                <Settings className="w-6 h-6 text-[#c83b3b]" />
                <h1 className="text-xl font-semibold text-gray-900">
                  Leveransinställningar
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {hasChanges && (
                <Badge variant="secondary">
                  Osparade ändringar
                </Badge>
              )}
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleReset}
                disabled={!hasChanges || isSaving}
              >
                Återställ
              </Button>
              <Button 
                size="sm"
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Sparar...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Spara ändringar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Status Message */}
        {message.text && (
          <Alert className={`mb-6 ${message.type === 'error' ? 'border-[#efc1bf] bg-[#fbefee]' : 'border-green-200 bg-green-50'}`}>
            {message.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-[#a52d2d]" />
            ) : (
              <CheckCircle className="h-4 w-4 text-green-600" />
            )}
            <AlertDescription className={message.type === 'error' ? 'text-[#7b2222]' : 'text-green-800'}>
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        {/* Settings Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Truck className="w-5 h-5 mr-2 text-[#c83b3b]" />
              Leveranskostnader och fri frakt
            </CardTitle>
            <CardDescription>
              Konfigurera standardleveranskostnad och gräns för fri frakt. Dessa inställningar gäller för alla beställningar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Delivery Cost */}
            <div className="space-y-2">
              <Label htmlFor="deliveryCost">
                Standardleveranskostnad (SEK)
              </Label>
              <Input
                id="deliveryCost"
                type="number"
                min="0"
                step="1"
                value={settings.deliveryCost}
                onChange={(e) => handleInputChange('deliveryCost', e.target.value)}
                placeholder="49"
              />
              <p className="text-sm text-gray-500">
                Denna kostnad läggs till alla beställningar som inte kvalificerar för fri frakt.
              </p>
            </div>

            {/* Free Shipping Threshold */}
            <div className="space-y-2">
              <Label htmlFor="freeShippingThreshold">
                Fri frakt-gräns (SEK)
              </Label>
              <Input
                id="freeShippingThreshold"
                type="number"
                min="0"
                step="1"
                value={settings.freeShippingThreshold}
                onChange={(e) => handleInputChange('freeShippingThreshold', e.target.value)}
                placeholder="299"
              />
              <p className="text-sm text-gray-500">
                Beställningar över detta belopp får fri frakt automatiskt.
              </p>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">Förhandsvisning av leveranskostnader:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Beställning under {settings.freeShippingThreshold} kr:</span>
                  <span className="font-medium">+{settings.deliveryCost} kr leverans</span>
                </div>
                <div className="flex justify-between">
                  <span>Beställning över {settings.freeShippingThreshold} kr:</span>
                  <span className="font-medium text-green-600">Fri frakt</span>
                </div>
              </div>
            </div>

            {/* Example Scenarios */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-3">Exempel:</h4>
              <div className="space-y-2 text-sm text-blue-800">
                <div className="flex justify-between">
                  <span>Varukorg: 150 kr</span>
                  <span>Total: {150 + settings.deliveryCost} kr (inkl. {settings.deliveryCost} kr frakt)</span>
                </div>
                <div className="flex justify-between">
                  <span>Varukorg: 250 kr</span>
                  <span>Behöver {settings.freeShippingThreshold - 250} kr till för fri frakt</span>
                </div>
                <div className="flex justify-between">
                  <span>Varukorg: {settings.freeShippingThreshold + 50} kr</span>
                  <span className="text-green-700 font-medium">Fri frakt! 🎉</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Information Card */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Viktigt att veta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-600">
            <p>
              • Ändringar träder i kraft omedelbart för alla nya beställningar
            </p>
            <p>
              • Befintliga varukorgar uppdateras automatiskt med nya leveranskostnader
            </p>
            <p>
              • Kunder ser tydligt när de kvalificerar för fri frakt i varukorgen
            </p>
            <p>
              • Leveranskostnaden läggs till en gång per beställning, oavsett antal produkter
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminDeliverySettings

