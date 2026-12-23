# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Implement focused React components in `octofit-tracker/frontend/src/components` that use the shared API client in `src/api/client.ts`, with loading, empty, accessible error, and populated states.
- Logic tier decision: Keep HTTP concerns in `octofit-tracker/backend/src/routes/api.ts` and business/data operations in `octofit-tracker/backend/src/services/octofitService.ts`; return deliberate 4xx responses for invalid input and 404 responses for missing users.
- Data tier decision: Define required Mongoose fields and references in `octofit-tracker/backend/src/models`, default team members to an empty array, and keep the seed in `src/scripts/seed.ts` representative and idempotent.
- Activity tracking approach: Validate Mongoose ObjectIds and confirm that both the user and team exist before creating an activity. Store submitted `user`, `team`, `type`, and `minutes`, plus computed positive `points` and `occurredAt`; never turn cast or validation failures into 500 responses.
- Team management approach: Require `name` and `mascot`, default `members` to an empty array, and accept existing user ObjectIds for team members. Return the created team and expose its members in list responses.
- Leaderboard approach: Aggregate activity `points` by team, sort totals highest first, and map the sorted teams to entries containing `teamName`, `totalPoints`, and a 1-based `rank`.
- Workout suggestions approach: Find the seeded or created user by email, inspect recent activity patterns and the user's `fitnessGoal`, and return matching workouts ordered so the first suggestion is relevant; include a readable reason and return 404 for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Failure means Mongoose models, required fields, defaults, references, or idempotent seed behavior do not satisfy the data contract.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Failure means Express routes or service operations do not validate input, preserve relationships, aggregate leaderboard data, or match workout suggestions correctly.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Failure means presentation components do not fetch and render API data or provide accessible loading, empty, and error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Failure means the Express/TypeScript implementation has type or build errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Failure means the React/TypeScript implementation has type or Vite build errors.
