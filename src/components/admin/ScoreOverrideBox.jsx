'use client'
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3, CheckCircle2, AlertCircle } from 'lucide-react'

export function ScoreOverrideBox({ gradeId, submissionId, currentScore, canEdit = false }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [score, setScore] = useState(currentScore ?? '')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (!canEdit || !gradeId) return null

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const res = await fetch('/api/admin/score-override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeId,
          submissionId,
          overrideScore: Number(score),
          reason,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to override score')

      setMessage(`Updated score to ${data.total_score}% (${data.grade_band}).`)
      setOpen(false)
      setReason('')
      router.refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-navy">Admin Score Override</p>
          <p className="text-[12px] text-slate-500">All adjustments are logged to the audit trail.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          <Edit3 size={13} /> {open ? 'Cancel' : 'Adjust Score'}
        </button>
      </div>

      {message && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-teal">
          <CheckCircle2 size={14} /> {message}
        </p>
      )}

      {open && (
        <form onSubmit={handleSubmit} className="mt-3 pt-3 border-t border-slate-100 grid sm:grid-cols-3 gap-3">
          {error && (
            <div className="sm:col-span-3 flex items-center gap-1.5 text-[12px] text-red-600">
              <AlertCircle size={14} /> {error}
            </div>
          )}
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            required
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="New score (0–100)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-[13px] outline-none focus:border-teal"
          />
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for adjustment..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-[13px] outline-none focus:border-teal"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-navy px-4 py-2 text-[13px] font-semibold text-white hover:bg-navydark disabled:opacity-60 transition"
          >
            {saving ? 'Saving…' : 'Save Override'}
          </button>
        </form>
      )}
    </div>
  )
}
