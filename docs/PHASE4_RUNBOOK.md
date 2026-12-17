# VACS Phase 4 Operational Documentation, Backup & Recovery Runbook

**Owner:** Premier Pharma Mentors  
**Application:** VACS (Virtual Ambulatory Care Simulator)  
**Production Domain:** `https://www.vacsimulator.com`  
**Supabase Project Ref:** `thwilffcjuzvsaegkqex`

---

## 1. Architecture & Data Flow Overview

### Database Schema (`supabase_schema.sql` + `supabase_phase4_migration.sql`)
- **`profiles`**: User accounts (`student`, `school_admin`, `content_reviewer`, `internal_admin`, `developer`).
- **`cohorts` & `cohort_members`**: Student cohort assignments and start/end dates.
- **`weeks`**: 5 curriculum weeks (`week_number` 1–5) plus publish status.
- **`cases`**: Canonical reference table of all 45 longitudinal clinic cases (`week_number`, `patient_key`, `patient_id`, `patient_name`, `visit_day`, `rubric_key`, `title`).
- **`soap_submissions`**: Stores each attempt (`attempt_number`, `resubmission_status` = `initial | resubmitted`, `status` = `draft | submitted | graded | needs_support`, `is_latest`, `cohort_id`, `case_id`, `week_number`, `submitted_at`, and `subjective | objective | assessment | plan`). Uniquely keyed by `(user_id, week_id, patient_id, visit_day, attempt_number)`.
- **`soap_grades`**: 1:1 with `soap_submissions` via `soap_id`. Stores `total_score`, section breakdown (`subjective_score`, `objective_score`, `assessment_score`, `plan_score`, `doc_quality_score`), `rubric_scores` (JSONB itemized rubric checks), `missed_items`, `unsafe_flags`, `strengths`, `improvement_guidance`, `grade_band`, `passing`, `rubric_key`, `feedback_json`, and `graded_at`.
- **`score_overrides`**: Immutable audit trail of any manual admin score adjustment (`original_score`, `override_score`, `reason`, `admin_id`, `created_at`).
- **`ai_jobs`**: Server-side execution audit log for AI grading requests.

### Submission, Grading, and Sync Flow
1. **Draft Auto-Save (`src/lib/storage-sync.js` → `src/lib/db/soap.js`)**: While ungraded, student edits save to `localStorage` and sync as `status = 'draft'` in `soap_submissions`. Graded attempts are never overwritten by background auto-save.
2. **Grading & Submission (`src/components/SOAPNoteTab.jsx` → `POST /api/ai/grade-soap`)**:
   - Authenticates user session via cookies (`supabase.auth.getUser()`).
   - Evaluates the note against the exact `Week{1..5}_Patient_{A|B|C}_{Day}` rubric in `src/data/granular_rubrics.json`.
   - Atomically persists the attempt (`soap_submissions`), grade + rubric breakdown (`soap_grades`), and `ai_jobs` row server-side using the service role (`src/lib/db/soapServer.js`).
   - Clicking **Revise & Resubmit** creates a new `attempt_number` row (`resubmission_status = 'resubmitted'`), keeping all prior graded attempts intact.

---

## 2. Permissions & Row-Level Security (RLS)

Enforced in both Postgres RLS (`supabase_phase4_migration.sql`) and Next.js middleware/API routes:
- **Students (`student`)**:
  - Can `SELECT` / `INSERT` / `UPDATE` **only** their own `soap_submissions` (`user_id = auth.uid()`).
  - Can `SELECT` **only** their own `soap_grades` (cannot insert/update/delete grades directly).
  - Access their own records in **My Grade Book** (`GET /api/student/gradebook`).
  - Blocked from `/admin/*` and `/api/admin/*` routes (`middleware.js`, `AdminLayout`, `requireAdmin()`).
- **Admins (`internal_admin`, `developer`, `school_admin`)**:
  - Can view all students, cohorts, submissions, grades, rubric scores, and feedback in `/admin/submissions`, `/admin/submissions/[id]`, `/admin/cohorts/[id]`, `/admin/students/[id]`, and export via `/api/admin/export`.
  - Only `internal_admin` and `developer` can modify cohorts, invite/remove students, or submit `POST /api/admin/score-override`.

---

## 3. Admin & Student Feature Guide

- **Admin SOAP Repository (`/admin/submissions`)**: Search by student/email/patient/SOAP text/feedback; filter by Cohort, Student, Week, Case, Grade Band, Status (`graded`, `needs_support`, `resubmitted`, `flagged`, `draft`), or Latest Attempt Only; export filtered rows to CSV.
- **Admin Record View (`/admin/submissions/[id]`)**: Displays full S/O/A/P text, overall & section scores, itemized rubric deductions, strengths, improvement guidance, unsafe flags, attempt history switcher, and admin score override box.
- **Cohort Dashboard (`/admin/cohorts/[id]`)**: Displays cohort average SOAP grade, Week 1–5 score/completion trends, missing submissions per student, students needing support (`< 75%` avg, `< 65%` single grade, unsafe flags, or 0 graded), and one-click CSV export.
- **Spreadsheet Export (`GET /api/admin/export`)**: Outputs UTF-8 BOM `.csv` compatible with Excel and Google Sheets with formula-injection sanitization and full grade, rubric deduction, feedback, and SOAP columns.
- **Student Grade Book (`/app` → *My Grade Book*)**: Shows each student's submitted SOAP notes, grades, rubric deductions, AI feedback, timestamps, and resubmission status, plus **Revise & Resubmit** navigation directly back into any case.

---

## 4. Backup & Recovery Procedures

### A. Supabase Database Backups
1. **Verify Plan & Backups**: In Supabase Dashboard (`https://supabase.com/dashboard/project/thwilffcjuzvsaegkqex/database/backups`), verify Scheduled Daily Backups (and Point-in-Time Recovery / PITR if on Pro + PITR add-on).
2. **Manual Logical Snapshot (CLI / `pg_dump`)**:
   ```bash
   pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges -f "vacs_backup_$(date +%Y-%m-%d).dump"
   ```
3. **Recovery / Restore**:
   - **PITR / Scheduled Restore**: Use Supabase Dashboard → **Database → Backups → Restore** to restore to a pre-incident timestamp. Note PITR replaces the database state cleanly; communicate maintenance window first.
   - **Logical Dump Restore**:
     ```bash
     pg_restore --clean --if-exists --no-owner --no-privileges -d "$SUPABASE_DB_URL" vacs_backup_YYYY-MM-DD.dump
     ```
   - **Schema Re-initialization**: Apply `supabase_schema.sql` followed by `supabase_phase4_migration.sql` in the SQL Editor; both `cases` seed and Phase 4 alters are idempotent.

### B. Application & Environment Recovery (Vercel + GitHub)
1. **Source Code**: Held in GitHub repository. Roll back any faulty deploy via Vercel → **Deployments → Promote Previous Deployment** or `git revert`.
2. **Required Vercel Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` (`Config`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`Config`)
   - `NEXT_PUBLIC_APP_URL` (`Config`, `https://www.vacsimulator.com`)
   - `SUPABASE_SERVICE_ROLE_KEY` (`Secret`)
   - `ANTHROPIC_API_KEY` (`Secret`), `ANTHROPIC_MODEL` (`Config`)
   - `GROQ_API_KEY` (`Secret`)
   - `SIMLI_API_KEY` (`Secret`)
   - `NEXTAUTH_SECRET` (`Secret`)
3. **Email & DNS Recovery**:
   - DNS hosted in Cloudflare (`vacsimulator.com` / `www.vacsimulator.com` pointing to Vercel; Resend DKIM/SPF/DMARC TXT/MX records).
   - Supabase Custom SMTP configured via Resend (`smtp.resend.com:465`, sender `noreply@vacsimulator.com`).

---

## 5. Final Ownership Transfer Checklist (Premier Pharma Mentors — Checklist Item 11)

- [ ] **GitHub**: Transfer repository ownership or add Premier Pharma Mentors org/owner and remove temporary developer access after handoff verification.
- [ ] **Vercel**: Transfer `newvacs` project to Premier Pharma Mentors Vercel team; rotate `NEXTAUTH_SECRET` if needed.
- [ ] **Supabase**: Transfer Organization/Project (`thwilffcjuzvsaegkqex`) ownership in Supabase Organization Settings; verify backups enabled; rotate DB password & `SUPABASE_SERVICE_ROLE_KEY` post-handoff if required.
- [ ] **Cloudflare**: Confirm Premier Pharma Mentors holds Super Administrator access for `vacsimulator.com` and revoke temporary DNS invite if no longer needed.
- [ ] **Resend**: Confirm `vacsimulator.com` domain & `VACS` sending API key belong to Premier Pharma Mentors' Resend account.
- [ ] **AI Provider Keys**: Confirm billing/ownership on Premier Pharma Mentors accounts for **Anthropic** (`ANTHROPIC_API_KEY`), **Groq** (`GROQ_API_KEY`), and **Simli** (`SIMLI_API_KEY`), updating Vercel Secrets and redeploying after any key rotation.
