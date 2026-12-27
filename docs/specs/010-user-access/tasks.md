> **Replaced on 26 Dec 2026.** People no longer wait for approval, and Coffee Codex stores no passwords or emails. Sign-up happens in Auth0, a profile is created on the first visit, and the roles are member, moderator and admin. See `docs/SPEC.md` in coffee-codex-service.

# Tasks — 010 User Access & Approval (Frontend)

Tasks must be executed sequentially.

---

# Task 1 — Define UserProfileDto And PendingUserDto Contracts

Status: Completed

Add the typed data contracts required by this feature to the shared contracts folder.

Requirements

- create `src/app/contracts/user-profile.dto.ts` exporting `UserProfileDto` with fields: `id`, `email`, `displayName`, `status` (union: `'pending' | 'active' | 'rejected'`), `role` (union: `'admin' | 'contributor'`)
- create `src/app/contracts/pending-user.dto.ts` exporting `PendingUserDto` with fields: `id`, `email`, `displayName`, `createdAt`
- export both types from the contracts barrel if one exists, otherwise export directly

Deliverables

- `UserProfileDto` contract file created
- `PendingUserDto` contract file created

---

# Task 2 — Create User API Service

Status: Completed

Create an Angular service for user profile and admin approval API calls.

Requirements

- create `src/app/core/user/user-api.service.ts`
- implement `getMyProfile(): Observable<UserProfileDto>` calling `GET /users/me` with auth token
- implement `getPendingUsers(): Observable<PendingUserDto[]>` calling `GET /admin/users`
- implement `approveUser(id: string): Observable<void>` calling `POST /admin/users/:id/approve`
- implement `rejectUser(id: string): Observable<void>` calling `POST /admin/users/:id/reject`
- inject `HttpClient`; use `environment.apiBaseUrl` for base URL
- all admin endpoints should be covered by the existing auth HTTP interceptor

Deliverables

- `UserApiService` created with all four methods

---

# Task 3 — Create UserFacade For Profile State

Status: Completed

Create a state facade under core that loads and caches the authenticated user's profile.

Requirements

- create `src/app/core/user/user.facade.ts` as `@Injectable({ providedIn: 'root' })`
- inject `UserApiService` and `AuthFacade`
- expose the following signals:
  - `profile: Signal<UserProfileDto | null>` — loaded after authentication
  - `isLoading: Signal<boolean>` — true while profile is being fetched
  - `hasError: Signal<boolean>` — true if the fetch failed
  - `isPending: Signal<boolean>` — derived: `profile()?.status === 'pending'`
  - `isActive: Signal<boolean>` — derived: `profile()?.status === 'active'`
  - `isRejected: Signal<boolean>` — derived: `profile()?.status === 'rejected'`
  - `isAdmin: Signal<boolean>` — derived: `profile()?.role === 'admin'`
  - `isContributor: Signal<boolean>` — derived: `profile()?.role === 'contributor'`
  - `canShowDashboardNavigation: Signal<boolean>` — derived: authenticated and role is contributor or admin
- trigger profile load via an effect that watches `AuthFacade.isAuthenticated`; load when true, clear when false
- errors from the API call should set `hasError` to true and leave `profile` as null; do not throw

Deliverables

- `UserFacade` created with all signals and auto-load behavior

---

# Task 4 — Create Contributor Auth Guard

Status: Completed

Create a route guard that protects contributor-only routes.

Requirements

- create `src/app/core/auth/contributor-auth.guard.ts`
- implement `contributorAuthGuard: CanActivateFn` using `inject(AuthFacade).requireAuthentication(state.url)`
- this guard only requires authentication (any role), matching the PRD requirement that pending users can access their dashboard

Deliverables

- `contributorAuthGuard` created

---

# Task 5 — Create Admin Role Guard For User Approval Route

Status: Completed

Create a guard that restricts the `/admin/users` route to admin-role users only.

Requirements

- create `src/app/core/auth/admin-role.guard.ts`
- implement `adminRoleGuard: CanActivateFn`
- inject both `AuthFacade` and `UserFacade`
- if not authenticated: redirect to login via `AuthFacade.requireAuthentication`
- if authenticated but not admin (`UserFacade.isAdmin()` is false): redirect to `/`
- use `toObservable` or signal-based approach compatible with Angular's guard return type

Deliverables

- `adminRoleGuard` created

---

# Task 6 — Add New Routes To App Router

Status: Completed

Register all new routes in `src/app/app.routes.ts`.

Requirements

- add `/signup` route pointing to `SignupPage` (to be created in Task 7); no guard — unauthenticated route
- add `/verify-email` route pointing to `VerifyEmailPage` (to be created in Task 8); no guard
- add `/dashboard` route pointing to `DashboardPage` (to be created in Task 9); protected by `contributorAuthGuard`
- add `/admin/users` route as a child of the existing `/admin` route, pointing to `AdminUsersPage` (to be created in Task 10); protected by `adminRoleGuard`
- keep all existing routes unchanged
- use lazy-loaded components where appropriate to minimize bundle impact

Deliverables

- all four new routes registered in `app.routes.ts`

---

# Task 7 — Create Signup Page

Status: Completed

Implement the public signup page at `/signup`.

Requirements

- create `src/app/features/auth/signup-page.ts` and `signup-page.html`
- use Angular reactive form with `email` (required, email format) and `password` (required, min 8 chars) fields
- on submit: call `AuthFacade.login()` passing `{ screen_hint: 'signup' }` to Auth0 `loginWithRedirect`
- extend `AuthFacade.login()` to accept optional `AuthorizationParams` if not already supported, or call `authService.loginWithRedirect` directly with `screen_hint`
- show inline validation errors for both fields
- include a "Already have an account? Sign in" link that triggers `AuthFacade.login()`
- redirect already-authenticated users to `/` on component init using `AuthFacade.isAuthenticated`
- style consistent with the editorial design language: calm tones, generous whitespace, serif heading, stone palette

Deliverables

- `SignupPage` component created and fully functional

---

# Task 8 — Create Email Verification Feedback Page

Status: Completed

Implement the email verification landing page at `/verify-email`.

Requirements

- create `src/app/features/auth/verify-email-page.ts` and `verify-email-page.html`
- on init, read `error` and `error_description` query parameters from `ActivatedRoute`
- if no error params: show success state — heading "Check your inbox", instruction to click the verification link, and a "Back to Home" link
- if error params present: show error state — friendly heading, `error_description` message, and a "Return to Sign In" link that triggers login
- style consistent with rest of app

Deliverables

- `VerifyEmailPage` component created

---

# Task 9 — Create Global Status Banner Component

Status: Completed

Implement the pending-account status banner shown across all pages for pending contributors.

Requirements

- create `src/app/shared/status-banner/status-banner.ts` and `status-banner.html`
- inject `UserFacade` and show the banner only when `UserFacade.isPending()` is true
- banner message: "Your account is pending approval. Your recipes are not visible publicly yet."
- use `ChangeDetectionStrategy.OnPush`
- add a dismiss button (sets a local signal `dismissed` to true) that hides the banner for the session
- style: amber/warm stone palette, subtle, not alarming — consistent with the editorial tone

Deliverables

- `StatusBanner` component created

---

# Task 10 — Integrate Status Banner Into App Shell

Status: Completed

Add the `StatusBanner` to the global app layout so it appears on all pages.

Requirements

- locate `src/app/layout/app-shell/app-shell.ts`
- import and render `<app-status-banner />` inside the shell template, below the header and above the router outlet
- ensure it does not alter the existing layout for users who are not pending

Deliverables

- `StatusBanner` rendered globally in the app shell

---

# Task 11 — Create Contributor Dashboard Page

Status: Completed

Implement the contributor dashboard at `/dashboard`.

Requirements

- create `src/app/features/dashboard/dashboard-page.ts` and `dashboard-page.html`
- inject `UserFacade` and `UserApiService` (or a `RecipeService` if one exists)
- status section: show a status card displaying the user's current state
  - pending: amber indicator, message "Your account is pending approval. Recipes are private until approved."
  - active: green indicator, message "Your account is active. Recipes are publicly visible."
  - rejected: red indicator, message "Your account application was not approved." and a contact/help link
- "My Recipes" section: fetch recipes for the current user; display using the existing recipe summary card component if available, otherwise a simple list
- empty state when no recipes: "You haven't created any recipes yet."
- loading skeleton while data is fetching
- style consistent with admin shell aesthetic: rounded cards, stone palette, serif headings

Deliverables

- `DashboardPage` component created with status indicator and recipe list

---

# Task 12 — Create Admin Users Approval Page

Status: Completed

Implement the admin user approval page at `/admin/users`.

Requirements

- create `src/app/features/admin/admin-users-page.ts` and `admin-users-page.html`
- inject `UserApiService`
- on init: load pending users via `getPendingUsers()`
- display a list of pending users with: display name, email, signup date
- each row has an "Approve" button and a "Reject" button
- approve action: call `approveUser(id)`, then remove user from the local list optimistically
- reject action: show an inline confirmation ("Are you sure?") before calling `rejectUser(id)`, then remove from list
- error state per row if the API call fails, with a retry option
- empty state: "No pending approvals."
- loading state while fetching
- add navigation link to Admin Users page in `AdminShell` alongside existing Recipe Management link

Deliverables

- `AdminUsersPage` component created and wired to API service

---

# Task 13 — Update Header Navigation For New Routes

Status: Completed

Update `AppHeader` to include navigation links for the new routes based on user role.

Requirements

- inject `UserFacade` into `AppHeader`
- add a "Dashboard" navigation link visible only when `UserFacade.canShowDashboardNavigation()` is true (authenticated contributor or admin)
- for admins, the existing admin navigation link is preserved
- keep mobile layout intact
- use the same link styling as the existing admin navigation affordance

Deliverables

- header updated with role-aware dashboard navigation

---

# Task 14 — Write Tests For UserFacade

Status: Completed

Add unit tests for the user profile state management.

Requirements

- create `src/app/core/user/user.facade.spec.ts`
- test: profile is null and isLoading false before authentication
- test: profile is fetched when `AuthFacade.isAuthenticated` becomes true
- test: `isPending`, `isActive`, `isRejected` derived signals return correct values for each status
- test: `isAdmin`, `isContributor` return correct values for each role
- test: `hasError` is set true when API call fails; profile remains null
- test: profile is cleared when user logs out (isAuthenticated becomes false)

Deliverables

- `UserFacade` unit tests created

---

# Task 15 — Write Tests For StatusBanner

Status: Completed

Add unit tests for the status banner component.

Requirements

- create `src/app/shared/status-banner/status-banner.spec.ts`
- test: banner is visible when `UserFacade.isPending()` is true
- test: banner is hidden when `isPending()` is false (active user)
- test: banner is hidden when user is not authenticated
- test: banner hides after dismiss button is clicked

Deliverables

- `StatusBanner` component tests created

---

# Task 16 — Write Tests For SignupPage

Status: Completed

Add unit tests for the signup page.

Requirements

- create `src/app/features/auth/signup-page.spec.ts`
- test: form is invalid when fields are empty
- test: form is invalid when email format is wrong
- test: form is invalid when password is fewer than 8 characters
- test: submit button is disabled when form is invalid
- test: calling submit with valid inputs delegates to `AuthFacade` login with signup hint
- test: authenticated users are redirected away from the signup page on init

Deliverables

- `SignupPage` unit tests created

---

# Task 17 — Write Tests For AdminUsersPage

Status: Completed

Add unit tests for the admin user approval page.

Requirements

- create `src/app/features/admin/admin-users-page.spec.ts`
- test: renders list of pending users returned by `UserApiService`
- test: approve button calls `approveUser` with correct id and removes user from list
- test: reject button shows inline confirmation before calling `rejectUser`
- test: reject confirmed calls `rejectUser` with correct id and removes user from list
- test: error state shown per row when API call fails
- test: empty state rendered when no pending users

Deliverables

- `AdminUsersPage` unit tests created

---

# Task 18 — Write Tests For New Route Guards

Status: Completed

Add unit tests for the new guards introduced by this spec.

Requirements

- create `src/app/core/auth/contributor-auth.guard.spec.ts`
  - test: allows access when authenticated
  - test: triggers login redirect when unauthenticated
- create `src/app/core/auth/admin-role.guard.spec.ts`
  - test: allows access when authenticated and role is admin
  - test: triggers login when unauthenticated
  - test: redirects to `/` when authenticated but role is not admin

Deliverables

- guard spec files created with required test cases

---

# Task 19 — Verify Feature End To End

Status: Completed

Run project checks and verify the implemented user-access flow against the PRD.

Verification

- unauthenticated user can reach `/signup` and sees signup form
- form validation prevents submission with invalid input
- after Auth0 redirect, user lands on `/verify-email` with correct messaging for success and error cases
- pending contributor sees status banner on all pages after login
- pending contributor can navigate to `/dashboard` and sees their recipes and pending status card
- active contributor dashboard shows no pending banner and active status card
- rejected contributor dashboard shows rejection message
- admin can navigate to `/admin/users` and see pending contributors list
- admin can approve a pending user; user is removed from the list optimistically
- admin can reject a pending user with inline confirmation; user is removed from the list
- non-admin authenticated user is redirected to `/` when attempting to access `/admin/users`
- "Dashboard" link appears in header for authenticated contributors
- existing public routes `/` and `/r/:id` continue to work without authentication
- existing admin routes `/admin/recipes` continue to work without regression
- `npm run build` produces no type errors

Deliverables

- feature verified locally
- `npm run build` passes

---

# Completion

User access and approval feature ready for follow-on specs:

- 011 image upload
- 012 tags
