import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import RegistrationForm from '@/components/RegistrationForm'
import Image from 'next/image'

export default async function RegisterPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // Check if user already has a profile
  const { data: member } = await supabase
    .from('members')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (member) {
    redirect('/dashboard')
  }

  const userName = user.user_metadata?.full_name || user.user_metadata?.name || 'User'
  const userEmail = user.email || ''

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm p-8">
          <div className="text-center mb-8">
            <Image
              src="/logo.jpg"
              alt="Street Cause - We Care"
              width={200}
              height={60}
              className="mx-auto mb-4"
            />
            <h1 className="text-2xl font-bold text-gray-900">Complete Your Registration</h1>
            <p className="text-gray-600 mt-2">Please fill in the details below to join Street Cause</p>
          </div>

          <RegistrationForm
            userEmail={userEmail}
            userName={userName}
            userId={user.id}
          />
        </div>
      </div>
    </main>
  )
}
