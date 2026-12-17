'use client'
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Search, Download, Filter, Eye, AlertTriangle, CheckCircle2,
  Clock, RotateCcw, ShieldAlert, FileText
} from 'lucide-react'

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

function StatusPill({ record }) {
  if (record.status === 'needs_support' || (record.unsafe_flags && record.unsafe_flags.length > 0)) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700">
        <AlertTriangle size={11} /> Needs Support
      </span>
    )
  }
  if (record.status === 'graded') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
        <CheckCircle2 size={11} /> Graded
      </span>
    )
  }
  if (record.status === 'draft') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <Clock size={11} /> Draft
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700">
      {record.status}
    </span>
  )
}

export function AdminSubmissionsClient({
  records = [],
  cohorts = [],
  students = [],
  caseCatalog = [],
  initialCohortId = 'all',
  initialStudentId = 'all',
}) {
  const [search, setSearch] = useState('')
  const [cohortId, setCohortId] = useState(initialCohortId)
  const [studentId, setStudentId] = useState(initialStudentId)
  const [caseId, setCaseId] = useState('all')
  const [weekNumber, setWeekNumber] = useState('all')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [status, setStatus] = useState('all')
  const [latestOnly, setLatestOnly] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return records.filter((r) => {
      if (latestOnly && !r.is_latest) return false
      if (cohortId !== 'all') {
        if (cohortId === 'unassigned') {
          if (r.cohort_ids?.length > 0) return false
        } else if (!r.cohort_ids?.includes(cohortId) && r.cohort_id !== cohortId) {
          return false
        }
      }
      if (studentId !== 'all' && r.user_id !== studentId) return false
      if (caseId !== 'all' && r.case_id !== caseId) return false
      if (weekNumber !== 'all' && String(r.week_number) !== weekNumber) return false

      if (gradeFilter !== 'all') {
        if (gradeFilter === 'ungraded' && r.total_score !== null) return false
        if (gradeFilter === 'strong' && !(r.total_score !== null && r.total_score >= 85)) return false
        if (gradeFilter === 'solid' && !(r.total_score !== null && r.total_score >= 65 && r.total_score < 85)) return false
        if (gradeFilter === 'developing' && !(r.total_score !== null && r.total_score >= 40 && r.total_score < 65)) return false
        if (gradeFilter === 'below_passing' && !(r.total_score !== null && r.total_score < 65)) return false
      }

      if (status !== 'all') {
        if (status === 'resubmitted') {
          if (r.resubmission_status !== 'resubmitted' && r.attempt_number <= 1) return false
        } else if (status === 'flagged') {
          if (!r.unsafe_flags || r.unsafe_flags.length === 0) return false
        } else if (r.status !== status) {
          return false
        }
      }

      if (q) {
        const hay = [
          r.student_name,
          r.student_email,
          r.cohort_name,
          r.case_title,
          r.patient_name,
          r.subjective,
          r.objective,
          r.assessment,
          r.plan,
          r.strengths,
          r.improvement_guidance,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [records, search, cohortId, studentId, caseId, weekNumber, gradeFilter, status, latestOnly])

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams()
    if (cohortId !== 'all') params.set('cohortId', cohortId)
    if (studentId !== 'all') params.set('studentId', studentId)
    if (caseId !== 'all') params.set('caseId', caseId)
    if (weekNumber !== 'all') params.set('weekNumber', weekNumber)
    if (gradeFilter !== 'all') params.set('gradeFilter', gradeFilter)
    if (status !== 'all') params.set('status', status)
    if (search.trim()) params.set('search', search.trim())
    if (latestOnly) params.set('latestOnly', '1')
    return `/api/admin/export?${params.toString()}`
  }, [cohortId, studentId, caseId, weekNumber, gradeFilter, status, search, latestOnly])

  const avgScore = useMemo(() => {
    const graded = filtered.filter((r) => typeof r.total_score === 'number')
    if (graded.length === 0) return null
    const sum = graded.reduce((acc, r) => acc + r.total_score, 0)
    return (sum / graded.length).toFixed(1)
  }, [filtered])

  function resetFilters() {
    setSearch('')
    setCohortId('all')
    setStudentId('all')
    setCaseId('all')
    setWeekNumber('all')
    setGradeFilter('all')
    setStatus('all')
    setLatestOnly(false)
  }

  return (
    <div className="space-y-6">
      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Matching Records</p>
          <p className="font-head text-2xl text-navy mt-1">{filtered.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Average Score</p>
          <p className="font-head text-2xl text-teal mt-1">{avgScore !== null ? `${avgScore}%` : '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Resubmissions</p>
          <p className="font-head text-2xl text-navy mt-1">
            {filtered.filter((r) => r.attempt_number > 1 || r.resubmission_status === 'resubmitted').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Needs Support</p>
          <p className="font-head text-2xl text-red-600 mt-1">
            {filtered.filter((r) => r.needs_support).length}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, email, patient, SOAP note text, or feedback..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[13px] outline-none focus:border-teal focus:ring-2 focus:ring-teal/20"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-[13px] text-slate-600 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={latestOnly}
                onChange={(e) => setLatestOnly(e.target.checked)}
                className="rounded border-slate-300 text-teal focus:ring-teal"
              />
              Latest attempt only
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[13px] font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              <Filter size={14} /> Reset
            </button>
            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-[13px] font-semibold text-white hover:bg-navydark transition"
            >
              <Download size={14} /> Export CSV
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select
            value={cohortId}
            onChange={(e) => setCohortId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Cohorts</option>
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>{c.cohort_name}</option>
            ))}
            <option value="unassigned">Unassigned</option>
          </select>

          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name || s.email}</option>
            ))}
          </select>

          <select
            value={weekNumber}
            onChange={(e) => setWeekNumber(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Weeks</option>
            {[1, 2, 3, 4, 5].map((w) => (
              <option key={w} value={String(w)}>Week {w}</option>
            ))}
          </select>

          <select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Cases (45)</option>
            {caseCatalog
              .filter((c) => weekNumber === 'all' || String(c.weekNumber) === weekNumber)
              .map((c) => (
                <option key={c.caseId} value={c.caseId}>{c.title}</option>
              ))}
          </select>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Grades</option>
            <option value="strong">Strong (85–100%)</option>
            <option value="solid">Solid (65–84%)</option>
            <option value="developing">Developing (40–64%)</option>
            <option value="below_passing">Below Passing (&lt;65%)</option>
            <option value="ungraded">Ungraded</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-teal"
          >
            <option value="all">All Statuses</option>
            <option value="graded">Graded</option>
            <option value="needs_support">Needs Support</option>
            <option value="resubmitted">Resubmitted</option>
            <option value="flagged">Has Unsafe Flag</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-14 text-center">
            <FileText size={36} className="mx-auto text-slate-300 mb-3" />
            <h3 className="font-semibold text-slate-700">No SOAP records match these filters</h3>
            <p className="text-[13px] text-slate-500 mt-1">
              Try clearing filters or wait for students to submit and grade SOAP notes.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Cohort</th>
                  <th className="px-4 py-3.5">Week / Case</th>
                  <th className="px-4 py-3.5">Attempt</th>
                  <th className="px-4 py-3.5">Grade</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5 text-right">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/students/${r.user_id}`} className="font-semibold text-navy hover:text-teal transition">
                        {r.student_name}
                      </Link>
                      <div className="text-[12px] text-slate-500">{r.student_email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {r.cohort_id ? (
                        <Link href={`/admin/cohorts/${r.cohort_id}`} className="hover:text-teal hover:underline">
                          {r.cohort_name}
                        </Link>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">{r.patient_name}</div>
                      <div className="text-[12px] text-slate-500">Week {r.week_number} · {r.day_label}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                        {r.attempt_number > 1 && <RotateCcw size={10} className="text-teal" />}
                        #{r.attempt_number} · {r.resubmission_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {r.total_score !== null ? (
                        <div>
                          <span className={`font-bold text-[14px] ${r.total_score >= 85 ? 'text-teal' : r.total_score >= 65 ? 'text-navy' : 'text-red-600'}`}>
                            {r.total_score}%
                          </span>
                          <span className="ml-1.5 text-[11px] text-slate-500">{r.grade_band}</span>
                          {r.unsafe_flags?.length > 0 && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-600">
                              <ShieldAlert size={11} /> {r.unsafe_flags.length}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill record={r} />
                    </td>
                    <td className="px-4 py-3.5 text-[12px] text-slate-500 whitespace-nowrap">
                      {formatDate(r.submitted_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/submissions/${r.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-navy hover:bg-navy hover:text-white transition"
                      >
                        <Eye size={13} /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
