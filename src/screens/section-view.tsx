import { CircleHelp, FileUp } from "lucide-react"
import { planned } from "@/lib/planned"
import { useLayoutEffect, useState } from "react"
import { BoneGroupHeader } from "@/components/mosaic/bone-group-header"
import { CalculatedGroup } from "@/components/mosaic/calculated-group"
import { ContinueFooter } from "@/components/mosaic/continue-footer"
import { MetricVariableRow } from "@/components/mosaic/metric-variable-row"
import { FirstUseHint } from "@/components/mosaic/first-use-hint"
import { InlineExpansion } from "@/components/mosaic/reference/presenters"
import { ReferenceButton } from "@/components/mosaic/reference/reference-button"
import type { RefLayout } from "@/config/test-config"
import type { ReferenceData } from "@/components/mosaic/reference/reference-parts"
import { MorphVariableRow } from "@/components/mosaic/morph-variable-row"
import { RowNote } from "@/components/mosaic/row-note"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useConfig } from "@/config/config-context"
import { FLAG_KEYS } from "@/lib/keys"
import { imageManifest } from "@/data"
import {
  adjacentSection,
  fieldStatus,
  nextTabTarget,
  sameFocus,
  type Focus,
  sectionCounts,
  sections,
  variable,
} from "@/domain/workup"
import { boneAffordances, rowAffordances } from "@/policies/row-affordances"
import { useRail } from "@/workup/rail-context"
import { focusKey, useWorkup } from "@/workup/workup-context"

// The main pane (wireframe "Main pane"): header, bone groups 24 px apart with
// rows 4 px apart, then the section footer.

const HINT_WIDTH = 320

export function SectionView({
  onContinue,
  inlineReference,
  referenceToggle,
}: {
  onContinue: () => void
  // The reference panel's switch and place, in the section header (every
  // layout; the bottom dock also keeps its strip).
  referenceToggle: { open: boolean; onToggle: () => void; onLayout: (l: RefLayout) => void } | null
  // Presenter C renders under the focused row.
  inlineReference: { data: ReferenceData | null; close: () => void } | null
}) {
  const { state, dispatch, register, focusNow } = useWorkup()
  const { config, policy } = useConfig()
  const section = sections.find((s) => s.id === state.section)!
  const { sectionOrder } = useRail()
  const next = adjacentSection(section.id, 1, sectionOrder)
  const c = sectionCounts(state, section.id)

  // Skipped fields count as done (feedback, 2026-11-09).
  const head = [`${c.recorded + c.skipped} of ${c.total} done`]
  if (c.skipped) head.push(`${c.skipped} skipped`)
  if (c.flagged) head.push(`${c.flagged} flagged`)
  const pane = [...head, `${c.blank} remaining`].join(" · ")
  const footer = [...head, `${c.blank} unreached`].join(" · ")

  const hintField = state.focus?.kind === "field" ? variable(state.focus.id) : null
  const inlineOpen = !!inlineReference?.data
  // The card goes to the right of the whole row when its full width fits
  // there (even over the reference panel), otherwise directly below the row;
  // it never covers the row, nor the inline reference under it (the card
  // anchors to both together). The row exists only after render, so find it
  // in an effect, and re-decide when the window resizes.
  const [hintAnchor, setHintAnchor] = useState<HTMLElement | null>(null)
  const [hintSide, setHintSide] = useState<"right" | "bottom">("right")
  useLayoutEffect(() => {
    const row = hintField
      ? document.querySelector<HTMLElement>(`[data-variable="${hintField.id}"]${inlineOpen ? "" : " > div"}`)
      : null
    setHintAnchor(row)
    const place = () => {
      if (row) setHintSide(row.getBoundingClientRect().right + HINT_WIDTH + 32 <= window.innerWidth ? "right" : "bottom")
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [hintField?.id, section.id, inlineOpen])
  // General on purpose: it explains the pattern, not the field it opens on.
  const hintCopy =
    policy.allowSkip && policy.allowFlag
      ? {
          title: "Score it, Skip it, or Flag it",
          body: "Score a trait by clicking a score or typing its number, or type a measurement. If something can't be scored, Skip it. If you'll score it later, Flag it; MOSAIC lists flagged fields again before the Analysis.",
          note: "Both are also on each row's buttons when you point at it.",
          keys: [
            ["−", "Skip"],
            [FLAG_KEYS, "Flag"],
            ["R", "Reference"],
          ] as [string, string][],
        }
      : policy.allowSkip
        ? {
            title: "Score it, or Skip it",
            body: "Score a trait by clicking a score or typing its number, or type a measurement. If something can't be scored, Skip it. Skipped fields count as done, and MOSAIC won't ask about them again.",
            note: "Leave a field blank only if you mean to come back to it.",
            keys: [["−", "Skip"]] as [string, string][],
          }
        : {
            title: "Score it, or Flag it",
            body: "Score a trait by clicking a score or typing its number, or type a measurement. Not ready to score something? Flag it, and MOSAIC lists it again before the Analysis.",
            note: "Fields you leave blank are fine: they're left out of the Analysis.",
            keys: [[FLAG_KEYS, "Flag"]] as [string, string][],
          }
  const hintOpen = !state.firstUseHintSeen && state.focus?.kind === "field"

  const focusStop = (f: Focus) => {
    if (!sameFocus(state.focus, f)) dispatch({ type: "focus", focus: f })
  }

  const focusField = (id: string) => {
    if (!sameFocus(state.focus, { kind: "field", id })) dispatch({ type: "focus", focus: { kind: "field", id } })
  }

  return (
    // Rows fill the pane up to 960 px, so their Skip / Come back buttons have
    // room inline; with the docked column open the pane is about 720 px.
    <div className="flex w-full max-w-[960px] min-w-0 flex-col gap-6 pb-24">
      {/* Sticky, so the section's title and the reference switch stay in view. */}
      {/* Sticky measures from inside the pane's top padding, so it's pulled up
          by that padding (-top-*) to sit flush with the top edge. */}
      <header className="sticky -top-6 z-10 -mt-6 flex w-full flex-col gap-1 bg-background pt-6 pb-3 lg:-top-8 lg:-mt-8 lg:pt-8">
        {/* Title and progress on the left, buttons on the right. When the
            buttons don't fit beside the title they wrap as one group below
            the progress line. The progress line takes no width of its own
            (w-0 min-w-full), so only the title decides when they wrap. */}
        <div className="flex flex-wrap items-start gap-x-3 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-auto flex-col gap-1">
            <h1 className="flex min-h-8 items-center text-2xl font-semibold">{section.title}</h1>
            <p className="w-0 min-w-full text-sm text-muted-foreground">{pane}</p>
          </div>
          <div data-testid="section-actions" className="flex shrink-0 items-center gap-3">
            {section.modality === "metric" && (
              // Generic on purpose: which file formats apply depends on the
              // Region (3Skull and FORDISC are cranial). Display-only.
              <ButtonGroup>
                <Button
                  variant="outline"
                  size="sm"
                  tabIndex={-1}
                  className="text-xs"
                  onClick={() => planned("Import data", "Fill a section's measurements from a 3Skull or FORDISC file.")}
                >
                  <FileUp /> Import data
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon-sm" tabIndex={-1} aria-label="About importing data">
                      <CircleHelp />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    Fill this section's measurements from a file instead of typing them, for example a 3Skull or FORDISC
                    export. Imported values arrive for you to review before they count.
                  </TooltipContent>
                </Tooltip>
              </ButtonGroup>
            )}
            {/* Show / Hide reference, and where it appears. It stays in every
                layout, so the place can be changed while the panel is on. */}
            {referenceToggle && (
              <ReferenceButton
                open={referenceToggle.open}
                layout={config.refLayout}
                onToggle={referenceToggle.onToggle}
                onLayout={referenceToggle.onLayout}
              />
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-6">
        {section.bones.map((bone) => {
          const boneCounts = { total: 0, recorded: 0, skipped: 0, flagged: 0 }
          for (const id of bone.variableIds) {
            const s = fieldStatus(state, id)
            boneCounts.total++
            if (s === "skipped") boneCounts.skipped++
            else if (s !== "unreached") boneCounts.recorded++
            if (state.fields[id].flag) boneCounts.flagged++
          }
          return (
            <section key={bone.id} aria-label={bone.name} className="flex flex-col gap-1">
              <BoneGroupHeader
                id={bone.id}
                name={bone.name}
                focused={state.focus?.kind === "bone" && state.focus.id === bone.id}
                conditionsFocused={state.focus?.kind === "conditions" && state.focus.id === bone.id}
                headerRef={register(`bone:${bone.id}`)}
                conditionsRef={register(`conditions:${bone.id}`)}
                onFocusHeader={() => focusStop({ kind: "bone", id: bone.id })}
                onFocusConditions={() => focusStop({ kind: "conditions", id: bone.id })}
                counts={boneCounts}
                bilateral={!!bone.bilateral}
                sideLabel={section.modality === "morph" ? "Side scored" : "Side"}
                actions={boneAffordances(policy, config.showKeyHints, () => dispatch({ type: "toggleSkipBone", boneId: bone.id }))}
              />
              {bone.variableIds.map((id) => {
                const v = variable(id)
                const field = state.fields[id]
                const status = fieldStatus(state, id)
                const row = {
                  showKeyHints: config.showKeyHints,
                  hasNote: !!field.note,
                  onOpenNote: () => {
                    focusField(id)
                    dispatch({ type: "openNote", id })
                  },
                  noteSlot: (
                    <RowNote
                      name={v.name}
                      note={field.note}
                      open={state.noteEditor === id}
                      onOpen={() => dispatch({ type: "openNote", id })}
                      onClose={() => {
                        dispatch({ type: "closeNote" })
                        focusNow(id)
                      }}
                      onSave={(note) => {
                        dispatch({ type: "setNote", id, note })
                        // A field that's already scored or skipped moves on, as
                        // scoring does; an unscored one stays, ready to score.
                        const to = status === "unreached" ? null : nextTabTarget(state, { kind: "field", id }, 1)
                        const key = to ? focusKey(to) : null
                        if (to && key) {
                          dispatch({ type: "focus", focus: to })
                          focusNow(key)
                        } else focusNow(id)
                      }}
                    />
                  ),
                  spotlight: hintOpen && config.introDim && focusKey(state.focus) === id,
                  onSelectRow: () => {
                    focusField(id)
                    focusNow(id)
                  },
                  variable: v,
                  status,
                  focused: focusKey(state.focus) === id,
                  hasReference: imageManifest[id]?.kind !== "none",
                  onOpenReference: () => {
                    focusField(id)
                    dispatch({ type: "openReference" })
                  },
                  ...rowAffordances({
                    policy,
                    name: v.name,
                    modality: v.modality,
                    field,
                    status,
                    focused: focusKey(state.focus) === id,
                    showKeyHints: config.showKeyHints,
                    onToggleSkip: () => dispatch({ type: "toggleSkip", id }),
                    onToggleFlag: () => dispatch({ type: "toggleFlag", id }),
                    onClear: () => dispatch({ type: "clear", id }),
                    onFlagReason: (reason, text) => dispatch({ type: "setFlagReason", id, reason, text }),
                  }),
                  below:
                    inlineReference?.data?.variable.id === id ? (
                      <InlineExpansion data={inlineReference.data} onClose={inlineReference.close} />
                    ) : undefined,
                }
                return v.modality === "metric" ? (
                  <MetricVariableRow
                    key={id}
                    {...row}
                    value={field.value}
                    inputRef={register(id)}
                    onFocus={() => focusField(id)}
                    onCommit={(value) => dispatch({ type: "enter", id, value })}
                    onAcknowledge={() => dispatch({ type: "acknowledge", id })}
                    onUnacknowledge={() => dispatch({ type: "unacknowledge", id })}
                  />
                ) : (
                  <MorphVariableRow
                    key={id}
                    {...row}
                    value={field.value}
                    groupRef={register(id)}
                    onFocus={() => focusField(id)}
                    onSelect={(code) => dispatch({ type: "enter", id, value: code })}
                    onClear={() => dispatch({ type: "clear", id })}
                  />
                )
              })}
            </section>
          )
        })}
      </div>

      {section.calculated && <CalculatedGroup variables={section.calculated.map(variable)} />}

      {/* intro-dim: everything but the field's row is dimmed while the card shows. */}
      {hintOpen && config.introDim && (
        <div
          aria-hidden
          className="fixed inset-0 z-40 bg-black/40"
          onMouseDown={(e) => {
            e.preventDefault()
            dispatch({ type: "dismissHint" })
          }}
        />
      )}

      <FirstUseHint
        side={hintSide}
        width={HINT_WIDTH}
        open={hintOpen}
        anchor={hintAnchor}
        onDismiss={() => dispatch({ type: "dismissHint" })}
        {...hintCopy}
      />

      <ContinueFooter
        title={section.title}
        summary={footer}
        nextTitle={next?.title ?? null}
        showKeyHints={config.showKeyHints}
        buttonRef={register(`continue:${section.id}`)}
        onFocus={() => {
          const f = { kind: "continue", section: section.id } as const
          if (!sameFocus(state.focus, f)) dispatch({ type: "focus", focus: f })
        }}
        onContinue={onContinue}
      />
    </div>
  )
}
