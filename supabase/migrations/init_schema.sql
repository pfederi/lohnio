-- Lohnio Database Schema
-- Supabase SQL Migration für Schweizer Lohnabrechnung

-- ============================================================================
-- EMPLOYER TABLE (Arbeitgeber)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.employer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  street TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  iban TEXT,
  bic TEXT,
  bank_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_employer_user_id ON public.employer(user_id);

-- ============================================================================
-- EMPLOYEES TABLE (Mitarbeiter)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  street TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT,
  ahv_number TEXT NOT NULL,
  date_of_birth TEXT, -- ISO format YYYY-MM-DD
  hourly_wage NUMERIC NOT NULL CHECK (hourly_wage >= 0),
  holiday_allowance_percent NUMERIC, -- z.B. 8.33 für 4 Wochen
  canton TEXT NOT NULL, -- z.B. "Zürich"
  procedure TEXT NOT NULL CHECK (procedure IN ('vereinfacht', 'ordentlich')), -- Abrechnungsverfahren
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  iban TEXT,
  bic TEXT,
  bank_name TEXT,
  quellensteuer_e0n BOOLEAN,
  quellensteuer_e0n_from TEXT, -- ISO format YYYY-MM-DD
  quellensteuer_e0n_to TEXT, -- ISO format YYYY-MM-DD
  hours_submit_token TEXT UNIQUE, -- Token für öffentliche Stundeneingabe ohne Login
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_employees_user_id ON public.employees(user_id);
CREATE INDEX IF NOT EXISTS idx_employees_hours_submit_token ON public.employees(hours_submit_token);

-- ============================================================================
-- HOUR_SUBMISSIONS TABLE (Stundeneingaben ohne Login)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hour_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period_month INTEGER NOT NULL CHECK (period_month >= 1 AND period_month <= 12),
  period_year INTEGER NOT NULL,
  hours NUMERIC NOT NULL CHECK (hours >= 0),
  weekend_hours NUMERIC, -- Wochenendstunden
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hour_submissions_employee_id ON public.hour_submissions(employee_id);
CREATE INDEX IF NOT EXISTS idx_hour_submissions_period ON public.hour_submissions(period_year, period_month);

-- ============================================================================
-- PAYROLL_ENTRIES TABLE (Lohnabrechnungen)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payroll_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period_month INTEGER NOT NULL CHECK (period_month >= 1 AND period_month <= 12),
  period_year INTEGER NOT NULL,
  hours NUMERIC NOT NULL CHECK (hours >= 0),
  weekend_hours NUMERIC, -- Wochenendstunden (Ausnahme)
  custom_entries JSONB, -- Array von {id, label, hours, paid}
  -- Berechnungen
  working_wage NUMERIC NOT NULL CHECK (working_wage >= 0), -- Arbeitslohn (Stundenlohn × Stunden)
  holiday_allowance NUMERIC NOT NULL CHECK (holiday_allowance >= 0), -- Ferienzuschlag
  weekend_allowance NUMERIC, -- Wochenendzuschlag 50% auf weekendHours
  thirteenth_month NUMERIC, -- 13. Monatslohn (nur im Dezember)
  gross_wage NUMERIC NOT NULL CHECK (gross_wage >= 0), -- Bruttolohn
  -- Abzüge
  ahv_deduction NUMERIC NOT NULL CHECK (ahv_deduction >= 0), -- AHV/IV/EO 5.300%
  alv_deduction NUMERIC NOT NULL CHECK (alv_deduction >= 0), -- ALV 1.10%
  ktv_deduction NUMERIC NOT NULL DEFAULT 0 CHECK (ktv_deduction >= 0), -- KTV
  nbu_deduction NUMERIC NOT NULL DEFAULT 0 CHECK (nbu_deduction >= 0), -- NBU
  total_deductions NUMERIC NOT NULL CHECK (total_deductions >= 0), -- Total Abzüge
  net_wage NUMERIC NOT NULL CHECK (net_wage >= 0), -- Nettolohn
  withholding_tax_e0n_deduction NUMERIC, -- Quellensteuerabzug E0N 5%
  paid BOOLEAN DEFAULT FALSE,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payroll_entries_user_id ON public.payroll_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_payroll_entries_employee_id ON public.payroll_entries(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_entries_period ON public.payroll_entries(period_year, period_month);

-- ============================================================================
-- ACCOUNT_MEMBERS TABLE (Benutzerverwaltung - gemeinsame Accounts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.account_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(account_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_account_members_account_id ON public.account_members(account_id);
CREATE INDEX IF NOT EXISTS idx_account_members_user_id ON public.account_members(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.employer ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hour_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_members ENABLE ROW LEVEL SECURITY;

-- EMPLOYER policies
DROP POLICY IF EXISTS "employer_select_own" ON public.employer;
CREATE POLICY "employer_select_own" ON public.employer
  FOR SELECT USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employer_insert_own" ON public.employer;
CREATE POLICY "employer_insert_own" ON public.employer
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employer_update_own" ON public.employer;
CREATE POLICY "employer_update_own" ON public.employer
  FOR UPDATE USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employer_delete_own" ON public.employer;
CREATE POLICY "employer_delete_own" ON public.employer
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- EMPLOYEES policies
DROP POLICY IF EXISTS "employees_select_own" ON public.employees;
CREATE POLICY "employees_select_own" ON public.employees
  FOR SELECT USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employees_insert_own" ON public.employees;
CREATE POLICY "employees_insert_own" ON public.employees
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employees_update_own" ON public.employees;
CREATE POLICY "employees_update_own" ON public.employees
  FOR UPDATE USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "employees_delete_own" ON public.employees;
CREATE POLICY "employees_delete_own" ON public.employees
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- HOUR_SUBMISSIONS policies
-- Reads: nur eingeloggte Arbeitgeber sehen Einträge ihrer eigenen Mitarbeiter
DROP POLICY IF EXISTS "hour_submissions_insert_via_token" ON public.hour_submissions;
DROP POLICY IF EXISTS "hour_submissions_select_via_token" ON public.hour_submissions;
DROP POLICY IF EXISTS "hs_employer_read" ON public.hour_submissions;

CREATE POLICY "hs_employer_read" ON public.hour_submissions
  FOR SELECT USING (
    employee_id IN (
      SELECT id FROM public.employees WHERE user_id = (SELECT get_my_account_id())
    )
  );

-- Inserts/Deletes laufen über den Next.js API-Route mit dem service_role-Key,
-- der RLS bypassed – keine anon-Policy für Writes nötig.

-- PAYROLL_ENTRIES policies
DROP POLICY IF EXISTS "payroll_entries_select_own" ON public.payroll_entries;
CREATE POLICY "payroll_entries_select_own" ON public.payroll_entries
  FOR SELECT USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "payroll_entries_insert_own" ON public.payroll_entries;
CREATE POLICY "payroll_entries_insert_own" ON public.payroll_entries
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "payroll_entries_update_own" ON public.payroll_entries;
CREATE POLICY "payroll_entries_update_own" ON public.payroll_entries
  FOR UPDATE USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "payroll_entries_delete_own" ON public.payroll_entries;
CREATE POLICY "payroll_entries_delete_own" ON public.payroll_entries
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- ACCOUNT_MEMBERS policies
DROP POLICY IF EXISTS "account_members_select_own" ON public.account_members;
CREATE POLICY "account_members_select_own" ON public.account_members
  FOR SELECT USING ((SELECT auth.uid()) = account_id OR (SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "account_members_insert_own" ON public.account_members;
CREATE POLICY "account_members_insert_own" ON public.account_members
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = account_id);

DROP POLICY IF EXISTS "account_members_update_own" ON public.account_members;
CREATE POLICY "account_members_update_own" ON public.account_members
  FOR UPDATE USING ((SELECT auth.uid()) = account_id);

DROP POLICY IF EXISTS "account_members_delete_own" ON public.account_members;
CREATE POLICY "account_members_delete_own" ON public.account_members
  FOR DELETE USING ((SELECT auth.uid()) = account_id);

DROP POLICY IF EXISTS "account_members_manage_own" ON public.account_members;

-- ============================================================================
-- RPC FUNCTIONS
-- ============================================================================

/**
 * Returns the current user's account ID.
 * 
 * Logic:
 * 1. If the user owns an account (has employer record), return their user_id
 * 2. If the user is a member of another account, return the account_id
 * 3. Otherwise, return null
 */
DROP FUNCTION IF EXISTS public.get_my_account_id();
CREATE OR REPLACE FUNCTION public.get_my_account_id()
RETURNS UUID AS $$
DECLARE
  current_uid UUID;
  account_id UUID;
BEGIN
  current_uid := auth.uid();
  
  -- Check if user is a member of another account
  SELECT ac.account_id INTO account_id
  FROM public.account_members ac
  WHERE ac.user_id = current_uid
  LIMIT 1;
  
  IF account_id IS NOT NULL THEN
    RETURN account_id;
  END IF;
  
  -- Otherwise, the user is their own account owner
  RETURN current_uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
