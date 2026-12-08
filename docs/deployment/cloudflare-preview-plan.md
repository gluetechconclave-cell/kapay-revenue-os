# Cloudflare deployment readiness — KAPAY Revenue OS

**Status:** audit and rollout plan only. No Cloudflare resources or settings were changed in this review.

## Existing Cloudflare state verified (read-only re-audit, 2026-12-08)

The account currently contains **two similarly named Worker/repository pipelines**. This is a material parallel-application and deployment-source risk and must be resolved before enabling any new deployment path.

| Worker | Connected GitHub repository | Active trigger | Static assets | Latest observed build |
|---|---|---|---|---|
| `kapay-revenue-os` | `gluetechconclave-cell/kapay-revenue-os` | No — its historical trigger is deleted | No | Historical attempts failed during repository fetch |
| `kapay-revenue-os-deploy` | `gluetechconclave-cell/kapay-revenue-os-deploy` | Yes — active, branch filter `main` | Yes | Successful build on 2026-12-08 |

Additional verified details:

- The `kapay-revenue-os` Worker is dashboard-template deployed and has no static assets. Its old GitHub trigger is deleted; the historical failed builds belong to this old trigger.
- The separate `kapay-revenue-os-deploy` Worker has static assets and an active Workers Builds trigger connected to a **different repository** with the suffix `-deploy`. Automatic builds are enabled and the trigger watches `main`.
- The second Worker has Preview support enabled in its build configuration. This confirms the setting, not that a safe preview of the current React branch has been deployed or tested.
- A read-only inspection of the connected `kapay-revenue-os-deploy` repository shows it is not a simple mirror of the React foundation: its README describes a static deployment, its root contains a legacy `index.html` and `payments.html`, and it has its own Supabase Edge Functions, migrations, workflows, and documentation. Treat it as a separate legacy application/deployment source until a deliberate migration is designed.
- The current React foundation is in `kapay-revenue-os` on `feature/react-foundation`; it is not what the active `-deploy` pipeline is building.
- Both pipelines use an empty build command and `npx wrangler deploy` as the production deploy command.
- The second pipeline has successful builds through 2026-12-08. It must not be assumed to deploy the current React app until its repository contents and artifact are compared with PR #2.
- The original repository's old trigger is deleted; the separate `-deploy` repository's trigger is not deleted.
- No Cloudflare resources, triggers, repository connections, settings, deployments, DNS, or secrets were changed in this re-audit.

**Decision:** do not create a third Worker, a new repository, or another build trigger. First establish how the legacy static deployment in `kapay-revenue-os-deploy` should coexist with or be migrated to the React foundation in `kapay-revenue-os`. Until that is verified, leave both pipelines untouched.

## Current application shape

- Frontend: React + TypeScript + Vite.
- Production build output: `dist/`.
- Current project has no `wrangler.jsonc`, `wrangler.json`, `wrangler.toml`, or `cloudflare.config.ts`.
- The existing Worker script is not yet configured as a static-asset SPA host.

## Recommended deployment architecture

Use Cloudflare Workers with Workers Static Assets for the React SPA. The Cloudflare Vite plugin is the recommended integration for Vite applications; its build output can be built and previewed locally before deployment.

For this project, the Cloudflare `cf` CLI is the preferred setup path because the repository does not already contain a Wrangler configuration. The documented `cf init .` flow detects an existing Vite app and configures the Cloudflare Vite plugin, `cloudflare.config.ts`, observability defaults, and a deploy script. It should be run and reviewed in the feature branch before connecting any automatic deploy trigger.

SPA routing must use the single-page-application not-found behavior so client-side routes resolve to the app shell.

## Safe rollout sequence

1. Keep the current Worker and its deployments unchanged.
2. Configure Cloudflare Vite support in `feature/react-foundation` using the supported `cf` setup flow; review every generated file and dependency.
3. Add local preview/build validation and ensure the generated build output contains the SPA fallback configuration.
4. Create a dedicated preview deployment target for `feature/react-foundation`. Do not point this trigger at `main`.
5. Confirm preview builds use isolated resources and do not route production traffic or reuse production-only secrets unnecessarily.
6. Test the preview URL, refresh/deep links, login, logout, password recovery redirect, responsive layouts, and asset caching.
7. Add the preview origin to Supabase Auth Redirect URLs only after the preview hostname is known and the user approves the Auth configuration change.
8. Keep Production deploy trigger disabled until RLS hardening, user acceptance, and a separate explicit Production approval.

## Blockers before preview automation

- No active Workers Builds trigger is present.
- Previous repository fetch attempts failed; the exact cause remains unconfirmed.
- The Worker currently has no static assets configured.
- The current frontend build is verified by GitHub Actions, but Cloudflare preview behavior is not yet tested.
- Supabase Auth Redirect URLs do not yet include a confirmed preview origin.

## Explicit non-actions

This plan does not create or delete Workers, build triggers, repository connections, build tokens, deployments, routes, DNS records, secrets, bindings, or Supabase Auth settings. No Production traffic was changed.
