import { useState } from 'react'
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js'
import { Button } from '@/components/ui/button.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Loader2, CreditCard, AlertCircle, CheckCircle } from 'lucide-react'

const StripePaymentForm = ({ 
  orderData, 
  onPaymentSuccess, 
  onPaymentError,
  isLoading: externalLoading = false 
}) => {
  const stripe = useStripe()
  const elements = useElements()
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!stripe || !elements) {
      return
    }

    setIsProcessing(true)
    setError(null)

    try {
      // Confirm payment
      const { error: submitError } = await elements.submit()
      if (submitError) {
        setError(submitError.message)
        setIsProcessing(false)
        return
      }

      // Process payment
      const { error: paymentError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/order-confirmation/${orderData.orderId}`,
          payment_method_data: {
            billing_details: {
              name: orderData.billingAddress?.name || orderData.shippingAddress?.name,
              email: orderData.customerEmail,
              address: {
                line1: orderData.billingAddress?.street || orderData.shippingAddress?.street,
                city: orderData.billingAddress?.city || orderData.shippingAddress?.city,
                postal_code: orderData.billingAddress?.postalCode || orderData.shippingAddress?.postalCode,
                country: 'SE'
              }
            }
          }
        },
        redirect: 'if_required'
      })

      if (paymentError) {
        setError(paymentError.message)
        onPaymentError && onPaymentError(paymentError)
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        setSuccess(true)
        onPaymentSuccess && onPaymentSuccess(paymentIntent)
      }
    } catch (err) {
      console.error('Payment error:', err)
      setError('Ett oväntat fel uppstod vid betalningen')
      onPaymentError && onPaymentError(err)
    } finally {
      setIsProcessing(false)
    }
  }

  const isLoading = isProcessing || externalLoading || !stripe || !elements

  if (success) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-green-700 mb-2">
          Betalning genomförd!
        </h3>
        <p className="text-gray-600">
          Din beställning har behandlats framgångsrikt.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Order Summary */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="font-semibold mb-2">Beställningssammanfattning</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Delsumma:</span>
            <span>{orderData.subtotal} kr</span>
          </div>
          {orderData.shipping > 0 && (
            <div className="flex justify-between">
              <span>Frakt:</span>
              <span>{orderData.shipping} kr</span>
            </div>
          )}
          {orderData.tax > 0 && (
            <div className="flex justify-between">
              <span>Moms:</span>
              <span>{orderData.tax} kr</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-lg border-t pt-2">
            <span>Totalt:</span>
            <span>{orderData.total} kr</span>
          </div>
        </div>
      </div>

      {/* Payment Element with Multiple Payment Methods */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <CreditCard className="w-5 h-5 text-gray-500" />
          <h3 className="font-semibold">Välj betalningsmetod</h3>
        </div>
        
        <div className="border rounded-lg p-4">
          <PaymentElement 
            options={{
              layout: 'tabs',
              paymentMethodOrder: ['card', 'klarna', 'swish'],
              fields: {
                billingDetails: 'auto'
              },
              terms: {
                card: 'never',
                klarna: 'auto'
              }
            }}
          />
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={isLoading}
        className="w-full bg-[#14233b] hover:bg-[#c83b3b] text-white py-3"
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Behandlar betalning...
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4 mr-2" />
            Slutför betalning - {orderData.total} kr
          </>
        )}
      </Button>

      {/* Security Notice */}
      <div className="text-xs text-gray-500 text-center">
        <p>🔒 Din betalning är säker och krypterad</p>
        <p>Vi sparar aldrig dina kortuppgifter</p>
      </div>
    </form>
  )
}

export default StripePaymentForm