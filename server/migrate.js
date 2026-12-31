import 'dotenv/config'
import crypto from 'node:crypto'
import pg from 'pg'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL')
  process.exit(1)
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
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
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        plan TEXT NOT NULL DEFAULT 'hospital' CHECK (plan IN ('retail', 'hospital', 'chain')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)
    await client.query(`
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS owner_id TEXT REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS custom_subdomain TEXT NOT NULL DEFAULT '';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'hospital';
    `)
    await client.query(`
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
    `)

    const demoEmail = 'admin@arogyapharmacy.example'
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [demoEmail])
    let demoUserId = 'user-demo-owner'
    if (existing.rows.length === 0) {
      const pwHash = hashPassword('Pharma@2026')
      await client.query(
        'INSERT INTO users (id, email, password_hash, full_name, plan) VALUES ($1,$2,$3,$4,$5)',
        [demoUserId, demoEmail, pwHash, 'Dr. Rajeshwar Tiwari', 'chain']
      )
    } else {
      demoUserId = existing.rows[0].id
    }

    await client.query(
      'UPDATE pharmacies SET owner_id = $1 WHERE owner_id IS NULL',
      [demoUserId]
    )
    await client.query(
      "UPDATE pharmacies SET custom_subdomain = 'arogya-lko' WHERE id = 'branch-lko-op' AND custom_subdomain = ''"
    )
    await client.query(
      "UPDATE pharmacies SET custom_subdomain = 'kashi-seva-vns' WHERE id = 'branch-vns-retail' AND custom_subdomain = ''"
    )

    await client.query('COMMIT')
    console.log('Migration complete! Demo owner:', demoEmail)
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Migration failed:', err)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

run()
