import { createContext, useContext, useState, useEffect } from 'react'
import { auth, googleProvider, db, firebaseConfigured } from '../config/firebase.js'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth'
import { createUserProfile, getUserProfile, deleteUserProfile, updateLastLogin } from '../services/firebaseService.js'
import { doc, updateDoc, serverTimestamp, getDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { useGuestSession } from './useGuestSession.js'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const { guestId, isGuest, createGuestSession, clearGuestSession, getTimeUntilExpiry, updateLastActivity } = useGuestSession()

  useEffect(() => {
    if (!firebaseConfigured) {
      setIsLoading(false)
      return undefined
    }
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !firebaseUser.isAnonymous) {
        // Always get fresh user profile from Firestore
        let userProfile = await getUserProfile(firebaseUser.uid)
        
        // If no profile exists, create one
        if (!userProfile.success) {
          const newUserData = {
            name: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Guest'),
            email: firebaseUser.email,
            phone: '',
            address: {
              street: '',
              city: '',
              postalCode: '',
              country: 'Sverige'
            },
            preferences: {
              newsletter: true,
              sms: false
            },
            isGoogleUser: firebaseUser.providerData.some(provider => provider.providerId === 'google.com')
          }
          
          const createResult = await createUserProfile(firebaseUser.uid, newUserData)
          if (createResult.success) {
            // Get the created profile with timestamps
            userProfile = await getUserProfile(firebaseUser.uid)
          }
        } else if (userProfile.success && userProfile.data) {
          // Check if existing user needs lastLogin migration
          if (!userProfile.data.lastLogin) {
            try {
              const userRef = doc(db, 'users', firebaseUser.uid)
              await updateDoc(userRef, {
                lastLogin: userProfile.data.createdAt || serverTimestamp(),
                updatedAt: serverTimestamp()
              })
              // Refresh profile after migration
              userProfile = await getUserProfile(firebaseUser.uid)
            } catch (error) {
              console.warn('Could not migrate user lastLogin:', error)
            }
          }
        }
        
        const userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          name: userProfile.success ? userProfile.data.name : (firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Guest')),
          avatar: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Guest'))}&background=14233b&color=fff`,
          profile: userProfile.success ? userProfile.data : null,
          isGoogleUser: firebaseUser.providerData.some(provider => provider.providerId === 'google.com')
        }
        
        setUser(userData)
        setIsAuthenticated(true)
        localStorage.setItem('utspring_user', JSON.stringify(userData))
      } else {
        setUser(null)
        setIsAuthenticated(false)
        localStorage.removeItem('utspring_user')
      }
      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Migrate guest data to user account
  const migrateGuestDataToUser = async (newUserId) => {
    if (!guestId) {
      console.log('No guest session to migrate')
      return { success: true }
    }

    let cartMigrated = false
    let favoritesMigrated = false
    let errors = []

    console.log('🔄 Migrating guest data to user account...')
    console.log('🔍 Guest ID:', guestId)
    console.log('🔍 New User ID:', newUserId)

    // Migrate cart
    try {
      const guestCartDoc = await getDoc(doc(db, 'guest_carts', guestId))
      if (guestCartDoc.exists()) {
        console.log('📦 Found guest cart to migrate')
        const guestCart = guestCartDoc.data()
        
        // Get existing user profile to merge cart
        const userRef = doc(db, 'users', newUserId)
        const userDoc = await getDoc(userRef)
        let existingCart = []
        
        if (userDoc.exists()) {
          existingCart = userDoc.data().cart || []
        }

        // Merge carts (avoid duplicates)
        const mergedCart = [...existingCart]
        const guestCartItems = guestCart.cartItems || []
        
        guestCartItems.forEach(guestItem => {
          const existingIndex = mergedCart.findIndex(item => item.id === guestItem.id)
          if (existingIndex >= 0) {
            mergedCart[existingIndex].quantity += guestItem.quantity
          } else {
            mergedCart.push(guestItem)
          }
        })

        // Update user's cart in users collection
        await updateDoc(userRef, {
          cart: mergedCart,
          cartUpdatedAt: serverTimestamp()
        })
        console.log('✅ Cart data merged to user profile')

        // Try to delete guest cart (non-critical)
        try {
          await deleteDoc(doc(db, 'guest_carts', guestId))
          console.log('🗑️ Guest cart deleted')
        } catch (deleteError) {
          console.warn('⚠️ Could not delete guest cart (non-critical):', deleteError.message)
          errors.push(`Cart cleanup: ${deleteError.message}`)
        }

        cartMigrated = true
        console.log('✅ Cart migrated successfully')
      } else {
        console.log('ℹ️ No guest cart to migrate')
      }
    } catch (error) {
      console.error('❌ Error migrating cart:', error)
      errors.push(`Cart migration: ${error.message}`)
    }

    // Migrate favorites
    try {
      const guestFavDoc = await getDoc(doc(db, 'guest_favorites', guestId))
      if (guestFavDoc.exists()) {
        console.log('⭐ Found guest favorites to migrate')
        const guestFavorites = guestFavDoc.data()
        
        // Get existing user profile to merge favorites
        const userRef = doc(db, 'users', newUserId)
        const userDoc = await getDoc(userRef)
        let existingFavorites = []
        
        if (userDoc.exists()) {
          existingFavorites = userDoc.data().favoriteProducts || []
        }

        // Merge favorites (avoid duplicates by comparing IDs)
        const mergedFavorites = [...existingFavorites]
        const guestFavoriteItems = guestFavorites.favoriteProducts || []
        
        guestFavoriteItems.forEach(guestFavItem => {
          // Check if this favorite already exists by comparing IDs
          const isDuplicate = mergedFavorites.some(existingFav => {
            // Handle both string IDs and object favorites
            const existingId = typeof existingFav === 'string' ? existingFav : existingFav.id
            const guestId = typeof guestFavItem === 'string' ? guestFavItem : guestFavItem.id
            return existingId === guestId
          })
          
          if (!isDuplicate) {
            mergedFavorites.push(guestFavItem)
          }
        })

        // Update user's favorites in users collection
        await updateDoc(userRef, {
          favoriteProducts: mergedFavorites,
          favoritesUpdatedAt: serverTimestamp()
        })
        console.log('✅ Favorites data merged to user profile')

        // Try to delete guest favorites (non-critical)
        try {
          await deleteDoc(doc(db, 'guest_favorites', guestId))
          console.log('🗑️ Guest favorites deleted')
        } catch (deleteError) {
          console.warn('⚠️ Could not delete guest favorites (non-critical):', deleteError.message)
          errors.push(`Favorites cleanup: ${deleteError.message}`)
        }

        favoritesMigrated = true
        console.log('✅ Favorites migrated successfully')
      } else {
        console.log('ℹ️ No guest favorites to migrate')
      }
    } catch (error) {
      console.error('❌ Error migrating favorites:', error)
      errors.push(`Favorites migration: ${error.message}`)
    }

    // Migrate orders
    let ordersMigrated = false
    try {
      console.log('📦 Attempting to query guest orders...')
      console.log('🔍 Query parameters:', { guestId, isGuestOrder: true })
      
      // Query all orders for this guest
      const ordersQuery = query(
        collection(db, 'orders'),
        where('guestId', '==', guestId),
        where('isGuestOrder', '==', true)
      )
      
      console.log('📦 Executing Firestore query...')
      const ordersSnapshot = await getDocs(ordersQuery)
      console.log(`📦 Query completed. Found ${ordersSnapshot.size} order(s)`)
      
      if (!ordersSnapshot.empty) {
        console.log(`📦 Found ${ordersSnapshot.size} guest order(s) to migrate`)
        
        // Get the new user's email from Firestore
        const userDoc = await getDoc(doc(db, 'users', newUserId))
        const userEmail = userDoc.exists() ? userDoc.data().email : null
        console.log(`📧 New user email: ${userEmail}`)
        
        // Update each order to link to the new user
        const updatePromises = ordersSnapshot.docs.map(orderDoc => {
          const updateData = {
            userId: newUserId,
            isGuestOrder: false,
            migratedAt: serverTimestamp(),
            originalGuestId: guestId
          }
          
          // Add email if available
          if (userEmail) {
            updateData.customerEmail = userEmail
            updateData['billingAddress.email'] = userEmail
          }
          
          return updateDoc(doc(db, 'orders', orderDoc.id), updateData)
        })
        
        await Promise.all(updatePromises)
        console.log(`✅ Migrated ${ordersSnapshot.size} order(s) to user account`)
        
        // Calculate statistics from migrated orders
        let totalSpent = 0
        ordersSnapshot.docs.forEach(orderDoc => {
          const orderData = orderDoc.data()
          if (orderData.total) {
            totalSpent += orderData.total
          }
        })
        
        // Update user statistics
        const userRef = doc(db, 'users', newUserId)
        await updateDoc(userRef, {
          orderCount: ordersSnapshot.size,
          totalSpent: totalSpent,
          lastOrderDate: serverTimestamp()
        })
        console.log(`📊 Updated user statistics: ${ordersSnapshot.size} orders, ${totalSpent} kr total`)
        
        ordersMigrated = true
      } else {
        console.log('ℹ️ No guest orders to migrate')
      }
    } catch (error) {
      console.error('❌ Error migrating orders:', error)
      errors.push(`Orders migration: ${error.message}`)
    }

    // Clean up guest session (always try this)
    try {
      await clearGuestSession()
      console.log('🧹 Guest session cleared')
    } catch (error) {
      console.warn('⚠️ Could not clear guest session:', error.message)
      errors.push(`Session cleanup: ${error.message}`)
    }

    // Summary
    if (cartMigrated || favoritesMigrated || ordersMigrated) {
      console.log('✅ Guest data migration completed successfully')
      if (errors.length > 0) {
        console.warn('⚠️ Some cleanup operations failed (non-critical):', errors)
      }
      return { success: true, warnings: errors }
    } else if (errors.length > 0) {
      console.error('❌ Guest data migration failed:', errors)
      return { success: false, error: errors.join('; ') }
    } else {
      console.log('ℹ️ No guest data to migrate')
      return { success: true }
    }
  }

  const login = async (email, password) => {
    setIsLoading(true)
    
    try {
      const result = await signInWithEmailAndPassword(auth, email, password)
      
      // Migrate guest data if exists
      if (guestId) {
        // Wait a moment for Firebase Auth state to propagate
        await new Promise(resolve => setTimeout(resolve, 1000))
        await migrateGuestDataToUser(result.user.uid)
      }
      
      // Update last login after successful login
      await updateLastLogin(result.user.uid)
      return { success: true, user: result.user }
    } catch (error) {
      console.error('Login error:', error)
      let errorMessage = 'Inloggning misslyckades'
      
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = 'Ingen användare hittades med denna e-postadress'
          break
        case 'auth/wrong-password':
          errorMessage = 'Felaktigt lösenord'
          break
        case 'auth/invalid-email':
          errorMessage = 'Ogiltig e-postadress'
          break
        case 'auth/invalid-credential':
          errorMessage = 'Felaktig e-postadress eller lösenord'
          break
        case 'auth/user-disabled':
          errorMessage = 'Detta konto har inaktiverats'
          break
        case 'auth/too-many-requests':
          errorMessage = 'För många inloggningsförsök. Försök igen senare'
          break
        case 'auth/network-request-failed':
          errorMessage = 'Nätverksfel. Kontrollera din internetanslutning'
          break
        default:
          errorMessage = 'Inloggning misslyckades. Kontrollera dina uppgifter och försök igen'
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithGoogle = async () => {
    setIsLoading(true)
    
    try {
      const result = await signInWithPopup(auth, googleProvider)
      
      // Migrate guest data if exists
      if (guestId) {
        // Wait a moment for Firebase Auth state to propagate
        await new Promise(resolve => setTimeout(resolve, 1000))
        await migrateGuestDataToUser(result.user.uid)
      }
      
      // Update last login after successful Google login
      await updateLastLogin(result.user.uid)
      return { success: true, user: result.user }
    } catch (error) {
      console.error('Google login error:', error)
      let errorMessage = 'Google-inloggning misslyckades'
      
      switch (error.code) {
        case 'auth/popup-closed-by-user':
          errorMessage = 'Inloggning avbröts'
          break
        case 'auth/popup-blocked':
          errorMessage = 'Popup blockerades av webbläsaren'
          break
        default:
          errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData) => {
    setIsLoading(true)
    
    try {
      const result = await createUserWithEmailAndPassword(auth, userData.email, userData.password)
      
      // Update the user profile with the name
      await updateProfile(result.user, {
        displayName: userData.name
      })
      
      // Create user profile in Firestore
      const profileData = {
        name: userData.name,
        email: userData.email,
        phone: userData.phone || '',
        address: {
          street: '',
          city: '',
          postalCode: '',
          country: 'Sverige'
        },
        preferences: {
          newsletter: userData.newsletter || false,
          sms: false
        }
      }
      
      await createUserProfile(result.user.uid, profileData)
      
      // Migrate guest data if exists
      if (guestId) {
        // Wait a moment for Firebase Auth state to propagate
        await new Promise(resolve => setTimeout(resolve, 1000))
        await migrateGuestDataToUser(result.user.uid)
      }
      
      return { success: true, user: result.user }
    } catch (error) {
      console.error('Registration error:', error)
      let errorMessage = 'Registrering misslyckades'
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'E-postadressen används redan'
          break
        case 'auth/weak-password':
          errorMessage = 'Lösenordet är för svagt'
          break
        case 'auth/invalid-email':
          errorMessage = 'Ogiltig e-postadress'
          break
        default:
          errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await signOut(auth)
      // Clear guest session when logging out
      await clearGuestSession()
      return { success: true }
    } catch (error) {
      console.error('Logout error:', error)
      return { success: false, error: 'Utloggning misslyckades' }
    }
  }

  const changePassword = async (currentPassword, newPassword) => {
    try {
      if (!auth.currentUser) {
        return { success: false, error: 'Ingen användare inloggad' }
      }

      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(
        auth.currentUser.email,
        currentPassword
      )
      
      await reauthenticateWithCredential(auth.currentUser, credential)
      await updatePassword(auth.currentUser, newPassword)
      
      return { success: true, message: 'Lösenordet har ändrats' }
    } catch (error) {
      console.error('Change password error:', error)
      let errorMessage = 'Kunde inte ändra lösenord'
      
      switch (error.code) {
        case 'auth/wrong-password':
          errorMessage = 'Nuvarande lösenord är felaktigt'
          break
        case 'auth/weak-password':
          errorMessage = 'Det nya lösenordet är för svagt'
          break
        case 'auth/requires-recent-login':
          errorMessage = 'Du måste logga in igen för att ändra lösenord'
          break
        default:
          errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    }
  }

  const deleteAccount = async (password = null) => {
    try {
      if (!auth.currentUser) {
        return { success: false, error: 'Ingen användare inloggad' }
      }

      const userId = auth.currentUser.uid
      const isGoogleUser = auth.currentUser.providerData.some(provider => provider.providerId === 'google.com')

      // Re-authenticate user before deleting account (only for email/password users)
      if (!isGoogleUser && password) {
        const credential = EmailAuthProvider.credential(
          auth.currentUser.email,
          password
        )
        await reauthenticateWithCredential(auth.currentUser, credential)
      } else if (!isGoogleUser && !password) {
        return { success: false, error: 'Lösenord krävs för att radera konto' }
      }
      
      // Delete user data from Firestore first
      const userEmail = auth.currentUser?.email || 'unknown@example.com'
      const deleteResult = await deleteUserProfile(userId, userEmail)
      if (!deleteResult.success) {
        return { success: false, error: 'Kunde inte radera användardata' }
      }
      
      // Delete Firebase Auth user
      await deleteUser(auth.currentUser)
      
      return { success: true, message: 'Kontot har raderats' }
    } catch (error) {
      console.error('Delete account error:', error)
      let errorMessage = 'Kunde inte radera konto'
      
      switch (error.code) {
        case 'auth/wrong-password':
          errorMessage = 'Felaktigt lösenord'
          break
        case 'auth/requires-recent-login':
          errorMessage = 'Du måste logga in igen för att radera kontot'
          break
        default:
          errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    }
  }

  const updateUser = async (updatedData) => {
    try {
      const updatedUser = {
        ...user,
        ...updatedData
      }
      setUser(updatedUser)
      localStorage.setItem('utspring_user', JSON.stringify(updatedUser))
      return { success: true }
    } catch (error) {
      console.error('Error updating user:', error)
      return { success: false, error: error.message }
    }
  }

  const continueAsGuest = () => {
    const newGuestId = createGuestSession()
    return { success: true, guestId: newGuestId }
  }

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    loginWithGoogle,
    register,
    logout,
    changePassword,
    deleteAccount,
    updateUser,
    guestId,
    isGuest,
    continueAsGuest,
    clearGuestSession,
    migrateGuestDataToUser,
    getTimeUntilExpiry,
    updateLastActivity
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

