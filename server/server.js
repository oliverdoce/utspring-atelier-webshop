import express from 'express'
import cors from 'cors'
import Stripe from 'stripe'
import dotenv from 'dotenv'
import contactRouter from './routes/contact.js'
import orderConfirmationRouter from './routes/order-confirmation.js'
import admin from 'firebase-admin'
import { readFileSync } from 'fs'

// Load environment variables
dotenv.config()

const app = express()
const port = process.env.PORT || 3001

// ==================== FIREBASE ADMIN INITIALIZATION ====================

// Initialize Firebase Admin SDK
try {
  let serviceAccount
  
  // Try to load service account from file or environment variable
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    serviceAccount = JSON.parse(readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'))
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  }
  
  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    })
    console.log('✅ Firebase Admin SDK initialized successfully')
  } else {
    // Fallback to application default credentials (works in Cloud environments)
    admin.initializeApp({
      credential: admin.credential.applicationDefault()
    })
    console.log('✅ Firebase Admin SDK initialized with default credentials')
  }
} catch (error) {
  console.error('❌ Failed to initialize Firebase Admin SDK:', error.message)
  console.log('⚠️  Admin features (user deletion) will not work without Firebase Admin SDK')
}

// Initialize Firestore
const db = admin.firestore()

// Initialize Stripe with live key (we'll handle test mode separately)
const stripeLive = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2023-10-16',
})

// Initialize Stripe with test key for testing
const stripeTest = new Stripe(process.env.STRIPE_TEST_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2023-10-16',
})

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// ==================== AUTHENTICATION MIDDLEWARE ====================

// Middleware to verify Firebase ID token and check admin status
const verifyAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' })
    }
    
    const token = authHeader.split('Bearer ')[1]
    
    // Verify the ID token
    const decodedToken = await admin.auth().verifyIdToken(token)
    
    // Check if user is admin in Firestore
    const userDoc = await db.collection('users').doc(decodedToken.uid).get()
    
    if (!userDoc.exists) {
      return res.status(403).json({ error: 'Forbidden: User profile not found' })
    }
    
    const userData = userDoc.data()
    
    if (userData.role !== 'admin' && !userData.isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' })
    }
    
    // Attach user info to request for use in route handlers
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      ...userData
    }
    
    next()
  } catch (error) {
    console.error('Error verifying admin token:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({ error: 'Token expired' })
    }
    
    return res.status(401).json({ error: 'Unauthorized: Invalid token' })
  }
}

// ==================== EMAIL ROUTES ====================
app.use('/api', contactRouter)
app.use('/api', orderConfirmationRouter)

// ==================== ADMIN USER MANAGEMENT ROUTES ====================

// Delete user endpoint (requires admin authentication)
app.delete('/api/admin/users/:userId', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params
    
    // Prevent self-deletion
    if (userId === req.user.uid) {
      return res.status(400).json({ 
        error: 'Cannot delete your own account',
        message: 'Du kan inte ta bort ditt eget konto'
      })
    }
    
    console.log(`🗑️  Admin ${req.user.email} is deleting user ${userId}`)
    
    // Step 1: Get user data before deletion (for logging/audit)
    let userEmail = 'unknown'
    try {
      const userRecord = await admin.auth().getUser(userId)
      userEmail = userRecord.email || userRecord.uid
    } catch (error) {
      console.warn('Could not fetch user from Auth:', error.message)
    }
    
    // Step 2: Delete Firebase Authentication account
    try {
      await admin.auth().deleteUser(userId)
      console.log(`✅ Deleted Firebase Auth account: ${userEmail}`)
    } catch (error) {
      // If user doesn't exist in Auth, that's okay - continue with Firestore cleanup
      if (error.code !== 'auth/user-not-found') {
        throw error
      }
      console.log(`⚠️  User ${userId} not found in Firebase Auth, continuing with Firestore cleanup`)
    }
    
    // Step 3: Delete Firestore user document
    try {
      await db.collection('users').doc(userId).delete()
      console.log(`✅ Deleted Firestore user document: ${userId}`)
    } catch (error) {
      console.error('Error deleting Firestore user document:', error)
      // Continue even if this fails
    }
    
    // Step 4: Optional - Clean up related data
    // You can uncomment these if you want to delete user's related data
    
    // Delete user's cart
    try {
      const userDoc = await db.collection('users').doc(userId).get()
      if (userDoc.exists) {
        await db.collection('users').doc(userId).update({
          cart: admin.firestore.FieldValue.delete()
        })
      }
    } catch (error) {
      console.warn('Could not clean up cart:', error.message)
    }
    
    // Note: We don't delete orders to maintain order history for business records
    // If you want to delete orders, uncomment this:
    /*
    try {
      const ordersSnapshot = await db.collection('orders')
        .where('userId', '==', userId)
        .get()
      
      const batch = db.batch()
      ordersSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref)
      })
      await batch.commit()
      console.log(`✅ Deleted ${ordersSnapshot.size} orders for user ${userId}`)
    } catch (error) {
      console.warn('Could not delete orders:', error.message)
    }
    */
    
    // Step 5: Log the deletion (for audit trail)
    console.log(`📋 AUDIT LOG: User ${userEmail} (${userId}) deleted by admin ${req.user.email} (${req.user.uid})`)
    
    // Optional: Save audit log to Firestore
    try {
      await db.collection('audit_logs').add({
        action: 'user_deleted',
        targetUserId: userId,
        targetUserEmail: userEmail,
        performedBy: req.user.uid,
        performedByEmail: req.user.email,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        ipAddress: req.ip
      })
    } catch (error) {
      console.warn('Could not save audit log:', error.message)
    }
    
    res.json({ 
      success: true, 
      message: 'User deleted successfully',
      deletedUserId: userId,
      deletedUserEmail: userEmail
    })
    
  } catch (error) {
    console.error('❌ Error deleting user:', error)
    res.status(500).json({ 
      error: 'Failed to delete user',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
})

// Get all users endpoint (requires admin authentication)
app.get('/api/admin/users', verifyAdmin, async (req, res) => {
  try {
    const { limit = 100, startAfter } = req.query
    
    let query = db.collection('users')
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
    
    if (startAfter) {
      const startDoc = await db.collection('users').doc(startAfter).get()
      query = query.startAfter(startDoc)
    }
    
    const snapshot = await query.get()
    const users = []
    
    snapshot.forEach(doc => {
      users.push({
        id: doc.id,
        ...doc.data()
      })
    })
    
    res.json({
      success: true,
      users,
      count: users.length,
      hasMore: users.length === parseInt(limit)
    })
    
  } catch (error) {
    console.error('Error fetching users:', error)
    res.status(500).json({ 
      error: 'Failed to fetch users',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
})

// ==================== STRIPE PAYMENT ROUTES ====================

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Utspring Atelier Payment Server',
    testMode: !!process.env.STRIPE_TEST_SECRET_KEY,
    liveMode: !!process.env.STRIPE_SECRET_KEY,
    emailConfigured: !!(process.env.EMAIL_USER && process.env.EMAIL_PASS),
    firebaseAdminConfigured: admin.apps.length > 0
  })
})

// Create payment intent (LIVE mode)
app.post('/api/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency, metadata, shipping } = req.body

    console.log('🔴 LIVE MODE: Creating payment intent')
    console.log('💰 Amount:', amount)

    // Validate required fields
    if (!amount || amount < 50) {
      return res.status(400).json({ error: 'Invalid amount' })
    }

    // Create payment intent with LIVE Stripe
    const paymentIntent = await stripeLive.paymentIntents.create({
      amount: Math.round(amount),
      currency: currency || 'sek',
      metadata: {
        ...metadata,
        mode: 'live'
      },
      shipping: shipping || null,
      automatic_payment_methods: {
        enabled: true,
      },
    })

    console.log('✅ LIVE payment intent created:', paymentIntent.id)

    res.json({
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id,
      mode: 'live'
    })
  } catch (error) {
    console.error('❌ LIVE Stripe Error:', error.message)
    res.status(500).json({ 
      error: 'Failed to create payment intent',
      details: error.message,
      mode: 'live'
    })
  }
})

// Create payment intent (TEST mode)
app.post('/api/create-payment-intent-test', async (req, res) => {
  try {
    const { amount, currency, metadata, shipping } = req.body

    console.log('🟡 TEST MODE: Creating payment intent')
    console.log('💰 Amount:', amount)

    // Validate required fields
    if (!amount || amount < 50) {
      return res.status(400).json({ error: 'Invalid amount' })
    }

    // Create payment intent with TEST Stripe
    const paymentIntent = await stripeTest.paymentIntents.create({
      amount: Math.round(amount),
      currency: currency || 'sek',
      metadata: {
        ...metadata,
        mode: 'test',
        testOrder: 'true'
      },
      shipping: shipping || null,
      automatic_payment_methods: {
        enabled: true,
      },
    })

    console.log('✅ TEST payment intent created:', paymentIntent.id)

    res.json({
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id,
      mode: 'test'
    })
  } catch (error) {
    console.error('❌ TEST Stripe Error:', error.message)
    res.status(500).json({ 
      error: 'Failed to create payment intent',
      details: error.message,
      mode: 'test'
    })
  }
})

// Validate payment after successful confirmation (LIVE)
app.post('/api/validate-payment', async (req, res) => {
  try {
    const { payment_intent_id } = req.body

    if (!payment_intent_id) {
      return res.status(400).json({ error: 'Payment intent ID is required' })
    }

    console.log('🔴 LIVE MODE: Validating payment:', payment_intent_id)

    // Retrieve payment intent from Stripe LIVE
    const paymentIntent = await stripeLive.paymentIntents.retrieve(payment_intent_id)

    if (paymentIntent.status === 'succeeded') {
      console.log('✅ LIVE payment validated successfully')
      res.json({
        success: true,
        payment_intent: paymentIntent,
        amount_received: paymentIntent.amount_received,
        status: paymentIntent.status,
        mode: 'live'
      })
    } else {
      res.status(400).json({
        success: false,
        error: `Payment not completed. Status: ${paymentIntent.status}`,
        mode: 'live'
      })
    }
  } catch (error) {
    console.error('❌ LIVE validation error:', error)
    res.status(500).json({ 
      error: 'Failed to validate payment',
      details: error.message,
      mode: 'live'
    })
  }
})

// Validate payment after successful confirmation (TEST)
app.post('/api/validate-payment-test', async (req, res) => {
  try {
    const { payment_intent_id } = req.body

    if (!payment_intent_id) {
      return res.status(400).json({ error: 'Payment intent ID is required' })
    }

    console.log('🟡 TEST MODE: Validating payment:', payment_intent_id)

    // Retrieve payment intent from Stripe TEST
    const paymentIntent = await stripeTest.paymentIntents.retrieve(payment_intent_id)

    if (paymentIntent.status === 'succeeded') {
      console.log('✅ TEST payment validated successfully')
      res.json({
        success: true,
        payment_intent: paymentIntent,
        amount_received: paymentIntent.amount_received,
        status: paymentIntent.status,
        mode: 'test'
      })
    } else {
      res.status(400).json({
        success: false,
        error: `Payment not completed. Status: ${paymentIntent.status}`,
        mode: 'test'
      })
    }
  } catch (error) {
    console.error('❌ TEST validation error:', error)
    res.status(500).json({ 
      error: 'Failed to validate payment',
      details: error.message,
      mode: 'test'
    })
  }
})

// Create Stripe customer (works for both modes)
app.post('/api/create-customer', async (req, res) => {
  try {
    const { email, name, phone, address, testMode } = req.body

    if (!email) {
      return res.status(400).json({ error: 'Email is required' })
    }

    const stripe = testMode ? stripeTest : stripeLive
    console.log(`${testMode ? '🟡 TEST' : '🔴 LIVE'} MODE: Creating customer`)

    // Check if customer already exists
    const existingCustomers = await stripe.customers.list({
      email: email,
      limit: 1
    })

    if (existingCustomers.data.length > 0) {
      return res.json({ 
        customer: existingCustomers.data[0],
        mode: testMode ? 'test' : 'live'
      })
    }

    // Create new customer
    const customer = await stripe.customers.create({
      email,
      name,
      phone,
      address: address ? {
        line1: address.street,
        city: address.city,
        postal_code: address.postalCode,
        country: 'SE'
      } : undefined,
      metadata: {
        mode: testMode ? 'test' : 'live'
      }
    })

    res.json({ 
      customer,
      mode: testMode ? 'test' : 'live'
    })
  } catch (error) {
    console.error('Error creating customer:', error)
    res.status(500).json({ 
      error: 'Failed to create customer',
      details: error.message 
    })
  }
})

// Get payment methods for a customer
app.get('/api/payment-methods/:customer_id', async (req, res) => {
  try {
    const { customer_id } = req.params
    const { testMode } = req.query

    const stripe = testMode === 'true' ? stripeTest : stripeLive

    const paymentMethods = await stripe.paymentMethods.list({
      customer: customer_id,
      type: 'card',
    })

    res.json({ 
      payment_methods: paymentMethods.data,
      mode: testMode === 'true' ? 'test' : 'live'
    })
  } catch (error) {
    console.error('Error fetching payment methods:', error)
    res.status(500).json({ 
      error: 'Failed to fetch payment methods',
      details: error.message 
    })
  }
})

// Test endpoint to check which mode is active
app.get('/api/mode-info', (req, res) => {
  res.json({
    hasLiveKey: !!process.env.STRIPE_SECRET_KEY,
    hasTestKey: !!process.env.STRIPE_TEST_SECRET_KEY,
    recommendedMode: process.env.NODE_ENV === 'production' ? 'live' : 'test'
  })
})

// Cleanup guest session endpoint
app.post('/api/cleanup-guest-session', express.json(), async (req, res) => {
  try {
    const { guestId } = req.body

    if (!guestId || !guestId.startsWith('guest_')) {
      return res.status(400).json({ error: 'Invalid guest ID' })
    }

    console.log('🗑️ Cleanup request received for guest session:', guestId)

    // Acknowledge the cleanup request
    // The actual Firestore cleanup will happen client-side or via Cloud Functions
    res.json({ success: true, message: 'Cleanup acknowledged' })
  } catch (error) {
    console.error('Error handling cleanup request:', error)
    res.status(500).json({ error: 'Cleanup failed' })
  }
})

// Webhook endpoint for Stripe events (handles both test and live)
app.post('/api/webhook', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature']
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  let event

  try {
    // Determine which Stripe instance to use based on the event
    const stripe = req.body.toString().includes('test') ? stripeTest : stripeLive
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  const isTestEvent = event.livemode === false

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object
      console.log(`${isTestEvent ? '🟡 TEST' : '🔴 LIVE'} Payment succeeded:`, paymentIntent.id)
      break
    }
    case 'payment_intent.payment_failed': {
      const failedPayment = event.data.object
      console.log(`${isTestEvent ? '🟡 TEST' : '🔴 LIVE'} Payment failed:`, failedPayment.id)
      break
    }
    default:
      console.log(`${isTestEvent ? '🟡 TEST' : '🔴 LIVE'} Unhandled event type ${event.type}`)
  }

  res.json({received: true})
})

// Error handling middleware
app.use((error, req, res, _next) => {
  console.error('Server error:', error)
  res.status(500).json({ 
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : undefined
  })
})

// Start server
app.listen(port, () => {
  console.log(`🚀 Utspring Atelier Payment Server running on port ${port}`)
  console.log(`📍 Health check: http://localhost:${port}/api/health`)
  console.log(`💳 Stripe API Version: ${stripeLive.VERSION}`)
  console.log(`🔴 Live mode: ${!!process.env.STRIPE_SECRET_KEY}`)
  console.log(`🟡 Test mode: ${!!process.env.STRIPE_TEST_SECRET_KEY}`)
  console.log(`📧 Email configured: ${!!(process.env.EMAIL_USER && process.env.EMAIL_PASS)}`)
  console.log(`Firebase Admin: ${admin.apps.length > 0 ? 'Configured' : 'Not configured'}`)
})

export default app