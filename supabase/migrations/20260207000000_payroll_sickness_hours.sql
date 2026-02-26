-- Zusätzliche Einträge auf Lohnabrechnungen (Label, Stunden, vergütet/nicht vergütet)
-- z. B. Krankheit vergütet, Krankheit nicht vergütet, Ferien, etc.
-- Im Supabase SQL Editor ausführen oder via Supabase CLI anwenden.

ALTER TABLE payroll_entries
ADD COLUMN IF NOT EXISTS custom_entries JSONB DEFAULT '[]'::jsonb;

-- Migration: falls sickness_hours existierte, in custom_entries überführen
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_entries' AND column_name = 'sickness_hours') THEN
    UPDATE payroll_entries
    SET custom_entries = jsonb_build_array(
      jsonb_build_object('id', 'mig-' || id, 'label', 'Krankheit (nicht vergütet)', 'hours', sickness_hours, 'paid', false)
    )
    WHERE sickness_hours IS NOT NULL AND sickness_hours > 0 AND (custom_entries IS NULL OR custom_entries = '[]'::jsonb);
    ALTER TABLE payroll_entries DROP COLUMN IF EXISTS sickness_hours;
  END IF;
EXCEPTION
  WHEN undefined_column THEN NULL;
END
$$;

COMMENT ON COLUMN payroll_entries.custom_entries IS 'Zusätzliche Einträge: [{id, label, hours, paid}] – z. B. Krankheit vergütet/nicht vergütet.';
