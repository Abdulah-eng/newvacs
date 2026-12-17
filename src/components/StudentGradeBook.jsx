'use client'
import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, Award, BookOpen, Calendar, CheckCircle2, ChevronRight,
  Clock, Eye, FileText, GraduationCap, Lightbulb, ListChecks, RotateCcw,
  ShieldAlert, TrendingUp, X
} from 'lucide-react'
import { CASE_CATALOG, getGradeBand } from '../lib/caseCatalog'
import { loadCaseState } from '../lib/storage'

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function StudentGradeBook({ onBack, onOpenCase }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [weekFilter, setWeekFilter] = useState('all')
  const [viewMode, setViewMode] = useState('submissions') // 'submissions' | 'all_cases'
  const [selectedRecord, setSelectedRecord] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const res = await fetch('/api/student/gradebook')
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Failed to load grade book')
        if (active) setRecords(data.records || [])
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  // Merge DB records with any unsynced localStorage graded cases as fallback
  const mergedRecords = useMemo(() => {
    const dbCaseIds = new Set(records.map((r) => r.case_id))
    const extras = []
    for (const meta of CASE_CATALOG) {
      if (dbCaseIds.has(meta.caseId)) continue
      const local = loadCaseState(meta.caseId)
      if (local?.graded || (local?.soap && Object.values(local.soap).some((v) => String(v || '').trim()))) {
        const fb = local.soapFeedback || {}
        const score = typeof local.soapScore === 'number' ? local.soapScore : (fb.total_score ?? null)
        const band = score !== null ? getGradeBand(score) : { label: 'Draft', tone: 'slate' }
        extras.push({
          id: `local-${meta.caseId}`,
          case_id: meta.caseId,
          case_title: meta.title,
          week_number: meta.weekNumber,
          patient_name: meta.patientName,
          day_label: meta.dayLabel,
          attempt_number: local.soapMeta?.attempt_number || 1,
          resubmission_status: local.soapMeta?.resubmission_status || 'initial',
          status: local.graded ? (score !== null && score < 65 ? 'needs_support' : 'graded') : 'draft',
          total_score: score,
          grade_band: band.label,
          submitted_at: local.soapMeta?.submitted_at || null,
          graded_at: local.soapMeta?.graded_at || null,
          subjective: local.soap?.subjective || '',
          objective: local.soap?.objective || '',
          assessment: local.soap?.assessment || '',
          plan: local.soap?.plan || '',
          itemized_deductions: fb.itemized_deductions || [],
          missed_items: fb.missed_items || [],
          unsafe_flags: fb.unsafe_flags || [],
          strengths: fb.strengths || '',
          improvement_guidance: fb.improvement_guidance || '',
          gold_standard_comparison: fb.gold_standard_comparison || '',
          rubric_key: fb.rubric_key || meta.rubricKey,
          rubric_scores: null,
          isLocalOnly: true,
        })
      }
    }
    return [...records, ...extras]
  }, [records])

  const filteredRecords = useMemo(() => {
    if (weekFilter === 'all') return mergedRecords
    return mergedRecords.filter((r) => String(r.week_number) === weekFilter)
  }, [mergedRecords, weekFilter])

  const latestByCase = useMemo(() => {
    const map = new Map()
    for (const r of mergedRecords) {
      const existing = map.get(r.case_id)
      if (!existing || r.attempt_number > existing.attempt_number) {
        map.set(r.case_id, r)
      }
    }
    return map
  }, [mergedRecords])

  const gradedLatest = Array.from(latestByCase.values()).filter((r) => typeof r.total_score === 'number')
  const avgScore =
    gradedLatest.length > 0
      ? (gradedLatest.reduce((s, r) => s + r.total_score, 0) / gradedLatest.length).toFixed(1)
      : null
  const resubCount = mergedRecords.filter((r) => r.attempt_number > 1 || r.resubmission_status === 'resubmitted').length

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="text-white" style={{ background: 'linear-gradient(135deg,#13314f,#0d2138)' }}>
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[12px] text-teal-200 hover:text-white transition mb-1.5"
            >
              <ArrowLeft size={14} /> Back to Course Home
            </button>
            <h1 className="font-head text-2xl flex items-center gap-2">
              <GraduationCap size={24} className="text-teal-300" /> My SOAP Grade Book
            </h1>
            <p className="text-[12px] text-slate-300 mt-0.5">
              Review every submitted SOAP note, grade, rubric breakdown, AI feedback, and resubmission status.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('submissions')}
              className={`px-3.5 py-2 rounded-lg text-[12px] font-semibold transition ${
                viewMode === 'submissions' ? 'bg-teal text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              My Submissions ({mergedRecords.length})
            </button>
            <button
              onClick={() => setViewMode('all_cases')}
              className={`px-3.5 py-2 rounded-lg text-[12px] font-semibold transition ${
                viewMode === 'all_cases' ? 'bg-teal text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              All 45 Cases Status
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cases Graded</p>
            <p className="font-head text-2xl text-navy mt-1">{gradedLatest.length} / {CASE_CATALOG.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Average SOAP Score</p>
            <p className="font-head text-2xl text-teal mt-1">{avgScore !== null ? `${avgScore}%` : '—'}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Attempts</p>
            <p className="font-head text-2xl text-navy mt-1">{mergedRecords.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Resubmissions</p>
            <p className="font-head text-2xl text-navy mt-1">{resubCount}</p>
          </div>
        </div>

        {/* Week Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setWeekFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
              weekFilter === 'all' ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-200 hover:border-teal'
            }`}
          >
            All Weeks
          </button>
          {[1, 2, 3, 4, 5].map((w) => (
            <button
              key={w}
              onClick={() => setWeekFilter(String(w))}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
                weekFilter === String(w) ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-200 hover:border-teal'
              }`}
            >
              Week {w}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            Loading your grade book…
          </div>
        ) : viewMode === 'submissions' ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {filteredRecords.length === 0 ? (
              <div className="p-12 text-center">
                <BookOpen size={36} className="mx-auto text-slate-300 mb-3" />
                <p className="font-semibold text-slate-700">No SOAP submissions yet</p>
                <p className="text-[13px] text-slate-500 mt-1">
                  Complete a patient encounter and click Grade Against Model SOAP to see your record here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">Week / Case</th>
                      <th className="px-4 py-3.5">Grade &amp; Band</th>
                      <th className="px-4 py-3.5">Resubmission Status</th>
                      <th className="px-4 py-3.5">Submitted Date</th>
                      <th className="px-4 py-3.5">Feedback Summary</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {filteredRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-navy">{r.patient_name}</div>
                          <div className="text-[12px] text-slate-500">Week {r.week_number} · {r.day_label}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {r.total_score !== null ? (
                            <div>
                              <span className={`font-bold text-[15px] ${r.total_score >= 65 ? 'text-teal' : 'text-red-600'}`}>
                                {r.total_score}%
                              </span>
                              <span className="ml-1.5 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                                {r.grade_band}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Draft / Ungraded</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            r.attempt_number > 1 || r.resubmission_status === 'resubmitted'
                              ? 'bg-teal/10 text-teal'
                              : r.status === 'draft'
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-blue-50 text-blue-700'
                          }`}>
                            {r.attempt_number > 1 && <RotateCcw size={10} />}
                            Attempt #{r.attempt_number} · {r.status === 'draft' ? 'Draft' : r.resubmission_status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-[12px] text-slate-500 whitespace-nowrap">
                          {formatDate(r.submitted_at || r.graded_at)}
                        </td>
                        <td className="px-4 py-3.5 max-w-xs">
                          <p className="text-[12px] text-slate-600 line-clamp-2">
                            {r.improvement_guidance || r.strengths || 'Open record to view details.'}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                          <button
                            onClick={() => setSelectedRecord(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-navy hover:bg-navy hover:text-white transition"
                          >
                            <Eye size={13} /> Details
                          </button>
                          {onOpenCase && (
                            <button
                              onClick={() => onOpenCase(`week${r.week_number}`, r.case_id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-teal/90 transition"
                            >
                              <RotateCcw size={12} /> {r.status === 'draft' ? 'Continue' : 'Resubmit'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Case</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Latest Grade</th>
                    <th className="px-4 py-3.5">Resubmission</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {CASE_CATALOG.filter((c) => weekFilter === 'all' || String(c.weekNumber) === weekFilter).map((c) => {
                    const rec = latestByCase.get(c.caseId)
                    return (
                      <tr key={c.caseId} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-navy">{c.title}</div>
                          <div className="text-[12px] text-slate-500">{c.tag}</div>
                        </td>
                        <td className="px-4 py-3">
                          {rec?.total_score !== undefined && rec?.total_score !== null ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 size={11} /> Graded
                            </span>
                          ) : rec ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                              <Clock size={11} /> Draft
                            </span>
                          ) : (
                            <span className="text-[12px] text-slate-400">Not submitted</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-navy">
                          {rec?.total_score !== null && rec?.total_score !== undefined ? `${rec.total_score}%` : '—'}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-slate-600">
                          {rec ? `Attempt #${rec.attempt_number} (${rec.resubmission_status})` : '—'}
                        </td>
                        <td className="px-5 py-3 text-right space-x-2">
                          {rec && (
                            <button
                              onClick={() => setSelectedRecord(rec)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-[12px] font-semibold text-navy hover:bg-slate-100"
                            >
                              View
                            </button>
                          )}
                          {onOpenCase && (
                            <button
                              onClick={() => onOpenCase(`week${c.weekNumber}`, c.caseId)}
                              className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1 text-[12px] font-semibold text-white hover:bg-navydark"
                            >
                              Open <ChevronRight size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Full Record Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-teal-300 font-semibold">
                  Week {selectedRecord.week_number} · Attempt #{selectedRecord.attempt_number} ({selectedRecord.resubmission_status})
                </p>
                <h2 className="font-head text-xl">{selectedRecord.case_title}</h2>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-white border-4 border-teal flex items-center justify-center font-head text-lg text-teal">
                    {selectedRecord.total_score !== null ? `${selectedRecord.total_score}%` : '—'}
                  </div>
                  <div>
                    <p className="font-head text-lg text-navy">{selectedRecord.grade_band}</p>
                    <p className="text-[12px] text-slate-500 flex items-center gap-1">
                      <Calendar size={12} /> Submitted {formatDate(selectedRecord.submitted_at)}
                    </p>
                  </div>
                </div>
                {onOpenCase && (
                  <button
                    onClick={() => {
                      const rec = selectedRecord
                      setSelectedRecord(null)
                      onOpenCase(`week${rec.week_number}`, rec.case_id)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-4 py-2 text-[13px] font-semibold text-white hover:bg-teal/90"
                  >
                    <RotateCcw size={14} /> Revise &amp; Resubmit
                  </button>
                )}
              </div>

              {selectedRecord.unsafe_flags?.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase text-red-700 mb-2">
                    <ShieldAlert size={14} /> Safety Watch-Outs
                  </p>
                  <ul className="space-y-1 text-[13px] text-red-800">
                    {selectedRecord.unsafe_flags.map((f, i) => (
                      <li key={i}><strong>{f.recommendation}:</strong> {f.explanation}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-teal mb-2">
                    <TrendingUp size={13} /> Strengths
                  </p>
                  <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {selectedRecord.strengths || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-600 mb-2">
                    <Lightbulb size={13} /> Improvement Guidance
                  </p>
                  <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {selectedRecord.improvement_guidance || '—'}
                  </p>
                </div>
              </div>

              {selectedRecord.itemized_deductions?.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase text-navy mb-3">
                    <ListChecks size={15} className="text-teal" /> Rubric Deductions ({selectedRecord.itemized_deductions.length})
                  </p>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedRecord.itemized_deductions.map((d, i) => {
                      const lost = Number(d.points_lost ?? ((Number(d.max_points) || 0) - (Number(d.awarded_points) || 0))).toFixed(1)
                      return (
                        <div key={i} className="flex items-start gap-2.5 text-[12px] border-b border-slate-100 pb-2">
                          <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">{d.id}</span>
                          <span className="font-semibold text-amber-700 shrink-0">-{lost} pts</span>
                          <span className="text-slate-700">{d.reason || d.description}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase text-navy">
                  <FileText size={15} className="text-teal" /> Submitted SOAP Note
                </p>
                {['subjective', 'objective', 'assessment', 'plan'].map((sec) => (
                  <div key={sec} className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-3.5 py-1.5 border-b border-slate-200 text-[12px] font-bold uppercase text-navy">
                      {sec}
                    </div>
                    <pre className="p-3.5 text-[12px] font-mono text-slate-800 whitespace-pre-wrap break-words">
                      {selectedRecord[sec] || '— Not documented —'}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
