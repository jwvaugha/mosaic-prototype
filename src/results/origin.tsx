import { ArrowLeft, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { latest, useCases, type DemoCase, type Version } from "@/case/cases"
import type { From } from "@/components/mosaic/case-parts"

// Where a results page was opened from (#/results?case=a-016&v=2&from=case),
// so it can say which case and version it shows and lead back there.
// Without one (the bare, unlisted #/results), the page is the standalone
// results prototype.

export type ResultsOrigin = { c: DemoCase; v: Version; from: From; newer?: Version }

export function useResultsOrigin(params: URLSearchParams): ResultsOrigin | null {
  const cases = useCases()
  const c = cases.find((x) => x.id === params.get("case"))
  const v = c?.versions.find((x) => String(x.n) === params.get("v"))
  if (!c || !v) return null
  const from = (["dashboard", "archived", "case", "workup"] as const).find((f) => f === params.get("from")) ?? "case"
  const top = latest(c)
  return { c, v, from, newer: top && top.n > v.n ? top : undefined }
}

const BACK: Record<From, (o: ResultsOrigin) => { label: string; href: string }> = {
  case: (o) => ({ label: `Back to case ${o.c.label}`, href: `#/case/${o.c.id}` }),
  dashboard: () => ({ label: "Back to dashboard", href: "#/dashboard" }),
  archived: () => ({ label: "Back to archived cases", href: "#/archived" }),
  workup: () => ({ label: "Back to Workup", href: "#/workup" }),
}

// Breadcrumb and Back, above the page title.
export function OriginNav({ o }: { o: ResultsOrigin }) {
  const back = BACK[o.from](o)
  return (
    <div className="flex flex-col gap-1">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <a href="#/dashboard" className="hover:text-foreground hover:underline">
          Dashboard
        </a>
        {o.from === "archived" && (
          <>
            {" / "}
            <a href="#/archived" className="hover:text-foreground hover:underline">
              Archived cases
            </a>
          </>
        )}
        {" / "}
        <a href={`#/case/${o.c.id}`} className="hover:text-foreground hover:underline">
          Case {o.c.label}
        </a>
        {o.from === "workup" ? " / Results" : ` / Version ${o.v.n} results`}
      </nav>
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
        <a href={back.href}>
          <ArrowLeft /> {back.label}
        </a>
      </Button>
    </div>
  )
}

// An earlier version's results say so, and point to the latest.
export function OlderVersionNote({ o }: { o: ResultsOrigin }) {
  const file = o.c.kept === "file"
  if (!o.newer && !file) return null
  return (
    <div role="note" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 text-sm">
      <History className="size-4 shrink-0 text-primary" />
      <p className="flex-1">
        {o.newer ? (
          <>
            These are the results of <strong>Version {o.v.n}</strong>, analysed {o.v.date}. The case's latest is Version {o.newer.n}
            {o.newer.status === "in-progress" ? ", still in progress" : `, analysed ${o.newer.date}`}.
          </>
        ) : null}
        {file && (
          <>
            {o.newer ? " " : ""}
            Read-only, from {o.c.file}: nothing new is kept, and it's gone when you close the tab.
          </>
        )}
      </p>
      <Button size="sm" variant="outline" asChild>
        <a href={`#/case/${o.c.id}`}>See every version</a>
      </Button>
    </div>
  )
}
