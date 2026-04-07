import { jsPDF } from 'jspdf'

const BLUE = [26, 58, 92]
const LBLUE = [41, 98, 155]
const WHITE = [255, 255, 255]
const GRAY = [100, 100, 100]
const LGRAY = [245, 247, 250]

function header(doc, title, subtitle) {
  const W = 210
  doc.setFillColor(...BLUE)
  doc.rect(0, 0, W, 26, 'F')
  // Cross icon
  doc.setFillColor(255, 255, 255)
  doc.roundedRect(8, 5, 16, 16, 2, 2, 'F')
  doc.setFillColor(...BLUE)
  doc.rect(13, 7, 6, 12, 'F')
  doc.rect(10, 10, 12, 6, 'F')
  doc.setFillColor(255,255,255)
  doc.rect(13.5, 7.5, 5, 11, 'F')
  doc.rect(10.5, 10.5, 11, 5, 'F')
  // Title
  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('SAMS', 28, 12)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(180, 210, 240)
  doc.text('San Andreas Medical Service', 28, 19)
  // Right badge
  doc.setFillColor(...LBLUE)
  doc.roundedRect(W - 56, 5, 50, 16, 3, 3, 'F')
  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text(title, W - 31, 12, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.text(subtitle, W - 31, 18, { align: 'center' })
  // Blue underline
  doc.setFillColor(...LBLUE)
  doc.rect(0, 26, W, 1.5, 'F')
}

function footer(doc, pageNum) {
  const W = 210, H = 297
  doc.setFillColor(...BLUE)
  doc.rect(0, H - 10, W, 10, 'F')
  doc.setTextColor(180, 210, 240)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.5)
  doc.text('San Andreas Medical Service — Document médical confidentiel', W / 2, H - 4, { align: 'center' })
  doc.text(`Page ${pageNum}`, W - 10, H - 4, { align: 'right' })
}

function sectionBar(doc, y, label) {
  doc.setFillColor(...BLUE)
  doc.rect(12, y, 186, 7, 'F')
  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.text(label.toUpperCase(), 15, y + 5)
  return y + 11
}

function fieldRow(doc, y, label, value) {
  doc.setTextColor(...GRAY)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text(label, 15, y)
  doc.setTextColor(20, 20, 20)
  doc.setFontSize(8.5)
  doc.text(String(value || '—'), 55, y)
  return y + 5.5
}

function evalVital(key, val) {
  const n = parseFloat(val)
  if (isNaN(n)) return 'neutral'
  const rules = {
    fc:   v => v >= 60 && v <= 100 ? 'ok' : v >= 45 && v <= 130 ? 'warn' : 'bad',
    spo2: v => v >= 95 ? 'ok' : v >= 90 ? 'warn' : 'bad',
    temp: v => v >= 36.1 && v <= 37.2 ? 'ok' : v >= 35.5 && v <= 38.5 ? 'warn' : 'bad',
    fr:   v => v >= 12 && v <= 20 ? 'ok' : v >= 8 && v <= 30 ? 'warn' : 'bad',
    glyc: v => v >= 0.70 && v <= 1.10 ? 'ok' : v >= 0.50 && v <= 2.00 ? 'warn' : 'bad',
  }
  return rules[key] ? rules[key](n) : 'ok'
}

export function exportPatientPDF(patient, practitioner) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  let y = 0

  const specLabel = patient.specialty || ''
  header(doc, 'DOSSIER PATIENT', specLabel.toUpperCase())
  y = 34

  // Dossier bar
  doc.setFillColor(...LGRAY)
  doc.rect(12, y, 186, 8, 'F')
  doc.setTextColor(...BLUE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text(`Dossier N° SAMS-${patient.id?.slice(-6).toUpperCase() || '------'}`, 15, y + 5.5)
  doc.setTextColor(...GRAY)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  const now = new Date()
  doc.text(`Généré le ${now.toLocaleDateString('fr-FR')} à ${now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`, W - 15, y + 5.5, { align: 'right' })
  y += 14

  // Identité
  y = sectionBar(doc, y, '■  Informations personnelles')
  y = fieldRow(doc, y, 'Nom & Prénom', `${patient.last_name?.toUpperCase() || ''} ${patient.first_name || ''}`)
  const dob = patient.dob
  let ageStr = '—'
  if (dob) {
    const b = new Date(dob), n2 = new Date()
    let age = n2.getFullYear() - b.getFullYear()
    if (n2.getMonth() < b.getMonth() || (n2.getMonth() === b.getMonth() && n2.getDate() < b.getDate())) age--
    ageStr = `${dob} (${age} ans)`
  }
  y = fieldRow(doc, y, 'Date de naissance', ageStr)

  const sexMap = { M: 'Masculin', F: 'Féminin', A: 'Autre' }
  doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5)
  doc.text('Sexe', 15, y)
  doc.setTextColor(20, 20, 20); doc.setFontSize(8.5)
  doc.text(sexMap[patient.sex] || '—', 55, y)
  doc.setTextColor(...GRAY); doc.setFontSize(7.5)
  doc.text('Groupe sanguin', W / 2 + 2, y)
  doc.setTextColor(...LBLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(9)
  doc.text(patient.blood_type || '—', W / 2 + 30, y)
  y += 5.5

  y = fieldRow(doc, y, 'Téléphone', patient.phone)
  y = fieldRow(doc, y, "Contact d'urgence", patient.emergency_contact)

  if (patient.allergies?.length) {
    doc.setTextColor(...GRAY); doc.setFontSize(7.5); doc.setFont('helvetica', 'normal')
    doc.text('Allergies', 15, y)
    let ax = 55
    patient.allergies.forEach(a => {
      const tw = doc.getTextWidth(a) + 6
      doc.setFillColor(255, 235, 235); doc.roundedRect(ax, y - 4, tw, 6, 2, 2, 'F')
      doc.setTextColor(180, 40, 40); doc.setFontSize(7.5); doc.setFont('helvetica', 'bold')
      doc.text(a, ax + 3, y); ax += tw + 3
    })
    y += 7
  }
  if (patient.history?.length) {
    doc.setTextColor(...GRAY); doc.setFontSize(7.5); doc.setFont('helvetica', 'normal')
    doc.text('Antécédents', 15, y)
    let ax = 55
    patient.history.forEach(a => {
      const tw = doc.getTextWidth(a) + 6
      doc.setFillColor(227, 242, 253); doc.roundedRect(ax, y - 4, tw, 6, 2, 2, 'F')
      doc.setTextColor(21, 101, 192); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5)
      doc.text(a, ax + 3, y); ax += tw + 3
    })
    y += 7
  }
  y += 2

  // Constantes
  if (patient.vitals_records?.length) {
    y = sectionBar(doc, y, '■  Dernières constantes vitales')
    const v = patient.vitals_records[0]
    const vitals = [
      { name: 'FC', val: v.fc, unit: 'bpm', key: 'fc' },
      { name: 'SpO2', val: v.spo2, unit: '%', key: 'spo2' },
      { name: 'Temp.', val: v.temp, unit: '°C', key: 'temp' },
      { name: 'FR', val: v.fr, unit: 'c/min', key: 'fr' },
      { name: 'Glyc.', val: v.glyc, unit: 'g/L', key: 'glyc' },
      { name: 'PA', val: v.pas && v.pad ? `${v.pas}/${v.pad}` : '—', unit: 'mmHg', key: 'pa' },
    ]
    const bw = (W - 24 - 10) / 6, bh = 18
    vitals.forEach((vt, i) => {
      const bx = 12 + i * (bw + 2)
      const st = vt.key === 'pa' ? 'ok' : evalVital(vt.key, vt.val)
      const bg = st === 'ok' ? [237, 250, 239] : st === 'warn' ? [255, 243, 224] : [255, 235, 235]
      const fc = st === 'ok' ? [46, 125, 50] : st === 'warn' ? [230, 81, 0] : [180, 40, 40]
      doc.setFillColor(...bg); doc.roundedRect(bx, y, bw, bh, 3, 3, 'F')
      doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5)
      doc.text(vt.name, bx + bw / 2, y + 5, { align: 'center' })
      doc.setTextColor(...fc); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
      doc.text(String(vt.val || '—'), bx + bw / 2, y + 12, { align: 'center' })
      doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6)
      doc.text(vt.unit, bx + bw / 2, y + 17, { align: 'center' })
    })
    y += bh + 5
    doc.setTextColor(...GRAY); doc.setFontSize(7); doc.setFont('helvetica', 'normal')
    doc.text(`Relevé du ${new Date(v.recorded_at).toLocaleString('fr-FR')}`, 15, y)
    y += 8
  }

  // Prescriptions
  if (patient.prescriptions?.length) {
    y = sectionBar(doc, y, '■  Ordonnances / Médicaments')
    patient.prescriptions.forEach(rx => {
      doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5)
      doc.text(rx.medication, 15, y)
      doc.setFont('helvetica', 'normal'); doc.setTextColor(...GRAY)
      doc.text(rx.dosage || '', 15 + doc.getTextWidth(rx.medication) + 4, y)
      y += 5
    })
    y += 3
  }

  // Notes
  if (patient.notes) {
    y = sectionBar(doc, y, '■  Notes cliniques')
    doc.setTextColor(40, 40, 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5)
    const lines = doc.splitTextToSize(patient.notes, W - 30)
    lines.slice(0, 5).forEach(l => { doc.text(l, 15, y); y += 5 })
    y += 3
  }

  // Signature
  const sigY = 297 - 52
  doc.setFillColor(...LGRAY)
  doc.setDrawColor(...BLUE)
  doc.setLineWidth(0.4)
  doc.roundedRect(12, sigY, W - 24, 36, 3, 3, 'FD')
  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(8)
  doc.text('VISA MÉDICAL', 16, sigY + 7)

  // Cursive signature
  doc.setDrawColor(...BLUE); doc.setLineWidth(1.6)
  // Simple signature strokes via lines
  const sx = 16, sy = sigY + 22
  doc.lines([[4, -8], [4, 8], [-2, 0]], sx, sy, [1, 1], 'S') // A
  doc.lines([[3, 0]], sx + 12, sy - 4, [1, 1], 'S') // dot
  doc.lines([[0, -10], [8, 0]], sx + 16, sy, [1, 1], 'S') // L
  doc.lines([[6, 4], [4, -8], [0, -4]], sx + 24, sy, [1, 1], 'S') // a
  doc.setLineWidth(0.4)
  doc.line(sx + 12, sigY + 26, sx + 45, sigY + 26)

  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5)
  doc.text(practitioner?.full_name || 'Dr. SAMS', 16, sigY + 29)
  doc.setTextColor(...LBLUE); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5)
  doc.text(`${practitioner?.specialty || 'Médecin'} — San Andreas Medical Service`, 16, sigY + 33)
  doc.setTextColor(...GRAY); doc.setFontSize(7)
  doc.text(`Document généré le ${new Date().toLocaleDateString('fr-FR')}`, 16, sigY + 37)

  // Confidential
  doc.setDrawColor(180, 40, 40); doc.setLineWidth(1.2)
  doc.roundedRect(W - 60, sigY + 8, 46, 20, 3, 3, 'S')
  doc.setTextColor(180, 40, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(9)
  doc.text('CONFIDENTIEL', W - 37, sigY + 17, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5)
  doc.text('Document médical — SAMS', W - 37, sigY + 23, { align: 'center' })

  footer(doc, 1)
  doc.save(`SAMS_${patient.last_name}_${patient.first_name}.pdf`)
}

export function exportIndicatorPDF(type, patient, practitioner, data) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const titles = {
    bloodTest: ['ANALYSE SANGUINE', 'Demande d\'analyse'],
    medCert: ['CERTIFICAT MÉDICAL', 'Document officiel'],
    sickLeave: ['ARRÊT DE TRAVAIL', 'Document officiel'],
    ePrescription: ['ORDONNANCE', 'Ordonnance numérique'],
  }
  const [t1, t2] = titles[type] || ['DOCUMENT', 'SAMS']
  header(doc, t1, t2)
  let y = 34

  doc.setFillColor(...LGRAY); doc.rect(12, y, 186, 8, 'F')
  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(8)
  doc.text(`Patient : ${patient.last_name?.toUpperCase()} ${patient.first_name}`, 15, y + 5.5)
  doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5)
  doc.text(new Date().toLocaleDateString('fr-FR'), W - 15, y + 5.5, { align: 'right' })
  y += 14

  y = sectionBar(doc, y, '■  Contenu du document')
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
  const lines = doc.splitTextToSize(data.content || '', W - 30)
  lines.forEach(l => { doc.text(l, 15, y); y += 5.5 })

  const sigY = 297 - 52
  doc.setFillColor(...LGRAY); doc.setDrawColor(...BLUE); doc.setLineWidth(0.4)
  doc.roundedRect(12, sigY, W - 24, 36, 3, 3, 'FD')
  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(8)
  doc.text('SIGNATURE DU PRATICIEN', 16, sigY + 7)
  doc.setLineWidth(0.4); doc.setDrawColor(...BLUE)
  doc.line(16, sigY + 26, 70, sigY + 26)
  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5)
  doc.text(practitioner?.full_name || 'Dr. SAMS', 16, sigY + 30)
  doc.setTextColor(...LBLUE); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5)
  doc.text(`${practitioner?.specialty || 'Médecin'} — SAMS`, 16, sigY + 34)

  footer(doc, 1)
  doc.save(`SAMS_${type}_${patient.last_name}.pdf`)
}
