import { Logo } from "@posthog/brand/logo"
import type { LogoLayout, LogomarkHandle } from "@posthog/brand/logo"
import type { ReactNode } from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { LICENSE_URL, LOGO_GUIDELINES_ANCHOR, SITE_URL } from "../agent-paths.ts"
import { Callout } from "../components/Callout.tsx"
import { CodeBlock } from "../components/CodeBlock.tsx"
import { CopyFlash } from "../components/CopyFlash.tsx"
import { DownloadLinks, FileRows } from "../components/DownloadLinks.tsx"
import { FAVICON_FILES, faviconHtml, faviconPath } from "../favicon-files.ts"
import { useAssetCopy } from "../components/CopyMenu.tsx"
import { PageHeader } from "../components/PageHeader.tsx"
import {
  LOGO_DONTS,
  LOGO_DOS,
  LOGO_GUIDELINES_CONTACT,
  LOGO_GUIDELINES_SCOPE,
  LOGO_PRESETS,
  LOGO_USAGE_GUIDELINES,
  logoProps,
  onWhiteFile,
  PLATE_TREATMENTS,
  type LogoFile,
  type LogoPreset,
  type LogoTreatment,
} from "../logo-files.ts"
import {
  CLEAR_SPACE,
  frameSide,
  PNG_SCALES,
  standaloneSvg,
  svgToPng,
  type ExportFrame,
} from "../svg-export.ts"
import { useSeo } from "../useSeo.ts"

// The page follows the brand handbook (posthog.com/handbook/brand/assets): first the approved
// logo versions as presets, each with when to use it and a one-click export; then the do's and
// don'ts; then — collapsed, for when no preset fits — a builder for any layout, variant, or
// canvas; and last the React API behind all of it.
//
// The package ships the logo only as a component, so every PNG/SVG here is snapshotted from
// what `<Logo>` rendered on the page (see svg-export.ts). A square/circle `frame` grows the
// snapshot to a padded canvas, and a dashed guide previews the crop with the same math. A white
// `plate` fills the canvas, with the logo's clear space around it when there's no frame.

const IMPORT_LINE = `import { Logo } from "@posthog/brand/logo"`

// ---- Export -------------------------------------------------------------------------------

/** On-screen sizes of the export canvas, in px, for previewing it around the logo. */
interface Guide {
  /** The frame's side, for the crop preview. */
  side?: number
  /** The clear space, for the white plate's padding. */
  pad?: number
}

/**
 * Snapshot export for the logo rendered inside `stage`: copy/download as PNG or SVG through
 * the shared copy menu, optionally on a padded `frame` and/or a white `plate`. `guide` is
 * re-measured whenever `frame`, `plate` or `measureKey` changes.
 */
function useLogoExport({
  frame,
  plate,
  fileName,
  usage,
  measureKey = "",
}: {
  frame?: ExportFrame
  plate?: boolean
  fileName: string
  usage?: string
  measureKey?: string
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [guide, setGuide] = useState<Guide>({})
  useLayoutEffect(() => {
    const svg = stage.current?.querySelector("svg")
    if (!svg) return setGuide({})
    const { width, height } = svg.getBoundingClientRect()
    const scale = width / svg.viewBox.baseVal.width
    setGuide({
      side: frame ? frameSide(width, height, frame) : undefined,
      pad: plate && !frame ? CLEAR_SPACE * scale : undefined,
    })
  }, [frame, plate, measureKey])
  const snapshot = () => {
    const svg = stage.current?.querySelector("svg")
    if (!svg) throw new Error("No logo rendered")
    return standaloneSvg(svg, { frame, plate })
  }
  const copy = useAssetCopy({
    asset: { type: "logo", slug: fileName },
    importLine: IMPORT_LINE,
    usage,
    svg: async () => snapshot().markup,
    png: async (scale?: number) => {
      const { markup, width, height } = snapshot()
      return svgToPng(markup, width, height, scale)
    },
    pngScales: PNG_SCALES,
  })
  return { stage, guide, copy }
}

/**
 * Wraps the logo in what its export adds around it: the dashed crop guide of a padded frame
 * (white inside on a plate), or the white plate with the clear space.
 */
function Framed({
  frame,
  plate,
  guide,
  children,
}: {
  frame?: ExportFrame
  plate?: boolean
  guide: Guide
  children: ReactNode
}) {
  if (frame) {
    return (
      <span
        className={`frame-guide${frame === "circle" ? " circle" : ""}${plate ? " plate" : ""}`}
        style={guide.side ? { width: guide.side, height: guide.side } : undefined}
      >
        {children}
      </span>
    )
  }
  if (!plate) return children
  return (
    <span className="logo-plate" style={guide.pad ? { padding: guide.pad } : undefined}>
      {children}
    </span>
  )
}

/**
 * The clickable logo: click copies the PNG, right-click opens every format (SVG, JSX, a
 * download). The outcome flashes over the logo — orange when it worked, coral when it
 * didn't — and fades as the copy status clears.
 */
function CopyStage({
  exp: { stage, guide, copy },
  frame,
  plate,
  dark,
  stageClassName = "",
  title,
  hint,
  children,
}: {
  exp: ReturnType<typeof useLogoExport>
  frame?: ExportFrame
  plate?: boolean
  dark?: boolean
  stageClassName?: string
  title: string
  /** A small pill in the corner saying what a click does, for the first logo on the page. */
  hint?: boolean
  children: ReactNode
}) {
  return (
    <>
      <button
        type="button"
        className="copy-stage"
        onClick={copy.onClick}
        onContextMenu={copy.onContextMenu}
        title={title}
      >
        <div ref={stage} className={`logo-stage ${stageClassName}${dark ? " dark" : ""}`}>
          <Framed frame={frame} plate={plate} guide={guide}>
            {children}
          </Framed>
        </div>
        {hint ? (
          <span className="copy-hint" aria-hidden="true">
            Click to copy PNG
          </span>
        ) : null}
        <CopyFlash status={copy.status} />
      </button>
      {copy.menu}
    </>
  )
}

// ---- Presets ------------------------------------------------------------------------------

/** Renders one logo file at `size`, the same props its `jsx` spells out. */
function LogoForFile({ file, size }: { file: LogoFile; size: number }) {
  const { layout, title } = file
  const props = { ...logoProps(file.treatment), size, title }
  if (layout === "logomark") return <Logo.Logomark {...props} />
  if (layout === "wordmark") return <Logo.Wordmark size={size} color={props.color} title={title} />
  return <Logo {...props} layout={layout} />
}

/**
 * How much smaller a tight preset draws on white, so the plate and its clear space fit the
 * card's stage. A framed one keeps its size: the plate only fills the frame.
 */
const PLATE_PREVIEW_SCALE = 0.75

/**
 * The card's background switch: two swatches, the checkerboard for none and white for the
 * `-on-white` file.
 */
function BackgroundSwitch({
  white,
  onChange,
}: {
  white: boolean
  onChange: (white: boolean) => void
}) {
  return (
    <div className="bg-switch" role="group" aria-label="Background">
      {[false, true].map((value) => (
        <button
          key={String(value)}
          type="button"
          className={`bg-swatch ${value ? "white" : "clear"}`}
          aria-pressed={white === value}
          title={value ? "On a white background" : "No background"}
          onClick={() => onChange(value)}
        />
      ))}
    </div>
  )
}

/** A preset: the copyable logo, its name, and when to use it. */
function PresetCard({ preset, hint }: { preset: LogoPreset; hint?: boolean }) {
  const { name, when } = preset
  const whiteFile = onWhiteFile(preset.file)
  const [white, setWhite] = useState(false)
  const file = white && whiteFile ? whiteFile : preset.file
  const size = file.plate && !file.frame ? preset.size * PLATE_PREVIEW_SCALE : preset.size
  const exp = useLogoExport({
    frame: file.frame,
    plate: file.plate,
    fileName: file.id,
    usage: file.jsx,
    measureKey: String(size),
  })
  return (
    <div className="card preset">
      <CopyStage
        exp={exp}
        frame={file.frame}
        plate={file.plate}
        dark={file.background === "dark"}
        title={`${file.id}: click to copy the PNG, right-click for the SVG, JSX, or a download`}
        hint={hint}
      >
        <LogoForFile file={file} size={size} />
      </CopyStage>
      <div className="preset-body">
        <div className="preset-head">
          <h3>{name}</h3>
          {whiteFile ? <BackgroundSwitch white={white} onChange={setWhite} /> : null}
        </div>
        <p>{when}</p>
        <DownloadLinks asset={{ type: "logo", slug: file.id }} compact />
      </div>
    </div>
  )
}

// ---- Favicon ------------------------------------------------------------------------------

/** A browser tab strip in light or dark mode, with the favicon the SVG shows there. */
function BrowserTab({ dark }: { dark?: boolean }) {
  return (
    <div className={`tab-strip${dark ? " dark" : ""}`}>
      <span className="tab">
        {dark ? (
          <Logo.Logomark variant="mono" color="#fff" size={16} />
        ) : (
          <Logo.Logomark size={16} />
        )}
        <span className="tab-title">PostHog</span>
        <span className="tab-close" aria-hidden="true">
          ×
        </span>
      </span>
      <span className="tab-mode">{dark ? "Dark mode" : "Light mode"}</span>
    </div>
  )
}

/** The favicon for PostHog's own sites and apps: how it looks in a tab, its files, its tags. */
function FaviconSection() {
  return (
    <>
      <p className="section-lede">
        For PostHog's own sites and apps. The SVG switches to the white logomark in dark mode.
      </p>
      <div className="favicon">
        <div className="card favicon-card">
          <div className="tab-strips" aria-label="The favicon in a light and a dark browser tab">
            <BrowserTab />
            <BrowserTab dark />
          </div>
          <FileRows
            asset={{ type: "logo", slug: "posthog-favicon" }}
            files={FAVICON_FILES.map((file) => ({
              label: file.format.toUpperCase(),
              name: file.title,
              path: faviconPath(file),
              fileName: `${file.id}.${file.format}`,
              format: `favicon ${file.format}`,
            }))}
          />
        </div>
        <CodeBlock slug="logo-favicon-html" code={faviconHtml(SITE_URL)} />
      </div>
    </>
  )
}

// ---- Guidelines ---------------------------------------------------------------------------

function Guidelines() {
  return (
    <>
      <div className="guidelines">
        <Callout type="do" title="Do">
          <ul>
            {LOGO_DOS.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </Callout>
        <Callout type="dont" title="Don't">
          <ul>
            {LOGO_DONTS.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </Callout>
      </div>
      <Callout type="info" title="Using the logo outside PostHog">
        <ul>
          <li>
            Say your product <em>works with</em>, is <em>built with</em>, is <em>built for</em>, or
            is <em>built on</em> PostHog. Don't call it official or suggest we endorse it. “Desktop
            Studio for PostHog” is fine, “Official PostHog Desktop Studio” is not.
          </li>
          <li>
            To say so on your website, add a <Link to="/badges">Built with PostHog badge</Link>.
          </li>
          <li>Use the logo as it is, and keep it out of your project's main branding.</li>
          <li>
            Ask us before using the hedgehogs or other illustrations in anything commercial or in
            marketing.
          </li>
          <li>
            Questions? Email <a href="mailto:marketing@posthog.com">marketing@posthog.com</a>.
          </li>
        </ul>
      </Callout>
    </>
  )
}

// ---- Builder ----------------------------------------------------------------------------

/** A labelled segmented control. */
function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div className="builder-control">
      <span className="builder-control-label">{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={o.value === value ? "active" : undefined}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

type Canvas = "tight" | ExportFrame
type Background = "transparent" | "white"

/** The builder's treatments, from `logo-files.ts`: the same approved color options the presets use. */
const TREATMENTS: { value: LogoTreatment; label: string }[] = [
  { value: "gradient", label: "Full color" },
  { value: "print", label: "Print" },
  { value: "black", label: "Black" },
  { value: "white", label: "White" },
]

/** Preview width per layout; smaller on a padded canvas so the crop guide fits the stage. */
const PREVIEW_SIZE: Record<LogoLayout, { tight: number; framed: number }> = {
  landscape: { tight: 240, framed: 160 },
  stacked: { tight: 130, framed: 100 },
  logomark: { tight: 88, framed: 80 },
  wordmark: { tight: 220, framed: 150 },
}

/**
 * Pick a layout, treatment, and canvas; see the logo, export exactly that as a PNG/SVG, or
 * copy the JSX that renders it. The logomark and wordmark use their `Logo.*` subcomponents.
 *
 * The file is snapshotted from the preview (see svg-export.ts) — with a square/circle canvas
 * the padding is baked in, and the dashed guide previews the crop with the same math.
 */
function Builder() {
  const [layout, setLayout] = useState<LogoLayout>("landscape")
  const [picked, setPicked] = useState<LogoTreatment>("gradient")
  const [canvas, setCanvas] = useState<Canvas>("tight")
  const [background, setBackground] = useState<Background>("transparent")

  const isMark = layout === "logomark"
  const isWordmark = layout === "wordmark"
  // The wordmark is always mono, so it only comes in black or white.
  const treatment = isWordmark && (picked === "gradient" || picked === "print") ? "black" : picked
  const { variant, color } = logoProps(treatment)
  const frame = canvas === "tight" ? undefined : canvas
  // Only the colored logos come on white, as the published files do (PLATE_TREATMENTS).
  const canPlate = PLATE_TREATMENTS.includes(treatment)
  const plate = canPlate && background === "white"

  const props: string[] = []
  if (!isMark && !isWordmark && layout !== "landscape") props.push(`layout="${layout}"`)
  if (!isWordmark && variant !== "gradient") props.push(`variant="${variant}"`)
  if (color) props.push(`color="${color}"`)
  const tag = isMark ? "Logo.Logomark" : isWordmark ? "Logo.Wordmark" : "Logo"
  const jsx = `<${[tag, ...props].join(" ")} />`

  // posthog-logo-stacked-print-square, posthog-logomark-white-circle, …
  const fileName = [
    isMark ? "posthog-logomark" : isWordmark ? "posthog-wordmark" : `posthog-logo-${layout}`,
    treatment,
    frame,
    plate && "on-white",
  ]
    .filter(Boolean)
    .join("-")

  const exp = useLogoExport({
    frame,
    plate,
    fileName,
    usage: jsx,
    measureKey: layout,
  })

  const size = PREVIEW_SIZE[layout][frame ? "framed" : "tight"]
  const title = "PostHog logo builder preview"
  const preview = isMark ? (
    <Logo.Logomark size={size} variant={variant} color={color} title={title} />
  ) : isWordmark ? (
    <Logo.Wordmark size={size} color={color} title={title} />
  ) : (
    <Logo layout={layout} variant={variant} color={color} size={size} title={title} />
  )

  return (
    <div className="card builder">
      <div className="builder-controls">
        <Seg
          label="Layout"
          value={layout}
          onChange={setLayout}
          options={[
            { value: "landscape", label: "Landscape" },
            { value: "stacked", label: "Stacked" },
            { value: "logomark", label: "Logomark" },
            { value: "wordmark", label: "Wordmark" },
          ]}
        />
        <Seg
          label="Variant"
          value={treatment}
          onChange={setPicked}
          options={isWordmark ? TREATMENTS.slice(2) : TREATMENTS}
        />
        <Seg
          label="Canvas"
          value={canvas}
          onChange={setCanvas}
          options={[
            { value: "tight", label: "Tight" },
            { value: "square", label: "Square" },
            { value: "circle", label: "Circle" },
          ]}
        />
        {canPlate ? (
          <Seg
            label="Background"
            value={background}
            onChange={setBackground}
            options={[
              { value: "transparent", label: "None" },
              { value: "white", label: "White" },
            ]}
          />
        ) : null}
      </div>

      <CopyStage
        exp={exp}
        frame={frame}
        plate={plate}
        dark={treatment === "white"}
        stageClassName="builder-stage"
        title={`${fileName}: click to copy the PNG, right-click for the SVG, JSX, or a download`}
      >
        {preview}
      </CopyStage>
      <p className="builder-note">
        {frame ? (
          <>
            Padded for avatar uploads that crop to a {frame} (G2, X, LinkedIn, Reddit, Slack). The
            dashed line shows the crop. The padding is part of the file, so upload it as it is.
          </>
        ) : (
          <>Cropped tight around the logo. For profile pictures, pick Square or Circle.</>
        )}{" "}
        {plate
          ? frame
            ? "On white. "
            : "On white, with the logo's clear space around it. "
          : null}
        Saves as <code>{fileName}</code>.
      </p>
      <CodeBlock slug="logo-builder" code={`${IMPORT_LINE}\n\n${jsx}`} />
    </div>
  )
}

// ---- React API --------------------------------------------------------------------------

const PROPS: { name: string; type: string; def?: string; note: ReactNode }[] = [
  {
    name: "layout",
    type: `"landscape" | "stacked" | "logomark" | "wordmark"`,
    def: `"landscape"`,
    note: (
      <>
        Which lockup to draw. <code>Logo.Logomark</code> and <code>Logo.Wordmark</code> are
        shortcuts for the last two.
      </>
    ),
  },
  {
    name: "variant",
    type: `"gradient" | "print" | "mono"`,
    def: `"gradient"`,
    note: "Full color, flat 4-color for print, or one color.",
  },
  {
    name: "color",
    type: "string",
    def: "currentColor",
    note: (
      <>
        Any CSS color. Only used by <code>mono</code> and the wordmark.
      </>
    ),
  },
  {
    name: "size",
    type: "number",
    def: "100%",
    note: "Width in px. The height follows the aspect ratio.",
  },
  {
    name: "title",
    type: "string",
    note: "Accessible label. Leave it out and the logo is treated as decoration.",
  },
]

const LOGOMARK_PROPS: typeof PROPS = [
  {
    name: "jumpOnClick",
    type: "boolean",
    def: "false",
    note: "Jumps when clicked. Click faster to jump higher.",
  },
  { name: "autoJumpMs", type: "number", note: "Jumps on its own every N milliseconds." },
  { name: "jumpHeight", type: "number", def: "12", note: "How high it jumps, in viewBox units." },
  { name: "airtimeMs", type: "number", def: "400", note: "How long one jump takes." },
  {
    name: "ref",
    type: "LogomarkHandle",
    note: (
      <>
        Call <code>ref.current.jump(magnitude?)</code> to make it jump from your code.
      </>
    ),
  },
]

function PropsTable({ rows }: { rows: typeof PROPS }) {
  return (
    <div className="card props-table">
      <table>
        <thead>
          <tr>
            <th>Prop</th>
            <th>Type</th>
            <th>Default</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.name}>
              <td className="nowrap">
                <code>{p.name}</code>
              </td>
              <td>
                <code>{p.type}</code>
              </td>
              <td className="nowrap">{p.def ? <code>{p.def}</code> : "None"}</td>
              <td>{p.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const IMPERATIVE_CODE = `import { useRef } from "react"
import { Logo, type LogomarkHandle } from "@posthog/brand/logo"

const mark = useRef<LogomarkHandle>(null)

<Logo.Logomark ref={mark} />
<button onClick={() => mark.current?.jump()}>Jump</button>
<button onClick={() => mark.current?.jump(4)}>Jump higher</button>`

/** The imperative handle: jump the mark from buttons outside it. */
function ImperativeJump() {
  const mark = useRef<LogomarkHandle>(null)
  return (
    <div className="imperative-jump">
      <div className="card logo-stage imperative-jump-stage">
        <Logo.Logomark
          ref={mark}
          size={64}
          title="PostHog logomark that jumps when you press a button"
        />
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-primary" onClick={() => mark.current?.jump()}>
            Jump
          </button>
          <button type="button" className="btn" onClick={() => mark.current?.jump(4)}>
            Jump higher
          </button>
        </div>
      </div>
      <CodeBlock slug="logo-imperative-jump" code={IMPERATIVE_CODE} />
    </div>
  )
}

const REACT_EXAMPLE = `${IMPORT_LINE}

<Logo />                              // standard
<Logo variant="mono" color="#fff" />  // light, for dark backgrounds
<Logo layout="stacked" />             // stacked
<Logo.Logomark size={32} />           // logomark, 32px wide`

function ReactSection() {
  return (
    <>
      <p className="section-lede">
        Every logo on this page comes from the same <code>&lt;Logo&gt;</code> component. Right-click
        a preset to copy its JSX, or build your own above.
      </p>
      <CodeBlock slug="logo-react" code={REACT_EXAMPLE} />

      <h3 className="props-subhead">Props</h3>
      <PropsTable rows={PROPS} />
      <h3 className="props-subhead">
        <code>Logo.Logomark</code> only
      </h3>
      <PropsTable rows={LOGOMARK_PROPS} />
      <p className="section-lede">
        It also accepts any regular <code>&lt;svg&gt;</code> prop, like <code>className</code>,{" "}
        <code>style</code>, or <code>onClick</code>.
      </p>

      <h3 className="props-subhead">Jump from your own code</h3>
      <p className="section-lede">
        The logomark's <code>ref</code> is a <code>LogomarkHandle</code>. Call <code>jump()</code>{" "}
        on it whenever you like, with an optional magnitude.
      </p>
      <ImperativeJump />
    </>
  )
}

// ---- Page -------------------------------------------------------------------------------

export function LogoPage() {
  useSeo("/logo")
  const { hash } = useLocation()

  // The page mounts from a lazy chunk after the browser's own jump to the fragment, so a link
  // to /logo#using-the-logo would otherwise land at the top.
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [hash])

  return (
    <div>
      <PageHeader eyebrow="@posthog/brand/logo" title="Logo">
        The approved PostHog logos and when to use each one. Click a logo to copy it as a PNG, or
        right-click for the SVG, the JSX, or a download.
      </PageHeader>

      <section className="section">
        <h2>Presets</h2>
        <p className="section-lede">
          The download and copy links never change, so you can link to them or send them to a
          vendor. The colored logos also come on a white background: pick the white swatch on the
          card.
        </p>
        <div className="grid grid-presets">
          {LOGO_PRESETS.map((preset, i) => (
            <PresetCard key={preset.file.id} preset={preset} hint={i === 0} />
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Favicon</h2>
        <FaviconSection />
      </section>

      <section className="section">
        <h2>Guidelines</h2>
        <Guidelines />
      </section>

      <section className="section" id={LOGO_GUIDELINES_ANCHOR}>
        <h2>Using the PostHog logo</h2>
        <ul>
          {LOGO_USAGE_GUIDELINES.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
          <li>
            Questions? Email{" "}
            <a href={`mailto:${LOGO_GUIDELINES_CONTACT}`}>{LOGO_GUIDELINES_CONTACT}</a>.
          </li>
        </ul>
        <p className="section-lede">
          {LOGO_GUIDELINES_SCOPE} The <a href={LICENSE_URL}>repository license</a> lists which files
          each covers.
        </p>
      </section>

      <details className="logo-group section" open>
        <summary>
          <h2>None of these fit? Build a custom logo</h2>
        </summary>
        <p className="section-lede">
          Pick a layout, a variant, a square or circle canvas for avatars, and a white background if
          you need one. Then export it as a PNG or SVG, or copy the JSX.
        </p>
        <Builder />
      </details>

      <section className="section">
        <h2>Use it in React</h2>
        <ReactSection />
      </section>
    </div>
  )
}
