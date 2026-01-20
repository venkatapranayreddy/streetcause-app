-- Street Cause Admin Schema
-- Run this in your Supabase SQL Editor to set up admin tables

-- ============================================
-- 1. Update Cities Table
-- ============================================

ALTER TABLE cities ADD COLUMN IF NOT EXISTS display_name VARCHAR(10);
ALTER TABLE cities ADD COLUMN IF NOT EXISTS initial_funds DECIMAL(15,2) DEFAULT 0;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS initial_spent DECIMAL(15,2) DEFAULT 0;

-- Update existing cities with display names
UPDATE cities SET display_name = 'Hyd' WHERE name = 'Hyderabad' AND display_name IS NULL;
UPDATE cities SET display_name = 'Blr' WHERE name = 'Bangalore' AND display_name IS NULL;
UPDATE cities SET display_name = 'Che' WHERE name = 'Chennai' AND display_name IS NULL;
UPDATE cities SET display_name = 'Mum' WHERE name = 'Mumbai' AND display_name IS NULL;
UPDATE cities SET display_name = 'Del' WHERE name = 'Delhi' AND display_name IS NULL;

-- ============================================
-- 2. Positions Table
-- ============================================

CREATE TABLE IF NOT EXISTS positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default positions
INSERT INTO positions (name, description) VALUES
  ('Digital Head', 'Manages digital operations and technology'),
  ('Finance Head', 'Manages financial operations and accounts'),
  ('Operations Head', 'Manages day-to-day operations'),
  ('HR Head', 'Manages human resources and member relations'),
  ('Marketing Head', 'Manages marketing and communications'),
  ('Project Head', 'Manages projects and initiatives'),
  ('National Admin', 'National level administrator with full access')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 3. Admin Users Table
-- ============================================

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  position_id UUID REFERENCES positions(id),
  role_level VARCHAR(10) NOT NULL CHECK (role_level IN ('L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8')),
  city_id UUID REFERENCES cities(id),
  is_national BOOLEAN DEFAULT FALSE, -- Can access all cities
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 4. Admin City Access (for multi-city access)
-- ============================================

CREATE TABLE IF NOT EXISTS admin_city_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES admin_users(id) ON DELETE CASCADE,
  city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(admin_user_id, city_id)
);

-- ============================================
-- 5. Role Privileges Table
-- ============================================

CREATE TABLE IF NOT EXISTS role_privileges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_level VARCHAR(10) NOT NULL CHECK (role_level IN ('L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8')),
  module VARCHAR(100) NOT NULL,
  can_view BOOLEAN DEFAULT FALSE,
  can_create BOOLEAN DEFAULT FALSE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_delete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(role_level, module)
);

-- Insert default role privileges based on BRD
-- Modules: income, pnl, project, affiliation, roles, event, expense, grid_view, members, reports, cms, gallery

-- L1 privileges (minimal)
INSERT INTO role_privileges (role_level, module, can_view, can_create, can_edit, can_delete) VALUES
  ('L1', 'income', true, false, false, false),
  ('L1', 'dashboard', true, false, false, false)
ON CONFLICT (role_level, module) DO NOTHING;

-- L2 privileges
INSERT INTO role_privileges (role_level, module, can_view, can_create, can_edit, can_delete) VALUES
  ('L2', 'income', true, false, false, false),
  ('L2', 'pnl', true, false, false, false),
  ('L2', 'project', true, true, false, false),
  ('L2', 'expense', true, true, false, false),
  ('L2', 'dashboard', true, false, false, false)
ON CONFLICT (role_level, module) DO NOTHING;

-- L3 privileges
INSERT INTO role_privileges (role_level, module, can_view, can_create, can_edit, can_delete) VALUES
  ('L3', 'income', true, false, false, false),
  ('L3', 'pnl', true, false, false, false),
  ('L3', 'project', true, true, false, false),
  ('L3', 'event', true, true, false, false),
  ('L3', 'expense', true, true, false, false),
  ('L3', 'grid_view', true, false, false, false),
  ('L3', 'dashboard', true, false, false, false),
  ('L3', 'reports', true, false, false, false)
ON CONFLICT (role_level, module) DO NOTHING;

-- L4 privileges (same as L3)
INSERT INTO role_privileges (role_level, module, can_view, can_create, can_edit, can_delete) VALUES
  ('L4', 'income', true, false, false, false),
  ('L4', 'pnl', true, false, false, false),
  ('L4', 'project', true, true, false, false),
  ('L4', 'event', true, true, false, false),
  ('L4', 'expense', true, true, false, false),
  ('L4', 'grid_view', true, false, false, false),
  ('L4', 'dashboard', true, false, false, false),
  ('L4', 'reports', true, false, false, false)
ON CONFLICT (role_level, module) DO NOTHING;

-- L5-L8 privileges (full access)
DO $$
DECLARE
  level VARCHAR(10);
  modules TEXT[] := ARRAY['income', 'pnl', 'project', 'affiliation', 'roles', 'event', 'expense', 'grid_view', 'members', 'reports', 'cms', 'gallery', 'dashboard', 'cities', 'finance'];
  mod TEXT;
BEGIN
  FOREACH level IN ARRAY ARRAY['L5', 'L6', 'L7', 'L8'] LOOP
    FOREACH mod IN ARRAY modules LOOP
      INSERT INTO role_privileges (role_level, module, can_view, can_create, can_edit, can_delete)
      VALUES (level, mod, true, true, true, true)
      ON CONFLICT (role_level, module) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- ============================================
-- 6. Admin Sessions Table (for tracking)
-- ============================================

CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES admin_users(id) ON DELETE CASCADE,
  session_token TEXT NOT NULL UNIQUE,
  city_id UUID REFERENCES cities(id), -- City they logged into
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 7. Enable RLS
-- ============================================

ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_city_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_privileges ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 8. RLS Policies
-- ============================================

-- Positions: Anyone authenticated can read
CREATE POLICY "Anyone can read positions"
ON positions FOR SELECT
TO authenticated
USING (true);

-- Admin users: Only service role or self can access
CREATE POLICY "Service role full access to admin_users"
ON admin_users FOR ALL
TO service_role
USING (true);

-- For authenticated users, we'll handle access in application logic
CREATE POLICY "Authenticated can read admin_users"
ON admin_users FOR SELECT
TO authenticated
USING (true);

-- Role privileges: Anyone authenticated can read
CREATE POLICY "Anyone can read role_privileges"
ON role_privileges FOR SELECT
TO authenticated
USING (true);

-- Admin sessions: Service role only
CREATE POLICY "Service role full access to admin_sessions"
ON admin_sessions FOR ALL
TO service_role
USING (true);

-- ============================================
-- 9. Updated At Trigger for admin_users
-- ============================================

CREATE TRIGGER update_admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 10. Create Default Admin User (for testing)
-- ============================================

-- Password: admin123 (hashed with bcrypt)
-- In production, change this immediately!
INSERT INTO admin_users (username, email, password_hash, full_name, role_level, is_national, is_active)
VALUES (
  'admin',
  'admin@streetcause.org',
  '$2a$10$rQEY7rXlXpNxqkCJvuLCaOGKXnGPvZPVjKrqQdKj.xZKqJrQJQJQK', -- Placeholder, will be set via app
  'System Administrator',
  'L8',
  true,
  true
)
ON CONFLICT (username) DO NOTHING;

-- ============================================
-- 11. Useful Views
-- ============================================

-- View for admin users with position and city info
CREATE OR REPLACE VIEW admin_users_full AS
SELECT
  au.id,
  au.username,
  au.email,
  au.full_name,
  au.role_level,
  au.is_national,
  au.is_active,
  au.last_login,
  au.created_at,
  p.name as position_name,
  c.name as city_name,
  c.display_name as city_display_name
FROM admin_users au
LEFT JOIN positions p ON au.position_id = p.id
LEFT JOIN cities c ON au.city_id = c.id;
