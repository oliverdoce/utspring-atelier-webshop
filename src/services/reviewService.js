import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  addDoc,
  serverTimestamp,
  increment
} from 'firebase/firestore'
import { db, auth } from '../config/firebase.js'

// ==================== CUSTOMER REVIEW FUNCTIONS ====================

// Check if user has purchased this product (verified purchase)
export const hasVerifiedPurchase = async (productId) => {
  try {
    const user = auth.currentUser
    if (!user) return false

    // Check if user has any completed orders with this product
    const ordersRef = collection(db, 'orders')
    const q = query(
      ordersRef,
      where('userId', '==', user.uid),
      where('status', 'in', ['completed', 'delivered'])
    )
    
    const querySnapshot = await getDocs(q)
    
    // Check if any order contains this product
    for (const orderDoc of querySnapshot.docs) {
      const orderData = orderDoc.data()
      const hasProduct = orderData.items?.some(item => item.id === productId)
      if (hasProduct) {
        return true
      }
    }
    
    return false
  } catch (error) {
    console.error('Error checking verified purchase:', error)
    return false
  }
}

// Check if user can review this product
export const canUserReview = async (productId) => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { canReview: false, reason: 'Du måste vara inloggad för att lämna en recension.' }
    }

    // Check if user has already reviewed this product
    const reviewsRef = collection(db, 'reviews')
    const existingReviewQuery = query(
      reviewsRef,
      where('productId', '==', productId),
      where('userId', '==', user.uid)
    )
    
    const existingReviews = await getDocs(existingReviewQuery)
    if (!existingReviews.empty) {
      return { canReview: false, reason: 'Du har redan lämnat en recension för denna produkt.' }
    }

    // Check if user has purchased this product
    const hasPurchased = await hasVerifiedPurchase(productId)
    if (!hasPurchased) {
      return { canReview: false, reason: '' }
    }

    // Alt. meddelande: Du måste ha köpt produkten för att kunna recensera den.

    return { canReview: true }
  } catch (error) {
    console.error('Error checking if user can review:', error)
    return { canReview: false, reason: 'Ett fel uppstod. Försök igen senare.' }
  }
}

// Submit a new review
export const submitReview = async (productId, rating, title, comment) => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { success: false, error: 'Du måste vara inloggad' }
    }

    // Get user data
    const userDoc = await getDoc(doc(db, 'users', user.uid))
    const userData = userDoc.data()

    // Check if user can review
    const canReview = await canUserReview(productId)
    if (!canReview.canReview) {
      return { success: false, error: canReview.reason }
    }

    // Create review document
    const reviewData = {
      productId,
      userId: user.uid,
      userName: userData?.displayName || user.displayName || 'Anonym',
      userEmail: user.email,
      rating: Number(rating),
      title: title.trim(),
      comment: comment.trim(),
      isVerifiedPurchase: true,
      status: 'pending', // Requires admin approval
      helpful: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }

    const reviewsRef = collection(db, 'reviews')
    const docRef = await addDoc(reviewsRef, reviewData)

    console.log('✅ Review submitted successfully:', docRef.id)
    return { 
      success: true, 
      reviewId: docRef.id,
      message: 'Tack för din recension! Den kommer att granskas av en administratör innan den publiceras.'
    }
  } catch (error) {
    console.error('Error submitting review:', error)
    return { success: false, error: error.message }
  }
}

// Get all reviews for a product
export const getProductReviews = async (productId, sortBy = 'newest', filterStars = null) => {
  try {
    const reviewsRef = collection(db, 'reviews')
    
    // Base query - only approved reviews
    let constraints = [
      where('productId', '==', productId),
      where('status', '==', 'approved')
    ]

    // Add star filter if specified
    if (filterStars) {
      constraints.push(where('rating', '==', Number(filterStars)))
    }

    // Add sorting
    switch (sortBy) {
      case 'newest':
        constraints.push(orderBy('createdAt', 'desc'))
        break
      case 'oldest':
        constraints.push(orderBy('createdAt', 'asc'))
        break
      case 'highest':
        constraints.push(orderBy('rating', 'desc'))
        constraints.push(orderBy('createdAt', 'desc'))
        break
      case 'lowest':
        constraints.push(orderBy('rating', 'asc'))
        constraints.push(orderBy('createdAt', 'desc'))
        break
      case 'helpful':
        constraints.push(orderBy('helpful', 'desc'))
        constraints.push(orderBy('createdAt', 'desc'))
        break
      default:
        constraints.push(orderBy('createdAt', 'desc'))
    }

    const q = query(reviewsRef, ...constraints)
    const querySnapshot = await getDocs(q)
    
    const reviews = []
    querySnapshot.forEach((doc) => {
      reviews.push({
        id: doc.id,
        ...doc.data()
      })
    })

    return { success: true, data: reviews }
  } catch (error) {
    console.error('Error getting product reviews:', error)
    return { success: false, error: error.message, data: [] }
  }
}

// Get review summary for a product
export const getReviewSummary = async (productId) => {
  try {
    const reviewsRef = collection(db, 'reviews')
    const q = query(
      reviewsRef,
      where('productId', '==', productId),
      where('status', '==', 'approved')
    )
    
    const querySnapshot = await getDocs(q)
    
    let totalRating = 0
    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    
    querySnapshot.forEach((doc) => {
      const review = doc.data()
      totalRating += review.rating
      ratingDistribution[review.rating]++
    })
    
    const reviewCount = querySnapshot.size
    const averageRating = reviewCount > 0 ? (totalRating / reviewCount).toFixed(1) : 0
    
    return {
      success: true,
      data: {
        reviewCount,
        averageRating: Number(averageRating),
        ratingDistribution
      }
    }
  } catch (error) {
    console.error('Error getting review summary:', error)
    return { 
      success: false, 
      error: error.message,
      data: { reviewCount: 0, averageRating: 0, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } }
    }
  }
}

// Update own review
export const updateReview = async (reviewId, updates) => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { success: false, error: 'Du måste vara inloggad' }
    }

    const reviewRef = doc(db, 'reviews', reviewId)
    const reviewDoc = await getDoc(reviewRef)
    
    if (!reviewDoc.exists()) {
      return { success: false, error: 'Recensionen hittades inte' }
    }

    const reviewData = reviewDoc.data()
    
    // Check if user owns this review
    if (reviewData.userId !== user.uid) {
      return { success: false, error: 'Du kan bara redigera dina egna recensioner' }
    }

    // Update review
    await updateDoc(reviewRef, {
      ...updates,
      updatedAt: serverTimestamp(),
      status: 'pending' // Require re-approval after edit
    })

    return { success: true, message: 'Recensionen har uppdaterats och väntar på godkännande.' }
  } catch (error) {
    console.error('Error updating review:', error)
    return { success: false, error: error.message }
  }
}

// Delete own review
export const deleteReview = async (reviewId) => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { success: false, error: 'Du måste vara inloggad' }
    }

    const reviewRef = doc(db, 'reviews', reviewId)
    const reviewDoc = await getDoc(reviewRef)
    
    if (!reviewDoc.exists()) {
      return { success: false, error: 'Recensionen hittades inte' }
    }

    const reviewData = reviewDoc.data()
    
    // Check if user owns this review
    if (reviewData.userId !== user.uid) {
      return { success: false, error: 'Du kan bara ta bort dina egna recensioner' }
    }

    await deleteDoc(reviewRef)

    // Update product rating
    await updateProductRating(reviewData.productId)

    return { success: true, message: 'Recensionen har tagits bort.' }
  } catch (error) {
    console.error('Error deleting review:', error)
    return { success: false, error: error.message }
  }
}

// Check if user has already marked this review as helpful (localStorage)
export const hasMarkedHelpful = (reviewId) => {
  try {
    const helpfulReviews = JSON.parse(localStorage.getItem('helpfulReviews') || '[]')
    return helpfulReviews.includes(reviewId)
  } catch {
    return false
  }
}

// Mark review as helpful in localStorage
const markHelpfulLocally = (reviewId) => {
  try {
    const helpfulReviews = JSON.parse(localStorage.getItem('helpfulReviews') || '[]')
    if (!helpfulReviews.includes(reviewId)) {
      helpfulReviews.push(reviewId)
      localStorage.setItem('helpfulReviews', JSON.stringify(helpfulReviews))
    }
  } catch (error) {
    console.error('Error saving to localStorage:', error)
  }
}

// Mark review as helpful
export const markReviewHelpful = async (reviewId) => {
  try {
    // Check if user has already marked this review as helpful
    if (hasMarkedHelpful(reviewId)) {
      return { 
        success: false, 
        error: 'Du har redan markerat denna recension som hjälpsam',
        alreadyMarked: true
      }
    }

    // Increment helpful count in Firestore
    const reviewRef = doc(db, 'reviews', reviewId)
    await updateDoc(reviewRef, {
      helpful: increment(1)
    })

    // Mark as helpful in localStorage
    markHelpfulLocally(reviewId)

    return { success: true }
  } catch (error) {
    console.error('Error marking review as helpful:', error)
    return { success: false, error: error.message }
  }
}

// ==================== ADMIN REVIEW FUNCTIONS ====================

// Get all reviews (admin only)
export const getAllReviews = async (statusFilter = 'all') => {
  try {
    const reviewsRef = collection(db, 'reviews')
    
    let q
    if (statusFilter === 'all') {
      q = query(reviewsRef, orderBy('createdAt', 'desc'))
    } else {
      q = query(
        reviewsRef,
        where('status', '==', statusFilter),
        orderBy('createdAt', 'desc')
      )
    }
    
    const querySnapshot = await getDocs(q)
    
    const reviews = []
    querySnapshot.forEach((doc) => {
      reviews.push({
        id: doc.id,
        ...doc.data()
      })
    })

    return { success: true, data: reviews }
  } catch (error) {
    console.error('Error getting all reviews:', error)
    return { success: false, error: error.message, data: [] }
  }
}

// Get pending reviews (admin only)
export const getPendingReviews = async () => {
  return await getAllReviews('pending')
}

// Approve review (admin only)
export const approveReview = async (reviewId) => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { success: false, error: 'Du måste vara inloggad' }
    }

    const reviewRef = doc(db, 'reviews', reviewId)
    const reviewDoc = await getDoc(reviewRef)
    
    if (!reviewDoc.exists()) {
      return { success: false, error: 'Recensionen hittades inte' }
    }

    await updateDoc(reviewRef, {
      status: 'approved',
      moderatedBy: user.uid,
      moderatedAt: serverTimestamp()
    })

    // Update product rating
    const reviewData = reviewDoc.data()
    await updateProductRating(reviewData.productId)

    console.log('✅ Review approved:', reviewId)
    return { success: true, message: 'Recensionen har godkänts.' }
  } catch (error) {
    console.error('Error approving review:', error)
    return { success: false, error: error.message }
  }
}

// Reject review (admin only)
export const rejectReview = async (reviewId, reason = '') => {
  try {
    const user = auth.currentUser
    if (!user) {
      return { success: false, error: 'Du måste vara inloggad' }
    }

    const reviewRef = doc(db, 'reviews', reviewId)
    await updateDoc(reviewRef, {
      status: 'rejected',
      rejectionReason: reason,
      moderatedBy: user.uid,
      moderatedAt: serverTimestamp()
    })

    console.log('✅ Review rejected:', reviewId)
    return { success: true, message: 'Recensionen har avvisats.' }
  } catch (error) {
    console.error('Error rejecting review:', error)
    return { success: false, error: error.message }
  }
}

// Delete review (admin only)
export const deleteReviewAdmin = async (reviewId) => {
  try {
    const reviewRef = doc(db, 'reviews', reviewId)
    const reviewDoc = await getDoc(reviewRef)
    
    if (!reviewDoc.exists()) {
      return { success: false, error: 'Recensionen hittades inte' }
    }

    const reviewData = reviewDoc.data()
    await deleteDoc(reviewRef)

    // Update product rating if review was approved
    if (reviewData.status === 'approved') {
      await updateProductRating(reviewData.productId)
    }

    console.log('✅ Review deleted by admin:', reviewId)
    return { success: true, message: 'Recensionen har tagits bort.' }
  } catch (error) {
    console.error('Error deleting review (admin):', error)
    return { success: false, error: error.message }
  }
}

// ==================== HELPER FUNCTIONS ====================

// Update product's average rating and review count
export const updateProductRating = async (productId) => {
  try {
    const summary = await getReviewSummary(productId)
    
    if (summary.success) {
      const productRef = doc(db, 'products', productId)
      await updateDoc(productRef, {
        reviewCount: summary.data.reviewCount,
        averageRating: summary.data.averageRating,
        ratingDistribution: summary.data.ratingDistribution,
        updatedAt: serverTimestamp()
      })
      
      console.log('✅ Product rating updated:', productId)
    }
  } catch (error) {
    console.error('Error updating product rating:', error)
  }
}
