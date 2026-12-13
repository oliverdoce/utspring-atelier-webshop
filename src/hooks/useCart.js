import { useState, useEffect, useRef } from 'react'
import { useAuth } from './useFirebaseAuth.jsx'
import { saveCart, getCart } from '../services/firebaseService.js'
import { storage, analytics } from '../utils/performance.js'
import { toast } from 'sonner'

const CART_STORAGE_KEY = 'utspring_cart'

// Debug wrapper for localStorage operations
const debugStorage = {
  get: (key) => {
    const value = storage.get(key)
    console.log('🔍 STORAGE GET:', key, '→', value ? `${value.length} items` : 'null/empty')
    return value
  },
  set: (key, value) => {
    console.log('💾 STORAGE SET:', key, '→', value ? `${value.length} items` : 'null/empty', value)
    return storage.set(key, value)
  },
  remove: (key) => {
    console.log('🗑️ STORAGE REMOVE:', key)
    console.trace('Storage remove called from:')
    return storage.remove(key)
  }
}

export const useCart = () => {
  const [cartItems, setCartItems] = useState([])
  const [cartCount, setCartCount] = useState(0)
  const [cartTotal, setCartTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoadingCart, setIsLoadingCart] = useState(false)
  const { user, isAuthenticated, guestId, continueAsGuest } = useAuth()
  
  // ✅ Track last toast for each action type to prevent duplicates
  const lastToastRef = useRef({
    add: { productId: null, timestamp: 0 },
    remove: { productId: null, timestamp: 0 },
    clear: { timestamp: 0 }
  })

  // Debug: Log when cartItems changes
  useEffect(() => {
    console.log('🔄 CART ITEMS CHANGED:', cartItems.length, 'items', cartItems)
  }, [cartItems])

  // Load cart on mount and when user changes
  useEffect(() => {
    loadCart()
  }, [user, isAuthenticated, guestId])

  // Save cart whenever it changes (but not during initial load or loading)
  useEffect(() => {
    if (isInitialized && !isLoadingCart) {
      console.log('💾 TRIGGERING SAVE - Initialized:', isInitialized, 'Loading:', isLoadingCart)
      saveCartToStorage()
    }
    updateCartMetrics(cartItems)
  }, [cartItems, isInitialized, isLoadingCart])

  const loadCart = async () => {
    if (isLoadingCart) {
      console.log('⏳ Cart already loading, skipping...')
      return
    }
    
    setIsLoading(true)
    setIsLoadingCart(true)
    
    console.log('🛒 Loading cart - Auth:', isAuthenticated, 'User:', !!user, 'GuestId:', guestId)
    
    try {
      if (isAuthenticated && user) {
        console.log('🔐 Loading cart for authenticated user:', user.id)
        const result = await getCart(user.id)
        if (result.success) {
          console.log('✅ Loaded cart from database:', result.data.length, 'items')
          setCartItems(result.data)
        } else {
          console.log('❌ Database failed, loading from localStorage')
          loadFromLocalStorage()
        }
      } else if (guestId) {
        console.log('👤 Loading cart for guest user:', guestId)
        
        const localCart = debugStorage.get(CART_STORAGE_KEY) || []
        console.log('📱 Current localStorage cart:', localCart.length, 'items')
        
        const result = await getCart(guestId)
        if (result.success) {
          console.log('✅ Loaded guest cart from database:', result.data.length, 'items')
          
          if (result.data.length === 0 && localCart.length > 0) {
            console.log('🔄 Database empty but localStorage has items, using localStorage and syncing to database')
            setCartItems(localCart)
            try {
              await saveCart(guestId, localCart)
              console.log('✅ Synced localStorage to database')
            } catch (error) {
              console.error('❌ Failed to sync to database:', error)
            }
          } else if (result.data.length > 0) {
            console.log('📊 Using database cart data')
            setCartItems(result.data)
          } else {
            console.log('📭 Both database and localStorage are empty')
            setCartItems([])
          }
        } else {
          console.log('❌ Guest database failed, loading from localStorage')
          setCartItems(localCart)
        }
      } else {
        const existingSession = localStorage.getItem('utspring_guest_session')
        if (existingSession) {
          console.log('⏳ Guest session exists but not loaded yet, waiting...')
          setIsLoading(false)
          setIsLoadingCart(false)
          return
        } else {
          console.log('💾 No session, loading from localStorage only')
          loadFromLocalStorage()
        }
      }
    } catch (error) {
      console.error('Error loading cart:', error)
      loadFromLocalStorage()
    } finally {
      setIsLoading(false)
      setIsLoadingCart(false)
      setIsInitialized(true)
    }
  }

  const loadFromLocalStorage = () => {
    const savedCart = debugStorage.get(CART_STORAGE_KEY) || []
    console.log('📱 Loading from localStorage:', savedCart.length, 'items')
    setCartItems(savedCart)
  }

  const saveCartToStorage = async () => {
    debugStorage.set(CART_STORAGE_KEY, cartItems)
    console.log('💾 Saved cart to localStorage:', cartItems.length, 'items')

    const userId = (isAuthenticated && user) ? user.id : guestId
    if (userId && cartItems.length >= 0) {
      try {
        console.log('🔄 Saving cart to database for:', userId, '- Items:', cartItems.length)
        await saveCart(userId, cartItems)
        console.log('✅ Cart saved to database successfully')
      } catch (error) {
        console.error('❌ Error saving cart to database:', error)
      }
    } else {
      console.log('⚠️ No userId available for database save - Auth:', isAuthenticated, 'GuestId:', guestId)
    }
  }

  const updateCartMetrics = (items) => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    
    setCartCount(count)
    setCartTotal(subtotal)
  }

  // ✅ Helper to show deduplicated "add to cart" toast
  const showAddToCartToast = (product, quantity) => {
    const now = Date.now()
    const lastToast = lastToastRef.current.add
    
    // Only show if different product OR 500ms has passed
    if (lastToast.productId !== product.id || now - lastToast.timestamp > 500) {
      toast.success('Tillagd i varukorgen!', {
        description: `${product.name} (${quantity} st)`,
        action: {
          label: 'Visa varukorg',
          onClick: () => {
            window.location.href = '/cart'
          }
        }
      })
      
      lastToastRef.current.add = {
        productId: product.id,
        timestamp: now
      }
    } else {
      console.log('⏭️ Skipping duplicate "add to cart" toast')
    }
  }

  // ✅ Helper to show deduplicated "remove from cart" toast
  const showRemoveFromCartToast = (product) => {
    const now = Date.now()
    const lastToast = lastToastRef.current.remove
    
    // Only show if different product OR 500ms has passed
    if (lastToast.productId !== product.id || now - lastToast.timestamp > 500) {
      toast.info('Borttagen från varukorgen', {
        description: product.name
      })
      
      lastToastRef.current.remove = {
        productId: product.id,
        timestamp: now
      }
    } else {
      console.log('⏭️ Skipping duplicate "remove from cart" toast')
    }
  }

  // ✅ Helper to show deduplicated "clear cart" toast
  const showClearCartToast = () => {
    const now = Date.now()
    const lastToast = lastToastRef.current.clear
    
    // Only show if 500ms has passed
    if (now - lastToast.timestamp > 500) {
      toast.info('Varukorgen har tömts')
      
      lastToastRef.current.clear = {
        timestamp: now
      }
    } else {
      console.log('⏭️ Skipping duplicate "clear cart" toast')
    }
  }

  const addToCart = (product, quantity = 1) => {
    console.log('➕ ADDING TO CART:', product.name, 'x', quantity)
    
    if (!isAuthenticated && !guestId) {
      console.log('🆕 Creating guest session for cart action')
      continueAsGuest() 
    }
    
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === product.id)
      
      let newItems
      if (existingItem) {
        newItems = prevItems.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      } else {
        newItems = [...prevItems, { ...product, quantity }]
      }
      
      console.log('➕ NEW CART STATE:', newItems.length, 'items')
      
      // ✅ Use deduplicated toast helper
      showAddToCartToast(product, quantity)
      
      analytics.trackEvent('add_to_cart', {
        product_id: product.id,
        product_name: product.name,
        price: product.price,
        quantity,
        user_id: user?.id || guestId || 'anonymous'
      })

      return newItems
    })
  }

  const removeFromCart = (productId) => {
    setCartItems(prevItems => {
      const updatedItems = prevItems.filter(item => item.id !== productId)
      
      const removedItem = prevItems.find(item => item.id === productId)
      if (removedItem) {
        // ✅ Use deduplicated toast helper
        showRemoveFromCartToast(removedItem)
        
        analytics.trackEvent('remove_from_cart', {
          product_id: productId,
          product_name: removedItem.name,
          user_id: user?.id || guestId || 'anonymous'
        })
      }
      
      return updatedItems
    })
  }

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }

    setCartItems(prevItems =>
      prevItems.map(item =>
        item.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    )
  }

  const clearCart = () => {
    console.log('🗑️ CLEARING CART')
    setCartItems([])
    
    // ✅ Use deduplicated toast helper
    showClearCartToast()
    
    analytics.trackEvent('clear_cart', {
      user_id: user?.id || guestId || 'anonymous'
    })
  }

  const getCartItem = (productId) => {
    return cartItems.find(item => item.id === productId)
  }

  const isInCart = (productId) => {
    return cartItems.some(item => item.id === productId)
  }

  const resetCart = () => {
    console.log('🔄 RESETTING CART')
    setCartItems([])
    setCartCount(0)
    setCartTotal(0)
    debugStorage.remove(CART_STORAGE_KEY)
  }

  const syncCartToDatabase = async () => {
    if (isAuthenticated && user) {
      try {
        const localCart = debugStorage.get(CART_STORAGE_KEY) || []
        const dbResult = await getCart(user.id)
        const dbCart = dbResult.success ? dbResult.data : []
        
        const mergedCart = [...localCart]
        dbCart.forEach(dbItem => {
          const existsInLocal = localCart.find(localItem => localItem.id === dbItem.id)
          if (!existsInLocal) {
            mergedCart.push(dbItem)
          }
        })
        
        setCartItems(mergedCart)
        await saveCart(user.id, mergedCart)
          
        analytics.trackEvent('sync_cart_to_database', {
          user_id: user.id,
          local_count: localCart.length,
          db_count: dbCart.length,
          merged_count: mergedCart.length
        })
      } catch (error) {
        console.error('Error syncing cart to database:', error)
      }
    }
  }

  return {
    cartItems,
    cartCount,
    cartTotal,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartItem,
    isInCart,
    resetCart,
    syncCartToDatabase,
    loadCart
  }
}
