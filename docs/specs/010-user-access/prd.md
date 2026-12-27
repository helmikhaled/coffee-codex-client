> **Replaced on 26 Dec 2026.** People no longer wait for approval, and Coffee Codex stores no passwords or emails. Sign-up happens in Auth0, a profile is created on the first visit, and the roles are member, moderator and admin. See `docs/SPEC.md` in coffee-codex-service.

# PRD - 010 User Access & Approval

# A) Problem Statement

Coffee Codex currently limits content creation to administrators, preventing community contributions.

To expand the platform while maintaining control, the frontend must support public signup, email verification, and clearly communicate account status (pending, active, rejected).

Users must understand what actions are available depending on their approval state.

---

# B) Goals

- provide signup flow
- support email verification UX
- display user status clearly
- allow pending users to access dashboard
- allow admins to approve users
- prevent confusion around recipe visibility

---

# C) Non-Goals

- social features
- user profile pages
- advanced onboarding flows

---

# D) Target Users / Personas

## Contributor

Context  
User who wants to share coffee recipes

Needs

- sign up easily
- understand approval status
- create recipes even if pending

Pain Points

- confusion about visibility
- unclear approval process

Success Criteria  
User understands account state and can create content

---

## Admin

Context  
Platform owner managing contributors

Needs

- view pending users
- approve or reject quickly

Pain Points

- manual workflow

Success Criteria  
Can process approvals efficiently

---

# E) Assumptions

- backend APIs available
- auth handled via Auth0 or similar
- low user volume

---

# F) User Journey

## Signup

1. User opens signup page
2. User submits email and password
3. User verifies email

---

## Pending State

1. User logs in
2. Sees banner: "Account pending approval"
3. Can access dashboard and create recipes

---

## Approval

1. User logs in after approval
2. Status updated to active
3. Recipes become public

---

## Admin Approval

1. Admin navigates to approval page
2. Sees pending users
3. Approves or rejects

---

# G) Functional Requirements

## Signup Page

- email input
- password input
- submit action

---

## Email Verification

- display success message
- handle invalid/expired token

---

## Status Banner

Displayed globally for pending users:

Example:

```

Your account is pending approval.
Your recipes are not visible publicly yet.

```

---

## Contributor Dashboard

Sections:

- My Recipes
- Status indicator

---

## Admin Approval Page

Route:

```

/admin/users

```

Displays:

- list of pending users
- approve button
- reject button

---

## Access Control

- restrict admin routes to admin users
- restrict actions based on role

---

# H) Non-Functional Requirements

Usability

- clear messaging for user state

Performance

- page load < 2s

Maintainability

- auth logic centralized

---

# I) User Stories

## Story: Signup

As a user  
I want to sign up  
So that I can contribute

Acceptance Criteria

- Given valid inputs
- When submitted
- Then account created

Priority: P0

---

## Story: Pending State Awareness

As a user  
I want to understand my account status  
So that I know why my recipes are not visible

Acceptance Criteria

- Banner displayed when status = pending

Priority: P0

---

## Story: Admin Approval UI

As an admin  
I want to approve users  
So that contributors can join

Acceptance Criteria

- Pending users displayed
- Approve action updates status

Priority: P0

---

# J) Out of Scope

- profile editing
- notifications system

---

# K) Milestones

MVP

- signup UI
- status banner
- admin approval UI

---

# L) Success Metrics

- signup completion rate
- approval processing time

---

# M) Risks & Mitigations

Risk  
User confusion about pending state

Mitigation  
clear UI messaging

---

# N) Open Questions

- Should rejected users see a message?
