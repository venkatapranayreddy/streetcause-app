# Street Cause - Google SSO + Registration Plan

## Overview
Implement Google SSO authentication using Supabase with a post-login registration form to collect member details.

## Tech Stack
- **Frontend**: Next.js 14 (App Router)
- **Auth/Backend**: Supabase (Google OAuth + PostgreSQL)
- **Styling**: Tailwind CSS
- **File Storage**: Supabase Storage (for profile pics, Govt ID, signatures)

---

## Phase 1: Project Setup

### 1.1 Initialize Next.js Project
```bash
npx create-next-app@latest streetcause-app --typescript --tailwind --eslint --app
```

### 1.2 Install Dependencies
```bash
npm install @supabase/supabase-js @supabase/ssr
```

### 1.3 Project Structure
```
/streetcause-app
├── app/
│   ├── layout.tsx
│   ├── page.tsx              # Landing/Login page
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts      # OAuth callback handler
│   ├── register/
│   │   └── page.tsx          # Registration form
│   └── dashboard/
│       └── page.tsx          # Post-registration landing
├── components/
│   ├── GoogleSignInButton.tsx
│   ├── RegistrationForm.tsx
│   └── ui/                   # Reusable UI components
├── lib/
│   ├── supabase/
│   │   ├── client.ts         # Browser client
│   │   └── server.ts         # Server client
│   └── types.ts              # TypeScript types
└── middleware.ts             # Auth protection
```

---

## Phase 2: Supabase Configuration

### 2.1 Supabase Project Setup
1. Create new Supabase project (or use existing)
2. Enable Google OAuth provider in Authentication > Providers
3. Configure Google Cloud Console:
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `https://<project>.supabase.co/auth/v1/callback`

### 2.2 Database Schema

**Tables to create:**

```sql
-- Cities table
CREATE TABLE cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Affiliations table (linked to city)
CREATE TABLE affiliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Roles table
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Members table (main user profile)
CREATE TABLE members (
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
  member_code VARCHAR(20) UNIQUE, -- Generated member ID
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Approvers view (members who can approve)
CREATE VIEW approvers AS
SELECT id, full_name, email, affiliation_id
FROM members
WHERE role_id IN (SELECT id FROM roles WHERE name IN ('Manager', 'Lead', 'Admin'));
```

### 2.3 Storage Buckets
- `profile-pictures` - Public bucket for profile images
- `govt-ids` - Private bucket for government ID documents
- `signatures` - Private bucket for digital signatures

### 2.4 Row Level Security (RLS)
```sql
-- Members can read their own data
CREATE POLICY "Users can view own profile"
ON members FOR SELECT
USING (auth.uid() = user_id);

-- Members can insert their own profile
CREATE POLICY "Users can create own profile"
ON members FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Members can update their own profile
CREATE POLICY "Users can update own profile"
ON members FOR UPDATE
USING (auth.uid() = user_id);
```

---

## Phase 3: Authentication Flow

### 3.1 Flow Diagram
```
[Landing Page]
    ↓ Click "Sign up with Google"
[Google OAuth]
    ↓ Authenticate
[Supabase Callback]
    ↓ Check if member profile exists
    ├─ NO → Redirect to /register
    └─ YES → Redirect to /dashboard
```

### 3.2 Implementation Files

**app/page.tsx** - Landing page with Google Sign-in button
- Display Street Cause logo
- "Sign Up" heading
- Google Sign-in button (calls Supabase OAuth)

**app/auth/callback/route.ts** - OAuth callback handler
- Exchange code for session
- Check if user has completed registration (member record exists)
- Redirect accordingly

**middleware.ts** - Route protection
- Protect /register and /dashboard routes
- Redirect unauthenticated users to login
- Redirect authenticated users without profile to /register

---

## Phase 4: Registration Form

### 4.1 Form Fields
| Field | Type | Source | Notes |
|-------|------|--------|-------|
| Full Name | Text (disabled) | Google | Pre-filled from OAuth |
| Email | Text (disabled) | Google | Pre-filled from OAuth |
| Phone Number | Text | User input | Required |
| City | Dropdown | API | Fetches from `cities` table |
| Affiliation | Dropdown | API | Filtered by selected city |
| Role | Dropdown | API | Fetches from `roles` table |
| Approver | Dropdown | API | Filtered by affiliation |
| Govt ID | File upload | User input | Upload to Supabase Storage |
| Profile Picture | File upload | User input | Upload to Supabase Storage |
| Address | Textarea | User input | Required |
| Digital Signature | File/Canvas | User input | Upload or draw signature |
| Terms & Conditions | Checkbox | User input | Required to submit |

### 4.2 Cascading Dropdowns Logic
1. User selects **City** → Fetch affiliations for that city
2. User selects **Affiliation** → Fetch approvers for that affiliation
3. User selects **Role** → Independent dropdown

### 4.3 Form Submission
1. Validate all required fields
2. Upload files to Supabase Storage
3. Insert member record with file URLs
4. Generate unique member code
5. Redirect to dashboard/confirmation

---

## Phase 5: Files to Create

| File | Purpose |
|------|---------|
| `app/page.tsx` | Landing page with Google sign-in |
| `app/auth/callback/route.ts` | OAuth callback handler |
| `app/register/page.tsx` | Registration form page |
| `app/dashboard/page.tsx` | Post-registration landing |
| `components/GoogleSignInButton.tsx` | Reusable sign-in button |
| `components/RegistrationForm.tsx` | Main registration form |
| `lib/supabase/client.ts` | Browser Supabase client |
| `lib/supabase/server.ts` | Server Supabase client |
| `lib/supabase/middleware.ts` | Middleware helper |
| `middleware.ts` | Route protection |
| `.env.local` | Supabase credentials |

---

## Phase 6: Verification

### Testing Checklist
- [ ] Google Sign-in redirects to Google OAuth
- [ ] After Google auth, new users land on /register
- [ ] Registration form pre-fills name and email from Google
- [ ] City dropdown populates correctly
- [ ] Affiliation dropdown filters by selected city
- [ ] File uploads work for profile pic, govt ID, signature
- [ ] Form submission creates member record
- [ ] After registration, user is redirected to dashboard
- [ ] Returning users (with profile) go directly to dashboard

### Manual Testing Steps
1. Start dev server: `npm run dev`
2. Open http://localhost:3000
3. Click "Sign up with Google"
4. Complete Google authentication
5. Verify redirect to /register with pre-filled fields
6. Fill remaining fields and submit
7. Verify redirect to dashboard and data in Supabase

---

## Environment Variables Required
```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

---

## Out of Scope (for later phases)
- Payment integration
- Approval workflow notifications
- Member management dashboard
- Multiple affiliations per member
