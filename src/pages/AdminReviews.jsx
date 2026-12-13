import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Star, Check, X, Trash2, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { 
  getAllReviews, 
  approveReview, 
  rejectReview, 
  deleteReviewAdmin 
} from '../services/reviewService'
import { format } from 'date-fns'
import { sv } from 'date-fns/locale'

const AdminReviews = () => {
  const navigate = useNavigate()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [actionLoading, setActionLoading] = useState({})

  useEffect(() => {
    fetchReviews()
  }, [filter])

  const fetchReviews = async () => {
    setLoading(true)
    try {
      const result = await getAllReviews(filter)
      if (result.success) {
        setReviews(result.data)
      }
    } catch (error) {
      console.error('Error fetching reviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (reviewId) => {
    setActionLoading({ ...actionLoading, [reviewId]: 'approving' })
    try {
      const result = await approveReview(reviewId)
      if (result.success) {
        alert(result.message)
        fetchReviews()
      } else {
        alert('Fel: ' + result.error)
      }
    } catch {
      alert('Ett fel uppstod')
    } finally {
      setActionLoading({ ...actionLoading, [reviewId]: null })
    }
  }

  const handleReject = async (reviewId) => {
    const reason = prompt('Ange anledning till avvisning (valfritt):')
    
    setActionLoading({ ...actionLoading, [reviewId]: 'rejecting' })
    try {
      const result = await rejectReview(reviewId, reason || '')
      if (result.success) {
        alert(result.message)
        fetchReviews()
      } else {
        alert('Fel: ' + result.error)
      }
    } catch {
      alert('Ett fel uppstod')
    } finally {
      setActionLoading({ ...actionLoading, [reviewId]: null })
    }
  }

  const handleDelete = async (reviewId) => {
    if (!confirm('Är du säker på att du vill ta bort denna recension permanent?')) {
      return
    }

    setActionLoading({ ...actionLoading, [reviewId]: 'deleting' })
    try {
      const result = await deleteReviewAdmin(reviewId)
      if (result.success) {
        alert(result.message)
        fetchReviews()
      } else {
        alert('Fel: ' + result.error)
      }
    } catch {
      alert('Ett fel uppstod')
    } finally {
      setActionLoading({ ...actionLoading, [reviewId]: null })
    }
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return ''
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
      return format(date, 'dd MMM yyyy HH:mm', { locale: sv })
    } catch {
      return ''
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500">Väntar</Badge>
      case 'approved':
        return <Badge className="bg-green-500">Godkänd</Badge>
      case 'rejected':
        return <Badge className="bg-[#c83b3b]">Avvisad</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const pendingCount = reviews.filter(r => r.status === 'pending').length

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#c83b3b] mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar recensioner...</p>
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
                <Star className="w-5 h-5 text-white fill-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                Recensionshantering
              </h1>
            </div>
            
            {pendingCount > 0 && (
              <Badge className="bg-[#c83b3b] text-white">
                {pendingCount} väntande
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Tabs */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filter</CardTitle>
            <CardDescription>Välj vilka recensioner du vill visa</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={filter === 'pending' ? 'default' : 'outline'}
                onClick={() => setFilter('pending')}
                className="relative"
              >
                Väntande
                {pendingCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#c83b3b] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </Button>
              <Button
                variant={filter === 'approved' ? 'default' : 'outline'}
                onClick={() => setFilter('approved')}
              >
                Godkända
              </Button>
              <Button
                variant={filter === 'rejected' ? 'default' : 'outline'}
                onClick={() => setFilter('rejected')}
              >
                Avvisade
              </Button>
              <Button
                variant={filter === 'all' ? 'default' : 'outline'}
                onClick={() => setFilter('all')}
              >
                Alla
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reviews List */}
        <Card>
          <CardHeader>
            <CardTitle>Recensioner ({reviews.length})</CardTitle>
            <CardDescription>
              Granska och godkänn kundrecensioner
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reviews.length === 0 ? (
              <div className="text-center py-12">
                <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Inga recensioner att visa</p>
                <p className="text-sm text-gray-500 mt-2">
                  {filter === 'pending' && 'Det finns inga väntande recensioner just nu'}
                  {filter === 'approved' && 'Det finns inga godkända recensioner ännu'}
                  {filter === 'rejected' && 'Det finns inga avvisade recensioner'}
                  {filter === 'all' && 'Det finns inga recensioner ännu'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <Card key={review.id} className="border-l-4 border-l-[#c83b3b]">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {/* Star Rating */}
                            <div className="flex">
                              {Array.from({ length: 5 }, (_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < review.rating
                                      ? 'text-yellow-400 fill-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            {getStatusBadge(review.status)}
                            {review.isVerifiedPurchase && (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                ✓ Verifierat köp
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-lg">{review.title}</CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 mb-4 whitespace-pre-wrap">{review.comment}</p>
                      
                      {/* Review Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600 mb-4 p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900 mb-1">Användare</p>
                          <p className="font-medium">{review.userName}</p>
                          <p className="text-xs text-gray-500">{review.userEmail}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 mb-1">Produkt ID</p>
                          <p className="font-mono text-xs bg-white px-2 py-1 rounded border">
                            {review.productId}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 mb-1">Skapad</p>
                          <p>{formatDate(review.createdAt)}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 mb-1">Hjälpsam</p>
                          <p>👍 {review.helpful || 0} röster</p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 flex-wrap">
                        {review.status === 'pending' && (
                          <>
                            <Button
                              onClick={() => handleApprove(review.id)}
                              disabled={actionLoading[review.id]}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Check className="w-4 h-4 mr-2" />
                              {actionLoading[review.id] === 'approving' ? 'Godkänner...' : 'Godkänn'}
                            </Button>
                            <Button
                              onClick={() => handleReject(review.id)}
                              disabled={actionLoading[review.id]}
                              variant="outline"
                              className="border-[#a52d2d] text-[#a52d2d] hover:bg-[#fbefee]"
                            >
                              <X className="w-4 h-4 mr-2" />
                              {actionLoading[review.id] === 'rejecting' ? 'Avvisar...' : 'Avvisa'}
                            </Button>
                          </>
                        )}
                        <Button
                          onClick={() => handleDelete(review.id)}
                          disabled={actionLoading[review.id]}
                          variant="outline"
                          className="border-[#a52d2d] text-[#a52d2d] hover:bg-[#fbefee] ml-auto"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {actionLoading[review.id] === 'deleting' ? 'Tar bort...' : 'Ta bort'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default AdminReviews
