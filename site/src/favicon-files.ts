// The PostHog favicon as published files: one table shared by the Logo page's Favicon section
// and the build (`agent/`), which writes each one to `/logo/<id>.<format>` (rendered by
// `agent/logo-render.ts` from the logo geometry) and lists them in the markdown and
// catalog.json. The site's own favicons in `public/` come from the same renderer.
//
// Like the logo files, these are public URLs that PostHog's other sites and apps link to, so
// never rename or drop one. `tests/logo-files.test.ts` pins them, so this file imports nothing
// that needs the package built (the root typecheck runs before the build).

export type FaviconFormat = "svg" | "ico" | "png"

export interface FaviconFile {
  /** File stem: /logo/<id>.<format>. */
  id: string
  format: FaviconFormat
  title: string
  /** What it's for, in one line. */
  note: string
  /** The `<link>` that uses it. */
  link: (url: string) => string
}

export const FAVICON_FILES: readonly FaviconFile[] = [
  {
    id: "posthog-favicon",
    format: "svg",
    title: "SVG favicon",
    note: "Follows light and dark mode: the full-color logomark on light, the white one on dark. Chrome, Edge and Firefox use it.",
    link: (url) => `<link rel="icon" href="${url}" type="image/svg+xml" />`,
  },
  {
    id: "posthog-favicon",
    format: "ico",
    title: "ICO favicon",
    note: "16, 32 and 48 px in full color, for browsers and crawlers that don't take SVG.",
    link: (url) => `<link rel="icon" href="${url}" sizes="32x32" />`,
  },
  {
    id: "posthog-apple-touch-icon",
    format: "png",
    title: "Apple touch icon",
    note: "180×180 on white, for iOS home screens and Safari.",
    link: (url) => `<link rel="apple-touch-icon" href="${url}" />`,
  },
]

/** Site path of a favicon file, e.g. `/logo/posthog-favicon.svg`. */
export function faviconPath(file: FaviconFile): string {
  return `/logo/${file.id}.${file.format}`
}

const byFormat = (format: FaviconFormat): FaviconFile =>
  FAVICON_FILES.find((file) => file.format === format)!

/**
 * The `<head>` tags for all of them, on the site at `siteUrl`, the way the site's own head has
 * them: the ICO's `sizes="32x32"` keeps Chrome from picking it over the SVG.
 */
export function faviconHtml(siteUrl: string): string {
  return (["ico", "svg", "png"] as const)
    .map(byFormat)
    .map((file) => file.link(`${siteUrl}${faviconPath(file)}`))
    .join("\n")
}
