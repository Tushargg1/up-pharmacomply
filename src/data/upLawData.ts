export type PharmacyType = 'retail' | 'hospital'

export type ScheduleTag = 'OTC' | 'Rx' | 'Sch H' | 'Sch H1' | 'Sch X' | 'Consumable'

export interface PharmacyProfile {
  id: string
  pharmacyType: PharmacyType
  storeName: string
  licenceHolderName: string
  district: string
  address: string
  phone: string
  email: string
  form20Licence: string
  form21Licence: string
  form20bLicence?: string
  form21bLicence?: string
  otherLicences?: string
  licenceValidTill: string
  inspectorOfficeName?: string
  inspectorPhone?: string
  fsdaHelpline?: string
  pharmacistName: string
  pharmacistQualification: string
  uppcRegNumber: string
  pharmacistValidTill: string
  pharmacistPhotoUrl: string
  openingHours: string
  publicSlug: string
  lastStockUpdateIso: string
  checkedIds?: string[]
  plan?: 'retail' | 'hospital' | 'chain'
  customSubdomain?: string
  subscriptionStatus?: 'trial' | 'active' | 'past_due'
  trialEndsAt?: string | null
}

export interface StockHistoryEntry {
  id: string
  pharmacyId?: string
  skuCount: number
  source: string
  notes: string
  updatedAt: string
}

export interface PharmacistEntry {
  id: string
  pharmacyId?: string
  fullName: string
  qualification: string
  uppcRegNumber: string
  validTill: string
  shiftHours: string
  photoUrl?: string
  isPrimary?: boolean
}

export interface PharmacyDocument {
  id: string
  pharmacyId?: string
  docType: 'form20' | 'form21' | 'uppc_cert' | 'pharmacist_photo'
  fileName: string
  mimeType: string
  verified: boolean
  uploadedAt: string
  viewUrl?: string
}

export interface GrievanceItem {
  id: string
  pharmacyId?: string
  customerName: string
  customerPhone: string
  subject: string
  message: string
  status: 'open' | 'resolved'
  createdAt: string
}

export interface ComplianceAlert {
  id: string
  pharmacyId: string
  storeName: string
  district: string
  alertType: 'stock_overdue' | 'expiry_30d' | 'expired' | 'licence_expiring' | 'uppc_expiring'
  severity: 'warning' | 'critical'
  message: string
  createdAt: string
}

export interface MedicineItem {
  id: string
  pharmacyId?: string
  brandName: string
  genericName: string
  manufacturer: string
  batchNo: string
  category:
    | 'Antibiotic'
    | 'Analgesic'
    | 'Cardiac'
    | 'Diabetes'
    | 'GI / Acid'
    | 'Respiratory'
    | 'Pediatric'
    | 'General'
  scheduleTag?: ScheduleTag
  packSize: string
  qty: number
  ptr: number
  ptc: number
  mrp: number
  expiry: string
  status: 'In Stock' | 'Low Stock' | 'Out of Stock'
}

export interface InspectionLog {
  id: string
  pharmacyId?: string
  inspectedOn: string
  inspectorName: string
  designation: string
  status: 'Passed' | 'Observations' | 'Action Required'
  remarks: string
}

export interface ChecklistItem {
  id: string
  category:
    | 'Public Website'
    | 'Pharmacist'
    | 'Stock & Pricing'
    | 'Counter Display'
    | 'UPPC Records'
  title: string
  titleHi: string
  detail: string
  detailHi?: string
  appliesTo: 'both' | 'hospital'
  mandatory: boolean
}

export interface UppcService {
  id: string
  title: string
  portalPath: string
  typicalTimeline: string
  estimatedFee: string
  summary: string
  documents: string[]
  steps: string[]
}

export function getDaysToExpiry(expiryStr: string): number | null {
  if (!expiryStr) return null
  const normalized = /^\d{4}-\d{2}$/.test(expiryStr) ? `${expiryStr}-28` : expiryStr
  const dt = new Date(normalized)
  if (Number.isNaN(dt.getTime())) return null
  const diffMs = dt.getTime() - Date.now()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

export const UP_DISTRICTS: string[] = [
  'Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya', 'Ayodhya',
  'Azamgarh', 'Baghpat', 'Bahraich', 'Ballia', 'Balrampur', 'Banda', 'Barabanki',
  'Bareilly', 'Basti', 'Bhadohi', 'Bijnor', 'Budaun', 'Bulandshahr', 'Chandauli',
  'Chitrakoot', 'Deoria', 'Etah', 'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad',
  'Gautam Buddha Nagar', 'Ghaziabad', 'Ghazipur', 'Gonda', 'Gorakhpur', 'Hamirpur',
  'Hapur', 'Hardoi', 'Hathras', 'Jalaun', 'Jaunpur', 'Jhansi', 'Kannauj',
  'Kanpur Dehat', 'Kanpur Nagar', 'Kasganj', 'Kaushambi', 'Kushinagar',
  'Lakhimpur Kheri', 'Lalitpur', 'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri',
  'Mathura', 'Mau', 'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar',
  'Pilibhit', 'Pratapgarh', 'Prayagraj', 'Raebareli', 'Rampur', 'Saharanpur',
  'Sambhal', 'Sant Kabir Nagar', 'Shahjahanpur', 'Shamli', 'Shravasti',
  'Siddharthnagar', 'Sitapur', 'Sonbhadra', 'Sultanpur', 'Unnao', 'Varanasi',
]

export const SCHEDULE_TAGS: ScheduleTag[] = ['OTC', 'Rx', 'Sch H', 'Sch H1', 'Sch X', 'Consumable']

export const DEFAULT_PROFILE: PharmacyProfile = {
  id: 'branch-lko-op',
  pharmacyType: 'hospital',
  storeName: 'Arogya Jan Seva Hospital Pharmacy (OP Counter)',
  licenceHolderName: 'Dr. Rajeshwar Tiwari',
  district: 'Lucknow',
  address: 'Ground Floor, Block A, Gomti Nagar Sector 5, Lucknow, UP - 226010',
  phone: '+91 98390 00112',
  email: 'op@arogyapharmacy.example',
  form20Licence: 'UP-LKO-20-2026-04182',
  form21Licence: 'UP-LKO-21-2026-04183',
  form20bLicence: '',
  form21bLicence: '',
  otherLicences: '',
  licenceValidTill: '2029-10-31',
  inspectorOfficeName: 'Office of Asst. Commissioner (Drugs) / Drug Inspector, Lucknow',
  inspectorPhone: '1800-180-5533',
  fsdaHelpline: 'https://fsdaup.gov.in',
  pharmacistName: 'Priya Verma',
  pharmacistQualification: 'B.Pharm (Hons)',
  uppcRegNumber: 'UPPC/2021/84921',
  pharmacistValidTill: '2028-12-31',
  pharmacistPhotoUrl: '',
  openingHours: '08:00 AM - 10:30 PM (Daily)',
  publicSlug: 'arogya-hospital-op-lucknow',
  lastStockUpdateIso: '2026-12-30T10:15:00.000Z',
  checkedIds: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c10'],
}

export const SAMPLE_BRANCHES: PharmacyProfile[] = [
  DEFAULT_PROFILE,
  {
    id: 'branch-vns-retail',
    pharmacyType: 'retail',
    storeName: 'Kashi Seva Medical Store',
    licenceHolderName: 'Anand Prakash Mishra',
    district: 'Varanasi',
    address: 'Shop 12, Lanka Main Road, Near BHU Gate, Varanasi, UP - 221005',
    phone: '+91 94152 00881',
    email: 'kashi@arogyapharmacy.example',
    form20Licence: 'UP-VNS-20-2026-09214',
    form21Licence: 'UP-VNS-21-2026-09215',
    form20bLicence: '',
    form21bLicence: '',
    otherLicences: '',
    licenceValidTill: '2028-09-30',
    inspectorOfficeName: 'Office of Asst. Commissioner (Drugs) / Drug Inspector, Varanasi',
    inspectorPhone: '1800-180-5533',
    fsdaHelpline: 'https://fsdaup.gov.in',
    pharmacistName: 'Amit Kumar Srivastava',
    pharmacistQualification: 'D.Pharm',
    uppcRegNumber: 'UPPC/2019/61204',
    pharmacistValidTill: '2027-01-28',
    pharmacistPhotoUrl: '',
    openingHours: '09:00 AM - 10:00 PM (Daily)',
    publicSlug: 'kashi-seva-medical-varanasi',
    lastStockUpdateIso: '2026-12-22T09:00:00.000Z',
    checkedIds: ['c1', 'c2', 'c3', 'c4', 'c5', 'c10', 'c11'],
  },
]

export const SAMPLE_PHARMACISTS: PharmacistEntry[] = [
  {
    id: 'ph-lko-1',
    fullName: 'Priya Verma',
    qualification: 'B.Pharm (Hons)',
    uppcRegNumber: 'UPPC/2021/84921',
    validTill: '2028-12-31',
    shiftHours: '08:00 AM - 04:00 PM',
    isPrimary: true,
  },
  {
    id: 'ph-lko-2',
    fullName: 'Rahul Kumar Singh',
    qualification: 'D.Pharm',
    uppcRegNumber: 'UPPC/2020/73118',
    validTill: '2027-02-15',
    shiftHours: '04:00 PM - 10:30 PM',
    isPrimary: false,
  },
]

export const SAMPLE_STOCK_HISTORY: StockHistoryEntry[] = [
  {
    id: 'hist-1',
    skuCount: 8,
    source: 'Marg ERP Upload',
    notes: 'Weekly closing stock uploaded',
    updatedAt: '2026-12-30T10:15:00.000Z',
  },
  {
    id: 'hist-2',
    skuCount: 8,
    source: 'CSV/Excel Upload',
    notes: 'Verified PTR/PTC vs MRP values',
    updatedAt: '2026-12-23T09:40:00.000Z',
  },
]

export const SAMPLE_MEDICINES: MedicineItem[] = [
  {
    id: 'med-1',
    brandName: 'Dolo 650',
    genericName: 'Paracetamol 650mg',
    manufacturer: 'Micro Labs Ltd',
    batchNo: 'ML2604A',
    category: 'Analgesic',
    scheduleTag: 'OTC',
    packSize: '15 Tabs',
    qty: 142,
    ptr: 22.4,
    ptc: 30.0,
    mrp: 33.8,
    expiry: '2027-01-24',
    status: 'In Stock',
  },
  {
    id: 'med-2',
    brandName: 'Augmentin 625 Duo',
    genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
    manufacturer: 'GlaxoSmithKline',
    batchNo: 'GSK912K',
    category: 'Antibiotic',
    scheduleTag: 'Sch H1',
    packSize: '10 Tabs',
    qty: 38,
    ptr: 148.5,
    ptc: 192.0,
    mrp: 204.2,
    expiry: '2027-02-18',
    status: 'In Stock',
  },
  {
    id: 'med-3',
    brandName: 'Pan-D Capsule',
    genericName: 'Pantoprazole 40mg + Domperidone 30mg',
    manufacturer: 'Alkem Laboratories',
    batchNo: 'ALK4402',
    category: 'GI / Acid',
    scheduleTag: 'Sch H',
    packSize: '15 Caps',
    qty: 14,
    ptr: 132.0,
    ptc: 185.0,
    mrp: 199.0,
    expiry: '2028-02-28',
    status: 'Low Stock',
  },
  {
    id: 'med-4',
    brandName: 'Glycomet-GP 2',
    genericName: 'Glimepiride 2mg + Metformin 500mg',
    manufacturer: 'USV Pvt Ltd',
    batchNo: 'USV771M',
    category: 'Diabetes',
    scheduleTag: 'Sch H',
    packSize: '15 Tabs',
    qty: 66,
    ptr: 112.8,
    ptc: 158.0,
    mrp: 168.5,
    expiry: '2028-08-31',
    status: 'In Stock',
  },
  {
    id: 'med-5',
    brandName: 'Telma 40',
    genericName: 'Telmisartan 40mg',
    manufacturer: 'Glenmark Pharmaceuticals',
    batchNo: 'GLN339X',
    category: 'Cardiac',
    scheduleTag: 'Sch H',
    packSize: '15 Tabs',
    qty: 89,
    ptr: 161.0,
    ptc: 215.0,
    mrp: 229.0,
    expiry: '2027-03-15',
    status: 'In Stock',
  },
  {
    id: 'med-6',
    brandName: 'Azithral 500',
    genericName: 'Azithromycin 500mg',
    manufacturer: 'Alembic Pharmaceuticals',
    batchNo: 'ALM518B',
    category: 'Antibiotic',
    scheduleTag: 'Sch H1',
    packSize: '5 Tabs',
    qty: 0,
    ptr: 78.2,
    ptc: 119.0,
    mrp: 125.0,
    expiry: '2026-12-20',
    status: 'Out of Stock',
  },
  {
    id: 'med-7',
    brandName: 'Montair LC',
    genericName: 'Montelukast 10mg + Levocetirizine 5mg',
    manufacturer: 'Cipla Ltd',
    batchNo: 'CIP804N',
    category: 'Respiratory',
    scheduleTag: 'Sch H',
    packSize: '15 Tabs',
    qty: 52,
    ptr: 142.0,
    ptc: 214.0,
    mrp: 232.0,
    expiry: '2028-04-30',
    status: 'In Stock',
  },
  {
    id: 'med-8',
    brandName: 'Ceftriaxone 1g Inj',
    genericName: 'Ceftriaxone Sodium 1000mg',
    manufacturer: 'Aristo Pharmaceuticals',
    batchNo: 'ARI119J',
    category: 'Antibiotic',
    scheduleTag: 'Sch H1',
    packSize: '1 Vial',
    qty: 19,
    ptr: 24.0,
    ptc: 68.0,
    mrp: 72.0,
    expiry: '2027-12-31',
    status: 'Low Stock',
  },
]

export const SAMPLE_LOGS: InspectionLog[] = [
  {
    id: 'insp-1',
    inspectedOn: '2026-11-18',
    inspectorName: 'R. K. Sharma',
    designation: 'Drug Inspector, Lucknow',
    status: 'Observations',
    remarks:
      'QR standee visible. Ensure pharmacist photo and Ceftriaxone PTR/PTC column stay synced every week.',
  },
  {
    id: 'insp-2',
    inspectedOn: '2026-12-14',
    inspectorName: 'Dr. N. Srivastava',
    designation: 'Asst. Commissioner (Drugs)',
    status: 'Passed',
    remarks:
      'Zero-login public URL verified on mobile; Form 20/21 framed and PTR/PTC pricing active.',
  },
]

export const COMPLIANCE_CHECKLIST: ChecklistItem[] = [
  {
    id: 'c1',
    category: 'Public Website',
    title: 'Active public website with ZERO login / OTP wall',
    titleHi: 'बिना लॉगिन / OTP के सक्रिय सार्वजनिक वेबसाइट',
    detail: 'Consumers and Drug Inspectors must open the compliance page directly on mobile or desktop without signing in.',
    detailHi: 'ग्राहक और ड्रग इंस्पेक्टर बिना साइन-इन किए मोबाइल या कंप्यूटर पर सीधे अनुपालन पेज खोल सकें।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c2',
    category: 'Public Website',
    title: 'Exact legal firm name matching drug licence',
    titleHi: 'ड्रग लाइसेंस से हूबहू मेल खाने वाला फर्म का नाम',
    detail: 'Name displayed on the website must match the Form 20 / Form 21 licence certificate character-for-character.',
    detailHi: 'वेबसाइट पर प्रदर्शित नाम फॉर्म 20 / फॉर्म 21 लाइसेंस प्रमाणपत्र से अक्षर-दर-अक्षर मेल खाना चाहिए।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c3',
    category: 'Public Website',
    title: 'Form 20 / 21 (or 20B / 21B) licence numbers & holder name',
    titleHi: 'फॉर्म 20 / 21 लाइसेंस नंबर और धारक का नाम',
    detail: 'Clearly show all active retail/wholesale drug licence numbers, validity dates, and proprietor/holder name.',
    detailHi: 'सभी सक्रिय ड्रग लाइसेंस संख्या, वैधता तिथि और मालिक का नाम स्पष्ट रूप से दर्शाएं।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c4',
    category: 'Public Website',
    title: 'Complete licensed premises address',
    titleHi: 'लाइसेंस प्राप्त परिसर का पूरा पता',
    detail: 'Must match the physical shop/hospital floor address approved by the UP FSDA licensing authority.',
    detailHi: 'यूपी FSDA द्वारा स्वीकृत दुकान या अस्पताल परिसर का पूरा और सही पता होना चाहिए।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c5',
    category: 'Pharmacist',
    title: 'Registered pharmacist full name & qualification',
    titleHi: 'पंजीकृत फार्मासिस्ट का पूरा नाम व योग्यता',
    detail: 'Display D.Pharm / B.Pharm / M.Pharm / Pharm.D qualification of the physically present registered pharmacist.',
    detailHi: 'ड्यूटी पर उपस्थित फार्मासिस्ट की योग्यता (D.Pharm / B.Pharm / M.Pharm / Pharm.D) दर्शाएं।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c6',
    category: 'Pharmacist',
    title: 'UPPC registration number & clear photograph',
    titleHi: 'UPPC पंजीकरण संख्या और स्पष्ट फोटो',
    detail: 'Curbs proxy-pharmacist practice; inspectors verify the person at the counter against the published photo and UPPC ID.',
    detailHi: 'प्रॉक्सी फार्मासिस्ट प्रथा को रोकने हेतु निरीक्षण के समय फोटो और UPPC आईडी से मिलान किया जाता है।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c7',
    category: 'Stock & Pricing',
    title: 'Medicine stock list updated weekly',
    titleHi: 'साप्ताहिक अपडेटेड दवा स्टॉक सूची',
    detail: 'Inventory availability must be refreshed at least once every 7 days with a visible "Last Updated" timestamp.',
    detailHi: 'दवा स्टॉक कम से कम हर 7 दिन में एक बार "अंतिम अपडेट" समय के साथ अपडेट होना अनिवार्य है।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c8',
    category: 'Stock & Pricing',
    title: 'Manufacturer, brand & generic names published',
    titleHi: 'निर्माता कंपनी, ब्रांड और जेनेरिक नाम प्रकाशित',
    detail: 'Mandatory for hospital-attached and in-patient pharmacies so patients can compare identical molecules.',
    detailHi: 'अस्पताल फार्मेसियों के लिए अनिवार्य ताकि मरीज समान साल्ट वाली दवाओं की तुलना कर सकें।',
    appliesTo: 'hospital',
    mandatory: true,
  },
  {
    id: 'c9',
    category: 'Stock & Pricing',
    title: 'PTR (Purchase Price) & PTC (Patient Price) disclosed',
    titleHi: 'PTR (खरीद मूल्य) एवं PTC (मरीज मूल्य) प्रदर्शित',
    detail: 'Hospital pharmacies must transparently publish Price to Retailer (PTR) alongside Price to Consumer (PTC).',
    detailHi: 'अस्पताल फार्मेसी को खरीद मूल्य (PTR) और मरीज मूल्य (PTC) पारदर्शी रूप से दिखाना अनिवार्य है।',
    appliesTo: 'hospital',
    mandatory: true,
  },
  {
    id: 'c10',
    category: 'Counter Display',
    title: 'Scannable QR code & plain URL at billing counter',
    titleHi: 'बिलिंग काउंटर पर स्कैन योग्य QR कोड व URL',
    detail: 'Place a printed QR standee at the cash desk linking straight to the public compliance page.',
    detailHi: 'बिलिंग काउंटर पर प्रिंटेड QR स्टैंडी लगाएं जो सीधे सार्वजनिक अनुपालन पेज खोले।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c11',
    category: 'UPPC Records',
    title: 'Active UPPC online renewal & OTP-linked profile',
    titleHi: 'सक्रिय UPPC ऑनलाइन नवीनीकरण व OTP-लिंक्ड प्रोफ़ाइल',
    detail: 'Ensure the appointed pharmacist registration is renewed digitally on apps.uppc.in with valid mobile/email.',
    detailHi: 'सुनिश्चित करें कि फार्मासिस्ट पंजीकरण apps.uppc.in पर सक्रिय व OTP-लिंक्ड है।',
    appliesTo: 'both',
    mandatory: true,
  },
  {
    id: 'c12',
    category: 'UPPC Records',
    title: 'Physical original licence & pharmacist certificate framed',
    titleHi: 'मूल ड्रग लाइसेंस व फार्मासिस्ट प्रमाणपत्र फ्रेम में लगा हो',
    detail: 'Keep the physical drug licence and pharmacist registration framed inside the premises alongside the QR poster.',
    detailHi: 'QR पोस्टर के साथ मूल ड्रग लाइसेंस और फार्मासिस्ट प्रमाणपत्र दुकान में फ्रेम कर लगाएं।',
    appliesTo: 'both',
    mandatory: true,
  },
]

export const UPPC_SERVICES: UppcService[] = [
  {
    id: 'new-reg',
    title: 'New Pharmacist Registration',
    portalPath: 'apps.uppc.in/online → New Registration',
    typicalTimeline: '15–30 working days',
    estimatedFee: 'Check live portal slab',
    summary: 'Digital registration under the Pharmacy Act 1948 for D.Pharm, B.Pharm, M.Pharm & Pharm.D graduates in UP.',
    documents: [
      '10th & 12th mark sheets and certificates',
      'Pharmacy diploma/degree & all-year mark sheets',
      '500-hour practical training certificate (for D.Pharm)',
      'Aadhaar / ID proof & domicile certificate',
      'Passport-size photograph & scanned signature',
    ],
    steps: [
      'Create an account on apps.uppc.in using OTP verification.',
      'Fill personal, academic, and PCI-approved college details.',
      'Upload scanned PDF/JPEG documents within specified size limits.',
      'Pay the statutory registration fee online and save receipt.',
      'Track verification status and download digital certificate.',
    ],
  },
  {
    id: 'renewal',
    title: 'Registration Renewal / Restoration',
    portalPath: 'apps.uppc.in/online → Renewal / Restoration',
    typicalTimeline: '7–15 working days',
    estimatedFee: '≈ ₹1,180 incl. GST (verify live)',
    summary: 'Mandatory online renewal to keep your UPPC registration active for retail or hospital pharmacy practice.',
    documents: [
      'Previous UPPC registration certificate',
      'Last renewal card / green book scan',
      'Government photo ID (Aadhaar / PAN)',
      'Recent passport-size colour photograph',
    ],
    steps: [
      'Log into your existing UPPC dashboard via mobile/email OTP.',
      'Select Renewal (or Restoration if lapsed beyond due date).',
      'Confirm updated residential address and contact details.',
      'Pay the dynamic renewal fee calculated by the portal.',
      'Update your store public compliance page with the new validity.',
    ],
  },
  {
    id: 'noc',
    title: 'Inter-State Transfer (NOC)',
    portalPath: 'apps.uppc.in/online → Inter-State Transfer',
    typicalTimeline: '20–45 working days',
    estimatedFee: 'Check live portal slab',
    summary: 'Transfer your registration between UPPC and another State Pharmacy Council cleanly online.',
    documents: [
      'Original UPPC registration & updated renewal proof',
      'Target state council application / address proof',
      'Affidavit stating no active drug licence is held on old reg.',
      'Valid photo ID & passport photograph',
    ],
    steps: [
      'Submit NOC / Transfer request through the UPPC online portal.',
      'Upload affidavit confirming surrender of active UP licence link.',
      'Complete online fee payment and monitor verification remarks.',
      'Receive digital NOC letter for submission to the target state council.',
    ],
  },
  {
    id: 'good-standing',
    title: 'Good Standing Certificate',
    portalPath: 'apps.uppc.in/online → Good Standing',
    typicalTimeline: '10–21 working days',
    estimatedFee: 'Check live portal slab',
    summary: 'Official verification letter for employment, licensing, or higher education abroad.',
    documents: [
      'Active (renewed) UPPC registration certificate',
      'Valid passport copy',
      'Destination authority/employer address details',
    ],
    steps: [
      'Ensure your UPPC renewal is active before applying.',
      'Submit foreign council/board details on the portal form.',
      'Pay applicable certificate fee and track dispatch status.',
    ],
  },
  {
    id: 'duplicate',
    title: 'Duplicate Certificate / Renewal Card',
    portalPath: 'apps.uppc.in/online → Duplicate Certificate',
    typicalTimeline: '10–20 working days',
    estimatedFee: 'Check live portal slab',
    summary: 'Re-issue lost or damaged UPPC certificates and renewal cards for framing and inspection compliance.',
    documents: [
      'Police FIR / GD entry copy (for lost certificates)',
      'Notarised affidavit on stamp paper',
      'Registration number proof / old photocopy',
    ],
    steps: [
      'File a lost-document report and prepare a notarised affidavit.',
      'Apply under Duplicate Certificate inside your UPPC dashboard.',
      'Download the verified replacement once approved.',
    ],
  },
  {
    id: 'upgrade',
    title: 'Additional Qualification Upgrade',
    portalPath: 'apps.uppc.in/online → Qualification Upgrade',
    typicalTimeline: '15–30 working days',
    estimatedFee: 'Check live portal slab',
    summary: 'Add B.Pharm, M.Pharm, or Pharm.D degrees to an existing UPPC D.Pharm registration record.',
    documents: [
      'Existing UPPC registration certificate',
      'New degree / provisional certificate & all mark sheets',
      'PCI-approved institution verification details',
    ],
    steps: [
      'Select Qualification Upgradation in the online dashboard.',
      'Upload complete transcripts and degree certificate.',
      'Pay fee and wait for council verification & updated certificate.',
    ],
  },
]

export const RETAIL_VS_HOSPITAL_MATRIX = [
  {
    requirement: 'Public website with zero login / OTP wall',
    retail: 'Mandatory',
    hospital: 'Mandatory',
    highlight: false,
  },
  {
    requirement: 'Firm name, Form 20/21 licence & premises address',
    retail: 'Mandatory',
    hospital: 'Mandatory',
    highlight: false,
  },
  {
    requirement: 'Pharmacist name, UPPC Reg. No. & photo',
    retail: 'Mandatory',
    hospital: 'Mandatory',
    highlight: false,
  },
  {
    requirement: 'Weekly updated medicine stock list + timestamp',
    retail: 'Mandatory',
    hospital: 'Mandatory',
    highlight: false,
  },
  {
    requirement: 'Scannable QR code & URL at billing counter',
    retail: 'Mandatory',
    hospital: 'Mandatory',
    highlight: false,
  },
  {
    requirement: 'Manufacturer, brand & generic name per drug',
    retail: 'Recommended',
    hospital: 'Mandatory',
    highlight: true,
  },
  {
    requirement: 'PTR (Purchase Price) & PTC (Patient Price)',
    retail: 'Not required',
    hospital: 'Mandatory',
    highlight: true,
  },
  {
    requirement: 'Active inspection & licence suspension risk',
    retail: 'High',
    hospital: 'Very High',
    highlight: true,
  },
]
