import { Navigate } from 'react-router-dom'
import { useAdminAuth } from '../hooks/useAdminAuth.jsx'

const AdminRoute = ({ children }) => {
  const { isAdmin, isLoading, isAuthenticated } = useAdminAuth()

  // console.log("AdminRoute: isAdmin", isAdmin, "isLoading", isLoading, "isAuthenticated", isAuthenticated) // Removed debug log

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Verifierar behörighet...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    // console.log("AdminRoute: Not authenticated, redirecting to /login") // Removed debug log
    return <Navigate to="/login" replace />
  }

  if (!isAdmin) {
    // console.log("AdminRoute: Authenticated but not admin, redirecting to / ") // Removed debug log
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Åtkomst nekad</h1>
          <p className="text-gray-600 mb-8">Du har inte behörighet att komma åt denna sida.</p>
          <Navigate to="/" replace />
        </div>
      </div>
    )
  }

  // console.log("AdminRoute: Authenticated and is admin, rendering children") // Removed debug log
  return children
}

export default AdminRoute
