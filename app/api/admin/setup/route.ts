import { createAdminUser } from '@/lib/admin-auth'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// This endpoint creates an initial admin user
// Should be disabled or protected in production
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { username, password, full_name, role_level, secret_key } = body

    // Simple protection - require a secret key
    if (secret_key !== process.env.ADMIN_SETUP_SECRET && secret_key !== 'streetcause-setup-2024') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (!username || !password || !full_name) {
      return NextResponse.json(
        { error: 'Username, password, and full_name are required' },
        { status: 400 }
      )
    }

    const result = await createAdminUser(
      username,
      password,
      full_name,
      role_level || 'L8',
      undefined,
      undefined,
      true // is_national
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Admin user created successfully',
      userId: result.userId,
    })
  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to check if any admin exists
export async function GET() {
  try {
    const supabase = await createClient()

    const { count } = await supabase
      .from('admin_users')
      .select('*', { count: 'exact', head: true })

    return NextResponse.json({
      hasAdminUsers: (count || 0) > 0,
      count: count || 0,
    })
  } catch (error) {
    console.error('Check error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
