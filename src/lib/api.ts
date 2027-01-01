import type {
  ComplianceAlert,
  GrievanceItem,
  InspectionLog,
  MedicineItem,
  PharmacistEntry,
  PharmacyDocument,
  PharmacyProfile,
  StockHistoryEntry,
} from '@/data/upLawData'

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')
const TOKEN_KEY = 'up_pharmacomply_auth_token_v1'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  plan: 'retail' | 'hospital' | 'chain'
  role?: 'owner' | 'superadmin'
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

async function apiFetch<T>(path: string, init?: RequestInit, skipAuth = false): Promise<T> {
  const token = skipAuth ? null : getStoredToken()
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const data = await res.json()
      msg = data.error || msg
    } catch {
      msg = await res.text().catch(() => msg)
    }
    const err = new Error(msg || `HTTP ${res.status}`) as Error & { status?: number }
    err.status = res.status
    throw err
  }
  return res.json() as Promise<T>
}

export interface PharmacySummary extends PharmacyProfile {
  medicineCount?: number
  logCount?: number
}

export interface PharmacyBundle {
  profile: PharmacyProfile
  medicines: MedicineItem[]
  inspectionLogs: InspectionLog[]
  documents?: PharmacyDocument[]
  grievances?: GrievanceItem[]
  stockHistory?: StockHistoryEntry[]
  pharmacists?: PharmacistEntry[]
}

export interface AdminStoreRow extends PharmacyProfile {
  ownerEmail: string
  ownerName: string
  medicineCount: number
  docCount: number
  openGrievances: number
  daysSinceUpdate: number
  isOverdue: boolean
}

export interface AdminOverview {
  stats: {
    totalStores: number
    activeCount: number
    trialCount: number
    pastDueCount: number
    overdueCount: number
    mrrInr: number
    districts: number
  }
  stores: AdminStoreRow[]
  recentReminders: {
    id: string
    storeName: string
    provider: string
    recipientPhone: string
    deliveryStatus: string
    message: string
    sentAt: string
  }[]
}

export const api = {
  health: () =>
    apiFetch<{ ok: boolean; db: string; auth?: boolean; v2?: boolean; pharmacies: number }>(
      '/api/health',
      undefined,
      true
    ),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: AuthUser }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      true
    ),
  register: (data: {
    email: string
    password: string
    fullName: string
    plan?: 'retail' | 'hospital' | 'chain'
  }) =>
    apiFetch<{ token: string; user: AuthUser }>(
      '/api/auth/register',
      { method: 'POST', body: JSON.stringify(data) },
      true
    ),
  me: () => apiFetch<{ user: AuthUser }>('/api/auth/me'),
  getPublicBySlug: (slug: string) =>
    apiFetch<{
      profile: PharmacyProfile
      medicines: MedicineItem[]
      documents?: PharmacyDocument[]
      stockHistory?: StockHistoryEntry[]
      pharmacists?: PharmacistEntry[]
    }>(`/api/public/${slug}`, undefined, true),
  submitGrievance: (
    slug: string,
    payload: {
      customerName: string
      customerPhone: string
      subject: string
      message: string
    }
  ) =>
    apiFetch<GrievanceItem>(
      `/api/public/${slug}/grievance`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  listPharmacies: () => apiFetch<PharmacySummary[]>('/api/pharmacies'),
  getPharmacy: (id: string) => apiFetch<PharmacyBundle>(`/api/pharmacies/${id}`),
  createPharmacy: (data: Partial<PharmacyProfile>) =>
    apiFetch<PharmacyProfile>('/api/pharmacies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updatePharmacy: (id: string, data: Partial<PharmacyProfile>) =>
    apiFetch<PharmacyProfile>(`/api/pharmacies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deletePharmacy: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/pharmacies/${id}`, { method: 'DELETE' }),
  uploadDocument: (
    pharmacyId: string,
    payload: { docType: PharmacyDocument['docType']; fileName: string; mimeType: string; dataUrl: string }
  ) =>
    apiFetch<PharmacyDocument>(`/api/pharmacies/${pharmacyId}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteDocument: (pharmacyId: string, docId: string) =>
    apiFetch<{ deleted: boolean }>(`/api/pharmacies/${pharmacyId}/documents/${docId}`, {
      method: 'DELETE',
    }),
  updateGrievance: (pharmacyId: string, gid: string, status: 'open' | 'resolved') =>
    apiFetch<GrievanceItem>(`/api/pharmacies/${pharmacyId}/grievances/${gid}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  addMedicine: (pharmacyId: string, item: Partial<MedicineItem>) =>
    apiFetch<MedicineItem>(`/api/pharmacies/${pharmacyId}/medicines`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  bulkImportMedicines: (
    pharmacyId: string,
    items: Partial<MedicineItem>[],
    mode: 'replace' | 'merge',
    source = 'CSV/Excel Upload'
  ) =>
    apiFetch<{
      imported: number
      mode: string
      lastStockUpdateIso: string
      medicines: MedicineItem[]
      historyEntry?: StockHistoryEntry
    }>(`/api/pharmacies/${pharmacyId}/medicines/bulk`, {
      method: 'POST',
      body: JSON.stringify({ items, mode, source }),
    }),
  syncStockNow: (pharmacyId: string, source = 'Manual Weekly Confirmation', notes = 'Verified stock list refreshed') =>
    apiFetch<{ lastStockUpdateIso: string; historyEntry: StockHistoryEntry }>(
      `/api/pharmacies/${pharmacyId}/stock-sync`,
      { method: 'POST', body: JSON.stringify({ source, notes }) }
    ),
  addPharmacist: (pharmacyId: string, data: Omit<PharmacistEntry, 'id' | 'pharmacyId'>) =>
    apiFetch<PharmacistEntry>(`/api/pharmacies/${pharmacyId}/pharmacists`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deletePharmacist: (pharmacyId: string, phId: string) =>
    apiFetch<{ deleted: boolean }>(`/api/pharmacies/${pharmacyId}/pharmacists/${phId}`, {
      method: 'DELETE',
    }),
  deleteMedicine: (pharmacyId: string, medId: string) =>
    apiFetch<{ deleted: boolean }>(`/api/pharmacies/${pharmacyId}/medicines/${medId}`, {
      method: 'DELETE',
    }),
  addInspectionLog: (pharmacyId: string, log: Partial<InspectionLog>) =>
    apiFetch<InspectionLog>(`/api/pharmacies/${pharmacyId}/inspections`, {
      method: 'POST',
      body: JSON.stringify(log),
    }),
  deleteInspectionLog: (pharmacyId: string, logId: string) =>
    apiFetch<{ deleted: boolean }>(`/api/pharmacies/${pharmacyId}/inspections/${logId}`, {
      method: 'DELETE',
    }),
  getAlerts: () => apiFetch<ComplianceAlert[]>('/api/alerts'),
  sendWhatsAppReminder: (pharmacyId: string, message?: string) =>
    apiFetch<{ provider: string; deliveryStatus: string; waMeUrl: string }>(
      '/api/alerts/send-whatsapp',
      { method: 'POST', body: JSON.stringify({ pharmacyId, message }) }
    ),
  adminOverview: () => apiFetch<AdminOverview>('/api/admin/overview'),
  adminUpdateStore: (
    pharmacyId: string,
    payload: { subscriptionStatus?: 'trial' | 'active' | 'past_due'; plan?: 'retail' | 'hospital' | 'chain' }
  ) =>
    apiFetch<PharmacyProfile>(`/api/admin/pharmacies/${pharmacyId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
}
