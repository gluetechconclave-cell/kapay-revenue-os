# Hybrid CRM RLS test matrix

**Status:** test specification for review. No tests in this document have been executed against Production.

Related proposal: [20261208_hybrid_crm_access.sql](../proposed-migrations/20261208_hybrid_crm_access.sql)

## Verified schema facts

- `contacts` has `id`, `account_id`, `full_name`, `email`, `phone`, `job_title`, `notes`, `created_by`, timestamps.
- `contacts` has no direct `owner_id` or `direction_id`; `created_by` is the current ownership field.
- `private.direction_memberships` is keyed by `(user_id, direction_id)`.
- Existing foreign keys to `contacts.id` are present in `leads`, `opportunities`, `activities`, and `touchpoints`; the assignment backfill must include all four sources.
- `public.directions` has UUID primary key and unique `code`.
- The read-only audit found 3 contacts; all 3 had non-null `created_by`. This is only an audit snapshot, not a production data assumption.
- Current SELECT policies on accounts and contacts allow every authenticated user to read every row.
- Existing contact INSERT/UPDATE policies allow any user who can edit at least one direction; they do not bind the operation to a particular contact-direction relationship.

## Test identities and fixtures

Create isolated test identities in a non-production Supabase environment:

- **User A:** specialist in DIR-01 only.
- **User B:** specialist in DIR-02 only.
- **User C:** member with read-only access to DIR-01 (if the application supports a read-only role).
- **Admin:** trusted administrator in `private.user_roles`.
- **Anonymous:** no authenticated JWT.

Fixture data:

| Fixture | Creator | Account | Direction assignments |
|---|---|---|---|
| Contact A1 | User A | Shared company X | DIR-01 |
| Contact A2 | User A | Shared company X | None |
| Contact A3 | User A | Shared company X | DIR-01 and DIR-02 |
| Contact B1 | User B | Shared company X | DIR-02 |
| Contact Admin | Admin | Company Y | DIR-01 |

Use synthetic names, emails and phone numbers only.

## Expected access matrix

| Test | User A | User B | User C | Admin | Anonymous |
|---|---|---|---|---|---|
| Read shared company profile fields | Allow | Allow | Allow | Allow | Deny |
| Read own unassigned contact A2 | Allow | Deny | Deny | Allow | Deny |
| Read contact assigned only to DIR-01 | Allow | Deny | Allow | Allow | Deny |
| Read contact assigned only to DIR-02 | Deny | Allow | Deny | Allow | Deny |
| Read contact assigned to DIR-01 and DIR-02 | Allow | Allow | Allow | Allow | Deny |
| Read contact merely because same company | Deny | Deny | Deny | Allow | Deny |
| Read company/contact notes through ordinary REST table query | Deny | Deny | Deny | Deny | Deny |
| Read contact email/phone after row authorization | Allow where row access exists | Allow where row access exists | Allow where row access exists | Allow | Deny |
| Edit contact assigned to a direction user can edit | Allow | Allow | Deny | Allow | Deny |
| Transfer contact creator/ownership | Deny | Deny | Deny | Allow | Deny |
| Delete contact | Deny | Deny | Deny | Allow | Deny |

## Required negative and edge-case tests

1. **No cross-company shortcut:** a user cannot read another user's contact just because both contacts share the same `account_id`.
2. **No cross-direction shortcut:** a member of DIR-02 cannot read a contact assigned only to DIR-01.
3. **Multi-direction sharing:** a contact assigned to both DIR-01 and DIR-02 is visible to members of either direction.
4. **Owner retention:** the creator can still read their own unassigned contact.
5. **Membership revocation:** removing a user's direction membership removes access on the next request, except where that user is the contact creator or admin.
6. **Read-only member:** can read assigned contacts but cannot insert, update, delete, or change assignments.
7. **Assignment creation:** only an admin or a user who can edit both the contact and target direction may add an assignment.
8. **Assignment deletion:** only an admin or an editor of the assigned direction with contact access may remove an assignment.
9. **No assignment mutation:** authenticated users cannot UPDATE the assignment table; use controlled delete + insert operations.
10. **Owner spoofing:** INSERT with another user's `created_by` fails; UPDATE that changes `created_by` fails unless caller is admin.
11. **Direction spoofing:** a user cannot attach a contact to a direction they cannot edit.
12. **Admin authority:** admin access is derived from `private.user_roles`, not user-editable JWT metadata or `user_metadata`.
13. **Anonymous access:** anonymous clients cannot read accounts, contacts, or assignments.
14. **Column-level restrictions:** authenticated users cannot select `accounts.notes`, `contacts.notes`, or `contacts.created_by` directly.
15. **Explicit projection:** frontend queries list allowed columns explicitly; they do not use `select('*')` after column-level grants are restricted.
16. **Backfill idempotency:** running the assignment backfill twice creates no duplicate rows.
17. **Complete relationship backfill:** all existing contact references from `leads`, `opportunities`, `activities`, and `touchpoints` produce matching direction assignments.
18. **Legacy records:** a contact with null `created_by` and no assignments is visible only to admin until an explicit assignment is created.
19. **Related record integrity:** deleting a contact or direction removes corresponding assignment rows through foreign-key cascades.
20. **Views/RPCs:** no view or SECURITY DEFINER RPC exposes contacts or notes without applying the same access rules.
21. **Account notes:** the shared company directory exposes only approved profile fields; internal notes remain unavailable to browser roles until a separate admin-only access path is designed.

## Deployment gate

Do not apply the proposed SQL to the existing Supabase project until all of the following are true:

- A separate non-production environment exists and contains synthetic fixtures.
- The migration has been reviewed against the exact current grants, policies, triggers and function ownership.
- All positive and negative tests above pass using separate JWT identities.
- The frontend uses explicit field projections and handles authorization errors.
- Supabase Security Advisor is reviewed after the test migration.
- The user explicitly approves a Production schema/policy change.

## Known limitation

Column-level grants intentionally withhold `notes` from all authenticated browser users, including admins. If administrators need notes in the UI, implement a narrowly scoped server-side RPC or separate private notes table and test its authorization independently. Do not re-grant table-wide SELECT as a shortcut.
