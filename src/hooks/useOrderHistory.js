import { useState, useEffect } from 'react'
import { useAuth } from './useFirebaseAuth.jsx'
import { 
  createOrder, 
  getUserOrders, 
  getOrder, 
  updateOrderStatus,
  getOrderAnalytics,
  clearCart as clearUserCart
} from '../services/firebaseService.js'
import { analytics } from '../utils/performance.js'

export const useOrderHistory = () => {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { user, isAuthenticated, guestId } = useAuth() // ✅ Hook called at top level

  // Load orders when user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadOrders()
    } else {
      setOrders([])
    }
  }, [user, isAuthenticated])

  const loadOrders = async () => {
    if (!isAuthenticated || !user) {
      setOrders([])
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const result = await getUserOrders(user.id)
      
      if (result.success) {
        setOrders(result.data)
        console.log(`📦 Loaded ${result.data.length} orders for user`)
      } else {
        setError(result.error || 'Failed to load orders')
        setOrders([])
      }
    } catch (error) {
      console.error('Error loading orders:', error)
      setError('Failed to load order history')
      setOrders([])
    } finally {
      setIsLoading(false)
    }
  }

  const placeOrder = async (orderData) => {
    setIsLoading(true)
    setError('')

    try {
      // ✅ FIXED: Use auth context from hook scope, don't call useAuth() again
      // Determine user identification from orderData first, then fall back to context
      // This is critical for Stripe redirect recovery where orderData has the correct values
      // but the hook context may not be fully loaded yet
      const contextUserId = isAuthenticated && user ? user.id : guestId
      const contextIsGuestOrder = !isAuthenticated && !!guestId
      
      // Use orderData values if provided, otherwise use context
      const finalIsGuestOrder = orderData.isGuestOrder !== undefined ? orderData.isGuestOrder : contextIsGuestOrder
      const finalGuestId = orderData.guestId !== undefined ? orderData.guestId : (contextIsGuestOrder ? guestId : null)
      const finalUserId = orderData.userId || contextUserId
      
      console.log('👤 Order context:', {
        isAuthenticated,
        hasUser: !!user,
        contextGuestId: guestId,
        contextUserId,
        contextIsGuestOrder,
        orderDataIsGuestOrder: orderData.isGuestOrder,
        orderDataGuestId: orderData.guestId,
        finalIsGuestOrder,
        finalGuestId,
        finalUserId
      })
      
      // Prepare order data
      const orderPayload = {
        orderId: orderData.orderId || `order_${Date.now()}`,
        items: orderData.items,
        subtotal: orderData.subtotal || 0,
        shipping: orderData.shipping || 0,
        tax: orderData.tax || 0,
        total: orderData.total,
        
        // Guest order identification - use final values that respect orderData
        isGuestOrder: finalIsGuestOrder,
        guestId: finalGuestId,
        
        // Payment information
        paymentMethod: orderData.paymentMethod || 'stripe',
        paymentStatus: orderData.paymentStatus || 'completed',
        paymentIntentId: orderData.paymentIntentId || null,
        
        // Customer information
        customerEmail: orderData.customerEmail || user?.email || '',
        shippingAddress: orderData.shippingAddress || {},
        billingAddress: orderData.billingAddress || orderData.shippingAddress || {},
        customerNotes: orderData.customerNotes || '',
        
        // Delivery
        estimatedDelivery: orderData.estimatedDelivery || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
      }

      console.log('🛒 Creating order:', orderPayload)
      console.log('👤 Order type:', finalIsGuestOrder ? 'Guest Order' : 'User Order')

      // Create order in database
      const result = await createOrder(finalIsGuestOrder ? finalGuestId : finalUserId, orderPayload)

      if (result.success) {
        // Add to local state immediately (only for authenticated users)
        if (isAuthenticated && user) {
          const newOrder = {
            id: result.orderId,
            ...orderPayload,
            createdAt: new Date(),
            status: 'completed',
            deliveryStatus: 'processing'
          }
          
          setOrders(prevOrders => [newOrder, ...prevOrders])

          // Clear user's cart in database
          await clearUserCart(user.id)
        }

        // Track analytics
        analytics.trackEvent('order_placed', {
          user_id: finalUserId || 'guest',
          order_id: result.orderId,
          order_number: result.orderNumber,
          total: orderData.total,
          items_count: orderData.items.length,
          payment_method: orderData.paymentMethod
        })

        console.log('✅ Order placed successfully:', result.orderId)
        
        return {
          success: true,
          orderId: result.orderId,
          orderNumber: result.orderNumber,
          data: result.data
        }
      } else {
        throw new Error(result.error || 'Failed to create order')
      }
    } catch (error) {
      console.error('❌ Error placing order:', error)
      setError(error.message || 'Failed to place order')
      
      // Track failed order
      analytics.trackEvent('order_failed', {
        user_id: user?.id || guestId || 'anonymous',
        error: error.message,
        total: orderData.total
      })
      
      return {
        success: false,
        error: error.message || 'Failed to place order'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const getOrderById = async (orderId) => {
    setIsLoading(true)
    setError('')

    try {
      const result = await getOrder(orderId)
      
      if (result.success) {
        return {
          success: true,
          data: result.data
        }
      } else {
        setError(result.error || 'Order not found')
        return {
          success: false,
          error: result.error || 'Order not found'
        }
      }
    } catch (error) {
      console.error('Error getting order:', error)
      setError('Failed to load order details')
      return {
        success: false,
        error: 'Failed to load order details'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const updateOrder = async (orderId, status, trackingNumber = null) => {
    try {
      const result = await updateOrderStatus(orderId, status, trackingNumber)
      
      if (result.success) {
        // Update local state
        setOrders(prevOrders => 
          prevOrders.map(order => 
            order.id === orderId 
              ? { 
                  ...order, 
                  deliveryStatus: status,
                  trackingNumber: trackingNumber || order.trackingNumber,
                  updatedAt: new Date()
                }
              : order
          )
        )
        
        // Track analytics
        analytics.trackEvent('order_status_updated', {
          user_id: user?.id || guestId || 'anonymous',
          order_id: orderId,
          new_status: status,
          tracking_number: trackingNumber
        })
        
        return { success: true }
      } else {
        throw new Error(result.error || 'Failed to update order')
      }
    } catch (error) {
      console.error('Error updating order:', error)
      setError('Failed to update order status')
      return {
        success: false,
        error: error.message || 'Failed to update order status'
      }
    }
  }

  const getAnalytics = async (days = 30) => {
    if (!isAuthenticated || !user) {
      return {
        success: true,
        data: {
          orderCount: 0,
          totalSpent: 0,
          averageOrderValue: 0,
          orders: []
        }
      }
    }

    try {
      const result = await getOrderAnalytics(user.id, days)
      return result
    } catch (error) {
      console.error('Error getting analytics:', error)
      return {
        success: false,
        error: 'Failed to load analytics'
      }
    }
  }

  // Helper functions
  const getOrdersByStatus = (status) => {
    return orders.filter(order => order.deliveryStatus === status)
  }

  const getTotalSpent = () => {
    return orders.reduce((total, order) => total + (order.total || 0), 0)
  }

  const getOrderCount = () => {
    return orders.length
  }

  const getAverageOrderValue = () => {
    const count = getOrderCount()
    return count > 0 ? getTotalSpent() / count : 0
  }

  const getRecentOrders = (count = 5) => {
    return orders.slice(0, count)
  }

  // Format order for display
  const formatOrder = (order) => {
    return {
      ...order,
      formattedDate: order.createdAt ? new Date(order.createdAt.seconds * 1000).toLocaleDateString('sv-SE') : 'N/A',
      formattedTotal: `${order.total || 0} kr`,
      itemCount: order.items ? order.items.length : 0,
      statusText: getStatusText(order.deliveryStatus || 'processing')
    }
  }

  const getStatusText = (status) => {
    const statusMap = {
      'processing': 'Behandlas',
      'shipped': 'Skickad',
      'delivered': 'Levererad',
      'cancelled': 'Avbruten',
      'returned': 'Returnerad'
    }
    return statusMap[status] || 'Okänd status'
  }

  return {
    // State
    orders,
    isLoading,
    error,
    
    // Actions
    placeOrder,
    loadOrders,
    getOrderById,
    updateOrder,
    getAnalytics,
    
    // Helpers
    getOrdersByStatus,
    getTotalSpent,
    getOrderCount,
    getAverageOrderValue,
    getRecentOrders,
    formatOrder,
    getStatusText,
    
    // Clear error
    clearError: () => setError('')
  }
}