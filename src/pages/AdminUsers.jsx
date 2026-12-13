import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { 
  Search, 
  ArrowLeft,
  Users,
  Eye,
  Edit,
  Shield,
  ShieldOff,
  Trash2
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getAllUsers, makeUserAdmin, removeAdminRole, deleteUser } from '../services/adminService.js'
import { formatDate } from '../utils/dateFormatter.js'

const AdminUsers = () => {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filteredUsers, setFilteredUsers] = useState([])

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    // Filter users based on search query
    if (searchQuery.trim() === '') {
      setFilteredUsers(users)
    } else {
      const filtered = users.filter(user =>
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredUsers(filtered)
    }
  }, [searchQuery, users])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const result = await getAllUsers(200) // Load more users for admin
      if (result.success) {
        setUsers(result.data)
      }
    } catch (error) {
      console.error('Error loading users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleAdminRole = async (userId, isCurrentlyAdmin) => {
    const action = isCurrentlyAdmin ? 'ta bort admin-rättigheter från' : 'ge admin-rättigheter till'
    if (!confirm(`Är du säker på att du vill ${action} denna användare?`)) {
      return
    }

    try {
      const result = isCurrentlyAdmin 
        ? await removeAdminRole(userId)
        : await makeUserAdmin(userId)
        
      if (result.success) {
        setUsers(users.map(user => 
          user.id === userId 
            ? { ...user, role: isCurrentlyAdmin ? 'user' : 'admin', isAdmin: !isCurrentlyAdmin }
            : user
        ))
        alert(`Användarrättigheter har uppdaterats`)
      } else {
        alert('Fel vid uppdatering av användarrättigheter: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating user role:', error)
      alert('Fel vid uppdatering av användarrättigheter')
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!confirm('Är du säker på att du vill ta bort denna användare? Detta kan inte ångras.')) {
      return
    }

    try {
      const result = await deleteUser(userId)
      if (result.success) {
        setUsers(users.filter(u => u.id !== userId))
        alert('Användaren har tagits bort')
      } else {
        alert('Fel vid borttagning av användare: ' + result.error)
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      alert('Fel vid borttagning av användare')
    }
  }



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar användare...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/admin')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka
              </Button>
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Användarhantering
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Sök användare</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Sök efter namn eller e-post..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Users List */}
        <Card>
          <CardHeader>
            <CardTitle>Användare ({filteredUsers.length})</CardTitle>
            <CardDescription>
              Hantera alla registrerade användare
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredUsers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {searchQuery ? 'Inga användare hittades' : 'Inga användare ännu'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((user) => (
                  <div 
                    key={user.id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                          <Users className="w-6 h-6 text-gray-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{user.name || 'Namn saknas'}</h3>
                          <p className="text-gray-600">{user.email}</p>
                          <div className="flex items-center space-x-2 mt-2">
                            <Badge variant={user.isAdmin || user.role === 'admin' ? "default" : "secondary"}>
                              {user.isAdmin || user.role === 'admin' ? 'Admin' : 'Användare'}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              Registrerad: {formatDate(user.createdAt)}
                            </span>         
                            {user.orderCount > 0 && (
                              <span className="text-sm text-gray-500">
                                {user.orderCount} beställningar
                              </span>
                            )}
                            {user.totalSpent > 0 && (
                              <span className="text-sm text-gray-500">
                                {user.totalSpent} kr spenderat
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAdminRole(user.id, user.isAdmin || user.role === 'admin')}
                        >
                          {user.isAdmin || user.role === 'admin' ? (
                            <>
                              <ShieldOff className="w-4 h-4 mr-2" />
                              Ta bort admin
                            </>
                          ) : (
                            <>
                              <Shield className="w-4 h-4 mr-2" />
                              Gör till admin
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/admin/users/${user.id}`)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Visa detaljer
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteUser(user.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Ta bort
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminUsers
