import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft, Users, TrendingUp, CheckCircle2, AlertTriangle,
  Download, ClipboardList, Calendar, FileWarning
} from 'lucide-react'
import { fetchAdminDataset } from '../../../../lib/admin/submissionsData'
import { CASE_CATALOG, WEEK_TITLES } from '../../../../lib/caseCatalog'

export const metadata = {
  title: 'Cohort Dashboard | VACS Admin',
}

export const dynamic = 'force-dynamic'

export default async function CohortDashboardPage({ params, searchParams }) {
  const { id: cohortId } = await params
  const sp = (await searchParams) || {}
  const selectedWeek = sp.week ? Number(sp.week) : null

  const dataset = await fetchAdminDataset()
  const cohort = dataset.cohorts.find((c) => c.id === cohortId)
  if (!cohort) return notFound()

  const enrolledIds = new Set(
    dataset.cohortMembers.filter((m) => m.cohort_id === cohortId).map((m) => m.user_id)
  )
  const cohortStudents = dataset.students.filter((s) => enrolledIds.has(s.id))

  // All submission records for this cohort's students (latest per student+case for grade/completion stats)
  const cohortRecordsAll = dataset.records.filter(
    (r) => enrolledIds.has(r.user_id) || r.cohort_id === cohortId
  )

  const latestByStudentCase = new Map()
  for (const r of cohortRecordsAll) {
    const key = `${r.user_id}::${r.case_id}`
    const existing = latestByStudentCase.get(key)
    if (!existing || r.attempt_number > existing.attempt_number) {
      latestByStudentCase.set(key, r)
    }
  }
  const latestRecords = Array.from(latestByStudentCase.values())
  const gradedLatest = latestRecords.filter((r) => typeof r.total_score === 'number')

  const overallAvg =
    gradedLatest.length > 0
      ? (gradedLatest.reduce((s, r) => s + r.total_score, 0) / gradedLatest.length).toFixed(1)
      : null

  const targetCases = selectedWeek
    ? CASE_CATALOG.filter((c) => c.weekNumber === selectedWeek)
    : CASE_CATALOG

  const totalExpected = cohortStudents.length * targetCases.length
  const completedCount = latestRecords.filter(
    (r) =>
      typeof r.total_score === 'number' &&
      (!selectedWeek || r.week_number === selectedWeek)
  ).length
  const completionPct = totalExpected > 0 ? Math.round((completedCount / totalExpected) * 100) : 0

  // Week-by-week trends (Weeks 1–5)
  const weekTrends = [1, 2, 3, 4, 5].map((wk) => {
    const wkCases = CASE_CATALOG.filter((c) => c.weekNumber === wk)
    const wkLatest = latestRecords.filter((r) => r.week_number === wk)
    const wkGraded = wkLatest.filter((r) => typeof r.total_score === 'number')
    const wkAvg =
      wkGraded.length > 0
        ? Number((wkGraded.reduce((s, r) => s + r.total_score, 0) / wkGraded.length).toFixed(1))
        : null
    const expected = cohortStudents.length * wkCases.length
    const wkCompletion = expected > 0 ? Math.round((wkGraded.length / expected) * 100) : 0
    const wkSupportCount = wkGraded.filter((r) => r.needs_support).length

    return {
      weekNumber: wk,
      title: WEEK_TITLES[wk],
      submittedCount: wkLatest.length,
      gradedCount: wkGraded.length,
      expectedCount: expected,
      avgScore: wkAvg,
      completionPct: wkCompletion,
      supportCount: wkSupportCount,
    }
  })

  // Per-student metrics: average grade, completion, missing submissions, support flags
  const studentSummaries = cohortStudents.map((stu) => {
    const stuRecords = latestRecords.filter((r) => r.user_id === stu.id)
    const stuGraded = stuRecords.filter((r) => typeof r.total_score === 'number')
    const stuAvg =
      stuGraded.length > 0
        ? Number((stuGraded.reduce((s, r) => s + r.total_score, 0) / stuGraded.length).toFixed(1))
        : null

    const submittedCaseSet = new Set(stuGraded.map((r) => r.case_id))
    const missingCases = targetCases.filter((c) => !submittedCaseSet.has(c.caseId))

    const lowScores = stuGraded.filter((r) => r.total_score < 65)
    const unsafeCount = stuRecords.reduce((acc, r) => acc + (r.unsafe_flags?.length || 0), 0)

    const supportReasons = []
    if (stuAvg !== null && stuAvg < 75) supportReasons.push(`Low avg (${stuAvg}%)`)
    if (lowScores.length > 0) supportReasons.push(`${lowScores.length} score(s) < 65%`)
    if (unsafeCount > 0) supportReasons.push(`${unsafeCount} unsafe flag(s)`)
    if (stuGraded.length === 0 && cohortStudents.length > 0) supportReasons.push('No graded SOAPs yet')

    return {
      student: stu,
      gradedCount: stuGraded.length,
      expectedCount: targetCases.length,
      completionPct: targetCases.length > 0 ? Math.round((stuGraded.length / targetCases.length) * 100) : 0,
      avgScore: stuAvg,
      missingCases,
      unsafeCount,
      supportReasons,
      needsSupport: supportReasons.length > 0 && (stuAvg !== null ? stuAvg < 75 || lowScores.length > 0 || unsafeCount > 0 : true),
      latestSubmission: stuRecords[0] || null,
    }
  })

  const studentsNeedingSupport = studentSummaries.filter((s) => s.needsSupport)

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link href="/admin/cohorts" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-teal transition mb-3">
            <ArrowLeft size={14} /> Back to Cohorts
          </Link>
          <h1 className="font-head text-3xl text-navy">{cohort.cohort_name} — Cohort Dashboard</h1>
          <p className="text-slate-500 mt-1 flex flex-wrap items-center gap-3 text-[13px]">
            <span className="inline-flex items-center gap-1"><Users size={14} /> {cohortStudents.length} enrolled student(s)</span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={14} />
              {cohort.start_date ? new Date(cohort.start_date).toLocaleDateString() : 'TBD'} – {cohort.end_date ? new Date(cohort.end_date).toLocaleDateString() : 'TBD'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/submissions?cohortId=${cohort.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-navy hover:bg-slate-50 transition"
          >
            <ClipboardList size={15} /> View Cohort SOAPs
          </Link>
          <a
            href={`/api/admin/export?cohortId=${cohort.id}${selectedWeek ? `&weekNumber=${selectedWeek}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-[13px] font-semibold text-white hover:bg-navydark transition"
          >
            <Download size={15} /> Export Grades &amp; Feedback CSV
          </a>
        </div>
      </div>

      {/* Week filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-semibold text-slate-500 mr-1">Scope:</span>
        <Link
          href={`/admin/cohorts/${cohort.id}`}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
            !selectedWeek ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-200 hover:border-teal'
          }`}
        >
          All Weeks (1–5)
        </Link>
        {[1, 2, 3, 4, 5].map((wk) => (
          <Link
            key={wk}
            href={`/admin/cohorts/${cohort.id}?week=${wk}`}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
              selectedWeek === wk ? 'bg-navy text-white border-navy' : 'bg-white text-slate-600 border-slate-200 hover:border-teal'
            }`}
          >
            Week {wk}
          </Link>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cohort Avg SOAP Grade</p>
          <p className="font-head text-3xl text-teal mt-1">{overallAvg !== null ? `${overallAvg}%` : '—'}</p>
          <p className="text-[12px] text-slate-500 mt-1">{gradedLatest.length} graded submission(s)</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {selectedWeek ? `Week ${selectedWeek} Completion` : 'Course Completion'}
          </p>
          <p className="font-head text-3xl text-navy mt-1">{completionPct}%</p>
          <p className="text-[12px] text-slate-500 mt-1">{completedCount} of {totalExpected} expected cases</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Missing Submissions</p>
          <p className="font-head text-3xl text-amber-600 mt-1">{Math.max(0, totalExpected - completedCount)}</p>
          <p className="text-[12px] text-slate-500 mt-1">Across {cohortStudents.length} student(s)</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Students Needing Support</p>
          <p className="font-head text-3xl text-red-600 mt-1">{studentsNeedingSupport.length}</p>
          <p className="text-[12px] text-slate-500 mt-1">Low grade, unsafe flag, or 0 graded</p>
        </div>
      </div>

      {/* Trends by Week */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="flex items-center gap-2 font-head text-xl text-navy mb-4">
          <TrendingUp size={18} className="text-teal" /> Trends by Week (Weeks 1–5)
        </h2>
        <div className="grid sm:grid-cols-5 gap-4">
          {weekTrends.map((wt) => (
            <div key={wt.weekNumber} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Week {wt.weekNumber}</p>
                <p className="text-[13px] font-semibold text-navy line-clamp-2 mt-0.5">{wt.title.replace(/^Week \d+ — /, '')}</p>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[12px] text-slate-500">Avg Grade</span>
                  <span className={`font-head text-lg ${wt.avgScore !== null ? 'text-teal' : 'text-slate-400'}`}>
                    {wt.avgScore !== null ? `${wt.avgScore}%` : '—'}
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Completion</span>
                    <span>{wt.gradedCount}/{wt.expectedCount} ({wt.completionPct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-teal" style={{ width: `${wt.completionPct}%` }} />
                  </div>
                </div>
                {wt.supportCount > 0 && (
                  <p className="text-[11px] font-semibold text-red-600">{wt.supportCount} needing support</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Students Needing Support */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="flex items-center gap-2 font-head text-xl text-navy mb-4">
          <AlertTriangle size={18} className="text-red-500" /> Students Needing Support
        </h2>
        {studentsNeedingSupport.length === 0 ? (
          <div className="flex items-center gap-2 text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <CheckCircle2 size={16} /> No students currently flagged for low scores or unsafe recommendations.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {studentsNeedingSupport.map(({ student, avgScore, gradedCount, supportReasons }) => (
              <div key={student.id} className="rounded-xl border border-red-200 bg-red-50/40 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-navy">{student.full_name || student.email}</p>
                  <p className="text-[12px] text-slate-500">{student.email} · {gradedCount} graded</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {supportReasons.map((reason, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[11px] font-semibold">
                        {reason}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1.5">
                  <p className="font-head text-xl text-red-600">{avgScore !== null ? `${avgScore}%` : '—'}</p>
                  <Link
                    href={`/admin/submissions?studentId=${student.id}&cohortId=${cohort.id}`}
                    className="inline-block text-[12px] font-semibold text-navy hover:text-teal underline"
                  >
                    Review SOAPs →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student Completion & Missing Submissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-head text-xl text-navy">
            <FileWarning size={18} className="text-amber-500" /> Student Completion &amp; Missing Submissions
          </h2>
          <span className="text-[12px] text-slate-500">
            Showing {targetCases.length} expected case(s) {selectedWeek ? `in Week ${selectedWeek}` : 'across Weeks 1–5'}
          </span>
        </div>

        {studentSummaries.length === 0 ? (
          <p className="p-8 text-center text-slate-500 text-[13px]">
            No students are currently assigned to this cohort. Assign students in Admin → Students.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Avg SOAP Grade</th>
                  <th className="px-4 py-3.5">Completion</th>
                  <th className="px-4 py-3.5">Missing Submissions</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {studentSummaries.map((row) => (
                  <tr key={row.student.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-navy">{row.student.full_name || 'Pending Invite'}</div>
                      <div className="text-[12px] text-slate-500">{row.student.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-bold ${
                        row.avgScore === null ? 'text-slate-400' :
                        row.avgScore >= 65 ? 'text-teal' : 'text-red-600'
                      }`}>
                        {row.avgScore !== null ? `${row.avgScore}%` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-teal" style={{ width: `${row.completionPct}%` }} />
                        </div>
                        <span className="text-[12px] text-slate-600">
                          {row.gradedCount}/{row.expectedCount} ({row.completionPct}%)
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 max-w-md">
                      {row.missingCases.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-700">
                          <CheckCircle2 size={13} /> All complete
                        </span>
                      ) : (
                        <div className="text-[12px] text-slate-600">
                          <span className="font-semibold text-amber-700">{row.missingCases.length} missing:</span>{' '}
                          {row.missingCases.slice(0, 3).map((m) => `${m.patientName} (W${m.weekNumber} ${m.dayLabel})`).join(', ')}
                          {row.missingCases.length > 3 ? ` +${row.missingCases.length - 3} more` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      <Link
                        href={`/admin/students/${row.student.id}`}
                        className="inline-block rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-navy hover:bg-slate-100 transition"
                      >
                        Progress
                      </Link>
                      <Link
                        href={`/admin/submissions?studentId=${row.student.id}`}
                        className="inline-block rounded-lg bg-navy px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-navydark transition"
                      >
                        SOAPs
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
