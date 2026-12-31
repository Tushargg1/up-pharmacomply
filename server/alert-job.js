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

async function sendWebhookAlert(payload) {
  const webhook = process.env.ALERT_WEBHOOK_URL
  if (!webhook) return
  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch (err) {
    console.error('Webhook dispatch failed:', err.message)
  }
}

async function run() {
  const client = await pool.connect()
  try {
    const generated = []
    // Clear unresolved auto-generated alerts before recomputing fresh state
    await client.query('DELETE FROM compliance_alerts WHERE resolved = FALSE')

    const branches = await client.query(
      'SELECT id, store_name, district, last_stock_update_iso FROM pharmacies'
    )
    for (const b of branches.rows) {
      const daysOld = Math.max(
        0,
        Math.floor((Date.now() - new Date(b.last_stock_update_iso).getTime()) / 86400000)
      )
      if (daysOld >= 6) {
        const msg = `${b.store_name} (${b.district}): weekly stock not updated for ${daysOld} days (FSDA 7-day rule).`
        const alertId = `alert-stock-${b.id}`
        await client.query(
          `INSERT INTO compliance_alerts (id, pharmacy_id, alert_type, severity, message, resolved)
           VALUES ($1,$2,'stock_overdue',$3,$4,FALSE)
           ON CONFLICT (id) DO UPDATE SET message = EXCLUDED.message, severity = EXCLUDED.severity, resolved = FALSE, created_at = NOW()`,
          [alertId, b.id, daysOld >= 7 ? 'critical' : 'warning', msg]
        )
        generated.push({ branch: b.store_name, type: 'stock_overdue', message: msg })
      }
    }

    const meds = await client.query(
      `SELECT m.id, m.pharmacy_id, m.brand_name, m.batch_no, m.expiry, p.store_name
       FROM medicines m
       JOIN pharmacies p ON p.id = m.pharmacy_id
       WHERE m.expiry <> ''`
    )
    for (const m of meds.rows) {
      const norm = /^\d{4}-\d{2}$/.test(m.expiry) ? `${m.expiry}-28` : m.expiry
      const dt = new Date(norm)
      if (Number.isNaN(dt.getTime())) continue
      const days = Math.ceil((dt.getTime() - Date.now()) / 86400000)
      if (days < 0) {
        const msg = `${m.store_name}: ${m.brand_name} (Batch ${m.batch_no}) expired ${Math.abs(days)}d ago.`
        await client.query(
          `INSERT INTO compliance_alerts (id, pharmacy_id, alert_type, severity, message, resolved)
           VALUES ($1,$2,'expired','critical',$3,FALSE)
           ON CONFLICT (id) DO UPDATE SET message = EXCLUDED.message, resolved = FALSE, created_at = NOW()`,
          [`alert-exp-${m.id}`, m.pharmacy_id, msg]
        )
        generated.push({ branch: m.store_name, type: 'expired', message: msg })
      } else if (days <= 30) {
        const msg = `${m.store_name}: ${m.brand_name} (Batch ${m.batch_no}) expires in ${days} days.`
        await client.query(
          `INSERT INTO compliance_alerts (id, pharmacy_id, alert_type, severity, message, resolved)
           VALUES ($1,$2,'expiry_30d','warning',$3,FALSE)
           ON CONFLICT (id) DO UPDATE SET message = EXCLUDED.message, resolved = FALSE, created_at = NOW()`,
          [`alert-30d-${m.id}`, m.pharmacy_id, msg]
        )
        generated.push({ branch: m.store_name, type: 'expiry_30d', message: msg })
      }
    }

    if (generated.length > 0) {
      await sendWebhookAlert({
        source: 'up-pharmacomply-cron',
        ranAt: new Date().toISOString(),
        alertCount: generated.length,
        alerts: generated,
      })
    }
    console.log(`Compliance alert check complete: ${generated.length} active alert(s).`)
  } finally {
    client.release()
    await pool.end()
  }
}

run().catch((err) => {
  console.error('Alert job error:', err)
  process.exit(1)
})
