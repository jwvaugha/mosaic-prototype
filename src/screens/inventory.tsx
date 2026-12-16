import { ArrowLeft, ArrowRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { AppHeader, SubFooter } from "@/components/mosaic/app-header"
import { SetupFooter, StepsStrip } from "@/components/mosaic/case-frame"
import { Homunculus } from "@/components/mosaic/homunculus"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { loadConfig, saveConfig } from "@/config/test-config"
import { getCase, setCase, setOpenWorkup, updateCase, useCase } from "@/case/case-store"
import { saveOwnCase } from "@/case/cases"
import { REGIONS } from "@/data/chrome"
import { fieldIds, sections } from "@/domain/workup"
import { cn } from "@/lib/utils"
import { storedOrder } from "@/workup/rail-context"

// Step 2 of a new case (Figma 01 / 01b, "In context: Inventory → Data entry"):
// tick the Regions you have. The figure and the list are two expressions of
// the same Regions: pointing at either lights up both, and clicking either
// ticks or unticks. The list order is the Region rail's order, and unticked
// Regions become "Not in Workup" in the rail, where they can still be added.

type Counts = { metric: number; morph: number }

function regionCounts(name: string): Counts {
  const c = { metric: 0, morph: 0 }
  for (const s of sections.filter((x) => x.region === name)) c[s.modality] += fieldIds(s.id).length
  return c
}

const NOTES: Record<string, string> = { Thorax: "includes the vertebrae" }

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

function countLine(c: Counts) {
  return [c.metric && `${c.metric} Metric`, c.morph && `${c.morph} Morphological`].filter(Boolean).join(" · ")
}

export function Inventory() {
  const setup = useCase()
  const order = useMemo(() => storedOrder(), [])
  const counts = useMemo(() => Object.fromEntries(REGIONS.map((r) => [r.name, regionCounts(r.name)])), [])
  const [present, setPresent] = useState(() => new Set(setup?.regions ?? order))
  const [hovered, setHovered] = useState<string | null>(null)
  const [savedAt] = useState(() => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }))

  // Arriving here without a case (an old link, a new tab) starts one.
  useEffect(() => {
    if (!setup) window.location.hash = "#/new-case"
  }, [setup])
  if (!setup) return null

  const save = (next: Set<string>) => {
    setPresent(next)
    updateCase({ regions: order.filter((n) => next.has(n)) })
  }
  const toggle = (name: string) => {
    const next = new Set(present)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    save(next)
  }

  const ticked = order.filter((n) => present.has(n))
  const offered = ticked.reduce(
    (a, n) => ({ metric: a.metric + counts[n].metric, morph: a.morph + counts[n].morph }),
    { metric: 0, morph: 0 },
  )
  const firstSection = ticked.flatMap((n) => sections.filter((s) => s.region === n))[0]
  const left = order.length - ticked.length

  const start = () => {
    if (!firstSection) return
    setCase({ ...getCase()!, regions: ticked })
    saveOwnCase(getCase()!)
    setOpenWorkup({
      caseId: getCase()!.id,
      label: setup.label,
      regions: ticked,
      saveStatus: setup.storage === "server" ? `Saved in MOSAIC · ${savedAt}` : "Not saved to a file yet · only in this browser",
    })
    // A fresh Workup that opens on the first ticked section.
    saveConfig({ ...loadConfig(), seed: "fresh", start: firstSection.id })
    window.location.hash = "#/workup"
  }

  return (
    <div className="flex h-svh flex-col">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-8 pb-12 md:px-10 lg:px-40">
        <div className="flex max-w-[1120px] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <StepsStrip current={1} />
            <h1 className="text-2xl font-semibold text-primary">Which Regions are present?</h1>
            <p className="max-w-[700px] text-sm text-muted-foreground">
              Tick the broad Regions of the skeleton you have. This decides which Variables you're offered, and the list
              order becomes the order of the Region rail. You can add or set aside a Region later from the rail.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
            <div className="flex flex-col gap-4 rounded-xl border p-6">
              <div className="h-[460px] md:h-[500px]">
                <Homunculus present={present} hovered={hovered} onHover={setHovered} onToggle={toggle} />
              </div>
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden>
                <li className="flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border-[1.5px] border-primary bg-[#E8ECF3]" /> Present
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border-[1.5px] border-dashed border-[#B4BDCC]" /> Not present
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border-[1.5px] border-primary bg-[#9DB7E8]" /> Pointed at
                </li>
              </ul>
              <p className="text-center text-xs text-muted-foreground">
                Point at a Region on the figure or in the list: both light up together. Click either to tick or untick.
              </p>
            </div>

            <section aria-labelledby="regions-heading" className="flex flex-col self-start overflow-hidden rounded-xl border">
              <div className="flex items-center gap-2 border-b px-6 py-4">
                <h2 id="regions-heading" className="font-medium text-primary">
                  Regions
                </h2>
                <span className="text-xs text-muted-foreground" data-testid="ticked-count">
                  {ticked.length} of {order.length} ticked
                </span>
                <span className="flex-1" />
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => save(new Set(order))}>
                  Select all
                </Button>
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => save(new Set())}>
                  Clear all
                </Button>
              </div>
              <ul>
                {order.map((name) => {
                  const c = counts[name]
                  const total = c.metric + c.morph
                  const on = present.has(name)
                  const lit = hovered === name
                  return (
                    <li
                      key={name}
                      onMouseEnter={() => setHovered(name)}
                      onMouseLeave={() => setHovered(null)}
                      className={cn(
                        "relative border-b last:border-b-0",
                        lit && "bg-muted before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary",
                      )}
                    >
                      <label className="flex cursor-pointer items-center gap-4 px-6 py-3">
                        <Checkbox
                          checked={on}
                          onCheckedChange={() => toggle(name)}
                          onFocus={() => setHovered(name)}
                          onBlur={() => setHovered(null)}
                          aria-describedby={`region-${name}-counts`}
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-sm font-medium">{name}</span>
                          <span id={`region-${name}-counts`} className="text-xs text-muted-foreground">
                            {[countLine(c), NOTES[name]].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground">{plural(total, "Variable")}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-t px-6 py-4">
                <span className="flex flex-col">
                  <span className="text-sm font-medium" data-testid="offered">
                    {plural(offered.metric + offered.morph, "Variable")} offered
                  </span>
                  <span className="text-xs text-muted-foreground">{countLine(offered) || "Tick a Region to start"}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {firstSection
                    ? `Data entry starts at ${firstSection.region} · ${firstSection.modality === "metric" ? "Metric" : "Morphological"}`
                    : "Tick at least one Region"}
                  {left > 0 && ` · ${plural(left, "Region")} not in this Workup`}
                </span>
              </div>
            </section>
          </div>
        </div>
      </main>
      <SetupFooter
        caseLabel={setup.label}
        onRename={() => (window.location.hash = "#/new-case")}
        saveStatus={setup.storage === "server" ? `Saved in MOSAIC · ${savedAt}` : "Not saved to a file yet · only in this browser"}
        showDownload
        secondary={
          <Button variant="ghost" size="sm" className="text-xs" asChild>
            <a href="#/new-case">
              <ArrowLeft /> Back
            </a>
          </Button>
        }
        primary={
          <Button size="sm" className="text-xs" disabled={!firstSection} onClick={start}>
            Start data entry <ArrowRight />
          </Button>
        }
      />
      <SubFooter>
        <span className="hidden sm:inline">Prototype for testing · not part of MOSAIC</span>
        <a href="#/guide" className="ml-auto hover:text-foreground hover:underline">
          Design updates
        </a>
      </SubFooter>
    </div>
  )
}
