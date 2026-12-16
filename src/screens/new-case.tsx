import { ArrowRight, HardDrive } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { AppHeader, SubFooter } from "@/components/mosaic/app-header"
import { SetupFooter, StepsStrip } from "@/components/mosaic/case-frame"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { autoLabel, defaultStorage, getCase, setCase, STORAGE_MODES, type StorageMode } from "@/case/case-store"

// Step 1 of a new case (Figma 00 / 00b, updated for the 2026-12-09 and
// 2026-12-11 decisions):
//   - the case label is MOSAIC's own by default and can be typed over, e.g.
//     with the lab's case number (CASE-01, #56);
//   - Analyst is required (CASE-03, #58);
//   - the storage mode shows the account default as one quiet line; "Change
//     for this case" opens both modes as radios (CASE-02, #57). The modes are
//     "DPAA-safe" (default) and "Keep my case history on the server".
export function NewCase() {
  const DEFAULT_STORAGE = defaultStorage()
  const existing = getCase()
  const [label, setLabel] = useState(() => existing?.label ?? autoLabel())
  const [auto, setAuto] = useState(existing?.autoLabel ?? true)
  const [analyst, setAnalyst] = useState(existing?.analyst ?? "")
  const [storage, setStorage] = useState<StorageMode>(existing?.storage ?? DEFAULT_STORAGE)
  const [changing, setChanging] = useState(storage !== DEFAULT_STORAGE)
  const [tried, setTried] = useState(false)
  const labelRef = useRef<HTMLInputElement>(null)
  const analystRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Focus the label with it selected, so typing replaces MOSAIC's number.
    labelRef.current?.focus()
    labelRef.current?.select()
  }, [])

  const labelMissing = !label.trim()
  const analystMissing = !analyst.trim()

  const onContinue = () => {
    setTried(true)
    if (labelMissing) return labelRef.current?.focus()
    if (analystMissing) return analystRef.current?.focus()
    setCase({
      id: existing?.id ?? `own-${Date.now()}`,
      label: label.trim(),
      autoLabel: auto,
      analyst: analyst.trim(),
      storage,
      regions: existing?.regions ?? null,
    })
    window.location.hash = "#/inventory"
  }

  const mode = STORAGE_MODES[storage]

  return (
    <div className="flex h-svh flex-col">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-8 pb-16 md:px-10 lg:px-40">
        <form
          noValidate
          className="flex max-w-[480px] flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            onContinue()
          }}
        >
          <div className="flex flex-col gap-2">
            <StepsStrip current={0} />
            <h1 className="text-2xl font-semibold text-primary">New case</h1>
            <p className="text-sm text-muted-foreground">Name the case, then tick the Regions you have.</p>
          </div>

          <Field data-invalid={tried && labelMissing ? true : undefined}>
            <FieldLabel htmlFor="case-label">Case label</FieldLabel>
            <Input
              id="case-label"
              ref={labelRef}
              value={label}
              aria-invalid={tried && labelMissing}
              onChange={(e) => {
                setLabel(e.target.value)
                setAuto(false)
              }}
            />
            {tried && labelMissing ? (
              <FieldError>Give the case a label, or use MOSAIC's.</FieldError>
            ) : (
              <FieldDescription>
                {auto ? "MOSAIC numbered this case. Type over it to use your lab's case number instead. " : ""}
                Shown on your dashboard, the case page and every download. Don't include names or other identifying details.
              </FieldDescription>
            )}
            {!auto && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto self-start p-0 text-xs"
                onClick={() => {
                  setLabel(autoLabel())
                  setAuto(true)
                }}
              >
                Use MOSAIC's number
              </Button>
            )}
          </Field>

          <Field data-invalid={tried && analystMissing ? true : undefined}>
            <FieldLabel htmlFor="case-analyst">Analyst</FieldLabel>
            <Input
              id="case-analyst"
              ref={analystRef}
              placeholder="Name or initials"
              value={analyst}
              aria-invalid={tried && analystMissing}
              onChange={(e) => setAnalyst(e.target.value)}
            />
            {tried && analystMissing ? (
              <FieldError>Enter the analyst's name or initials.</FieldError>
            ) : (
              <FieldDescription>Printed on the results packet. Kept with the case.</FieldDescription>
            )}
          </Field>

          <Separator />

          <section aria-labelledby="storage-heading" className="flex flex-col gap-2">
            <h2 id="storage-heading" className="text-sm font-medium">
              Where this case is kept
            </h2>
            {!changing ? (
              <div className="flex items-start gap-3">
                <HardDrive className="mt-1 size-4 shrink-0 text-muted-foreground" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {mode.name} <Badge variant="outline">Your default</Badge>
                  </span>
                  <span className="text-xs text-muted-foreground">{mode.line}</span>
                </div>
                <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setChanging(true)}>
                  Change for this case
                </Button>
              </div>
            ) : (
              <>
                <RadioGroup value={storage} onValueChange={(v) => setStorage(v as StorageMode)} aria-labelledby="storage-heading">
                  {(Object.keys(STORAGE_MODES) as StorageMode[]).map((m) => (
                    <label key={m} className="flex cursor-pointer items-start gap-3">
                      <RadioGroupItem value={m} className="mt-0.5" />
                      <span className="flex flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                          {STORAGE_MODES[m].name}
                          {m === DEFAULT_STORAGE && <Badge variant="outline">Your default</Badge>}
                        </span>
                        <span className="text-sm text-muted-foreground">{STORAGE_MODES[m].detail}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  For this case only. Your default doesn't change; that's in Settings.
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => {
                      setStorage(DEFAULT_STORAGE)
                      setChanging(false)
                    }}
                  >
                    Use my default
                  </Button>
                </p>
              </>
            )}
          </section>
          {/* Enter in a field submits, as in any form. */}
          <button type="submit" hidden />
        </form>
      </main>
      <SetupFooter
        caseLabel={label.trim() || undefined}
        saveStatus={storage === DEFAULT_STORAGE ? "Not saved yet" : "Not saved yet · will be kept on the server"}
        secondary={
          // Nothing is kept until Continue.
          <Button variant="ghost" size="sm" className="text-xs" asChild>
            <a href="#/dashboard">Cancel</a>
          </Button>
        }
        primary={
          <Button size="sm" className="text-xs" onClick={onContinue}>
            Continue <ArrowRight />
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
