import { NextResponse } from 'next/server'
import { FULL_ADMIN_ROLES, requireAdmin } from '../../../../lib/auth/requireRole'
import { getGradeBand } from '../../../../lib/caseCatalog'

export async function POST(request) {
  const { user, adminClient, errorResponse } = await requireAdmin(FULL_ADMIN_ROLES)
  if (errorResponse) return errorResponse

  try {
    const { gradeId, submissionId, overrideScore, reason } = await request.json()
    const numericScore = Number(overrideScore)

    if (!gradeId || !submissionId || !Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
      return NextResponse.json({ error: 'Valid gradeId, submissionId, and score (0–100) are required.' }, { status: 400 })
    }

    const { data: existingGrade, error: gradeFetchErr } = await adminClient
      .from('soap_grades')
      .select('id, total_score')
      .eq('id', gradeId)
      .single()

    if (gradeFetchErr || !existingGrade) {
      return NextResponse.json({ error: 'SOAP grade record not found.' }, { status: 404 })
    }

    const band = getGradeBand(numericScore)

    await adminClient.from('score_overrides').insert({
      override_type: 'soap',
      reference_id: gradeId,
      admin_id: user.id,
      original_score: existingGrade.total_score,
      override_score: numericScore,
      reason: String(reason || '').trim() || 'Admin score adjustment',
    })

    const { error: updateGradeErr } = await adminClient
      .from('soap_grades')
      .update({
        total_score: numericScore,
        grade_band: band.label,
        passing: Boolean(band.passing),
      })
      .eq('id', gradeId)

    if (updateGradeErr) {
      return NextResponse.json({ error: updateGradeErr.message }, { status: 400 })
    }

    await adminClient
      .from('soap_submissions')
      .update({ status: numericScore < 65 ? 'needs_support' : 'graded' })
      .eq('id', submissionId)

    return NextResponse.json({ success: true, total_score: numericScore, grade_band: band.label })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to override score' }, { status: 500 })
  }
}
