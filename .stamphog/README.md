# .stamphog

This repository's [Stamphog](https://github.com/PostHog/posthog/blob/master/products/stamphog/README.md) configuration. Stamphog reads these files from `main` only, so a PR can't change the rules that review it, and every edit to them needs a human approval.

`policy.yml` declares only what differs from the shipped default:

- `release_pipeline` (new, for everyone): the workflows that publish to npm or push to `main` (every workflow but `ci.yml`), `scripts/commit-to-main.ts`, `scripts/stamp-release.ts` and the changesets config. These always need a human.
- `infra_cicd` drops its generic `.github/workflows` pattern, because `release_pipeline` and `ci_workflows` now cover the workflows.
- `ci_workflows` (new, owner-only): `ci.yml`, which only builds and tests. Stamphog approves changes by `team-growth` and refuses everyone else's.
- `edge` (new, owner-only): the MCP server and the image makers Worker (`functions/`, `edge/`), public endpoints with security settings. Approved for `team-growth` only.
- `deps_toolchain` becomes owner-only: `pnpm-lock.yaml` and `.nvmrc` changes are approved for `team-growth` only.
- `stamphog_policy` also covers every `owners.yaml`, which decides whose PRs count as the owning team's.
- `deny_exceptions` lifts `billing`, `auth` and `crypto_secrets` for images under `assets/`, `site/public/` and `site/src/assets/`, because hoggie and crest names (the "billing" crest) trip them. Those files still get an agent review.
- `allow` adds `.woff2`, so a font-only change is approved like an image-only one.
- `size_gate` is raised to the shipped ceilings, 1500 lines and 75 files.

`owners.yaml` at the root names `team-growth` and `team-graphics` as the owners. Stamphog counts a PR by a member of either team as the owning team's, so it can approve their changes in areas it would otherwise escalate to a human.

`steering.md` tells the reviewer what is and isn't risky in this repository.

`site/.env.production` (a public origin-trial token) still matches `crypto_secrets` for everyone. It changes about once a year.

To test a change to `policy.yml`, import Stamphog's `gates.py` with `STAMPHOG_REPO_ROOT` pointing at this repository: it loads and validates the merged policy, and `gates.deny_matches(files)` shows what each file trips.
