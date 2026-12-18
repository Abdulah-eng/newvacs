import assert from 'node:assert/strict'
import fs from 'node:fs'

const r = JSON.parse(fs.readFileSync(new URL('../src/data/granular_rubrics.json', import.meta.url), 'utf8'))
const prompts = fs.readFileSync(new URL('../src/lib/ai/prompts.js', import.meta.url), 'utf8')
const w5 = fs.readFileSync(new URL('../src/data/patientsW5.js', import.meta.url), 'utf8')
const get = (k, id) => r[k].find((x) => x.id === id)

// Patient A (Sarah Mitchell) Tuesday: Issues 1 & 2
assert.match(get('Week5_Patient_A_Tuesday', '1B.9').description, /inadequate, nonrestorative sleep/i)
assert.equal(get('Week5_Patient_A_Tuesday', '1B.9').zeroCredit, '—')
assert.match(get('Week5_Patient_A_Tuesday', '1D.7').description, /none \(never tried to quit\)/i)
assert.match(get('Week5_Patient_A_Tuesday', '4C.4').fullCredit, /no prior tobacco quit/i)

// Patient B (Jessica Ramirez) Tuesday: Issue 1
assert.match(get('Week5_Patient_B_Tuesday', '1C.10').description, /All three EMR PMH diagnoses/i)
assert.match(get('Week5_Patient_B_Tuesday', '1E.14').description, /Ethinyl estradiol\/Norgestimate/i)
assert.ok(!/migraine|sumatriptan|cesarean/i.test(JSON.stringify(r['Week5_Patient_B_Tuesday']).replace(/never require[^"']+/gi, '')))

// Patient B (Jessica Ramirez) Wednesday: Issue 1
assert.match(get('Week5_Patient_B_Wednesday', '1G.7').description, /Preparation stage.*within 2 weeks/i)
assert.match(get('Week5_Patient_B_Wednesday', '3E.9').description, /within 2 weeks.*OTC NRT/i)
assert.match(get('Week5_Patient_B_Wednesday', '4E.9').description, /OTC NRT.*within 2 weeks/i)

// Patient B (Jessica Ramirez) Thursday: Issues 1 & 2
assert.match(get('Week5_Patient_B_Thursday', '1B.21').description, /4 weeks of complete tobacco abstinence/i)
assert.match(get('Week5_Patient_B_Thursday', '1B.24').description, /4 weeks of complete tobacco abstinence/i)
assert.match(get('Week5_Patient_B_Thursday', '1G.4').description, /4 weeks tobacco-free/i)
assert.match(get('Week5_Patient_B_Thursday', '3E.2').description, /4 weeks of complete tobacco abstinence/i)
assert.match(get('Week5_Patient_B_Thursday', '3E.4').description, /Action stage/i)
const jessThuBlock = w5.slice(w5.indexOf('w5-jessica_r-thu'), w5.indexOf('w5-david_c-tue'))
assert.ok(!/1[–-]2 cig/i.test(jessThuBlock), 'Found residual 1-2 cigarettes/wk in Jessica Thu patientsW5.js')

// Patient C (David Carter) Tuesday: Issues 1 & 2
assert.match(get('Week5_Patient_C_Tuesday', '1B.12').description, /separated from spouse, lives alone/i)
assert.match(get('Week5_Patient_C_Tuesday', '1D.10').description, /separated from spouse, lives alone.*brother/i)
assert.match(get('Week5_Patient_C_Tuesday', '1B.14').description, /8-12 weeks/i)
assert.match(get('Week5_Patient_C_Tuesday', '1B.15').description, /8-12 weeks/i)
assert.match(get('Week5_Patient_C_Tuesday', '4C.7').description, /brother/i)

// Patient C (David Carter) Wednesday: Issue 1
assert.match(get('Week5_Patient_C_Wednesday', '1B.21').fullCredit, /never require decreased social isolation/i)
assert.match(get('Week5_Patient_C_Wednesday', '1D.10').description, /separated, lives alone.*CBT/i)
assert.match(get('Week5_Patient_C_Wednesday', '3D.7').fullCredit, /never require unsupported decreased social isolation/i)

// Patient C (David Carter) Thursday: Issues 1 & 2
assert.match(get('Week5_Patient_C_Thursday', '1B.18').description, /living separated in apartment/i)
assert.match(get('Week5_Patient_C_Thursday', '1D.2').description, /separated, lives alone in apartment/i)
assert.match(get('Week5_Patient_C_Thursday', '1C.10').description, /all five EMR PMH conditions.*Tobacco Use Disorder/i)

// Grader prompt safeguards
assert.match(prompts, /NEVER penalize for classifying Action stage/i)
assert.match(prompts, /NEVER deduct points under 4C\.4/i)
assert.match(prompts, /NEVER require 'more time with spouse', improved marital functioning, or decreased social isolation/i)

console.log('✓ All 11 Week 5 Revised Issue Report assertions passed!')
