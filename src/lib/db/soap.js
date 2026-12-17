/**
 * soap_submissions + soap_grades DB service (client-side draft & read helpers)
 */
import { createClient } from '../supabase/client'
import { resolveCaseMeta } from '../caseCatalog'

/** Save or update a draft SOAP submission without overwriting already-graded attempts. */
export async function saveSoapSubmission(
  weekId,
  patientId,
  visitDay,
  {
    caseId,
    weekNumber,
    subjective,
    objective,
    assessment,
    plan,
    planPharmacologic,
    planNonPharmacologic,
    planMonitoring,
    planFollowup,
    planCounseling,
    planReferrals,
    interviewId,
  }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const meta = resolveCaseMeta({ caseId, weekNumber, patientId, visitDay })

  const { data: membership } = await supabase
    .from('cohort_members')
    .select('cohort_id')
    .eq('user_id', user.id)
    .order('enrolled_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data: latest } = await supabase
    .from('soap_submissions')
    .select('id, attempt_number, status')
    .eq('user_id', user.id)
    .eq('week_id', weekId)
    .eq('patient_id', meta.patientId)
    .eq('visit_day', meta.visitDay)
    .order('attempt_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  const fields = {
    user_id: user.id,
    week_id: weekId,
    week_number: meta.weekNumber,
    case_id: meta.caseId,
    cohort_id: membership?.cohort_id || null,
    patient_id: meta.patientId,
    visit_day: meta.visitDay,
    interview_id: interviewId ?? null,
    subjective,
    objective,
    assessment,
    plan,
    plan_pharmacologic: planPharmacologic ?? null,
    plan_non_pharmacologic: planNonPharmacologic ?? null,
    plan_monitoring: planMonitoring ?? null,
    plan_followup: planFollowup ?? null,
    plan_counseling: planCounseling ?? null,
    plan_referrals: planReferrals ?? null,
  }

  // Only update in place when the latest row is still a draft
  if (latest && latest.status === 'draft') {
    const { data } = await supabase
      .from('soap_submissions')
      .update(fields)
      .eq('id', latest.id)
      .select()
      .single()
    return data
  }

  if (latest) {
    // Do not overwrite or orphan an existing graded submission on keystroke auto-save
    return latest
  }

  const { data } = await supabase
    .from('soap_submissions')
    .insert({
      ...fields,
      attempt_number: 1,
      status: 'draft',
      resubmission_status: 'initial',
      is_latest: true,
    })
    .select()
    .single()

  return data
}

/** Get the latest SOAP submission for a student/week/patient/day */
export async function getSoapSubmission(weekId, patientId, visitDay) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('soap_submissions')
    .select('*, soap_grades(*)')
    .eq('user_id', user.id)
    .eq('week_id', weekId)
    .eq('patient_id', patientId)
    .eq('visit_day', visitDay)
    .order('attempt_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  return data
}

/** Check if a patient/day SOAP is graded */
export async function isSoapGraded(weekId, patientId, visitDay) {
  const sub = await getSoapSubmission(weekId, patientId, visitDay)
  const grade = Array.isArray(sub?.soap_grades) ? sub.soap_grades[0] : sub?.soap_grades
  return Boolean(grade)
}
