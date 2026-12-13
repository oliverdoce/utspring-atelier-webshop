import { useState, useEffect, useCallback, useRef } from 'react'
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth'
import { doc, deleteDoc } from 'firebase/firestore'
import { auth, db, firebaseConfigured } from '../config/firebase.js'

const GUEST_SESSION_KEY = 'utspring_guest_session'
const GUEST_LAST_ACTIVITY_KEY = 'utspring_guest_last_activity'
const INACTIVITY_TIMEOUT = 30 * 60 * 1000 // 30 minutes of inactivity
const ACTIVITY_CHECK_INTERVAL = 60 * 1000 // Check every minute

export const useGuestSession = () => {
  const [guestId, setGuestId] = useState(null)
  const [isGuest, setIsGuest] = useState(false)
  const [isExpired, setIsExpired] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const activityCheckInterval = useRef(null)

  // Initialize - restore existing session if valid
  useEffect(() => {
    if (!firebaseConfigured) {
      setIsInitializing(false)
      return undefined
    }
    console.log('🔍 Checking for existing guest session...')
    
    // Listen to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.isAnonymous) {
        // User is signed in anonymously
        console.log('✅ Anonymous user authenticated:', user.uid)
        
        const storedSession = localStorage.getItem(GUEST_SESSION_KEY)
        const lastActivity = localStorage.getItem(GUEST_LAST_ACTIVITY_KEY)
        
        // Check if session expired due to inactivity
        if (lastActivity) {
          const timeSinceActivity = Date.now() - parseInt(lastActivity, 10)
          
          if (timeSinceActivity > INACTIVITY_TIMEOUT) {
            console.log('⏰ Guest session expired due to inactivity')
            await cleanupGuestSessionSync(user.uid)
            setIsInitializing(false)
            return
          }
        }
        
        // Session is still valid - restore it
        setGuestId(user.uid)
        setIsGuest(true)
        updateLastActivity()
        
        // Save session data to localStorage
        const sessionData = {
          guestId: user.uid,
          createdAt: storedSession ? JSON.parse(storedSession).createdAt : Date.now(),
          type: 'guest',
          isAnonymous: true
        }
        localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(sessionData))
        
        // Start activity monitoring for existing session
        startActivityMonitoring()
        setIsInitializing(false)
      } else if (user && !user.isAnonymous) {
        // User is signed in with a real account (not a guest)
        console.log('ℹ️ User is authenticated (not a guest)')
        setIsGuest(false)
        setGuestId(null)
        setIsInitializing(false)
      } else {
        // No user is signed in
        console.log('ℹ️ No existing guest session - user can browse or create session when needed')
        setIsGuest(false)
        setGuestId(null)
        setIsInitializing(false)
      }
    })

    // Cleanup on unmount
    return () => {
      unsubscribe()
      stopActivityMonitoring()
    }
  }, [])

  // Track user activity
  useEffect(() => {
    if (!guestId) return

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click']
    
    const handleActivity = () => {
      updateLastActivity()
    }

    activityEvents.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true })
    })

    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, handleActivity)
      })
    }
  }, [guestId])

  const createGuestSession = useCallback(async () => {
    try {
      console.log('🆕 Creating new guest session with Firebase Anonymous Auth...')
      
      // Sign in anonymously with Firebase
      const userCredential = await signInAnonymously(auth)
      const newGuestId = userCredential.user.uid
      
      const sessionData = {
        guestId: newGuestId,
        createdAt: Date.now(),
        type: 'guest',
        isAnonymous: true
      }

      console.log('✅ Anonymous user created:', newGuestId)
      
      // Save to localStorage
      localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(sessionData))
      updateLastActivity()

      setGuestId(newGuestId)
      setIsGuest(true)
      setIsExpired(false)

      // Start activity monitoring when session is created
      startActivityMonitoring()

      return newGuestId
    } catch (error) {
      console.error('❌ Error creating anonymous session:', error)
      throw error
    }
  }, [])

  const updateLastActivity = useCallback(() => {
    localStorage.setItem(GUEST_LAST_ACTIVITY_KEY, Date.now().toString())
  }, [])

  const checkSessionExpiry = useCallback(() => {
    const lastActivity = localStorage.getItem(GUEST_LAST_ACTIVITY_KEY)
    
    if (!lastActivity) return

    const timeSinceActivity = Date.now() - parseInt(lastActivity, 10)
    
    if (timeSinceActivity > INACTIVITY_TIMEOUT) {
      console.log('⏰ Session expired due to inactivity')
      const currentSession = localStorage.getItem(GUEST_SESSION_KEY)
      if (currentSession) {
        try {
          const sessionData = JSON.parse(currentSession)
          cleanupGuestSessionSync(sessionData.guestId)
        } catch (error) {
          console.error('Error parsing session for cleanup:', error)
        }
      }
      setIsExpired(true)
      setIsGuest(false)
      setGuestId(null)
      stopActivityMonitoring()
    }
  }, [])

  const startActivityMonitoring = useCallback(() => {
    if (activityCheckInterval.current) return

    activityCheckInterval.current = setInterval(() => {
      checkSessionExpiry()
    }, ACTIVITY_CHECK_INTERVAL)
  }, [checkSessionExpiry])

  const stopActivityMonitoring = useCallback(() => {
    if (activityCheckInterval.current) {
      clearInterval(activityCheckInterval.current)
      activityCheckInterval.current = null
    }
  }, [])

  const cleanupGuestSessionSync = useCallback(async (sessionId) => {
    const idToClean = sessionId || guestId

    if (!idToClean) return

    try {
      console.log('🗑️ Cleaning up guest session:', idToClean)
      
      // Clear storage
      localStorage.removeItem(GUEST_SESSION_KEY)
      localStorage.removeItem(GUEST_LAST_ACTIVITY_KEY)
      localStorage.removeItem('utspring_cart')
      localStorage.removeItem('utspring_favorites')

      // Sign out from Firebase (deletes anonymous account)
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        await auth.signOut()
      }

      console.log('✅ Guest session cleaned up')
    } catch (error) {
      console.error('❌ Error cleaning up guest session:', error)
    }
  }, [guestId])

  const clearGuestSession = useCallback(async () => {
    if (!guestId) return

    try {
      console.log('👋 Clearing guest session:', guestId)
      
      // Clear storage
      localStorage.removeItem(GUEST_SESSION_KEY)
      localStorage.removeItem(GUEST_LAST_ACTIVITY_KEY)
      localStorage.removeItem('utspring_cart')
      localStorage.removeItem('utspring_favorites')

      // Clear Firestore data
      await deleteGuestDataFromFirestore(guestId)

      // Sign out from Firebase
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        await auth.signOut()
      }

      setGuestId(null)
      setIsGuest(false)
      setIsExpired(false)
      
      // Stop monitoring
      stopActivityMonitoring()

      console.log('✅ Guest session cleared')
    } catch (error) {
      console.error('❌ Error clearing guest session:', error)
    }
  }, [guestId, stopActivityMonitoring])

  const getTimeUntilExpiry = useCallback(() => {
    const lastActivity = localStorage.getItem(GUEST_LAST_ACTIVITY_KEY)
    if (!lastActivity) return 0

    const timeSinceActivity = Date.now() - parseInt(lastActivity, 10)
    const remaining = INACTIVITY_TIMEOUT - timeSinceActivity

    return Math.max(0, remaining)
  }, [])

  const getGuestSessionData = useCallback(() => {
    const sessionData = localStorage.getItem(GUEST_SESSION_KEY)
    if (sessionData) {
      try {
        return JSON.parse(sessionData)
      } catch (error) {
        console.error('Error parsing guest session data:', error)
        return null
      }
    }
    return null
  }, [])

  const updateGuestSession = useCallback((additionalData) => {
    const existingSession = getGuestSessionData()
    if (existingSession) {
      const updatedSession = {
        ...existingSession,
        ...additionalData,
        updatedAt: Date.now()
      }
      localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(updatedSession))
    }
  }, [getGuestSessionData])

  return {
    guestId,
    isGuest,
    isExpired,
    isInitializing,
    createGuestSession,
    clearGuestSession,
    getGuestSessionData,
    updateGuestSession,
    getTimeUntilExpiry,
    updateLastActivity
  }
}

// Helper function to delete guest data from Firestore
async function deleteGuestDataFromFirestore(guestId) {
  try {

    console.log('🗑️ Deleting Firestore data for guest:', guestId)

    // Delete guest cart
    try {
      await deleteDoc(doc(db, 'guest_carts', guestId))
      console.log('✅ Deleted guest cart from Firestore')
    } catch (error) {
      if (error.code !== 'not-found') {
        console.error('Error deleting cart:', error)
      }
    }

    // Delete guest favorites
    try {
      await deleteDoc(doc(db, 'guest_favorites', guestId))
      console.log('✅ Deleted guest favorites from Firestore')
    } catch (error) {
      if (error.code !== 'not-found') {
        console.error('Error deleting favorites:', error)
      }
    }

    console.log('ℹ️ Guest orders preserved for business records')
    
  } catch (error) {
    console.error('❌ Error in deleteGuestDataFromFirestore:', error)
    throw error
  }
}
