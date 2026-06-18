# Feature: Authentication with Clerk

Replace the shared PIN scheme with Clerk-based authentication to support the runner securely across web and future native app.

## Background

The current auth mechanism is a single `RUNNER_PIN` environment variable sent as an `x-runner-pin` request header. This is sufficient for a solo web app but is not compatible with a native companion app, cannot issue scoped tokens, and offers no real session management.

Dave uses Clerk on his portfolio site. Clerk has a React Native / Expo SDK, making it a natural fit as a prerequisite for the future companion app.

## Design

The supporter view remains fully public — no auth required. Only the runner view and the mutation API routes are protected.

Since there is one runner, the API routes verify `userId === CLERK_USER_ID` (an env var) rather than building any user management UI.

## Proposed changes

### Dependencies

```bash
npm install @clerk/nextjs
```

Add Clerk env vars (via `vercel env` or `.env.local`):
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_USER_ID` — Dave's Clerk user ID, used to gate API access

Remove `RUNNER_PIN` from env and all references.

### App layout (`src/app/layout.tsx`)

Wrap the app in `<ClerkProvider>`.

### Middleware (`src/middleware.ts`) — new file

Protect `/runner` and `/api/checkin`, `/api/race`, `/api/races`, `/api/status` routes. Leave `/` and `/api/race-data` public.

```ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtected = createRouteMatcher(['/runner(.*)', '/api/checkin(.*)', '/api/race(.*)', '/api/races(.*)', '/api/status(.*)'])

export default clerkMiddleware((auth, req) => {
  if (isProtected(req)) auth.protect()
})
```

### Runner view (`src/app/runner/page.tsx`)

- Remove all PIN state, digit inputs, and `handlePinSubmit` / `handleDigitChange` / `handleDigitKeyDown` / `handlePaste` logic
- Remove the `'pin'` view and the `pin` variable
- Replace `x-runner-pin` headers on fetch calls with nothing (Clerk session cookie handles auth automatically)
- Add a `<SignOutButton>` in the header

### API routes — all protected routes

Replace `verifyPin()` with a Clerk auth check:

```ts
import { auth } from '@clerk/nextjs/server'

async function verifyRunner() {
  const { userId } = await auth()
  return userId === process.env.CLERK_USER_ID
}
```

Affected files:
- `src/app/api/checkin/route.ts`
- `src/app/api/race/route.ts`
- `src/app/api/races/route.ts`
- `src/app/api/races/[id]/route.ts`
- `src/app/api/status/route.ts`

### Remove

- PIN entry view from `src/app/runner/page.tsx`
- `verifyPin()` helper from all API routes
- `RUNNER_PIN` environment variable

## Files to change

- `src/app/layout.tsx`
- `src/app/runner/page.tsx`
- `src/app/api/checkin/route.ts`
- `src/app/api/race/route.ts`
- `src/app/api/races/route.ts`
- `src/app/api/races/[id]/route.ts`
- `src/app/api/status/route.ts`

## New files

- `src/middleware.ts`

## Notes

- Clerk's React Native SDK uses the same JWTs, so the API layer needs no further changes when the companion app is built — see `docs/features/gps-companion-app.md` (future doc)
- Clerk's free tier is sufficient for a single-user app
