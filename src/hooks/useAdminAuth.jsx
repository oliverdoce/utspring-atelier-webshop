import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './useFirebaseAuth.jsx'
import { getUserProfile } from '../services/firebaseService.js'

const AdminAuthContext = createContext()

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext)
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider')
  }
  return context
}

export const AdminAuthProvider = ({ children }) => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [adminProfile, setAdminProfile] = useState(null)

  const checkAdminStatus = useCallback(async () => {
    console.log("useAdminAuth: checkAdminStatus initiated")
    setIsLoading(true)
    
    if (authLoading) {
      console.log("useAdminAuth: Auth still loading, waiting...")
      return
    }

    if (!isAuthenticated || !user) {
      console.log("useAdminAuth: Not authenticated or no user. isAuthenticated:", isAuthenticated, "user:", user)
      setIsAdmin(false)
      setAdminProfile(null)
      setIsLoading(false)
      return
    }

    console.log("useAdminAuth: User authenticated. User object:", user)
    if (!user || !user.id) {
      console.log("useAdminAuth: User object or ID is missing after authentication.")
      setIsAdmin(false)
      setAdminProfile(null)
      setIsLoading(false)
      return
    }
    console.log("useAdminAuth: Fetching profile for ID:", user.id)
    try {
      const profileResult = await getUserProfile(user.id)
      
      if (profileResult.success) {
        const profile = profileResult.data
        console.log("useAdminAuth: User profile from Firestore:", profile)
        
        const userIsAdmin = profile.role === "admin" || profile.isAdmin === true
        console.log("useAdminAuth: Calculated userIsAdmin:", userIsAdmin)
        
        setIsAdmin(userIsAdmin)
        setAdminProfile(userIsAdmin ? profile : null)
      } else {
        console.log("useAdminAuth: User profile not found in Firestore. Error:", profileResult.error)
        setIsAdmin(false)
        setAdminProfile(null)
      }
    } catch (error) {
      console.error("useAdminAuth: Error checking admin status:", error)
      setIsAdmin(false)
      setAdminProfile(null)
    } finally {
      setIsLoading(false)
      console.log("useAdminAuth: checkAdminStatus finished")
    }
  }, [user, isAuthenticated, authLoading])

  useEffect(() => {
    checkAdminStatus()
  }, [checkAdminStatus])

  const value = {
    isAdmin,
    isLoading: isLoading || authLoading,
    adminProfile,
    user,
    isAuthenticated,
    checkAdminStatus
  }

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  )
}
