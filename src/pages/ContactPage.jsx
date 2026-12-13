import { siteConfig, contactHref } from '../config/site.js'
import { useState } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Mail, Phone, MapPin, Send, AlertCircle, CheckCircle } from 'lucide-react'

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    // Validate required fields
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setError('Vänligen fyll i alla obligatoriska fält (markerade med *)')
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setError('Vänligen ange en giltig e-postadress')
      return
    }

    setIsLoading(true)

    try {
      // Send to backend API
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
      const response = await fetch(`${API_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess(true)
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
        
        // Scroll to top to show success message
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        throw new Error(result.error || 'Failed to send message')
      }
    } catch (err) {
      console.error('Error sending message:', err)
      setError('Det uppstod ett fel när meddelandet skulle skickas. Försök igen eller kontakta oss direkt via telefon eller e-post.')
    } finally {
      setIsLoading(false)
    }
  }

  // Success screen
  if (success) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-12">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
          <h1 className="text-4xl font-bold text-green-900 mb-4">Tack för ditt meddelande!</h1>
          <p className="text-xl text-green-700 mb-8">
            Vi har mottagit ditt meddelande och kommer att kontakta dig inom 24 timmar.
          </p>
          <Button 
            onClick={() => setSuccess(false)}
            className="bg-[#14233b] hover:bg-[#c83b3b]"
          >
            Skicka ett nytt meddelande
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Kontakta Oss</h1>
      <p className="text-lg text-gray-600 mb-8">
        Har du frågor, funderingar eller feedback? Tveka inte att höra av dig! 
        Fyll i formuläret nedan så återkommer vi så snart som möjligt.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact Form */}
        <Card>
          <CardHeader>
            <CardTitle>Skicka ett meddelande</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Namn *</Label>
                <Input 
                  id="name" 
                  placeholder="Ditt namn" 
                  value={formData.name} 
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-post *</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="din@email.com" 
                  value={formData.email} 
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Telefonnummer</Label>
                <Input 
                  id="phone" 
                  type="tel" 
                  placeholder="070-123 45 67" 
                  value={formData.phone} 
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Ämne *</Label>
                <Input 
                  id="subject" 
                  placeholder="Ämne för ditt meddelande" 
                  value={formData.subject} 
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Meddelande *</Label>
                <Textarea 
                  id="message" 
                  placeholder="Skriv ditt meddelande här..." 
                  value={formData.message} 
                  onChange={(e) => handleInputChange('message', e.target.value)}
                  rows={6}
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-[#14233b] hover:bg-[#c83b3b]" 
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                    Skickar...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Skicka meddelande
                  </>
                )}
              </Button>

              <p className="text-sm text-gray-500 text-center">
                * Obligatoriska fält
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Contact Details */}
        <Card>
          <CardHeader>
            <CardTitle>Våra kontaktuppgifter</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="bg-[#e9e2d4] p-3 rounded-full">
                <Mail className="w-6 h-6 text-[#c83b3b]" />
              </div>
              <div>
                <h3 className="font-semibold">E-post</h3>
                <p className="text-gray-600">För allmänna frågor och support</p>
                <a href={contactHref} className="text-[#c83b3b] hover:underline">
                  {siteConfig.email}
                </a>
              </div>
            </div>

            {/*<div className="flex items-start gap-4">
              <div className="bg-[#e9e2d4] p-3 rounded-full">
                <Phone className="w-6 h-6 text-[#c83b3b]" />
              </div>
              <div>
                <h3 className="font-semibold">Telefon</h3>
                <p className="text-gray-600">Vardagar 09:00 - 17:00</p>
                <a href="tel:08-123-456-78" className="text-[#c83b3b] hover:underline">
                  08-123 456 78
                </a>
              </div>
            </div>*/}

            <div className="flex items-start gap-4">
              <div className="bg-[#e9e2d4] p-3 rounded-full">
                <MapPin className="w-6 h-6 text-[#c83b3b]" />
              </div>
              <div>
                <h3 className="font-semibold">Adress</h3>(Endast kontor, ej butik)
                <p className="text-gray-600">{siteConfig.organization}</p>
                <p className="text-gray-600">{siteConfig.address}</p>
              </div>
            </div>

            <div className="mt-8 p-4 bg-[#f7f3ec] rounded-lg border border-[#e9e2d4]">
              <h3 className="font-semibold text-[#14233b] mb-2">Öppettider</h3>
              <div className="space-y-1 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span>Måndag - Fredag</span>
                  <span className="font-medium">09:00 - 17:00</span>
                </div>
                <div className="flex justify-between">
                  <span>Lördag</span>
                  <span className="font-medium">10:00 - 15:00</span>
                </div>
                <div className="flex justify-between">
                  <span>Söndag</span>
                  <span className="font-medium">Stängt</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ContactPage
