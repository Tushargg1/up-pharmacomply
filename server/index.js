import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import pg from 'pg'
import { dispatchWhatsAppMessage } from './whatsapp.js'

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
app.use(express.json({ limit: '8mb' }))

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
      role: user.role || 'owner',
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

function requireSuperAdmin(req, res, next) {
  const user = extractAuth(req)
  if (!user) return res.status(401).json({ error: 'Authentication required.' })
  if (user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Super-admin access required.' })
  }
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
  form20bLicence: row.form20b_licence || '',
  form21bLicence: row.form21b_licence || '',
  otherLicences: row.other_licences || '',
  licenceValidTill: row.licence_valid_till,
  inspectorOfficeName: row.inspector_office_name || 'Office of Asst. Commissioner (Drugs) / Drug Inspector',
  inspectorPhone: row.inspector_phone || '1800-180-5533',
  fsdaHelpline: row.fsda_helpline || 'https://fsdaup.gov.in',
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
  subscriptionStatus: row.subscription_status || 'trial',
  trialEndsAt: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : null,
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
  scheduleTag: row.schedule_tag || 'Rx',
  packSize: row.pack_size,
  qty: Number(row.qty),
  ptr: Number(row.ptr),
  ptc: Number(row.ptc),
  mrp: Number(row.mrp),
  expiry: row.expiry,
  status: row.status,
})

const mapHistory = (row) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  skuCount: Number(row.sku_count),
  source: row.source,
  notes: row.notes,
  updatedAt: new Date(row.updated_at).toISOString(),
})

const mapPharmacist = (row) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  fullName: row.full_name,
  qualification: row.qualification,
  uppcRegNumber: row.uppc_reg_number,
  validTill: row.valid_till,
  shiftHours: row.shift_hours,
  photoUrl: row.photo_url || '',
  isPrimary: Boolean(row.is_primary),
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

const mapDoc = (row, includeDataUrl = false) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  docType: row.doc_type,
  fileName: row.file_name,
  mimeType: row.mime_type,
  verified: Boolean(row.verified),
  uploadedAt: new Date(row.uploaded_at).toISOString(),
  ...(includeDataUrl ? { dataUrl: row.data_url } : {}),
})

const mapGrievance = (row) => ({
  id: row.id,
  pharmacyId: row.pharmacy_id,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  subject: row.subject,
  message: row.message,
  status: row.status,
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

const PLAN_MONTHLY_INR = {
  retail: 299,
  hospital: 599,
  chain: 999,
}

app.get('/api/health', async (_req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS now, COUNT(*)::int AS pharmacies FROM pharmacies')
    res.json({ ok: true, db: 'neon-postgres', auth: true, v2: true, now: r.rows[0].now, pharmacies: r.rows[0].pharmacies })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// --- AUTH ---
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
      "INSERT INTO users (id, email, password_hash, full_name, plan, role) VALUES ($1,$2,$3,$4,$5,'owner') RETURNING id, email, full_name, plan, role",
      [userId, cleanEmail, pwHash, String(fullName || 'Pharmacy Owner').trim(), safePlan]
    )
    const user = rows[0]
    const token = signToken(user)
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, fullName: user.full_name, plan: user.plan, role: user.role },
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
      user: { id: user.id, email: user.email, fullName: user.full_name, plan: user.plan, role: user.role || 'owner' },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, full_name, plan, role FROM users WHERE id = $1',
      [req.user.sub]
    )
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' })
    const u = rows[0]
    res.json({ user: { id: u.id, email: u.email, fullName: u.full_name, plan: u.plan, role: u.role || 'owner' } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- ZERO-LOGIN PUBLIC ROUTES (/p/:slug) ---
app.get('/api/public/:slug', async (req, res) => {
  try {
    const { slug } = req.params
    const pRes = await pool.query(
      'SELECT * FROM pharmacies WHERE slug = $1 OR custom_subdomain = $1 LIMIT 1',
      [slug]
    )
    if (pRes.rows.length === 0) return res.status(404).json({ error: 'Public pharmacy page not found' })
    const pharmacy = mapPharmacy(pRes.rows[0])
    const [mRes, dRes, hRes, phRes] = await Promise.all([
      pool.query('SELECT * FROM medicines WHERE pharmacy_id = $1 ORDER BY brand_name ASC', [pharmacy.id]),
      pool.query(
        'SELECT id, pharmacy_id, doc_type, file_name, mime_type, verified, uploaded_at FROM pharmacy_documents WHERE pharmacy_id = $1 ORDER BY uploaded_at DESC',
        [pharmacy.id]
      ),
      pool.query(
        'SELECT * FROM stock_update_history WHERE pharmacy_id = $1 ORDER BY updated_at DESC LIMIT 12',
        [pharmacy.id]
      ),
      pool.query(
        'SELECT * FROM pharmacists WHERE pharmacy_id = $1 ORDER BY is_primary DESC, created_at ASC',
        [pharmacy.id]
      ),
    ])
    res.json({
      profile: pharmacy,
      medicines: mRes.rows.map(mapMedicine),
      documents: dRes.rows.map((d) => ({
        ...mapDoc(d, false),
        viewUrl: `/api/public/${pharmacy.publicSlug}/documents/${d.id}`,
      })),
      stockHistory: hRes.rows.map(mapHistory),
      pharmacists: phRes.rows.map(mapPharmacist),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Stream uploaded document (PDF / Image) publicly for Drug Inspector verification
app.get('/api/public/:slug/documents/:docId', async (req, res) => {
  try {
    const { slug, docId } = req.params
    const { rows } = await pool.query(
      `SELECT d.file_name, d.mime_type, d.data_url
       FROM pharmacy_documents d
       JOIN pharmacies p ON p.id = d.pharmacy_id
       WHERE d.id = $1 AND (p.slug = $2 OR p.custom_subdomain = $2)
       LIMIT 1`,
      [docId, slug]
    )
    if (rows.length === 0) return res.status(404).send('Document not found')
    const { file_name, mime_type, data_url } = rows[0]
    const base64Part = String(data_url || '').split(',')[1] || ''
    const buffer = Buffer.from(base64Part, 'base64')
    res.setHeader('Content-Type', mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', `inline; filename="${file_name.replace(/"/g, '')}"`)
    res.send(buffer)
  } catch (err) {
    res.status(500).send(err.message)
  }
})

// Public customer inquiry / grievance submission (zero login)
app.post('/api/public/:slug/grievance', async (req, res) => {
  try {
    const { slug } = req.params
    const { customerName, customerPhone, subject, message } = req.body || {}
    if (!customerName || !message) {
      return res.status(400).json({ error: 'Name and message are required.' })
    }
    const pRes = await pool.query(
      'SELECT id FROM pharmacies WHERE slug = $1 OR custom_subdomain = $1 LIMIT 1',
      [slug]
    )
    if (pRes.rows.length === 0) return res.status(404).json({ error: 'Pharmacy not found' })
    const gid = `grv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
    const { rows } = await pool.query(
      `INSERT INTO grievances (id, pharmacy_id, customer_name, customer_phone, subject, message, status)
       VALUES ($1,$2,$3,$4,$5,$6,'open') RETURNING *`,
      [
        gid,
        pRes.rows[0].id,
        String(customerName).trim().slice(0, 120),
        String(customerPhone || '').trim().slice(0, 30),
        String(subject || 'Medicine Inquiry').trim().slice(0, 120),
        String(message).trim().slice(0, 1000),
      ]
    )
    res.status(201).json(mapGrievance(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- PROTECTED PHARMACY ROUTES ---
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
    const [mRes, lRes, dRes, gRes, hRes, phRes] = await Promise.all([
      pool.query('SELECT * FROM medicines WHERE pharmacy_id = $1 ORDER BY created_at DESC', [id]),
      pool.query('SELECT * FROM inspection_logs WHERE pharmacy_id = $1 ORDER BY inspected_on DESC, created_at DESC', [id]),
      pool.query(
        'SELECT id, pharmacy_id, doc_type, file_name, mime_type, verified, uploaded_at FROM pharmacy_documents WHERE pharmacy_id = $1 ORDER BY uploaded_at DESC',
        [id]
      ),
      pool.query('SELECT * FROM grievances WHERE pharmacy_id = $1 ORDER BY created_at DESC', [id]),
      pool.query(
        'SELECT * FROM stock_update_history WHERE pharmacy_id = $1 ORDER BY updated_at DESC LIMIT 20',
        [id]
      ),
      pool.query(
        'SELECT * FROM pharmacists WHERE pharmacy_id = $1 ORDER BY is_primary DESC, created_at ASC',
        [id]
      ),
    ])
    const profile = mapPharmacy(pRes.rows[0])
    res.json({
      profile,
      medicines: mRes.rows.map(mapMedicine),
      inspectionLogs: lRes.rows.map(mapLog),
      documents: dRes.rows.map((d) => ({
        ...mapDoc(d, false),
        viewUrl: `/api/public/${profile.publicSlug}/documents/${d.id}`,
      })),
      grievances: gRes.rows.map(mapGrievance),
      stockHistory: hRes.rows.map(mapHistory),
      pharmacists: phRes.rows.map(mapPharmacist),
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
        pharmacist_photo_url, opening_hours, last_stock_update_iso, checked_ids, plan, custom_subdomain,
        subscription_status, trial_ends_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,NOW(),$20::jsonb,$21,$22,'trial',NOW() + INTERVAL '7 days'
      ) RETURNING *`,
      [
        id, slug, req.user.sub,
        b.pharmacyType === 'retail' ? 'retail' : 'hospital',
        b.storeName || 'New UP Pharmacy',
        b.licenceHolderName || req.user.fullName || '',
        b.district || 'Lucknow',
        b.address || '', b.phone || '', b.email || req.user.email || '',
        b.form20Licence || '', b.form21Licence || '', b.licenceValidTill || '2029-12-31',
        b.pharmacistName || '', b.pharmacistQualification || 'B.Pharm',
        b.uppcRegNumber || '', b.pharmacistValidTill || '2028-12-31',
        b.pharmacistPhotoUrl || '', b.openingHours || '08:00 AM - 10:00 PM',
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
        form20b_licence = COALESCE($23, form20b_licence),
        form21b_licence = COALESCE($24, form21b_licence),
        other_licences = COALESCE($25, other_licences),
        inspector_office_name = COALESCE($26, inspector_office_name),
        inspector_phone = COALESCE($27, inspector_phone),
        fsda_helpline = COALESCE($28, fsda_helpline),
        updated_at = NOW()
      WHERE id = $1 AND (owner_id = $2 OR owner_id IS NULL)
      RETURNING *`,
      [
        id, req.user.sub,
        b.pharmacyType ?? null, b.storeName ?? null, b.licenceHolderName ?? null,
        b.district ?? null, b.address ?? null, b.phone ?? null, b.email ?? null,
        b.form20Licence ?? null, b.form21Licence ?? null, b.licenceValidTill ?? null,
        b.pharmacistName ?? null, b.pharmacistQualification ?? null, b.uppcRegNumber ?? null,
        b.pharmacistValidTill ?? null, b.pharmacistPhotoUrl ?? null, b.openingHours ?? null,
        b.lastStockUpdateIso ?? null,
        b.checkedIds !== undefined ? JSON.stringify(b.checkedIds) : null,
        b.plan ?? null,
        b.customSubdomain !== undefined ? slugify(b.customSubdomain).slice(0, 32) : null,
        b.form20bLicence ?? null, b.form21bLicence ?? null, b.otherLicences ?? null,
        b.inspectorOfficeName ?? null, b.inspectorPhone ?? null, b.fsdaHelpline ?? null,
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
      return res.status(400).json({ error: 'Cannot delete the last remaining store' })
    }
    await pool.query('DELETE FROM pharmacies WHERE id = $1 AND (owner_id = $2 OR owner_id IS NULL)', [
      id, req.user.sub,
    ])
    res.json({ deleted: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- DOCUMENT VAULT ---
app.get('/api/pharmacies/:id/documents', requireAuth, async (req, res) => {
  try {
    const { id } = req.params
    const pRes = await pool.query('SELECT slug FROM pharmacies WHERE id = $1', [id])
    const slug = pRes.rows[0]?.slug || id
    const { rows } = await pool.query(
      'SELECT id, pharmacy_id, doc_type, file_name, mime_type, verified, uploaded_at FROM pharmacy_documents WHERE pharmacy_id = $1 ORDER BY uploaded_at DESC',
      [id]
    )
    res.json(
      rows.map((d) => ({
        ...mapDoc(d, false),
        viewUrl: `/api/public/${slug}/documents/${d.id}`,
      }))
    )
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies/:id/documents', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const { docType, fileName, mimeType, dataUrl } = req.body || {}
    if (!['form20', 'form21', 'uppc_cert', 'pharmacist_photo'].includes(docType)) {
      return res.status(400).json({ error: 'Invalid docType' })
    }
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
      return res.status(400).json({ error: 'Valid file data URL required' })
    }
    if (dataUrl.length > 4_000_000) {
      return res.status(413).json({ error: 'File too large (max ~2.8 MB).' })
    }
    const docId = `doc-${pharmacyId}-${docType}`
    const { rows } = await pool.query(
      `INSERT INTO pharmacy_documents (id, pharmacy_id, doc_type, file_name, mime_type, data_url, verified, uploaded_at)
       VALUES ($1,$2,$3,$4,$5,$6,TRUE,NOW())
       ON CONFLICT (pharmacy_id, doc_type)
       DO UPDATE SET file_name = EXCLUDED.file_name, mime_type = EXCLUDED.mime_type, data_url = EXCLUDED.data_url, uploaded_at = NOW()
       RETURNING id, pharmacy_id, doc_type, file_name, mime_type, verified, uploaded_at`,
      [docId, pharmacyId, docType, String(fileName || 'document').slice(0, 140), String(mimeType || 'application/octet-stream'), dataUrl]
    )
    if (docType === 'pharmacist_photo') {
      await pool.query('UPDATE pharmacies SET pharmacist_photo_url = $2 WHERE id = $1', [pharmacyId, dataUrl])
    }
    const pRes = await pool.query('SELECT slug FROM pharmacies WHERE id = $1', [pharmacyId])
    const slug = pRes.rows[0]?.slug || pharmacyId
    res.status(201).json({
      ...mapDoc(rows[0], false),
      viewUrl: `/api/public/${slug}/documents/${rows[0].id}`,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/pharmacies/:id/documents/:docId', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId, docId } = req.params
    await pool.query('DELETE FROM pharmacy_documents WHERE id = $1 AND pharmacy_id = $2', [docId, pharmacyId])
    res.json({ deleted: true, id: docId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- GRIEVANCES (Protected owner inbox) ---
app.get('/api/pharmacies/:id/grievances', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM grievances WHERE pharmacy_id = $1 ORDER BY created_at DESC',
      [req.params.id]
    )
    res.json(rows.map(mapGrievance))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/pharmacies/:id/grievances/:gid', requireAuth, async (req, res) => {
  try {
    const nextStatus = req.body?.status === 'resolved' ? 'resolved' : 'open'
    const { rows } = await pool.query(
      'UPDATE grievances SET status = $3 WHERE id = $1 AND pharmacy_id = $2 RETURNING *',
      [req.params.gid, req.params.id, nextStatus]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    res.json(mapGrievance(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- PHARMACISTS SHIFT ROSTER ---
app.post('/api/pharmacies/:id/pharmacists', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const b = req.body || {}
    if (!b.fullName || !b.uppcRegNumber) {
      return res.status(400).json({ error: 'Pharmacist name and UPPC registration number are required.' })
    }
    const phId = `ph-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
    const { rows } = await pool.query(
      `INSERT INTO pharmacists (id, pharmacy_id, full_name, qualification, uppc_reg_number, valid_till, shift_hours, photo_url, is_primary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        phId,
        pharmacyId,
        String(b.fullName).trim(),
        String(b.qualification || 'B.Pharm').trim(),
        String(b.uppcRegNumber).trim(),
        String(b.validTill || '2028-12-31').trim(),
        String(b.shiftHours || '08:00 AM - 04:00 PM').trim(),
        String(b.photoUrl || ''),
        Boolean(b.isPrimary),
      ]
    )
    res.status(201).json(mapPharmacist(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/pharmacies/:id/pharmacists/:phId', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM pharmacists WHERE id = $1 AND pharmacy_id = $2', [
      req.params.phId,
      req.params.id,
    ])
    res.json({ deleted: true, id: req.params.phId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- MANUAL WEEKLY STOCK SYNC RECORD ---
app.post('/api/pharmacies/:id/stock-sync', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM medicines WHERE pharmacy_id = $1', [pharmacyId])
    const skuCount = countRes.rows[0].cnt
    const tsRes = await pool.query(
      'UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1 RETURNING last_stock_update_iso',
      [pharmacyId]
    )
    const hRes = await pool.query(
      `INSERT INTO stock_update_history (id, pharmacy_id, sku_count, source, notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [
        `hist-${Date.now()}`,
        pharmacyId,
        skuCount,
        String(req.body?.source || 'Manual Weekly Confirmation'),
        String(req.body?.notes || 'Verified stock list refreshed'),
      ]
    )
    res.json({
      lastStockUpdateIso: tsRes.rows[0]?.last_stock_update_iso || new Date().toISOString(),
      historyEntry: mapHistory(hRes.rows[0]),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- MEDICINES ---
app.post('/api/pharmacies/:id/medicines', requireAuth, async (req, res) => {
  try {
    const { id: pharmacyId } = req.params
    const m = req.body || {}
    const qty = Math.max(0, Number(m.qty) || 0)
    const status = m.status || computeStatus(qty)
    const medId = m.id || `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const { rows } = await pool.query(
      `INSERT INTO medicines (
        id, pharmacy_id, brand_name, generic_name, manufacturer, batch_no, category, schedule_tag, pack_size, qty, ptr, ptc, mrp, expiry, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [
        medId, pharmacyId, m.brandName || 'Unnamed', m.genericName || 'Generic',
        m.manufacturer || 'Generic Manufacturer', m.batchNo || 'N/A', m.category || 'General',
        String(m.scheduleTag || 'Rx').slice(0, 24),
        m.packSize || '10 Tabs', qty, Number(m.ptr) || 0, Number(m.ptc) || 0, Number(m.mrp) || 0,
        m.expiry || '', status,
      ]
    )
    await pool.query('UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1', [pharmacyId])
    const cntRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM medicines WHERE pharmacy_id = $1', [pharmacyId])
    await pool.query(
      `INSERT INTO stock_update_history (id, pharmacy_id, sku_count, source, notes)
       VALUES ($1,$2,$3,'Manual Add',$4)`,
      [`hist-${Date.now()}`, pharmacyId, cntRes.rows[0].cnt, `Added ${m.brandName || 'medicine'}`]
    )
    res.status(201).json(mapMedicine(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/pharmacies/:id/medicines/bulk', requireAuth, async (req, res) => {
  const client = await pool.connect()
  try {
    const { id: pharmacyId } = req.params
    const { items = [], mode = 'replace', source = 'CSV/Excel Upload' } = req.body || {}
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
          id, pharmacy_id, brand_name, generic_name, manufacturer, batch_no, category, schedule_tag, pack_size, qty, ptr, ptc, mrp, expiry, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
        [
          medId, pharmacyId,
          String(m.brandName || 'Unnamed').slice(0, 140),
          String(m.genericName || 'Generic').slice(0, 180),
          String(m.manufacturer || 'Generic Manufacturer').slice(0, 140),
          String(m.batchNo || 'N/A').slice(0, 60),
          String(m.category || 'General').slice(0, 60),
          String(m.scheduleTag || 'Rx').slice(0, 24),
          String(m.packSize || '10 Tabs').slice(0, 60),
          qty, Math.max(0, Number(m.ptr) || 0), Math.max(0, Number(m.ptc) || 0), Math.max(0, Number(m.mrp) || 0),
          String(m.expiry || '').slice(0, 20), m.status || computeStatus(qty),
        ]
      )
      inserted.push(mapMedicine(rows[0]))
    }
    const tsRes = await client.query(
      'UPDATE pharmacies SET last_stock_update_iso = NOW(), updated_at = NOW() WHERE id = $1 RETURNING last_stock_update_iso',
      [pharmacyId]
    )
    const cntRes = await client.query('SELECT COUNT(*)::int AS cnt FROM medicines WHERE pharmacy_id = $1', [pharmacyId])
    const histRes = await client.query(
      `INSERT INTO stock_update_history (id, pharmacy_id, sku_count, source, notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [`hist-${Date.now()}`, pharmacyId, cntRes.rows[0].cnt, String(source).slice(0, 60), `${mode === 'replace' ? 'Replaced' : 'Merged'} ${inserted.length} rows`]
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
      historyEntry: mapHistory(histRes.rows[0]),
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

// --- INSPECTIONS ---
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
        logId, pharmacyId,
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

// --- ALERTS & WHATSAPP REMINDERS ---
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

app.post('/api/alerts/send-whatsapp', requireAuth, async (req, res) => {
  try {
    const { pharmacyId, message } = req.body || {}
    const pRes = await pool.query('SELECT id, store_name, phone FROM pharmacies WHERE id = $1', [pharmacyId])
    if (pRes.rows.length === 0) return res.status(404).json({ error: 'Store not found' })
    const store = pRes.rows[0]
    const body =
      message ||
      `UP PharmaComply Reminder: Please update the weekly medicine stock for *${store.store_name}* today to remain UP FSDA Circular 3208 compliant.`
    const result = await dispatchWhatsAppMessage({
      phone: store.phone,
      message: body,
      storeName: store.store_name,
    })
    await pool.query(
      `INSERT INTO reminder_logs (id, pharmacy_id, channel, provider, recipient_phone, message, delivery_status)
       VALUES ($1,$2,'whatsapp',$3,$4,$5,$6)`,
      [`rem-${Date.now()}`, store.id, result.provider, store.phone || '', body, result.deliveryStatus]
    )
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- SUPER-ADMIN / RESELLER SALES CONSOLE (/admin) ---
app.get('/api/admin/overview', requireSuperAdmin, async (_req, res) => {
  try {
    const [pRes, rRes] = await Promise.all([
      pool.query(
        `SELECT p.*,
          u.email AS owner_email,
          u.full_name AS owner_name,
          (SELECT COUNT(*)::int FROM medicines m WHERE m.pharmacy_id = p.id) AS medicine_count,
          (SELECT COUNT(*)::int FROM pharmacy_documents d WHERE d.pharmacy_id = p.id) AS doc_count,
          (SELECT COUNT(*)::int FROM grievances g WHERE g.pharmacy_id = p.id AND g.status = 'open') AS open_grievances
         FROM pharmacies p
         LEFT JOIN users u ON u.id = p.owner_id
         ORDER BY p.created_at DESC`
      ),
      pool.query(
        `SELECT r.*, p.store_name FROM reminder_logs r
         LEFT JOIN pharmacies p ON p.id = r.pharmacy_id
         ORDER BY r.sent_at DESC LIMIT 15`
      ),
    ])

    const stores = pRes.rows.map((r) => {
      const daysSinceUpdate = Math.max(
        0,
        Math.floor((Date.now() - new Date(r.last_stock_update_iso).getTime()) / 86400000)
      )
      return {
        ...mapPharmacy(r),
        ownerEmail: r.owner_email || '',
        ownerName: r.owner_name || r.licence_holder_name,
        medicineCount: r.medicine_count,
        docCount: r.doc_count,
        openGrievances: r.open_grievances,
        daysSinceUpdate,
        isOverdue: daysSinceUpdate > 6,
      }
    })

    const activeCount = stores.filter((s) => s.subscriptionStatus === 'active').length
    const trialCount = stores.filter((s) => s.subscriptionStatus === 'trial').length
    const pastDueCount = stores.filter((s) => s.subscriptionStatus === 'past_due').length
    const overdueCount = stores.filter((s) => s.isOverdue).length
    const mrrInr = stores
      .filter((s) => s.subscriptionStatus === 'active')
      .reduce((sum, s) => sum + (PLAN_MONTHLY_INR[s.plan] || 599), 0)
    const districts = new Set(stores.map((s) => s.district)).size

    res.json({
      stats: {
        totalStores: stores.length,
        activeCount,
        trialCount,
        pastDueCount,
        overdueCount,
        mrrInr,
        districts,
      },
      stores,
      recentReminders: rRes.rows.map((r) => ({
        id: r.id,
        storeName: r.store_name || r.pharmacy_id,
        provider: r.provider,
        recipientPhone: r.recipient_phone,
        deliveryStatus: r.delivery_status,
        message: r.message,
        sentAt: new Date(r.sent_at).toISOString(),
      })),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/admin/pharmacies/:id', requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const { subscriptionStatus, plan } = req.body || {}
    const safeStatus = ['trial', 'active', 'past_due'].includes(subscriptionStatus)
      ? subscriptionStatus
      : null
    const safePlan = ['retail', 'hospital', 'chain'].includes(plan) ? plan : null
    const { rows } = await pool.query(
      `UPDATE pharmacies SET
        subscription_status = COALESCE($2, subscription_status),
        plan = COALESCE($3, plan),
        updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id, safeStatus, safePlan]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Store not found' })
    res.json(mapPharmacy(rows[0]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(port, () => {
  console.log(`UP PharmaComply API v2 listening on http://localhost:${port}`)
})
