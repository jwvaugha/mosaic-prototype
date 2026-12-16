import { useSyncExternalStore } from "react"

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

// The account default. Profile settings don't exist yet, so it's fixed
// (D1, resolved 2026-12-09: "DPAA-safe" is the default).
export const DEFAULT_STORAGE: StorageMode = "dpaa-safe"

export type CaseSetup = {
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
