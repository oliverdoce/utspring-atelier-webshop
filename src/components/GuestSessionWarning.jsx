import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useFirebaseAuth.jsx'
import { Alert, AlertDescription } from './ui/alert.jsx'
import { Button } from './ui/button.jsx'
import { Clock, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export function GuestSessionWarning() {
  const { guestId, isAuthenticated, isGuest, updateLastActivity } = useAuth()
  const [show, setShow] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated || !isGuest || !guestId) {
      setShow(false)
      return
    }

    const getTimeUntilExpiry = () => {
      const lastActivity = localStorage.getItem('utspring_guest_last_activity')
      if (!lastActivity) return 0
      const timeSinceActivity = Date.now() - parseInt(lastActivity, 10)
      const INACTIVITY_TIMEOUT = 30 * 60 * 1000
      return Math.max(0, INACTIVITY_TIMEOUT - timeSinceActivity)
    }

    const checkExpiry = () => {
      const remaining = getTimeUntilExpiry()
      setTimeRemaining(remaining)

      // Show warning if less than 5 minutes remaining
      const fiveMinutes = 5 * 60 * 1000
      if (remaining < fiveMinutes && remaining > 0) {
        setShow(true)
      } else {
        setShow(false)
      }
    }

    checkExpiry()
    const interval = setInterval(checkExpiry, 10000) // Check every 10 seconds

    return () => clearInterval(interval)
  }, [guestId, isAuthenticated, isGuest])

  if (!show) return null

  const minutes = Math.floor(timeRemaining / (1000 * 60))
  const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000)

  const handleContinueAsGuest = () => {
    updateLastActivity()
    setShow(false)
  }

  return (
    <Alert className="fixed bottom-4 right-4 max-w-md shadow-lg border-[#c83b3b] bg-[#f7f3ec] z-50">
      <Clock className="h-4 w-4 text-[#c83b3b]" />
      <AlertDescription className="ml-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="font-medium text-[#14233b] mb-2">
              Din session utgår snart
            </p>
            <p className="text-sm text-[#14233b] mb-3">
              {minutes > 0 
                ? `${minutes} minut${minutes > 1 ? 'er' : ''} kvar`
                : `${seconds} sekunder kvar`
              }. Skapa ett konto för att spara din varukorg permanent.
            </p>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                onClick={() => navigate('/register')}
                className="bg-[#14233b] hover:bg-[#a52d2d]"
              >
                Skapa konto
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={handleContinueAsGuest}
              >
                Fortsätt som gäst
              </Button>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShow(false)}
            className="ml-2"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}

