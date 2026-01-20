import GoogleSignInButton from '@/components/GoogleSignInButton'
import Image from 'next/image'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="text-center mb-10">
        <div className="mb-6">
          <Image
            src="/logo.jpg"
            alt="Street Cause - We Care"
            width={280}
            height={84}
            className="mx-auto"
            priority
          />
        </div>
        <p className="text-lg text-gray-600 mb-8">Join our community of changemakers</p>
      </div>

      <div className="w-full max-w-sm">
        <h2 className="text-xl font-semibold text-gray-800 text-center mb-6">Sign Up</h2>
        <GoogleSignInButton />
        <p className="mt-6 text-center text-sm text-gray-500">
          By signing up, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </main>
  )
}
