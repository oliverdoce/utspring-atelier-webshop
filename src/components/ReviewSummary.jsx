import React, { useState, useEffect } from 'react'
import { Star } from 'lucide-react'
import { getReviewSummary } from '../services/reviewService'

const ReviewSummary = ({ productId }) => {
  const [summary, setSummary] = useState({
    reviewCount: 0,
    averageRating: 0,
    ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSummary()
  }, [productId])

  const fetchSummary = async () => {
    setLoading(true)
    try {
      const result = await getReviewSummary(productId)
      if (result.success) {
        setSummary(result.data)
      }
    } catch (error) {
      console.error('Error fetching review summary:', error)
    } finally {
      setLoading(false)
    }
  }

  const getPercentage = (count) => {
    if (summary.reviewCount === 0) return 0
    return Math.round((count / summary.reviewCount) * 100)
  }

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-20 bg-gray-200 rounded"></div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50 rounded-lg p-6">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Overall Rating */}
        <div className="text-center">
          <div className="text-5xl font-bold text-gray-900 mb-2">
            {summary.averageRating.toFixed(1)}
          </div>
          <div className="flex justify-center mb-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`w-6 h-6 ${
                  i < Math.round(summary.averageRating)
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <p className="text-gray-600">
            Baserat på {summary.reviewCount} {summary.reviewCount === 1 ? 'recension' : 'recensioner'}
          </p>
        </div>

        {/* Rating Distribution */}
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = summary.ratingDistribution[stars] || 0
            const percentage = getPercentage(count)
            
            return (
              <div key={stars} className="flex items-center gap-2">
                <div className="flex items-center gap-1 w-16">
                  <span className="text-sm font-medium">{stars}</span>
                  <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                </div>
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-yellow-400 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="text-sm text-gray-600 w-12 text-right">
                  {count}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default ReviewSummary
