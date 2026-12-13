/**
 * Formats a Firestore timestamp or Date object to Swedish format
 * @param {*} timestamp - Firestore timestamp, Date object, or other date format
 * @returns {string} - Formatted date string in Swedish (e.g., "28 sep 2025")
 */
export const formatDate = (timestamp) => {
  if (!timestamp) return 'N/A'
  
  console.log('🔧 CENTRALIZED formatDate called with:', timestamp)
  
  try {
    let date
    
    // Handle Firestore timestamp
    if (timestamp && typeof timestamp === 'object' && timestamp.toDate) {
      date = timestamp.toDate()
      console.log('🔧 Used toDate(), result:', date)
    } else if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000)
      console.log('🔧 Used seconds property, result:', date)
    } else {
      date = new Date(timestamp)
      console.log('🔧 Used Date constructor, result:', date)
    }
    
    // Validate date
    if (!date || isNaN(date.getTime())) {
      console.log('🔧 Invalid date, returning error')
      return 'Ogiltigt datum'
    }
    
    // Extract date parts
    const day = date.getDate()
    const monthIndex = date.getMonth()
    const year = date.getFullYear()
    
    console.log('🔧 Extracted parts - day:', day, 'monthIndex:', monthIndex, 'year:', year)
    
    // Swedish months - hardcoded array to avoid locale issues
    const months = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
    
    // Build result manually to avoid any formatting issues
    const result = day + ' ' + months[monthIndex] + ' ' + year
    console.log('🔧 CENTRALIZED formatDate returning:', result)
    console.log('🔧 Result length:', result.length)
    console.log('🔧 Result char codes:', result.split('').map(c => c.charCodeAt(0)))
    
    return result
  } catch (error) {
    console.error('Date formatting error:', error)
    return 'Ogiltigt datum'
  }
}

/**
 * Formats a date with time included
 * @param {*} timestamp - Firestore timestamp, Date object, or other date format
 * @returns {string} - Formatted date and time string (e.g., "28 sep 2025 14:30")
 */
export const formatDateTime = (timestamp) => {
  if (!timestamp) return 'N/A'
  
  try {
    let date
    
    // Handle Firestore timestamp
    if (timestamp && typeof timestamp === 'object' && timestamp.toDate) {
      date = timestamp.toDate()
    } else if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000)
    } else {
      date = new Date(timestamp)
    }
    
    // Validate date
    if (!date || isNaN(date.getTime())) {
      return 'Ogiltigt datum'
    }
    
    // Extract date parts
    const day = date.getDate()
    const monthIndex = date.getMonth()
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    
    // Swedish months
    const months = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
    
    // Build result with time
    return day + ' ' + months[monthIndex] + ' ' + year + ' ' + hours + ':' + minutes
  } catch (error) {
    console.error('DateTime formatting error:', error)
    return 'Ogiltigt datum'
  }
}

/**
 * Formats a date for display in forms (YYYY-MM-DD format)
 * @param {*} timestamp - Firestore timestamp, Date object, or other date format
 * @returns {string} - ISO date string for form inputs
 */
export const formatDateForInput = (timestamp) => {
  if (!timestamp) return ''
  
  try {
    let date
    
    // Handle Firestore timestamp
    if (timestamp && typeof timestamp === 'object' && timestamp.toDate) {
      date = timestamp.toDate()
    } else if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000)
    } else {
      date = new Date(timestamp)
    }
    
    // Validate date
    if (!date || isNaN(date.getTime())) {
      return ''
    }
    
    // Return ISO date string (YYYY-MM-DD)
    return date.toISOString().split('T')[0]
  } catch (error) {
    console.error('Date input formatting error:', error)
    return ''
  }
}