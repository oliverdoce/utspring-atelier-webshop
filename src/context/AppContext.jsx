import { createContext, useContext, useEffect, useRef } from 'react'
import { useCart } from '../hooks/useCart.js'
import { useFavorites } from '../hooks/useFavorites.js'
import { useOrderHistory } from '../hooks/useOrderHistory.js'
import { useAuth } from '../hooks/useFirebaseAuth.jsx'

const AppContext = createContext()

export const useAppContext = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider')
  }
  return context
}

export const AppProvider = ({ children }) => {
  const auth = useAuth()
  const cart = useCart()
  const favorites = useFavorites()
  const orderHistory = useOrderHistory()
  
  // Track previous auth state to detect actual logout
  const prevAuthState = useRef({
    isAuthenticated: null,
    guestId: null
  })

  // Handle user login - sync data from localStorage to database
  useEffect(() => {
    if (auth.isAuthenticated && auth.user && !auth.isLoading) {
      console.log('✅ User logged in, syncing data to database')
      // Sync cart and favorites when user logs in
      cart.syncCartToDatabase()
      favorites.syncFavoritesToDatabase()
    }
  }, [auth.isAuthenticated, auth.user, auth.isLoading])

  // Handle user logout - reset cart and favorites ONLY on actual logout
  useEffect(() => {
    // Skip on initial mount (when prevAuthState is null)
    if (prevAuthState.current.isAuthenticated === null) {
      prevAuthState.current = {
        isAuthenticated: auth.isAuthenticated,
        guestId: auth.guestId
      }
      return
    }

    // Only reset if user was previously authenticated or had a guest session
    // AND now they don't (actual logout happened)
    const wasAuthenticated = prevAuthState.current.isAuthenticated
    const hadGuestId = prevAuthState.current.guestId
    const nowAuthenticated = auth.isAuthenticated
    const nowHasGuestId = auth.guestId

    // Detect actual logout: had auth/guest session before, now doesn't
    if ((wasAuthenticated || hadGuestId) && !nowAuthenticated && !nowHasGuestId && !auth.isLoading) {
      console.log('🔄 User logged out, resetting cart and favorites')
      cart.resetCart()
      favorites.resetFavorites()
    }

    // Update previous state
    prevAuthState.current = {
      isAuthenticated: auth.isAuthenticated,
      guestId: auth.guestId
    }
  }, [auth.isAuthenticated, auth.isLoading, auth.guestId])

  const value = {
    auth,
    cart,
    favorites,
    orderHistory
  }

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}

