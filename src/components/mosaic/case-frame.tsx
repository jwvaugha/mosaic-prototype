import { ArrowRight, Download, HardDrive, Pencil } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Shared frame for the screens before data entry (Figma: "In context:
// Inventory → Data entry", 00 New case and 01 Inventory).

const STEPS = ["Case", "Inventory", "Data entry", "Analysis"]

// "1 Case → 2 Inventory → 3 Data entry → 4 Analysis". Says where you are;
// steps already done link back to them. Only on the setup screens for now
// (open: whether data entry shows it too).
const STEP_HREF = ["#/new-case", "#/inventory"]

export function StepsStrip({ current }: { current: number }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          {i > 0 && <ArrowRight aria-hidden className="size-3" />}
          {i < current && STEP_HREF[i] ? (
            <a href={STEP_HREF[i]} className="underline-offset-2 hover:text-foreground hover:underline">
              {i + 1} {s}
            </a>
          ) : (
            <span aria-current={i === current ? "step" : undefined} className={cn(i === current && "font-medium text-primary")}>
              {i + 1} {s}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

// The footer on New case and Inventory: the case on the left, then save
// status, Download progress and the step's primary action.
export function SetupFooter({
  caseLabel,
  saveStatus,
  showDownload,
  onRename,
  secondary,
  primary,
}: {
  // Without a label the footer reads "New case".
  caseLabel?: string
  saveStatus: string
  showDownload?: boolean
  onRename?: () => void
  // Cancel or Back, beside the primary action.
  secondary?: ReactNode
  primary: ReactNode
}) {
  return (
    <footer className="z-20 flex h-14 shrink-0 items-center gap-3 border-t bg-background px-4 whitespace-nowrap lg:gap-5 lg:px-6">
      {caseLabel ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Case</span>
          <span className="truncate text-sm font-medium" data-testid="footer-case">
            {caseLabel}
          </span>
          {onRename && (
            <Button variant="ghost" size="icon-sm" aria-label="Rename case" onClick={onRename}>
              <Pencil />
            </Button>
          )}
        </span>
      ) : (
        <span className="text-sm font-medium">New case</span>
      )}
      <span className="flex-1" />
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <HardDrive className="size-3.5" />
        <span className="hidden md:inline">{saveStatus}</span>
      </span>
      {showDownload && (
        // No Observations yet, so nothing to download (Figma annotation).
        <Button variant="outline" size="sm" disabled className="text-xs" aria-label="Download progress">
          <Download />
          <span className="hidden md:inline">Download progress</span>
        </Button>
      )}
      {secondary}
      {primary}
    </footer>
  )
}
