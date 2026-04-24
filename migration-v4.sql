-- Migration v4: Histórico de salário por funcionário
-- Execute no Supabase Dashboard → SQL Editor

CREATE TABLE IF NOT EXISTS salary_history (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id  UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  effective_date DATE NOT NULL,
  monthly_salary NUMERIC(12, 2) NOT NULL,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, effective_date)
);

ALTER TABLE salary_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage salary_history"
  ON salary_history FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- Índice para queries por funcionário
CREATE INDEX IF NOT EXISTS salary_history_employee_idx ON salary_history(employee_id, effective_date);
