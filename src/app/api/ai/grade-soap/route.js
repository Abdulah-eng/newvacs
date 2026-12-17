import { NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase/server'
import { callJsonLlm } from '../../../../lib/ai/client'
import { buildSoapGradingPrompt } from '../../../../lib/ai/prompts'
import granularRubrics from '../../../../data/granular_rubrics.json'
import { persistGradedSoapAttempt } from '../../../../lib/db/soapServer'
import { resolveCaseMeta } from '../../../../lib/caseCatalog'

// Maximum rubric items to send in a single LLM call.
// At 70 items per chunk the JSON output stays well within the model's safe
// output limit while keeping the total number of parallel chunks low.
const RUBRIC_CHUNK_SIZE = 70


const NAME_TO_LETTER = {
  'Maria Gonzalez': 'A',
  'James Wilson': 'B',
  'Linda Martinez': 'C',
  'Michael Turner': 'A',
  'Angela Rodriguez': 'B',
  'David Chen': 'C',
  'Sarah Thompson': 'A',
  // Robert Jenkins is Patient B in Week 3.
  // Both name variants must map to 'B' — the quoted nickname variant
  // and the plain full name sent by the frontend (c.PATIENT.name).
  'Robert "Bob" Jenkins': 'B',
  'Robert Jenkins': 'B',
  'Maria Thompson': 'C',
  'Michael Thompson': 'A',
  'Angela Brooks': 'B',
  'Sarah Mitchell': 'A',
  'Jessica Ramirez': 'B',
  'David Carter': 'C',
}

function getPatientLetter(patientName, weekId) {
  const w = String(weekId || '')
  if (w === '4' && patientName && patientName.includes('Robert')) {
    return 'C'
  }
  return NAME_TO_LETTER[patientName] || 'A'
}

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      caseId,
      studentSoap,
      goldSoap,
      transcript,
      hiddenInfoLog,
      weekId,
      patientName,
      visitDay
    } = body

    const meta = resolveCaseMeta({ caseId, weekNumber: weekId, patientName, visitDay })
    const key = meta.rubricKey || `Week${meta.weekNumber}_Patient_${getPatientLetter(patientName, meta.weekNumber)}_${meta.dayLabel || visitDay}`
    const granularRubric = granularRubrics[key]

    if (!granularRubric) {
      throw new Error(`Granular rubric not found for key: ${key}`)
    }

    const systemPrompt = buildSoapGradingPrompt({
      studentSoap,
      hiddenInfoLog,
      granularRubric,
      patientName,
      visitDay
    })

    // For grading, we can just send the system prompt with the JSON structure requested
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Grade the provided SOAP note based on the rubric and source set.' }
    ]

    let result;
    try {
      if (granularRubric.length > RUBRIC_CHUNK_SIZE) {
        // Large rubric: grade in parallel chunks to avoid LLM output truncation
        // and to prevent sequential timeouts on very large rubrics (e.g. 352 items).
        result = await gradeInChunks(messages, granularRubric, studentSoap, hiddenInfoLog, patientName, visitDay)
      } else {
        result = await callJsonLlm(messages)
      }
    } catch (e) {
      console.error('Grading LLM JSON Error:', e)
      return NextResponse.json({ error: 'The AI grader failed to return a valid response (Unexpected end of JSON input). Please submit again.' }, { status: 500 })
    }

    let totalDeductions = 0
    const missedItems = []
    if (result.itemized_deductions && Array.isArray(result.itemized_deductions)) {
      result.itemized_deductions.forEach(deduction => {
        const maxPts = Number(deduction.max_points) || 0
        const awardedPts = Number(deduction.awarded_points) || 0
        const lost = Math.round((maxPts - awardedPts) * 10) / 10
        if (lost > 0) {
          totalDeductions += lost
          // Map to the frontend's expected missed_items format
          missedItems.push({
            item: `[${deduction.id}] -${lost.toFixed(1)} pts`,
            clinical_importance: deduction.reason
          })
        }
      })
    }
    
    const roundedDeductions = Math.round(totalDeductions * 10) / 10
    const totalScore = Math.max(0, Math.min(100, Math.round((100 - roundedDeductions) * 10) / 10))

    // Filter out any erroneous unsafe flags regarding safe guideline-concordant losartan titration (Audit V12)
    const sanitizedUnsafeFlags = (result.unsafe_flags || []).filter(flag => {
      const rec = (flag.recommendation || '').toLowerCase()
      const exp = (flag.explanation || '').toLowerCase()
      if ((rec.includes('losartan') || exp.includes('losartan')) && (rec.includes('100') || exp.includes('100') || rec.includes('titrat') || exp.includes('titrat'))) {
        return false
      }
      return true
    })

    const formattedResult = {
      total_score: parseFloat(totalScore.toFixed(1)),
      strengths: result.strengths || '',
      improvement_guidance: result.improvement_guidance || '',
      missed_items: missedItems,
      itemized_deductions: result.itemized_deductions || [],
      unsafe_flags: sanitizedUnsafeFlags,
      rubric_key: key,
    }

    let submissionMeta = null
    let persistWarning = null
    try {
      const persisted = await persistGradedSoapAttempt({
        userId: user.id,
        caseId: meta.caseId,
        weekNumber: meta.weekNumber,
        patientName,
        visitDay: meta.visitDay,
        studentSoap,
        formattedResult,
        granularRubric,
      })
      submissionMeta = persisted.meta
    } catch (persistErr) {
      console.error('Failed to persist graded SOAP submission to Supabase:', persistErr)
      persistWarning = persistErr.message
    }

    return NextResponse.json({
      ...formattedResult,
      submission_meta: submissionMeta,
      persist_warning: persistWarning,
    })
  } catch (error) {
    console.error('SOAP grading AI error:', error)
    return NextResponse.json({ error: error.message || 'Failed to grade SOAP note' }, { status: 500 })
  }
}


export const maxDuration = 300;

/**
 * For rubrics with more than RUBRIC_CHUNK_SIZE items, split into chunks
 * and grade ALL chunks in parallel (Promise.all), then merge the results.
 *
 * Why parallel?  Sequential grading of the largest rubrics (e.g. 352-item
 * Week3_Patient_C_Wednesday → 6 chunks) was taking ~9 minutes because each
 * LLM call waited for the previous one to finish.  Running all chunks at once
 * reduces wall-clock time to a single LLM round-trip (~60–90 s).
 */
async function gradeInChunks(originalMessages, fullRubric, studentSoap, hiddenInfoLog, patientName, visitDay) {
  const chunks = []
  for (let i = 0; i < fullRubric.length; i += RUBRIC_CHUNK_SIZE) {
    chunks.push(fullRubric.slice(i, i + RUBRIC_CHUNK_SIZE))
  }

  // Fire all chunk LLM calls simultaneously
  const chunkResults = await Promise.all(
    chunks.map((chunk, idx) => {
      const chunkPrompt = buildSoapGradingPrompt({
        studentSoap,
        hiddenInfoLog,
        granularRubric: chunk,
        patientName,
        visitDay,
        chunkInfo: `(Rubric chunk ${idx + 1} of ${chunks.length} — evaluate ONLY the ${chunk.length} items provided)`
      })

      const chunkMessages = [
        { role: 'system', content: chunkPrompt },
        { role: 'user', content: `Grade the SOAP note against rubric chunk ${idx + 1} of ${chunks.length}.` }
      ]

      return callJsonLlm(chunkMessages)
    })
  )

  // Merge results from all chunks
  const allDeductions = []
  const allStrengths = []
  const allGuidance = []
  const allUnsafeFlags = []

  for (const chunkResult of chunkResults) {
    if (chunkResult.itemized_deductions && Array.isArray(chunkResult.itemized_deductions)) {
      allDeductions.push(...chunkResult.itemized_deductions)
    }
    if (chunkResult.strengths) allStrengths.push(chunkResult.strengths)
    if (chunkResult.improvement_guidance) allGuidance.push(chunkResult.improvement_guidance)
    if (chunkResult.unsafe_flags && Array.isArray(chunkResult.unsafe_flags)) {
      allUnsafeFlags.push(...chunkResult.unsafe_flags)
    }
  }

  return {
    itemized_deductions: allDeductions,
    strengths: allStrengths.filter(Boolean).join(' '),
    improvement_guidance: allGuidance.filter(Boolean).join(' '),
    unsafe_flags: allUnsafeFlags
  }
}

