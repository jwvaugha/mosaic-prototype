import { useSyncExternalStore } from "react"
import type { CaseSetup } from "./case-store"

// The cases on the dashboard and case pages (Figma: MOSAIC-Wireframing,
// "Version 3 · Cases, archiving, deleting and re-running", flows 1, 4 and 5).
// Made up, as in the Figma. Both storage modes keep the same de-identified
// metadata (D1, 2026-12-03), so every case has counts, versions and a case
// page; they differ only in where the values and change notes live.
// Archiving and deleting last for this browser tab (sessionStorage).

// "server": Keep my case history on the server ("Saved in MOSAIC").
// "file": DPAA-safe, saved to a .mos file ("Saved as a file").
// "unsaved": DPAA-safe, not saved to a file yet (only in this browser).
export type Kept = "server" | "file" | "unsaved"

export type Version = {
  n: number
  status: "in-progress" | "analysed" | "deleted"
  // "1 Dec"; for a deleted version, when it was deleted.
  date: string
  // "Last edited", "Analysed", "Saved mid-entry"…
  dateLabel?: string
  regions: string[]
  observations: number
  // Since the version before; absent on the first.
  added?: number
  changed?: number
  removed?: number
  // Short note in the table, and the full change notes under it. For a
  // file-kept case these live in the file.
  note?: string
  changeNotes?: string
  // Regions this version added (green chips).
  newRegions?: string[]
}

export type DemoCase = {
  id: string
  label: string
  kept: Kept
  analyst: string
  created: string
  dictionary: string
  lastActivity: string
  // File-kept cases: the latest file.
  file?: string
  archived?: string
  // Newest first.
  versions: Version[]
  // The case set up in New case → Inventory.
  own?: boolean
}

const HEAD = ["Cranium", "Mandible", "Dentition"]
const ALL6 = [...HEAD, "Upper limb", "Pelvis", "Lower limb"]

const SEED: DemoCase[] = [
  {
    id: "a-024",
    label: "A-024",
    kept: "unsaved",
    analyst: "JV",
    created: "today",
    dictionary: "10.1.26",
    lastActivity: "today",
    versions: [{ n: 1, status: "in-progress", date: "10:42", dateLabel: "Last edited", regions: ["Cranium", "Mandible"], observations: 38 }],
  },
  {
    id: "a-016",
    label: "A-016",
    kept: "server",
    analyst: "JV",
    created: "3 Nov",
    dictionary: "10.1.26",
    lastActivity: "1 Dec",
    versions: [
      {
        n: 3,
        status: "in-progress",
        date: "1 Dec",
        dateLabel: "Last edited",
        regions: ALL6,
        observations: 206,
        added: 3,
        changed: 1,
        removed: 0,
        note: "Re-measured XCB after cleaning; added frontal breadths",
      },
      {
        n: 2,
        status: "analysed",
        date: "20 Nov",
        dateLabel: "Analysed",
        regions: ALL6,
        observations: 203,
        added: 142,
        changed: 0,
        removed: 0,
        note: "Postcranial remains recovered 18 Nov",
        changeNotes: "Postcranial remains recovered 18 Nov. Entered Upper limb, Pelvis and Lower limb.",
        newRegions: ["Upper limb", "Pelvis", "Lower limb"],
      },
      {
        n: 1,
        status: "analysed",
        date: "3 Nov",
        dateLabel: "Analysed",
        regions: HEAD,
        observations: 61,
        note: "First version: cranium, mandible and dentition",
      },
    ],
  },
  {
    id: "a-031",
    label: "A-031",
    kept: "file",
    analyst: "JV",
    created: "12 Nov",
    dictionary: "10.1.26",
    lastActivity: "22 Nov",
    file: "A-031_v2.mos",
    versions: [
      {
        n: 2,
        status: "analysed",
        date: "22 Nov",
        dateLabel: "Analysed",
        regions: [...HEAD, "Upper limb", "Pelvis"],
        observations: 158,
        added: 97,
        changed: 0,
        removed: 0,
        newRegions: ["Upper limb", "Pelvis"],
      },
      { n: 1, status: "analysed", date: "12 Nov", dateLabel: "Analysed", regions: HEAD, observations: 61 },
    ],
  },
  {
    id: "a-027",
    label: "A-027",
    kept: "file",
    analyst: "KW",
    created: "18 Nov",
    dictionary: "10.1.26",
    lastActivity: "18 Nov",
    file: "A-027_v1.mos",
    versions: [{ n: 1, status: "in-progress", date: "18 Nov", dateLabel: "Saved mid-entry", regions: HEAD, observations: 61 }],
  },
  {
    id: "a-009",
    label: "A-009",
    kept: "server",
    analyst: "JV",
    created: "2 Oct",
    dictionary: "10.1.26",
    lastActivity: "14 Oct",
    archived: "9 Dec",
    versions: [
      { n: 3, status: "analysed", date: "14 Oct", dateLabel: "Analysed", regions: ALL6, observations: 206, added: 12, changed: 2, removed: 0, note: "Re-scored the pubic symphysis" },
      { n: 2, status: "analysed", date: "8 Oct", dateLabel: "Analysed", regions: ALL6, observations: 194, added: 133, changed: 0, removed: 0, newRegions: ["Upper limb", "Pelvis", "Lower limb"] },
      { n: 1, status: "analysed", date: "2 Oct", dateLabel: "Analysed", regions: HEAD, observations: 61 },
    ],
  },
  {
    id: "a-002",
    label: "A-002",
    kept: "file",
    analyst: "JV",
    created: "18 Nov",
    dictionary: "10.1.26",
    lastActivity: "18 Nov",
    file: "A-002_v1.mos",
    archived: "2 Dec",
    versions: [{ n: 1, status: "in-progress", date: "18 Nov", dateLabel: "Saved mid-entry", regions: HEAD, observations: 61 }],
  },
]

// What changes in this tab: archived, unarchived and deleted cases, and
// deleted versions.
// Also the cases you started in New case → Inventory, newest first.
type Changes = {
  archived: Record<string, string | null>
  deletedCases: string[]
  deletedVersions: Record<string, number[]>
  own: CaseSetup[]
  // Own cases that ran an Analysis in data entry: Version 1 shows as analysed.
  analysed: Record<string, { date: string; observations: number }>
}

const KEY = "mosaic-proto:cases"
const EMPTY: Changes = { archived: {}, deletedCases: [], deletedVersions: {}, own: [], analysed: {} }

function read(): Changes {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") }
  } catch {
    return EMPTY
  }
}

let changes = read()
const listeners = new Set<() => void>()

function write(next: Changes) {
  changes = next
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

const TODAY = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })

export function archiveCase(id: string) {
  write({ ...changes, archived: { ...changes.archived, [id]: TODAY } })
}
export function unarchiveCase(id: string) {
  write({ ...changes, archived: { ...changes.archived, [id]: null } })
}
export function deleteCase(id: string) {
  write({ ...changes, deletedCases: [...changes.deletedCases, id] })
}
export function deleteVersion(id: string, n: number) {
  write({ ...changes, deletedVersions: { ...changes.deletedVersions, [id]: [...(changes.deletedVersions[id] ?? []), n] } })
}

export function markAnalysed(id: string, observations: number) {
  write({ ...changes, analysed: { ...changes.analysed, [id]: { date: TODAY, observations } } })
}

// Adds or updates a case started in New case → Inventory.
export function saveOwnCase(setup: CaseSetup) {
  write({ ...changes, own: [setup, ...changes.own.filter((c) => c.id !== setup.id)] })
}

// A case you started, as the dashboard shows it.
function ownCase(setup: CaseSetup): DemoCase {
  const ran = changes.analysed[setup.id!]
  return {
    id: setup.id!,
    label: setup.label,
    kept: setup.storage === "server" ? "server" : "unsaved",
    analyst: setup.analyst,
    created: "today",
    dictionary: "10.1.26",
    lastActivity: "today",
    own: true,
    versions: [
      {
        n: 1,
        status: ran ? "analysed" : "in-progress",
        date: ran ? ran.date : "today",
        dateLabel: ran ? "Analysed" : "Started",
        regions: setup.regions ?? [],
        observations: ran?.observations ?? 0,
      },
    ],
  }
}

function build(): DemoCase[] {
  return [...changes.own.map(ownCase), ...SEED]
    .filter((c) => !changes.deletedCases.includes(c.id))
    .map((c) => {
      const archived = c.id in changes.archived ? (changes.archived[c.id] ?? undefined) : c.archived
      const gone = changes.deletedVersions[c.id] ?? []
      const versions = c.versions.map((v) =>
        gone.includes(v.n) ? { n: v.n, status: "deleted" as const, date: TODAY, regions: [], observations: 0 } : v,
      )
      return { ...c, archived, versions }
    })
}

// Rebuilt only when something changes, so useSyncExternalStore gets a stable
// snapshot.
let snapshot: DemoCase[] = []
let snapshotFor: Changes | null = null
function getCases() {
  if (snapshotFor !== changes) {
    snapshot = build()
    snapshotFor = changes
  }
  return snapshot
}

function subscribe(l: () => void) {
  listeners.add(l)
  window.addEventListener("storage", l)
  return () => {
    listeners.delete(l)
    window.removeEventListener("storage", l)
  }
}

export function useCases() {
  return useSyncExternalStore(subscribe, getCases)
}

// The latest version that isn't deleted.
export function latest(c: DemoCase): Version | undefined {
  return c.versions.find((v) => v.status !== "deleted")
}

export function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}
