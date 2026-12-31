import type { InspectionLog, MedicineItem, PharmacyProfile } from '@/data/upLawData'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(errText || `HTTP ${res.status}`)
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
  health: () => apiFetch<{ ok: boolean; db: string; pharmacies: number }>('/api/health'),
  listPharmacies: () => apiFetch<PharmacySummary[]>('/api/pharmacies'),
  getPharmacy: (id: string) => apiFetch<PharmacyBundle>(`/api/pharmacies/${id}`),
  getPublicBySlug: (slug: string) =>
    apiFetch<{ profile: PharmacyProfile; medicines: MedicineItem[] }>(`/api/public/${slug}`),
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
}
