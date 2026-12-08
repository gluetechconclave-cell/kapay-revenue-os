# CRM access model — hybrid (approved 2026-12-08)

## Decision

The product uses a hybrid CRM access model:

- **Accounts (companies):** shared company directory for authenticated workspace members, subject to role and workspace boundaries. Shared visibility does not automatically make every field suitable for every user.
- **Contacts (people):** restricted by ownership and explicit business relationship. A user may read a contact when they own it, have an approved role-based exception, or have access to a direction-linked record that references the contact. Administrators may access all contacts.
- **Direction-owned work:** leads, opportunities, tasks and activities remain scoped to the user's direction memberships. Read access uses `private.has_direction_access(direction_id)`; write access uses `private.can_edit_direction(direction_id)`.
- **Administration:** administrative privileges must come from trusted server-side role provisioning (currently `private.user_roles`), never browser input or user-editable `user_metadata`.

## Current database facts verified

Project: `oliyosohbvroweyywzhf` (PostgreSQL 17).

- `accounts` contains company profile fields and a free-text `notes` field; it has `created_by`.
- `contacts` contains `account_id`, `full_name`, `email`, `phone`, `job_title`, `notes`, and `created_by`; it does **not** currently have `owner_id` or `direction_id`.
- `leads` and `opportunities` contain `direction_id`, `account_id`, `contact_id`, and `owner_id`.
- `activities` contains `direction_id`, `account_id`, `contact_id`, and `opportunity_id`.
- Current SELECT policies on both `accounts` and `contacts` only check that `auth.uid()` is not null. This means any authenticated user can currently read every row in those tables.
- Direction-scoped SELECT policies already exist for `leads`, `opportunities`, `tasks`, and `activities`.
- Existing helpers `private.is_admin()`, `private.has_direction_access(uuid)`, and `private.can_edit_direction(uuid)` are SECURITY DEFINER functions in the private schema. Review their execute grants and ownership as part of the eventual RLS hardening; do not casually replace them.

## Important implementation nuance

The current `contacts` table has no direct direction or owner field beyond `created_by`. A combined access policy cannot be safely inferred just from the current columns. Before a production migration, choose and implement one explicit relationship model:

1. Add a normalized contact-to-direction assignment relation (recommended for a contact legitimately shared across multiple directions), with unique contact/direction membership rows and trusted write paths; or
2. Derive access through existing direction-linked leads/opportunities/activities, while retaining owner/admin access and defining how access behaves when the last linked record is deleted or reassigned.

Do not add a guessed `direction_id` to contacts: it would incorrectly force a single-direction relationship.

## Proposed field handling

- Company directory list: expose only approved company profile fields.
- Company `notes`: treat as restricted/internal until field-level sensitivity is decided; table-level RLS alone cannot hide one column from users who can read the row.
- Contact name, job title and work contact channels: return only after the row-level contact predicate is enforced.
- Contact `notes`: treat as restricted/internal pending a separate decision.
- Never fetch contact email/phone into the browser while the current broad SELECT policy remains in Production.

If broad shared company visibility is desired but company notes are private, use a carefully granted security-invoker view or a separate private notes table; do not assume a normal view preserves RLS. Verify grants and Postgres 15+ `security_invoker` behavior.

## Role and action matrix

| Actor | Company profile | Company notes | Contacts | Direction records |
|---|---|---|---|---|
| Anonymous | No | No | No | No |
| Authenticated member | Shared approved fields | Restricted | Own / explicitly related | Read assigned directions |
| Specialist | Shared approved fields | Restricted | Own / explicitly related | Read and edit assigned directions per existing helper |
| Direction manager | Shared approved fields | Restricted | Own / explicitly related and approved direction access | Read and edit assigned directions |
| Admin | All approved fields | Admin-only | All | All |

This matrix is a target design, not a claim that current Production policies already enforce it.

## Required RLS test matrix before any Production rollout

Use at least two non-admin users assigned to different directions, one admin, and one anonymous client. Include records with:
- a company created by user A and visible to user B;
- contacts owned by A and B under the same company;
- a contact referenced by a lead/opportunity in direction A;
- a contact referenced by records in both directions;
- an unlinked contact;
- a record reassigned between directions;
- a user removed from a direction;
- an attempted insert/update that changes owner or direction to an unauthorized value.

Expected checks:
1. Anonymous users cannot read any CRM row.
2. Authenticated users can read approved shared company fields.
3. Company/contact notes are not exposed by the ordinary directory endpoint.
4. User B cannot read user A's contact solely because both belong to the same company.
5. Direction membership grants contact access only through the chosen explicit relationship.
6. Removing membership removes access on the next request/token-aware authorization check.
7. INSERT and UPDATE enforce both `USING` and `WITH CHECK`; users cannot transfer ownership or direction by changing foreign keys.
8. Admin access is sourced from `private.user_roles`, not client metadata.
9. Related activities cannot be used to bypass contact or direction restrictions.
10. Views and RPCs preserve the intended access rules; no SECURITY DEFINER endpoint leaks protected data.

## Rollout sequence

1. Confirm whether the shared company directory is workspace-wide or direction-scoped.
2. Select the contact-to-direction relationship model (assignment table is the recommended default).
3. Write a migration in a feature branch only.
4. Add automated RLS tests for positive and negative cases.
5. Review grants, views, RPCs, helper function execute permissions, and Supabase security advisors.
6. Deploy to a non-production environment and verify with separate test identities.
7. Obtain explicit approval before applying any migration or changing Production policies.
8. Only then connect CRM data to the React UI, starting with the least sensitive company fields.

## Explicit non-actions

This document does not change Supabase schema, data, policies, Auth settings, Edge Functions, Cloudflare, DNS, secrets, or deployments. CRM data remains disconnected from the frontend until the RLS model is implemented and tested.
