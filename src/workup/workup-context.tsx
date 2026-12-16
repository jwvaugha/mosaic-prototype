import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react"
import { useConfig } from "@/config/config-context"
import { initialState, reducer, type Action, type Focus, type WorkupState } from "@/domain/workup"
import { logEvent } from "@/lib/event-log"
import { PreviewProvider } from "./preview-context"

// Holds the Workup reducer and a registry of focus targets. Focus lives in
// state; whenever it changes, the matching DOM element is focused and
// scrolled into view. Rows report focus they receive from clicks back
// through `focus()`.

type WorkupContextValue = {
  state: WorkupState
  dispatch: (a: Action) => void
  register: (key: string) => (el: HTMLElement | null) => void
  // Puts DOM focus on a registered element now, e.g. after a click on a
  // row's label, where the browser wouldn't move focus by itself.
  focusNow: (key: string) => void
  // Puts DOM focus back on the stop in `state.focus` (a field, a bone header,
  // Continue), e.g. after a click in the reference panel took it away.
  refocus: () => void
}

const WorkupContext = createContext<WorkupContextValue | null>(null)

// A Morph field's focus target is its state group; focus goes to the
// selected state (or the first) so arrow keys and the preview start there.
function focusInto(el: HTMLElement) {
  // State and chip groups (Radix ToggleGroup) go to their chosen item, or
  // the first, so arrow keys and the preview start there.
  const target =
    el.dataset.slot === "toggle-group"
      ? (el.querySelector<HTMLElement>('[aria-checked="true"]') ?? el.querySelector<HTMLElement>('[data-slot="toggle-group-item"]') ?? el)
      : el
  target.focus({ preventScroll: true })
}

const SAVED = "mosaic-proto:workup:"

function readSaved(key: string, version?: string): WorkupState | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SAVED + key) ?? "null") as { version?: string; state: WorkupState } | null
    return s && s.version === version ? { ...s.state, noteEditor: null } : null
  } catch {
    return null
  }
}

export function focusKey(f: Focus): string | null {
  if (!f) return null
  if (f.kind === "field") return f.id
  if (f.kind === "continue") return `continue:${f.section}`
  return `${f.kind}:${f.id}`
}

// `persistKey`: a case's Workup keeps what was entered for the tab, so leaving
// it (for results, the case page or the dashboard) and coming back finds it
// as it was. `version` says which Test mode setup it belongs to; another
// setup, or Start again, starts fresh.
export function WorkupProvider({
  children,
  persistKey,
  version,
}: {
  children: ReactNode
  persistKey?: string
  version?: string
}) {
  const { config } = useConfig()
  const [state, rawDispatch] = useReducer(reducer, null, () => {
    const saved = persistKey ? readSaved(persistKey, version) : null
    return saved ?? initialState(config.seed, config.start, config.refStartsOn)
  })
  useEffect(() => {
    if (!persistKey) return
    try {
      sessionStorage.setItem(SAVED + persistKey, JSON.stringify({ version, state }))
    } catch {
      // ignore
    }
  }, [persistKey, version, state])
  const elements = useRef(new Map<string, HTMLElement>())

  const dispatch = useCallback(
    (a: Action) => {
      if (a.type !== "focus") {
        logEvent({ kind: "action", name: a.type, field: "id" in a ? a.id : undefined, mode: config.incompletion })
      }
      rawDispatch(a)
    },
    [config.incompletion],
  )

  const key = focusKey(state.focus)
  const currentKey = useRef(key)
  currentKey.current = key

  // Elements just detached, so a re-attach can tell a swap from a re-render.
  const detached = useRef(new Map<string, HTMLElement>())

  const register = useCallback(
    (k: string) => (el: HTMLElement | null) => {
      if (!el) {
        const prev = elements.current.get(k)
        if (prev) detached.current.set(k, prev)
        elements.current.delete(k)
        return
      }
      const prev = detached.current.get(k)
      detached.current.delete(k)
      elements.current.set(k, el)
      // A row can swap its focus target while focused (Skip ↔ un-Skip);
      // keep focus on the replacement instead of dropping it to <body>.
      // Only on a real swap: a re-render re-attaches the same element, and
      // pulling focus back then would steal a mouse press on another control
      // mid-click (Continue, 2026-11-18 feedback).
      if (prev && prev !== el && k === currentKey.current && (!document.activeElement || document.activeElement === document.body)) {
        focusInto(el)
      }
    },
    [],
  )

  useEffect(() => {
    if (!key) return
    const el = elements.current.get(key)
    if (!el) return
    if (el !== document.activeElement && !el.contains(document.activeElement)) {
      focusInto(el)
    }
    el.closest("[data-variable], [data-continue], [data-bone]")?.scrollIntoView({ block: "nearest" })
  }, [key, state.section])

  const focusNow = useCallback((k: string) => {
    const el = elements.current.get(k)
    if (el && el !== document.activeElement && !el.contains(document.activeElement)) focusInto(el)
  }, [])

  const refocus = useCallback(() => {
    if (currentKey.current) focusNow(currentKey.current)
  }, [focusNow])

  return (
    <WorkupContext.Provider value={{ state, dispatch, register, focusNow, refocus }}>
      <PreviewProvider>{children}</PreviewProvider>
    </WorkupContext.Provider>
  )
}

export function useWorkup() {
  const ctx = useContext(WorkupContext)
  if (!ctx) throw new Error("useWorkup needs a WorkupProvider")
  return ctx
}
