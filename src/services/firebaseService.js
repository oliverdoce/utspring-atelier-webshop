import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db, auth } from '../config/firebase.js'

// ==================== USER MANAGEMENT ====================

export const createUserProfile = async (userId, userData) => {
  try {
    const userRef = doc(db, 'users', userId)
    const userProfile = {
      ...userData,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(), // Lägg till denna rad
      updatedAt: serverTimestamp(),
      orderCount: 0,
      totalSpent: 0,
      favoriteProducts: [],
      addresses: []
    }
    
    await setDoc(userRef, userProfile, { merge: true })
    return { success: true, data: userProfile }
  } catch (error) {
    console.error('Error creating user profile:', error)
    return { success: false, error: error.message }
  }
}

export const getUserProfile = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    const userSnap = await getDoc(userRef)
    
    if (userSnap.exists()) {
      return { success: true, data: userSnap.data() }
    } else {
      return { success: false, error: 'User profile not found' }
    }
  } catch (error) {
    console.error('Error getting user profile:', error)
    return { success: false, error: error.message }
  }
}

export const updateUserProfile = async (userId, updates) => {
  try {
    const userRef = doc(db, 'users', userId)
    const updateData = {
      ...updates,
      updatedAt: serverTimestamp()
    }
    
    await updateDoc(userRef, updateData)
    return { success: true }
  } catch (error) {
    console.error('Error updating user profile:', error)
    return { success: false, error: error.message }
  }
}

// ==================== ORDER MANAGEMENT ====================

export const createOrder = async (userId, orderData) => {
  try {
    // Validate authentication for guest orders
    if (orderData.isGuestOrder && !auth.currentUser) {
      console.error('❌ Cannot create guest order: User not authenticated')
      return { success: false, error: 'User must be authenticated to create order' }
    }

    if (orderData.isGuestOrder && !auth.currentUser.isAnonymous) {
      console.error('❌ Cannot create guest order: User is not anonymous')
      return { success: false, error: 'Guest orders require anonymous authentication' }
    }

    console.log('🔍 DEBUG: Creating order with data:', {
      userId,
      isGuestOrder: orderData.isGuestOrder,
      guestId: orderData.guestId,
      hasAuth: !!auth.currentUser,
      authUid: auth.currentUser?.uid || 'none',
      isAnonymous: auth.currentUser?.isAnonymous || false
    })

    // Create order document
    const ordersRef = collection(db, 'orders')
    const orderDoc = {
      userId: orderData.isGuestOrder ? null : userId,
      guestId: orderData.isGuestOrder ? userId : null,
      isGuestOrder: orderData.isGuestOrder || false,
      
      orderId: orderData.orderId || `order_${Date.now()}`,
      status: 'completed',
      paymentStatus: orderData.paymentStatus || 'completed',
      paymentMethod: orderData.paymentMethod || 'stripe',
      paymentIntentId: orderData.paymentIntentId || null,
      
      // Order details
      items: orderData.items || [],
      subtotal: orderData.subtotal || 0,
      shipping: orderData.shipping || 0,
      tax: orderData.tax || 0,
      total: orderData.total || 0,
      currency: 'SEK',
      
      // Customer information
      customerEmail: orderData.customerEmail || '',
      shippingAddress: orderData.shippingAddress || {},
      billingAddress: orderData.billingAddress || {},
      customerNotes: orderData.customerNotes || '',
      
      // Timestamps
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      estimatedDelivery: orderData.estimatedDelivery || null,
      
      // Tracking
      trackingNumber: null,
      deliveryStatus: 'processing'
    }
    
    console.log('💾 Saving order to Firestore:', {
      isGuestOrder: orderDoc.isGuestOrder,
      guestId: orderDoc.guestId,
      userId: orderDoc.userId,
      authUid: auth.currentUser?.uid,
      match: orderDoc.guestId === auth.currentUser?.uid
    })

    console.log('📋 DEBUG: Final order document:', {
      userId: orderDoc.userId,
      guestId: orderDoc.guestId,
      isGuestOrder: orderDoc.isGuestOrder,
      hasRequiredFields: !!(orderDoc.isGuestOrder && orderDoc.guestId)
    })
    
    // Add order to Firestore
    const docRef = await addDoc(ordersRef, orderDoc)
    const orderId = docRef.id
    console.log('✅ Order document created:', orderId)
    
    // Update order with document ID
    // await updateDoc(docRef, { firestoreId: orderId })

    // Update order with document ID
    try {
      await updateDoc(docRef, { firestoreId: orderId })
      console.log('✅ Order updated with firestoreId')
    } catch (updateError) {
      console.error('❌ Failed to update firestoreId:', updateError)
      // Don't fail the whole operation for this
    }
    
    // Update user statistics (only for authenticated users)
    //if (!orderData.isGuestOrder && userId && userId !== 'guest') {
      //await updateUserOrderStats(userId, orderData.total)
    //}

    // Update user statistics (only for authenticated users)
    if (!orderData.isGuestOrder && userId && userId !== 'guest') {
      try {
        await updateUserOrderStats(userId, orderData.total)
        console.log('✅ User stats updated')
      } catch (statsError) {
        console.error('❌ Failed to update user stats:', statsError)
        // Don't fail the whole operation for this
      }
    }
    
    console.log('✅ Order created successfully:', orderId)
    return { 
      success: true, 
      orderId: orderId,
      orderNumber: orderDoc.orderId,
      data: { ...orderDoc, firestoreId: orderId }
    }
  } catch (error) {
    console.error('❌ DEBUG: Firestore error details:', {
      message: error.message,
      code: error.code,
      details: error.details
    })
    return { success: false, error: error.message }
  }
}

export const getOrder = async (orderId) => {
  try {
    const orderRef = doc(db, 'orders', orderId)
    const orderSnap = await getDoc(orderRef)
    
    if (orderSnap.exists()) {
      return { 
        success: true, 
        data: { 
          id: orderSnap.id, 
          ...orderSnap.data() 
        } 
      }
    } else {
      return { success: false, error: 'Order not found' }
    }
  } catch (error) {
    console.error('Error getting order:', error)
    return { success: false, error: error.message }
  }
}

export const getUserOrders = async (userId, limitCount = 50) => {
  try {
    if (!userId || userId === 'guest') {
      return { success: true, data: [] }
    }
    
    const ordersRef = collection(db, 'orders')
    const q = query(
      ordersRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )
    
    const querySnapshot = await getDocs(q)
    const orders = []
    
    querySnapshot.forEach((doc) => {
      orders.push({
        id: doc.id,
        ...doc.data()
      })
    })
    
    console.log(`📦 Found ${orders.length} orders for user ${userId}`)
    return { success: true, data: orders }
  } catch (error) {
    console.error('Error getting user orders:', error)
    return { success: false, error: error.message }
  }
}

export const updateOrderStatus = async (orderId, status, trackingNumber = null) => {
  try {
    const orderRef = doc(db, 'orders', orderId)
    const updateData = {
      deliveryStatus: status,
      updatedAt: serverTimestamp()
    }
    
    if (trackingNumber) {
      updateData.trackingNumber = trackingNumber
    }
    
    await updateDoc(orderRef, updateData)
    return { success: true }
  } catch (error) {
    console.error('Error updating order status:', error)
    return { success: false, error: error.message }
  }
}

// Update user order statistics
const updateUserOrderStats = async (userId, orderTotal) => {
  try {
    const userRef = doc(db, 'users', userId)
    const userSnap = await getDoc(userRef)
    
    if (userSnap.exists()) {
      const currentData = userSnap.data()
      const newOrderCount = (currentData.orderCount || 0) + 1
      const newTotalSpent = (currentData.totalSpent || 0) + orderTotal
      
      await updateDoc(userRef, {
        orderCount: newOrderCount,
        totalSpent: newTotalSpent,
        lastOrderDate: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      
      console.log(`📊 Updated user stats: ${newOrderCount} orders, ${newTotalSpent} SEK total`)
    }
  } catch (error) {
    console.error('Error updating user order stats:', error)
  }
}

// ==================== CART MANAGEMENT ====================

export const saveCart = async (userId, cartItems) => {
  try {
    if (!userId) {
      return { success: false, error: 'No user ID provided' }
    }
    
    // Check if user is authenticated in Firebase
    const currentUser = auth.currentUser
    
    // Handle anonymous (guest) users
    if (currentUser && currentUser.isAnonymous) {
      const guestCartRef = doc(db, 'guest_carts', userId)
      await setDoc(guestCartRef, {
        cartItems: cartItems,
        updatedAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
      })
      return { success: true }
    }
    
    // Handle authenticated users (non-anonymous)
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      cart: cartItems,
      cartUpdatedAt: serverTimestamp()
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error saving cart:', error)
    return { success: false, error: error.message }
  }
}

export const getCart = async (userId) => {
  try {
    if (!userId) {
      return { success: true, data: [] }
    }
    
    // Check if user is authenticated in Firebase
    const currentUser = auth.currentUser
    
    // Handle anonymous (guest) users
    if (currentUser && currentUser.isAnonymous) {
      const guestCartRef = doc(db, 'guest_carts', userId)
      const guestCartSnap = await getDoc(guestCartRef)
      
      if (guestCartSnap.exists()) {
        const guestCartData = guestCartSnap.data()
        // Check if cart has expired
        if (guestCartData.expiresAt && guestCartData.expiresAt.toDate() < new Date()) {
          // Cart expired, delete it and return empty
          await deleteDoc(guestCartRef)
          return { success: true, data: [] }
        }
        return { success: true, data: guestCartData.cartItems || [] }
      } else {
        return { success: true, data: [] }
      }
    }
    
    // Handle authenticated users (non-anonymous)
    const userRef = doc(db, 'users', userId)
    const userSnap = await getDoc(userRef)
    
    if (userSnap.exists()) {
      const userData = userSnap.data()
      return { success: true, data: userData.cart || [] }
    } else {
      return { success: true, data: [] }
    }
  } catch (error) {
    console.error('Error getting cart:', error)
    return { success: false, error: error.message }
  }
}

export const clearCart = async (userId) => {
  try {
    if (!userId) {
      return { success: true }
    }
    
    // Handle guest users
    if (userId.startsWith('guest_')) {
      const guestCartRef = doc(db, 'guest_carts', userId)
      await deleteDoc(guestCartRef)
      return { success: true }
    }
    
    // Handle authenticated users
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      cart: [],
      cartUpdatedAt: serverTimestamp()
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error clearing cart:', error)
    return { success: false, error: error.message }
  }
}

// ==================== FAVORITES MANAGEMENT ====================

export const saveFavorites = async (userId, favorites) => {
  try {
    if (!userId) {
      return { success: false, error: 'No user ID provided' }
    }
    
    // Check if user is authenticated in Firebase
    const currentUser = auth.currentUser
    
    // Handle anonymous (guest) users
    if (currentUser && currentUser.isAnonymous) {
      const guestFavoritesRef = doc(db, 'guest_favorites', userId)
      await setDoc(guestFavoritesRef, {
        favoriteProducts: favorites,
        updatedAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
      })
      return { success: true }
    }
    
    // Handle authenticated users (non-anonymous)
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      favoriteProducts: favorites,
      favoritesUpdatedAt: serverTimestamp()
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error saving favorites:', error)
    return { success: false, error: error.message }
  }
}

export const getFavorites = async (userId) => {
  try {
    if (!userId) {
      return { success: true, data: [] }
    }
    
    // Check if user is authenticated in Firebase
    const currentUser = auth.currentUser
    
    // Handle anonymous (guest) users
    if (currentUser && currentUser.isAnonymous) {
      const guestFavoritesRef = doc(db, 'guest_favorites', userId)
      const guestFavoritesSnap = await getDoc(guestFavoritesRef)
      
      if (guestFavoritesSnap.exists()) {
        const guestFavoritesData = guestFavoritesSnap.data()
        // Check if favorites have expired
        if (guestFavoritesData.expiresAt && guestFavoritesData.expiresAt.toDate() < new Date()) {
          // Favorites expired, delete them and return empty
          await deleteDoc(guestFavoritesRef)
          return { success: true, data: [] }
        }
        return { success: true, data: guestFavoritesData.favoriteProducts || [] }
      } else {
        return { success: true, data: [] }
      }
    }
    
    // Handle authenticated users (non-anonymous)
    const userRef = doc(db, 'users', userId)
    const userSnap = await getDoc(userRef)
    
    if (userSnap.exists()) {
      const userData = userSnap.data()
      return { success: true, data: userData.favoriteProducts || [] }
    } else {
      return { success: true, data: [] }
    }
  } catch (error) {
    console.error('Error getting favorites:', error)
    return { success: false, error: error.message }
  }
}

// ==================== ANALYTICS & REPORTING ====================

export const getOrderAnalytics = async (userId, days = 30) => {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    
    const ordersRef = collection(db, 'orders')
    const q = query(
      ordersRef,
      where('userId', '==', userId),
      where('createdAt', '>=', startDate),
      orderBy('createdAt', 'desc')
    )
    
    const querySnapshot = await getDocs(q)
    const orders = []
    let totalSpent = 0
    
    querySnapshot.forEach((doc) => {
      const orderData = doc.data()
      orders.push({ id: doc.id, ...orderData })
      totalSpent += orderData.total || 0
    })
    
    return {
      success: true,
      data: {
        orderCount: orders.length,
        totalSpent: totalSpent,
        averageOrderValue: orders.length > 0 ? totalSpent / orders.length : 0,
        orders: orders
      }
    }
  } catch (error) {
    console.error('Error getting order analytics:', error)
    return { success: false, error: error.message }
  }
}

// ==================== ADMIN FUNCTIONS ====================

export const getAllOrders = async (limitCount = 100) => {
  try {
    const ordersRef = collection(db, 'orders')
    const q = query(
      ordersRef,
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )
    
    const querySnapshot = await getDocs(q)
    const orders = []
    
    querySnapshot.forEach((doc) => {
      orders.push({
        id: doc.id,
        ...doc.data()
      })
    })
    
    return { success: true, data: orders }
  } catch (error) {
    console.error('Error getting all orders:', error)
    return { success: false, error: error.message }
  }
}

export const getOrdersByStatus = async (status, limitCount = 50) => {
  try {
    const ordersRef = collection(db, 'orders')
    const q = query(
      ordersRef,
      where('deliveryStatus', '==', status),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )
    
    const querySnapshot = await getDocs(q)
    const orders = []
    
    querySnapshot.forEach((doc) => {
      orders.push({
        id: doc.id,
        ...doc.data()
      })
    })
    
    return { success: true, data: orders }
  } catch (error) {
    console.error('Error getting orders by status:', error)
    return { success: false, error: error.message }
  }
}

// ==================== DELIVERY SETTINGS MANAGEMENT ====================

export const getDeliverySettings = async () => {
  try {
    const settingsRef = doc(db, 'settings', 'delivery')
    const settingsSnap = await getDoc(settingsRef)
    
    if (settingsSnap.exists()) {
      return { success: true, data: settingsSnap.data() }
    } else {
      // Return default settings if document doesn't exist
      const defaultSettings = {
        deliveryCost: 49,
        freeShippingThreshold: 299,
        updatedAt: new Date()
      }
      return { success: true, data: defaultSettings }
    }
  } catch (error) {
    console.error('Error getting delivery settings:', error)
    return { success: false, error: error.message }
  }
}

export const updateDeliverySettings = async (settings) => {
  try {
    const settingsRef = doc(db, 'settings', 'delivery')
    const updateData = {
      deliveryCost: settings.deliveryCost,
      freeShippingThreshold: settings.freeShippingThreshold,
      updatedAt: serverTimestamp()
    }
    
    await setDoc(settingsRef, updateData, { merge: true })
    console.log('✅ Delivery settings updated successfully')
    return { success: true, data: updateData }
  } catch (error) {
    console.error('❌ Error updating delivery settings:', error)
    return { success: false, error: error.message }
  }
}

export const calculateShippingCost = async (orderTotal) => {
  try {
    const settingsResult = await getDeliverySettings()
    
    if (!settingsResult.success) {
      // Fallback to default settings if unable to fetch from database
      const deliveryCost = 49
      const freeShippingThreshold = 299
      return {
        success: true,
        data: {
          shippingCost: orderTotal >= freeShippingThreshold ? 0 : deliveryCost,
          isFreeShipping: orderTotal >= freeShippingThreshold,
          deliveryCost: deliveryCost,
          freeShippingThreshold: freeShippingThreshold
        }
      }
    }
    
    const { deliveryCost, freeShippingThreshold } = settingsResult.data
    const isFreeShipping = orderTotal >= freeShippingThreshold
    const shippingCost = isFreeShipping ? 0 : deliveryCost
    
    return {
      success: true,
      data: {
        shippingCost: shippingCost,
        isFreeShipping: isFreeShipping,
        deliveryCost: deliveryCost,
        freeShippingThreshold: freeShippingThreshold,
        remainingForFreeShipping: isFreeShipping ? 0 : Math.max(0, freeShippingThreshold - orderTotal)
      }
    }
  } catch (error) {
    console.error('Error calculating shipping cost:', error)
    return { success: false, error: error.message }
  }
}


// ==================== USER DELETION ====================

export const deleteUserProfile = async (userId, userEmail = null) => {
  try {
    console.log('Starting user profile deletion for:', userId)
    
    // Get user email before deletion if not provided
    let deletedUserEmail = userEmail
    if (!deletedUserEmail) {
      try {
        const userRef = doc(db, 'users', userId)
        const userDoc = await getDoc(userRef)
        if (userDoc.exists()) {
          deletedUserEmail = userDoc.data().email || 'unknown@example.com'
        }
      } catch (error) {
        console.warn('Could not retrieve user email before deletion:', error)
        deletedUserEmail = 'unknown@example.com'
      }
    }
    
    // Delete user profile document (includes cart and favorites data)
    const userRef = doc(db, 'users', userId)
    try {
      await deleteDoc(userRef)
      console.log('✅ User profile deleted successfully (including cart and favorites)')
    } catch (error) {
      console.warn('⚠️ User profile not found or already deleted:', error)
    }
    
    // Note: Guest carts and favorites should have been deleted during migration.
    // If they weren't (due to permission errors), they will expire automatically
    // based on the expiresAt field set during guest session creation.
    
    // Note: Orders are kept for business records but anonymized
    // Update orders to remove personal information
    try {
      const ordersRef = collection(db, 'orders')
      const userOrdersQuery = query(ordersRef, where('userId', '==', userId))
      const orderSnapshot = await getDocs(userOrdersQuery)
      
      if (!orderSnapshot.empty) {
        const anonymizePromises = []
        orderSnapshot.forEach((orderDoc) => {
          const anonymizeData = {
            userId: 'deleted_user',
            customerEmail: 'deleted@example.com',
            shippingAddress: {
              name: 'Deleted User',
              email: 'deleted@example.com',
              phone: '',
              street: '[Deleted]',
              city: '[Deleted]',
              postalCode: '[Deleted]',
              country: 'Sverige'
            },
            billingAddress: {
              name: 'Deleted User',
              street: '[Deleted]',
              city: '[Deleted]',
              postalCode: '[Deleted]',
              country: 'Sverige'
            },
            deletedAt: serverTimestamp()
          }
          anonymizePromises.push(updateDoc(orderDoc.ref, anonymizeData))
        })
        
        await Promise.all(anonymizePromises)
        console.log(`Anonymized ${orderSnapshot.size} orders for user ${userId}`)
      } else {
        console.log('No orders found for user:', userId)
      }
    } catch (error) {
      console.warn('Error anonymizing orders (continuing with deletion):', error)
    }
    
    // Create audit log for self-deletion
    try {
      const auditLogRef = collection(db, 'audit_logs')
      await addDoc(auditLogRef, {
        action: 'user_self_deleted',
        targetUserId: userId,
        targetUserEmail: deletedUserEmail,
        performedBy: userId,
        performedByEmail: deletedUserEmail,
        timestamp: serverTimestamp(),
        ipAddress: '::1', // Client-side deletion, IP not available
        source: 'user_account_page'
      })
      console.log('✅ Audit log created for user self-deletion')
    } catch (auditError) {
      console.warn('⚠️ Could not create audit log (non-critical):', auditError.message)
    }
    
    return { success: true, message: 'User profile and data deleted successfully' }
  } catch (error) {
    console.error('Error deleting user profile:', error)
    return { success: false, error: error.message }
  }
}

// ==================== LAST LOGIN TRACKING ====================

export const updateLastLogin = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    
    // Get current user data to save previous login
    const userDoc = await getDoc(userRef)
    if (userDoc.exists()) {
      const userData = userDoc.data()
      const currentLastLogin = userData.lastLogin
      
      // Only update previousLogin if currentLastLogin exists and is not null
      const updateData = {
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp()
      }
      
      // Set previousLogin only if there was a previous lastLogin
      if (currentLastLogin) {
        updateData.previousLogin = currentLastLogin
      }
      
      await updateDoc(userRef, updateData)
    } else {
      // First time login - create basic structure
      await updateDoc(userRef, {
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    }
    
    return { success: true }
  } catch (error) {
    console.error('Error updating last login:', error)
    return { success: false, error: error.message }
  }
}
