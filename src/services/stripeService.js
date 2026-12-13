import { loadStripe } from '@stripe/stripe-js'

// Initialize Stripe with your publishable key
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
export const stripeConfigured = Boolean(STRIPE_PUBLISHABLE_KEY && import.meta.env.VITE_API_URL)

let stripePromise
const getStripe = () => {
  if (!stripeConfigured) return null
  if (!stripePromise) {
    stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY)
  }
  return stripePromise
}

// Create payment intent via your backend with multiple payment methods
export const createPaymentIntent = async (orderData) => {
  try {
    if (!stripeConfigured) return { success: false, error: 'Betalning är inte konfigurerad ännu. Lägg in VITE_STRIPE_PUBLISHABLE_KEY och VITE_API_URL i frontendens .env-fil.' }
    // Call your backend API to create payment intent
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
    const response = await fetch(`${API_URL}/api/create-payment-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(orderData.total * 100), // Convert to öre (Swedish cents)
        currency: 'sek',
        // Enable multiple payment methods
        payment_method_types: ['card', 'klarna', 'swish'],
        metadata: {
          orderId: orderData.orderId || `order_${Date.now()}`,
          userId: orderData.userId || 'guest',
          customerEmail: orderData.customerEmail,
          subtotal: orderData.subtotal || 0,
          shippingCost: orderData.shipping || 0,
          isFreeShipping: orderData.isFreeShipping || false,
          items: JSON.stringify(orderData.items.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            price: item.price
          })))
        },
        shipping: {
          name: orderData.shippingAddress.name,
          address: {
            line1: orderData.shippingAddress.street,
            city: orderData.shippingAddress.city,
            postal_code: orderData.shippingAddress.postalCode,
            country: 'SE'
          }
        },
        // Configure automatic payment methods for Swedish market
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'always'
        }
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to create payment intent')
    }

    const { client_secret, payment_intent_id } = await response.json()
    
    return { 
      success: true, 
      clientSecret: client_secret,
      paymentIntentId: payment_intent_id
    }
  } catch (error) {
    console.error('Error creating payment intent:', error)
    return { 
      success: false, 
      error: error.message || 'Failed to initialize payment'
    }
  }
}

// Process payment with Stripe Elements
export const processPayment = async (stripe, elements, clientSecret, billingDetails) => {
  try {
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        payment_method_data: {
          billing_details: {
            name: billingDetails.name,
            email: billingDetails.email,
            phone: billingDetails.phone,
            address: {
              line1: billingDetails.address.street,
              city: billingDetails.address.city,
              postal_code: billingDetails.address.postalCode,
              country: 'SE'
            }
          }
        }
      },
      redirect: 'if_required'
    })

    if (error) {
      console.error('Payment confirmation error:', error)
      return { 
        success: false, 
        error: error.message 
      }
    }

    return { 
      success: true, 
      paymentIntent 
    }
  } catch (error) {
    console.error('Payment processing error:', error)
    return { 
      success: false, 
      error: error.message || 'Payment processing failed'
    }
  }
}

// Validate payment method availability
export const getAvailablePaymentMethods = () => {
  return ['card', 'klarna', 'swish']
}

// Check if payment method is supported in Sweden
export const isPaymentMethodSupported = (method) => {
  const supportedMethods = getAvailablePaymentMethods()
  return supportedMethods.includes(method)
}

// Get Stripe configuration for Swedish market
export const getStripeConfig = () => {
  return {
    locale: 'sv',
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#14233b',
        colorBackground: '#ffffff',
        colorText: '#30313d',
        colorDanger: '#df1b41',
        fontFamily: 'system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      }
    }
  }
}

export default getStripe