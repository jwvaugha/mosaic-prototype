import { flagReasonLabel, sections, variable, type WorkupState } from "@/domain/workup"
import { normalBands, type Analysis, type NotAnalysed, type NumericResult, type UsedGroup } from "./model"
import { AGE, census, sex, STATURE } from "./scenarios"

// Run analysis in data entry leads to results. The model isn't hosted yet, so
// the numbers are made up: random, but plausible, and loosely tied to what
// was entered. More observations narrow the ranges and firm up the leading
// category; an estimate with none of the Regions it needs says "Not enough
// evidence". The run is kept for the tab, so a reload or a Back shows the
// same results.

export type Run = {
  seed: number
  // Where it was run from; its case page is the way back to the case.
  caseId?: string
  label: string
  ranAt: string
  used: UsedGroup[]
  notAnalysed: NotAnalysed[]
}

const KEY = "mosaic-proto:runs"
// Keyed by case id; "workup" for the demo Workup that has no case.
type Runs = Record<string, Run>

function read(): Runs {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}")
  } catch {
    return {}
  }
}

export function saveRun(key: string, run: Run) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...read(), [key]: run }))
  } catch {
    // ignore
  }
}

export function getRun(key: string | null | undefined): Run | undefined {
  return key ? read()[key] : undefined
}

// What went into the Analysis, from the Workup: every scored field, and every
// Skipped or flagged one that has no value.
export function runFromWorkup(state: WorkupState, label: string, caseId?: string): Run {
  const used: UsedGroup[] = []
  const notAnalysed: NotAnalysed[] = []
  for (const s of sections)
    for (const b of s.bones)
      for (const id of b.variableIds) {
        const f = state.fields[id]
        if (!f) continue
        const v = variable(id)
        const name = `${b.name} · ${v.name}`
        if (f.value !== null && !f.skipped) {
          let g = used.find((x) => x.region === s.region)
          if (!g) used.push((g = { region: s.region, variables: [] }))
          if (g.variables.some((x) => x.name === name)) continue
          g.variables.push({
            name,
            note: f.acknowledged
              ? `${f.value} ${v.unit ?? ""}, outside the usual range; confirmed`.replace(" ,", ",")
              : undefined,
          })
        } else if (f.skipped) notAnalysed.push({ name, region: s.region, reason: "Skipped" })
        else if (f.flag) {
          const why = flagReasonLabel(f.flag)
          notAnalysed.push({
            name,
            region: s.region,
            reason: why ? `Flagged: ${why}` : "Flagged",
          })
        }
      }
  return {
    seed: Math.floor(Math.random() * 2 ** 31),
    caseId,
    label,
    ranAt: new Date().toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    used,
    notAnalysed,
  }
}

// A small seeded generator, so one run always draws the same numbers.
function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AGE_REGIONS = ["Pelvis", "Thorax", "Dentition", "Upper limb", "Lower limb"]
const SEX_REGIONS = ["Cranium", "Mandible", "Pelvis", "Upper limb", "Lower limb"]
const STATURE_REGIONS = ["Lower limb", "Upper limb"]
const AFFINITY_REGIONS = ["Cranium", "Mandible", "Dentition", "Pelvis", "Lower limb", "Upper limb"]
const AFFINITY = [
  "White",
  "Hispanic or Latino",
  "Black or African American",
  "Asian",
  "Native Hawaiian or Pacific Islander",
  "American Indian or Alaska Native",
  "Middle Eastern or North African",
]

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

function numeric(
  lo: number,
  step: number,
  n: number,
  mean: number,
  sd: number,
  floor: number,
  ceil: number,
): NumericResult {
  return {
    kind: "numeric",
    lo,
    step,
    probs: normalBands(lo, step, n, mean, sd),
    estimate: mean,
    lower: Math.round(clamp(mean - 1.645 * sd, floor, ceil)),
    upper: Math.round(clamp(mean + 1.645 * sd, floor, ceil)),
    illustrative: true,
  }
}

const notEnough = (reason: string, wouldHelp: string[]) => ({
  kind: "not-enough" as const,
  reason,
  wouldHelp,
})

export function randomAnalysis(run: Run): Analysis {
  const r = rng(run.seed)
  const count = (regions: string[]) =>
    run.used.filter((g) => regions.includes(g.region)).reduce((n, g) => n + g.variables.length, 0)
  // 0 with one observation, near 1 from about 40.
  const strength = (n: number) => clamp(Math.log(1 + n) / Math.log(41), 0, 1)

  const nSex = count(SEX_REGIONS)
  const male = r() < 0.5
  const pMale = clamp(0.5 + (male ? 1 : -1) * (0.08 + 0.42 * strength(nSex) * (0.6 + 0.4 * r())), 0.02, 0.995)

  const nAge = count(AGE_REGIONS)
  const ageMean = 22 + r() * 58
  const ageSd = 5 + (1 - strength(nAge)) * 13

  const nStature = count(STATURE_REGIONS)
  const statureMean = (pMale > 0.5 ? 170 : 158) + (r() - 0.5) * 16
  const statureSd = 3 + (1 - strength(nStature)) * 6

  const nAffinity = count(AFFINITY_REGIONS)
  const lead = Math.floor(r() * 4)
  const weights = AFFINITY.map((_, i) => (i === lead ? 2 + 10 * strength(nAffinity) : 0.1 + r() * (i < 4 ? 1 : 0.2)))
  const total = weights.reduce((a, b) => a + b, 0)

  return {
    workupLabel: run.label,
    number: 1,
    ranAt: run.ranAt,
    estimates: {
      sex: {
        id: "sex",
        title: "Sex",
        result: nSex
          ? sex(pMale, true)
          : notEnough("No skull, pelvis or long-bone observations.", ["Pelvis", "Cranium"]),
      },
      age: {
        id: "age",
        title: "Age at death",
        unit: "years",
        result: nAge
          ? numeric(AGE.lo, AGE.step, 10, ageMean, ageSd, 15, 99)
          : notEnough("No pelvis, rib, dental or long-bone observations.", ["Pelvis", "Thorax"]),
      },
      affinity: {
        id: "affinity",
        title: "Population affinity",
        result: nAffinity
          ? census(
              AFFINITY.map((a, i) => [a, weights[i] / total]),
              true,
            )
          : notEnough("No skull, dental or long-bone observations.", ["Cranium", "Dentition"]),
      },
      stature: {
        id: "stature",
        title: "Stature",
        unit: "cm",
        result: nStature
          ? numeric(STATURE.lo, STATURE.step, 15, statureMean, statureSd, 130, 205)
          : notEnough("No long-bone measurements.", ["Lower limb", "Upper limb"]),
      },
    },
    used: run.used,
    notAnalysed: run.notAnalysed,
  }
}
