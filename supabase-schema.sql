-- Bonus Provisioning System - Database Schema
-- Run this in Supabase SQL Editor

-- Companies
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

insert into companies (name) values ('3APPS'), ('ROCKET') on conflict (name) do nothing;

-- Employees
create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade not null,
  name text not null,
  role text,
  monthly_salary numeric(12,2) not null,
  total_bonus_months numeric(3,1) not null default 3,
  individual_bonus_months numeric(3,1) not null default 1,
  company_bonus_months numeric(3,1) not null default 2,
  august_eligible boolean default true,
  active boolean default true,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Scenarios
create table if not exists scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  company_goal_percentage numeric(5,2) not null default 100,
  color text default '#3B82F6',
  is_active boolean default false,
  created_at timestamptz default now()
);

insert into scenarios (name, description, company_goal_percentage, color, is_active) values
  ('Pessimista', 'Meta da empresa não atingida (0%)', 0, '#EF4444', false),
  ('Conservador', 'Meta da empresa parcialmente atingida (50%)', 50, '#F59E0B', false),
  ('Otimista', 'Meta da empresa totalmente atingida (100%)', 100, '#10B981', true)
on conflict do nothing;

-- Monthly individual performances
create table if not exists monthly_performances (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references employees(id) on delete cascade not null,
  year int not null,
  month int not null,
  individual_performance_percentage numeric(5,2) default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(employee_id, year, month)
);

-- RLS Policies (only authenticated users can access)
alter table companies enable row level security;
alter table employees enable row level security;
alter table scenarios enable row level security;
alter table monthly_performances enable row level security;

create policy "Authenticated users can read companies"
  on companies for select to authenticated using (true);

create policy "Authenticated users can manage employees"
  on employees for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage scenarios"
  on scenarios for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage performances"
  on monthly_performances for all to authenticated using (true) with check (true);
