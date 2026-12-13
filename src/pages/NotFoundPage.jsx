import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button.jsx'

const NotFoundPage = () => (
  <div className="max-w-4xl mx-auto px-4 py-8 text-center">
    <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
    <h2 className="text-3xl font-bold mb-6">Sidan hittades inte</h2>
    <p className="mb-4">Den sida du letar efter existerar inte.</p>
    <Link to="/"><Button className="bg-[#14233b] hover:bg-[#c83b3b]">Tillbaka till startsidan</Button></Link>
  </div>
)

export default NotFoundPage
