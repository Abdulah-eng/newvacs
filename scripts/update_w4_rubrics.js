const fs = require('fs');
const path = require('path');

const rubricsPath = path.join(__dirname, '../src/data/granular_rubrics.json');
const rubrics = JSON.parse(fs.readFileSync(rubricsPath, 'utf8'));
const filePath = path.join(__dirname, '..', 'src', 'data', 'granular_rubrics.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

// Helper
function updateItem(key, id, updater) {
  const rub = rubrics[key];
  if (!rub) {
    console.error(`Rubric key not found: ${key}`);
    return;
  }
  const item = rub.find(x => x.id === id);
  if (!item) {
    console.error(`Item ${id} not found in ${key}`);
    return;
  }
  updater(item);
  function updateItem(caseKey, id, patch) {
    const arr = data[caseKey];
    if (!arr) throw new Error('Missing case ' + caseKey);
    const item = arr.find(x => x.id === id);
    if (!item) throw new Error(`Missing item ${id} in ${caseKey}`);
    Object.assign(item, patch);
  }

  // 1. Week4_Patient_A_Tuesday
  updateItem('Week4_Patient_A_Tuesday', '2A.5', item => {
    item.fullCredit = "States SpO2 98% (with or without 'on room air')";
    // Week4_Patient_A_Tuesday
    updateItem('Week4_Patient_A_Tuesday', '1E.12', {
      description: 'States Tdap status (last documented approximately 9 years ago; not yet overdue, due in ~1 year)',
      fullCredit: 'States Tdap last documented approximately 9 years ago (up to date / due within ~1 year, not overdue)',
      halfCredit: 'States Tdap due within ~1 year or status without specifying ~9 years'
    });
    updateItem('Week4_Patient_A_Tuesday', '3D.5', item => {
      item.fullCredit = "States preventive care optimization remains appropriate / indicated / recommended";
      updateItem('Week4_Patient_A_Tuesday', '3D.4', {
        description: 'Identifies Tdap as up to date for now (~9 years ago) and due for booster in ~1 year',
        fullCredit: 'Identifies Tdap as due for future update in ~1 year (not currently overdue)'
      });

      // 2. Week4_Patient_A_Thursday
      updateItem('Week4_Patient_A_Thursday', '1A.9', item => {
        item.description = "Spironolactone continued (active GDMT pillar)";
        item.fullCredit = "States spironolactone 25 mg daily continued / active GDMT pillar (with or without 'recently added')";
        // Week4_Patient_A_Wednesday
        updateItem('Week4_Patient_A_Wednesday', 'W4-A-WED-O3', {
          description: 'Documents weight 101 kg (down 1 kg from 102 kg baseline)'
        });
        updateItem('Week4_Patient_A_Thursday', '3A.19', item => {
          item.description = "Spironolactone evaluated as active GDMT pillar / MRA therapy";
          item.fullCredit = "States spironolactone active/continued as MRA pillar of GDMT (with or without 'recently added')";
          updateItem('Week4_Patient_A_Wednesday', 'W4-A-WED-O4', {
            description: 'Documents NT-proBNP 165 pg/mL (follow-up NT-proBNP assay; distinct from baseline BNP 320 pg/mL)'
          });
          updateItem('Week4_Patient_A_Thursday', '2A.5', item => {
            item.fullCredit = "States 98% (with or without 'on room air')";
            updateItem('Week4_Patient_A_Wednesday', 'W4-A-WED-O7', {
              description: 'Notes positive trend: baseline BNP 320 pg/mL with follow-up NT-proBNP 165 pg/mL (noting different assays), weight down 1 kg (102 -> 101 kg), edema resolved'
            });
            updateItem('Week4_Patient_A_Thursday', '3A.6', item => {
              item.description = "Cardiac biomarker improvement documented (NT-proBNP 165 → 92 pg/mL, or baseline BNP 320)";
              item.fullCredit = "States NT-proBNP improved to 92 pg/mL (from 165 pg/mL, or notes overall improvement from baseline BNP 320 pg/mL)";
              updateItem('Week4_Patient_A_Wednesday', 'W4-A-WED-S11', {
                description: 'Notes father with HTN and MI at age 62, and mother with HTN and T2DM (no unsupported CAD/HF in father)'
              });
              updateItem('Week4_Patient_A_Thursday', '3B.7', item => {
                item.fullCredit = "States BP within acceptable range for current ARNi and beta-blocker dosing (or specifically names sacubitril/valsartan and metoprolol succinate)";
                item.halfCredit = "Vaguely states BP acceptable for medications without referencing drug classes (ARNi/beta-blocker) or specific agents";
              });

              // 3. Week4_Patient_B_Tuesday
              updateItem('Week4_Patient_B_Tuesday', '2A.6', item => {
                item.fullCredit = "States 98% (with or without 'on room air')";
                // Week4_Patient_A_Thursday
                updateItem('Week4_Patient_A_Thursday', '1C.11', {
                  description: 'Family history limited to paternal and maternal elements per note (Father: MI at age 62, HTN; Mother: HTN, T2DM)',
                  fullCredit: 'Documents accurate family history as presented without adding unsupported conditions (no speculative paternal CAD/HF)',
                  zeroCredit: '—'
                });
                updateItem('Week4_Patient_B_Tuesday', '3B.13', item => {
                  item.fullCredit = "States adherence improvement, access intervention, or patient education as immediate priorities across note";
                  updateItem('Week4_Patient_A_Thursday', '2C.2', {
                    description: 'Cardiac biomarker trend identified (baseline BNP 320 pg/mL; follow-up NT-proBNP 165 -> 92 pg/mL, noting assay difference)',
                    fullCredit: 'States NT-proBNP improved from 165 to 92 pg/mL and overall clinical improvement from baseline BNP 320 pg/mL while distinguishing BNP vs NT-proBNP assays',
                    halfCredit: 'States biomarker improvement without distinguishing assays or missing values'
                  });

                  // 4. Week4_Patient_B_Wednesday
                  updateItem('Week4_Patient_B_Wednesday', '2A.6', item => {
                    item.fullCredit = "States 98% (with or without 'on room air')";
                    // Week4_Patient_B_Tuesday
                    updateItem('Week4_Patient_B_Tuesday', '1B.12', {
                      description: "Initial self-report: taking medications 'for the most part' (or acknowledges adherence difficulty / missed doses due to cost)",
                      fullCredit: "States initial self-report of taking medications 'for the most part' / mostly, or acknowledges missed doses / adherence difficulty due to cost",
                      zeroCredit: '—'
                    });
                    updateItem('Week4_Patient_B_Wednesday', '3A.17', item => {
                      item.fullCredit = "States no decompensation or clinical deterioration noted (with or without referencing apixaban hold or missed doses)";

                      // Week4_Patient_B_Wednesday
                      updateItem('Week4_Patient_B_Wednesday', '1B.17', {
                        description: 'Denies major bleeding, ED visits, and hospitalizations',
                        fullCredit: 'States patient denies all three: major bleeding, ED visits, and hospitalizations',
                        halfCredit: 'States denies one or two of the three (major bleeding, ED visits, hospitalizations)'
                      });
                      updateItem('Week4_Patient_B_Wednesday', '3C.2', item => {
                        item.fullCredit = "States patient has knowledge gaps regarding AF stroke risk, anticoagulation, or distinguishing minor bruising from major bleeding";
                        updateItem('Week4_Patient_B_Wednesday', '2C.6', {
                          description: 'Stable renal function (eGFR 73 mL/min/1.73m², SCr 0.90 mg/dL) supports continued apixaban 5 mg BID dosing without renal dose reduction (meets 0 of 3 AFib reduction criteria: age 68 <80, wt 84 kg >60, SCr 0.90 <1.5)',
                          fullCredit: 'Documents stable renal function / eGFR 73 (and/or 0 of 3 dose-reduction criteria met) supporting full-dose apixaban 5 mg BID'
                        });
                        updateItem('Week4_Patient_B_Wednesday', '3A.15', {
                          description: 'Guideline basis: DOACs preferred over VKAs for nonvalvular AF; supports apixaban continuation (2023 ACC/AHA/ACCP/HRS Atrial Fibrillation Guideline)'
                        });

                        // 5. Week4_Patient_B_Thursday
                        updateItem('Week4_Patient_B_Thursday', '3E.3', item => {
                          item.description = "Shingrix series status (dose #2 administered today / series completed, or prior dose #1 done)";
                          item.fullCredit = "States Shingrix dose #2 administered today / completed (or notes prior dose #1 done, dose #2 given today/pending)";
                          // Week4_Patient_B_Thursday
                          updateItem('Week4_Patient_B_Thursday', '1B.19', {
                            description: 'Identifies bleeding warning signs and symptoms that warrant medical evaluation',
                            fullCredit: 'States patient can identify bleeding warning signs warranting medical evaluation'
                          });
                          updateItem('Week4_Patient_B_Thursday', '3E.4', item => {
                            item.description = "Tdap booster status (administered today / prior care gap closed)";
                            item.fullCredit = "States Tdap booster administered today / gap closed (or identifies Tdap prior gap addressed)";
                            updateItem('Week4_Patient_B_Thursday', '1E.20', {
                              description: 'Shingrix: dose #1 completed; dose #2 administered today',
                              fullCredit: 'States Shingrix dose #1 completed and dose #2 administered today',
                              halfCredit: 'States Shingrix status without both dose #1 and dose #2 details'
                            });
                            updateItem('Week4_Patient_B_Thursday', '3E.5', item => {
                              item.description = "Preventive care / immunization maintenance (Tdap administered today; routine schedule)";
                              item.fullCredit = "States Tdap administered today / gaps closed, or plans routine preventive maintenance at future visits";
                              updateItem('Week4_Patient_B_Thursday', '1E.21', {
                                description: 'Tdap: booster administered today',
                                fullCredit: 'States Tdap booster administered today'
                              });
                              updateItem('Week4_Patient_B_Thursday', '2A.7', item => {
                                item.fullCredit = "States 98% (with or without 'on room air')";
                                updateItem('Week4_Patient_B_Thursday', '1G.4', {
                                  description: 'Goal: staying stable / understanding chronic management of atrial fibrillation and HFrEF',
                                  fullCredit: 'States goal of staying stable / out of hospital OR understanding chronic disease management',
                                  zeroCredit: '—'
                                });
                                updateItem('Week4_Patient_B_Thursday', '3C.5', item => {
                                  item.fullCredit = "Links improved access/copay assistance to restored adherence anywhere in note";
                                  updateItem('Week4_Patient_B_Thursday', '3B.7', {
                                    description: 'HFrEF pharmacotherapy assessment: current 3-pillar regimen stable OR guideline-directed optimization (e.g., adding MRA such as spironolactone, or titrating sacubitril/valsartan 49/51 mg BID toward target 97/103 mg BID as tolerated)',
                                    fullCredit: 'States current 3-pillar GDMT is stable/continued OR appropriately recommends guideline-directed HFrEF optimization (e.g., adding MRA such as spironolactone given K 4.4 / eGFR 72, or titrating sacubitril/valsartan toward target dose 97/103 mg BID)',
                                    zeroCredit: '—'
                                  });
                                  updateItem('Week4_Patient_B_Thursday', '3D.6', item => {
                                    item.fullCredit = "Links education/confidence to restored adherence anywhere in note";
                                  });

                                  // 6. Week4_Patient_C_Tuesday
                                  updateItem('Week4_Patient_C_Tuesday', '1B.13', item => {
                                    item.description = "Denies lower extremity edema / peripheral edema";
                                    item.fullCredit = "Denies lower extremity edema or peripheral edema";
                                    // Week4_Patient_C_Tuesday
                                    updateItem('Week4_Patient_C_Tuesday', '1B.19', {
                                      fullCredit: 'States patient independently researched renal effects of medications',
                                      zeroCredit: '—'
                                    });
                                    updateItem('Week4_Patient_C_Tuesday', '1B.21', item => {
                                      item.fullCredit = "States spouse (wife) or family shares concern about medications worsening kidney function or dialysis";
                                      updateItem('Week4_Patient_C_Tuesday', '1B.20', {
                                        fullCredit: 'States patient considered stopping spironolactone but made no changes',
                                        zeroCredit: '—'
                                      });
                                      updateItem('Week4_Patient_C_Tuesday', '4B.8', item => {
                                        item.fullCredit = "States discuss BP control as kidney-protective anywhere in note";
                                        updateItem('Week4_Patient_C_Tuesday', '5B.3', {
                                          fullCredit: 'No internal contradictions identified (do not penalize VACS-supplied Assessment heading text)',
                                          zeroCredit: '—'
                                        });
                                        updateItem('Week4_Patient_C_Tuesday', '4B.9', item => {
                                          item.fullCredit = "States discuss diabetes management as kidney-protective anywhere in note";
                                        });

                                        // 7. Week4_Patient_C_Wednesday
                                        updateItem('Week4_Patient_C_Wednesday', '3C.10', item => {
                                          item.description = "States apixaban does not require dose adjustment per standard AF criteria or supported in CKD 3b";
                                          item.fullCredit = "States standard apixaban dose (5 mg BID) continues without reduction using standard AF criteria (meets only 1 of 3: SCr) and/or noting CKD Stage 3b does not require dose reduction";
                                          // Week4_Patient_C_Wednesday
                                          updateItem('Week4_Patient_C_Wednesday', '1G.8', {
                                            description: 'Patient misconception (friend received injectable heparin/LMWH bridging before surgery) is identified as requiring correction',
                                            fullCredit: "Identifies friend's bridging misconception as requiring correction (or notes patient expresses uncertainty and seeks clarification)"
                                          });
                                          updateItem('Week4_Patient_C_Wednesday', '4C.7', item => {
                                            item.description = "States apixaban does not require dose adjustment per standard dose-reduction criteria or supported in CKD 3b";
                                            item.fullCredit = "States apixaban does not require dose adjustment per standard dose-reduction criteria or supported in CKD 3b";
                                            updateItem('Week4_Patient_C_Wednesday', '3C.10', {
                                              description: 'States apixaban 5 mg BID does not require dose reduction per standard AFib dose-reduction criteria (meets only 1 of 3: SCr >=1.5; age 76 <80 yrs, wt 82 kg >60 kg) and is supported in CKD 3b',
                                              fullCredit: 'States standard apixaban dose (5 mg BID) continues without reduction using standard AF criteria (meets only 1 of 3: SCr) and/or noting CKD Stage 3b supports safe continuation'
                                            });
                                            updateItem('Week4_Patient_C_Wednesday', '3D.2', item => {
                                              item.fullCredit = "States patient actively participates / engaged in shared healthcare decisions";
                                              updateItem('Week4_Patient_C_Wednesday', '4B.8', {
                                                description: 'States empagliflozin provides dual benefit for HFrEF and CKD (acceptable: dapagliflozin as SGLT2i alternative per 2022 AHA/ACC/HFSA HF guideline; periprocedural AFib management per 2023 ACC/AHA/ACCP/HRS AFib guideline)'
                                              });
                                              updateItem('Week4_Patient_C_Wednesday', '4C.7', {
                                                description: 'States apixaban 5 mg BID does not require dose adjustment per standard AFib dose-reduction criteria (meets only 1 of 3 criteria: SCr >=1.5; age 76 <80 yrs, wt 82 kg >60 kg) and is supported in CKD 3b',
                                                fullCredit: 'States apixaban 5 mg BID does not require dose adjustment per standard AFib dose-reduction criteria (1 of 3 met: SCr) and is supported in CKD 3b'
                                              });

                                              // 8. Week4_Patient_C_Thursday
                                              updateItem('Week4_Patient_C_Thursday', '2C.6', item => {
                                                item.description = "Hgb 13.3 g/dL stable with no significant decline / above bleeding concern";
                                                item.fullCredit = "States Hgb 13.3 g/dL is stable (vs 13.4 g/dL), no significant decline, or above clinical bleeding threshold";
                                                // Week4_Patient_C_Thursday
                                                updateItem('Week4_Patient_C_Thursday', '3A.15', {
                                                  description: 'Apixaban 5 mg BID identified as current agent (acceptable DOACs for nonvalvular AFib without APS: apixaban 5 mg BID, rivaroxaban 20 mg daily, dabigatran 150 mg BID, edoxaban 60 mg daily — 2023 ACC/AHA/ACCP/HRS Atrial Fibrillation Guideline; DOACs recommended over VKAs)'
                                                });
                                                updateItem('Week4_Patient_C_Thursday', '4B.8', item => {
                                                  item.fullCredit = "States GDMT complete / well tolerated, or continues documented 4-pillar GDMT regimen";
                                                  updateItem('Week4_Patient_C_Thursday', '4A.1', {
                                                    description: 'Continue apixaban 5 mg PO BID (acceptable DOAC alternatives per 2023 ACC/AHA/ACCP/HRS Atrial Fibrillation Guideline for nonvalvular AFib without APS: rivaroxaban 20 mg daily, dabigatran 150 mg BID, edoxaban 60 mg daily; VKAs recommended over DOACs for mechanical valves or moderate-to-severe mitral stenosis)'
                                                  });

                                                  // Save rubrics
                                                  fs.writeFileSync(rubricsPath, JSON.stringify(rubrics, null, 2) + '\n', 'utf8');

                                                  // Verify point sums
                                                  const w4Keys = Object.keys(rubrics).filter(k => k.startsWith('Week4_'));
                                                  let all100 = true;
                                                  // Verify sums
                                                  const w4Keys = Object.keys(data).filter(k => k.startsWith('Week4_'));
                                                  for (const k of w4Keys) {
                                                    const sum = rubrics[k].reduce((acc, x) => acc + x.points, 0);
                                                    console.log(`${k} -> Sum: ${sum.toFixed(2)} (${rubrics[k].length} items)`);
                                                    if (Math.abs(sum - 100.0) > 0.001) {
                                                      all100 = false;
                                                      const sum = data[k].reduce((s, it) => s + Number(it.points || 0), 0);
                                                      console.log(`${k}: ${data[k].length} items, sum = ${sum.toFixed(2)}`);
                                                      if (Math.abs(sum - 100) > 0.001) {
                                                        throw new Error(`Invalid sum for ${k}: ${sum}`);
                                                      }
                                                    }
                                                    if (!all100) {
                                                      console.error('ERROR: Some Week 4 rubrics do not sum to 100.00!');
                                                      process.exit(1);
                                                    } else {
                                                      console.log('SUCCESS: All Week 4 rubrics sum to 100.00 exactly!');
                                                    }

                                                    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
                                                    console.log('Successfully updated Week 4 rubrics.');
