-- Street Cause Database Schema
-- Run this in your Supabase SQL Editor to set up the database

-- ============================================
-- 1. Create Tables
-- ============================================

-- Cities table
CREATE TABLE IF NOT EXISTS cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Affiliations table (linked to city)
CREATE TABLE IF NOT EXISTS affiliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Members table (main user profile)
CREATE TABLE IF NOT EXISTS members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone_number VARCHAR(20),
  city_id UUID REFERENCES cities(id),
  affiliation_id UUID REFERENCES affiliations(id),
  role_id UUID REFERENCES roles(id),
  approver_id UUID REFERENCES members(id),
  govt_id_url TEXT,
  profile_picture_url TEXT,
  address TEXT,
  digital_signature_url TEXT,
  terms_accepted BOOLEAN DEFAULT FALSE,
  registration_status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected
  member_code VARCHAR(20) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. Create Views
-- ============================================

-- Approvers view (members who can approve)
CREATE OR REPLACE VIEW approvers AS
SELECT id, full_name, email, affiliation_id
FROM members
WHERE role_id IN (SELECT id FROM roles WHERE name IN ('Manager', 'Lead', 'Admin'));

-- ============================================
-- 3. Enable Row Level Security (RLS)
-- ============================================

ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. Create RLS Policies
-- ============================================

-- Cities: Anyone can read
CREATE POLICY "Anyone can read cities"
ON cities FOR SELECT
TO authenticated
USING (true);

-- Affiliations: Anyone can read
CREATE POLICY "Anyone can read affiliations"
ON affiliations FOR SELECT
TO authenticated
USING (true);

-- Roles: Anyone can read
CREATE POLICY "Anyone can read roles"
ON roles FOR SELECT
TO authenticated
USING (true);

-- Members: Users can view own profile
CREATE POLICY "Users can view own profile"
ON members FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Members: Users can create own profile
CREATE POLICY "Users can create own profile"
ON members FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Members: Users can update own profile
CREATE POLICY "Users can update own profile"
ON members FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================
-- 5. Create Storage Buckets
-- ============================================

-- Note: Run these in the SQL Editor or create buckets in the Supabase Dashboard

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('profile-pictures', 'profile-pictures', true),
  ('govt-ids', 'govt-ids', false),
  ('signatures', 'signatures', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for profile-pictures (public bucket)
CREATE POLICY "Anyone can read profile pictures"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'profile-pictures');

CREATE POLICY "Users can upload profile pictures"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can update their profile pictures"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policies for govt-ids (private bucket)
CREATE POLICY "Users can read own govt ids"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'govt-ids' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can upload govt ids"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'govt-ids' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policies for signatures (private bucket)
CREATE POLICY "Users can read own signatures"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'signatures' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can upload signatures"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'signatures' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================
-- 6. Seed Data (Optional - for testing)
-- ============================================

-- Insert sample cities
INSERT INTO cities (name) VALUES
  ('Hyderabad'),
  ('Bangalore'),
  ('Chennai'),
  ('Mumbai'),
  ('Delhi')
ON CONFLICT (name) DO NOTHING;

-- Insert sample roles
INSERT INTO roles (name) VALUES
  ('Volunteer'),
  ('Lead'),
  ('Manager'),
  ('Admin')
ON CONFLICT (name) DO NOTHING;

-- Insert sample affiliations (linked to cities)
INSERT INTO affiliations (name, city_id)
SELECT 'BITS Pilani Hyderabad', id FROM cities WHERE name = 'Hyderabad'
ON CONFLICT DO NOTHING;

INSERT INTO affiliations (name, city_id)
SELECT 'IIT Hyderabad', id FROM cities WHERE name = 'Hyderabad'
ON CONFLICT DO NOTHING;

INSERT INTO affiliations (name, city_id)
SELECT 'IIIT Bangalore', id FROM cities WHERE name = 'Bangalore'
ON CONFLICT DO NOTHING;

INSERT INTO affiliations (name, city_id)
SELECT 'IIT Madras', id FROM cities WHERE name = 'Chennai'
ON CONFLICT DO NOTHING;

INSERT INTO affiliations (name, city_id)
SELECT 'IIT Bombay', id FROM cities WHERE name = 'Mumbai'
ON CONFLICT DO NOTHING;

INSERT INTO affiliations (name, city_id)
SELECT 'IIT Delhi', id FROM cities WHERE name = 'Delhi'
ON CONFLICT DO NOTHING;

-- ============================================
-- 7. Create Updated At Trigger
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_members_updated_at
  BEFORE UPDATE ON members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
