# Cloudflare deployment readiness — KAPAY Revenue OS

**Status:** audit and rollout plan only. No Cloudflare resources or settings were changed in this review.

## Existing Cloudflare state verified

- Cloudflare connection is active and resolves to the existing account.
- An existing Worker named `kapay-revenue-os` is present.
- The Worker reports `has_assets: false`, `has_modules: true`, and `last_deployed_from: dash_template`.
- The latest two recorded deployments were dashboard-template uploads on 2026-12-06. They are not GitHub-triggered deployments.
- A previous Workers Builds trigger is marked deleted. Its recorded branch filter was `main`, its build command was empty, and its deploy command was `npx wrangler deploy`.
- The repository connection metadata still exists, but the build trigger is deleted.
- Previous build attempts stopped during repository cloning with the message `Failed: error occurred while fetching repository`. The logs do not establish the precise underlying cause.
- No active GitHub-to-Cloudflare build trigger was confirmed.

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
