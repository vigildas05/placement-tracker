# placement-tracker

> How this project was planned and built with CodeZero, step by step with screenshots:
> [docs/HOW_I_BUILT_THIS_WITH_CODEZERO.md](docs/HOW_I_BUILT_THIS_WITH_CODEZERO.md)

Track internship and placement applications in one place instead of spreadsheets and scattered emails.
MERN monorepo: an Express + Mongoose REST API (`/server`) and a React + Vite client (`/client`).

## Features

- Register / log in with JWT auth; each user sees only their own applications
- Add, edit, delete applications (company, role, link, location, stipend, deadline, notes)
- Status pipeline: Wishlist → Applied → OA → Interview → Offer / Rejected, with a timeline of every change
- Dashboard: count per status and deadlines in the next 7 days
- Search by company/role, filter by status, sort by deadline

## Getting started

Requirements: Node.js 18+, and a MongoDB instance (local or Atlas) for running the app.

```bash
# API
cd server
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000

# Client (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

### Environment variables

| Variable | Where | Description |
|---|---|---|
| `MONGO_URI` | server | MongoDB connection string (required) |
| `JWT_SECRET` | server | Secret used to sign tokens (required) |
| `JWT_EXPIRES_IN` | server | Token lifetime, default `7d` |
| `PORT` | server | API port, default `5000` |
| `CLIENT_URL` | server | Allowed CORS origin, default `http://localhost:5173` |
| `VITE_API_URL` | client | API base URL; defaults to `/api` (dev proxy) |

### Scripts

| Folder | Command | Purpose |
|---|---|---|
| server | `npm run dev` | Start API with nodemon |
| server | `npm start` | Start API |
| server | `npm test` | Vitest + Supertest against an in-memory MongoDB |
| client | `npm run dev` | Vite dev server |
| client | `npm run build` | Production build to `client/dist` |

The first `npm test` downloads a MongoDB binary for `mongodb-memory-server` (needs network, ~100 MB).

## API

All responses are `{ success: true, data }` or `{ success: false, message, errors? }`.
Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | `{ name, email, password }` → `{ user, token }` |
| POST | `/api/auth/login` | – | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/applications` | ✓ | List; `?status=`, `?search=`, `?sort=deadline\|newest` |
| GET | `/api/applications/stats` | ✓ | `{ total, byStatus, upcomingDeadlines }` |
| POST | `/api/applications` | ✓ | Create |
| GET | `/api/applications/:id` | ✓ | Get one |
| PUT | `/api/applications/:id` | ✓ | Update |
| PATCH | `/api/applications/:id/status` | ✓ | `{ status }`; appends to `statusHistory` |
| DELETE | `/api/applications/:id` | ✓ | Delete |

Error status codes: `400` validation / invalid id / malformed JSON, `401` missing, invalid or expired
token and wrong credentials, `404` unknown route or application, `409` email already registered.

## Project structure

```
server/
  server.js            entry: connect DB, listen
  src/app.js           express app (imported by tests)
  src/config/          env + db connection
  src/constants/       status enum
  src/models/          User, Application
  src/controllers/     request handlers
  src/routes/          route definitions
  src/middleware/      auth, validation, 404, error handler
  src/validators/      express-validator rules
  src/utils/           ApiError, asyncHandler, token, regex escaping
  tests/               Vitest + Supertest suites
client/src/
  services/api.js      single Axios instance (token + 401 handling)
  context/             AuthContext
  components/          shared UI
  pages/               route-level screens
```

## Design notes

- **Ownership → 404.** Every query filters by the logged-in user, so another user's application is
  indistinguishable from a missing one and existing ids aren't leaked.
- **Status history in the model.** A pre-save hook appends `{ status, changedAt }` on create and on
  every status change, so history stays correct whether status changes through `PATCH /:id/status` or
  the edit form's `PUT`. Controllers load then `save()` so the hook runs. Re-sending the current status
  adds nothing.
- **Generic login errors.** Unknown email and wrong password both return "Invalid email or password".
- **Search is regex-escaped** so user input is matched literally.
- **Deadline sort puts applications without a deadline last.**
- **Upcoming deadlines** include every status in the next 7 days.
- **Token in localStorage.** Simple, but readable by injected scripts; httpOnly cookies plus refresh
  tokens would be the hardening step.
- **Out of scope:** pagination, refresh tokens, password reset, rate limiting.

## Known limitations / Security

- **Production dependencies audit clean.** `npm audit --omit=dev` reports 0 vulnerabilities for both
  `server` and `client`. The full client audit is also 0.
- **Remaining findings are dev-only** (server `npm audit`: 2 critical, 3 moderate):

  | Package | Severity | Comes from | Used for |
  |---|---|---|---|
  | `tinypool` | critical | Vitest | running test files in worker processes |
  | `@vitest/mocker` | moderate | Vitest | module mocking in tests |
  | `minimatch` | moderate | nodemon | file watching for `npm run dev` |

  They don't ship: all three come in through `devDependencies`, so they are not installed by
  `npm install --omit=dev` / `npm ci --omit=dev`, never loaded by `server.js`, and not bundled into
  `client/dist`. They only run on a developer machine during `npm test` or `npm run dev`. As of December 2026,
  npm's only suggested fix for the Vitest findings is a downgrade, and `@vitest/mocker` is flagged up to
  4.1.11, so upgrading to Vitest 4 would not clear them either.
- **Why Vitest instead of Jest:** the server uses Mongoose 9 to pick up the MongoDB driver fix for
  CVE-2026-126837 (SRV records could redirect `mongodb+srv://` connections). The new driver fails to
  connect inside Jest's VM sandbox, so the same test files now run under Vitest.
