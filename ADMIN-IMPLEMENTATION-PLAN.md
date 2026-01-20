# Street Cause Admin Interface - Implementation Plan

## Overview
Build an admin-only interface for managing Street Cause operations including cities, finances, members, projects, and reports. Access is controlled via username/password with role-based privileges (L1-L8 hierarchy).

## Tech Stack
- **Frontend**: Next.js 14 (App Router) - Same project as member registration
- **Auth**: Supabase Auth (email/password for admin users)
- **Database**: Supabase PostgreSQL
- **Styling**: Tailwind CSS
- **Charts**: Recharts (for dashboard visualizations)
- **Reports**: jsPDF + xlsx (for PDF/Excel exports)

---

## Role Hierarchy (L1-L8)

| Role Level | Income | P&L | Create Project | Create Affiliation | Create Roles | Create Event | Create Expense | Grid View |
|------------|--------|-----|----------------|-------------------|--------------|--------------|----------------|-----------|
| L1 | x | | | | | | | |
| L2 | x | xx | xx | | | | xx | |
| L3 | x | x | x | | | x | x | x |
| L4 | x | x | x | | | x | x | x |
| L5 | x | x | x | x | x | x | x | x |
| L6 | x | x | x | x | x | x | x | x |
| L7 | x | x | x | x | x | x | x | x |
| L8 | x | x | x | x | x | x | x | x |

**Positions:** Digital Head, Finance Head, and other admin roles

---

## Phase 1: Admin Authentication & Database Schema

### 1.1 Database Schema Updates

```sql
-- Admin users table (separate from members)
CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  position VARCHAR(100) NOT NULL, -- Digital Head, Finance Head, etc.
  role_level VARCHAR(10) NOT NULL, -- L1-L8
  city_id UUID REFERENCES cities(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Update cities table with financial fields
ALTER TABLE cities ADD COLUMN IF NOT EXISTS display_name VARCHAR(10);
ALTER TABLE cities ADD COLUMN IF NOT EXISTS initial_funds DECIMAL(15,2) DEFAULT 0;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS initial_spent DECIMAL(15,2) DEFAULT 0;

-- Positions table
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Role privileges table
CREATE TABLE role_privileges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_level VARCHAR(10) NOT NULL,
  module VARCHAR(100) NOT NULL,
  can_view BOOLEAN DEFAULT FALSE,
  can_create BOOLEAN DEFAULT FALSE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_delete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 1.2 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/login/page.tsx` | Admin login page |
| `app/admin/layout.tsx` | Admin layout with sidebar |
| `components/admin/AdminLoginForm.tsx` | Login form component |
| `lib/admin-auth.ts` | Admin authentication utilities |
| `middleware.ts` | Update to protect /admin routes |

### 1.3 Login Flow
1. Select Position dropdown
2. Select City dropdown (filtered by position access)
3. Enter username
4. Enter password
5. Validate credentials and role
6. Redirect to admin dashboard

---

## Phase 2: Admin Layout & Dashboard

### 2.1 Navigation Structure
```
├── StreetCause Data (dropdown)
│   ├── Finances
│   ├── Projects
│   ├── Members
│   ├── Alumni
│   ├── Affiliation Management
│   └── Certificates
├── Dashboard
├── CMS Management
├── Gallery
└── Cities (dropdown)
    ├── Create City
    ├── Manage City
    ├── Add Account
    └── Manage Account
```

### 2.2 Dashboard Components
- **National Overall Count** card (Total Raised, Spent, Members, Remaining)
- **Monthly Fund Raise Chart** (Bar chart - Jan to Dec)
- **Cities Fundraised Count** table
- **Cities Spent Count** table
- **Cities Member Count** table
- **Overview Funds** table (recent donations)

### 2.3 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/dashboard/page.tsx` | Main dashboard |
| `components/admin/Sidebar.tsx` | Navigation sidebar |
| `components/admin/Header.tsx` | Top header with user info |
| `components/admin/StatsCard.tsx` | Reusable stats card |
| `components/admin/FundRaiseChart.tsx` | Monthly chart |
| `components/admin/CitiesTable.tsx` | Cities data table |
| `components/admin/DonationsTable.tsx` | Recent donations |

---

## Phase 3: Cities Management

### 3.1 Features
- **Create City**: Form with City Name, Display Name, Initial Fund Raise, Initial Spent
- **Manage City**: Table view with Edit/Delete actions
- **Add Account**: Bank account management for cities
- **Manage Account**: View/Edit bank accounts

### 3.2 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/cities/page.tsx` | Cities management layout |
| `app/admin/cities/create/page.tsx` | Create city form |
| `app/admin/cities/manage/page.tsx` | Manage cities table |
| `app/admin/cities/accounts/page.tsx` | Account management |
| `components/admin/CityForm.tsx` | Reusable city form |
| `components/admin/CitiesDataTable.tsx` | Cities CRUD table |

---

## Phase 4: Finance Management

### 4.1 Features
- **National Finance Details**: View by city and year
- **Finance Year filtering**: 2019-20, 2020-21, etc.
- **Monthly View**: Drill down to monthly data
- **View Affiliations**: See affiliation-level finances

### 4.2 Database Schema
```sql
-- Finance records table
CREATE TABLE finance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id UUID REFERENCES cities(id),
  affiliation_id UUID REFERENCES affiliations(id),
  finance_year VARCHAR(10) NOT NULL, -- 2024-25
  month VARCHAR(20),
  income_type VARCHAR(50), -- one-time, recurring, pass-sales
  expense_type VARCHAR(50), -- project, event
  amount DECIMAL(15,2) NOT NULL,
  transaction_type VARCHAR(20) NOT NULL, -- credit, debit
  donor_name VARCHAR(200),
  donor_phone VARCHAR(20),
  donor_email VARCHAR(255),
  source VARCHAR(100), -- UPI, Bank Transfer, Cash
  transaction_id VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.3 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/finance/page.tsx` | National finance view |
| `app/admin/finance/[year]/page.tsx` | Year-specific view |
| `app/admin/finance/affiliations/page.tsx` | Affiliation finances |
| `components/admin/FinanceTable.tsx` | Finance data table |
| `components/admin/FinanceFilters.tsx` | Filter components |

---

## Phase 5: Member Management

### 5.1 Features
- View members by affiliation
- Edit member privileges
- Bulk privilege updates
- Member approval workflow

### 5.2 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/members/page.tsx` | Members list |
| `app/admin/members/[id]/page.tsx` | Member details |
| `app/admin/members/privileges/page.tsx` | Privilege management |
| `components/admin/MembersTable.tsx` | Members data table |
| `components/admin/PrivilegeEditor.tsx` | Privilege checkboxes |

---

## Phase 6: Reports Management

### 6.1 Report Types
- **Finance Reports**: Income, Expenses, Advances
- **Project Reports**: By affiliation, department, category
- **Member Reports**: Member data exports
- **Event Reports**: Event-specific data

### 6.2 Filter Options
- Select Term (Financial Year / Street Cause Term Year)
- Select Year
- Custom Date Range
- Specific data filters (Income type, Expense type, etc.)

### 6.3 Export Formats
- PDF (using jsPDF)
- Excel (using xlsx library)

### 6.4 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/reports/page.tsx` | Reports dashboard |
| `app/admin/reports/finance/page.tsx` | Finance reports |
| `app/admin/reports/projects/page.tsx` | Project reports |
| `app/admin/reports/members/page.tsx` | Member reports |
| `components/admin/ReportFilters.tsx` | Report filter UI |
| `components/admin/ReportPreview.tsx` | Report preview |
| `lib/report-generator.ts` | PDF/Excel generation |

---

## Phase 7: CMS & Gallery Management

### 7.1 CMS Features
- Content management for website
- Announcements
- News/Updates

### 7.2 Gallery Features
- Image uploads
- Album management
- Media organization

### 7.3 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/cms/page.tsx` | CMS dashboard |
| `app/admin/gallery/page.tsx` | Gallery management |
| `components/admin/ContentEditor.tsx` | Rich text editor |
| `components/admin/ImageUploader.tsx` | Image upload component |

---

## Phase 8: Affiliation Management

### 8.1 Features
- Create/Edit affiliations
- Assign members to affiliations
- Manage affiliation hierarchy

### 8.2 Files to Create
| File | Purpose |
|------|---------|
| `app/admin/affiliations/page.tsx` | Affiliations list |
| `app/admin/affiliations/create/page.tsx` | Create affiliation |
| `app/admin/affiliations/[id]/page.tsx` | Affiliation details |

---

## Project Structure (Admin Section)

```
/streetcause-app
├── app/
│   ├── admin/
│   │   ├── layout.tsx              # Admin layout with sidebar
│   │   ├── login/
│   │   │   └── page.tsx            # Admin login
│   │   ├── dashboard/
│   │   │   └── page.tsx            # Admin dashboard
│   │   ├── cities/
│   │   │   ├── page.tsx            # Cities overview
│   │   │   ├── create/page.tsx     # Create city
│   │   │   ├── manage/page.tsx     # Manage cities
│   │   │   └── accounts/page.tsx   # Bank accounts
│   │   ├── finance/
│   │   │   ├── page.tsx            # National finance
│   │   │   └── [year]/page.tsx     # Year view
│   │   ├── members/
│   │   │   ├── page.tsx            # Members list
│   │   │   └── privileges/page.tsx # Privilege management
│   │   ├── reports/
│   │   │   ├── page.tsx            # Reports dashboard
│   │   │   ├── finance/page.tsx    # Finance reports
│   │   │   └── projects/page.tsx   # Project reports
│   │   ├── cms/
│   │   │   └── page.tsx            # CMS management
│   │   ├── gallery/
│   │   │   └── page.tsx            # Gallery management
│   │   └── affiliations/
│   │       ├── page.tsx            # Affiliations list
│   │       └── create/page.tsx     # Create affiliation
├── components/
│   └── admin/
│       ├── Sidebar.tsx
│       ├── Header.tsx
│       ├── AdminLoginForm.tsx
│       ├── StatsCard.tsx
│       ├── DataTable.tsx
│       └── ... (other components)
└── lib/
    ├── admin-auth.ts
    └── report-generator.ts
```

---

## Dependencies to Install

```bash
npm install recharts jspdf xlsx bcryptjs
npm install -D @types/bcryptjs
```

---

## Implementation Order

| Phase | Description | Priority |
|-------|-------------|----------|
| Phase 1 | Admin Auth & Schema | High |
| Phase 2 | Layout & Dashboard | High |
| Phase 3 | Cities Management | High |
| Phase 4 | Finance Management | Medium |
| Phase 5 | Member Management | Medium |
| Phase 6 | Reports | Medium |
| Phase 7 | CMS & Gallery | Low |
| Phase 8 | Affiliation Management | Low |

---

## Notes
- Admin users are created manually (not self-registration)
- Role-based access controls all features
- All financial data is auditable
- Reports support PDF and Excel export
