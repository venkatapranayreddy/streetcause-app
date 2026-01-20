import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { AdminUserFull, AdminSession, RolePrivilege } from './admin-types'

const SESSION_COOKIE_NAME = 'admin_session'
const SESSION_DURATION_HOURS = 24

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

function generateSessionToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function adminLogin(
  username: string,
  password: string,
  cityId: string | null
): Promise<{ success: boolean; error?: string; user?: AdminUserFull }> {
  const supabase = await createClient()

  // Get admin user by username
  const { data: adminUser, error: userError } = await supabase
    .from('admin_users')
    .select('*')
    .eq('username', username)
    .eq('is_active', true)
    .single()

  if (userError || !adminUser) {
    return { success: false, error: 'Invalid username or password' }
  }

  // Verify password
  const isValidPassword = await verifyPassword(password, adminUser.password_hash)
  if (!isValidPassword) {
    return { success: false, error: 'Invalid username or password' }
  }

  // Check city access if not national admin
  if (!adminUser.is_national && cityId) {
    // Check if user has access to the selected city
    if (adminUser.city_id !== cityId) {
      // Check admin_city_access table for multi-city access
      const { data: cityAccess } = await supabase
        .from('admin_city_access')
        .select('id')
        .eq('admin_user_id', adminUser.id)
        .eq('city_id', cityId)
        .single()

      if (!cityAccess) {
        return { success: false, error: 'You do not have access to this city' }
      }
    }
  }

  // Create session
  const sessionToken = generateSessionToken()
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + SESSION_DURATION_HOURS)

  const { error: sessionError } = await supabase.from('admin_sessions').insert({
    admin_user_id: adminUser.id,
    session_token: sessionToken,
    city_id: cityId,
    expires_at: expiresAt.toISOString(),
  })

  if (sessionError) {
    console.error('Session creation error:', sessionError)
    return { success: false, error: 'Failed to create session' }
  }

  // Update last login
  await supabase
    .from('admin_users')
    .update({ last_login: new Date().toISOString() })
    .eq('id', adminUser.id)

  // Set session cookie
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  })

  // Get full user data
  const { data: fullUser } = await supabase
    .from('admin_users_full')
    .select('*')
    .eq('id', adminUser.id)
    .single()

  return { success: true, user: fullUser }
}

export async function adminLogout(): Promise<void> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (sessionToken) {
    const supabase = await createClient()
    await supabase.from('admin_sessions').delete().eq('session_token', sessionToken)
  }

  cookieStore.delete(SESSION_COOKIE_NAME)
}

export async function getAdminSession(): Promise<{
  user: AdminUserFull | null
  session: AdminSession | null
  cityId: string | null
}> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    return { user: null, session: null, cityId: null }
  }

  const supabase = await createClient()

  // Get session
  const { data: session, error: sessionError } = await supabase
    .from('admin_sessions')
    .select('*')
    .eq('session_token', sessionToken)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (sessionError || !session) {
    // Clean up invalid cookie
    cookieStore.delete(SESSION_COOKIE_NAME)
    return { user: null, session: null, cityId: null }
  }

  // Get user
  const { data: user, error: userError } = await supabase
    .from('admin_users_full')
    .select('*')
    .eq('id', session.admin_user_id)
    .eq('is_active', true)
    .single()

  if (userError || !user) {
    return { user: null, session: null, cityId: null }
  }

  return { user, session, cityId: session.city_id }
}

export async function getAdminPrivileges(roleLevel: string): Promise<RolePrivilege[]> {
  const supabase = await createClient()

  const { data: privileges, error } = await supabase
    .from('role_privileges')
    .select('*')
    .eq('role_level', roleLevel)

  if (error) {
    console.error('Error fetching privileges:', error)
    return []
  }

  return privileges || []
}

export function canAccess(
  privileges: RolePrivilege[],
  module: string,
  action: 'view' | 'create' | 'edit' | 'delete'
): boolean {
  const privilege = privileges.find(p => p.module === module)
  if (!privilege) return false

  switch (action) {
    case 'view':
      return privilege.can_view
    case 'create':
      return privilege.can_create
    case 'edit':
      return privilege.can_edit
    case 'delete':
      return privilege.can_delete
    default:
      return false
  }
}

export async function createAdminUser(
  username: string,
  password: string,
  fullName: string,
  roleLevel: string,
  positionId?: string,
  cityId?: string,
  isNational: boolean = false
): Promise<{ success: boolean; error?: string; userId?: string }> {
  const supabase = await createClient()

  // Check if username already exists
  const { data: existing } = await supabase
    .from('admin_users')
    .select('id')
    .eq('username', username)
    .single()

  if (existing) {
    return { success: false, error: 'Username already exists' }
  }

  const passwordHash = await hashPassword(password)

  const { data: newUser, error } = await supabase
    .from('admin_users')
    .insert({
      username,
      password_hash: passwordHash,
      full_name: fullName,
      role_level: roleLevel,
      position_id: positionId || null,
      city_id: cityId || null,
      is_national: isNational,
      is_active: true,
    })
    .select('id')
    .single()

  if (error) {
    console.error('Error creating admin user:', error)
    return { success: false, error: 'Failed to create user' }
  }

  return { success: true, userId: newUser.id }
}
