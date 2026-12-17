import fs from 'node:fs'
import assert from 'node:assert/strict'
import { CASE_CATALOG, resolveCaseMeta, getWeekNumberFromKey, getGradeBand } from '../src/lib/caseCatalog.js'
import { buildRubricScoreBreakdown } from '../src/lib/rubricScoring.js'

const rubrics = JSON.parse(fs.readFileSync(new URL('../src/data/granular_rubrics.json', import.meta.url), 'utf8'))

// 1. Verify all 45 catalog cases map to an existing granular rubric key
assert.equal(CASE_CATALOG.length, 45, 'Expected 45 clinic cases across Weeks 1-5')
for (const c of CASE_CATALOG) {
  assert.ok(Array.isArray(rubrics[c.rubricKey]) && rubrics[c.rubricKey].length > 0, `Missing rubric for ${c.rubricKey}`)
}
console.log('✓ Verified all 45 cases map to non-empty granular rubrics')

// 2. Verify week parsing and case resolution across Weeks 1–5
assert.equal(getWeekNumberFromKey('maria-tue'), 1)
assert.equal(getWeekNumberFromKey('w2-michael-wed'), 2)
assert.equal(getWeekNumberFromKey('w3-bob_j-thu'), 3)
assert.equal(getWeekNumberFromKey('w4-robert_j4-tue'), 4)
assert.equal(getWeekNumberFromKey('w5-david_c-thu'), 5)
assert.equal(getWeekNumberFromKey('week4-quiz'), 4)

const bobMeta = resolveCaseMeta({ weekNumber: 3, patientName: 'Robert Jenkins', visitDay: 'Wednesday' })
assert.equal(bobMeta.caseId, 'w3-bob_j-wed')
assert.equal(bobMeta.rubricKey, 'Week3_Patient_B_Wednesday')
console.log('✓ Verified multi-week case & rubric resolution')

// 3. Verify rubric score breakdown calculation
const w1Rubric = rubrics['Week1_Patient_A_Tuesday']
const breakdown = buildRubricScoreBreakdown(w1Rubric, [
  { id: '1A.1', max_points: 0.3, awarded_points: 0, reason: 'Omitted age' },
  { id: '4A.1', max_points: 0.5, awarded_points: 0.2, reason: 'Partial dose' },
])
assert.equal(breakdown.deductionCount, 2)
assert.equal(breakdown.rubricItemCount, w1Rubric.length)
assert.ok(breakdown.sectionScores.subjective < 20)
assert.ok(breakdown.sectionScores.plan < 30)
console.log('✓ Verified rubric section & itemized score breakdown')
assert.equal(getGradeBand(88).label, 'Strong')
assert.equal(getGradeBand(62).passing, false)
console.log('✓ Verified grade bands')
