import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

for (const n of [1, 2, 3, 4, 5]) {
  const mod = await import(`../src/data/week${n}.js`)
  const g = Object.values(mod).find((v) => v && v.sections)
  const j = Object.values(mod).find((v) => v && v.citation)
  assert.ok(g, `Missing guideline review in week${n}`)
  assert.ok(j, `Missing journal config in week${n}`)
  for (const s of g.sections) {
    if (s.pdf) {
      const p = path.join('public', 'guidelines', s.pdf)
      assert.ok(fs.existsSync(p), `Missing PDF file on disk: ${p}`)
    }
  }
  assert.ok(j.articleUrl && j.articleUrl.startsWith('https://www.nejm.org/doi/full/'), `Missing NEJM articleUrl in week${n}`)
}

const weeklySummarySrc = fs.readFileSync(new URL('../src/components/week1/WeeklySummary.jsx', import.meta.url), 'utf8')
assert.ok(!weeklySummarySrc.includes('caseId(r.patient.id, c.day)'), 'Undefined r bug still present in WeeklySummary.jsx')
assert.ok(!weeklySummarySrc.includes("studentName: 'Demo Student'"), 'Hardcoded Demo Student still present in WeeklySummary.jsx')

const jcSrc = fs.readFileSync(new URL('../src/components/JournalClubPage.jsx', import.meta.url), 'utf8')
assert.ok(jcSrc.includes('JC.articleUrl'), 'JournalClubPage.jsx must render JC.articleUrl')

console.log('✓ All Week 2 Functionality Report checks (PDFs, NEJM JC links, WeeklySummary) passed!')
