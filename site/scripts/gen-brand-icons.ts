// Generates the site's favicons and app icons into `site/public/`.
//
// Everything here is drawn from the <Logo> geometry this repo already owns
// (`src/logo/geometry.ts`, the same paths the component renders), through the same renderer
// the build uses for the published `/logo/*` files (`agent/logo-render.ts`). Nothing is
// hand-drawn in an image editor, so re-running this after a logo change reproduces every icon.
// The social card (`og.png`) is the exception: it is a designed illustration, committed
// as-is, and this script does not touch it.
//
// The output is COMMITTED to `site/public/` rather than emitted during `vite build`: these
// files change roughly never, and the dev server needs them too.
//
// Run it with `pnpm gen:site-icons` from the repo root (or `pnpm gen:icons` inside `site/`)
// whenever `src/logo/geometry.ts` changes.

import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  adaptiveFaviconSvg,
  appleTouchIcon,
  faviconIco,
  logomarkPng,
} from "../agent/logo-render.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = join(HERE, "..", "public")

/** Page background of the site itself (theme.css `--bg-subtle`, PostHog's off-white). */
const OFF_WHITE = "#f4f3ee"

async function main(): Promise<void> {
  mkdirSync(PUBLIC_DIR, { recursive: true })
  const out = (name: string, data: Buffer | string) => {
    writeFileSync(join(PUBLIC_DIR, name), data)
    const kb = (Buffer.byteLength(data as Buffer) / 1024).toFixed(1)
    console.log(`  ${name.padEnd(28)} ${kb.padStart(7)} KB`)
  }

  console.log("Generating site icons from the brand package…")

  // Vector favicon first: it is what modern browsers actually use, and it stays crisp on any
  // display. It is the published /logo/posthog-favicon.svg, so it follows dark mode too.
  out("favicon.svg", adaptiveFaviconSvg())
  out("favicon.ico", await faviconIco())
  // Google's crawler wants a raster favicon that is a multiple of 48px.
  out("favicon-96x96.png", await logomarkPng(96, { pad: 0.2 }))

  // iOS ignores transparency and composites app icons on black, so this one gets the
  // site's own off-white plate and a little more padding for the rounded-corner mask.
  out("apple-touch-icon.png", await appleTouchIcon(OFF_WHITE))

  // PWA / Android install icons named in site.webmanifest. The maskable one keeps the
  // mark inside the 80% safe zone so a circular mask never clips it.
  out("icon-192.png", await logomarkPng(192, { pad: 0.28, bg: OFF_WHITE }))
  out("icon-512.png", await logomarkPng(512, { pad: 0.28, bg: OFF_WHITE }))
  out("icon-maskable-512.png", await logomarkPng(512, { pad: 0.45, bg: OFF_WHITE }))
}

await main()
