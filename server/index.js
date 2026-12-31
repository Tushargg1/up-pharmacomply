import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import pg from 'pg'

const { Pool } = pg
const app = express()
const port = Number(process.env.PORT || 4000)

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL environment variable')
  process.exit(1)
}

const AUTH_SECRET =
  process.env.AUTH_SECRET || crypto.createHash('sha256').update(process.env.DATABASE_URL).digest('hex')

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
})

const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    credentials: true,
  })
)
app.use(express.json({ limit: '5mb' }))

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, expectedHex] = stored.split(':')
  const derived = crypto.scryptSync(String(password), salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      fullName: user.full_name || user.fullName,
      plan: user.plan || 'hospital',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null
  const [payload, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url')
  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!data.exp || data.exp < Date.now()) return null
    return data
  } catch {
    return null
  }
}

function extractAuth(req) {
  const auth = req.headers.authorization || ''
  if (!auth.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7).trim())
}

function requireAuth(req, res, next) {
  const user = extractAuth(req)
  if (!user) return res.status(401).json({ error: 'Authentication required. Please sign in.' })
  req.user = user
  next()
}

const mapPharmacy = (row) => ({
  id: row.id,
  publicSlug: row.slug,
  pharmacyType: row.pharmacy_type,
  storeName: row.store_name,
  licenceHolderName: row.licence_holder_name,
  district: row.district,
  address: row.address,
  phone: row.phone,
  email: row.email,
  form20Licence: row.form20_licence,
  form21Licence: row.form21_licence,
  licenceValidTill: row.licence_valid_till,
  pharmacistName: row.pharmacist_name,
  pharmacistQualification: row.pharmacist_qualification,
  uppcRegNumber: row.uppc_reg_number,
  pharmacistValidTill: row.pharmacist_valid_till,
  pharmacistPhotoUrl: row.pharmacist_photo_url,
  openingHours: row.opening_hours,
  lastStockUpdateIso: new Date(row.last_stock_update_iso).toISOString(),
  checkedIds: Array.isArray(row.checked_ids) ? row.checked_ids : [],
  plan: row.plan || 'hospital',
  customSubdomain: row.custom_subdomain || '',
  ownerId: row.owner_id || null,
})

const mapMedicine = (row) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  brandName: row.brand_name,
  genericName: row.generic_name,
  manufacturer: row.manufacturer,
  batchNo: row.batch_no,
  category: row.category,
  packSize: row.pack_size,
  qty: Number(row.qty),
  ptr: Number(row.ptr),
  ptc: Number(row.ptc),
  mrp: Number(row.mrp),
  expiry: row.expiry,
  status: row.status,
})

const mapLog = (row) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  inspectedOn: row.inspected_on,
  inspectorName: row.inspector_name,
  designation: row.designation,
  status: row.status,
  remarks: row.remarks,
  createdAt: new Date(row.created_at).toISOString(),
})

function slugify(str) {
  return String(str || 'up-pharmacy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 56)
}

function computeStatus(qty) {
  const n = Number(qty) || 0
  if (n <= 0) return 'Out of Stock'
  if (n <= 20) return 'Low Stock'
  return 'In Stock'
}

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS now, COUNT(*)::int AS pharmacies FROM pharmacies')
    res.json({ ok: true, db: 'neon-postgres', auth: true, now: r.rows[0].now, pharmacies: r.rows[0].pharmacies })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, fullName, plan } = req.body || {}
    if (!email || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Valid email and password (min 6 chars) are required.' })
    }
    const cleanEmail = String(email).trim().toLowerCase()
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail])
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Account already exists. Please sign in.' })
    }
    const userId = `user-${Date.now()}`
    const safePlan = ['retail', 'hospital', 'chain'].includes(plan) ? plan : 'hospital'
    const pwHash = hashPassword(password)
    const { rows } = await pool.query(
      'INSERT INTO users (id, email, password_hash, full_name, plan) VALUES ($1,$2,$3,$4,$5) RETURNING id, email, full_name, plan',
      [userId, cleanEmail, pwHash, String(fullName || 'Pharmacy Owner').trim(), safePlan]
    )
    const user = rows[0]
    const token = signToken(user)
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, fullName: user.full_name, plan: user.plan },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    const cleanEmail = String(email || '').trim().toLowerCase()
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail])
    if (rows.length === 0 || !verifyPassword(password || '', rows[0].password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }
    const user = rows[0]
    const token = signToken(user)
    res.json({
      token,
      user: { id: user.id, email: user.email, fullName: user.full_name, plan: user.plan },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, email, full_name, plan FROM users WHERE id = $1', [req.user.sub])
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' })
    const u = rows[0]
    res.json({ user: { id: u.id, email: u.email, fullName: u.full_name, plan: u.plan } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- ZERO-LOGIN PUBLIC DISCLOSURE ENDPOINT (UP FSDA Circular 3208) ---
app.get('/api/public/:slug', async (req, res) => {
  try {
    const { slug } = req.params
    const pRes = await pool.query(
      'SELECT * FROM pharmacies WHERE slug = $1 OR custom_subdomain = $1 LIMIT 1',
      [slug]
    )
    if (pRes.rows.length === 0) return res.status(404).json({ error: 'Public pharmacy page not found' })
    const pharmacy = mapPharmacy(pRes.rows[0])
    const mRes = await pool.query(
      'SELECT * FROM medicines WHERE pharmacy_id = $1 ORDER BY brand_name ASC',
      [pharmacy.id]
    )
    res.json({
      profile: pharmacy,
      medicines: mRes.rows.map(mapMedicine),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- PROTECTED ADMIN ROUTES (Owner-scoped) ---
app.get('/api/pharmacies', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.*,
        (SELECT COUNT(*)::int FROM medicines m WHERE m.pharmacy_id = p.id) AS medicine_count,
        (SELECT COUNT(*)::int FROM inspection_logs l WHERE l.pharmacy_id = p.id) AS log_count
       FROM pharmacies p
       WHERE p.owner_id = $1 OR p.owner_id IS NULL
       ORDER BY p.created_at ASC`,
      [req.user.sub]
    )
    res.json(
      rows.map((r) => ({
        ...mapPharmacy(r),
        medicineCount: r.medicine_count,
        logCount: r.log_count,
      }))
    )
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/pharmacies/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params
    const pRes = await pool.query(
      'SELECT * FROM pharmacies WHERE id = $1 AND (owner_id = $2 OR owner_id IS NULL)',
      [id, req.user.sub]
    )
    if (pRes.rows.length === 0) return res.status(404).json({ error: 'Pharmacy not found' })
    const [mRes, lRes] = await Promise.all([
      pool.query('SELECT * FROM medicines WHERE pharmacy_id = $1 ORDER BY created_at DESC', [id]),
      pool.query('SELECT * FROM inspection_logs WHERE pharmacy_id = $1 ORDER BY inspected_on DESC, created_at DESC', [id]),
    ])
    res.json({
      profile: mapPharmacy(pRes.rows[0]),
      medicines: mRes.rows.map(mapMedicine),
      inspectionLogs: lRes.rows.map(mapLog),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies', requireAuth, async (req, res) => {
  try {
    const b = req.body || {}
    const id = b.id || `branch-${Date.now()}`
    const baseSlug = slugify(b.publicSlug || `${b.storeName || 'pharmacy'}-${b.district || 'up'}`)
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
    const { rows } = await pool.query(
      `INSERT INTO pharmacies (
        id, slug, owner_id, pharmacy_type, store_name, licence_holder_name, district, address, phone, email,
        form20_licence, form21_licence, licence_valid_till,
        pharmacist_name, pharmacist_qualification, uppc_reg_number, pharmacist_valid_till,
        pharmacist_photo_url, opening_hours, last_stock_update_iso, checked_ids, plan, custom_subdomain
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,NOW(),$20::jsonb,$21,$22
      ) RETURNING *`,
      [
        id,
        slug,
        req.user.sub,
        b.pharmacyType === 'retail' ? 'retail' : 'hospital',
        b.storeName || 'New UP Pharmacy Branch',
        b.licenceHolderName || req.user.fullName || '',
        b.district || 'Lucknow',
        b.address || '',
        b.phone || '',
        b.email || req.user.email || '',
        b.form20Licence || '',
        b.form21Licence || '',
        b.licenceValidTill || '2029-12-31',
        b.pharmacistName || '',
        b.pharmacistQualification || 'B.Pharm',
        b.uppcRegNumber || '',
        b.pharmacistValidTill || '2028-12-31',
        b.pharmacistPhotoUrl || '',
        b.openingHours || '08:00 AM - 10:00 PM',
        JSON.stringify(Array.isArray(b.checkedIds) ? b.checkedIds : ['c1']),
        ['retail', 'hospital', 'chain'].includes(b.plan) ? b.plan : req.user.plan || 'hospital',
        slugify(b.customSubdomain || baseSlug).slice(0, 32),
      ]
    )
    res.status(201).json(mapPharmacy(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/pharmacies/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params
    const b = req.body || {}
    const { rows } = await pool.query(
      `UPDATE pharmacies SET
        pharmacy_type = COALESCE($3, pharmacy_type),
        store_name = COALESCE($4, store_name),
        licence_holder_name = COALESCE($5, licence_holder_name),
        district = COALESCE($6, district),
        address = COALESCE($7, address),
        phone = COALESCE($8, phone),
        email = COALESCE($9, email),
        form20_licence = COALESCE($10, form20_licence),
        form21_licence = COALESCE($11, form21_licence),
        licence_valid_till = COALESCE($12, licence_valid_till),
        pharmacist_name = COALESCE($13, pharmacist_name),
        pharmacist_qualification = COALESCE($14, pharmacist_qualification),
        uppc_reg_number = COALESCE($15, uppc_reg_number),
        pharmacist_valid_till = COALESCE($16, pharmacist_valid_till),
        pharmacist_photo_url = COALESCE($17, pharmacist_photo_url),
        opening_hours = COALESCE($18, opening_hours),
        last_stock_update_iso = COALESCE($19::timestamptz, last_stock_update_iso),
        checked_ids = COALESCE($20::jsonb, checked_ids),
        plan = COALESCE($21, plan),
        custom_subdomain = COALESCE($22, custom_subdomain),
        updated_at = NOW()
      WHERE id = $1 AND (owner_id = $2 OR owner_id IS NULL)
      RETURNING *`,
      [
        id,
        req.user.sub,
        b.pharmacyType ?? null,
        b.storeName ?? null,
        b.licenceHolderName ?? null,
        b.district ?? null,
        b.address ?? null,
        b.phone ?? null,
        b.email ?? null,
        b.form20Licence ?? null,
        b.form21Licence ?? null,
        b.licenceValidTill ?? null,
        b.pharmacistName ?? null,
        b.pharmacistQualification ?? null,
        b.uppcRegNumber ?? null,
        b.pharmacistValidTill ?? null,
        b.pharmacistPhotoUrl ?? null,
        b.openingHours ?? null,
        b.lastStockUpdateIso ?? null,
        b.checkedIds !== undefined ? JSON.stringify(b.checkedIds) : null,
        b.plan ?? null,
        b.customSubdomain !== undefined ? slugify(b.customSubdomain).slice(0, 32) : null,
      ]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Pharmacy not found' })
    res.json(mapPharmacy(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/pharmacies/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params
    const countRes = await pool.query(
      'SELECT COUNT(*)::int AS cnt FROM pharmacies WHERE owner_id = $1 OR owner_id IS NULL',
      [req.user.sub]
    )
    if (countRes.rows[0].cnt <= 1) {
      return res.status(400).json({ error: 'Cannot delete the last remaining branch' })
    }
    await pool.query('DELETE FROM pharmacies WHERE id = $1 AND (owner_id = $2 OR owner_id IS NULL)', [
      id,
      req.user.sub,
    ])
    res.json({ deleted: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies/:id/medicines', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const m = req.body || {}
    const qty = Math.max(0, Number(m.qty) || 0)
    const status = m.status || computeStatus(qty)
    const medId = m.id || `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const { rows } = await pool.query(
      `INSERT INTO medicines (
        id, pharmacy_id, brand_name, generic_name, manufacturer, batch_no, category, pack_size, qty, ptr, ptc, mrp, expiry, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [
        medId,
        pharmacyId,
        m.brandName || 'Unnamed',
        m.genericName || 'Generic',
        m.manufacturer || 'Generic Manufacturer',
        m.batchNo || 'N/A',
        m.category || 'General',
        m.packSize || '10 Tabs',
        qty,
        Number(m.ptr) || 0,
        Number(m.ptc) || 0,
        Number(m.mrp) || 0,
        m.expiry || '',
        status,
      ]
    )
    await pool.query('UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1', [pharmacyId])
    res.status(201).json(mapMedicine(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies/:id/medicines/bulk', requireAuth, async (req, res) => {
  const client = await pool.connect()
  try {
    const { id: pharmacyId } = req.params
    const { items = [], mode = 'replace' } = req.body || {}
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No medicine rows supplied' })
    }
    await client.query('BEGIN')
    if (mode === 'replace') {
      await client.query('DELETE FROM medicines WHERE pharmacy_id = $1', [pharmacyId])
    }
    const inserted = []
    for (let i = 0; i < items.length; i++) {
      const m = items[i]
      const qty = Math.max(0, Math.round(Number(m.qty) || 0))
      const medId = m.id || `med-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`
      const { rows } = await client.query(
        `INSERT INTO medicines (
          id, pharmacy_id, brand_name, generic_name, manufacturer, batch_no, category, pack_size, qty, ptr, ptc, mrp, expiry, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [
          medId,
          pharmacyId,
          String(m.brandName || 'Unnamed').slice(0, 140),
          String(m.genericName || 'Generic').slice(0, 180),
          String(m.manufacturer || 'Generic Manufacturer').slice(0, 140),
          String(m.batchNo || 'N/A').slice(0, 60),
          String(m.category || 'General').slice(0, 60),
          String(m.packSize || '10 Tabs').slice(0, 60),
          qty,
          Math.max(0, Number(m.ptr) || 0),
          Math.max(0, Number(m.ptc) || 0),
          Math.max(0, Number(m.mrp) || 0),
          String(m.expiry || '').slice(0, 20),
          m.status || computeStatus(qty),
        ]
      )
      inserted.push(mapMedicine(rows[0]))
    }
    const tsRes = await client.query(
      'UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1 RETURNING last_stock_update_iso',
      [pharmacyId]
    )
    await client.query('COMMIT')
    const allRes = await pool.query(
      'SELECT * FROM medicines WHERE pharmacy_id = $1 ORDER BY created_at DESC',
      [pharmacyId]
    )
    res.json({
      imported: inserted.length,
      mode,
      lastStockUpdateIso: tsRes.rows[0]?.last_stock_update_iso || new Date().toISOString(),
      medicines: allRes.rows.map(mapMedicine),
    })
  } catch (err) {
    await client.query('ROLLBACK')
    res.status(500).json({ error: err.message })
  } finally {
    client.release()
  }
})

app.delete('/api/pharmacies/:pharmacyId/medicines/:medId', requireAuth, async (req, res) => {
  try {
    const { pharmacyId, medId } = req.params
    await pool.query('DELETE FROM medicines WHERE id = $1 AND pharmacy_id = $2', [medId, pharmacyId])
    await pool.query('UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1', [pharmacyId])
    res.json({ deleted: true, id: medId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies/:id/inspections', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const b = req.body || {}
    const logId = b.id || `insp-${Date.now()}`
    const { rows } = await pool.query(
      `INSERT INTO inspection_logs (
        id, pharmacy_id, inspected_on, inspector_name, designation, status, remarks
      ) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        logId,
        pharmacyId,
        b.inspectedOn || new Date().toISOString().slice(0, 10),
        b.inspectorName || 'Drug Inspector',
        b.designation || 'Drug Inspector, UP FSDA',
        ['Passed', 'Observations', 'Action Required'].includes(b.status) ? b.status : 'Passed',
        b.remarks || '',
      ]
    )
    res.status(201).json(mapLog(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/pharmacies/:pharmacyId/inspections/:logId', requireAuth, async (req, res) => {
  try {
    const { pharmacyId, logId } = req.params
    await pool.query('DELETE FROM inspection_logs WHERE id = $1 AND pharmacy_id = $2', [logId, pharmacyId])
    res.json({ deleted: true, id: logId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Automated Compliance Alerts (populated by alert-job.js / Render Cron / GitHub Actions)
app.get('/api/alerts', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, p.store_name, p.district
       FROM compliance_alerts a
       JOIN pharmacies p ON p.id = a.pharmacy_id
       WHERE (p.owner_id = $1 OR p.owner_id IS NULL) AND a.resolved = FALSE
       ORDER BY a.severity DESC, a.created_at DESC`,
      [req.user.sub]
    )
    res.json(
      rows.map((r) => ({
        id: r.id,
        pharmacyId: r.pharmacy_id,
        storeName: r.store_name,
        district: r.district,
        alertType: r.alert_type,
        severity: r.severity,
        message: r.message,
        createdAt: new Date(r.created_at).toISOString(),
      }))
    )
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(port, () => {
  console.log(`UP PharmaComply API (auth-protected + public /api/public/:slug) on http://localhost:${port}`)
})
