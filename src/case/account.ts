import { useSyncExternalStore } from "react"
import type { StorageMode } from "./case-store"

// The account made in the onboarding flow (Figma: "Explorations: Onboarding
// Flow" 01–05, updated for D7 on 2026-12-09: Clerk, self-registration, no
// approval step, one free account type). Nothing leaves the browser: sign-in
// is pretend, and this lives in sessionStorage for the tab.

export type Account = {
  name: string
  email: string
  affiliation: string
  role: string
  title: string
  verified: boolean
  // Terms version and when it was accepted (ONB-02, #40).
  terms?: { version: string; at: string }
  defaultStorage?: StorageMode
  // A brand-new account sees an empty dashboard and the welcome dialog.
  fresh: boolean
  welcomed: boolean
}

export const TERMS_VERSION = "0.1 (placeholder)"

const KEY = "mosaic-proto:account"
let current: Account | null = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Account | null
  } catch {
    return null
  }
})()
const listeners = new Set<() => void>()

export function setAccount(next: Account | null) {
  current = next
  try {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next))
    else sessionStorage.removeItem(KEY)
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

export function updateAccount(patch: Partial<Account>) {
  if (current) setAccount({ ...current, ...patch })
}

export function getAccount() {
  return current
}

export function useAccount() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}

// Affiliations for the type-ahead. A placeholder list: the real one would
// come from an institution directory. "Independent…" covers practitioners
// with no institution (2026-12-02).
export const AFFILIATIONS = [
  "Independent practitioner or researcher",
  "Michigan State University",
  "University of Illinois Urbana-Champaign",
  "University of North Texas Health Science Center",
  "University of Nevada, Reno",
  "Defense POW/MIA Accounting Agency",
  "Harris County Institute of Forensic Sciences",
  "King County Medical Examiner's Office",
]

// Placeholder: Andie is sending the role list (2026-12-02).
export const ROLES = ["Practitioner", "Researcher", "Student", "Instructor", "Other"]
