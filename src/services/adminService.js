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
  limit,
  addDoc,
  serverTimestamp,
  startAfter
} from 'firebase/firestore'
import { db, auth } from '../config/firebase.js'

// Backend API URL - update this for production
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// ==================== HELPER FUNCTION TO GET AUTH TOKEN ====================

const getAuthToken = async () => {
  const user = auth.currentUser
  if (!user) {
    throw new Error('Not authenticated')
  }
  return await user.getIdToken()
}

// ==================== ADMIN USER MANAGEMENT ====================

export const makeUserAdmin = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      role: 'admin',
      isAdmin: true,
      updatedAt: serverTimestamp()
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error making user admin:', error)
    return { success: false, error: error.message }
  }
}

export const removeAdminRole = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      role: 'user',
      isAdmin: false,
      updatedAt: serverTimestamp()
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error removing admin role:', error)
    return { success: false, error: error.message }
  }
}

// ==================== PRODUCT MANAGEMENT ====================

export const createProduct = async (productData) => {
  try {
    const productsRef = collection(db, 'products')
    const productDoc = {
      ...productData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isActive: true
    }
    
    const docRef = await addDoc(productsRef, productDoc)
    
    return { 
      success: true, 
      productId: docRef.id,
      data: { ...productDoc, id: docRef.id }
    }
  } catch (error) {
    console.error('Error creating product:', error)
    return { success: false, error: error.message }
  }
}

export const updateProduct = async (productId, updates) => {
  try {
    const productRef = doc(db, 'products', productId)
    const updateData = {
      ...updates,
      updatedAt: serverTimestamp()
    }
    
    await updateDoc(productRef, updateData)
    return { success: true }
  } catch (error) {
    console.error('Error updating product:', error)
    return { success: false, error: error.message }
  }
}

export const deleteProduct = async (productId) => {
  try {
    const productRef = doc(db, 'products', productId)
    await deleteDoc(productRef)
    
    return { success: true }
  } catch (error) {
    console.error('Error deleting product:', error)
    return { success: false, error: error.message }
  }
}

export const getAllProducts = async (limitCount = 50, lastDoc = null) => {
  try {
    const productsRef = collection(db, 'products')
    let q = query(
      productsRef,
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )
    
    if (lastDoc) {
      q = query(
        productsRef,
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(limitCount)
      )
    }
    
    const querySnapshot = await getDocs(q)
    const products = []
    let lastDocument = null
    
    querySnapshot.forEach((doc) => {
      products.push({
        id: doc.id,
        ...doc.data()
      })
      lastDocument = doc
    })
    
    return { 
      success: true, 
      data: products,
      lastDoc: lastDocument,
      hasMore: products.length === limitCount
    }
  } catch (error) {
    console.error('Error getting all products:', error)
    return { success: false, error: error.message }
  }
}

export const getProduct = async (productId) => {
  try {
    const productRef = doc(db, 'products', productId)
    const productSnap = await getDoc(productRef)
    
    if (productSnap.exists()) {
      return { 
        success: true, 
        data: { 
          id: productSnap.id, 
          ...productSnap.data() 
        } 
      }
    } else {
      return { success: false, error: 'Product not found' }
    }
  } catch (error) {
    console.error('Error getting product:', error)
    return { success: false, error: error.message }
  }
}

// ==================== IMAGE UPLOAD WITH CLOUDINARY ====================

export const uploadProductImage = async (file, currentImageUrl = null, onProgress) => {
  try {
    if (!file) {
      return { success: false, error: 'No file provided' };
    }

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      console.error('Cloudinary configuration missing');
      return { 
        success: false, 
        error: 'Cloudinary not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to your .env file.' 
      };
    }

    console.log('📤 Uploading to Cloudinary...');

    // Create form data
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'product-images');
    formData.append('tags', 'marketplace,product');

    // Upload to Cloudinary with progress tracking
    const xhr = new XMLHttpRequest();
    
    return new Promise((resolve, reject) => {
      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          const progress = (e.loaded / e.total) * 100;
          onProgress(progress);
        }
      });

      // Handle completion
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          const data = JSON.parse(xhr.responseText);
          console.log('✅ Upload successful:', data.secure_url);
          
          // Note: Cloudinary deletion requires signed requests (backend)
          // Old images can be deleted manually from Cloudinary dashboard
          if (currentImageUrl && currentImageUrl.includes('cloudinary.com')) {
            console.log('ℹ️ Old image exists. Delete manually from Cloudinary dashboard if needed.');
          }
          
          resolve({ 
            success: true, 
            url: data.secure_url,
            publicId: data.public_id,
            width: data.width,
            height: data.height,
            format: data.format
          });
        } else {
          console.error('❌ Upload failed:', xhr.statusText);
          reject({ 
            success: false, 
            error: `Upload failed: ${xhr.statusText}` 
          });
        }
      });

      // Handle errors
      xhr.addEventListener('error', () => {
        console.error('❌ Upload error');
        reject({ 
          success: false, 
          error: 'Network error during upload' 
        });
      });

      // Send request
      xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
      xhr.send(formData);
    });

  } catch (error) {
    console.error('❌ Error uploading to Cloudinary:', error);
    return { success: false, error: error.message };
  }
};

// ==================== OPTIONAL: IMAGE OPTIMIZATION HELPER ====================

// Helper function to get optimized image URLs from Cloudinary
export const getOptimizedImageUrl = (url, options = {}) => {
  if (!url || !url.includes('cloudinary.com')) {
    return url;
  }

  const {
    width = null,
    height = null,
    crop = 'fill',
    quality = 'auto',
    format = 'auto'
  } = options;

  // Build transformation string
  const transformations = [];
  
  if (width) transformations.push(`w_${width}`);
  if (height) transformations.push(`h_${height}`);
  if (crop) transformations.push(`c_${crop}`);
  if (quality) transformations.push(`q_${quality}`);
  if (format) transformations.push(`f_${format}`);

  const transformString = transformations.join(',');

  // Insert transformations into URL
  return url.replace('/upload/', `/upload/${transformString}/`);
};

// Usage examples:
// getOptimizedImageUrl(imageUrl, { width: 400 }) // Resize to 400px wide
// getOptimizedImageUrl(imageUrl, { width: 200, height: 200 }) // 200x200 thumbnail
// getOptimizedImageUrl(imageUrl, { width: 800, quality: 80 }) // 800px with 80% quality

// ==================== USER MANAGEMENT (UPDATED WITH BACKEND API) ====================

export const getAllUsers = async (limitCount = 50, lastDoc = null) => {
  try {
    const usersRef = collection(db, 'users')
    let q = query(
      usersRef,
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    )
    
    if (lastDoc) {
      q = query(
        usersRef,
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(limitCount)
      )
    }
    
    const querySnapshot = await getDocs(q)
    const users = []
    let lastDocument = null
    
    querySnapshot.forEach((doc) => {
      users.push({
        id: doc.id,
        ...doc.data()
      })
      lastDocument = doc
    })
    
    return { 
      success: true, 
      data: users,
      lastDoc: lastDocument,
      hasMore: users.length === limitCount
    }
  } catch (error) {
    console.error('Error getting all users:', error)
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

// UPDATED: Delete user via backend API
export const deleteUser = async (userId) => {
  try {
    console.log('🗑️ Deleting user via backend API:', userId)
    
    // Get authentication token
    const token = await getAuthToken()
    
    // Call backend API to delete user
    const response = await fetch(`${API_URL}/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || errorData.message || 'Failed to delete user')
    }
    
    const result = await response.json()
    console.log('✅ User deleted successfully:', result)
    
    return { success: true, data: result }
  } catch (error) {
    console.error('❌ Error deleting user:', error)
    return { success: false, error: error.message }
  }
}

// ==================== ANALYTICS ====================

export const getAdminAnalytics = async () => {
  try {
    // Get total users
    const usersRef = collection(db, 'users')
    const usersSnapshot = await getDocs(usersRef)
    const totalUsers = usersSnapshot.size

    // Get total orders
    const ordersRef = collection(db, 'orders')
    const ordersSnapshot = await getDocs(ordersRef)
    const totalOrders = ordersSnapshot.size

    // Get total products
    const productsRef = collection(db, 'products')
    const productsSnapshot = await getDocs(productsRef)
    const totalProducts = productsSnapshot.size

    // Calculate total revenue
    let totalRevenue = 0
    ordersSnapshot.forEach((doc) => {
      const orderData = doc.data()
      totalRevenue += orderData.total || 0
    })

    // Get recent orders (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentOrdersQuery = query(
      ordersRef,
      where('createdAt', '>=', thirtyDaysAgo),
      orderBy('createdAt', 'desc')
    )
    
    const recentOrdersSnapshot = await getDocs(recentOrdersQuery)
    const recentOrders = recentOrdersSnapshot.size

    return {
      success: true,
      data: {
        totalUsers,
        totalOrders,
        totalProducts,
        totalRevenue,
        recentOrders
      }
    }
  } catch (error) {
    console.error('Error getting admin analytics:', error)
    return { success: false, error: error.message }
  }
}
