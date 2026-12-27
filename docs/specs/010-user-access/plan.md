> **Replaced on 26 Dec 2026.** People no longer wait for approval, and Coffee Codex stores no passwords or emails. Sign-up happens in Auth0, a profile is created on the first visit, and the roles are member, moderator and admin. See `docs/SPEC.md` in coffee-codex-service.

# Plan — 010 User Access & Approval

This spec introduces public contributor signup, email-verification feedback, account-status awareness, a contributor dashboard, and an admin approval UI.

It builds directly on the authentication foundation from spec 009.

Implementation is organised into phases so that each layer is independently verifiable before the next depends on it.

---

# Current State

The authentication spec (009) delivered:

- Auth0 SDK wired into `src/app/app.config.ts`
- `AuthFacade` under `src/app/core/auth` exposing signal-friendly auth state and login/logout actions
- `adminAuthGuard` protecting the `/admin` route tree
- Header shows Sign In / Sign Out and admin navigation based on auth state
- `/admin` and `/admin/recipes` routes exist as a protected placeholder skeleton
- Public recipe routes `/` and `/r/:id` remain fully anonymous

What this spec must add:

- Signup page route `/signup`
- Email verification feedback route `/verify-email`
- Backend-sourced user profile (approval status) fetched after login
- Status banner shown globally for pending contributors
- Contributor dashboard route `/dashboard` with My Recipes section and status indicator
- Admin user approval page at `/admin/users`
- Role-aware access control distinguishing admin from contributor

---

# Phase 1 — API Contracts And User Model

Define the frontend-side data contracts for the new user and approval domain.

Deliverables

- `UserProfileDto` contract: id, email, displayName, status (pending / active / rejected), role (admin / contributor)
- `PendingUserDto` contract for admin approval list: id, email, displayName, createdAt
- API service for user profile (`GET /users/me`) and admin approval (`GET /admin/users`, `POST /admin/users/:id/approve`, `POST /admin/users/:id/reject`)

Outcome

Frontend has a typed API surface for user state and admin operations.

---

# Phase 2 — Auth Facade Extension For User Status

Extend `AuthFacade` (or introduce a companion `UserFacade`) to hold the authenticated user's profile and approval status.

Deliverables

- Signal exposing `UserProfileDto | null` loaded after successful authentication
- Derived signals: `isPending`, `isActive`, `isRejected`, `isAdmin`, `isContributor`
- Profile fetch triggered automatically post-login; refreshable on demand
- Loading and error state signals for the profile fetch

Implementation Notes

- Keep raw Auth0 SDK calls in the existing `AuthFacade`; add a separate `UserFacade` or `UserService` under `src/app/core` for profile-specific state
- Profile data must survive navigation changes — load once, cache in a signal
- Errors from the profile endpoint should not crash the app; degrade gracefully

Outcome

Auth state is enriched with approval status and role so UI and guards can make access decisions.

---

# Phase 3 — Signup Page

Create the public signup page at `/signup`.

Deliverables

- Route `/signup` added to `src/app/app.routes.ts` (unauthenticated-only)
- `SignupPage` component under `src/app/features/auth`
- Email and password inputs with validation
- Submit action delegates to Auth0 signup flow (login with `screen_hint: 'signup'`)
- Link back to sign-in for users who already have an account

Implementation Notes

- Keep the page consistent with the calm, editorial design language used across the app
- Validation messages must be clear and friendly
- Do not implement a custom backend registration endpoint; Auth0 handles account creation
- Redirect already-authenticated users away from `/signup`

Outcome

Users can reach a dedicated signup page and initiate account creation via Auth0.

---

# Phase 4 — Email Verification Feedback Page

Create the email verification feedback page at `/verify-email`.

Deliverables

- Route `/verify-email` added to `src/app/app.routes.ts`
- `VerifyEmailPage` component under `src/app/features/auth`
- Success state: "Check your inbox" messaging
- Error/expired state: error explanation and option to resend or return to sign-in
- Query-param handling for `error` and `error_description` passed by Auth0 callbacks

Implementation Notes

- This page is a UX landing point after Auth0 redirects back from email verification
- No backend call required for the success state; the page only reads URL parameters
- Style must remain consistent with the rest of the app

Outcome

Users land on a clear feedback page after attempting email verification.

---

# Phase 5 — Global Pending Status Banner

Display a persistent but dismissible banner for contributors whose account is pending approval.

Deliverables

- `StatusBanner` component under `src/app/shared`
- Banner rendered inside `AppShell` (or `AppHeader` area) when `isPending` signal is true
- Message: "Your account is pending approval. Your recipes are not visible publicly yet."
- Banner hidden for active users, admins, and unauthenticated visitors

Implementation Notes

- Wire the banner into the existing shell without altering the header layout
- Keep styling minimal and inline with the editorial tone (no harsh warning colors)
- Dismissed state does not need persistence across sessions for MVP

Outcome

Pending contributors always see a clear, non-intrusive status indicator.

---

# Phase 6 — Contributor Dashboard

Create a contributor dashboard at `/dashboard` accessible to authenticated users regardless of approval status.

Deliverables

- Route `/dashboard` added to `src/app/app.routes.ts`, protected by auth guard
- `DashboardPage` component under `src/app/features/dashboard`
- Status indicator section showing current account state (pending / active / rejected)
- "My Recipes" section (list of user's own recipes via `GET /recipes?authorId=me` or similar endpoint)
- Empty state when no recipes exist yet
- Pending-state messaging explaining that recipes are private until approval

Implementation Notes

- The dashboard must be accessible even when status is pending (per PRD F requirements)
- Rejected users should see a clear rejection message with guidance
- My Recipes list reuses `RecipeSummaryDto`; use a shared recipe card component if one exists
- Keep layout consistent with admin shell aesthetic

Outcome

Contributors can view their own recipes and understand their current approval state.

---

# Phase 7 — Admin User Approval Page

Create the admin approval page at `/admin/users`.

Deliverables

- Route `/admin/users` added under the existing admin route tree in `src/app/app.routes.ts`
- `AdminUsersPage` component under `src/app/features/admin`
- List of pending users fetched from `GET /admin/users` (filtered to pending status)
- Approve button per user calls `POST /admin/users/:id/approve`
- Reject button per user calls `POST /admin/users/:id/reject`
- Optimistic UI update removing the user from the pending list after action
- Empty state when no pending users remain
- Navigation link from admin shell to the users page

Implementation Notes

- Gate this route with the existing `adminAuthGuard` and additionally check `isAdmin` role
- Inline confirm step (simple dialog or inline confirmation) before reject to prevent accidental actions
- Error handling for failed approve/reject calls with retry affordance
- Reuse the existing admin shell styling conventions

Outcome

Admins can view and process pending contributor requests from a dedicated page.

---

# Phase 8 — Role-Based Access Control Refinement

Ensure route-level and component-level access control distinguishes between admin and contributor roles.

Deliverables

- `contributorAuthGuard` protecting `/dashboard` (requires authenticated, any role)
- `adminRoleGuard` protecting `/admin/users` (requires authenticated + admin role)
- Header navigation updated: show "Dashboard" link for authenticated contributors, preserve admin navigation for admins
- `canShowDashboardNavigation` signal added to auth/user facade

Implementation Notes

- Keep existing `adminAuthGuard` on the `/admin` parent route intact
- New role guard reads from `isAdmin` signal rather than re-checking Auth0 claims
- Avoid complex RBAC for MVP; two roles (admin, contributor) with simple boolean checks are sufficient

Outcome

Route and navigation access is correctly partitioned between contributor and admin roles.

---

# Phase 9 — Testing And Verification

Add coverage for the new user-access behaviors and verify the full user journey.

Deliverables

- Tests for `UserFacade` / user service: profile load, status signals, error degradation
- Tests for `StatusBanner`: shown for pending, hidden for active/admin/unauthenticated
- Tests for `SignupPage`: form validation, submit delegates to auth
- Tests for `AdminUsersPage`: renders pending users, approve/reject actions update list
- Tests for new guards: contributor guard, admin role guard

Verification Checklist

- Unauthenticated user can reach `/signup` and initiate signup
- After Auth0 redirect, user lands on `/verify-email` with correct messaging
- Pending contributor sees status banner on all pages after login
- Pending contributor can access `/dashboard` and see their recipes
- Active contributor dashboard shows no pending banner
- Rejected contributor sees rejection messaging on dashboard
- Admin can navigate to `/admin/users`, see pending list, approve and reject
- Non-admin authenticated user cannot access `/admin/users`
- Public routes `/` and `/r/:id` continue to work without authentication

Outcome

Feature is safe to ship and all personas from the PRD are correctly served.

---

# Dependencies And Sequencing

Recommended implementation order:

1. API contracts and user model
2. Auth/user facade extension
3. Signup page
4. Email verification page
5. Global status banner
6. Contributor dashboard
7. Admin users approval page
8. RBAC refinement (guards + navigation)
9. Tests and verification

This order ensures the data model is stable before UI components depend on it, and that access control is finalized after all protected pages exist.

---

# Assumptions To Confirm During Implementation

- Backend exposes `GET /users/me` returning `UserProfileDto` with approval status and role
- Backend exposes `GET /admin/users` returning pending contributors
- Backend exposes `POST /admin/users/:id/approve` and `POST /admin/users/:id/reject`
- Auth0 `screen_hint: 'signup'` shows the sign-up form in the hosted login page
- The PRD open question "Should rejected users see a message?" is answered: yes, show a clear message on the dashboard

---

# Completion Criteria

A new contributor can sign up via Auth0, receive email verification feedback, log in to see their approval status in a persistent banner and their dashboard, and an admin can approve or reject pending contributors from a dedicated page. All existing public browsing and admin recipe routes continue to work unchanged.
