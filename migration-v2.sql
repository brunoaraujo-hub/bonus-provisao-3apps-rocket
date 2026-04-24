-- Migration v2: add hire_date and contract_type to employees

alter table employees
  add column if not exists hire_date date,
  add column if not exists contract_type text not null default 'CLT' check (contract_type in ('CLT', 'PJ'));

-- Update scenarios to reflect the real 3APPS tiers
-- Replace old Pessimista/Conservador/Otimista with tier-accurate scenarios
delete from scenarios;

insert into scenarios (name, description, company_goal_percentage, color, is_active) values
  ('Abaixo de 80%',   'Meta não atingida — 0 salários de bônus empresa',          70,  '#EF4444', false),
  ('80% a 99,9%',     'Meta parcialmente atingida — 0,5 salário de bônus empresa', 90,  '#F59E0B', false),
  ('100% a 119,9%',   'Meta atingida — 1 salário de bônus empresa',               105, '#3B82F6', false),
  ('Acima de 120%',   'Meta superada — 2 salários de bônus empresa',              125, '#10B981', true);
