import type {
  ComplianceAlert,
  InspectionLog,
  MedicineItem,
  PharmacyProfile,
} from '@/data/upLawData'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const TOKEN_KEY = 'up_pharmacomply_auth_token_v1'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  plan: 'retail' | 'hospital' | 'chain'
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
}

export const api = {
  health: () =>
    apiFetch<{ ok: boolean; db: string; auth?: boolean; pharmacies: number }>(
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
    apiFetch<{ profile: PharmacyProfile; medicines: MedicineItem[] }>(
      `/api/public/${slug}`,
      undefined,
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
  addMedicine: (pharmacyId: string, item: Partial<MedicineItem>) =>
    apiFetch<MedicineItem>(`/api/pharmacies/${pharmacyId}/medicines`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  bulkImportMedicines: (
    pharmacyId: string,
    items: Partial<MedicineItem>[],
    mode: 'replace' | 'merge'
  ) =>
    apiFetch<{
      imported: number
      mode: string
      lastStockUpdateIso: string
      medicines: MedicineItem[]
    }>(`/api/pharmacies/${pharmacyId}/medicines/bulk`, {
      method: 'POST',
      body: JSON.stringify({ items, mode }),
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
}
