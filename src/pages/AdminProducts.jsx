import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  ArrowLeft,
  Package,
  Eye,
  EyeOff
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getAllProducts, deleteProduct, updateProduct } from '../services/adminService.js'

const AdminProducts = () => {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filteredProducts, setFilteredProducts] = useState([])

  useEffect(() => {
    loadProducts()
  }, [])

  useEffect(() => {
    // Filter products based on search query
    if (searchQuery.trim() === '') {
      setFilteredProducts(products)
    } else {
      const filtered = products.filter(product =>
        product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredProducts(filtered)
    }
  }, [searchQuery, products])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const result = await getAllProducts(100) // Load more products for admin
      // --- DEBUG LOGS FOR loadProducts ---
      console.log("AdminProducts: Result from getAllProducts:", result);
      if (result.success) {
        console.log("AdminProducts: Successfully loaded products. Count:", result.data.length);
        setProducts(result.data)
      } else {
        console.error("AdminProducts: Failed to load products. Error:", result.error);
      }
      // --- END DEBUG LOGS ---
    } catch (error) {
      console.error('Error loading products:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteProduct = async (productId) => {
    if (!confirm('Är du säker på att du vill ta bort denna produkt?')) {
      return
    }

    try {
      const result = await deleteProduct(productId)
      if (result.success) {
        setProducts(products.filter(p => p.id !== productId))
        alert('Produkten har tagits bort')
      } else {
        alert('Fel vid borttagning av produkt: ' + result.error)
      }
    } catch (error) {
      console.error('Error deleting product:', error)
      alert('Fel vid borttagning av produkt')
    }
  }

  const handleToggleActive = async (productId, currentStatus) => {
    try {
      const result = await updateProduct(productId, { isActive: !currentStatus })
      if (result.success) {
        setProducts(products.map(p => 
          p.id === productId ? { ...p, isActive: !currentStatus } : p
        ))
      } else {
        alert('Fel vid uppdatering av produktstatus: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating product status:', error)
      alert('Fel vid uppdatering av produktstatus')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar produkter...</p>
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
              <div className="w-8 h-8 bg-[#14233b] rounded-full flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Produkthantering
              </h1>
            </div>
            
            <Button onClick={() => navigate('/admin/products/new')}>
              <Plus className="w-4 h-4 mr-2" />
              Lägg till produkt
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Sök och filtrera</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Sök efter produktnamn eller beskrivning..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Products List */}
        <Card>
          <CardHeader>
            <CardTitle>Produkter ({filteredProducts.length})</CardTitle>
            <CardDescription>
              Hantera alla produkter i din marketplace
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredProducts.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {searchQuery ? 'Inga produkter hittades' : 'Inga produkter ännu'}
                </p>
                {!searchQuery && (
                  <Button 
                    className="mt-4"
                    onClick={() => navigate('/admin/products/new')}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Lägg till första produkten
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProducts.map((product) => (
                  <div 
                    key={product.id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        )}
                        <div>
                          <h3 className="font-semibold text-lg">{product.name}</h3>
                          <p className="text-gray-600 text-sm">{product.description}</p>
                          <div className="flex items-center space-x-2 mt-2">
                            <Badge variant={product.isActive ? "default" : "secondary"}>
                              {product.isActive ? 'Aktiv' : 'Inaktiv'}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              {product.price} kr
                            </span>
                            {(product.sizeRange || product.fit) && (
                              <span className="text-sm text-gray-500">
                                Storlek: {product.sizeRange || product.fit}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(product.id, product.isActive)}
                        >
                          {product.isActive ? (
                            <>
                              <EyeOff className="w-4 h-4 mr-2" />
                              Inaktivera
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4 mr-2" />
                              Aktivera
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/admin/products/edit/${product.id}`)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Redigera
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteProduct(product.id)}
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

export default AdminProducts
