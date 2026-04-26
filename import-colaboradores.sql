-- Importação de colaboradores da planilha colaboradores.xlsx
-- Execute no Supabase Dashboard → SQL Editor
-- Defaults: ROCKET = (total=2, empresa=2, individual=0, agosto=false)
--           3APPS  = (total=3, empresa=2, individual=1, agosto=true)
--           Group  = (total=3, empresa=2, individual=1, agosto=true, rateado=true)

DO $$
DECLARE
  id_3apps  UUID;
  id_rocket UUID;
BEGIN
  SELECT id INTO id_3apps  FROM companies WHERE LOWER(name) LIKE '%3app%'  LIMIT 1;
  SELECT id INTO id_rocket FROM companies WHERE LOWER(name) LIKE '%rocket%' LIMIT 1;

  INSERT INTO employees
    (name, role, company_id, monthly_salary, hire_date, contract_type,
     total_bonus_months, company_bonus_months, individual_bonus_months,
     august_eligible, is_rateado, active)
  VALUES

  -- ── ROCKET (sem bônus individual) ─────────────────────────────────────────
  ('Gabriel Picco',       'Desenvolvedor',              id_rocket,  4000.00, '2026-02-09', 'PJ',  2, 2, 0, false, false, true),
  ('Isac Maximo',         'Desenvolvedor',              id_rocket,  4000.00, '2026-02-02', 'PJ',  2, 2, 0, false, false, true),
  ('Arnaldo Bekcer',      'Desenvolvedor',              id_rocket,  9500.00, '2026-01-26', 'PJ',  2, 2, 0, false, false, true),
  ('Joao Prestes',        'Desenvolvedor',              id_rocket,  5000.00, '2026-01-06', 'PJ',  2, 2, 0, false, false, true),
  ('Lian Rocha',          'Designer',                   id_rocket,  2500.00, '2025-12-16', 'PJ',  2, 2, 0, false, false, true),
  ('Caio Gomes',          'Gestor de Trafego',          id_rocket,  2500.00, '2025-12-17', 'PJ',  2, 2, 0, false, false, true),
  ('Bruno Clal',          'Analista de Midias Sociais', id_rocket,  2200.00, '2025-09-09', 'CLT', 2, 2, 0, false, false, true),
  ('Eduardo Gondim',      'Gestor de Trafego',          id_rocket,  2500.00, '2025-09-15', 'PJ',  2, 2, 0, false, false, true),
  ('Levi Paiva',          'Gestor de Trafego',          id_rocket,  3500.00, '2025-05-12', 'PJ',  2, 2, 0, false, false, true),
  ('Ivanildo Sousa',      'Gestor de Trafego',          id_rocket,  2500.00, '2025-05-12', 'PJ',  2, 2, 0, false, false, true),
  ('Diego Sousa',         'Analista de Midias Sociais', id_rocket,  1700.00, '2025-11-01', 'CLT', 2, 2, 0, false, false, true),
  ('Joan Pereira',        'Desenvolvedor',              id_rocket,  9000.00, '2024-10-21', 'PJ',  2, 2, 0, false, false, true),

  -- ── 3APPS (com bônus individual) ──────────────────────────────────────────
  ('Matheus Almeida',     'Product Manager',            id_3apps,  15000.00, '2026-03-16', 'PJ',  3, 2, 1, true, false, true),
  ('Saulo Nascimento',    'Social Media',               id_3apps,   1621.00, '2026-03-02', 'CLT', 3, 2, 1, true, false, true),
  ('Livia Linhares',      'Juridico',                   id_3apps,  10000.00, '2026-02-02', 'PJ',  3, 2, 1, true, false, true),
  ('Stenio Lima',         'Desenvolvedor',              id_3apps,   3000.00, '2026-02-02', 'PJ',  3, 2, 1, true, false, true),
  ('Gabriel Ropke',       'Desenvolvedor',              id_3apps,   5000.00, '2026-02-02', 'PJ',  3, 2, 1, true, false, true),
  ('Rafael Zanin',        'Desenvolvedor',              id_3apps,  12000.00, '2026-02-02', 'PJ',  3, 2, 1, true, false, true),
  ('Derek Arakaki',       'Head de Produto',            id_3apps,  16000.00, '2026-03-11', 'PJ',  3, 2, 1, true, false, true),
  ('Michael Silva',       'Designer',                   id_3apps,   3000.00, '2025-05-19', 'CLT', 3, 2, 1, true, false, true),
  ('Alexandre Floreno',   'Desenvolvedor Mobile',       id_3apps,   7500.00, '2024-05-03', 'CLT', 3, 2, 1, true, false, true),
  ('Guilherme Santiago',  'Gestor de Trafego',          id_3apps,   7000.00, '2025-10-13', 'PJ',  3, 2, 1, true, false, true),
  ('Rafael Farias',       'Desenvolvedor',              id_3apps,  16000.00, '2026-03-11', 'PJ',  3, 2, 1, true, false, true),
  ('Luan Rabelo',         'Product Designer',           id_3apps,  10000.00, '2023-10-16', 'PJ',  3, 2, 1, true, false, true),
  ('Bruno Lima',          'Desenvolvedor Mobile',       id_3apps,  24000.00, '2023-12-04', 'PJ',  3, 2, 1, true, false, true),
  ('Claret Sabioni',      'Head de Produto',            id_3apps,  30000.00, '2025-11-01', 'PJ',  3, 2, 1, true, false, true),
  ('Samuel Mota',         'Analista de Growth',         id_3apps,   4500.00, '2025-08-02', 'PJ',  3, 2, 1, true, false, true),

  -- ── GROUP — rateado 50% 3APPS + 50% ROCKET ────────────────────────────────
  ('Bruno Araujo',        'Financeiro',                 id_3apps,  10000.00, '2025-08-12', 'PJ',  3, 2, 1, true, true,  true);

END $$;
