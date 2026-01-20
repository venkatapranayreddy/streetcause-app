'use client'

import { createClient } from '@/lib/supabase/client'
import { City, Affiliation, Role, Approver } from '@/lib/types'
import { useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'

interface RegistrationFormProps {
  userEmail: string
  userName: string
  userId: string
}

export default function RegistrationForm({ userEmail, userName, userId }: RegistrationFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSignature, setHasSignature] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    phone_number: '',
    city_id: '',
    affiliation_id: '',
    role_id: '',
    approver_id: '',
    address: '',
    terms_accepted: false,
  })

  // File state
  const [govtIdFile, setGovtIdFile] = useState<File | null>(null)
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null)
  const [signatureMode, setSignatureMode] = useState<'draw' | 'upload'>('draw')
  const [signatureFile, setSignatureFile] = useState<File | null>(null)

  // Dropdown data
  const [cities, setCities] = useState<City[]>([])
  const [affiliations, setAffiliations] = useState<Affiliation[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [approvers, setApprovers] = useState<Approver[]>([])

  // Loading states
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch initial data
  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const [citiesRes, rolesRes] = await Promise.all([
          supabase.from('cities').select('*').order('name'),
          supabase.from('roles').select('*').order('name'),
        ])

        if (citiesRes.data) setCities(citiesRes.data)
        if (rolesRes.data) setRoles(rolesRes.data)
      } catch (err) {
        console.error('Error fetching data:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [supabase])

  // Fetch affiliations when city changes
  useEffect(() => {
    async function fetchAffiliations() {
      if (!formData.city_id) {
        setAffiliations([])
        setFormData(prev => ({ ...prev, affiliation_id: '', approver_id: '' }))
        return
      }

      const { data } = await supabase
        .from('affiliations')
        .select('*')
        .eq('city_id', formData.city_id)
        .order('name')

      if (data) setAffiliations(data)
    }

    fetchAffiliations()
  }, [formData.city_id, supabase])

  // Fetch approvers when affiliation changes
  useEffect(() => {
    async function fetchApprovers() {
      if (!formData.affiliation_id) {
        setApprovers([])
        setFormData(prev => ({ ...prev, approver_id: '' }))
        return
      }

      const { data } = await supabase
        .from('approvers')
        .select('*')
        .eq('affiliation_id', formData.affiliation_id)

      if (data) setApprovers(data)
    }

    fetchApprovers()
  }, [formData.affiliation_id, supabase])

  // Canvas signature handling
  useEffect(() => {
    const canvas = signatureCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
  }, [signatureMode])

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true)
    const canvas = signatureCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top

    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = signatureCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top

    ctx.lineTo(x, y)
    ctx.stroke()
    setHasSignature(true)
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearSignature = () => {
    const canvas = signatureCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    setHasSignature(false)
  }

  const getCanvasBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = signatureCanvasRef.current
      if (!canvas) {
        resolve(null)
        return
      }
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    })
  }

  const uploadFile = async (file: File | Blob, bucket: string, path: string): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true })

    if (error) {
      console.error('Upload error:', error)
      return null
    }

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path)

    return urlData.publicUrl
  }

  const generateMemberCode = () => {
    const prefix = 'SC'
    const timestamp = Date.now().toString(36).toUpperCase()
    const random = Math.random().toString(36).substring(2, 6).toUpperCase()
    return `${prefix}-${timestamp}-${random}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      // Validate required fields
      if (!formData.phone_number || !formData.city_id || !formData.affiliation_id ||
          !formData.role_id || !formData.address || !formData.terms_accepted) {
        throw new Error('Please fill in all required fields')
      }

      // Upload files
      let govtIdUrl: string | null = null
      let profilePictureUrl: string | null = null
      let signatureUrl: string | null = null

      if (govtIdFile) {
        govtIdUrl = await uploadFile(
          govtIdFile,
          'govt-ids',
          `${userId}/${Date.now()}-${govtIdFile.name}`
        )
      }

      if (profilePictureFile) {
        profilePictureUrl = await uploadFile(
          profilePictureFile,
          'profile-pictures',
          `${userId}/${Date.now()}-${profilePictureFile.name}`
        )
      }

      if (signatureMode === 'draw' && hasSignature) {
        const signatureBlob = await getCanvasBlob()
        if (signatureBlob) {
          signatureUrl = await uploadFile(
            signatureBlob,
            'signatures',
            `${userId}/${Date.now()}-signature.png`
          )
        }
      } else if (signatureMode === 'upload' && signatureFile) {
        signatureUrl = await uploadFile(
          signatureFile,
          'signatures',
          `${userId}/${Date.now()}-${signatureFile.name}`
        )
      }

      // Insert member record
      const { error: insertError } = await supabase.from('members').insert({
        user_id: userId,
        full_name: userName,
        email: userEmail,
        phone_number: formData.phone_number,
        city_id: formData.city_id,
        affiliation_id: formData.affiliation_id,
        role_id: formData.role_id,
        approver_id: formData.approver_id || null,
        address: formData.address,
        terms_accepted: formData.terms_accepted,
        govt_id_url: govtIdUrl,
        profile_picture_url: profilePictureUrl,
        digital_signature_url: signatureUrl,
        member_code: generateMemberCode(),
        registration_status: 'pending',
      })

      if (insertError) throw insertError

      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Pre-filled fields from Google */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input
            type="text"
            value={userName}
            disabled
            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            value={userEmail}
            disabled
            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
          />
        </div>
      </div>

      {/* Phone Number */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Phone Number <span className="text-red-500">*</span>
        </label>
        <input
          type="tel"
          value={formData.phone_number}
          onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Enter your phone number"
          required
        />
      </div>

      {/* City and Affiliation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            City <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.city_id}
            onChange={(e) => setFormData({ ...formData, city_id: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="">Select a city</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>{city.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Affiliation <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.affiliation_id}
            onChange={(e) => setFormData({ ...formData, affiliation_id: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!formData.city_id}
            required
          >
            <option value="">Select an affiliation</option>
            {affiliations.map((aff) => (
              <option key={aff.id} value={aff.id}>{aff.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Role and Approver */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Role <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.role_id}
            onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="">Select a role</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Approver</label>
          <select
            value={formData.approver_id}
            onChange={(e) => setFormData({ ...formData, approver_id: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!formData.affiliation_id}
          >
            <option value="">Select an approver (optional)</option>
            {approvers.map((approver) => (
              <option key={approver.id} value={approver.id}>{approver.full_name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address <span className="text-red-500">*</span>
        </label>
        <textarea
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          placeholder="Enter your address"
          required
        />
      </div>

      {/* File Uploads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Profile Picture</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setProfilePictureFile(e.target.files?.[0] || null)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-1 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Government ID</label>
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => setGovtIdFile(e.target.files?.[0] || null)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-1 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>
      </div>

      {/* Digital Signature */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Digital Signature</label>
        <div className="flex gap-4 mb-3">
          <button
            type="button"
            onClick={() => setSignatureMode('draw')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              signatureMode === 'draw'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Draw Signature
          </button>
          <button
            type="button"
            onClick={() => setSignatureMode('upload')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              signatureMode === 'upload'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Upload Signature
          </button>
        </div>

        {signatureMode === 'draw' ? (
          <div className="space-y-2">
            <canvas
              ref={signatureCanvasRef}
              width={400}
              height={150}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="border border-gray-300 rounded-lg cursor-crosshair touch-none"
            />
            <button
              type="button"
              onClick={clearSignature}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
            >
              Clear Signature
            </button>
          </div>
        ) : (
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setSignatureFile(e.target.files?.[0] || null)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-1 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        )}
      </div>

      {/* Terms and Conditions */}
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          id="terms"
          checked={formData.terms_accepted}
          onChange={(e) => setFormData({ ...formData, terms_accepted: e.target.checked })}
          className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          required
        />
        <label htmlFor="terms" className="text-sm text-gray-600">
          I agree to the{' '}
          <a href="#" className="text-blue-600 hover:underline">Terms and Conditions</a>
          {' '}and{' '}
          <a href="#" className="text-blue-600 hover:underline">Privacy Policy</a>
          <span className="text-red-500"> *</span>
        </label>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 px-6 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? 'Submitting...' : 'Complete Registration'}
      </button>
    </form>
  )
}
