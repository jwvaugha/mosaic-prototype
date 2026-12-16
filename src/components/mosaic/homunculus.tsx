import { useEffect, useRef } from "react"
import raw from "@/assets/homunculus.svg?raw"

const svg = raw.replace(/^<\?xml[^>]*>\s*/, "")

// The Inventory figure: the MOSAIC homunculus (Assets/Homunculus in the
// project folder; base art "Human skeleton front" by LadyofHats, public
// domain). The SVG carries its own styles; Region state is set with classes:
//   is-absent   not ticked
//   is-hover    pointed at, on the figure or in the list (linked hover)
//   has-hover   on the svg, dims every other Region
// The figure is a mouse target only. The Region list beside it is the
// keyboard and screen-reader path, so the figure is hidden from assistive tech.

// SVG groups → the prototype's Regions. The vertebrae are part of Thorax
// since 2026-11-18; "Whole skeleton" has no graphic.
const TO_REGION: Record<string, string> = {
  cranium: "Cranium",
  mandible: "Mandible",
  dentition: "Dentition",
  vertebrae: "Thorax",
  thorax: "Thorax",
  "upper-limb": "Upper limb",
  pelvis: "Pelvis",
  "lower-limb": "Lower limb",
}

export function Homunculus({
  present,
  hovered,
  onHover,
  onToggle,
}: {
  present: Set<string>
  hovered: string | null
  onHover: (region: string | null) => void
  onToggle: (region: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = host.current?.querySelector("svg")
    if (!root) return
    root.setAttribute("aria-hidden", "true")
    root.removeAttribute("role")
    root.classList.toggle("has-hover", !!hovered)
    root.querySelectorAll<SVGGElement>("g.region").forEach((g) => {
      const name = TO_REGION[g.dataset.region ?? ""]
      g.dataset.interactive = ""
      g.classList.toggle("is-absent", !present.has(name))
      g.classList.toggle("is-hover", name === hovered)
    })
  }, [present, hovered])

  const regionAt = (t: EventTarget | null) => {
    const g = (t as Element | null)?.closest?.("g.region") as SVGGElement | null
    return g ? (TO_REGION[g.dataset.region ?? ""] ?? null) : null
  }

  return (
    <div
      ref={host}
      data-testid="homunculus"
      className="flex h-full min-h-0 justify-center [&_svg]:h-full [&_svg]:w-auto [&_svg]:max-w-full"
      onMouseOver={(e) => onHover(regionAt(e.target))}
      onMouseLeave={() => onHover(null)}
      onClick={(e) => {
        const r = regionAt(e.target)
        if (r) onToggle(r)
      }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
