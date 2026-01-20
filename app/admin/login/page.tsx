import AdminLoginForm from '@/components/admin/AdminLoginForm'
import { getAdminSession } from '@/lib/admin-auth'
import { redirect } from 'next/navigation'
import Image from 'next/image'

export default async function AdminLoginPage() {
  // Check if already logged in
  const { user } = await getAdminSession()
  if (user) {
    redirect('/admin/dashboard')
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-white px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <Image
            src="/logo.jpg"
            alt="Street Cause - We Care"
            width={240}
            height={72}
            priority
          />
        </div>

        {/* Sign In Title */}
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-8">Admin Sign In</h1>

        {/* Login Form */}
        <AdminLoginForm />
      </div>
    </main>
  )
}
