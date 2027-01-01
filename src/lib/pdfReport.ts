import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  COMPLIANCE_CHECKLIST,
  getDaysToExpiry,
  type InspectionLog,
  type MedicineItem,
  type PharmacistEntry,
  type PharmacyProfile,
  type StockHistoryEntry,
} from '@/data/upLawData'

export function downloadReadinessPdf(params: {
  profile: PharmacyProfile
  medicines: MedicineItem[]
  checkedIds: string[]
  inspectionLogs: InspectionLog[]
  publicUrl: string
}) {
  const { profile, medicines, checkedIds, inspectionLogs, publicUrl } = params
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const applicable = COMPLIANCE_CHECKLIST.filter(
    (c) => c.appliesTo === 'both' || profile.pharmacyType === 'hospital'
  )
  const doneCount = applicable.filter((c) => checkedIds.includes(c.id)).length
  const readinessPct = applicable.length ? Math.round((doneCount / applicable.length) * 100) : 0
  const expiringSoon = medicines.filter((m) => {
    const d = getDaysToExpiry(m.expiry)
    return d !== null && d <= 90
  })

  // Header Banner
  doc.setFillColor(4, 31, 36)
  doc.rect(0, 0, 595, 92, 'F')
  doc.setTextColor(94, 234, 212)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('UP FSDA CIRCULAR FSDA/OC/2026-27/3208  |  ORDER NO. 838 (OCT 1, 2026)  |  READINESS REPORT', 40, 32)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.text(profile.storeName || 'UP Pharmacy', 40, 56)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(
    `${profile.pharmacyType === 'hospital' ? 'Hospital-Attached Pharmacy (PTR/PTC)' : 'Retail Medical Store'}  •  ${profile.district}, Uttar Pradesh  •  Generated ${new Date().toLocaleDateString('en-IN')}`,
    40,
    74
  )

  // Summary Boxes
  let y = 114
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('1. Store, Licence & Pharmacist Credentials', 40, y)
  y += 10

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
    body: [
      ['Proprietor / Holder', profile.licenceHolderName || '-', 'Public URL', publicUrl],
      ['Form 20 / 20B Licence', [profile.form20Licence, profile.form20bLicence].filter(Boolean).join(' / ') || '-', 'Form 21 / 21B Licence', [profile.form21Licence, profile.form21bLicence].filter(Boolean).join(' / ') || '-'],
      ['Other Licences', profile.otherLicences || '-', 'Licence Valid Till', profile.licenceValidTill || '-'],
      ['Opening Hours', profile.openingHours || '-', 'Inspector / Helpline', `${profile.inspectorPhone || '1800-180-5533'}`],
      ['Registered Pharmacist', `${profile.pharmacistName} (${profile.pharmacistQualification})`, 'UPPC Reg. No.', `${profile.uppcRegNumber} (Valid ${profile.pharmacistValidTill})`],
      ['Address', profile.address || '-', 'Phone', profile.phone || '-'],
      ['Last Stock Update', new Date(profile.lastStockUpdateIso).toLocaleString('en-IN'), 'Readiness Score', `${readinessPct}% (${doneCount}/${applicable.length} checks)`],
    ],
    margin: { left: 40, right: 40 },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22

  // Checklist summary
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`2. Circular 3208 Compliance Checklist (${readinessPct}%)`, 40, y)
  y += 8

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    head: [['Category', 'Requirement', 'Status']],
    body: applicable.map((c) => [
      c.category,
      c.title,
      checkedIds.includes(c.id) ? 'VERIFIED' : 'PENDING',
    ]),
    margin: { left: 40, right: 40 },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22

  // Expiry summary
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`3. Medicine Inventory & Expiry Summary (${medicines.length} SKUs · ${expiringSoon.length} expiring <=90d)`, 40, y)
  y += 8

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
    head:
      profile.pharmacyType === 'hospital'
        ? [['Brand', 'Generic', 'Tag', 'Batch', 'Qty', 'PTR', 'PTC', 'MRP', 'Expiry', 'Status']]
        : [['Brand', 'Generic', 'Tag', 'Batch', 'Qty', 'MRP', 'Expiry', 'Status']],
    body: medicines.slice(0, 40).map((m) =>
      profile.pharmacyType === 'hospital'
        ? [m.brandName, m.genericName, m.scheduleTag || 'Rx', m.batchNo, m.qty, m.ptr.toFixed(2), m.ptc.toFixed(2), m.mrp.toFixed(2), m.expiry || '-', m.status]
        : [m.brandName, m.genericName, m.scheduleTag || 'Rx', m.batchNo, m.qty, m.mrp.toFixed(2), m.expiry || '-', m.status]
    ),
    margin: { left: 40, right: 40 },
  })

  // Inspection logs
  if (inspectionLogs.length > 0) {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22
    if (y > 700) {
      doc.addPage()
      y = 44
    }
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('4. Drug Inspector Visit Log', 40, y)
    y += 8

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      head: [['Date', 'Inspector', 'Designation', 'Status', 'Remarks']],
      body: inspectionLogs.map((l) => [
        l.inspectedOn,
        l.inspectorName,
        l.designation,
        l.status,
        l.remarks,
      ]),
      margin: { left: 40, right: 40 },
    })
  }

  doc.save(`${profile.publicSlug || 'up-pharmacy'}-readiness-report.pdf`)
}

export function downloadPublicStockPdf(params: {
  profile: PharmacyProfile
  medicines: MedicineItem[]
  pharmacists?: PharmacistEntry[]
  stockHistory?: StockHistoryEntry[]
}) {
  const { profile, medicines, pharmacists = [], stockHistory = [] } = params
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const isHospital = profile.pharmacyType === 'hospital'

  doc.setFillColor(15, 118, 110)
  doc.rect(0, 0, 595, 86, 'F')
  doc.setTextColor(204, 251, 241)
  doc.setFontSize(8.5)
  doc.setFont('helvetica', 'bold')
  doc.text('UP FSDA CIRCULAR FSDA/OC/2026-27/3208  •  ORDER NO. 838 (OCT 1, 2026)  •  WEEKLY STOCK SNAPSHOT', 40, 28)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(17)
  doc.text(profile.storeName || 'UP Pharmacy', 40, 50)
  doc.setFontSize(9.5)
  doc.setFont('helvetica', 'normal')
  doc.text(
    `${profile.district}, UP  •  Last Stock Sync: ${new Date(profile.lastStockUpdateIso).toLocaleString('en-IN')}`,
    40,
    68
  )

  let y = 106
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5 },
    body: [
      ['Form 20 / 20B', [profile.form20Licence, profile.form20bLicence].filter(Boolean).join(' / ') || '-', 'Form 21 / 21B', [profile.form21Licence, profile.form21bLicence].filter(Boolean).join(' / ') || '-'],
      ['Valid Till', profile.licenceValidTill || '-', 'Other Licences', profile.otherLicences || '-'],
      ['Address', profile.address || '-', 'Phone', profile.phone || '-'],
      ['Drug Inspector Office', profile.inspectorOfficeName || 'District Drug Inspector, UP FSDA', 'UP FSDA Helpline', profile.inspectorPhone || '1800-180-5533'],
    ],
    margin: { left: 40, right: 40 },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18
  const roster =
    pharmacists.length > 0
      ? pharmacists
      : [
          {
            id: 'primary',
            fullName: profile.pharmacistName,
            qualification: profile.pharmacistQualification,
            uppcRegNumber: profile.uppcRegNumber,
            validTill: profile.pharmacistValidTill,
            shiftHours: profile.openingHours,
          },
        ]

  doc.setTextColor(15, 23, 42)
  doc.setFontSize(10.5)
  doc.setFont('helvetica', 'bold')
  doc.text('Registered Pharmacists on Duty', 40, y)
  y += 8

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    head: [['Name', 'Qualification', 'UPPC Reg. No.', 'Valid Till', 'Shift']],
    body: roster.map((p) => [p.fullName, p.qualification, p.uppcRegNumber, p.validTill, p.shiftHours]),
    margin: { left: 40, right: 40 },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18
  doc.setFontSize(10.5)
  doc.setFont('helvetica', 'bold')
  doc.text(`Published Medicine Stock (${medicines.length} SKUs)`, 40, y)
  y += 8

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
    head: isHospital
      ? [['Brand', 'Generic', 'Manufacturer', 'Schedule', 'PTR (Rs)', 'PTC (Rs)', 'MRP (Rs)', 'Status']]
      : [['Brand', 'Generic', 'Manufacturer', 'Schedule', 'MRP (Rs)', 'Status']],
    body: medicines.map((m) =>
      isHospital
        ? [m.brandName, m.genericName, m.manufacturer, m.scheduleTag || 'Rx', m.ptr.toFixed(2), m.ptc.toFixed(2), m.mrp.toFixed(2), m.status]
        : [m.brandName, m.genericName, m.manufacturer, m.scheduleTag || 'Rx', m.mrp.toFixed(2), m.status]
    ),
    margin: { left: 40, right: 40 },
  })

  if (stockHistory.length > 0) {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18
    if (y > 700) {
      doc.addPage()
      y = 44
    }
    doc.setFontSize(10.5)
    doc.setFont('helvetica', 'bold')
    doc.text('Weekly Stock Upload Audit History', 40, y)
    y += 8

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      head: [['Date / Time', 'SKUs', 'Source', 'Notes']],
      body: stockHistory.slice(0, 10).map((h) => [
        new Date(h.updatedAt).toLocaleString('en-IN'),
        String(h.skuCount),
        h.source,
        h.notes,
      ]),
      margin: { left: 40, right: 40 },
    })
  }

  doc.save(`${profile.publicSlug || 'up-pharmacy'}-weekly-stock.pdf`)
}
