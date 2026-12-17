const SECTION_PREFIXES = {
  1: 'subjective',
  2: 'objective',
  3: 'assessment',
  4: 'plan',
  5: 'doc_quality',
}

/**
 * Compute per-section scores & itemized rubric audit rows from granularRubric + deductions.
 */
export function buildRubricScoreBreakdown(granularRubric = [], deductions = []) {
  const byId = new Map()
  for (const d of deductions || []) {
    if (d?.id) byId.set(String(d.id).trim(), d)
  }

  const sectionTotals = {
    subjective: { max: 0, lost: 0, earned: 0 },
    objective: { max: 0, lost: 0, earned: 0 },
    assessment: { max: 0, lost: 0, earned: 0 },
    plan: { max: 0, lost: 0, earned: 0 },
    doc_quality: { max: 0, lost: 0, earned: 0 },
  }

  const itemized = []
  let totalPossible = 0

  for (const item of granularRubric || []) {
    const id = String(item.id || '')
    const secKey = SECTION_PREFIXES[Number(id[0])] || 'plan'
    const maxPts = Number(item.points) || 0
    totalPossible += maxPts
    sectionTotals[secKey].max += maxPts

    const ded = byId.get(id)
    if (ded) {
      const dedMax = Number(ded.max_points ?? maxPts) || maxPts
      const awarded = Math.max(0, Math.min(dedMax, Number(ded.awarded_points) || 0))
      const lost = Math.max(0, Math.round((dedMax - awarded) * 100) / 100)
      sectionTotals[secKey].lost += lost
      if (lost > 0) {
        itemized.push({
          id,
          section: secKey,
          description: item.description || ded.reason || id,
          max_points: dedMax,
          awarded_points: awarded,
          points_lost: lost,
          reason: ded.reason || '',
          status: awarded > 0 ? 'partial' : 'missed',
        })
      }
    }
  }

  for (const ded of deductions || []) {
    const id = String(ded?.id || '').trim()
    if (!id || itemized.some((x) => x.id === id)) continue
    const dedMax = Number(ded.max_points) || 0
    const awarded = Math.max(0, Number(ded.awarded_points) || 0)
    const lost = Math.max(0, Math.round((dedMax - awarded) * 100) / 100)
    if (lost > 0) {
      const secKey = SECTION_PREFIXES[Number(id[0])] || 'plan'
      sectionTotals[secKey].lost += lost
      itemized.push({
        id,
        section: secKey,
        description: ded.reason || id,
        max_points: dedMax,
        awarded_points: awarded,
        points_lost: lost,
        reason: ded.reason || '',
        status: awarded > 0 ? 'partial' : 'missed',
      })
    }
  }

  const scaleTargets = {
    subjective: 20,
    objective: 20,
    assessment: 25,
    plan: 30,
    doc_quality: 5,
  }

  const sectionScores = {}
  for (const [sec, stats] of Object.entries(sectionTotals)) {
    stats.earned = Math.max(0, Math.round((stats.max - stats.lost) * 100) / 100)
    const ratio = stats.max > 0 ? stats.earned / stats.max : 1
    sectionScores[sec] = Math.round(ratio * scaleTargets[sec] * 10) / 10
  }

  return {
    sectionScores,
    sectionTotals,
    totalPossible: Math.round(totalPossible * 10) / 10,
    rubricItemCount: (granularRubric || []).length,
    deductionCount: itemized.length,
    itemized,
  }
}
