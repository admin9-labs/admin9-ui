# AGENTS.md

## Scope

This repository owns the backend-agnostic `@admin9-labs/admin9-ui` Vue component package.
Keep concrete API URLs, authentication, stores, routes, application permissions, and business fields in consuming apps.

Public APIs must be components that fill broadly needed gaps in Arco Design Vue, plus the types, locale, styles, and internal implementation required by those components.
Do not expose general-purpose hooks, utility functions, or consuming-app infrastructure. `useLoading` and `useVisible` are internal implementation details only.
The Admin9 `Grid`, `GridToolbar`, and `GridTable` family belongs to the application shared layer and must not move here.

## Task guide

- New components: check [DESIGN.md](./DESIGN.md) for scope, existing Arco coverage, and component boundaries before implementation.
- Public API changes: follow the API consistency rules in [DESIGN.md](./DESIGN.md). Check runtime behavior, public types, component docs, tests, and `tests/consumer-fixture` together.
- Layout or interaction changes: use ego lite to verify the affected scenarios in [browser acceptance](./CONTRIBUTING.md#全组件契约验收).
- Localization changes: check both locales and language switching. For integration changes, follow [vue-i18n compatibility checks](./CONTRIBUTING.md#vue-i18n-消费兼容性).
- Dependency changes: check the published `peerDependencies` and verify affected consumer configurations with the packed library.
- Release preparation: follow [RELEASING.md](./RELEASING.md). Keep operational release details out of consumer-facing documentation.

## Commands

Repository development and CI use Node 24 with pnpm 10.5.2. This is a repository toolchain baseline, not a package-consumer runtime restriction. Do not add a repository-only `packageManager` pin to the published manifest.

Contributor setup and routine checks are documented in [CONTRIBUTING.md](./CONTRIBUTING.md).

```bash
corepack pnpm@10.5.2 install --frozen-lockfile
# During development, run only checks relevant to the changed scope.
corepack pnpm@10.5.2 exec vitest run tests/file-picker.spec.ts
corepack pnpm@10.5.2 run type:check
corepack pnpm@10.5.2 run lint
corepack pnpm@10.5.2 run changelog:check

# Run at most once locally before handing off a release candidate.
corepack pnpm@10.5.2 run release:check
```

GitHub Actions is the final authority for pull requests, main pushes, and releases. Do not duplicate the full gate locally after an unchanged candidate has passed it.

Do not publish a version until the exact real tarball being published has passed isolated consumer verification. Release tags trigger `.github/workflows/release.yml`; local npm credentials are not part of the release path.

`CHANGELOG.md` is the source of truth for GitHub Release Notes. Every release candidate must move the prepared entries from `Unreleased` into a dated `## [X.Y.Z] - YYYY-MM-DD` section matching `package.json`.
