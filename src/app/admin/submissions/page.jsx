import React from 'react'
import { fetchAdminDataset } from '../../../lib/admin/submissionsData'
import { AdminSubmissionsClient } from '../../../components/admin/AdminSubmissionsClient'

export const metadata = {
  title: 'SOAP Repository | VACS Admin',
}

export const dynamic = 'force-dynamic'

export default async function AdminSubmissionsPage({ searchParams }) {
  const sp = (await searchParams) || {}
  const dataset = await fetchAdminDataset()

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="font-head text-3xl text-navy">SOAP Submissions Repository</h1>
        <p className="text-slate-500 mt-1">
          Search and filter all student SOAP notes, rubric scores, grades, and AI feedback across cohorts and weeks.
        </p>
      </div>

      <AdminSubmissionsClient
        records={dataset.records}
        cohorts={dataset.cohorts}
        students={dataset.students}
        caseCatalog={dataset.caseCatalog}
        initialCohortId={sp.cohortId || 'all'}
        initialStudentId={sp.studentId || 'all'}
      />
    </div>
  )
}
