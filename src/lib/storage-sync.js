import { createClient } from './supabase/client'
import { saveSoapSubmission } from './db/soap'
import { getOrCreateInterview, logHiddenInfo } from './db/interview'
import { startQuizAttempt, submitQuizAttempt } from './db/quiz'
import { saveJournalResponses, saveJournalGrade } from './db/journal'
import { saveWeeklySummary } from './db/summary'
import { getWeekNumberFromKey, parseCaseId } from './caseCatalog'

const weekUuidCache = {}

async function resolveWeekId(weekNumOrStr) {
  const num = typeof weekNumOrStr === 'number' ? weekNumOrStr : getWeekNumberFromKey(weekNumOrStr)
  const cacheKey = `week${num}`
  if (weekUuidCache[cacheKey]) return weekUuidCache[cacheKey]

  const supabase = createClient()
  const { data } = await supabase.from('weeks').select('id').eq('week_number', num).maybeSingle()
  if (data?.id) {
    weekUuidCache[cacheKey] = data.id
    return data.id
  }
  return null
}

// Fire and forget sync from localStorage to Supabase
export async function syncToSupabase(caseId, state) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // 0. Weekly Summary (schema uses score_rollup JSONB + summary_text)
    if (caseId.startsWith('summary-')) {
      const weekStr = caseId.split('-')[1] || 'week1'
      const dbWeekId = await resolveWeekId(weekStr)
      if (!dbWeekId) return
      if (state.overall_weekly_score !== undefined) {
        await saveWeeklySummary(dbWeekId, {
          summary_text: state.summary_narrative || '',
          key_strengths: state.key_strengths || '',
          reasoning_gaps: state.clinical_reasoning_gaps || '',
          missed_monitoring: state.missed_monitoring_items || '',
          missed_counseling: state.missed_counseling_points || '',
          missed_hidden_info: state.missed_hidden_info || '',
          guideline_review_topics: state.guideline_review_topics || '',
          readiness_statement: state.readiness_statement || '',
          recommendations: state.recommendations || '',
          score_rollup: {
            quiz_first: state._meta?.quizFirstScore || 0,
            quiz_final: state._meta?.quizFinalScore || 0,
            journal_score: state._meta?.journalScore ?? null,
            overall: state.overall_weekly_score,
            ai_summary: state,
          },
        })
      }
      return
    }

    // 1. Journal Club
    if (caseId.startsWith('journal-') || caseId.includes('-journal')) {
      const weekNum = getWeekNumberFromKey(caseId)
      const dbWeekId = await resolveWeekId(weekNum)
      if (!dbWeekId) return
      const submission = await saveJournalResponses(dbWeekId, {
        responses: state.responses || {},
        revealed_keys: state.revealed || {},
        self_ratings: state.ratings || {},
      })
      if (state.aiGrade && submission) {
        await saveJournalGrade(submission.id, {
          total_score: state.aiGrade.total_score || 0,
          feedback_json: state.aiGrade,
        })
      }
      return
    }

    // 2. Quiz
    if (caseId.includes('-quiz')) {
      const attempts = state.attempts || []
      if (attempts.length > 0) {
        const weekNum = getWeekNumberFromKey(caseId)
        const dbWeekId = await resolveWeekId(weekNum)
        if (!dbWeekId) return
        const lastAttempt = attempts[attempts.length - 1]
        const attempt = await startQuizAttempt(dbWeekId)
        if (attempt) {
          await submitQuizAttempt(attempt.id, {
            score: lastAttempt.score,
            passed: lastAttempt.passing ?? lastAttempt.passed ?? false,
          })
        }
      }
      return
    }

    // 3. Patient encounter (Weeks 1–5)
    const meta = parseCaseId(caseId)
    if (!meta?.patientId || !meta?.visitDay) return
    const dbWeekId = await resolveWeekId(meta.weekNumber)
    if (!dbWeekId) return

    // Interview transcript
    if (state.chat && state.chat.length > 0) {
      const interview = await getOrCreateInterview(dbWeekId, meta.patientId, meta.visitDay)
      if (interview) {
        await supabase
          .from('patient_interviews')
          .update({ transcript: state.chat })
          .eq('id', interview.id)
      }
    }

    // Hidden info
    if (state.discovered) {
      const interview = await getOrCreateInterview(dbWeekId, meta.patientId, meta.visitDay)
      if (interview) {
        for (const [field, discovered] of Object.entries(state.discovered)) {
          if (discovered) {
            await logHiddenInfo(interview.id, {
              hiddenInfoId: field,
              discovered: true,
            })
          }
        }
      }
    }

    // SOAP Draft save only (graded attempts + grades are persisted atomically by /api/ai/grade-soap)
    if (state.soap && !state.graded) {
      await saveSoapSubmission(dbWeekId, meta.patientId, meta.visitDay, {
        caseId: meta.caseId,
        weekNumber: meta.weekNumber,
        subjective: state.soap.subjective || '',
        objective: state.soap.objective || '',
        assessment: state.soap.assessment || '',
        plan: state.soap.plan || '',
      })
    }
  } catch (err) {
    console.error('Failed to sync to Supabase in background:', err)
  }
}

/** Hydrate a single week (kept for backward compatibility) */
export async function hydrateFromSupabase(weekStr = 'week1') {
  return hydrateAllWeeks()
}

/** Fetch all DB state across Weeks 1–5 and hydrate localStorage cleanly */
export async function hydrateAllWeeks() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [{ data: weeks }, { data: quizzes }, { data: interviews }, { data: soaps }, { data: journals }, { data: summaries }] =
      await Promise.all([
        supabase.from('weeks').select('id, week_number'),
        supabase.from('quiz_attempts').select('*').eq('user_id', user.id).order('attempt_number', { ascending: true }),
        supabase.from('patient_interviews').select('*, hidden_info_logs(*)').eq('user_id', user.id),
        supabase.from('soap_submissions').select('*, soap_grades(*)').eq('user_id', user.id).order('attempt_number', { ascending: false }),
        supabase.from('journal_club_submissions').select('*, journal_club_grades(*)').eq('user_id', user.id),
        supabase.from('weekly_summaries').select('*').eq('user_id', user.id),
      ])

    const weekNumByUuid = new Map()
    for (const w of weeks || []) {
      weekNumByUuid.set(w.id, w.week_number)
      weekUuidCache[`week${w.week_number}`] = w.id
    }

    // 1. Quizzes grouped by week
    const quizzesByWeek = new Map()
    for (const q of quizzes || []) {
      const wn = weekNumByUuid.get(q.week_id) || 1
      if (!quizzesByWeek.has(wn)) quizzesByWeek.set(wn, [])
      quizzesByWeek.get(wn).push(q)
    }
    for (const [wn, list] of quizzesByWeek.entries()) {
      const bestScore = Math.max(...list.map((q) => Number(q.score) || 0))
      localStorage.setItem(
        `vacs::week${wn}-quiz`,
        JSON.stringify({
          attempts: list.map((q) => ({ no: q.attempt_number, score: Number(q.score), passing: q.passed })),
          bestScore,
          firstScore: Number(list[0]?.score) || 0,
        })
      )
    }

    // 2. Patient interviews + SOAP submissions grouped by canonical caseId
    const cases = {}
    const storageKeyFor = (wn, patientId, visitDay, explicitCaseId) => {
      if (explicitCaseId) return explicitCaseId
      return wn === 1 ? `${patientId}-${visitDay}` : `w${wn}-${patientId}-${visitDay}`
    }

    for (const inv of interviews || []) {
      const wn = weekNumByUuid.get(inv.week_id) || 1
      const key = storageKeyFor(wn, inv.patient_id, inv.visit_day)
      if (!cases[key]) cases[key] = {}
      cases[key].chat = inv.transcript || []

      const discovered = {}
      for (const log of inv.hidden_info_logs || []) {
        if (log.discovered) discovered[log.hidden_info_id] = true
      }
      cases[key].discovered = discovered
    }

    // Keep latest attempt per case (soaps are ordered attempt_number DESC)
    const seenSoapKeys = new Set()
    for (const soap of soaps || []) {
      const wn = soap.week_number || weekNumByUuid.get(soap.week_id) || 1
      const key = storageKeyFor(wn, soap.patient_id, soap.visit_day, soap.case_id)
      if (seenSoapKeys.has(key)) continue
      seenSoapKeys.add(key)

      if (!cases[key]) cases[key] = {}
      cases[key].soap = {
        subjective: soap.subjective || '',
        objective: soap.objective || '',
        assessment: soap.assessment || '',
        plan: soap.plan || '',
      }

      const grade = Array.isArray(soap.soap_grades) ? soap.soap_grades[0] : soap.soap_grades
      if (grade) {
        cases[key].graded = true
        cases[key].soapScore = Number(grade.total_score)
        cases[key].soapFeedback = grade.feedback_json || {
          total_score: Number(grade.total_score),
          strengths: grade.strengths || '',
          improvement_guidance: grade.improvement_guidance || '',
          missed_items: grade.missed_items || [],
          unsafe_flags: grade.unsafe_flags || [],
        }
        cases[key].soapMeta = {
          submission_id: soap.id,
          attempt_number: soap.attempt_number || 1,
          status: soap.status,
          resubmission_status: soap.resubmission_status,
          submitted_at: soap.submitted_at,
          graded_at: grade.graded_at,
        }
      }
      cases[key].__progress = {
        ...(cases[key].__progress || {}),
        chart: true,
        soap: Boolean(grade),
      }
    }

    for (const [key, state] of Object.entries(cases)) {
      const existingRaw = localStorage.getItem(`vacs::${key}`)
      const existing = existingRaw ? JSON.parse(existingRaw) : {}
      localStorage.setItem(`vacs::${key}`, JSON.stringify({ ...existing, ...state }))
    }

    // 3. Journal Club
    const journalKeys = { 1: 'flow-journal', 2: 'week2-journal', 3: 'week3-journal', 4: 'week4-journal', 5: 'week5-journal' }
    for (const journal of journals || []) {
      const wn = weekNumByUuid.get(journal.week_id) || 1
      const jKey = journalKeys[wn] || `journal-week${wn}`
      const grade = Array.isArray(journal.journal_club_grades) ? journal.journal_club_grades[0] : journal.journal_club_grades
      const stateObj = {
        responses: journal.responses || {},
        revealed: journal.revealed_keys || {},
        ratings: journal.self_ratings || {},
      }
      if (grade?.feedback_json) stateObj.aiGrade = grade.feedback_json
      localStorage.setItem(`vacs::${jKey}`, JSON.stringify(stateObj))
    }

    // 4. Weekly Summaries
    for (const summary of summaries || []) {
      const wn = weekNumByUuid.get(summary.week_id) || 1
      const payload = summary.score_rollup?.ai_summary || summary.summary_json || null
      if (payload) {
        localStorage.setItem(`vacs::summary-week${wn}`, JSON.stringify(payload))
      }
    }
  } catch (err) {
    console.error('Failed to hydrate from Supabase:', err)
  }
}
