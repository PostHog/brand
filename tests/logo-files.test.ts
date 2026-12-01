import { describe, expect, it } from "vitest"
import { FAVICON_FILES, faviconPath } from "../site/src/favicon-files.ts"
import { LOGO_FILES, LOGO_PRESETS } from "../site/src/logo-files.ts"

// Every logo file id is a public URL, brand.posthog.com/logo/<id>.svg|png, that other sites
// hotlink and vendors are sent. The site has no redirects, so a renamed or dropped id is a
// broken link out in the world. Add new ids here when you publish them; never remove one.
const PUBLISHED_IDS = [
  "posthog-logo",
  "posthog-logo-print",
  "posthog-logo-black",
  "posthog-logo-white",
  "posthog-logo-stacked",
  "posthog-logo-stacked-print",
  "posthog-logo-stacked-black",
  "posthog-logo-stacked-white",
  "posthog-logomark",
  "posthog-logomark-print",
  "posthog-logomark-black",
  "posthog-logomark-white",
  "posthog-wordmark-black",
  "posthog-wordmark-white",
  "posthog-logomark-square",
  "posthog-logomark-square-print",
  "posthog-logomark-square-black",
  "posthog-logomark-square-white",
  "posthog-logomark-circle",
  "posthog-logomark-circle-print",
  "posthog-logomark-circle-black",
  "posthog-logomark-circle-white",
  "posthog-logo-on-white",
  "posthog-logo-print-on-white",
  "posthog-logo-stacked-on-white",
  "posthog-logo-stacked-print-on-white",
  "posthog-logomark-on-white",
  "posthog-logomark-print-on-white",
  "posthog-logomark-square-on-white",
  "posthog-logomark-square-print-on-white",
  "posthog-logomark-circle-on-white",
  "posthog-logomark-circle-print-on-white",
]

describe("logo files (site/src/logo-files.ts)", () => {
  const ids = LOGO_FILES.map((file) => file.id)

  it("still publishes every id it ever published", () => {
    expect(PUBLISHED_IDS.filter((id) => !ids.includes(id))).toEqual([])
  })

  it("lists every id here, so a new one is pinned too", () => {
    expect(ids.filter((id) => !PUBLISHED_IDS.includes(id))).toEqual([])
  })

  it("has unique ids", () => {
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("points every preset at a published file", () => {
    for (const preset of LOGO_PRESETS) expect(ids).toContain(preset.file.id)
  })
})

// The favicon files (site/src/favicon-files.ts) are public URLs in the same way.
const PUBLISHED_FAVICON_PATHS = [
  "/logo/posthog-favicon.svg",
  "/logo/posthog-favicon.ico",
  "/logo/posthog-apple-touch-icon.png",
]

describe("favicon files (site/src/favicon-files.ts)", () => {
  const paths = FAVICON_FILES.map(faviconPath)

  it("publishes exactly the pinned paths", () => {
    expect([...paths].sort()).toEqual([...PUBLISHED_FAVICON_PATHS].sort())
  })

  it("doesn't collide with a logo file", () => {
    const logoPaths = LOGO_FILES.flatMap((f) => [`/logo/${f.id}.svg`, `/logo/${f.id}.png`])
    expect(paths.filter((p) => logoPaths.includes(p))).toEqual([])
  })
})
