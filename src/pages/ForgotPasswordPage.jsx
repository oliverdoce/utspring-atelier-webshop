import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { auth, firebaseConfigured } from '../config/firebase.js'
import { siteConfig } from '../config/site.js'

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isSending, setIsSending] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setStatus({ type: '', message: '' })
    if (!firebaseConfigured) {
      setStatus({ type: 'error', message: 'Inloggning är inte konfigurerad ännu. Lägg in Firebase-värdena i frontendens .env-fil.' })
      return
    }
    setIsSending(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setStatus({ type: 'success', message: 'Om adressen finns registrerad har vi skickat en länk för att återställa lösenordet.' })
      setEmail('')
    } catch (error) {
      setStatus({ type: 'error', message: error.code === 'auth/invalid-email' ? 'Kontrollera e-postadressen och försök igen.' : 'Det gick inte att skicka återställningslänken. Försök igen om en stund.' })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-[#f7f3ec]">
      <Card className="w-full max-w-md border-[#e9e2d4] shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#14233b] text-white"><Mail size={22} /></div>
          <CardTitle className="text-2xl">Återställ lösenord</CardTitle>
          <p className="text-sm text-gray-600">Ange e-postadressen du använder hos {siteConfig.name}.</p>
        </CardHeader>
        <CardContent>
          {status.message && <div className={`mb-4 flex gap-2 rounded-md p-3 text-sm ${status.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-[#fbefee] text-[#7b2222]'}`}>{status.type === 'success' && <CheckCircle2 size={18} className="shrink-0" />}{status.message}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="din@email.se" required autoComplete="email" />
            <Button type="submit" disabled={isSending} className="w-full bg-[#14233b] hover:bg-[#c83b3b]">{isSending ? 'Skickar…' : 'Skicka återställningslänk'}</Button>
          </form>
          <Link to="/login" className="mt-5 flex items-center justify-center gap-2 text-sm text-[#14233b] hover:underline"><ArrowLeft size={15} /> Tillbaka till logga in</Link>
        </CardContent>
      </Card>
    </main>
  )
}

export default ForgotPasswordPage
