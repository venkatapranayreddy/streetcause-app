export interface City {
  id: string
  name: string
  created_at: string
}

export interface Affiliation {
  id: string
  name: string
  city_id: string
  created_at: string
}

export interface Role {
  id: string
  name: string
  created_at: string
}

export interface Member {
  id: string
  user_id: string
  full_name: string
  email: string
  phone_number: string | null
  city_id: string | null
  affiliation_id: string | null
  role_id: string | null
  approver_id: string | null
  govt_id_url: string | null
  profile_picture_url: string | null
  address: string | null
  digital_signature_url: string | null
  terms_accepted: boolean
  registration_status: 'pending' | 'approved' | 'rejected'
  member_code: string | null
  created_at: string
  updated_at: string
}

export interface Approver {
  id: string
  full_name: string
  email: string
  affiliation_id: string
}

export interface RegistrationFormData {
  full_name: string
  email: string
  phone_number: string
  city_id: string
  affiliation_id: string
  role_id: string
  approver_id: string
  address: string
  terms_accepted: boolean
  govt_id_file: File | null
  profile_picture_file: File | null
  digital_signature_file: File | null
}
