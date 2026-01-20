'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { apiClient, AdminUser, RolePrivilege } from './api-client'
import { useRouter } from 'next/navigation'

interface AdminContextType {
  user: AdminUser | null
  privileges: RolePrivilege[]
  isLoading: boolean
  isAuthenticated: boolean
  login: (username: string, password: string, cityId?: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  refreshUser: () => Promise<void>
  canAccess: (module: string, action: 'view' | 'create' | 'edit' | 'delete') => boolean
}

const AdminContext = createContext<AdminContextType | undefined>(undefined)

export function AdminProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [privileges, setPrivileges] = useState<RolePrivilege[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const refreshUser = async () => {
    const token = apiClient.getToken()
    if (!token) {
      setUser(null)
      setPrivileges([])
      setIsLoading(false)
      return
    }

    try {
      const userResponse = await apiClient.getCurrentUser()
      if (userResponse.data) {
        setUser(userResponse.data)

        // Fetch privileges
        const privResponse = await apiClient.getMyPrivileges()
        if (privResponse.data) {
          setPrivileges(privResponse.data)
        }
      } else {
        // Token invalid, clear it
        apiClient.logout()
        setUser(null)
        setPrivileges([])
      }
    } catch (error) {
      console.error('Error refreshing user:', error)
      apiClient.logout()
      setUser(null)
      setPrivileges([])
    }

    setIsLoading(false)
  }

  useEffect(() => {
    refreshUser()
  }, [])

  const login = async (username: string, password: string, cityId?: string) => {
    const response = await apiClient.login(username, password, cityId)
    if (response.data) {
      await refreshUser()
      return { success: true }
    }
    return { success: false, error: response.error || 'Login failed' }
  }

  const logout = () => {
    apiClient.logout()
    setUser(null)
    setPrivileges([])
    router.push('/admin/login')
  }

  const canAccess = (module: string, action: 'view' | 'create' | 'edit' | 'delete'): boolean => {
    const privilege = privileges.find(p => p.module === module)
    if (!privilege) return false

    switch (action) {
      case 'view': return privilege.can_view
      case 'create': return privilege.can_create
      case 'edit': return privilege.can_edit
      case 'delete': return privilege.can_delete
      default: return false
    }
  }

  return (
    <AdminContext.Provider value={{
      user,
      privileges,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refreshUser,
      canAccess,
    }}>
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  const context = useContext(AdminContext)
  if (context === undefined) {
    throw new Error('useAdmin must be used within an AdminProvider')
  }
  return context
}
