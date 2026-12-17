import { NextResponse } from 'next/server'
import { requireAdmin } from '../../../../lib/auth/requireRole'
import { fetchAdminDataset, filterSubmissionRecords } from '../../../../lib/admin/submissionsData'

/** Escape a CSV cell and prevent Excel formula injection. */
function csvCell(value) {
  let str = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

function formatDeductionSummary(deductions = []) {
  if (!Array.isArray(deductions) || deductions.length === 0) return ''
  return deductions
    .map((d) => {
      const lost = d.points_lost ?? Math.round(((Number(d.max_points) || 0) - (Number(d.awarded_points) || 0)) * 10) / 10
      return `[${d.id}] -${lost} pts: ${d.reason || d.description || ''}`
    })
    .join(' | ')
}

export async function GET(request) {
  const { errorResponse } = await requireAdmin()
  if (errorResponse) return errorResponse

  const { searchParams } = new URL(request.url)
  const filters = {
    cohortId: searchParams.get('cohortId') || 'all',
    studentId: searchParams.get('studentId') || 'all',
    caseId: searchParams.get('caseId') || 'all',
    weekNumber: searchParams.get('weekNumber') || 'all',
    gradeFilter: searchParams.get('gradeFilter') || 'all',
    status: searchParams.get('status') || 'all',
    search: searchParams.get('search') || '',
    latestOnly: searchParams.get('latestOnly') === '1',
  }

  const dataset = await fetchAdminDataset()
  const rows = filterSubmissionRecords(dataset.records, filters)

  const headers = [
    'Cohort',
    'Student Name',
    'Student Email',
    'Week',
    'Case ID',
    'Patient',
    'Visit Day',
    'Attempt #',
    'Resubmission Status',
    'Status',
    'Total Grade (%)',
    'Grade Band',
    'Subjective Score (/20)',
    'Objective Score (/20)',
    'Assessment Score (/25)',
    'Plan Score (/30)',
    'Doc Quality Score (/5)',
    'Unsafe Flags Count',
    'Unsafe Flags Detail',
    'Rubric Deductions Count',
    'Rubric Deductions Summary',
    'Strengths Feedback',
    'Improvement Guidance',
    'Submitted At',
    'Graded At',
    'SOAP Subjective',
    'SOAP Objective',
    'SOAP Assessment',
    'SOAP Plan',
  ]

  const csvLines = [headers.map(csvCell).join(',')]

  for (const r of rows) {
    const unsafeDetail = (r.unsafe_flags || [])
      .map((f) => `${f.recommendation || ''}: ${f.explanation || ''}`)
      .join(' | ')

    const line = [
      r.cohort_name,
      r.student_name,
      r.student_email,
      `Week ${r.week_number}`,
      r.case_id,
      r.patient_name,
      r.day_label,
      r.attempt_number,
      r.resubmission_status,
      r.status,
      r.total_score !== null ? r.total_score : '',
      r.grade_band,
      r.subjective_score !== null ? r.subjective_score : '',
      r.objective_score !== null ? r.objective_score : '',
      r.assessment_score !== null ? r.assessment_score : '',
      r.plan_score !== null ? r.plan_score : '',
      r.doc_quality_score !== null ? r.doc_quality_score : '',
      (r.unsafe_flags || []).length,
      unsafeDetail,
      (r.itemized_deductions || []).length,
      formatDeductionSummary(r.itemized_deductions),
      r.strengths,
      r.improvement_guidance,
      r.submitted_at || '',
      r.graded_at || '',
      r.subjective,
      r.objective,
      r.assessment,
      r.plan,
    ]
    csvLines.push(line.map(csvCell).join(','))
  }

  const csv = '\uFEFF' + csvLines.join('\r\n')
  const dateStamp = new Date().toISOString().slice(0, 10)
  const cohortSlug = filters.cohortId !== 'all' ? `_${filters.cohortId.slice(0, 8)}` : '_all_cohorts'
  const filename = `vacs_grades_feedback${cohortSlug}_${dateStamp}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
