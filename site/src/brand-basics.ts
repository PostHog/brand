// The brand basics: the few decisions an agent needs to make something look like PostHog
// (page colors, text on color, buttons, type, logo and hoggie rules, voice), as plain data.
// Served by the `get_brand_basics` tool (brand-tools.ts → WebMCP and the remote MCP server).
//
// Hand-maintained, like static/colors.ts: the Graphics team owns these values. Most match
// posthog.com; the brand colors themselves come from the package palette, not from here.
// Agreed by the Graphics team in Dec 2026 (the "PostHog brand basics" design system).

export interface BrandBasics {
  test: string
  neutrals: Record<
    "bg" | "surface" | "divider" | "text" | "textMuted",
    { light: string; dark: string; use: string }
  >
  color: { rules: readonly string[]; textOnColor: Record<string, string> }
  buttons: {
    primary: { fill: string; border: string; shadow: string; label: string }
    darkMode: { fill: string; border: string; shadow: string }
    notes: readonly string[]
  }
  type: {
    family: string
    weights: Record<"title" | "subhead" | "body", { weight: number; face: string }>
    sizes: Record<string, string>
    code: string
    highlight: string
    rules: readonly string[]
  }
  shadows: Record<"card" | "popover", string>
  radius: Record<"xs" | "sm" | "md" | "lg" | "xl", string>
  logo: readonly string[]
  hoggies: readonly string[]
  voice: readonly { do: string; dont: string }[]
  checklist: readonly string[]
}

export const BRAND_BASICS: BrandBasics = {
  test: "Cover the logo. Does it still feel like PostHog? Handcrafted, slightly weird, thoughtful.",
  neutrals: {
    bg: { light: "#FDFDF8", dark: "#1E1F23", use: "Page background." },
    surface: { light: "#EEEFE9", dark: "#232429", use: "Cards and raised areas on bg." },
    divider: { light: "#D0D1C9", dark: "#4B4B4B", use: "Dashed dividers and borders." },
    text: {
      light: "#111111",
      dark: "#EEEFE9",
      use: "All text on bg and surface. Paragraphs at 90% opacity.",
    },
    textMuted: { light: "#4D4F46", dark: "#BFC1B7", use: "Captions and metadata." },
  },
  color: {
    rules: [
      "Neutrals carry the layout. Brand color guides attention; it doesn't decorate.",
      "One or two brand colors per piece. Bright color belongs in illustrations.",
      "Solid backgrounds, no gradients.",
      "Fade with opacity, not new colors: body 90%, links 95%, hover 100%.",
      "Brand colors are never error or warning colors.",
      "Tangerine (#FF5C1C) is the accent for highlights and links. Tangerine links are bold only; body-copy links are #111 with a #111 underline.",
      "Cobalt (#0457FF) is the PostHog blue.",
    ],
    textOnColor: {
      cobalt: "white",
      purple: "white",
      violet: "white",
      blue: "white",
      coral: "white",
      tangerine: "white",
      "corn-blue": "#111 or white",
      green: "#111 or white",
      teal: "#111 or white",
      lime: "#111 or white",
      yellow: "#111",
      lemon: "#111",
      lighter: "#111 on every lighter tint",
    },
  },
  buttons: {
    primary: { fill: "#EB9D2A", border: "#B17816", shadow: "#CD8407", label: "#111" },
    darkMode: { fill: "#EB9D2A", border: "#835C19", shadow: "#99660E" },
    notes: [
      "posthog.com's raised button: a face lifted above a shadow block of the darker color. It lifts further on hover and drops when pressed.",
      "Primary buttons are website orange (#EB9D2A), not tangerine.",
      "Labels are RoundHog SemiBold (700), sentence case.",
      "Secondary: white face on the orange shadow. Outline: white face with a yellow (#F7A501) border.",
    ],
  },
  type: {
    family: "RoundHog",
    weights: {
      title: { weight: 800, face: "Bold" },
      subhead: { weight: 700, face: "SemiBold (subheads, links, buttons)" },
      body: { weight: 400, face: "Regular" },
    },
    sizes: {
      hero: "48px (36px on phones)",
      section: "36px (30px on smaller screens)",
      title: "28px (docs and blog)",
      subsection: "20px",
      subhead: "18px",
      body: "16px, line height 28px",
      small: "15px",
      caption: "13px",
    },
    code: "Source Code Pro",
    highlight:
      "Headlines may highlight one key word or short phrase: the words take a brand color, with a band of the same color at 20% behind them, slightly shorter than the line. On dark backgrounds the highlight can be white.",
    rules: [
      "Sentence case everywhere.",
      "Squeak and Loud Noises are hedgehog-art fonts: never fake them.",
    ],
  },
  shadows: {
    card: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
    popover: "0 25px 50px -12px rgba(0,0,0,0.25)",
  },
  radius: { xs: "2px", sm: "4px", md: "6px", lg: "8px", xl: "20px" },
  logo: [
    "Ask whether it's a PostHog project before adding the logo. Hoggies are fine for PostHog people's side projects; the logo isn't.",
    "Call get_logo_guidelines to pick a version.",
    "Never recolor, stretch, rotate, fade or animate it.",
    "The black logo is #111, not #000.",
  ],
  hoggies: [
    "Use the real ones from this site. Never AI-made or redrawn.",
    "Flip them unless the art has text. Crop freely. Recolor clothes, never the body.",
    "Any background, light or dark.",
    "Several on one page should look about the same height, judged by the hedgehog itself, not the image box. One hero hoggie may be bigger.",
  ],
  voice: [
    {
      do: "Feature flags that don't slow you down",
      dont: "Supercharge your feature delivery workflow",
    },
    { do: "See exactly what your users are doing", dont: "Unlock actionable user insights" },
  ],
  checklist: [
    "RoundHog, sentence case",
    "Neutral page, one or two accents",
    "Text passes 4.5:1",
    "Right logo, with clear space (and only on PostHog projects)",
    "Hoggies on one page look the same scale",
    "No gradients, emojis or AI art",
  ],
}
