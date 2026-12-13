import { useState, useEffect } from 'react'
import { useAuth } from './useFirebaseAuth.jsx'
import { saveFavorites, getFavorites } from '../services/firebaseService.js'
import { storage, analytics } from '../utils/performance.js'

const FAVORITES_STORAGE_KEY = 'utspring_favorites'

export const useFavorites = () => {
  const [favorites, setFavorites] = useState([])
  const [favoritesCount, setFavoritesCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const { user, isAuthenticated, guestId, continueAsGuest } = useAuth()

  // Load favorites on mount and when user changes
  useEffect(() => {
    loadFavorites()
  }, [user, isAuthenticated, guestId])

  // Save favorites whenever they change
  useEffect(() => {
    saveFavoritesToStorage()
  }, [favorites])

  const loadFavorites = async () => {
    setIsLoading(true)
    
    try {
      if (isAuthenticated && user) {
        // Load from database for authenticated users
        const result = await getFavorites(user.id)
        if (result.success) {
          setFavorites(result.data)
          setFavoritesCount(result.data.length)
        } else {
          // Fallback to localStorage if database fails
          loadFromLocalStorage()
        }
      } else if (guestId) {
        // FIRST: Check localStorage before loading from database
        const localFavorites = storage.get(FAVORITES_STORAGE_KEY) || []
        
        // Load from database for guest users
        const result = await getFavorites(guestId)
        if (result.success) {
          // Smart merge: If database is empty but localStorage has items, use localStorage
          if (result.data.length === 0 && localFavorites.length > 0) {
            console.log('🔄 Database empty but localStorage has favorites, using localStorage and syncing to database')
            setFavorites(localFavorites)
            setFavoritesCount(localFavorites.length)
            // Sync localStorage data to database
            try {
              await saveFavorites(guestId, localFavorites)
              console.log('✅ Synced localStorage favorites to database')
            } catch (error) {
              console.error('❌ Failed to sync favorites to database:', error)
            }
          } else if (result.data.length > 0) {
            setFavorites(result.data)
            setFavoritesCount(result.data.length)
          } else {
            setFavorites([])
            setFavoritesCount(0)
          }
        } else {
          // Fallback to localStorage if database fails
          setFavorites(localFavorites)
          setFavoritesCount(localFavorites.length)
        }
      } else {
        // Load from localStorage for users without session
        loadFromLocalStorage()
      }
    } catch (error) {
      console.error('Error loading favorites:', error)
      loadFromLocalStorage()
    } finally {
      setIsLoading(false)
    }
  }

  const loadFromLocalStorage = () => {
    const savedFavorites = storage.get(FAVORITES_STORAGE_KEY) || []
    setFavorites(savedFavorites)
    setFavoritesCount(savedFavorites.length)
  }

  const saveFavoritesToStorage = async () => {
    // Always save to localStorage for immediate persistence
    storage.set(FAVORITES_STORAGE_KEY, favorites)
    setFavoritesCount(favorites.length)

    // Save to database if user is authenticated or has guest session
    const userId = (isAuthenticated && user) ? user.id : guestId
    if (userId && favorites.length >= 0) {
      try {
        await saveFavorites(userId, favorites)
      } catch (error) {
        console.error('Error saving favorites to database:', error)
      }
    }
  }

  const addToFavorites = async (product) => {
    // First, add to favorites immediately (this will trigger localStorage save)
    setFavorites(prevFavorites => {
      const isAlreadyFavorite = prevFavorites.some(fav => fav.id === product.id)
      
      if (isAlreadyFavorite) {
        return prevFavorites
      }

      const newFavorites = [...prevFavorites, product]
      
      // Save to localStorage immediately
      storage.set(FAVORITES_STORAGE_KEY, newFavorites)
      
      // Track analytics
      analytics.trackEvent('add_to_favorites', {
        product_id: product.id,
        product_name: product.name,
        user_id: user?.id || guestId || 'anonymous'
      })

      return newFavorites
    })
    
    // Create guest session if user is not authenticated and has no session
    // This happens AFTER saving to localStorage so the favorite persists
    if (!isAuthenticated && !guestId) {
      console.log('🆕 Creating guest session for favorites action')
      await continueAsGuest()
    }
  }

  const removeFromFavorites = (productId) => {
    setFavorites(prevFavorites => {
      const updatedFavorites = prevFavorites.filter(fav => fav.id !== productId)
      
      // Track analytics
      const removedItem = prevFavorites.find(fav => fav.id === productId)
      if (removedItem) {
        analytics.trackEvent('remove_from_favorites', {
          product_id: productId,
          product_name: removedItem.name,
          user_id: user?.id || guestId || 'anonymous'
        })
      }
      
      return updatedFavorites
    })
  }

  const toggleFavorite = (product) => {
    const isFavorite = favorites.some(fav => fav.id === product.id)
    
    if (isFavorite) {
      removeFromFavorites(product.id)
    } else {
      addToFavorites(product)
    }
  }

  const isFavorite = (productId) => {
    return favorites.some(fav => fav.id === productId)
  }

  const clearFavorites = () => {
    setFavorites([])
    analytics.trackEvent('clear_favorites', {
          user_id: user?.id || guestId || 'anonymous'
    })
  }

  // Reset favorites (for logout)
  const resetFavorites = () => {
    setFavorites([])
    setFavoritesCount(0)
    storage.remove(FAVORITES_STORAGE_KEY)
  }

  // Sync favorites from localStorage to database (for when user logs in)
  const syncFavoritesToDatabase = async () => {
    if (isAuthenticated && user) {
      const localFavorites = storage.get(FAVORITES_STORAGE_KEY) || []
      if (localFavorites.length > 0) {
        try {
          // Get existing favorites from database
          const dbResult = await getFavorites(user.id)
          const dbFavorites = dbResult.success ? dbResult.data : []
          
          // Merge local and database favorites (avoid duplicates)
          const mergedFavorites = [...dbFavorites]
          localFavorites.forEach(localFav => {
            if (!mergedFavorites.some(dbFav => dbFav.id === localFav.id)) {
              mergedFavorites.push(localFav)
            }
          })
          
          // Save merged favorites
          setFavorites(mergedFavorites)
          await saveFavorites(user.id, mergedFavorites)
          
          analytics.trackEvent('sync_favorites_to_database', {
            user_id: user.id,
            local_count: localFavorites.length,
            db_count: dbFavorites.length,
            merged_count: mergedFavorites.length
          })
        } catch (error) {
          console.error('Error syncing favorites to database:', error)
        }
      }
    }
  }

  return {
    favorites,
    favoritesCount,
    isLoading,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorite,
    clearFavorites,
    resetFavorites,
    syncFavoritesToDatabase,
    loadFavorites
  }
}