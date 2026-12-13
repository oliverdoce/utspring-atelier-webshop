import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Switch } from '@/components/ui/switch.jsx'
import { Progress } from '@/components/ui/progress.jsx'; // Assuming you have a Progress component
import { ArrowLeft, Save, Package, Upload, Image as ImageIcon } from 'lucide-react'
import { createProduct, updateProduct, getProduct, uploadProductImage } from '../services/adminService.js'

const AdminProductForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = Boolean(id)
  
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imageFile, setImageFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    longDescription: "",
    price: "",
    originalPrice: "",
    image: "", // This will store the URL
    inStock: true,
    isActive: true,
    isPopular: false,
    isNew: false,
    isBestSeller: false,
    category: "classic",
    // Add other fields if necessary, e.g., ingredients, nutrition, allergens, storage, origin
    materials: "",
    fit: "",
    personalization: "",
    delivery: "",
    origin: "",
  })

  useEffect(() => {
    if (isEditing) {
      loadProduct()
    }
  }, [id, isEditing])

  const loadProduct = async () => {
    setLoading(true)
    try {
      const result = await getProduct(id)
      if (result.success) {
        setFormData({
          name: result.data.name || "",
          description: result.data.description || "",
          longDescription: result.data.longDescription || "",
          price: result.data.price?.toString() || "",
          originalPrice: result.data.originalPrice?.toString() || "",
          image: result.data.image || "",
          sizeRange: result.data.sizeRange || "52–64",
          inStock: result.data.inStock ?? true,
          isActive: result.data.isActive ?? true,
          isPopular: result.data.isPopular || false,
          isNew: result.data.isNew || false,
          isBestSeller: result.data.isBestSeller || false,
          category: result.data.category || "classic",
          materials: result.data.materials || result.data.ingredients || "",
          fit: result.data.fit || result.data.nutrition || "",
          personalization: result.data.personalization || result.data.allergens || "",
          delivery: result.data.delivery || result.data.storage || "",
          origin: result.data.origin || "",
          deliveryCost: result.data.deliveryCost?.toString() || "",
        })
      } else {
        alert("Fel vid laddning av produkt: " + result.error)
        navigate("/admin/products")
      }
    } catch (error) {
      console.error("Error loading product:", error)
      alert("Fel vid laddning av produkt")
      navigate("/admin/products")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleImageFileChange = (e) => {
    if (e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate required fields
    if (!formData.name.trim() || !formData.description.trim() || !formData.price) {
      alert("Vänligen fyll i alla obligatoriska fält")
      return
    }

    setSaving(true)
    let imageUrl = formData.image;

    try {
      if (imageFile) {
        setUploadingImage(true);
        const uploadResult = await uploadProductImage(imageFile, formData.image, setUploadProgress);
        if (uploadResult.success) {
          imageUrl = uploadResult.url;
          setUploadProgress(0); // Reset progress after successful upload
        } else {
          alert("Fel vid uppladdning av bild: " + uploadResult.error);
          setSaving(false);
          setUploadingImage(false);
          return;
        }
        setUploadingImage(false);
      }

      const productData = {
        ...formData,
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : null,
                deliveryCost: formData.deliveryCost ? parseFloat(formData.deliveryCost) : null,
        image: imageUrl, // Use the uploaded image URL or existing one
      }

      let result
      if (isEditing) {
        result = await updateProduct(id, productData)
      } else {
        result = await createProduct(productData)
      }

      if (result.success) {
        alert(isEditing ? "Produkten har uppdaterats" : "Produkten har skapats")
        navigate("/admin/products")
      } else {
        alert("Fel vid sparande: " + result.error)
      }
    } catch (error) {
      console.error("Error saving product:", error)
      alert("Fel vid sparande av produkt")
    } finally {
      setSaving(false)
      setUploadingImage(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar produkt...</p>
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
                onClick={() => navigate("/admin/products")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka till produkter
              </Button>
              <div className="w-8 h-8 bg-[#14233b] rounded-full flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                {isEditing ? "Redigera produkt" : "Lägg till produkt"}
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Grundläggande information</CardTitle>
                <CardDescription>
                  Fyll i produktens grundläggande detaljer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Produktnamn *</Label>
                  <Input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="T.ex. Klassisk studentmössa från Utspring Atelier"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Beskrivning *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    placeholder="Beskriv produkten..."
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="longDescription">Lång Beskrivning</Label>
                  <Textarea
                    id="longDescription"
                    value={formData.longDescription}
                    onChange={(e) => handleInputChange("longDescription", e.target.value)}
                    placeholder="Ange en mer detaljerad beskrivning av produkten..."
                    rows={6}
                  />
                </div>

                <div>
                  <Label htmlFor="image">Produktbild</Label>
                  <Input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="mb-2"
                  />
                  {uploadingImage && (
                    <div className="flex items-center space-x-2 mt-2">
                      <Progress value={uploadProgress} className="w-full" />
                      <span className="text-sm text-gray-500">{Math.round(uploadProgress)}%</span>
                    </div>
                  )}
                  {formData.image && !imageFile && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-600 mb-2">Nuvarande bild:</p>
                      <img src={formData.image} alt="Produktbild" className="w-32 h-32 object-cover rounded-md border" />
                    </div>
                  )}
                  {imageFile && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-600 mb-2">Ny bild vald:</p>
                      <img src={URL.createObjectURL(imageFile)} alt="Ny produktbild" className="w-32 h-32 object-cover rounded-md border" />
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="category">Kategori</Label>
                  <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="classic">Studentmössor</SelectItem>
                      <SelectItem value="personalized">Personlig brodyr</SelectItem>
                      <SelectItem value="duo">Duo & paket</SelectItem>
                      <SelectItem value="accessories">Tillbehör</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* New fields for product details */}
                <div>
                  <Label htmlFor="materials">Material & detaljer</Label>
                  <Textarea
                    id="materials"
                    value={formData.materials}
                    onChange={(e) => handleInputChange("materials", e.target.value)}
                    placeholder="Vit bomull, band, skärm och övriga material..."
                    rows={2}
                  />
                </div>
                <div>
                  <Label htmlFor="fit">Passform</Label>
                  <Textarea
                    id="fit"
                    value={formData.fit}
                    onChange={(e) => handleInputChange("fit", e.target.value)}
                    placeholder="Storlekar, passform och mätinstruktioner..."
                    rows={2}
                  />
                </div>
                <div>
                  <Label htmlFor="personalization">Personalisering</Label>
                  <Textarea
                    id="personalization"
                    value={formData.personalization}
                    onChange={(e) => handleInputChange("personalization", e.target.value)}
                    placeholder="Namn, klass, program, årtal och trådfärg..."
                    rows={2}
                  />
                </div>
                <div>
                  <Label htmlFor="delivery">Leverans</Label>
                  <Input
                    id="delivery"
                    type="text"
                    value={formData.delivery}
                    onChange={(e) => handleInputChange("delivery", e.target.value)}
                    placeholder="Leveranstid och eventuell korrektur för personlig brodyr..."
                  />
                </div>
                <div>
                  <Label htmlFor="origin">Ursprung</Label>
                  <Input
                    id="origin"
                    type="text"
                    value={formData.origin}
                    onChange={(e) => handleInputChange("origin", e.target.value)}
                    placeholder="Designad i Sverige..."
                  />
                </div>

              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Prissättning</CardTitle>
                <CardDescription>
                  Ange produktens pris och eventuella rabatter
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">Pris (SEK) *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => handleInputChange("price", e.target.value)}
                      placeholder="899"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="originalPrice">Ursprungspris (SEK)</Label>
                    <Input
                      id="originalPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.originalPrice}
                      onChange={(e) => handleInputChange("originalPrice", e.target.value)}
                      placeholder="999"
                    />
                  </div>
                </div>
                
                {/* Delivery Cost Information */}
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Package className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">Leveranskostnad</span>
                  </div>
                  <p className="text-sm text-blue-700">
                    Leveranskostnader hanteras centralt för alla produkter. 
                    Gå till <strong>Leveransinställningar</strong> för att hantera fraktkostnader och fri frakt-gränser.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Product Details */}
            <Card>
              <CardHeader>
                <CardTitle>Produktdetaljer</CardTitle>
                <CardDescription>
                  Specifika detaljer för produkten
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="sizeRange">Storlekar</Label>
                  <Input id="sizeRange" value={formData.sizeRange} onChange={(e) => handleInputChange("sizeRange", e.target.value)} placeholder="52–64" />
                  <p className="mt-1 text-sm text-gray-500">Ange storleksintervall eller annan relevant passformsinformation.</p>
                </div>
              </CardContent>
            </Card>

            {/* Status and Flags */}
            <Card>
              <CardHeader>
                <CardTitle>Status och märkningar</CardTitle>
                <CardDescription>
                  Hantera produktens status och specialmärkningar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="inStock"
                      checked={formData.inStock}
                      onCheckedChange={(checked) => handleInputChange("inStock", checked)}
                    />
                    <Label htmlFor="inStock">I lager</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => handleInputChange("isActive", checked)}
                    />
                    <Label htmlFor="isActive">Aktiv</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isPopular"
                      checked={formData.isPopular}
                      onCheckedChange={(checked) => handleInputChange("isPopular", checked)}
                    />
                    <Label htmlFor="isPopular">Populär</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isNew"
                      checked={formData.isNew}
                      onCheckedChange={(checked) => handleInputChange("isNew", checked)}
                    />
                    <Label htmlFor="isNew">Nyhet</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isBestSeller"
                      checked={formData.isBestSeller}
                      onCheckedChange={(checked) => handleInputChange("isBestSeller", checked)}
                    />
                    <Label htmlFor="isBestSeller">Bästsäljare</Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/admin/products")}
              >
                Avbryt
              </Button>
              <Button
                type="submit"
                disabled={saving || uploadingImage}
              >
                {saving || uploadingImage ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {uploadingImage ? `Laddar upp bild (${Math.round(uploadProgress)}%)...` : "Sparar..."}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {isEditing ? "Uppdatera produkt" : "Skapa produkt"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

export default AdminProductForm


