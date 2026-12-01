This repository is `@posthog/brand`, PostHog's brand assets as an npm package, and brand.posthog.com, the site that shows them. Most PRs are assets, site pages, styles, copy and docs. Judge risk with that in mind.

Not risky territory here:

- The site's pages, components, styles and copy (`site/src/`), and its markdown docs (`site/agent/pages/`).
- The image makers' drawing and settings code (`site/src/image-maker/`).
- Asset files, generated icons and fonts, and the reference snapshots in `site/tests/makers/`.
- Build-time site plugins that only write static files (`site/*-plugin.ts`, `site/agent/`).

Risky territory here, beyond the defaults:

- The package's public surface: `src/` outside `src/generated/`, the `exports` map in `package.json`, and the naming rules in `scripts/codegen.ts` and `scripts/lib/`. A renamed or removed export breaks consumers. Such a change needs a changeset in `.changeset/`, and a missing one is a substantive concern.
- `site/agent-plugin.ts`'s `_headers` (CORS, caching, cross-origin policy) and the stable URL tables (`site/src/agent-paths.ts`, `site/src/logo-files.ts`, `site/src/favicon-files.ts`, `site/src/badge-files.ts`). Other sites hotlink those URLs and the site has no redirects, so renaming or dropping one breaks them. `tests/logo-files.test.ts` pins the logo URLs; removing a pinned entry is a substantive concern.
- Licensing text: `LICENSE`, the logo usage guidelines in `site/src/logo-files.ts`, and the license sections of the README and docs.
- The analytics setup (`site/src/analytics.ts`, `site/src/posthog-project.ts`): it sends events to posthog.com's project.
