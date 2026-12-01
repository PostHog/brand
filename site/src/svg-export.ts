// Standalone SVG + PNG from an inline <svg> already on the page.
//
// `@posthog/brand/logo` ships only a React component — no svg/png exports — so the Logo
// page's copy menu snapshots what the component actually rendered: the same markup a
// consumer's `<Logo>` produces, made standalone (intrinsic size, no page CSS) and, for the
// PNG, rasterized in the browser.

/** Long side of a 1x PNG, in px; the copy menu also offers 2x and 4x (see PNG_SCALES). */
const PNG_BASE_LONG_SIDE = 400

/** The PNG scales on offer. A plain click copies the default (2x, 800px on the long side). */
export const PNG_SCALES: readonly number[] = [1, 2, 4]
export const DEFAULT_PNG_SCALE = 2

/**
 * Padded export canvas for avatar-style uploads, where the host crops to a square
 * (G2, LinkedIn, X) or a circle (Reddit, Slack) and gives no control over the margin.
 *
 * - `"square"` — a square canvas; the mark fills {@link SQUARE_CONTENT} of the side.
 * - `"circle"` — a square canvas sized so the mark's whole bounding box stays inside the
 *   inscribed circle: its diagonal is {@link CIRCLE_CONTENT} of the diameter.
 */
export type ExportFrame = "square" | "circle"

const SQUARE_CONTENT = 0.8
const CIRCLE_CONTENT = 0.85

/** Side of the {@link ExportFrame} canvas around content measuring `width` × `height`. */
export function frameSide(width: number, height: number, frame: ExportFrame): number {
  return frame === "circle"
    ? Math.hypot(width, height) / CIRCLE_CONTENT
    : Math.max(width, height) / SQUARE_CONTENT
}

/**
 * The logo's clear space, in its viewBox units: the height of the "P" in the wordmark, which
 * the brand handbook asks for on every side. It is 18.88 units in every layout (the stacked
 * lockup's P is within a rounding error of it, and the logomark is drawn at the lockup's scale).
 */
export const CLEAR_SPACE = 18.88

/** The opaque background of an on-white export. */
export const PLATE_COLOR = "#fff"

/** A rectangle in viewBox units. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * The export canvas around content `box`: the padded square of a `frame`, else with a `plate`
 * (an opaque white background) the box plus {@link CLEAR_SPACE} on every side, else the box.
 */
export function exportBox(
  box: Box,
  { frame, plate }: { frame?: ExportFrame; plate?: boolean },
): Box {
  const { x, y, width, height } = box
  if (frame) {
    const side = frameSide(width, height, frame)
    return { x: x - (side - width) / 2, y: y - (side - height) / 2, width: side, height: side }
  }
  if (plate) {
    return {
      x: x - CLEAR_SPACE,
      y: y - CLEAR_SPACE,
      width: width + 2 * CLEAR_SPACE,
      height: height + 2 * CLEAR_SPACE,
    }
  }
  return box
}

/** The `<rect>` that fills `box` with {@link PLATE_COLOR}: an on-white export's first child. */
export function plateRect({ x, y, width, height }: Box): string {
  const r = (n: number) => Math.round(n * 100) / 100
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(width)}" height="${r(height)}" fill="${PLATE_COLOR}"/>`
}

/**
 * Serializes a rendered `<svg>` into a standalone document.
 *
 * - The viewBox grows to cover anything drawn outside it: the live element shows overflow
 *   via `overflow: visible`, but a standalone SVG (or its raster) clips at the viewBox.
 * - `currentColor` is resolved to the element's computed color, since the page CSS that
 *   supplied it doesn't travel with the copy.
 * - Page-only attributes (CSS sizing, a11y wiring, inline style) are dropped; width/height
 *   are set to the viewBox so the file has an intrinsic size.
 * - With a `frame`, the viewBox grows further to the padded square canvas, with the mark
 *   centered — the padding travels inside the file, so a square or circular crop works
 *   without any manual margin.
 * - With a `plate`, the canvas is filled white (and, without a frame, grows by the clear space).
 */
export function standaloneSvg(
  el: SVGSVGElement,
  { frame, plate }: { frame?: ExportFrame; plate?: boolean } = {},
): {
  markup: string
  width: number
  height: number
} {
  const vb = el.viewBox.baseVal
  const bbox = el.getBBox()
  const x0 = Math.min(vb.x, bbox.x)
  const y0 = Math.min(vb.y, bbox.y)
  const box = exportBox(
    {
      x: x0,
      y: y0,
      width: Math.max(vb.x + vb.width, bbox.x + bbox.width) - x0,
      height: Math.max(vb.y + vb.height, bbox.y + bbox.height) - y0,
    },
    { frame, plate },
  )
  const { x, y, width, height } = box
  const round = (n: number) => Math.round(n * 100) / 100

  const clone = el.cloneNode(true) as SVGSVGElement
  for (const attr of ["style", "class", "role", "aria-hidden", "width", "height"]) {
    clone.removeAttribute(attr)
  }
  clone.setAttribute("viewBox", [x, y, width, height].map(round).join(" "))
  clone.setAttribute("width", String(round(width)))
  clone.setAttribute("height", String(round(height)))

  const color = getComputedStyle(el).color
  let markup = new XMLSerializer().serializeToString(clone).replaceAll("currentColor", color)
  if (plate) markup = markup.replace(/<svg[^>]*>/, (open) => open + plateRect(box))
  return { markup, width, height }
}

/**
 * Rasterizes standalone SVG markup to a PNG blob, `PNG_BASE_LONG_SIDE × pngScale` px on its
 * longer side.
 */
export async function svgToPng(
  markup: string,
  width: number,
  height: number,
  pngScale: number = DEFAULT_PNG_SCALE,
): Promise<Blob> {
  const scale = (PNG_BASE_LONG_SIDE * pngScale) / Math.max(width, height)
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)

  const img = new Image(w, h)
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  await img.decode()

  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  canvas.getContext("2d")!.drawImage(img, 0, 0, w, h)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      "image/png",
    ),
  )
}
