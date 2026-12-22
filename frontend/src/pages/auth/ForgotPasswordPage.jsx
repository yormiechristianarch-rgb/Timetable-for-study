import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MdEmail, MdArrowBack, MdCheckCircle } from 'react-icons/md'
import { authAPI } from '../../services/api'
import AuthLayout from './AuthLayout'
import toast from 'react-hot-toast'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await authAPI.forgotPassword(email)
      setSent(true)
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle="">
        <div className="text-center py-4">
          <MdCheckCircle className="text-5xl text-green-500 mx-auto mb-4" />
          <p className="text-sm text-gray-600 mb-6">
            If <strong>{email}</strong> is registered, you'll receive a password reset link shortly.
          </p>
          <Link to="/login" className="btn-primary w-full inline-flex">Back to Sign In</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
          <div className="relative">
            <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="input-field pl-9" placeholder="you@example.com" required />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? 'Sending...' : 'Send reset link'}
        </button>
        <Link to="/login" className="flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-gray-900">
          <MdArrowBack /> Back to Sign In
        </Link>
      </form>
    </AuthLayout>
  )
}
