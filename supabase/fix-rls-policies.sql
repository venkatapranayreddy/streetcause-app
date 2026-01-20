-- Fix RLS policies for admin operations
-- Run this in your Supabase SQL Editor

-- Option 1: Disable RLS on cities table (simplest for admin-only access)
ALTER TABLE cities DISABLE ROW LEVEL SECURITY;

-- OR Option 2: Add policies that allow all operations (if you want to keep RLS)
-- Uncomment these if you prefer to keep RLS enabled:

-- DROP POLICY IF EXISTS "Allow all operations on cities" ON cities;
-- CREATE POLICY "Allow all operations on cities"
-- ON cities FOR ALL
-- USING (true)
-- WITH CHECK (true);

-- Also fix affiliations table if needed
ALTER TABLE affiliations DISABLE ROW LEVEL SECURITY;

-- Fix roles table if needed
ALTER TABLE roles DISABLE ROW LEVEL SECURITY;

-- Fix members table - keep RLS but add admin policy
-- CREATE POLICY "Admin full access to members"
-- ON members FOR ALL
-- USING (true)
-- WITH CHECK (true);
