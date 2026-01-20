'use client'

import { useState, useEffect } from 'react'
import { useAdmin } from '@/lib/admin-context'
import { apiClient, Position } from '@/lib/api-client'

export default function AdminLoginForm() {
  const { login, isAuthenticated, isLoading: authLoading } = useAdmin()

  const [positions, setPositions] = useState<Position[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loginSuccess, setLoginSuccess] = useState(false)

  const [formData, setFormData] = useState({
    position_id: '',
    username: '',
    password: '',
  })

  // Redirect if already authenticated or just logged in successfully
  useEffect(() => {
    if (!authLoading && (isAuthenticated || loginSuccess)) {
      window.location.href = '/admin/dashboard'
    }
  }, [authLoading, isAuthenticated, loginSuccess])

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const positionsRes = await apiClient.getPositions()
        if (positionsRes.data) setPositions(positionsRes.data)
      } catch (err) {
        console.error('Error fetching data:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const result = await login(formData.username, formData.password)

      if (!result.success) {
        throw new Error(result.error || 'Login failed')
      }

      // Set login success flag to trigger redirect
      setLoginSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setIsSubmitting(false)
    }
  }

  if (isLoading || authLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500"></div>
      </div>
    )
  }

  // Show loading while redirecting after successful login
  if (loginSuccess) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500 mb-4"></div>
        <p className="text-gray-600">Redirecting to dashboard...</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Position Dropdown */}
      <div>
        <select
          value={formData.position_id}
          onChange={(e) => setFormData({ ...formData, position_id: e.target.value })}
          className="w-full px-4 py-3 bg-sky-100 border-0 rounded-lg text-gray-700 focus:ring-2 focus:ring-sky-500 focus:outline-none appearance-none cursor-pointer"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23374151'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 1rem center',
            backgroundSize: '1.5rem',
          }}
        >
          <option value="">Select the Position</option>
          {positions.map((position) => (
            <option key={position.id} value={position.id}>
              {position.name}
            </option>
          ))}
        </select>
      </div>

      {/* Username */}
      <div>
        <input
          type="text"
          value={formData.username}
          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
          placeholder="username"
          className="w-full px-4 py-3 bg-gray-100 border-0 rounded-lg text-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          required
        />
      </div>

      {/* Password */}
      <div>
        <input
          type="password"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder="password"
          className="w-full px-4 py-3 bg-gray-100 border-0 rounded-lg text-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          required
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 px-6 bg-sky-400 text-white font-semibold rounded-lg hover:bg-sky-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-6"
      >
        {isSubmitting ? 'LOGGING IN...' : 'LOG IN'}
      </button>
    </form>
  )
}
