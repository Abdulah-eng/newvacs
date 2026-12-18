import React, { useState, useMemo, useCallback } from 'react'
import { loadCaseState, saveCaseState, resetCaseState } from '../lib/storage'
import { PROGRESS_AREAS } from '../data/cases'
import {
  LayoutDashboard, FileText, Activity, Pill, ShieldAlert, HeartPulse, FlaskConical,
  ListChecks, MessageSquare, Stethoscope, ClipboardList, HelpCircle, MessageCircle,
  FileSignature, Lock, RotateCcw, LogOut, ChevronLeft,
} from 'lucide-react'

import { SnapshotTab, ObjectiveTab, MedicationsTab, AllergiesTab, VitalsTab, LabsTab, ProblemListTab } from './ChartTabs'
import { SubjectiveTab } from './SubjectiveTab'
import { PatientInterviewTab } from './PatientInterviewTab'
import { AssessmentTab } from './AssessmentTab'
import { PlanTab } from './PlanTab'
import { GuidingQuestionsTab, CounselingTab } from './ExtraTabs'
import { SOAPNoteTab } from './SOAPNoteTab'
import { PreceptorView } from './PreceptorView'

const TABS = [
  { id: 'snapshot', label: 'Snapshot', icon: LayoutDashboard, group: 'Chart' },
  { id: 'subjective', label: 'Subjective', icon: FileText, group: 'Chart' },
  { id: 'objective', label: 'Objective', icon: Activity, group: 'Chart' },
  { id: 'medications', label: 'Medications', icon: Pill, group: 'Chart' },
  { id: 'allergies', label: 'Allergies', icon: ShieldAlert, group: 'Chart' },
  { id: 'vitals', label: 'Vitals', icon: HeartPulse, group: 'Chart' },
  { id: 'labs', label: 'Labs', icon: FlaskConical, group: 'Chart' },
  { id: 'problems', label: 'Problem List', icon: ListChecks, group: 'Chart' },
  { id: 'interview', label: 'Patient Interview', icon: MessageSquare, group: 'Workspace' },
  { id: 'assessment', label: 'Assessment', icon: Stethoscope, group: 'Workspace' },
  { id: 'plan', label: 'Plan', icon: ClipboardList, group: 'Workspace' },
  { id: 'guiding', label: 'Guiding Questions', icon: HelpCircle, group: 'Workspace' },
  { id: 'counseling', label: 'Counseling', icon: MessageCircle, group: 'Workspace' },
  { id: 'soap', label: 'SOAP Note', icon: FileSignature, group: 'Workspace' },
  { id: 'preceptor', label: 'Preceptor View', icon: Lock, group: 'Teaching' },
]

const EMPTY = {
  __progress: {}, interview: {}, discovered: {}, chat: [], assessment: {},
  confidence: {}, planSelections: {}, planFreetext: {}, soap: {}, preceptorUnlocked: false,
}

// Inner component — only rendered when caseData is guaranteed non-null
function SimulationShellInner({ caseData, onExit }) {
  const [state, setState] = useState(() => ({ ...EMPTY, ...loadCaseState(caseData.id) }))
  const [active, setActive] = useState('snapshot')

  // Apply a mutation, persist to localStorage, and update React state.
  const update = useCallback((mutate) => {
    setState(prev => {
      const next = mutate({ ...prev })
      saveCaseState(caseData.id, next)
      return next
    })
  }, [caseData.id])

  const markProgress = useCallback((area) => {
    setState(prev => {
      if (prev.__progress?.[area]) return prev
      const next = { ...prev, __progress: { ...prev.__progress, [area]: true } }
      saveCaseState(caseData.id, next)
      return next
    })
  }, [caseData.id])

  function openTab(id) {
    setActive(id)
    if (['snapshot', 'objective', 'medications', 'allergies', 'vitals', 'labs', 'problems', 'subjective'].includes(id)) {
      markProgress('chart')
    }
  }

  // ---- field handlers ----
  const setInterview = (key, val) => update(s => {
    markProgress('interview')
    return { ...s, interview: { ...s.interview, [key]: val }, __progress: { ...s.__progress, interview: true } }
  })

  const ask = (q, reply) => update(s => {
    const hasDiscovered = !!(reply.field || (reply.fields && reply.fields.length > 0))
    const chat = [...s.chat, { role: 'student', text: q }, { role: 'patient', text: reply.text, discovered: hasDiscovered }]
    const discovered = { ...s.discovered }
    if (reply.fields && Array.isArray(reply.fields)) {
      reply.fields.forEach(f => { discovered[f] = true })
    } else if (reply.field) {
      discovered[reply.field] = true
    }
    return { ...s, chat, discovered, __progress: { ...s.__progress, interview: true } }
  })

  const setAssessment = (key, val) => update(s => ({ ...s, assessment: { ...s.assessment, [key]: val }, __progress: { ...s.__progress, assessment: true } }))
  const setConfidence = (id, val) => update(s => ({ ...s, confidence: { ...s.confidence, [id]: val }, __progress: { ...s.__progress, assessment: true } }))
  const togglePlan = (key) => update(s => ({ ...s, planSelections: { ...s.planSelections, [key]: !s.planSelections[key] }, __progress: { ...s.__progress, plan: true } }))
  const setPlanText = (key, val) => update(s => ({ ...s, planFreetext: { ...s.planFreetext, [key]: val }, __progress: { ...s.__progress, plan: true } }))
  const setSoap = (key, val) => update(s => ({ ...s, soap: { ...s.soap, [key]: val }, __progress: { ...s.__progress, soap: true } }))
  const markGraded = (gradeResult) => update(s => {
    const isObj = gradeResult && typeof gradeResult === 'object'
    const score = isObj ? gradeResult.total_score : gradeResult
    return {
      ...s,
      graded: true,
      resubmitting: false,
      soapScore: typeof score === 'number' ? score : s.soapScore,
      soapFeedback: isObj ? gradeResult : s.soapFeedback,
      soapMeta: isObj && gradeResult.submission_meta ? gradeResult.submission_meta : s.soapMeta,
      __progress: { ...s.__progress, soap: true },
    }
  })
  const markCounseling = () => markProgress('counseling')
  const unlockPreceptor = () => update(s => ({ ...s, preceptorUnlocked: true }))

  function reset() {
    if (!window.confirm('Reset this case? All of your documentation for this encounter will be cleared.')) return
    resetCaseState(caseData.id)
    setState({ ...EMPTY })
    setActive('snapshot')
  }

  const progressPct = useMemo(() => {
    const done = PROGRESS_AREAS.filter(a => state.__progress?.[a.key]).length
    return Math.round((done / PROGRESS_AREAS.length) * 100)
  }, [state.__progress])

  const P = caseData.PATIENT
  const groups = ['Chart', 'Workspace', 'Teaching']

  const formattedAllergies = useMemo(() => {
    if (caseData?.ALLERGIES && Array.isArray(caseData.ALLERGIES) && caseData.ALLERGIES.length > 0) {
      const activeAllergies = caseData.ALLERGIES.filter(a => a.substance && !a.substance.toLowerCase().includes('no known'))
      if (activeAllergies.length > 0) {
        return activeAllergies.map(a => `${a.substance}${a.reaction && a.reaction !== '—' ? ` (${a.reaction})` : ''}`).join(', ')
      }
    }
    return P?.allergiesSummary || 'No known drug allergies (NKDA)'
  }, [caseData?.ALLERGIES, P?.allergiesSummary])

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Patient banner */}
      <header className="text-white bg-slate-900 border-b border-slate-800">
        <div className="px-6 pt-5 pb-4 flex flex-col gap-5">
          {/* Top Row: Name and Encounter */}
          <div className="flex items-start justify-between gap-6">
            {/* Left side: Back, Avatar, Name */}
            <div className="flex items-start gap-4">
              <button onClick={onExit} className="grid place-items-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 transition shrink-0">
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-4">
                <span className="grid place-items-center w-[52px] h-[52px] rounded-full border border-white/20 bg-white/10 font-head text-[22px] font-medium tracking-wide">
                  {P.name.split(' ').map(n => n[0]).join('')}
                </span>
                <div className="flex flex-col">
                  <h1 className="font-serif text-[26px] leading-tight font-medium tracking-wide">{P.name}</h1>
                  <p className="text-[13px] text-slate-300 mt-1.5 font-medium">
                    {P.age} yo {P.sex} · {P.ethnicity} · MRN {P.mrn} · DOB {P.dob || (P.age ? `03/12/${2026 - P.age}` : '03/12/1972')}
                  </p>
                  <p className="text-[13px] text-slate-300 mt-0.5 font-medium">
                    PCP: {P.pcp || 'Dr. Johnson'} · Pharmacy: {P.pharmacy || 'Walgreens'} · Language: {P.language || 'English'} · Allergies: {formattedAllergies}
                  </p>
                </div>
              </div>
            </div>

            {/* Right side: Encounter Info + Buttons */}
            <div className="flex items-start gap-6">
              <div className="flex flex-col border-l border-white/15 pl-6 py-1">
                <p className="text-[13px] text-white font-bold tracking-wide">{caseData.ENCOUNTER.day} · {caseData.ENCOUNTER.type}</p>
                <p className="text-[12px] text-slate-300 mt-1">{P.setting || 'Collaborative Practice Ambulatory Care Clinic (within Primary Care)'}</p>
              </div>
              <div className="flex items-center gap-2 py-1">
                <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3.5 py-2 text-[12px] font-semibold transition tracking-wide">
                  <RotateCcw size={14} /> Reset
                </button>
                <button onClick={onExit} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3.5 py-2 text-[12px] font-semibold transition tracking-wide">
                  <LogOut size={14} /> Exit
                </button>
              </div>
            </div>
          </div>

          {/* Middle Row: Columns */}
          <div className="flex flex-wrap gap-y-3">
            <div className="flex-1 flex flex-wrap gap-y-3 items-start">
              <div className="border-r border-white/15 pr-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">CODE STATUS</p>
                <p className="text-[13px] text-white mt-1 font-medium">{P.codeStatus || 'Full Code'}</p>
              </div>
              <div className="border-r border-white/15 px-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">ISOLATION</p>
                <p className="text-[13px] text-white mt-1 font-medium">{P.isolation || 'None'}</p>
              </div>
              <div className="border-r border-white/15 px-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">COVERAGE</p>
                <p className="text-[13px] text-white mt-1 font-medium">{P.coverage || 'Aetna — Choice POS II (PPO)'}</p>
              </div>
              <div className="border-r border-white/15 px-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">PHARMACIST OF RECORD</p>
                <p className="text-[13px] text-white mt-1 font-medium break-words">{P.pharmacist || 'R. Patel, PharmD (Ambulatory Care)'}</p>
              </div>
              <div className="border-r border-white/15 px-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">CARE MANAGER</p>
                <p className="text-[13px] text-white mt-1 font-medium">{P.careManager || 'S. Nguyen, RN (Chronic Care Mgmt)'}</p>
              </div>
              <div className="border-r border-white/15 px-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">LAST SEEN</p>
                <p className="text-[13px] text-white mt-1 font-medium">{caseData.ENCOUNTER?.lastSeen || P.lastSeen || '03/18/2026'}</p>
              </div>
              <div className="pl-5">
                <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase">NEXT APPT</p>
                <p className="text-[13px] text-white mt-1 font-medium">{caseData.ENCOUNTER?.nextAppt || P.nextAppt || '06/30/2026 10:30'}</p>
              </div>
            </div>
          </div>

          {/* Bottom Row: Flags & Progress */}
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-[11px] text-slate-400 font-bold tracking-wider uppercase mb-2">FLAGS</p>
              <div className="flex gap-2">
                {(P.flags || ['Fall risk', 'Advance directive', 'FYI']).map((flag, i) => (
                  <span key={i} className="text-[11px] font-bold tracking-wide bg-white/10 px-2 py-0.5 rounded text-white">
                    {flag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-slate-300 shrink-0 font-medium">Case Progress: <strong className="text-white">{progressPct}%</strong></span>
              <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden ring-1 ring-white/10">
                <div className="h-full bg-slate-400 transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <nav className="w-56 shrink-0 bg-white border-r border-slate-200 overflow-y-auto thin-scroll hidden sm:block">
          {groups.map(g => (
            <div key={g} className="py-2">
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{g}</p>
              {TABS.filter(t => t.group === g).map(t => {
                const on = active === t.id
                const Icon = t.icon
                return (
                  <button key={t.id} onClick={() => openTab(t.id)}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 text-[13px] transition border-l-2 ${on ? 'border-teal bg-teal/5 text-navy font-semibold' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                    <Icon size={15} className={on ? 'text-teal' : 'text-slate-400'} /> {t.label}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile tab strip */}
          <div className="sm:hidden w-full shrink-0">
            <div className="flex overflow-x-auto thin-scroll bg-white border-b border-slate-200">
              {TABS.map(t => (
                <button key={t.id} onClick={() => openTab(t.id)}
                  className={`px-3 py-2.5 text-[12px] whitespace-nowrap ${active === t.id ? 'text-teal font-semibold border-b-2 border-teal' : 'text-slate-500'}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main content */}
          <main className="flex-1 min-h-0 overflow-y-auto thin-scroll">
            <div className="max-w-5xl mx-auto px-4 sm:px-5 py-6">

              {/* Standard tabs mount/unmount to keep DOM light and trigger fade-up */}
              {active !== 'interview' && (
                <div key={active} className="fade-up">
                  {active === 'snapshot' && <SnapshotTab c={caseData} />}
                  {active === 'subjective' && <SubjectiveTab c={caseData} interview={state.interview} discovered={state.discovered} onField={setInterview} />}
                  {active === 'objective' && <ObjectiveTab c={caseData} />}
                  {active === 'medications' && <MedicationsTab c={caseData} />}
                  {active === 'allergies' && <AllergiesTab c={caseData} />}
                  {active === 'vitals' && <VitalsTab c={caseData} />}
                  {active === 'labs' && <LabsTab c={caseData} />}
                  {active === 'problems' && <ProblemListTab c={caseData} />}
                  {active === 'assessment' && <AssessmentTab c={caseData} assessment={state.assessment} confidence={state.confidence} onAnswer={setAssessment} onConfidence={setConfidence} />}
                  {active === 'plan' && <PlanTab c={caseData} selections={state.planSelections} freetext={state.planFreetext} onToggle={togglePlan} onText={setPlanText} />}
                  {active === 'guiding' && <GuidingQuestionsTab c={caseData} />}
                  {active === 'counseling' && <CounselingTab c={caseData} onView={markCounseling} />}
                  {active === 'soap' && <SOAPNoteTab c={caseData} state={state} soap={state.soap} onChange={setSoap} onGraded={markGraded} />}
                  {active === 'preceptor' && <PreceptorView c={caseData} unlocked={state.preceptorUnlocked} onUnlock={unlockPreceptor} />}
                </div>
              )}

              {/* Patient Interview Tab stays permanently mounted so the Avatar WebRTC connection doesn't drop when switching tabs to take notes! */}
              <div className={active === 'interview' ? 'block fade-up' : 'hidden'}>
                <PatientInterviewTab c={caseData} chat={state.chat} interview={state.interview} discovered={state.discovered} onAsk={ask} onField={setInterview} isActive={active === 'interview'} />
              </div>

            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

// Public export — guards against undefined caseData before mounting inner component
export default function SimulationShell({ caseData, onExit }) {
  if (!caseData) {
    console.error('[SimulationShell] caseData is undefined — check that the case ID exists in CASE_BY_ID')
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center p-8">
          <p className="text-slate-600 font-semibold mb-2">Case not found</p>
          <button onClick={onExit} className="text-sm text-teal underline">Go back</button>
        </div>
      </div>
    )
  }
  return <SimulationShellInner caseData={caseData} onExit={onExit} />
}
