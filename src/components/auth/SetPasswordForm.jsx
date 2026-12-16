'use client'
import React, { useState, useEffect, useRef } from 'react'
import { createClient } from '../../lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'

const ADMIN_ROLES = ['internal_admin', 'developer', 'school_admin', 'content_reviewer']

/**
 * Shared Set Password card used by /auth/set-password and /set-password.
 * Handles invite/recovery verification via ?token_hash&type, ?code (PKCE),
 * or existing/hash-based sessions so links pointing directly to set-password work.
 */
export function SetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const verifiedAttemptRef = useRef(false)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [verifying, setVerifying] = useState(true)
  const [sessionReady, setSessionReady] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) {
        setSessionReady(true)
        setVerifying(false)
      }
    })

    async function verifyLinkAndSession() {
      const tokenHash = searchParams.get('token_hash')
      const type = searchParams.get('type')
      const code = searchParams.get('code')
      const queryError = searchParams.get('error_description') || searchParams.get('error')

      const rawHash = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : ''
      const hashParams = new URLSearchParams(rawHash)
      const hashError = hashParams.get('error_description') || hashParams.get('error')
      const hasHashToken = Boolean(hashParams.get('access_token'))

      if (queryError || hashError) {
        if (!active) return
        setError(queryError || hashError)
        setVerifying(false)
        return
      }

      // Guard one-time token/code exchange against React StrictMode double-effect
      if ((tokenHash && type) || code) {
        if (verifiedAttemptRef.current) return
        verifiedAttemptRef.current = true

        if (tokenHash && type) {
          const { error: otpError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
          if (!active) return
          if (otpError) {
            setError(otpError.message || 'This invite or reset link is invalid or has expired.')
            setVerifying(false)
            return
          }
        } else if (code) {
          const { error: codeError } = await supabase.auth.exchangeCodeForSession(code)
          if (!active) return
          if (codeError) {
            setError(codeError.message || 'This link is invalid or has expired.')
            setVerifying(false)
            return
          }
        }

        // Remove consumed token/code from the URL so reloads reuse the session cookie cleanly
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', window.location.pathname)
        }
        setSessionReady(true)
        setVerifying(false)
        return
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!active) return

      if (session) {
        setSessionReady(true)
        setVerifying(false)
        return
      }

      if (!hasHashToken) {
        setError('Your link could not be verified or has expired. Please request a new invite or reset link.')
        setVerifying(false)
      }
    }

    verifyLinkAndSession()

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [searchParams])

  async function handleSetPassword(e) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    setDone(true)

    const { data: { user } } = await supabase.auth.getUser()
    let destination = '/app'
    if (user?.id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      if (profile && ADMIN_ROLES.includes(profile.role)) {
        destination = '/admin'
      }
    }

    setTimeout(() => {
      router.push(destination)
    }, 1500)
  }

  const strength = password.length === 0 ? 0 : password.length < 8 ? 1 : password.length < 12 ? 2 : 3
  const strengthLabel = ['', 'Too short', 'Good', 'Strong']
  const strengthColor = ['', 'bg-red-500', 'bg-amber-400', 'bg-teal']

  return (
    <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8 shadow-2xl">
      <h1 className="font-head text-2xl text-white text-center mb-1">Set your password</h1>
      <p className="text-center text-[13px] text-slate-300 mb-6">
        Welcome to VACS! Choose a strong password to secure your account.
      </p>

      {verifying && !sessionReady && !error && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2.5 mb-4">
          <AlertCircle size={15} className="text-amber-400 shrink-0" />
          <p className="text-[13px] text-amber-300">Verifying your link… please wait.</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2.5 mb-4 space-y-1.5">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="text-red-400 shrink-0" />
            <p className="text-[13px] text-red-300">{error}</p>
          </div>
          {!sessionReady && (
            <p className="text-[12px] text-slate-300 pl-6">
              You can request a fresh link on{' '}
              <Link href="/forgot-password" className="text-teal underline hover:text-teal/80">
                Forgot password
              </Link>{' '}
              or ask your administrator for a new invite.
            </p>
          )}
        </div>
      )}

      {done ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircle2 size={48} className="text-teal" />
          <p className="text-white font-semibold">Password set successfully!</p>
          <p className="text-[13px] text-slate-400">Redirecting you to your dashboard…</p>
        </div>
      ) : (
        <form onSubmit={handleSetPassword} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-slate-300 mb-1.5">New Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="set-password"
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-white/10 border border-white/15 text-white placeholder-slate-400 text-[13px] outline-none focus:border-teal focus:ring-2 focus:ring-teal/30 transition"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {password.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${strengthColor[strength]}`}
                    style={{ width: `${(strength / 3) * 100}%` }}
                  />
                </div>
                <span className={`text-[11px] font-semibold ${strength === 3 ? 'text-teal' : strength === 2 ? 'text-amber-400' : 'text-red-400'}`}>
                  {strengthLabel[strength]}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-300 mb-1.5">Confirm Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="confirm-password"
                type={showPw ? 'text' : 'password'}
                required
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-white/10 border border-white/15 text-white placeholder-slate-400 text-[13px] outline-none focus:border-teal focus:ring-2 focus:ring-teal/30 transition"
              />
            </div>
            {confirm.length > 0 && password !== confirm && (
              <p className="text-[11px] text-red-400 mt-1">Passwords do not match</p>
            )}
          </div>

          <button
            id="set-password-submit"
            type="submit"
            disabled={loading || !sessionReady}
            className="group w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-6 py-3 font-semibold text-white shadow-lg shadow-teal/30 hover:bg-teal/90 disabled:opacity-60 disabled:cursor-not-allowed transition mt-2"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Setting password…
              </span>
            ) : (
              <>Set Password & Continue <ArrowRight size={16} className="group-hover:translate-x-0.5 transition" /></>
            )}
          </button>
        </form>
      )}
    </div>
  )
}
