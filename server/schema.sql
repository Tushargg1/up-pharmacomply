-- UP PharmaComply Neon Postgres Schema (UP FSDA Circular No. FSDA/OC/2026-27/3208)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'hospital' CHECK (plan IN ('retail', 'hospital', 'chain')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pharmacies (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  pharmacy_type TEXT NOT NULL CHECK (pharmacy_type IN ('retail', 'hospital')),
  store_name TEXT NOT NULL,
  licence_holder_name TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  form20_licence TEXT NOT NULL DEFAULT '',
  form21_licence TEXT NOT NULL DEFAULT '',
  licence_valid_till TEXT NOT NULL DEFAULT '',
  pharmacist_name TEXT NOT NULL DEFAULT '',
  pharmacist_qualification TEXT NOT NULL DEFAULT 'B.Pharm',
  uppc_reg_number TEXT NOT NULL DEFAULT '',
  pharmacist_valid_till TEXT NOT NULL DEFAULT '',
  pharmacist_photo_url TEXT NOT NULL DEFAULT '',
  opening_hours TEXT NOT NULL DEFAULT '08:00 AM - 10:00 PM',
  last_stock_update_iso TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  checked_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  plan TEXT NOT NULL DEFAULT 'hospital',
  custom_subdomain TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  manufacturer TEXT NOT NULL DEFAULT 'Generic Manufacturer',
  batch_no TEXT NOT NULL DEFAULT 'N/A',
  category TEXT NOT NULL DEFAULT 'General',
  pack_size TEXT NOT NULL DEFAULT '10 Tabs',
  qty INTEGER NOT NULL DEFAULT 0,
  ptr NUMERIC(12,2) NOT NULL DEFAULT 0,
  ptc NUMERIC(12,2) NOT NULL DEFAULT 0,
  mrp NUMERIC(12,2) NOT NULL DEFAULT 0,
  expiry TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'In Stock' CHECK (status IN ('In Stock', 'Low Stock', 'Out of Stock')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medicines_pharmacy_id ON medicines(pharmacy_id);

CREATE TABLE IF NOT EXISTS inspection_logs (
  id TEXT PRIMARY KEY,
  pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  inspected_on TEXT NOT NULL,
  inspector_name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'Drug Inspector',
  status TEXT NOT NULL CHECK (status IN ('Passed', 'Observations', 'Action Required')),
  remarks TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inspection_logs_pharmacy_id ON inspection_logs(pharmacy_id);

CREATE TABLE IF NOT EXISTS compliance_alerts (
  id TEXT PRIMARY KEY,
  pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('stock_overdue', 'expiry_30d', 'expired')),
  severity TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
  message TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_alerts_pharmacy_id ON compliance_alerts(pharmacy_id);
