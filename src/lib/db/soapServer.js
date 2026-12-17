import { createAdminClient } from '../supabase/server'
import { getGradeBand, resolveCaseMeta } from '../caseCatalog'
import { buildRubricScoreBreakdown } from '../rubricScoring'

/**
 * Persist a graded SOAP submission attempt + grade + ai_job server-side using service role.
 * Saves full provenance: student, cohort, case, week, attempt, timestamp, note, grade, rubric, feedback.
 */
export async function persistGradedSoapAttempt({
  userId,
  caseId,
  weekNumber,
  patientName,
  visitDay,
  studentSoap,
  formattedResult,
  granularRubric,
  interviewId = null,
}) {
  const admin = await createAdminClient()
  const meta = resolveCaseMeta({ caseId, weekNumber, patientName, visitDay })
  const nowIso = new Date().toISOString()

  // Resolve week UUID
  const { data: weekRow } = await admin
    .from('weeks')
    .select('id, week_number, title')
    .eq('week_number', meta.weekNumber)
    .maybeSingle()

  if (!weekRow?.id) {
    throw new Error(`Week ${meta.weekNumber} record not found in weeks table`)
  }

  // Resolve latest cohort membership for student
  const { data: membership } = await admin
    .from('cohort_members')
    .select('cohort_id')
    .eq('user_id', userId)
    .order('enrolled_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const cohortId = membership?.cohort_id || null

  // Inspect existing attempts for this student + week + patient + day
  const { data: existingRows, error: existingErr } = await admin
    .from('soap_submissions')
    .select('id, attempt_number, status')
    .eq('user_id', userId)
    .eq('week_id', weekRow.id)
    .eq('patient_id', meta.patientId)
    .eq('visit_day', meta.visitDay)
    .order('attempt_number', { ascending: false })

  if (existingErr) {
    throw new Error(`Failed to query existing SOAP submissions: ${existingErr.message}`)
  }

  const latestExisting = existingRows?.[0] || null
  const band = getGradeBand(formattedResult.total_score)
  const hasUnsafe = (formattedResult.unsafe_flags || []).length > 0
  const finalStatus = formattedResult.total_score < 65 || hasUnsafe ? 'needs_support' : 'graded'

  const soapPayload = {
    user_id: userId,
    week_id: weekRow.id,
    week_number: meta.weekNumber,
    case_id: meta.caseId,
    cohort_id: cohortId,
    patient_id: meta.patientId,
    visit_day: meta.visitDay,
    interview_id: interviewId || null,
    subjective: studentSoap?.subjective || '',
    objective: studentSoap?.objective || '',
    assessment: studentSoap?.assessment || '',
    plan: studentSoap?.plan || '',
    plan_pharmacologic: studentSoap?.plan_pharmacologic || null,
    plan_non_pharmacologic: studentSoap?.plan_non_pharmacologic || null,
    plan_monitoring: studentSoap?.plan_monitoring || null,
    plan_followup: studentSoap?.plan_followup || null,
    plan_counseling: studentSoap?.plan_counseling || null,
    plan_referrals: studentSoap?.plan_referrals || null,
    status: finalStatus,
    is_latest: true,
    submitted_at: nowIso,
  }

  let submissionRow = null

  if (latestExisting && latestExisting.status === 'draft') {
    // Promote existing draft attempt to graded submission
    const { data, error } = await admin
      .from('soap_submissions')
      .update({
        ...soapPayload,
        attempt_number: latestExisting.attempt_number || 1,
        resubmission_status: (latestExisting.attempt_number || 1) > 1 ? 'resubmitted' : 'initial',
      })
      .eq('id', latestExisting.id)
      .select()
      .single()

    if (error) throw new Error(`Failed to update SOAP submission: ${error.message}`)
    submissionRow = data
  } else {
    const nextAttempt = latestExisting ? (Number(latestExisting.attempt_number) || 1) + 1 : 1
    if (latestExisting) {
      await admin
        .from('soap_submissions')
        .update({ is_latest: false })
        .eq('user_id', userId)
        .eq('week_id', weekRow.id)
        .eq('patient_id', meta.patientId)
        .eq('visit_day', meta.visitDay)
    }

    const { data, error } = await admin
      .from('soap_submissions')
      .insert({
        ...soapPayload,
        attempt_number: nextAttempt,
        resubmission_status: nextAttempt > 1 ? 'resubmitted' : 'initial',
      })
      .select()
      .single()

    if (error) throw new Error(`Failed to insert SOAP submission: ${error.message}`)
    submissionRow = data
  }

  const breakdown = buildRubricScoreBreakdown(granularRubric, formattedResult.itemized_deductions)

  const gradePayload = {
    soap_id: submissionRow.id,
    total_score: formattedResult.total_score,
    subjective_score: breakdown.sectionScores.subjective,
    objective_score: breakdown.sectionScores.objective,
    assessment_score: breakdown.sectionScores.assessment,
    plan_score: breakdown.sectionScores.plan,
    doc_quality_score: breakdown.sectionScores.doc_quality,
    missed_items: formattedResult.missed_items || [],
    unsafe_flags: formattedResult.unsafe_flags || [],
    strengths: formattedResult.strengths || '',
    improvement_guidance: formattedResult.improvement_guidance || '',
    gold_standard_comparison: formattedResult.gold_standard_comparison || null,
    rubric_scores: {
      rubric_key: meta.rubricKey,
      total_items: breakdown.rubricItemCount,
      deduction_count: breakdown.deductionCount,
      section_totals: breakdown.sectionTotals,
      section_scores: breakdown.sectionScores,
      itemized: breakdown.itemized,
    },
    grade_band: band.label,
    passing: Boolean(band.passing),
    rubric_key: meta.rubricKey,
    rubric_total_items: breakdown.rubricItemCount,
    feedback_json: formattedResult,
    graded_at: nowIso,
  }

  const { data: gradeRow, error: gradeErr } = await admin
    .from('soap_grades')
    .upsert(gradePayload, { onConflict: 'soap_id' })
    .select()
    .single()

  if (gradeErr) {
    throw new Error(`Failed to save SOAP grade: ${gradeErr.message}`)
  }

  // Record audit job entry
  await admin.from('ai_jobs').insert({
    job_type: 'soap_grading',
    user_id: userId,
    reference_id: submissionRow.id,
    input_snapshot: {
      case_id: meta.caseId,
      week_number: meta.weekNumber,
      patient_id: meta.patientId,
      visit_day: meta.visitDay,
      attempt_number: submissionRow.attempt_number,
      cohort_id: cohortId,
    },
    status: 'completed',
    output_snapshot: {
      total_score: formattedResult.total_score,
      grade_band: band.label,
      deductions: breakdown.deductionCount,
      unsafe_flags: (formattedResult.unsafe_flags || []).length,
    },
    completed_at: nowIso,
  })

  return {
    submission: submissionRow,
    grade: gradeRow,
    meta: {
      submission_id: submissionRow.id,
      grade_id: gradeRow.id,
      case_id: meta.caseId,
      cohort_id: cohortId,
      week_number: meta.weekNumber,
      attempt_number: submissionRow.attempt_number,
      status: submissionRow.status,
      resubmission_status: submissionRow.resubmission_status,
      submitted_at: submissionRow.submitted_at,
      graded_at: gradeRow.graded_at,
      grade_band: band.label,
    },
  }
}
