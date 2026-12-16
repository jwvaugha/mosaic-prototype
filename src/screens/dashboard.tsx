import { Archive, ArchiveRestore, ChevronDown, ChevronRight, Ellipsis, FilePlus, Upload } from "lucide-react"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AppHeader, SubFooter } from "@/components/mosaic/app-header"
import { displayOnly, KEPT, PrimaryAction, StatusBadge, StorageBadge, viewResults, type From } from "@/components/mosaic/case-parts"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { setCase } from "@/case/case-store"
import { updateAccount, useAccount } from "@/case/account"
import { Kbd } from "@/components/ui/kbd"
import { Keyboard } from "lucide-react"
import { archiveCase, latest, plural, unarchiveCase, useCases, type DemoCase, type Version } from "@/case/cases"
import { cn } from "@/lib/utils"

// The dashboard (Figma: Version 3 flow 1.1, case card option A3): one card
// per case with three bands, the case header, its latest version, and the
// earlier versions when there are any. Archive sits in each case's ⋯ menu
// (flow 4); archived cases are one link away, under the list.

export function Dashboard() {
  const account = useAccount()
  // A brand-new account has no cases yet: only the ones it starts.
  const fresh = !!account?.fresh
  const cases = useCases().filter((c) => !fresh || c.own)
  const active = cases.filter((c) => !c.archived)
  const archived = cases.length - active.length
  const [confirming, setConfirming] = useState<DemoCase | null>(null)

  const archive = (c: DemoCase) => {
    archiveCase(c.id)
    toast(`Case ${c.label} archived.`, { action: { label: "Undo", onClick: () => unarchiveCase(c.id) } })
  }

  return (
    <Page>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-primary">Dashboard</h1>
          <p className="text-xs text-muted-foreground">{plural(active.length, "case")} · newest activity first</p>
        </div>
        <span className="flex-1" />
        <Button variant="outline" onClick={() => displayOnly("Open file", "Open a .mos file to view it, continue it or start a new version from it.")}>
          <Upload /> Open file
        </Button>
        <Button
          onClick={() => {
            // A new case starts from scratch.
            setCase(null)
            window.location.hash = "#/new-case"
          }}
        >
          <FilePlus /> New case
        </Button>
      </div>

      {active.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-24 text-center">
          <FilePlus className="size-8 text-muted-foreground" />
          <p className="font-medium">No cases yet</p>
          <p className="text-sm text-muted-foreground">Start a case, or open a .mos file you saved earlier.</p>
          {fresh && (
            <Button variant="link" size="sm" className="mt-4 text-xs" onClick={() => updateAccount({ fresh: false })}>
              Prototype: show the made-up example cases
            </Button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {active.map((c) => (
            <li key={c.id}>
              <CaseCard
                c={c}
                from="dashboard"
                menu={
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`More for case ${c.label}`}>
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setConfirming(c)}>
                        <Archive /> Archive case
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
            </li>
          ))}
        </ul>
      )}

      {archived > 0 && (
        <a href="#/archived" className="flex items-center gap-2 self-center text-sm font-medium text-primary hover:underline">
          <Archive className="size-4" /> Show {plural(archived, "archived case")}
        </a>
      )}

      <WelcomeDialog open={!!account && !account.welcomed} />

      <AlertDialog open={!!confirming} onOpenChange={(o) => !o && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive case {confirming?.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              It moves to Archived cases at the bottom of your dashboard. Nothing is deleted: its versions, results and history stay as they are, and
              you can bring it back any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirming && archive(confirming)}>Archive case</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  )
}

export function ArchivedCases() {
  const cases = useCases().filter((c) => c.archived)
  return (
    <Page>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-primary">Archived cases</h1>
          <p className="text-xs text-muted-foreground">
            {plural(cases.length, "case")} · archived cases stay out of your main list, but nothing in them is deleted
          </p>
        </div>
        <span className="flex-1" />
        <Button variant="outline" asChild>
          <a href="#/dashboard">Back to dashboard</a>
        </Button>
      </div>
      {cases.length === 0 ? (
        <p className="text-sm text-muted-foreground">No archived cases.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {cases.map((c) => (
            <li key={c.id}>
              <CaseCard
                c={c}
                from="archived"
                menu={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      unarchiveCase(c.id)
                      toast(`Case ${c.label} is back on your dashboard.`)
                    }}
                  >
                    <ArchiveRestore /> Unarchive
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-svh flex-col">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-8 pb-16 md:px-10 lg:px-12">
        <div className="mx-auto flex max-w-[1344px] flex-col gap-6">{children}</div>
      </main>
      <SubFooter>
        <span className="hidden sm:inline">Prototype for testing · not part of MOSAIC · the cases are made up</span>
        <a href="#/guide" className="ml-auto hover:text-foreground hover:underline">
          Design updates
        </a>
      </SubFooter>
    </div>
  )
}

function CaseCard({ c, from, menu }: { c: DemoCase; from: From; menu: ReactNode }) {
  const [showEarlier, setShowEarlier] = useState(false)
  const v = latest(c)
  const earlier = c.versions.filter((x) => x !== v)
  const file = c.kept === "file"
  const meta = [
    c.archived ? `archived ${c.archived}` : "",
    plural(c.versions.filter((x) => x.status !== "deleted").length, "version"),
    c.created === "today" ? "started today" : `last activity ${c.lastActivity}`,
    KEPT[c.kept].meta,
  ].filter(Boolean)

  return (
    <article
      aria-label={`Case ${c.label}`}
      className={cn("overflow-hidden rounded-xl border bg-background", file && "border-dashed")}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted px-4 py-3">
        <h2 className="font-semibold text-primary">Case {c.label}</h2>
        <StorageBadge kept={c.kept} />
        <span className="text-xs text-muted-foreground">{meta.join(" · ")}</span>
        <span className="flex-1" />
        <a href={`#/case/${c.id}`} className="flex items-center gap-1 text-xs font-medium text-primary underline underline-offset-2">
          Case history <ChevronRight className="size-3.5" />
        </a>
        {menu}
      </header>
      {v && <VersionRow c={c} v={v} from={from} latestOne={earlier.length > 0} />}
      {earlier.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showEarlier}
            onClick={() => setShowEarlier((s) => !s)}
            className="flex w-full items-center gap-1.5 border-t px-4 py-2 text-left text-xs font-medium hover:bg-muted/50"
          >
            {showEarlier ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            {showEarlier ? "Hide" : "Show"} {plural(earlier.length, "earlier version")}
          </button>
          {showEarlier &&
            earlier.map((e) =>
              e.status === "deleted" ? (
                <div key={e.n} className="border-t px-4 py-2 text-xs text-muted-foreground">
                  Version {e.n} · deleted {e.date}
                </div>
              ) : (
                <VersionRow key={e.n} c={c} v={e} from={from} earlier />
              ),
            )}
        </>
      )}
    </article>
  )
}

function VersionRow({ c, v, from, latestOne, earlier }: { c: DemoCase; v: Version; from: From; latestOne?: boolean; earlier?: boolean }) {
  const [showRegions, setShowRegions] = useState(false)
  // As in the Figma: the filled action and accent bar mark a case kept in
  // MOSAIC with a version in progress.
  const current = !earlier && v.status === "in-progress" && c.kept === "server"
  return (
    <div
      className={cn(
        "relative grid grid-cols-1 items-center gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[180px_240px_minmax(0,1fr)_auto] lg:grid-cols-[220px_300px_minmax(0,1fr)_auto]",
        "before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:bg-border",
        current && "bg-primary/[0.03] before:inset-y-0 before:bg-primary",
        earlier && "border-t",
      )}
    >
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          Version {v.n}
          {latestOne && " · latest"}
        </span>
        <span className="text-xs text-muted-foreground">{v.n === 1 ? "First version" : `Started from Version ${v.n - 1}`}</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <StatusBadge v={v} /> {v.dateLabel} {v.date}
      </div>
      <div className="flex flex-col items-start">
        <span className="text-sm">
          {plural(v.regions.length, "Region")} · {plural(v.observations, "Observation")}
        </span>
        <button
          type="button"
          aria-expanded={showRegions}
          className="text-xs font-medium underline underline-offset-2"
          onClick={() => setShowRegions((s) => !s)}
        >
          {showRegions ? "Hide Regions" : "Show Regions"}
        </button>
        {showRegions && <p className="text-xs text-muted-foreground">{v.regions.join(" · ") || "None yet"}</p>}
      </div>
      <div className="justify-self-start sm:justify-self-end">
        {earlier ? <PrimaryActionForVersion c={c} v={v} from={from} /> : <PrimaryAction c={c} from={from} strong={current} />}
      </div>
    </div>
  )
}

// Earlier versions are analysed and read-only: view their results.
function PrimaryActionForVersion({ c, v, from }: { c: DemoCase; v: Version; from: From }) {
  if (c.kept === "file") return <span className="text-xs text-muted-foreground italic">In your file</span>
  return (
    <Button size="sm" variant="outline" onClick={() => viewResults(c, v, from)}>
      View results
    </Button>
  )
}

// The first-run welcome over the empty dashboard (Figma onboarding 05). The
// tour itself isn't built: on the first Workup, the intro card beside the
// first field covers the same keys. Whether a tour is needed at all is still
// open (ONB-05, #43).
function WelcomeDialog({ open }: { open: boolean }) {
  const close = () => updateAccount({ welcomed: true })
  const row = (keys: string[], text: string) => (
    <li className="flex items-center gap-2">
      {keys.map((k) => (
        <Kbd key={k}>{k}</Kbd>
      ))}
      <span>{text}</span>
    </li>
  )
  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <span className="flex size-9 items-center justify-center rounded-md bg-primary/5 text-primary">
            <Keyboard className="size-5" />
          </span>
          <AlertDialogTitle>Welcome to MOSAIC</AlertDialogTitle>
          <AlertDialogDescription>
            A short tour shows what makes data entry quick. It runs on your first case and takes about a minute.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="flex flex-col gap-3 rounded-lg bg-muted p-4 text-sm">
          {row(["Enter"], "Type a score or a measurement, and keep going")}
          {row(["-"], "Skip what can't be scored")}
          {row(["Option", "F"], "Flag what you'll come back to")}
          {row(["R"], "Open or close the reference panel")}
          {row(["←", "→"], "Set the Side on paired bones")}
        </ul>
        <AlertDialogFooter className="items-center">
          <span className="mr-auto text-xs text-muted-foreground">Reopen it any time from Help.</span>
          <AlertDialogCancel onClick={close}>Skip the tour</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              close()
              setCase(null)
              window.location.hash = "#/new-case"
            }}
          >
            Start the tour
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
