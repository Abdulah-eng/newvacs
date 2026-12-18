import fs from 'node:fs'

const path = new URL('../src/data/granular_rubrics.json', import.meta.url)
const data = JSON.parse(fs.readFileSync(path, 'utf8'))

function patchItem(rubricKey, id, updates) {
  const arr = data[rubricKey]
  if (!Array.isArray(arr)) throw new Error(`Missing rubric key ${rubricKey}`)
  const item = arr.find((x) => x.id === id)
  if (!item) throw new Error(`Missing item ${id} in ${rubricKey}`)
  Object.assign(item, updates)
}

// 1. Sarah Mitchell (Patient A) Tuesday
patchItem('Week5_Patient_A_Tuesday', '1B.9', {
  description: 'Reports inadequate, nonrestorative sleep (5–6 hours nightly) despite fatigue',
  fullCredit: 'States inadequate, nonrestorative sleep (5–6 hours nightly) despite fatigue (never require adequate sleep)',
  zeroCredit: '—',
})
patchItem('Week5_Patient_A_Tuesday', '4C.4', {
  description: 'Acknowledges no previous tobacco quit attempts in counseling (future quit would be first)',
  fullCredit: 'Acknowledges no prior tobacco quit attempts or omits prior-quit discussion since patient has never tried to quit (never penalize omitting a fabricated prior quit attempt)',
  zeroCredit: '—',
})

// 2. Jessica Ramirez (Patient B) Wednesday
patchItem('Week5_Patient_B_Wednesday', '4E.9', {
  description: 'Pharmacotherapy readiness: discusses/offers OTC NRT (patch/gum) or cessation pharmacotherapy for upcoming quit date within 2 weeks',
  fullCredit: 'Offers/discusses OTC NRT or guideline-supported cessation pharmacotherapy for the upcoming 2-week target quit date (or notes pharmacotherapy starts at quit date)',
})

// 3. Jessica Ramirez (Patient B) Thursday — synchronize all items to 4-week complete abstinence (Action stage)
patchItem('Week5_Patient_B_Thursday', '1B.24', {
  description: 'Maintains 4 weeks of complete tobacco abstinence with cravings improved using walking and deep breathing',
  fullCredit: 'States 4 weeks completely tobacco-free with cravings managed via walking and deep breathing (never require future smoking cessation belief)',
})
patchItem('Week5_Patient_B_Thursday', '1G.4', {
  description: 'Patient committed to maintaining complete tobacco abstinence (4 weeks tobacco-free)',
  fullCredit: 'States 4 weeks completely tobacco-free / committed to sustained abstinence and relapse prevention',
})
patchItem('Week5_Patient_B_Thursday', '3E.2', {
  description: 'Current status: 4 weeks of complete tobacco abstinence (0 cigarettes/day)',
  fullCredit: 'States 4 weeks complete tobacco abstinence (0 cigarettes/day)',
  halfCredit: 'States quit smoking, missing 4-week duration',
})
patchItem('Week5_Patient_B_Thursday', '3E.4', {
  description: 'Stage of change: Action stage (recent cessation, 4 weeks tobacco-free)',
  fullCredit: 'States Action stage (or recent cessation / 4 weeks tobacco-free; never require preparation stage)',
})
patchItem('Week5_Patient_B_Thursday', '3E.6', {
  description: 'Sustained motivation and confidence to remain tobacco-free',
  fullCredit: 'States sustained confidence or motivation to remain tobacco-free',
})
patchItem('Week5_Patient_B_Thursday', '3E.7', {
  description: 'Patient demonstrates commitment to maintaining complete tobacco abstinence long-term',
  fullCredit: 'States commitment to maintaining complete tobacco abstinence',
})
patchItem('Week5_Patient_B_Thursday', '3E.8', {
  description: 'Tobacco abstinence associated with improved mood, reduced stress, and healthier coping',
  fullCredit: 'States abstinence/cessation associated with improved mood, stress, and healthier coping',
})
patchItem('Week5_Patient_B_Thursday', '3E.10', {
  description: 'Goal: maintain complete tobacco abstinence and prevent relapse',
  fullCredit: 'States goal to maintain complete abstinence and prevent relapse',
})
patchItem('Week5_Patient_B_Thursday', '3E.11', {
  description: 'Relapse-prevention coping strategies reinforced (and FDA-approved cessation options noted only if needed for relapse risk)',
  fullCredit: 'Reinforces coping strategies and relapse prevention (or mentions FDA-approved cessation options if needed for relapse risk; never require initiating a new quit date)',
})

// 4. David Carter (Patient C) Tuesday
patchItem('Week5_Patient_C_Tuesday', '1B.12', {
  description: 'Functional/interpersonal impairment: separated from spouse, lives alone, limited social support and reduced emotional engagement',
  fullCredit: 'States separated/living alone with limited social support or reduced emotional engagement',
})
patchItem('Week5_Patient_C_Tuesday', '1D.10', {
  description: 'Relationship & social support: separated from spouse, lives alone, limited social support (brother provides support; desire to reconcile is motivating factor)',
  fullCredit: 'States separated/living alone with limited social support, brother support, or desire for marital reconciliation',
})
patchItem('Week5_Patient_C_Tuesday', '1G.7', {
  description: 'Patient goal: desire to feel better and reconcile with wife',
  fullCredit: 'States desire to feel better and/or desire to reconcile with wife',
})

// 5. David Carter (Patient C) Wednesday
patchItem('Week5_Patient_C_Wednesday', '1B.21', {
  description: 'Functional/recreational recovery: improved work functioning, resumed hobbies (woodworking, truck restoration), and planning family vacation while separated/living alone',
  fullCredit: 'States improved work functioning, resumed hobbies, or family vacation planning while separated/living alone (never require decreased social isolation or time with spouse)',
})
patchItem('Week5_Patient_C_Wednesday', '1D.10', {
  description: 'Social & support context: separated, lives alone; primary support from CBT sessions and behavioral health clinic; resumed hobbies and vacation plans',
  fullCredit: 'Documents CBT/clinic as primary support and/or resumed hobbies/work/vacation plans while separated and living alone',
})
patchItem('Week5_Patient_C_Wednesday', '1D.11', {
  description: 'Support network status: primary support is CBT/behavioral health clinic (uncertain about other support; separated, lives alone)',
  fullCredit: 'Documents separated/living alone with CBT/clinic as primary support (never deduct for omitting decreased social isolation)',
})
patchItem('Week5_Patient_C_Wednesday', '3D.7', {
  description: 'Functional recovery supported by work efficiency, resumed hobbies, and CBT/clinic engagement',
  fullCredit: 'States improved work, hobbies, family vacation plans, or CBT/clinic engagement (never require unsupported decreased social isolation)',
})

// 6. David Carter (Patient C) Thursday
patchItem('Week5_Patient_C_Thursday', '1B.18', {
  description: 'Marital reconciliation in progress (improved communication, dinners together, increased spousal support while living separated in apartment) and active hobbies/social engagement',
  fullCredit: 'States marital reconciliation in progress (communicating better, dinners together, living separated) and/or improved social/family engagement',
})

fs.writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8')
console.log('✓ Patched Week 5 revised report rubric items in granular_rubrics.json')
