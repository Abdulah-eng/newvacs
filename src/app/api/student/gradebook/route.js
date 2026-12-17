import { NextResponse } from 'next/server'
import { requireUser } from '../../../../lib/auth/requireRole'
import { normalizeSubmissionRecord } from '../../../../lib/admin/submissionsData'

export const dynamic = 'force-dynamic'

/**
 * GET /api/student/gradebook
 * Strictly scoped to auth.uid() — students only ever see their own SOAP submissions,
 * grades, rubric deductions, feedback, dates, and resubmission status.
 */
export async function GET() {
  const { user, profile, supabase, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  // Query using the caller's authenticated Supabase client (RLS enforced) scoped explicitly to user.id
  const [{ data: submissions, error }, { data: weeks }, { data: memberships }, { data: cohorts }] =
    await Promise.all([
      supabase
        .from('soap_submissions')
        .select('*, soap_grades(*)')
        .eq('user_id', user.id)
        .order('submitted_at', { ascending: false }),
      supabase.from('weeks').select('id, week_number, title'),
      supabase.from('cohort_members').select('cohort_id').eq('user_id', user.id),
      supabase.from('cohorts').select('id, cohort_name'),
    ])

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const profileMap = new Map([[user.id, profile || { id: user.id, email: user.email }]])
  const weekById = new Map((weeks || []).map((w) => [w.id, w]))
  const cohortsById = new Map((cohorts || []).map((c) => [c.id, c]))
  const membershipsByUser = new Map([[user.id, (memberships || []).map((m) => m.cohort_id)]])

  const records = (submissions || []).map((sub) =>
    normalizeSubmissionRecord(sub, { profileMap, cohortsById, membershipsByUser, weekById })
  )

  return NextResponse.json({ records })
}
