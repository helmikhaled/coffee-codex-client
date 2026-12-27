# Count With an Email Code

The rules are in the service repository, `docs/specs/019-email-code`.

## Scope

- **`/sign-in`** offers "Use my email" first, then "Google or a password". In the browsers of other apps it says that Google does not work there.
- **Off in production** (`auth.hasEmailCode`) until Auth0 can send codes. Signing in then works as before.
- **Staying signed in** does not depend on cookies that Safari blocks.
- **My list** says why someone's scores do not count, and what to do about it.
- **`/admin/new-accounts`** shows moderators the scores that rest on new accounts.
