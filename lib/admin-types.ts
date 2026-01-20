export type RoleLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8'

export interface Position {
  id: string
  name: string
  description: string | null
  created_at: string
}

export interface AdminUser {
  id: string
  username: string
  email: string | null
  full_name: string
  position_id: string | null
  role_level: RoleLevel
  city_id: string | null
  is_national: boolean
  is_active: boolean
  last_login: string | null
  created_at: string
  updated_at: string
}

export interface AdminUserFull extends AdminUser {
  position_name: string | null
  city_name: string | null
  city_display_name: string | null
}

export interface AdminSession {
  id: string
  admin_user_id: string
  session_token: string
  city_id: string | null
  expires_at: string
  created_at: string
}

export interface RolePrivilege {
  id: string
  role_level: RoleLevel
  module: string
  can_view: boolean
  can_create: boolean
  can_edit: boolean
  can_delete: boolean
  created_at: string
}

export interface AdminLoginCredentials {
  position_id: string
  city_id: string
  username: string
  password: string
}

export interface AdminAuthState {
  user: AdminUserFull | null
  session: AdminSession | null
  privileges: RolePrivilege[]
  selectedCityId: string | null
}

export const MODULE_NAMES: Record<string, string> = {
  income: 'Income',
  pnl: 'P&L',
  project: 'Projects',
  affiliation: 'Affiliations',
  roles: 'Roles',
  event: 'Events',
  expense: 'Expenses',
  grid_view: 'Grid View',
  members: 'Members',
  reports: 'Reports',
  cms: 'CMS',
  gallery: 'Gallery',
  dashboard: 'Dashboard',
  cities: 'Cities',
  finance: 'Finance',
}
