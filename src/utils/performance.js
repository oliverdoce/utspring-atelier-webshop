// Performance optimization utilities for Utspring Atelier webshop

// Lazy loading utility for images
export const lazyLoadImage = (src, placeholder = '/placeholder.jpg') => {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(src)
    img.onerror = () => resolve(placeholder)
    img.src = src
  })
}

// Debounce utility for search functionality
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Local storage utilities for cart and favorites
export const storage = {
  get: (key) => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : null
    } catch (error) {
      console.error('Error reading from localStorage:', error)
      return null
    }
  },
  
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      console.error('Error writing to localStorage:', error)
    }
  },
  
  remove: (key) => {
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error('Error removing from localStorage:', error)
    }
  }
}

// Analytics tracking utility
export const analytics = {
  trackEvent: (eventName, properties = {}) => {
    // In a real application, this would send to analytics service
    console.log('Analytics Event:', eventName, properties)
  },
  
  trackPageView: (page) => {
    console.log('Page View:', page)
  },
  
  trackPurchase: (productId, price, quantity) => {
    console.log('Purchase:', { productId, price, quantity })
  }
}

// SEO optimization utilities
export const seo = {
  updateTitle: (title) => {
    document.title = title
  },
  
  updateMetaDescription: (description) => {
    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = description
  },
  
  updateCanonicalUrl: (url) => {
    let link = document.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }
    link.href = url
  }
}

// Performance monitoring
export const performance = {
  measureLoadTime: (name, fn) => {
    const start = Date.now()
    const result = fn()
    const end = Date.now()
    console.log(`${name} took ${end - start}ms`)
    return result
  },
  
  measureAsyncLoadTime: async (name, fn) => {
    const start = Date.now()
    const result = await fn()
    const end = Date.now()
    console.log(`${name} took ${end - start}ms`)
    return result
  }
}
