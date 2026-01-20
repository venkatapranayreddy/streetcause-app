import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/register'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Check if user has completed registration
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        const { data: member } = await supabase
          .from('members')
          .select('id')
          .eq('user_id', user.id)
          .single()

        // If member profile exists, redirect to dashboard
        if (member) {
          return NextResponse.redirect(`${origin}/dashboard`)
        }
      }

      // New user or no profile, redirect to registration
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Return to home page if there's an error
  return NextResponse.redirect(`${origin}/?error=auth_callback_error`)
}
