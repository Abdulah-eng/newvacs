import { createAdminClient } from '../supabase/server'
import { CASE_CATALOG, WEEK_TITLES, getGradeBand, resolveCaseMeta } from '../caseCatalog'

function unwrapOne(rel) {
  if (!rel) return null
  return Array.isArray(rel) ? rel[0] || null : rel
}

/**
 * Normalize a raw DB soap_submissions + soap_grades row into a uniform record
 * used by the Admin Repository, Record View, Cohort Dashboard, and CSV Export.
 */
export function normalizeSubmissionRecord(sub, { profileMap, cohortsById, membershipsByUser, weekById } = {}) {
  const grade = unwrapOne(sub.soap_grades)
  const student = profileMap?.get(sub.user_id) || null
  const weekRow = weekById?.get(sub.week_id) || null
  const weekNumber = sub.week_number || weekRow?.week_number || 1

  const meta = resolveCaseMeta({
    caseId: sub.case_id,
    weekNumber,
    patientId: sub.patient_id,
    visitDay: sub.visit_day,
  })

  const userCohortIds = membershipsByUser?.get(sub.user_id) || []
  const primaryCohortId = sub.cohort_id || userCohortIds[0] || null
  const primaryCohort = primaryCohortId ? cohortsById?.get(primaryCohortId) : null
  const cohortNames = userCohortIds.map((cid) => cohortsById?.get(cid)?.cohort_name).filter(Boolean)

  const feedbackJson = grade?.feedback_json || {}
  const rawScore = grade?.total_score ?? feedbackJson?.total_score
  const totalScore = rawScore !== undefined && rawScore !== null ? Number(rawScore) : null
  const band = totalScore !== null ? getGradeBand(totalScore) : { label: 'Ungraded', tone: 'slate', passing: null }

  const unsafeFlags = grade?.unsafe_flags || feedbackJson?.unsafe_flags || []
  const missedItems = grade?.missed_items || feedbackJson?.missed_items || []
  const rubricScores = grade?.rubric_scores || null
  const itemizedDeductions =
    rubricScores?.itemized ||
    feedbackJson?.itemized_deductions ||
    []

  const derivedStatus =
    sub.status ||
    (grade ? (totalScore !== null && (totalScore < 65 || unsafeFlags.length > 0) ? 'needs_support' : 'graded') : 'draft')

  const attemptNumber = Number(sub.attempt_number) || 1
  const resubmissionStatus =
    sub.resubmission_status || (attemptNumber > 1 ? 'resubmitted' : 'initial')

  const needsSupport =
    derivedStatus === 'needs_support' ||
    (totalScore !== null && totalScore < 65) ||
    unsafeFlags.length > 0

  return {
    id: sub.id,
    user_id: sub.user_id,
    student_name: student?.full_name || student?.email || 'Unknown Student',
    student_email: student?.email || '',
    student_role: student?.role || 'student',
    cohort_id: primaryCohortId,
    cohort_name: primaryCohort?.cohort_name || cohortNames[0] || 'Unassigned',
    cohort_ids: userCohortIds.length > 0 ? userCohortIds : primaryCohortId ? [primaryCohortId] : [],
    cohort_names: cohortNames,
    week_id: sub.week_id,
    week_number: meta.weekNumber,
    week_title: weekRow?.title || WEEK_TITLES[meta.weekNumber] || `Week ${meta.weekNumber}`,
    case_id: meta.caseId,
    case_title: meta.title,
    patient_id: meta.patientId,
    patient_name: meta.patientName,
    visit_day: meta.visitDay,
    day_label: meta.dayLabel,
    rubric_key: grade?.rubric_key || rubricScores?.rubric_key || feedbackJson?.rubric_key || meta.rubricKey,
    attempt_number: attemptNumber,
    status: derivedStatus,
    resubmission_status: resubmissionStatus,
    is_latest: sub.is_latest !== false,
    submitted_at: sub.submitted_at,
    updated_at: sub.updated_at || sub.submitted_at,
    graded_at: grade?.graded_at || null,
    subjective: sub.subjective || '',
    objective: sub.objective || '',
    assessment: sub.assessment || '',
    plan: sub.plan || '',
    grade_id: grade?.id || null,
    total_score: totalScore,
    grade_band: grade?.grade_band || band.label,
    grade_tone: band.tone,
    passing: grade?.passing ?? band.passing,
    subjective_score: grade?.subjective_score ?? rubricScores?.section_scores?.subjective ?? null,
    objective_score: grade?.objective_score ?? rubricScores?.section_scores?.objective ?? null,
    assessment_score: grade?.assessment_score ?? rubricScores?.section_scores?.assessment ?? null,
    plan_score: grade?.plan_score ?? rubricScores?.section_scores?.plan ?? null,
    doc_quality_score: grade?.doc_quality_score ?? rubricScores?.section_scores?.doc_quality ?? null,
    rubric_scores: rubricScores,
    itemized_deductions: itemizedDeductions,
    missed_items: missedItems,
    unsafe_flags: unsafeFlags,
    strengths: grade?.strengths || feedbackJson?.strengths || '',
    improvement_guidance: grade?.improvement_guidance || feedbackJson?.improvement_guidance || '',
    gold_standard_comparison: grade?.gold_standard_comparison || feedbackJson?.gold_standard_comparison || '',
    feedback_json: feedbackJson,
    needs_support: needsSupport,
  }
}

/** Fetch all dataset lookups + normalized SOAP submission records for Admin portals. */
export async function fetchAdminDataset() {
  const admin = await createAdminClient()

  const [
    { data: profiles },
    { data: cohorts },
    { data: cohortMembers },
    { data: weeks },
    { data: submissions },
    { data: quizAttempts },
    { data: journalSubs },
  ] = await Promise.all([
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin.from('cohorts').select('*').order('created_at', { ascending: false }),
    admin.from('cohort_members').select('*'),
    admin.from('weeks').select('*').order('week_number', { ascending: true }),
    admin.from('soap_submissions').select('*, soap_grades(*)').order('submitted_at', { ascending: false }),
    admin.from('quiz_attempts').select('*').order('submitted_at', { ascending: false }),
    admin.from('journal_club_submissions').select('*, journal_club_grades(*)'),
  ])

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]))
  const cohortsById = new Map((cohorts || []).map((c) => [c.id, c]))
  const weekById = new Map((weeks || []).map((w) => [w.id, w]))

  const membershipsByUser = new Map()
  for (const m of cohortMembers || []) {
    if (!membershipsByUser.has(m.user_id)) membershipsByUser.set(m.user_id, [])
    membershipsByUser.get(m.user_id).push(m.cohort_id)
  }

  const records = (submissions || []).map((sub) =>
    normalizeSubmissionRecord(sub, { profileMap, cohortsById, membershipsByUser, weekById })
  )

  return {
    profiles: profiles || [],
    students: (profiles || []).filter((p) => p.role === 'student'),
    cohorts: cohorts || [],
    cohortMembers: cohortMembers || [],
    weeks: weeks || [],
    records,
    quizAttempts: quizAttempts || [],
    journalSubs: journalSubs || [],
    caseCatalog: CASE_CATALOG,
  }
}

/** Fetch a single SOAP record + all sibling attempts + score overrides for /admin/submissions/[id]. */
export async function fetchSubmissionDetail(submissionId) {
  const admin = await createAdminClient()

  const { data: sub, error } = await admin
    .from('soap_submissions')
    .select('*, soap_grades(*)')
    .eq('id', submissionId)
    .single()

  if (error || !sub) return null

  const [
    { data: profiles },
    { data: cohorts },
    { data: cohortMembers },
    { data: weeks },
    { data: siblingRows },
    { data: overrides },
  ] = await Promise.all([
    admin.from('profiles').select('*').eq('id', sub.user_id),
    admin.from('cohorts').select('*'),
    admin.from('cohort_members').select('*').eq('user_id', sub.user_id),
    admin.from('weeks').select('*'),
    admin
      .from('soap_submissions')
      .select('*, soap_grades(*)')
      .eq('user_id', sub.user_id)
      .eq('week_id', sub.week_id)
      .eq('patient_id', sub.patient_id)
      .eq('visit_day', sub.visit_day)
      .order('attempt_number', { ascending: true }),
    sub.soap_grades
      ? admin
          .from('score_overrides')
          .select('*')
          .eq('override_type', 'soap')
          .eq('reference_id', unwrapOne(sub.soap_grades)?.id || '')
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ])

  const lookups = {
    profileMap: new Map((profiles || []).map((p) => [p.id, p])),
    cohortsById: new Map((cohorts || []).map((c) => [c.id, c])),
    weekById: new Map((weeks || []).map((w) => [w.id, w])),
    membershipsByUser: new Map([[sub.user_id, (cohortMembers || []).map((m) => m.cohort_id)]]),
  }

  const record = normalizeSubmissionRecord(sub, lookups)
  const attempts = (siblingRows || []).map((row) => normalizeSubmissionRecord(row, lookups))

  return { record, attempts, overrides: overrides || [] }
}

/** Apply search + multi-faceted filters (cohort, student, case, week, grade, status). */
export function filterSubmissionRecords(records, filters = {}) {
  const q = String(filters.search || '').trim().toLowerCase()
  const cohortId = filters.cohortId || 'all'
  const studentId = filters.studentId || 'all'
  const caseId = filters.caseId || 'all'
  const weekNumber = filters.weekNumber ? String(filters.weekNumber) : 'all'
  const gradeFilter = filters.gradeFilter || 'all'
  const status = filters.status || 'all'
  const latestOnly = Boolean(filters.latestOnly)

  return (records || []).filter((r) => {
    if (latestOnly && !r.is_latest) return false
    if (cohortId !== 'all') {
      if (cohortId === 'unassigned') {
        if (r.cohort_ids.length > 0) return false
      } else if (!r.cohort_ids.includes(cohortId) && r.cohort_id !== cohortId) {
        return false
      }
    }
    if (studentId !== 'all' && r.user_id !== studentId) return false
    if (caseId !== 'all' && r.case_id !== caseId) return false
    if (weekNumber !== 'all' && String(r.week_number) !== weekNumber) return false

    if (gradeFilter !== 'all') {
      if (gradeFilter === 'ungraded' && r.total_score !== null) return false
      if (gradeFilter === 'strong' && !(r.total_score !== null && r.total_score >= 85)) return false
      if (gradeFilter === 'solid' && !(r.total_score !== null && r.total_score >= 65 && r.total_score < 85)) return false
      if (gradeFilter === 'developing' && !(r.total_score !== null && r.total_score >= 40 && r.total_score < 65)) return false
      if (gradeFilter === 'below_passing' && !(r.total_score !== null && r.total_score < 65)) return false
    }

    if (status !== 'all') {
      if (status === 'resubmitted') {
        if (r.resubmission_status !== 'resubmitted' && r.attempt_number <= 1) return false
      } else if (status === 'flagged') {
        if (!r.unsafe_flags || r.unsafe_flags.length === 0) return false
      } else if (r.status !== status) {
        return false
      }
    }

    if (q) {
      const hay = [
        r.student_name,
        r.student_email,
        r.cohort_name,
        r.case_title,
        r.patient_name,
        r.subjective,
        r.objective,
        r.assessment,
        r.plan,
        r.strengths,
        r.improvement_guidance,
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }

    return true
  })
}
