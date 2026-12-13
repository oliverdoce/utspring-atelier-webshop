import { useState, useEffect } from 'react'
import { calculateShippingCost, getDeliverySettings } from '../services/firebaseService.js'

export const useDelivery = (orderTotal = 0) => {
  const [deliverySettings, setDeliverySettings] = useState({
    deliveryCost: 49,
    freeShippingThreshold: 299
  })
  const [shippingCost, setShippingCost] = useState(0)
  const [isFreeShipping, setIsFreeShipping] = useState(false)
  const [remainingForFreeShipping, setRemainingForFreeShipping] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load delivery settings on mount
  useEffect(() => {
    loadDeliverySettings()
  }, [])

  // Recalculate shipping when order total changes
  useEffect(() => {
    if (!isLoading && orderTotal >= 0) {
      calculateShipping(orderTotal)
    }
  }, [orderTotal, deliverySettings, isLoading])

  const loadDeliverySettings = async () => {
    setIsLoading(true)
    setError(null)
    
    // Default settings as fallback
    const defaultSettings = {
      deliveryCost: 49,
      freeShippingThreshold: 299
    }
    
    try {
      const result = await getDeliverySettings()
      if (result.success) {
        setDeliverySettings(result.data)
      } else {
        // Silently use default settings instead of showing error for permission issues
        setDeliverySettings(defaultSettings)
      }
    } catch (err) {
      // Only log error, don't show to user for permission issues
      if (err.message && err.message.includes('permissions')) {
        console.warn('Using default delivery settings due to permissions')
      } else {
        console.error('Error loading delivery settings:', err)
      }
      // Always use default settings as fallback
      setDeliverySettings(defaultSettings)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateShipping = async (total) => {
    try {
      const result = await calculateShippingCost(total)
      if (result.success) {
        setShippingCost(result.data.shippingCost)
        setIsFreeShipping(result.data.isFreeShipping)
        setRemainingForFreeShipping(result.data.remainingForFreeShipping || 0)
      } else {
        // Fallback calculation using local settings
        performFallbackCalculation(total)
      }
    } catch (err) {
      // Only log permission errors as warnings
      if (err.message && err.message.includes('permissions')) {
        console.warn('Using local shipping calculation due to permissions')
      } else {
        console.error('Error calculating shipping:', err)
      }
      // Always perform fallback calculation
      performFallbackCalculation(total)
    }
  }

  const performFallbackCalculation = (total) => {
    const isFree = total >= deliverySettings.freeShippingThreshold
    setShippingCost(isFree ? 0 : deliverySettings.deliveryCost)
    setIsFreeShipping(isFree)
    setRemainingForFreeShipping(isFree ? 0 : Math.max(0, deliverySettings.freeShippingThreshold - total))
  }

  const refreshSettings = () => {
    loadDeliverySettings()
  }

  const getOrderTotalWithShipping = (subtotal) => {
    const shipping = subtotal >= deliverySettings.freeShippingThreshold ? 0 : deliverySettings.deliveryCost
    return subtotal + shipping
  }

  const formatShippingMessage = () => {
    if (isFreeShipping) {
      return 'Fri frakt! 🎉'
    } else if (remainingForFreeShipping > 0) {
      return `Lägg till för ${remainingForFreeShipping} kr till för fri frakt`
    } else {
      return `Frakt: ${shippingCost} kr`
    }
  }

  return {
    // Settings
    deliverySettings,
    
    // Calculated values
    shippingCost,
    isFreeShipping,
    remainingForFreeShipping,
    
    // State
    isLoading,
    error,
    
    // Methods
    refreshSettings,
    getOrderTotalWithShipping,
    formatShippingMessage,
    calculateShipping
  }
}

