import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const pathname = request.nextUrl.pathname

  // Handle admin routes - skip middleware auth, handled client-side with JWT
  if (pathname.startsWith('/admin')) {
    return supabaseResponse
  }

  // Handle member routes (existing logic)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // If user is not logged in and trying to access protected routes
  if (!user && (pathname.startsWith('/register') || pathname.startsWith('/dashboard'))) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  // If user is logged in, check if they have completed registration
  if (user && (pathname.startsWith('/register') || pathname.startsWith('/dashboard'))) {
    const { data: member } = await supabase
      .from('members')
      .select('id')
      .eq('user_id', user.id)
      .single()

    // If on register page but already has profile, redirect to dashboard
    if (pathname.startsWith('/register') && member) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }

    // If on dashboard but hasn't completed registration, redirect to register
    if (pathname.startsWith('/dashboard') && !member) {
      const url = request.nextUrl.clone()
      url.pathname = '/register'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}
