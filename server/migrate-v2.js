import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL')
  process.exit(1)
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

async function run() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'owner';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'trial';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days');
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS pharmacy_documents (
        id TEXT PRIMARY KEY,
        pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
        doc_type TEXT NOT NULL CHECK (doc_type IN ('form20', 'form21', 'uppc_cert', 'pharmacist_photo')),
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        data_url TEXT NOT NULL,
        verified BOOLEAN NOT NULL DEFAULT TRUE,
        uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (pharmacy_id, doc_type)
      );
      CREATE INDEX IF NOT EXISTS idx_pharmacy_documents_pid ON pharmacy_documents(pharmacy_id);
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS grievances (
        id TEXT PRIMARY KEY,
        pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL DEFAULT '',
        subject TEXT NOT NULL DEFAULT 'Medicine Inquiry',
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_grievances_pid ON grievances(pharmacy_id);
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS reminder_logs (
        id TEXT PRIMARY KEY,
        pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
        channel TEXT NOT NULL DEFAULT 'whatsapp',
        provider TEXT NOT NULL DEFAULT 'dry-run',
        recipient_phone TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        delivery_status TEXT NOT NULL DEFAULT 'queued_dry_run',
        sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_reminder_logs_pid ON reminder_logs(pharmacy_id);
    `)

    // Promote demo owner to superadmin for reseller console access
    await client.query(
      "UPDATE users SET role = 'superadmin' WHERE email = 'admin@arogyapharmacy.example'"
    )
    // Set sample commercial subscription states
    await client.query(
      "UPDATE pharmacies SET subscription_status = 'active', trial_ends_at = NOW() + INTERVAL '300 days' WHERE id = 'branch-lko-op'"
    )
    await client.query(
      "UPDATE pharmacies SET subscription_status = 'trial', trial_ends_at = NOW() + INTERVAL '4 days' WHERE id = 'branch-vns-retail'"
    )

    // Seed one sample customer inquiry if none exist
    await client.query(`
      INSERT INTO grievances (id, pharmacy_id, customer_name, customer_phone, subject, message, status)
      VALUES ('grv-seed-1', 'branch-lko-op', 'Suresh Pandey', '+91 98390 55110', 'PTR/PTC Clarification', 'Wanted to confirm generic alternative availability for Ceftriaxone 1g injection.', 'open')
      ON CONFLICT (id) DO NOTHING;
    `)

    await client.query('COMMIT')
    console.log('Migration v2 complete!')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Migration v2 failed:', err)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

run()
