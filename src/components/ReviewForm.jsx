import React, { useState } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Star } from 'lucide-react'
import { submitReview } from '../services/reviewService'

const ReviewForm = ({ productId, onSuccess, onCancel }) => {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (rating === 0) {
      setError('Välj ett betyg')
      return
    }
    
    if (title.trim().length < 3) {
      setError('Titeln måste vara minst 3 tecken')
      return
    }
    
    if (comment.trim().length < 10) {
      setError('Kommentaren måste vara minst 10 tecken')
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await submitReview(productId, rating, title, comment)
      
      if (result.success) {
        // Reset form
        setRating(0)
        setTitle('')
        setComment('')
        
        // Call success callback
        if (onSuccess) {
          onSuccess(result.message)
        }
      } else {
        setError(result.error)
      }
    } catch {
      setError('Ett fel uppstod. Försök igen senare.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Skriv en recension</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Star Rating */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Betyg *
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="focus:outline-none"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= (hoverRating || rating)
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {rating === 1 && 'Mycket dålig'}
                {rating === 2 && 'Dålig'}
                {rating === 3 && 'Okej'}
                {rating === 4 && 'Bra'}
                {rating === 5 && 'Utmärkt'}
              </p>
            )}
          </div>

          {/* Title */}
          <div>
            <label htmlFor="review-title" className="block text-sm font-medium mb-2">
              Titel *
            </label>
            <input
              id="review-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sammanfatta din upplevelse"
              maxLength={100}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#c83b3b]"
              required
            />
            <p className="text-sm text-gray-500 mt-1">
              {title.length}/100 tecken
            </p>
          </div>

          {/* Comment */}
          <div>
            <label htmlFor="review-comment" className="block text-sm font-medium mb-2">
              Recension *
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Berätta om din upplevelse med produkten..."
              rows={5}
              maxLength={1000}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#c83b3b]"
              required
            />
            <p className="text-sm text-gray-500 mt-1">
              {comment.length}/1000 tecken
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-[#fbefee] border border-[#efc1bf] text-[#8f2727] px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={loading}
              className="flex-1"
            >
              {loading ? 'Skickar...' : 'Skicka recension'}
            </Button>
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={loading}
              >
                Avbryt
              </Button>
            )}
          </div>

          <p className="text-sm text-gray-500">
            * Din recension kommer att granskas innan den publiceras.
          </p>
        </form>
      </CardContent>
    </Card>
  )
}

export default ReviewForm
