import React, { useState, useEffect } from 'react'
import { Star, ThumbsUp } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { getProductReviews, markReviewHelpful, hasMarkedHelpful } from '../services/reviewService'
import { format } from 'date-fns'
import { sv } from 'date-fns/locale'

const ReviewList = ({ productId }) => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('newest')
  const [filterStars, setFilterStars] = useState(null)
  const [markedHelpful, setMarkedHelpful] = useState(new Set())

  useEffect(() => {
    fetchReviews()
  }, [productId, sortBy, filterStars])

  useEffect(() => {
    // Load marked helpful reviews from localStorage
    const marked = new Set()
    reviews.forEach(review => {
      if (hasMarkedHelpful(review.id)) {
        marked.add(review.id)
      }
    })
    setMarkedHelpful(marked)
  }, [reviews])

  const fetchReviews = async () => {
    setLoading(true)
    try {
      const result = await getProductReviews(productId, sortBy, filterStars)
      if (result.success) {
        setReviews(result.data)
      }
    } catch (error) {
      console.error('Error fetching reviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkHelpful = async (reviewId) => {
    const result = await markReviewHelpful(reviewId)
    if (result.success) {
      // Update local state
      setReviews(reviews.map(review => 
        review.id === reviewId 
          ? { ...review, helpful: (review.helpful || 0) + 1 }
          : review
      ))
      // Mark as helpful locally
      setMarkedHelpful(new Set([...markedHelpful, reviewId]))
    } else if (result.alreadyMarked) {
      // User already marked this review as helpful
      alert(result.error)
    } else {
      // Other error
      alert('Ett fel uppstod: ' + result.error)
    }
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return ''
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
      return format(date, 'dd MMM yyyy', { locale: sv })
    } catch {
      return ''
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#c83b3b] mx-auto"></div>
        <p className="mt-2 text-gray-600">Laddar recensioner...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters and Sorting - FIXED RESPONSIVE LAYOUT */}
      <div className="border-b pb-4 space-y-3">
        {/* Sort By - Full width on mobile, inline on desktop */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <label className="text-sm font-medium whitespace-nowrap">Sortera:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#c83b3b] flex-1 sm:flex-initial min-w-[150px]"
          >
            <option value="newest">Nyaste</option>
            <option value="oldest">Äldsta</option>
            <option value="highest">Högsta betyg</option>
            <option value="lowest">Lägsta betyg</option>
            <option value="helpful">Mest hjälpsamma</option>
          </select>
        </div>

        {/* Filter by Stars - FIXED: Proper wrapping and spacing */}
        <div className="flex items-start gap-2">
          <label className="text-sm font-medium whitespace-nowrap pt-1">Filtrera:</label>
          <div className="flex flex-wrap gap-1.5 flex-1">
            <button
              onClick={() => setFilterStars(null)}
              className={`px-3 py-1.5 text-sm rounded-md whitespace-nowrap ${
                filterStars === null
                  ? 'bg-[#14233b] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Alla
            </button>
            {[5, 4, 3, 2, 1].map((stars) => (
              <button
                key={stars}
                onClick={() => setFilterStars(stars)}
                className={`px-3 py-1.5 text-sm rounded-md flex items-center gap-1 whitespace-nowrap ${
                  filterStars === stars
                    ? 'bg-[#14233b] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {stars}
                <Star className="w-3 h-3 fill-current" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>Inga recensioner ännu.</p>
          <p className="text-sm mt-2">Bli den första att recensera denna produkt!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border-b pb-4 last:border-b-0">
              {/* Review Header */}
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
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
                    {/* Verified Purchase Badge */}
                    {review.isVerifiedPurchase && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                        Verifierat köp
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-gray-900">{review.title}</p>
                </div>
              </div>

              {/* Review Content */}
              <p className="text-gray-700 mb-2">{review.comment}</p>

              {/* Review Footer */}
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center gap-3">
                  <span className="font-medium">{review.userName}</span>
                  <span>•</span>
                  <span>{formatDate(review.createdAt)}</span>
                </div>

                {/* Helpful Button */}
                <button
                  onClick={() => handleMarkHelpful(review.id)}
                  disabled={markedHelpful.has(review.id)}
                  className={`flex items-center gap-1 transition-colors ${
                    markedHelpful.has(review.id)
                      ? 'text-[#c83b3b] cursor-not-allowed'
                      : 'hover:text-[#c83b3b] cursor-pointer'
                  }`}
                  title={markedHelpful.has(review.id) ? 'Du har redan markerat denna som hjälpsam' : 'Markera som hjälpsam'}
                >
                  <ThumbsUp className={`w-4 h-4 ${
                    markedHelpful.has(review.id) ? 'fill-[#c83b3b]' : ''
                  }`} />
                  <span>Hjälpsam ({review.helpful || 0})</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ReviewList
