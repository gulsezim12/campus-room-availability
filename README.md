
# Smart Campus Room Availability Checker

## Project Description
This is a React and TypeScript web application for checking the availability of fictional study rooms.

## Features
- Four fictional rooms
- Capacity and equipment filters
- Blocked room handling
- Booking time validation
- Responsive interface
- Clear overlap message with clock time and minutes, for example: `Overlaps existing booking 10:00-11:00 (600-660 min).` The plain hyphen is on purpose: the text is easy to read and to check in tests.
- No real bookings or personal data

## Technologies
- React
- TypeScript
- Vite
- Tailwind CSS

## Installation
1. Install Node.js 20 or newer.
2. Run `npm ci` to install the exact versions from `package-lock.json`.
3. Run `npm run dev` to start the local server.
4. Open the local address shown in the terminal.

## Verification
- `npm test` runs the unit tests with Vitest.
- `npm run typecheck` checks the TypeScript types.
- `npm run lint` runs ESLint.
- `npm run build` makes a production build in `dist/`.

All four commands must pass before a pull request is merged.

## Acceptance Criteria
- AC1: start and end are whole minutes, 0 <= start < end <= 1440, and start is strictly after now.
- AC2: duration is at most 120 minutes (exactly 120 is allowed, 121 is rejected).
- AC3: a blocked room rejects every request.
- AC4: overlap with an existing booking is rejected; touching endpoints are allowed.
- AC5: inputs (existing bookings) are never mutated, and the result is clear.
- AC6: invalid input shows understandable feedback.

## Team Workflow
1. Every change starts as a GitHub issue.
2. The author makes a branch for the issue, for example `fix/short-name`.
3. Commits are small and mention the issue number.
4. The author opens a pull request into `main` with test results.
5. The partner reviews the pull request and approves or asks for changes.
6. The pull request is merged only after approval and passing checks.

Nobody pushes directly to `main`. The branch is protected.

## Project Limitations
This is an educational prototype.
It does not support real bookings, payments, or login.

## Human Review
All AI-assisted changes require human verification.
