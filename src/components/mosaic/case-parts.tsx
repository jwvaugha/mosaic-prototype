import { CloudCheck, FileText, TriangleAlert } from "lucide-react"
import { planned } from "@/lib/planned"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { setOpenWorkup } from "@/case/case-store"
import type { DemoCase, Kept, Version } from "@/case/cases"
import { loadConfig, saveConfig } from "@/config/test-config"
import { sections } from "@/domain/workup"
import { storedOrder } from "@/workup/rail-context"
import { cn } from "@/lib/utils"

// Pieces shared by the dashboard, the archived list and the case pages.

export const KEPT: Record<Kept, { badge: string; icon: typeof CloudCheck; meta: string }> = {
  server: { badge: "Saved in MOSAIC", icon: CloudCheck, meta: "" },
  file: { badge: "Saved as a file", icon: FileText, meta: "data only in your file" },
  // A warning state, not a place (2026-12-09).
  unsaved: { badge: "Not saved to a file yet", icon: TriangleAlert, meta: "only in this browser until you save it" },
}

export function StorageBadge({ kept }: { kept: Kept }) {
  const { badge, icon: Icon } = KEPT[kept]
  return (
    <Badge variant="outline" className={cn("font-normal text-muted-foreground", kept === "unsaved" && "border-warning/50 text-foreground")}>
      <Icon /> {badge}
    </Badge>
  )
}

export function StatusBadge({ v }: { v: Version }) {
  if (v.status === "analysed")
    return <Badge className="bg-success/10 font-normal text-success">Analysed</Badge>
  return <Badge className="bg-primary/5 font-normal text-primary">In progress</Badge>
}

// Opens a case's Workup in data entry. The prototype has no stored values for
// the made-up cases, so they open the "midway" scenario on their Regions; the
// case you set up opens where Inventory left it.
export function openWorkup(c: DemoCase) {
  const v = c.versions.find((x) => x.status !== "deleted")!
  const regions = c.own ? v.regions : storedOrder().filter((r) => v.regions.includes(r))
  const first = regions.flatMap((r) => sections.filter((s) => s.region === r))[0]
  setOpenWorkup({
    caseId: c.id,
    label: c.label,
    regions,
    saveStatus:
      c.kept === "server"
        ? "Saved in MOSAIC"
        : c.kept === "file"
          ? `From ${c.file} · save an updated file when you're done`
          : "Not saved to a file yet · only in this browser",
  })
  saveConfig({ ...loadConfig(), seed: c.own ? "fresh" : "midway", start: first?.id })
  window.location.hash = "#/workup"
}

// Where a results page was opened from, so it can lead back there and say
// which case and version it shows.
export type From = "dashboard" | "archived" | "case" | "workup"

export function resultsHref(c: DemoCase, v: Version, from: From) {
  return `#/results?${new URLSearchParams({ case: c.id, v: String(v.n), from })}`
}

export function viewResults(c: DemoCase, v: Version, from: From) {
  window.location.hash = resultsHref(c, v, from)
}

// A control for something planned but not built yet.
export function displayOnly(what: string, detail?: string) {
  planned(what, detail)
}

// The main action for a case's latest version.
export function PrimaryAction({ c, from, size = "sm", strong }: { c: DemoCase; from: From; size?: "sm" | "default"; strong?: boolean }) {
  const v = c.versions.find((x) => x.status !== "deleted")
  if (!v) return null
  const variant = strong ? "default" : "outline"
  if (c.kept === "file")
    return <OpenFromFile c={c} v={v} from={from} label={v.status === "analysed" ? "Open from file…" : "Continue from file…"} size={size} variant={variant} />
  if (v.status === "analysed")
    return (
      <Button size={size} variant={variant} onClick={() => viewResults(c, v, from)}>
        View results
      </Button>
    )
  return (
    <Button size={size} variant={variant} onClick={() => openWorkup(c)}>
      Resume editing
    </Button>
  )
}

// A file-kept case: its data is in the user's .mos file, so opening it
// explains that first (V3 flow 3.1). The prototype has no file to read, so
// both choices carry on as if the expected file were picked.
export function OpenFromFile({
  c,
  v,
  from,
  label,
  size = "sm",
  variant = "outline",
}: {
  c: DemoCase
  v: Version
  from: From
  label: string
  size?: "sm" | "default"
  variant?: "default" | "outline"
}) {
  const next = v.status === "analysed" ? v.n + 1 : v.n
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size={size} variant={variant}>
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 flex-col gap-3 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <FileText className="size-4" /> Case {c.label} is saved as a file
        </p>
        <p className="text-muted-foreground">
          MOSAIC keeps this case's summary, but its data and notes are in your file. Open your latest file to see or continue it.
        </p>
        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          Expected file <span className="ml-1 font-medium text-foreground">{c.file}</span>
        </p>
        {v.status === "analysed" && (
          <div className="flex flex-col items-start gap-1">
            <Button size="sm" onClick={() => viewResults(c, v, from)}>
              View it
            </Button>
            <span className="text-xs text-muted-foreground">Read-only. Nothing new is kept, and it's gone when you close the tab.</span>
          </div>
        )}
        <div className="flex flex-col items-start gap-1">
          <Button size="sm" variant={v.status === "analysed" ? "outline" : "default"} onClick={() => openWorkup(c)}>
            {v.status === "analysed" ? `Start Version ${next} from it` : "Continue it"}
          </Button>
          <span className="text-xs text-muted-foreground">
            {v.status === "analysed" ? `Starts Version ${next} from the file's data.` : "Picks up where the file left off."} You save an updated file
            when you're done.
          </span>
        </div>
        <p className="text-xs text-muted-foreground">In the prototype, both carry on as if you'd picked {c.file}.</p>
      </PopoverContent>
    </Popover>
  )
}
