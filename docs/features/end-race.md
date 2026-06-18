# Feature: End Race

Allow the runner to explicitly close out a race as either Finished or DNF (Did Not Finish).

## Background

During the June 13 2026 Centennial 100k, there was no way to mark the race as ended after stopping at mile 39. The app left the race in an indefinite active state with no final outcome recorded.

## Proposed changes

### Data model

Add `'finished'` and `'dnf'` to the `Race.status` enum in both `src/models/Race.ts` and `src/types/race.ts`.

```ts
status: 'active' | 'inactive' | 'finished' | 'dnf'
```

### API — `PATCH /api/races/[id]`

Currently activates a race with no request body. Extend to accept an optional body:

```json
{ "status": "finished" }
{ "status": "dnf" }
```

- When body is absent (or `status: 'active'`): existing activate behavior (deactivates all others, sets this one active)
- When body is `finished` or `dnf`: set that status directly, no side effects on other races

### Runner view (`src/app/runner/page.tsx`)

- Add a small "End Race" button in the racing view header (next to "Switch race")
- Tapping it opens a confirmation step (new `View` state: `'ending'`)
- Confirmation shows two options and a cancel:
  - `🎉 Finished!` → sets status to `'finished'`
  - `🛑 DNF` → sets status to `'dnf'`
- After confirming, navigate back to the race select screen

### Supporter view (`src/app/page.tsx`)

Replace the status banner logic with race-outcome-aware display:

- `status === 'finished'`: green banner — "🎉 Race Complete!"
- `status === 'dnf'`: neutral/gray banner — "Race ended · DNF"
- Otherwise: current status update banner behavior

## Files to change

- `src/models/Race.ts`
- `src/types/race.ts`
- `src/app/api/races/[id]/route.ts`
- `src/app/runner/page.tsx`
- `src/app/page.tsx`
