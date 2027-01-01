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
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS form20b_licence TEXT NOT NULL DEFAULT '';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS form21b_licence TEXT NOT NULL DEFAULT '';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS other_licences TEXT NOT NULL DEFAULT '';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS inspector_office_name TEXT NOT NULL DEFAULT 'Office of Asst. Commissioner (Drugs) / Drug Inspector';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS inspector_phone TEXT NOT NULL DEFAULT '1800-180-5533';
      ALTER TABLE pharmacies ADD COLUMN IF NOT EXISTS fsda_helpline TEXT NOT NULL DEFAULT 'https://fsdaup.gov.in';
    `)

    await client.query(`
      ALTER TABLE medicines ADD COLUMN IF NOT EXISTS schedule_tag TEXT NOT NULL DEFAULT 'Rx';
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS stock_update_history (
        id TEXT PRIMARY KEY,
        pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
        sku_count INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'Manual Update',
        notes TEXT NOT NULL DEFAULT '',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_stock_history_pid ON stock_update_history(pharmacy_id);
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS pharmacists (
        id TEXT PRIMARY KEY,
        pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
        full_name TEXT NOT NULL,
        qualification TEXT NOT NULL DEFAULT 'B.Pharm',
        uppc_reg_number TEXT NOT NULL,
        valid_till TEXT NOT NULL DEFAULT '',
        shift_hours TEXT NOT NULL DEFAULT '08:00 AM - 04:00 PM',
        photo_url TEXT NOT NULL DEFAULT '',
        is_primary BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_pharmacists_pid ON pharmacists(pharmacy_id);
    `)

    // Update compliance_alerts check constraint to include licence_expiring & uppc_expiring
    await client.query(`
      ALTER TABLE compliance_alerts DROP CONSTRAINT IF EXISTS compliance_alerts_alert_type_check;
      ALTER TABLE compliance_alerts ADD CONSTRAINT compliance_alerts_alert_type_check
        CHECK (alert_type IN ('stock_overdue', 'expiry_30d', 'expired', 'licence_expiring', 'uppc_expiring'));
    `)

    // Seed schedule tags on existing medicines
    await client.query(`
      UPDATE medicines SET schedule_tag = 'OTC' WHERE brand_name ILIKE '%Dolo%' OR brand_name ILIKE '%Crocin%';
      UPDATE medicines SET schedule_tag = 'Sch H1' WHERE brand_name ILIKE '%Azithral%' OR brand_name ILIKE '%Ceftriaxone%';
      UPDATE medicines SET schedule_tag = 'Sch H' WHERE brand_name ILIKE '%Augmentin%' OR brand_name ILIKE '%Telma%' OR brand_name ILIKE '%Glycomet%' OR brand_name ILIKE '%Pan-D%';
    `)

    // Seed weekly stock update history (so demo stores show multi-week proof)
    await client.query(`
      INSERT INTO stock_update_history (id, pharmacy_id, sku_count, source, notes, updated_at) VALUES
        ('hist-lko-1', 'branch-lko-op', 8, 'CSV Upload (Marg ERP)', 'Weekly stock sync verified', NOW() - INTERVAL '1 day'),
        ('hist-lko-2', 'branch-lko-op', 8, 'Excel Upload (Marg ERP)', 'Routine weekly refresh', NOW() - INTERVAL '8 days'),
        ('hist-lko-3', 'branch-lko-op', 7, 'Manual Update', 'Added Ceftriaxone 1g Inj pricing', NOW() - INTERVAL '15 days'),
        ('hist-vns-1', 'branch-vns-retail', 3, 'CSV Upload (Vyapar)', 'Weekly retail sync', NOW() - INTERVAL '9 days')
      ON CONFLICT (id) DO NOTHING;
    `)

    // Seed pharmacists shift roster for Lucknow (2 pharmacists) and Varanasi (1)
    await client.query(`
      INSERT INTO pharmacists (id, pharmacy_id, full_name, qualification, uppc_reg_number, valid_till, shift_hours, is_primary) VALUES
        ('ph-lko-1', 'branch-lko-op', 'Priya Verma', 'B.Pharm (Hons)', 'UPPC/2021/84921', '2028-12-31', '08:00 AM - 04:00 PM', TRUE),
        ('ph-lko-2', 'branch-lko-op', 'Rahul Kumar Singh', 'D.Pharm', 'UPPC/2023/91408', '2027-02-15', '04:00 PM - 10:30 PM', FALSE),
        ('ph-vns-1', 'branch-vns-retail', 'Amit Kumar Srivastava', 'D.Pharm', 'UPPC/2019/61204', '2027-01-28', '09:00 AM - 10:00 PM', TRUE)
      ON CONFLICT (id) DO NOTHING;
    `)

    await client.query('COMMIT')
    console.log('Migration v3 complete!')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Migration v3 failed:', err)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

run()
