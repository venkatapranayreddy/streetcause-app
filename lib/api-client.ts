const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface ApiResponse<T> {
  data?: T
  error?: string
}

class ApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  setToken(token: string | null) {
    this.token = token
    if (token) {
      localStorage.setItem('admin_token', token)
    } else {
      localStorage.removeItem('admin_token')
    }
  }

  getToken(): string | null {
    if (this.token) return this.token
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('admin_token')
    }
    return this.token
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`
    const token = this.getToken()

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        return { error: data.detail || data.message || 'Request failed' }
      }

      return { data }
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Network error' }
    }
  }

  async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' })
  }

  async post<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  async put<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  }

  // Auth endpoints
  async login(username: string, password: string, cityId?: string) {
    const response = await this.post<{ access_token: string; token_type: string }>('/auth/login', {
      username,
      password,
      city_id: cityId || null,
    })

    if (response.data?.access_token) {
      this.setToken(response.data.access_token)
    }

    return response
  }

  logout() {
    this.setToken(null)
  }

  async getCurrentUser() {
    return this.get<AdminUser>('/auth/me')
  }

  async setupAdmin(username: string, password: string, fullName: string, secretKey: string) {
    return this.post<{ message: string }>('/auth/setup', {
      username,
      password,
      full_name: fullName,
      role_level: 'L8',
      secret_key: secretKey,
    })
  }

  // Cities endpoints
  async getCities() {
    return this.get<City[]>('/cities/')
  }

  async getCity(id: string) {
    return this.get<City>(`/cities/${id}`)
  }

  async createCity(city: CreateCityRequest) {
    return this.post<City>('/cities/', city)
  }

  async updateCity(id: string, city: UpdateCityRequest) {
    return this.put<City>(`/cities/${id}`, city)
  }

  async deleteCity(id: string) {
    return this.delete<{ message: string }>(`/cities/${id}`)
  }

  // Common endpoints
  async getPositions() {
    return this.get<Position[]>('/common/positions')
  }

  async getMyPrivileges() {
    return this.get<RolePrivilege[]>('/common/privileges')
  }
}

// Types
export interface AdminUser {
  id: string
  username: string
  email: string | null
  full_name: string
  position_id: string | null
  position_name: string | null
  role_level: string
  city_id: string | null
  city_name: string | null
  city_display_name: string | null
  is_national: boolean
  is_active: boolean
  last_login: string | null
  created_at: string
}

export interface City {
  id: string
  name: string
  display_name: string | null
  initial_funds: number
  initial_spent: number
  created_at: string
}

export interface CreateCityRequest {
  name: string
  display_name?: string
  initial_funds?: number
  initial_spent?: number
}

export interface UpdateCityRequest {
  name?: string
  display_name?: string
  initial_funds?: number
  initial_spent?: number
}

export interface Position {
  id: string
  name: string
  description: string | null
  created_at: string
}

export interface RolePrivilege {
  id: string
  role_level: string
  module: string
  can_view: boolean
  can_create: boolean
  can_edit: boolean
  can_delete: boolean
  created_at: string
}

// Export singleton instance
export const apiClient = new ApiClient(API_BASE_URL)
