import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '../supabase/server'

export const ADMIN_ROLES = ['internal_admin', 'developer', 'school_admin']
export const FULL_ADMIN_ROLES = ['internal_admin', 'developer']

/**
 * Verify the caller is signed in and return { user, profile, supabase }.
 * Returns { errorResponse } when unauthenticated.
 */
export async function requireUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return { errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  const adminClient = await createAdminClient()
  const { data: profile } = await adminClient
    .from('profiles')
    .select('id, email, full_name, role, school_id, status')
    .eq('id', user.id)
    .single()

  return { user, profile, supabase, adminClient }
}

/**
 * Verify the caller is signed in AND holds an admin role.
 * Returns { errorResponse } on 401/403.
 */
export async function requireAdmin(allowedRoles = ADMIN_ROLES) {
  const ctx = await requireUser()
  if (ctx.errorResponse) return ctx

  if (!ctx.profile || !allowedRoles.includes(ctx.profile.role)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 }),
    }
  }

  return ctx
}
