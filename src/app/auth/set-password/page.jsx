import React, { Suspense } from 'react'
import { Activity } from 'lucide-react'
import { SetPasswordForm } from '../../../components/auth/SetPasswordForm'

export default function SetPasswordPage() {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg,#0d2138 0%,#13314f 50%,#0d2138 100%)' }}
    >
      <div className="w-full max-w-md fade-up">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-teal shadow-lg shadow-teal/30">
            <Activity size={22} className="text-white" />
          </span>
          <span className="font-head text-2xl text-white tracking-tight">VACS</span>
        </div>

        <Suspense fallback={<div className="text-white text-center">Loading…</div>}>
          <SetPasswordForm />
        </Suspense>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Educational simulation for pharmacy training. Not for clinical use.
        </p>
      </div>
    </div>
  )
}
