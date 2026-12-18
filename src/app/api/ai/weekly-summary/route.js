import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '../../../../lib/supabase/server'
import { callJsonLlm } from '../../../../lib/ai/client'
import { buildWeeklySummaryPrompt } from '../../../../lib/ai/prompts'

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      studentName,
      weekNumber,
      weekTitle,
      diseaseStates,
      quizFirstScore,
      quizFinalScore,
      quizAttempts,
      soapScores,
      journalScore,
      hiddenInfoStats,
    } = body

    const admin = await createAdminClient()
    const { data: profile } = await admin
      .from('profiles')
      .select('full_name, email')
      .eq('id', user.id)
      .maybeSingle()

    const resolvedName =
      studentName && studentName !== 'Demo Student'
        ? studentName
        : profile?.full_name || user.email || 'Student'

    const systemPrompt = buildWeeklySummaryPrompt({
      studentName: resolvedName,
      weekNumber,
      weekTitle,
      diseaseStates,
      quizFirstScore,
      quizFinalScore,
      quizAttempts,
      soapScores,
      journalScore,
      hiddenInfoStats,
    })

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Generate the weekly performance summary.' },
    ]

    const result = await callJsonLlm(messages)

    // Persist weekly summary server-side using actual weekly_summaries columns
    if (weekNumber) {
      const { data: weekRow } = await admin
        .from('weeks')
        .select('id')
        .eq('week_number', Number(weekNumber))
        .maybeSingle()

      if (weekRow?.id) {
        await admin
          .from('weekly_summaries')
          .upsert(
            {
              user_id: user.id,
              week_id: weekRow.id,
              summary_text: result.summary_narrative || '',
              key_strengths: result.key_strengths || '',
              reasoning_gaps: result.clinical_reasoning_gaps || '',
              missed_monitoring: result.missed_monitoring_items || '',
              missed_counseling: result.missed_counseling_points || '',
              missed_hidden_info: result.missed_hidden_info || '',
              guideline_review_topics: result.guideline_review_topics || '',
              readiness_statement: result.readiness_statement || '',
              recommendations: result.recommendations || '',
              score_rollup: {
                quiz_first: quizFirstScore,
                quiz_final: quizFinalScore,
                quiz_attempts: quizAttempts,
                soap_scores: soapScores,
                journal_score: journalScore,
                hidden_info: hiddenInfoStats,
                overall: result.overall_weekly_score,
                ai_summary: result,
              },
              generated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,week_id' }
          )
      }
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Weekly summary AI error:', error)
    return NextResponse.json({ error: error.message || 'Failed to generate weekly summary' }, { status: 500 })
  }
}

export const maxDuration = 300
