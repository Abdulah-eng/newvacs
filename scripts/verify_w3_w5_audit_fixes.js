// scripts/verify_w3_w5_audit_fixes.js hillo
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== RUNNING VERIFICATION SUITE FOR WEEK 3 & WEEK 5 AUDIT FIXES ===\n');

let passCount = 0;
let totalTests = 0;

function test(description, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  [PASS] Test ${totalTests}: ${description}`);
    passCount++;
  } catch (err) {
    console.error(`  [FAIL] Test ${totalTests}: ${description}`);
    console.error(`         Error: ${err.message}`);
  }
}

// 1. Verify granular_rubrics.json
const rubrics = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/granular_rubrics.json'), 'utf8'));

// Test 1-9: Week 3 rubric balances
const w3Keys = [
  'Week3_Patient_A_Tuesday',
  'Week3_Patient_A_Wednesday',
  'Week3_Patient_A_Thursday',
  'Week3_Patient_B_Tuesday',
  'Week3_Patient_B_Wednesday',
  'Week3_Patient_B_Thursday',
  'Week3_Patient_C_Tuesday',
  'Week3_Patient_C_Wednesday',
  'Week3_Patient_C_Thursday'
];

w3Keys.forEach(k => {
  test(`${k} totals 100.00 pts with correct section targets`, () => {
    const rub = rubrics[k];
    assert(rub, `Rubric ${k} exists`);
    const secTotals = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    rub.forEach(item => {
      const sec = item.id.charAt(0);
      secTotals[sec] = (secTotals[sec] || 0) + item.points;
    });
    const total = Object.values(secTotals).reduce((a, b) => a + b, 0);
    assert(Math.abs(total - 100.00) < 0.05, `Total is ${total}, expected 100.00`);
    assert(Math.abs(secTotals['1'] - 25.0) < 0.05, `Sec 1 is ${secTotals['1']}, expected 25.0`);
    assert(Math.abs(secTotals['2'] - 15.0) < 0.05, `Sec 2 is ${secTotals['2']}, expected 15.0`);
    assert(Math.abs(secTotals['3'] - 30.0) < 0.05, `Sec 3 is ${secTotals['3']}, expected 30.0`);
    assert(Math.abs(secTotals['4'] - 25.0) < 0.05, `Sec 4 is ${secTotals['4']}, expected 25.0`);
    assert(Math.abs(secTotals['5'] - 5.0) < 0.05, `Sec 5 is ${secTotals['5']}, expected 5.0`);
  });
});

// Test 10-18: Week 5 rubric balances
const w5Keys = [
  'Week5_Patient_A_Tuesday',
  'Week5_Patient_A_Wednesday',
  'Week5_Patient_A_Thursday',
  'Week5_Patient_B_Tuesday',
  'Week5_Patient_B_Wednesday',
  'Week5_Patient_B_Thursday',
  'Week5_Patient_C_Tuesday',
  'Week5_Patient_C_Wednesday',
  'Week5_Patient_C_Thursday'
];

w5Keys.forEach(k => {
  test(`${k} totals 100.00 pts with correct section targets`, () => {
    const rub = rubrics[k];
    assert(rub, `Rubric ${k} exists`);
    const secTotals = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    rub.forEach(item => {
      const sec = item.id.charAt(0);
      secTotals[sec] = (secTotals[sec] || 0) + item.points;
    });
    const total = Object.values(secTotals).reduce((a, b) => a + b, 0);
    assert(Math.abs(total - 100.00) < 0.05, `Total is ${total}, expected 100.00`);
    assert(Math.abs(secTotals['1'] - 25.0) < 0.05, `Sec 1 is ${secTotals['1']}, expected 25.0`);
    assert(Math.abs(secTotals['2'] - 15.0) < 0.05, `Sec 2 is ${secTotals['2']}, expected 15.0`);
    assert(Math.abs(secTotals['3'] - 30.0) < 0.05, `Sec 3 is ${secTotals['3']}, expected 30.0`);
    assert(Math.abs(secTotals['4'] - 25.0) < 0.05, `Sec 4 is ${secTotals['4']}, expected 25.0`);
    assert(Math.abs(secTotals['5'] - 5.0) < 0.05, `Sec 5 is ${secTotals['5']}, expected 5.0`);
  });
});

// Test 19: Week 3 target deduction traps neutralized
test('Week 3 target deduction traps are neutralized in granular_rubrics.json', () => {
  const rubSatue = rubrics['Week3_Patient_A_Tuesday'];
  assert.strictEqual(rubSatue.find(i => i.id === '3D.6').zeroCredit, '—');

  const rubSaved = rubrics['Week3_Patient_A_Wednesday'];
  assert.strictEqual(rubSaved.find(i => i.id === '2C.6').zeroCredit, '—');

  const rubBwed = rubrics['Week3_Patient_B_Wednesday'];
  ['2A.13', '3B.6', '3B.7', '3C.9'].forEach(id => {
    assert.strictEqual(rubBwed.find(i => i.id === id).zeroCredit, '—');
  });

  const rubMwed = rubrics['Week3_Patient_C_Wednesday'];
  ['1B.3', '1B.9', '1B.22', '1B.24', '1C.16', '1D.5', '3C.17', '3C.19', '3D.14', '3E.7', '3E.8', '4A.13', '4A.14', '4A.15', '4A.17'].forEach(id => {
    assert.strictEqual(rubMwed.find(i => i.id === id).zeroCredit, '—');
  });

  const rubSthu = rubrics['Week3_Patient_A_Thursday'];
  const sthuIds = [
    '1B.15', '1C.8', '4C.5', '4C.6', '4D.3', '4D.4', '4D.6', '4D.7', '4D.8',
    '4E.1', '4E.2', '4E.3', '4E.4', '4E.6', '4E.7', '4E.8', '4E.9', '4E.10',
    '4F.1', '4F.2', '4F.3', '4F.4', '4G.1', '4G.2', '4G.4', '4G.5', '4G.6',
    '4G.7', '5A.3', '5A.4', '5B.1', '5B.3', '5C.2'
  ];
  sthuIds.forEach(id => {
    assert.strictEqual(rubSthu.find(i => i.id === id).zeroCredit, '—');
  });

  const rubBthu = rubrics['Week3_Patient_B_Thursday'];
  assert.strictEqual(rubBthu.find(i => i.id === '3E.8').zeroCredit, '—');
  assert.strictEqual(rubBthu.find(i => i.id === '5C.3').zeroCredit, '—');
});

// Test 20: Week 5 deduction traps neutralized
test('Week 5 deduction traps are neutralized in granular_rubrics.json', () => {
  // Test Sarah Mitchell Tue items
  const rubSatue = rubrics['Week5_Patient_A_Tuesday'];
  ['1B.8', '1B.9', '1B.11', '1F.9', '3C.5', '4B.7', '4C.4', '4F.6'].forEach(id => {
    assert.strictEqual(rubSatue.find(i => i.id === id).zeroCredit, '—', `Sarah Tue ${id} neutralized`);
  });

  // Test Jessica Ramirez Tue items
  const rubJtue = rubrics['Week5_Patient_B_Tuesday'];
  ['1A.6', '1B.8', '1E.6', '2A.9', '2B.6', '3A.7', '4A.1', '4B.1'].forEach(id => {
    assert.strictEqual(rubJtue.find(i => i.id === id).zeroCredit, '—', `Jessica Tue ${id} neutralized`);
  });

  // Test David Carter Tue items
  const rubDtue = rubrics['Week5_Patient_C_Tuesday'];
  ['1A.3', '1B.4', '1G.2', '2B.9', '2B.10', '2B.16', '2C.2'].forEach(id => {
    assert.strictEqual(rubDtue.find(i => i.id === id).zeroCredit, '—', `David Tue ${id} neutralized`);
  });
});

// 2. Verify patientsW3.js
const patientsW3Str = fs.readFileSync(path.join(__dirname, '../src/data/patientsW3.js'), 'utf8');

test('Sarah Tuesday education includes long-term disease control and self-management', () => {
  assert(patientsW3Str.includes('long-term disease control and self-management'));
});

test('Sarah Wednesday includes PEF note with spirometry and ACT', () => {
  assert(patientsW3Str.includes('Peak Expiratory Flow (PEF)'));
  assert(patientsW3Str.includes('spirometry (FEV1, FEV1/FVC) and ACT score (21) served as primary lung function and control monitoring tools in lieu of PEF measurement'));
});

test('Bob Wednesday includes BP 130/76, timeline expectations, maintenance understanding, and prior education note', () => {
  assert(patientsW3Str.includes('technique understanding remains incomplete despite prior education provided at the initial visit'));
  assert(patientsW3Str.includes('unrealistic expectations about symptom improvement timeline'));
  assert(patientsW3Str.includes('limited understanding of daily maintenance therapy benefits'));
  assert(patientsW3Str.includes('Blood pressure 130/76 is acceptable / controlled in the context of lisinopril therapy'));
});

test('Maria Wednesday includes wheezing denial, ED denial, married status, mepolizumab age >=6, CBC diff source, OCS risk escalation, and biologic patient education', () => {
  assert(patientsW3Str.includes('denies wheezing on presentation'));
  assert(patientsW3Str.includes('denies emergency department (ED) visits over past 12 months'));
  assert(patientsW3Str.includes('Married, lives with supportive spouse'));
  assert(patientsW3Str.includes('age >=6 years'));
  assert(patientsW3Str.includes('Complete Blood Count differential source'));
  assert(patientsW3Str.includes('risk increases with each additional OCS course per GINA 2025'));
  assert(patientsW3Str.includes('Provide patient education on mepolizumab mechanism of action'));
});

test('Sarah Thursday includes adherence report, rhinitis control, fluticasone dose, upper-lower airway link, self-management, GINA monitoring, vaccines, and follow-up', () => {
  assert(patientsW3Str.includes('Patient reports excellent, consistent adherence to Symbicort'));
  assert(patientsW3Str.includes('Allergic rhinitis is well controlled on daily fluticasone nasal spray and cetirizine'));
  assert(patientsW3Str.includes('fluticasone propionate nasal spray 50 mcg 1-2 sprays per nostril once daily'));
  assert(patientsW3Str.includes('controlling allergic rhinitis (upper airway) directly supports sustained lower airway asthma stability'));
  assert(patientsW3Str.includes('GINA assess-adjust-review cycle'));
  assert(patientsW3Str.includes('Recommend pneumococcal vaccination (PCV20) and administer Tdap booster'));
});

test('Bob Thursday has BP 128/76 and atorvastatin 20 mg (not 124/72 or 40 mg) and GOLD 2026 vaccine citation', () => {
  assert(patientsW3Str.includes('BP 128/76 at goal <130/80'));
  assert(patientsW3Str.includes('atorvastatin 20 mg daily'));
  assert(!patientsW3Str.includes('BP 124/72 at goal <130/80'));
  assert(!patientsW3Str.includes('atorvastatin 40 mg daily'));
  assert(patientsW3Str.includes('GOLD 2026 and CDC/ACIP guidelines: recommend PCV20'));
});

// 3. Verify patientsW5.js
const patientsW5Str = fs.readFileSync(path.join(__dirname, '../src/data/patientsW5.js'), 'utf8');

test('Sarah Mitchell marital status is Married / lives with husband across all visits (no single contradiction)', () => {
  assert(!patientsW5Str.includes('single (lives alone in suburban house'));
  assert(patientsW5Str.includes('Married, lives with husband in suburban home'));
});

test('Sarah Mitchell Tuesday HPI includes fatigue increasing through day, non-restorative sleep, lesson plan concentration, gradual onset, and follow-up adverse effect/adherence monitoring', () => {
  assert(patientsW5Str.includes('fatigue that increases throughout the day'));
  assert(patientsW5Str.includes('restless, non-restorative insufficient sleep'));
  assert(patientsW5Str.includes('rereading emails or lesson plans multiple times'));
  assert(patientsW5Str.includes('gradual onset over the past 4 to 5 months'));
  assert(patientsW5Str.includes('systematically monitor medication adherence and assess ongoing medication adverse effects at follow-up'));
});

test('Jessica Ramirez has ZERO references to Sertraline 50 mg; all are Sertraline 100 mg daily', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  [3, 4, 5].forEach(i => {
    const caseStr = JSON.stringify(w5Cases[i]);
    const m = caseStr.match(/.{0,30}50\s*mg.{0,30}/gi) || [];
    assert.strictEqual(m.length, 0, `Case ${w5Cases[i].id} has ${m.length} matches for 50 mg: ${m.join('; ')}`);
  });
});

test('Jessica Ramirez Tuesday continues Sertraline 100 mg daily on $4 generic program without switching', () => {
  assert(patientsW5Str.includes('Continue generic Sertraline 100 mg PO daily available on $4 generic prescription program'));
  assert(patientsW5Str.includes('do not switch antidepressants or change dose at this time'));
});

test('Jessica Ramirez Wednesday continues generic Sertraline 100 mg daily for partial response toward remission', () => {
  assert(patientsW5Str.includes('Continue generic Sertraline 100 mg PO daily to target full remission of MDD and GAD per ACP and VA/DoD guidelines'));
});

test('David Carter has GAD as dedicated assessment card and plan section across encounters', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const davidTue = w5Cases[6];
  assert(davidTue.ASSESSMENT_CARDS.some(c => c.title.includes('Generalized Anxiety Disorder')));
  assert(davidTue.PLAN_SECTIONS.some(p => p.title.includes('Generalized Anxiety Disorder')));
});

test('David Carter Tuesday includes passive SI quotes, denial of active intent/plan/means, protective factors, and lethal means safety', () => {
  assert(patientsW5Str.includes("not waking up wouldn't be the worst thing"));
  assert(patientsW5Str.includes("wish I could just go to sleep and not wake up"));
  assert(patientsW5Str.includes("brother has removed and secured all firearms"));
  assert(patientsW5Str.includes("woodworking"));
  assert(patientsW5Str.includes("988 Suicide & Crisis Lifeline"));
});

// Additional Week 5 Audit Validations
test('patientsW5.js has zero mojibake byte patterns', () => {
  const mojibakePatterns = ['â€”', 'â€“', 'Â°F', 'kg/mÂ²', 'x10Â³/Î¼L', '1â€“2', 'â€™', 'â€œ'];
  mojibakePatterns.forEach(pat => {
    assert(!patientsW5Str.includes(pat), `Found mojibake pattern ${pat}`);
  });
});

test('patientsW5.js has structured COUNSELING in all 9 cases and SpO2 98% on room air', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  assert.strictEqual(w5Cases.length, 9);
  w5Cases.forEach((c, idx) => {
    assert(c.VITALS.spo2 && c.VITALS.spo2.includes('98% on room air'), `Case ${idx} SpO2 is ${c.VITALS.spo2}`);
    assert(Array.isArray(c.COUNSELING), `Case ${idx} COUNSELING is array`);
    assert(c.COUNSELING.length > 0, `Case ${idx} has counseling items`);
    c.COUNSELING.forEach(item => {
      assert(typeof item === 'object' && item.id && item.title && Array.isArray(item.body), `Case ${idx} item is structured`);
    });
  });
});

test('David Carter has zero occurrences of discordant 225 mg or 5 mg aripiprazole across all cases', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  [6, 7, 8].forEach(idx => {
    const caseStr = JSON.stringify(w5Cases[idx]);
    assert(!caseStr.includes('225 mg'), `Case ${idx} contains 225 mg`);
    assert(!caseStr.includes('5 mg PO daily') && !caseStr.includes('5 mg daily'), `Case ${idx} contains 5 mg`);
  });
});

test('David Carter Tuesday has unified trial history, 150 mg venlafaxine, and offsite firearm safe', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const c6 = w5Cases[6];
  const c6Str = JSON.stringify(c6);
  assert(c6Str.includes('Escitalopram 20 mg') && c6Str.includes('Sertraline 150 mg') && c6Str.includes('Venlafaxine XR 150 mg'));
  assert(c6Str.includes('offsite locked safe'));
  assert(c6Str.includes('Aripiprazole 2 mg'));
});

test('David Carter Wednesday and Thursday maintain 150 mg venlafaxine + 2 mg aripiprazole', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const c7 = w5Cases[7];
  const c8 = w5Cases[8];
  assert(c7.MEDICATIONS.some(m => m.name === 'Venlafaxine XR' && m.dose === '150 mg'));
  assert(c7.MEDICATIONS.some(m => m.name === 'Aripiprazole' && m.dose === '2 mg'));
  assert(c8.MEDICATIONS.some(m => m.name === 'Venlafaxine XR' && m.dose === '150 mg'));
  assert(c8.MEDICATIONS.some(m => m.name === 'Aripiprazole' && m.dose === '2 mg'));
  const c8Scores = c8.OBJECTIVE_EXTRA.find(o => o.label.includes('Scores')).value;
  assert(c8Scores.includes('GAD-7 score: 4'), `Expected GAD-7 score: 4, got: ${c8Scores}`);
});

test('Jessica Ramirez Wednesday has live AST 21, ALT 22, PHQ-9 8, GAD-7 7, and Preparation stage', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const c4 = w5Cases[4];
  assert.strictEqual(c4.LABS.find(l => l.label === 'AST').value, '21');
  assert.strictEqual(c4.LABS.find(l => l.label === 'ALT').value, '22');
  const c4Scores = c4.OBJECTIVE_EXTRA.find(o => o.label.includes('Scores')).value;
  assert(c4Scores.includes('PHQ-9 score: 8'), `Expected PHQ-9 score: 8, got: ${c4Scores}`);
  assert(c4Scores.includes('GAD-7 score: 7'), `Expected GAD-7 score: 7, got: ${c4Scores}`);
  assert(c4.PROBLEMS.some(p => p.name.includes('Preparation Stage')));
});

test('Jessica Ramirez Thursday has GAD-7 2, 4 weeks tobacco-free, and resolved financial barrier', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const c5 = w5Cases[5];
  const c5Scores = c5.OBJECTIVE_EXTRA.find(o => o.label.includes('Scores')).value;
  assert(c5Scores.includes('GAD-7 score: 2'), `Expected GAD-7 score: 2, got: ${c5Scores}`);
  assert(c5.PROBLEMS.some(p => p.name.includes('4 Weeks Abstinent')));
});

// 4. Verify UI components and iconMap
const iconMapStr = fs.readFileSync(path.join(__dirname, '../src/lib/iconMap.js'), 'utf8');
const extraTabsStr = fs.readFileSync(path.join(__dirname, '../src/components/ExtraTabs.jsx'), 'utf8');
const chartTabsStr = fs.readFileSync(path.join(__dirname, '../src/components/ChartTabs.jsx'), 'utf8');

test('iconMap.js defines overweight and obese FLAG_STYLES', () => {
  assert(iconMapStr.includes('overweight:'), 'FLAG_STYLES defines overweight');
  assert(iconMapStr.includes('obese:'), 'FLAG_STYLES defines obese');
});

test('ExtraTabs.jsx CounselingTab safely handles string or structured module types without crashing', () => {
  assert(extraTabsStr.includes("typeof mod === 'string'"));
  assert(extraTabsStr.includes("Array.isArray(mod.body)"));
});

test('ChartTabs.jsx getMostellerBsa converts lbs to kg and normalizes HR/SpO2', () => {
  assert(chartTabsStr.includes('0.45359237'));
  assert(chartTabsStr.includes('replace(/\\s*bpm$/i'));
  assert(chartTabsStr.includes('formatSpo2'));
});

// 5. Verify prompts.js
const promptsStr = fs.readFileSync(path.join(__dirname, '../src/lib/ai/prompts.js'), 'utf8');

test('prompts.js buildPatientInterviewPrompt does NOT contain Rule 33', () => {
  const interviewPromptEnd = promptsStr.indexOf('export function buildSoapGradingPrompt');
  const interviewSection = promptsStr.substring(0, interviewPromptEnd);
  assert(!interviewSection.includes('33. For Week 2 encounters'), 'Interview prompt does not contain Rule 33');
});

test('prompts.js buildSoapGradingPrompt contains Rule 32 enhancements, Rule 33, and Rule 34', () => {
  const soapSection = promptsStr.substring(promptsStr.indexOf('export function buildSoapGradingPrompt'));
  assert(soapSection.includes('32. For Week 3 encounters'), 'Soap prompt contains Rule 32');
  assert(soapSection.includes('Additional Week 3 Encounter Guidance'), 'Soap prompt contains Rule 32 enhancements');
  assert(soapSection.includes('33. For Week 2 encounters'), 'Soap prompt contains Rule 33');
  assert(soapSection.includes('34. For Week 5 encounters'), 'Soap prompt contains Rule 34');
  assert(soapSection.includes('Escitalopram 20 mg') && soapSection.includes('Aripiprazole 2 mg PO daily'));
  assert(soapSection.includes('recent cessation / 6 weeks abstinent'));
  assert(soapSection.includes('$4 generic prescription program'));
});

// 6. Week 5 Issue Report Regression Checks
test('Week 5 Sarah Mitchell: married/husband across rubrics+IK, nonrestorative sleep 1B.9, no prior quit 4C.4, Wed ~97% adherence, Thu CBT completed & DSM-5-TR recent cessation', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const rub = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/granular_rubrics.json'), 'utf8'));
  assert(!w5Cases[0].INTERVIEW_KNOWLEDGE.some(k => /single\s*\(/i.test(k.response)));
  assert(w5Cases[0].INTERVIEW_KNOWLEDGE.some(k => k.id === 'w5-sarah_m-tue_social' && k.response.includes('married and live with my husband')));
  assert(!JSON.stringify(w5Cases[1].PLAN_SECTIONS).includes('100% adherence (missed only 1 dose)'));
  assert(JSON.stringify(w5Cases[1].PLAN_SECTIONS).includes('97% adherence'));
  for (const dk of ['Week5_Patient_A_Tuesday', 'Week5_Patient_A_Wednesday', 'Week5_Patient_A_Thursday']) {
    const d1 = rub[dk].find(x => x.id === '1D.1');
    const d2 = rub[dk].find(x => x.id === '1D.2');
    assert(!d1.description.toLowerCase().includes('single') && d2.description.toLowerCase().includes('husband'));
  }
  assert(rub['Week5_Patient_A_Tuesday'].find(x => x.id === '1B.9').description.includes('inadequate, nonrestorative sleep'));
  assert(rub['Week5_Patient_A_Tuesday'].find(x => x.id === '4C.4').fullCredit.includes('no prior tobacco quit attempts'));
  assert(rub['Week5_Patient_A_Thursday'].find(x => x.id === '1B.20').description.includes('Completed all 8 CBT sessions'));
  assert(rub['Week5_Patient_A_Thursday'].find(x => x.id === '3C.14').fullCredit.includes('>=3 months'));
});

test('Week 5 Jessica Ramirez: no prior therapy, 3 PMH/meds, 6-wk follow-ups, Wed PHQ-9=8 & 100% adherence & quit date, Thu 4-wk abstinence & 16->8->3 trend & no CMP label trap', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const rub = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/granular_rubrics.json'), 'utf8'));
  const jTue = w5Cases[3], jWed = w5Cases[4], jThu = w5Cases[5];
  assert(jTue.INTERVIEW_KNOWLEDGE.some(k => k.id === 'w5-jessica_r-tue_ik_psychotherapy'));
  [jTue, jWed, jThu].forEach(c => assert(c.INTERVIEW_KNOWLEDGE.some(k => k.field === 'alcohol')));
  assert(!JSON.stringify(jWed).includes('16 to 9'));
  assert(!JSON.stringify(jWed.ASSESSMENT_CARDS).includes('PHQ-9 = 9'));
  assert(!JSON.stringify(jThu).includes('1-2 cigarettes'));
  assert(!JSON.stringify(jThu).includes('9 at 3-mo'));
  assert(JSON.stringify(jThu.OBJECTIVE_EXTRA).includes('8 at 6-wk follow-up'));
  assert(JSON.stringify(jThu.ASSESSMENT_CARDS).includes('GAD-7 = 2'));
  assert(rub['Week5_Patient_B_Tuesday'].find(x => x.id === '1C.10').description.includes('three EMR PMH diagnoses'));
  assert(rub['Week5_Patient_B_Tuesday'].find(x => x.id === '3D.8').fullCredit.includes('no prior psychotherapy'));
  assert(rub['Week5_Patient_B_Tuesday'].find(x => x.id === '4G.9').fullCredit.includes('6 weeks'));
  assert(rub['Week5_Patient_B_Wednesday'].find(x => x.id === '2B.10').description.includes('score: 8'));
  assert(rub['Week5_Patient_B_Wednesday'].find(x => x.id === '1B.13').fullCredit.includes('100% adherence'));
  assert(rub['Week5_Patient_B_Wednesday'].find(x => x.id === '3E.9').description.includes('within 2 weeks'));
  assert(rub['Week5_Patient_B_Wednesday'].find(x => x.id === '4G.1').fullCredit.includes('6-week follow-up'));
  assert(rub['Week5_Patient_B_Thursday'].find(x => x.id === '2B.10').fullCredit.includes('do NOT require CMP label'));
  assert(rub['Week5_Patient_B_Thursday'].find(x => x.id === '2B.13').description.includes('6-week follow-up (8)'));
  assert(rub['Week5_Patient_B_Thursday'].find(x => x.id === '1B.21').fullCredit.includes('4 weeks completely tobacco-free'));
});

test('Week 5 David Carter: zero cymbalta/esketamine, 8-12w trials, separated/brother support, Wed aripiprazole+6w+15/day, Thu CBT+remission+5 PMH+6w trend+GAD4', () => {
  const w5Cases = JSON.parse(patientsW5Str.substring(patientsW5Str.indexOf('['), patientsW5Str.lastIndexOf(']') + 1));
  const rub = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/granular_rubrics.json'), 'utf8'));
  const dTue = w5Cases[6], dWed = w5Cases[7], dThu = w5Cases[8];
  assert(!/cymbalta|esketamine/i.test(patientsW5Str));
  assert(!JSON.stringify(dTue).includes('PHQ-9 = 19'));
  assert(!JSON.stringify(dWed).includes('19 to 9'));
  assert(!JSON.stringify(dWed).includes('to 8 cigarettes'));
  assert(!JSON.stringify([dTue, dWed, dThu]).includes('down from 20') && !JSON.stringify([dTue, dWed, dThu]).includes('down from ~20'));
  assert(dWed.INTERVIEW_KNOWLEDGE.some(k => k.id === 'w5-david_c-wed_ik_cbt'));
  assert(dThu.INTERVIEW_KNOWLEDGE.some(k => k.id === 'w5-david_c-thu_ik_cbt'));
  assert(!JSON.stringify(dThu.OBJECTIVE_EXTRA).includes('3-mo'));
  assert(JSON.stringify(dThu.ASSESSMENT_CARDS).includes('GAD-7 = 4 today'));
  const wedRubStr = JSON.stringify(rub['Week5_Patient_C_Wednesday']);
  assert(!/esketamine/i.test(wedRubStr));
  assert(rub['Week5_Patient_C_Wednesday'].find(x => x.id === '1B.38').description.includes('Aripiprazole'));
  assert(rub['Week5_Patient_C_Wednesday'].find(x => x.id === '3D.6').fullCredit.includes('separated/living alone'));
  assert(rub['Week5_Patient_C_Wednesday'].find(x => x.id === '4G.1').fullCredit.includes('6-week follow-up'));
  assert(rub['Week5_Patient_C_Thursday'].find(x => x.id === '1C.10').fullCredit.includes('Tobacco Use Disorder'));
  assert(rub['Week5_Patient_C_Thursday'].find(x => x.id === '4A.7').fullCredit.includes('full clinical remission achieved'));
  assert(rub['Week5_Patient_C_Thursday'].find(x => x.id === '2C.3').description.includes('6-week'));
});

console.log(`\n=== SUMMARY: ${passCount} / ${totalTests} TESTS PASSED ===\n`);
if (passCount !== totalTests) {
  process.exit(1);
}

