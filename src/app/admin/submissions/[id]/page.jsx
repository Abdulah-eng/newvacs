import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft, User, Calendar, ShieldAlert, TrendingUp, Lightbulb,
  Circle, ListChecks, FileText, RotateCcw, GraduationCap, Download
} from 'lucide-react'
import { fetchSubmissionDetail } from '../../../../lib/admin/submissionsData'
import { FULL_ADMIN_ROLES, requireAdmin } from '../../../../lib/auth/requireRole'
import { ScoreOverrideBox } from '../../../../components/admin/ScoreOverrideBox'

export const metadata = {
  title: 'SOAP Submission Record | VACS Admin',
}

export const dynamic = 'force-dynamic'

function formatTs(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

export default async function AdminSubmissionDetailPage({ params }) {
  const { id } = await params
  const [{ profile }, detail] = await Promise.all([
    requireAdmin(),
    fetchSubmissionDetail(id),
  ])

  if (!detail) return notFound()

  const { record, attempts, overrides } = detail
  const canOverride = Boolean(profile && FULL_ADMIN_ROLES.includes(profile.role))
  const sectionOrder = [
    { key: 'subjective', label: 'Subjective', score: record.subjective_score, max: 20 },
    { key: 'objective', label: 'Objective', score: record.objective_score, max: 20 },
    { key: 'assessment', label: 'Assessment', score: record.assessment_score, max: 25 },
    { key: 'plan', label: 'Plan', score: record.plan_score, max: 30 },
  ]

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/submissions" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-teal transition">
            <ArrowLeft size={14} /> Back to SOAP Repository
          </Link>
          <Link href={`/admin/students/${record.user_id}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-teal transition">
            <User size={14} /> Student Profile
          </Link>
        </div>
        <a
          href={`/api/admin/export?studentId=${record.user_id}&caseId=${record.case_id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[12px] font-semibold text-navy hover:bg-slate-50 transition"
        >
          <Download size={14} /> Export Student Case CSV
        </a>
      </div>

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-navy/10 text-navy">
                Week {record.week_number} · {record.day_label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                Attempt #{record.attempt_number} · {record.resubmission_status}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                record.needs_support ? 'bg-red-100 text-red-700' :
                record.status === 'graded' ? 'bg-emerald-100 text-emerald-800' :
                'bg-slate-100 text-slate-600'
              }`}>
                {record.status}
              </span>
            </div>
            <h1 className="font-head text-2xl text-navy">{record.case_title}</h1>
            <p className="text-[14px] text-slate-600">
              <span className="font-semibold text-slate-800">{record.student_name}</span>
              {' · '}
              <span>{record.student_email}</span>
              {' · '}
              <span>Cohort: <strong>{record.cohort_name}</strong></span>
            </p>
            <div className="flex flex-wrap gap-4 text-[12px] text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1"><Calendar size={13} /> Submitted: {formatTs(record.submitted_at)}</span>
              <span className="inline-flex items-center gap-1"><GraduationCap size={13} /> Graded: {formatTs(record.graded_at)}</span>
              <span className="font-mono">Rubric: {record.rubric_key}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-slate-50 rounded-2xl border border-slate-200 px-5 py-4">
            <div className={`w-16 h-16 rounded-full bg-white border-4 flex items-center justify-center font-head text-xl ${
              record.total_score === null ? 'border-slate-300 text-slate-400' :
              record.total_score >= 65 ? 'border-teal text-teal' : 'border-red-500 text-red-600'
            }`}>
              {record.total_score !== null ? `${record.total_score}%` : '—'}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overall Grade</p>
              <p className="font-head text-lg text-navy">{record.grade_band}</p>
              <p className="text-[12px] text-slate-500">
                {record.itemized_deductions?.length || 0} deduction(s)
              </p>
            </div>
          </div>
        </div>

        {/* Attempt Switcher when multiple attempts exist */}
        {attempts.length > 1 && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <RotateCcw size={13} /> Attempt History:
            </span>
            {attempts.map((a) => (
              <Link
                key={a.id}
                href={`/admin/submissions/${a.id}`}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold border transition ${
                  a.id === record.id
                    ? 'bg-navy text-white border-navy'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal'
                }`}
              >
                Attempt #{a.attempt_number} ({a.total_score !== null ? `${a.total_score}%` : a.status})
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Override box */}
      <ScoreOverrideBox
        gradeId={record.grade_id}
        submissionId={record.id}
        currentScore={record.total_score}
        canEdit={canOverride}
      />

      {/* Section Rubric Breakdown */}
      {record.rubric_scores?.section_scores && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {sectionOrder.map((sec) => (
            <div key={sec.key} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{sec.label}</p>
              <p className="font-head text-xl text-navy mt-1">
                {sec.score ?? '—'} <span className="text-[12px] font-normal text-slate-400">/ {sec.max}</span>
              </p>
            </div>
          ))}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Doc Quality</p>
            <p className="font-head text-xl text-navy mt-1">
              {record.doc_quality_score ?? '—'} <span className="text-[12px] font-normal text-slate-400">/ 5</span>
            </p>
          </div>
        </div>
      )}

      {/* Unsafe Flags */}
      {record.unsafe_flags && record.unsafe_flags.length > 0 && (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-5">
          <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-red-700 mb-3">
            <ShieldAlert size={16} /> Unsafe Recommendations Flagged ({record.unsafe_flags.length})
          </h2>
          <ul className="space-y-2">
            {record.unsafe_flags.map((flag, i) => (
              <li key={i} className="text-[13px] text-red-900 bg-white/70 rounded-lg p-3 border border-red-100">
                <span className="font-semibold">{flag.recommendation}:</span> {flag.explanation}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Full Feedback & Itemized Rubric */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <h2 className="font-head text-xl text-navy">AI Feedback</h2>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal mb-2">
              <TrendingUp size={13} /> Strengths
            </p>
            <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
              {record.strengths || 'No strengths feedback recorded.'}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 mb-2">
              <Lightbulb size={13} /> Improvement Guidance
            </p>
            <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
              {record.improvement_guidance || 'No improvement guidance recorded.'}
            </p>
          </div>
          {record.gold_standard_comparison && record.gold_standard_comparison !== '—' && (
            <div className="pt-4 border-t border-slate-100">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-navy mb-2">
                <GraduationCap size={13} /> Gold Standard Comparison
              </p>
              <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
                {record.gold_standard_comparison}
              </p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="flex items-center gap-2 font-head text-xl text-navy">
              <ListChecks size={18} className="text-teal" /> Rubric Deductions
            </h2>
            <span className="text-[12px] text-slate-500">
              {record.itemized_deductions?.length || 0} item(s)
            </span>
          </div>

          {record.itemized_deductions && record.itemized_deductions.length > 0 ? (
            <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 pr-1">
              {record.itemized_deductions.map((d, idx) => {
                const maxPts = Number(d.max_points) || 0
                const awarded = Number(d.awarded_points) || 0
                const lost = Number(d.points_lost ?? (maxPts - awarded)).toFixed(1)
                return (
                  <div key={idx} className="py-2.5 flex items-start gap-3 text-[13px]">
                    <span className="font-mono font-bold text-[12px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                      {d.id}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800">{d.reason || d.description}</p>
                    </div>
                    <span className={`font-bold text-[12px] shrink-0 ${awarded === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                      -{lost} pts
                    </span>
                  </div>
                )
              })}
            </div>
          ) : record.missed_items && record.missed_items.length > 0 ? (
            <ul className="space-y-2">
              {record.missed_items.map((m, idx) => (
                <li key={idx} className="flex items-start gap-2 text-[13px] text-slate-700">
                  <Circle size={13} className="text-amber-500 mt-1 shrink-0" />
                  <span><strong>{m.item}:</strong> {m.clinical_importance}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-slate-500 italic">No rubric deductions recorded for this submission.</p>
          )}
        </div>
      </div>

      {/* Full SOAP Note */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h2 className="flex items-center gap-2 font-head text-xl text-navy">
          <FileText size={18} className="text-teal" /> Full Submitted SOAP Note
        </h2>
        <div className="grid gap-4">
          {sectionOrder.map((sec) => (
            <div key={sec.key} className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-head text-[15px] text-navy">{sec.label}</h3>
                {sec.score !== null && sec.score !== undefined && (
                  <span className="text-[12px] font-semibold text-teal">{sec.score} / {sec.max} pts</span>
                )}
              </div>
              <pre className="p-4 text-[13px] leading-relaxed font-mono text-slate-800 whitespace-pre-wrap break-words bg-white">
                {record[sec.key] || '— Not documented —'}
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Score Overrides Audit Log */}
      {overrides.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-head text-lg text-navy mb-3">Score Override Audit History</h3>
          <div className="space-y-2 text-[13px]">
            {overrides.map((ov) => (
              <div key={ov.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span>
                  Adjusted <strong>{ov.original_score}%</strong> → <strong className="text-teal">{ov.override_score}%</strong> — {ov.reason}
                </span>
                <span className="text-[12px] text-slate-400">{formatTs(ov.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
