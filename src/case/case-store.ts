import { useSyncExternalStore } from "react"
import { getAccount } from "./account"

// The case a tester sets up in New case → Inventory, before data entry
// (Figma: MOSAIC-Wireframing, "In context: Inventory → Data entry", 00–01b).
// It lives in sessionStorage, so a reload keeps it and a new tab starts over.
// Nothing here is sent anywhere: the prototype has no server.

export type StorageMode = "dpaa-safe" | "server"

export const STORAGE_MODES: Record<StorageMode, { name: string; line: string; detail: string }> = {
  "dpaa-safe": {
    name: "DPAA-safe",
    line: "Your values and results stay in this browser and in .mos files you download.",
    detail:
      "Your values, notes and results stay in this browser and in .mos files you download. MOSAIC keeps only de-identified details: the case label, dates and counts.",
  },
  server: {
    name: "Keep my case history on the server",
    line: "This case and its Analyses are saved to your account.",
    detail: "This case and its Analyses are saved to your account, so you can reopen them from any computer.",
  },
}

// The account default, chosen at first sign-in (ONB-03); "DPAA-safe" when
// there's no account (D1, resolved 2026-12-09).
export function defaultStorage(): StorageMode {
  return getAccount()?.defaultStorage ?? "dpaa-safe"
}

export type CaseSetup = {
  // Set at Continue on New case; the dashboard lists the case under it.
  id?: string
  label: string
  // True while the label is still MOSAIC's own (CASE-01: auto by default,
  // the user can type their own, e.g. the lab's case number).
  autoLabel: boolean
  analyst: string
  storage: StorageMode
  // Regions ticked at Inventory; null until the Inventory is done.
  regions: string[] | null
}

const KEY = "mosaic-proto:case"

// The auto-label pattern isn't designed yet (CASE-01 "Still to design");
// this is a placeholder of the right kind: short, sequential, no case data.
export function autoLabel(now = new Date()): string {
  const n = 17 + (now.getMinutes() % 20)
  return `M-${now.getFullYear()}-${String(n).padStart(3, "0")}`
}

let current: CaseSetup | null = read()
const listeners = new Set<() => void>()

function read(): CaseSetup | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as CaseSetup) : null
  } catch {
    return null
  }
}

export function setCase(next: CaseSetup | null) {
  current = next
  try {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Blocked storage: the case still lasts until the page reloads.
  }
  listeners.forEach((l) => l())
}

export function updateCase(patch: Partial<CaseSetup>) {
  if (current) setCase({ ...current, ...patch })
}

export function getCase() {
  return current
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useCase() {
  return useSyncExternalStore(subscribe, getCase)
}

// The Workup open in data entry (#/workup): the new case from Inventory, or a
// dashboard case opened with Resume editing. Kept apart from the setup, so
// opening a dashboard case doesn't overwrite the case you set up.
export type OpenWorkup = {
  // The dashboard case it belongs to; its case page is the way back.
  caseId?: string
  label: string
  regions: string[]
  // Footer save status.
  saveStatus: string
}

const OPEN_KEY = "mosaic-proto:open-workup"
let open: OpenWorkup | null = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? "null") as OpenWorkup | null
  } catch {
    return null
  }
})()

export function setOpenWorkup(next: OpenWorkup) {
  open = next
  try {
    sessionStorage.setItem(OPEN_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

export function getOpenWorkup() {
  return open
}

export function useOpenWorkup() {
  return useSyncExternalStore(subscribe, () => open)
}
