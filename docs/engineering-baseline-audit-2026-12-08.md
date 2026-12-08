# Engineering baseline audit — 2026-12-08

## Scope and safety

Read-only inspection of the connected GitHub repository and the existing Supabase project. No production schema, data, Auth settings, Edge Functions, Cloudflare configuration, or deployment settings were changed.

## Repository baseline

- Repository: `gluetechconclave-cell/kapay-revenue-os`
- Default branch: `main`
- Inspected tree: `README.md`, `index.html`
- No `package.json`, React/TypeScript source tree, test suite, or GitHub Actions workflow was present in the inspected branch.
- The current `index.html` is a single-page Cloud Starter 0.2 using Supabase JS v2 from esm.sh.

This means the previously discussed React migration cannot be safely resumed from this repository snapshot: the React source and its migration history are not present. Do not overwrite the existing starter or invent a migration from unavailable source.

## Supabase baseline

- Existing project `oliyosohbvroweyywzhf` is `ACTIVE_HEALTHY`, region `ap-southeast-1`, PostgreSQL 17.
- 19 migrations are recorded through `scope_affiliate_payout_instrument_to_owner`.
- 30 public base tables were reported by the read-only inventory.
- The existing schema contains CRM, delivery, affiliate monetization, and user financial profile modules.
- Six directions are seeded:
  - DIR-01 — Реклама и управление трафиком
  - DIR-02 — Аналитика и отслеживание
  - DIR-03 — SEO и развитие сайтов
  - DIR-04 — ИИ и автоматизация бизнеса
  - DIR-05 — Монетизация площадок и платформ
  - DIR-06 — Партнёрская монетизация трафика

The current database therefore has five core service directions plus a sixth affiliate-monetization direction. Preserve this distinction in product navigation and reporting.

## Findings requiring review

### 1. Accounts and contacts read policies are broader than direction-scoped policies

The inspected policies for `public.accounts` and `public.contacts` allow SELECT whenever `auth.uid()` is non-null. In contrast, direction-linked records such as leads, opportunities, tasks, and activities use `private.has_direction_access(direction_id)`.

The current accounts/contacts schema does not itself expose a `direction_id` column. This may be an intentional shared CRM design, but it means direction membership alone does not scope reads of these two tables. Confirm the intended hybrid client-base model before changing policies or schema. Do not apply a speculative RLS migration.

### 2. Admin provisioning is an operational prerequisite

The browser starter permits self-registration and tells a new user to request the admin role. The role registry is in the private schema and its tables have RLS enabled without client-facing policies. This is a sensible reason not to grant roles from browser code. A controlled owner/admin provisioning procedure is needed before first-user onboarding can be considered complete.

### 3. Supabase advisor notices

The current advisor snapshot reported:
- Warning: leaked-password protection is disabled.
- Warning: multiple permissive SELECT policies on `public.affiliate_payout_routes`.
- Info: two private tables have RLS enabled and no policies.
- Info: two foreign-key indexes are missing on `public.user_affiliate_payout_profiles`.
- Numerous unused-index notices. With a new/empty workload these are not sufficient grounds to drop indexes.

Enable leaked-password protection in Auth settings after owner review. Review policy consolidation and missing indexes as separate changes with migration and regression checks. Do not drop unused indexes until real workload evidence exists.

### 4. Starter UI is not production-ready

The inspected page is a functional starter shell, not the planned React application. It has basic auth, navigation, table rendering, and prompt-based record creation. It does not establish production-grade form validation, edit/delete workflows, role administration, robust error handling, automated tests, or verified end-to-end behavior.

## Safe next implementation sequence

1. Recover the intended React source or explicitly approve a clean React rebuild from the existing database schema.
2. Generate and commit typed Supabase database definitions; pin dependencies and add a lockfile.
3. Implement a shared typed Supabase client, session lifecycle, query cache, cancellation, and centralized error handling.
4. Resolve the accounts/contacts visibility decision before asserting tenant/direction isolation.
5. Add authorization tests for admin, direction manager, specialist, member, and unrelated authenticated users.
6. Add CI, unit tests, and browser-level smoke tests.
7. Deploy only to a non-production Preview target first; production publishing remains gated by owner approval.

## Verification limits

This audit is based on repository contents, Supabase project metadata, table/migration inventories, advisor output, and read-only policy/function inspection. It did not execute authenticated multi-user RLS test cases and does not certify the database as secure.
