import { Archive, ArchiveRestore, Ellipsis, Info, Trash2 } from "lucide-react"
import { Fragment, useState } from "react"
import { toast } from "sonner"
import { AppHeader, SubFooter } from "@/components/mosaic/app-header"
import { displayOnly, OpenFromFile, openWorkup, StatusBadge, StorageBadge, viewResults } from "@/components/mosaic/case-parts"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { archiveCase, deleteCase, deleteVersion, latest, plural, unarchiveCase, useCases, type DemoCase, type Version } from "@/case/cases"
import { cn } from "@/lib/utils"

// A case page (Figma: Version 3 flows 1.2 and 1.3, 5.1–5.4). The same for
// both storage modes, except where the change notes live: in MOSAIC for a
// case kept on the server, in the .mos file for a DPAA-safe one.
// Archive is a button here; Delete is low-key, in ⋯ menus, and a deleted
// version leaves a trace in the history.

type Confirm = { kind: "case" } | { kind: "version"; v: Version } | null

export function CasePage({ id }: { id: string }) {
  const c = useCases().find((x) => x.id === id)
  const [confirm, setConfirm] = useState<Confirm>(null)

  if (!c)
    return (
      <Frame>
        <p className="text-sm text-muted-foreground">
          This case isn't on your dashboard any more. <a href="#/dashboard" className="font-medium text-primary underline">Back to dashboard</a>
        </p>
      </Frame>
    )

  const v = latest(c)
  const live = c.versions.filter((x) => x.status !== "deleted").length
  const deleted = c.versions.length - live
  const file = c.kept === "file"
  const unsaved = c.kept === "unsaved"
  const meta = [
    `Analyst ${c.analyst}`,
    `created ${c.created}`,
    plural(live, "version") + (deleted ? `, ${deleted} deleted` : ""),
    `dictionary ${c.dictionary}`,
    file && `data and notes in ${c.file}`,
    c.archived && `archived ${c.archived}`,
  ].filter(Boolean)

  const doDelete = () => {
    if (!confirm) return
    if (confirm.kind === "case") {
      deleteCase(c.id)
      toast(`Case ${c.label} deleted from MOSAIC.`)
      window.location.hash = "#/dashboard"
    } else {
      deleteVersion(c.id, confirm.v.n)
      toast(`Version ${confirm.v.n} deleted. The history keeps a trace of it.`)
    }
    setConfirm(null)
  }

  return (
    <Frame label={c.label}>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold text-primary">Case {c.label}</h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <StorageBadge kept={c.kept} /> {meta.join(" · ")}
          </div>
        </div>
        <span className="flex-1" />
        <div className="flex flex-wrap items-center gap-2">
          {c.archived ? (
            <Button
              variant="outline"
              onClick={() => {
                unarchiveCase(c.id)
                toast(`Case ${c.label} is back on your dashboard.`)
              }}
            >
              <ArchiveRestore /> Unarchive
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                archiveCase(c.id)
                toast(`Case ${c.label} archived.`, { action: { label: "Undo", onClick: () => unarchiveCase(c.id) } })
              }}
            >
              <Archive /> Archive case
            </Button>
          )}
          {!file && (
            <Button variant="outline" onClick={() => displayOnly(unsaved ? "Save to file" : "Download .mos", "One .mos file will hold the whole case, to keep or send.")}>
              {unsaved ? "Save to file" : "Download .mos"}
            </Button>
          )}
          {v &&
            (file ? (
              <OpenFromFile c={c} v={v} from="case" label="Open latest file…" size="default" variant="default" />
            ) : v.status === "in-progress" ? (
              <Button onClick={() => openWorkup(c)}>Resume editing Version {v.n}</Button>
            ) : (
              <Button onClick={() => openWorkup(c)}>Edit as Version {v.n + 1}</Button>
            ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`More for case ${c.label}`}>
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ kind: "case" })}>
                <Trash2 /> Delete case {c.label}…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {file && (
        <div role="note" className="flex gap-3 rounded-lg border px-4 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" />
          <div className="flex flex-col gap-0.5">
            <span className="font-medium">Change notes are in your file, not in MOSAIC</span>
            <span className="text-muted-foreground">
              MOSAIC keeps this case's version list and counts. Its data and the notes on what changed in each version are only in your .mos file.
              Open the latest file ({c.file}) to see them.
            </span>
          </div>
        </div>
      )}

      <section aria-labelledby="versions-heading" className="flex flex-col gap-3">
        <h2 id="versions-heading" className="text-sm font-medium">
          Versions
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="bg-muted text-left text-xs text-muted-foreground [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-normal">
                <th className="rounded-l-md">Version</th>
                <th>Status</th>
                <th>Date</th>
                <th>Regions</th>
                <th>Observations</th>
                <th>Added</th>
                <th>Changed</th>
                <th>Removed</th>
                <th>Notes</th>
                <th className="rounded-r-md">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {c.versions.map((x) => (
                <VersionRows key={x.n} c={c} v={x} current={x === v} onDelete={() => setConfirm({ kind: "version", v: x })} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "version" ? `Delete Version ${confirm.v.n} of case ${c.label}?` : `Delete case ${c.label} from MOSAIC?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "version"
                ? `Its data and results are removed from MOSAIC for good. The case history will still show that a Version ${confirm.v.n} existed and when it was deleted, so the record stays honest. The other versions aren't affected. If you just want the case out of the way, archive it instead.`
                : file
                  ? `MOSAIC will forget this case: its summary, versions and history. Your file ${c.file} isn't touched. You can still open it with "Open file", and it comes back as a new case. If you just want it out of the way, archive it instead.`
                  : `This case, its versions and their results are removed from MOSAIC for good. If you just want it out of the way, archive it instead.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={doDelete}>
              {confirm?.kind === "version" ? `Delete Version ${confirm.v.n}` : `Delete case ${c.label}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Frame>
  )
}

function VersionRows({ c, v, current, onDelete }: { c: DemoCase; v: Version; current: boolean; onDelete: () => void }) {
  const file = c.kept === "file"
  const cells = "[&>td]:px-4 [&>td]:py-3 [&>td]:align-top"
  if (v.status === "deleted")
    return (
      <tr className={cn("border-b text-muted-foreground", cells)}>
        <td className="font-mono">Version {v.n}</td>
        <td />
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td className="text-xs" colSpan={2}>
          Deleted {v.date} by Analyst {c.analyst}
        </td>
      </tr>
    )
  // The latest analysed version opens its details, as in the Figma.
  const details = v.status === "analysed" && (v.changeNotes || v.newRegions || (file && v.n > 1))
  const first = v.added === undefined
  return (
    <Fragment>
      <tr className={cn(cells, !details && "border-b", current && v.status === "in-progress" && "bg-primary/[0.03]")}>
        <td className="font-mono">Version {v.n}</td>
        <td>
          <StatusBadge v={v} />
        </td>
        <td>{v.date}</td>
        <td>{v.regions.length}</td>
        <td>{v.observations}</td>
        <td className="text-success">{first ? "—" : `+${v.added}`}</td>
        <td className="text-warning">{first ? "—" : `~${v.changed}`}</td>
        <td>{first ? "—" : `−${v.removed}`}</td>
        <td className="max-w-[220px] text-xs text-muted-foreground">{file ? <i>In your file</i> : v.note}</td>
        <td>
          <span className="flex items-center justify-end gap-2">
            {file ? (
              <OpenFromFile c={c} v={v} from="case" label="Open from file…" />
            ) : v.status === "in-progress" ? (
              <Button size="sm" onClick={() => openWorkup(c)}>
                Resume editing
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => viewResults(c, v, "case")}>
                View results
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`More for Version ${v.n}`}>
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                  <Trash2 /> Delete Version {v.n}…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        </td>
      </tr>
      {details && (
        <tr className="border-b">
          <td />
          <td colSpan={9} className="flex-col px-4 pb-4">
            <div className="flex flex-col items-start gap-2">
              <p>
                Change notes:{" "}
                {file ? `open ${c.file} to see what changed in this version and why.` : `“${v.changeNotes ?? v.note}”`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {v.regions.map((r) => (
                  <Badge
                    key={r}
                    variant="secondary"
                    className={cn("font-normal", v.newRegions?.includes(r) && "bg-success/10 text-success")}
                  >
                    {r}
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => viewResults(c, v, "case")}>
                  Results
                </Button>
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => displayOnly("Data as analysed", "A read-only view of the values this Analysis used.")}>
                  Data as analysed
                </Button>
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => displayOnly("Download results packet", "Its format is still to be agreed with the PIs.")}>
                  Download results packet
                </Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}

function Frame({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="flex h-svh flex-col">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-8 pb-16 md:px-10 lg:px-12">
        <div className="mx-auto flex max-w-[1344px] flex-col gap-6">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <a href="#/dashboard" className="hover:text-foreground hover:underline">
              Dashboard
            </a>
            {label && <> / Case {label}</>}
          </nav>
          {children}
        </div>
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
