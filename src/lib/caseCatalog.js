/**
 * Canonical catalog of all 45 longitudinal clinic cases across Weeks 1–5.
 * Safe for both browser components and Next.js server/API routes.
 */

export const WEEK_TITLES = {
  1: 'Week 1 — Hypertension + Type 2 Diabetes',
  2: 'Week 2 — Hyperlipidemia + Chronic Kidney Disease',
  3: 'Week 3 — Asthma + COPD',
  4: 'Week 4 — Heart Failure + Atrial Fibrillation + Anticoagulation',
  5: 'Week 5 — Depression + Anxiety + Tobacco Cessation',
}

export const DAY_META = {
  tue: { key: 'tue', label: 'Tuesday', encounterType: 'Initial Visit' },
  wed: { key: 'wed', label: 'Wednesday', encounterType: '3-Month Follow-up' },
  thu: { key: 'thu', label: 'Thursday', encounterType: '2nd Follow-up' },
}

const WEEK_PATIENTS = {
  1: [
    { key: 'A', id: 'maria', name: 'Maria Gonzalez', tag: 'HTN + T2DM', casePrefix: '' },
    { key: 'B', id: 'james', name: 'James Wilson', tag: 'T2DM + HTN', casePrefix: '' },
    { key: 'C', id: 'linda', name: 'Linda Martinez', tag: 'T2DM + CKD + prior MI', casePrefix: '' },
  ],
  2: [
    { key: 'A', id: 'michael', name: 'Michael Turner', tag: 'HTN + HLD + CKD G2A2', casePrefix: 'w2-' },
    { key: 'B', id: 'angela', name: 'Angela Rodriguez', tag: 'HLD + CKD G3a', casePrefix: 'w2-' },
    { key: 'C', id: 'david', name: 'David Chen', tag: 'T2DM + CKD G3bA3', casePrefix: 'w2-' },
  ],
  3: [
    { key: 'A', id: 'sarah_t', name: 'Sarah Thompson', tag: 'Moderate Persistent Asthma', casePrefix: 'w3-' },
    { key: 'B', id: 'bob_j', name: 'Robert "Bob" Jenkins', tag: 'COPD + HTN + HLD', casePrefix: 'w3-' },
    { key: 'C', id: 'maria_t', name: 'Maria Thompson', tag: 'Asthma-COPD Overlap (ACO)', casePrefix: 'w3-' },
  ],
  4: [
    { key: 'A', id: 'michael_t4', name: 'Michael Thompson', tag: 'HFrEF (new dx)', casePrefix: 'w4-' },
    { key: 'B', id: 'angela_b', name: 'Angela Brooks', tag: 'HFrEF + Persistent AFib', casePrefix: 'w4-' },
    { key: 'C', id: 'robert_j4', name: 'Robert Jenkins', tag: 'HFrEF + AFib + CKD + T2DM', casePrefix: 'w4-' },
  ],
  5: [
    { key: 'A', id: 'sarah_m', name: 'Sarah Mitchell', tag: 'MDD + GAD + Tobacco Use', casePrefix: 'w5-' },
    { key: 'B', id: 'jessica_r', name: 'Jessica Ramirez', tag: 'MDD + GAD + Nonadherence', casePrefix: 'w5-' },
    { key: 'C', id: 'david_c', name: 'David Carter', tag: 'Treatment-Resistant MDD + Severe GAD', casePrefix: 'w5-' },
  ],
}

export const CASE_CATALOG = Object.entries(WEEK_PATIENTS).flatMap(([weekStr, patients]) => {
  const weekNumber = Number(weekStr)
  return ['tue', 'wed', 'thu'].flatMap((visitDay) =>
    patients.map((p) => {
      const caseId = `${p.casePrefix}${p.id}-${visitDay}`
      const dayLabel = DAY_META[visitDay].label
      return {
        caseId,
        weekNumber,
        weekStr: `week${weekNumber}`,
        patientKey: p.key,
        patientId: p.id,
        patientName: p.name,
        tag: p.tag,
        visitDay,
        dayLabel,
        rubricKey: `Week${weekNumber}_Patient_${p.key}_${dayLabel}`,
        title: `Week ${weekNumber} · ${p.name} (${dayLabel})`,
      }
    })
  )
})

const BY_CASE_ID = Object.fromEntries(CASE_CATALOG.map((c) => [c.caseId, c]))

/** Normalize day input ('Tuesday' | 'tue') into 'tue' | 'wed' | 'thu'. */
export function normalizeVisitDay(day) {
  const raw = String(day || '').trim().toLowerCase()
  if (raw.startsWith('tue')) return 'tue'
  if (raw.startsWith('wed')) return 'wed'
  if (raw.startsWith('thu')) return 'thu'
  return raw
}

/** Infer week number ('1'..'5') from a localStorage caseId or quiz/journal key. */
export function getWeekNumberFromKey(key = '') {
  const s = String(key || '').toLowerCase()
  const prefixMatch = s.match(/^w([2-5])-/)
  if (prefixMatch) return Number(prefixMatch[1])
  const weekMatch = s.match(/week([1-5])/)
  if (weekMatch) return Number(weekMatch[1])
  return 1
}

/** Parse caseId into { weekNumber, patientId, visitDay } even when prefix differs. */
export function parseCaseId(caseId = '') {
  if (BY_CASE_ID[caseId]) return BY_CASE_ID[caseId]
  const s = String(caseId || '')
  const weekNumber = getWeekNumberFromKey(s)
  const stripped = s.replace(/^w[2-5]-/, '')
  const parts = stripped.split('-')
  const visitDay = normalizeVisitDay(parts.pop())
  const patientId = parts.join('-')
  return resolveCaseMeta({ weekNumber, patientId, visitDay, caseId })
}

/** Resolve full canonical case metadata from partial fields. */
export function resolveCaseMeta({ caseId, weekNumber, patientId, patientName, visitDay } = {}) {
  if (caseId && BY_CASE_ID[caseId]) return BY_CASE_ID[caseId]

  const normDay = normalizeVisitDay(visitDay)
  const wk = Number(weekNumber) || (caseId ? getWeekNumberFromKey(caseId) : 1)

  const match = CASE_CATALOG.find(
    (c) =>
      c.weekNumber === wk &&
      c.visitDay === normDay &&
      ((patientId && c.patientId === patientId) ||
        (patientName &&
          (c.patientName.toLowerCase() === String(patientName).toLowerCase() ||
            (c.patientName.includes('Bob') && String(patientName).includes('Robert')))))
  )
  if (match) return match

  // Fallback by patientName alone (useful when weekNumber matches)
  const nameMatch = CASE_CATALOG.find(
    (c) =>
      c.visitDay === normDay &&
      c.weekNumber === wk &&
      patientName &&
      c.patientName.toLowerCase().includes(String(patientName).toLowerCase().split(' ')[0])
  )
  if (nameMatch) return nameMatch

  const dayMeta = DAY_META[normDay] || { label: visitDay || 'Unknown' }
  return {
    caseId: caseId || `${wk > 1 ? `w${wk}-` : ''}${patientId || 'patient'}-${normDay}`,
    weekNumber: wk,
    weekStr: `week${wk}`,
    patientKey: 'A',
    patientId: patientId || 'unknown',
    patientName: patientName || patientId || 'Unknown Patient',
    tag: '',
    visitDay: normDay,
    dayLabel: dayMeta.label,
    rubricKey: `Week${wk}_Patient_A_${dayMeta.label}`,
    title: `Week ${wk} · ${patientName || patientId || 'Case'} (${dayMeta.label})`,
  }
}

export function getGradeBand(score) {
  const n = Number(score)
  if (!Number.isFinite(n)) return { label: 'Ungraded', tone: 'slate', passing: null }
  if (n >= 85) return { label: 'Strong', tone: 'teal', passing: true }
  if (n >= 65) return { label: 'Solid', tone: 'teal', passing: true }
  if (n >= 40) return { label: 'Developing', tone: 'amber', passing: false }
  return { label: 'Needs Support', tone: 'red', passing: false }
}
