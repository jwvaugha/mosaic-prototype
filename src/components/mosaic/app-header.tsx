import { BookOpen, ChevronDown, CircleUserRound, Download, HardDrive, Lightbulb, LogOut, NotebookText, Pencil, Settings } from "lucide-react"
import { planned } from "@/lib/planned"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAccount } from "@/case/account"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// The page frame, top to bottom (Jackson, 2026-10-28):
//   AppHeader     navigation only: MOSAIC · Dashboard | Help · About · profile
//   …rail and main pane…
//   WorkupFooter  only what concerns the dataset as a whole: the Workup's
//                 case number, save status, Download progress, Analyze
//   SubFooter     a very short strip for prototype controls (Test mode)
// Controls for planned features answer with a "planned" message.

// Help: brings the intro card back (testers closed it and couldn't find it
// again; feedback 2026-11-09) and links to the design updates page.
// `signedOut`: the splash and sign-up screens, before there's an account,
// show only Help and About.
export function AppHeader({ onShowIntro, signedOut }: { onShowIntro?: () => void; signedOut?: boolean }) {
  const account = useAccount()
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-4 border-b bg-background px-4 whitespace-nowrap lg:gap-5 lg:px-6">
      <span className="text-lg leading-none font-semibold tracking-wide text-primary">MOSAIC</span>
      <nav className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="h-5 w-px bg-border" />
        {!signedOut && (
          <>
            <a href="#/dashboard" tabIndex={-1} className="rounded-sm hover:text-foreground hover:underline">
              Dashboard
            </a>
            <span className="h-5 w-px bg-border" />
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            tabIndex={-1}
            className="flex items-center gap-1 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Help <ChevronDown className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
            {onShowIntro && (
              <DropdownMenuItem onSelect={onShowIntro}>
                <Lightbulb /> How scoring works
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => planned("Help and tutorials", "Help pages and tutorials. The content is being written.")}>
              <BookOpen /> Help and tutorials
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="#/guide">
                <NotebookText /> Design updates
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          type="button"
          tabIndex={-1}
          className="rounded-sm hover:text-foreground hover:underline"
          onClick={() => planned("About", "About MOSAIC, the team, the model and how to cite it. The content is being written.")}
        >
          About
        </button>
      </nav>
      <span className="flex-1" />
      {!signedOut && (
        // The profile page isn't designed yet (PROF-01); the menu only signs
        // out, which takes testers back to the splash.
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" tabIndex={-1} aria-label="Profile" className="rounded-full">
              <CircleUserRound className="size-6 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuLabel className="font-normal text-muted-foreground">
              {account ? `Signed in as ${account.name}` : "Signed in (prototype)"}
            </DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => planned("Profile and settings", "Your details, and your default for where cases are kept.")}
            >
              <Settings /> Profile and settings
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="#/welcome">
                <LogOut /> Sign out
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  )
}

export function WorkupFooter({
  onAnalyze,
  caseLabel = "MSUFAL016-26",
  saveStatus = "Saved on this device · 10:42",
  caseHref,
}: {
  onAnalyze: () => void
  caseLabel?: string
  saveStatus?: string
  // The case page, when this Workup belongs to a case: the way back to it.
  caseHref?: string
}) {
  return (
    <footer className="z-20 flex h-14 shrink-0 items-center gap-3 border-t bg-background px-4 whitespace-nowrap lg:gap-5 lg:px-6">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Case</span>
        {caseHref ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <a href={caseHref} className="truncate text-sm font-medium underline-offset-2 hover:underline" data-testid="footer-case">
                {caseLabel}
              </a>
            </TooltipTrigger>
            <TooltipContent>Case history</TooltipContent>
          </Tooltip>
        ) : (
          <span className="truncate text-sm font-medium" data-testid="footer-case">
            {caseLabel}
          </span>
        )}
        {!caseHref && (
          <Button variant="ghost" size="icon-sm" tabIndex={-1} aria-label="Rename" onClick={() => planned("Rename the case")}>
            <Pencil />
          </Button>
        )}
      </span>
      <span className="flex-1" />
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <HardDrive className="size-3.5" />
            <span className="hidden md:inline">{saveStatus}</span>
          </span>
        </TooltipTrigger>
        <TooltipContent className="md:hidden">{saveStatus}</TooltipContent>
      </Tooltip>
      <Button
        variant="outline"
        size="sm"
        tabIndex={-1}
        className="text-xs"
        aria-label="Download progress"
        onClick={() => planned("Download progress", "Save what you've entered so far to a .mos file, to finish later.")}
      >
        <Download />
        <span className="hidden md:inline">Download progress</span>
      </Button>
      <Button size="sm" tabIndex={-1} className="text-xs" onClick={onAnalyze}>
        Analyze
      </Button>
    </footer>
  )
}

export function SubFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-7 shrink-0 items-center gap-3 border-t border-dashed border-primary/40 bg-muted/60 px-3 text-xs text-muted-foreground">
      {children}
    </div>
  )
}
