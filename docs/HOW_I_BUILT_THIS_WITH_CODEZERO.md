# How Placement Tracker was built with CodeZero

This document walks through how this repository was planned, built, tested and hardened using
**CodeZero** (an AI coding agent inside VS Code, running on Claude), between **15 and 17 December
2026**. It is written so a reviewer can follow the process step by step: what I asked for, what the
agent did, what went wrong, and which decisions were mine.

- **What was built:** a MERN app for tracking internship/placement applications. Express + Mongoose
  REST API with JWT auth, a React + Vite client, and 48 API tests (see the [README](../README.md)).
- **Final state:** all 48 tests pass; `npm audit --omit=dev` reports **0** vulnerabilities on both
  server and client; the full client audit is 0. The only remaining findings are dev-only test
  tooling, documented in the README's *Known limitations / Security* section.

---

## 1. How CodeZero works in this project

CodeZero enforces a fixed loop for every change. It isn't free to just edit files:

1. **Understand.** The agent reads the repository and asks me only the decisions that are mine
   (shown as multiple-choice questions in the CodeZero chat).
2. **Plan.** It writes a plan document *outside* the repository and submits it with a task tree and
   the exact shell commands it wants to run.
3. **Approve.** I read the plan in the CodeZero panel and approve it. Until then the session is
   read-only: no edits, no commands.
4. **Build.** I press **Run all** (or run a single phase/task). The agent works one task at a time and
   may run **only the commands approved with the plan**. Each task is closed with *evidence*: the
   command it ran and what it printed.
5. **Verify and commit.** The agent reports results. Committing, merging and pushing stay with me.

Each approved plan also leaves a record in [`.code0/tasks/`](../.code0/tasks/) with its goal and task
list.

| Work item | What it covered | Task record |
|---|---|---|
| `6b20cf5c…` | Build the whole app (16 tasks) | [`.code0/tasks/6b20cf5ca25f3964b64adba5.md`](../.code0/tasks/6b20cf5ca25f3964b64adba5.md) |
| `6b2268d7…` | Fix npm audit findings (server + client) | [`.code0/tasks/6b2268d7a25f3964b64b34bd.md`](../.code0/tasks/6b2268d7a25f3964b64b34bd.md) |
| `6b23829d…` | Mongoose 9 attempt with Vitest (separate branch) | [`.code0/tasks/6b23829d86ad9a17e291ae2f.md`](../.code0/tasks/6b23829d86ad9a17e291ae2f.md) |
| `6b23951f…` | Vite 7 + README security section | [`.code0/tasks/6b23951f86ad9a17e291b7ba.md`](../.code0/tasks/6b23951f86ad9a17e291b7ba.md) |
| `6b239a4c…` | This document | [`.code0/tasks/6b239a4c7db42e8b273a3489.md`](../.code0/tasks/6b239a4c7db42e8b273a3489.md) |

---

## 2. Timeline

### 2.1 The brief and the plan (15 Dec)

I connected the empty repository and gave CodeZero a detailed brief: monorepo structure, the backend
layers, models, every endpoint, validation and error-handling rules, frontend pages, and the testing
stack. I asked for **a plan only**: the folder tree, an ordered task list (backend → frontend →
tests), and the design trade-offs.

![Giving the idea: the brief in the CodeZero chat; the session is read-only until a plan is approved](screenshots/01-giving-the-idea.png)

The agent checked the repository (only a README existed), wrote the plan, and submitted it. CodeZero's
plan check flagged that the first submission was missing its *Context* section, so the agent
resubmitted the full document. The plan had **16 tasks in three phases** and spelled out design
decisions, for example:

- another user's application returns **404, not 403** (doesn't leak which ids exist);
- status history is written by a **model pre-save hook**, so `PUT` and `PATCH` both keep it correct;
- login uses **one generic error** for unknown email and wrong password;
- search input is **regex-escaped**;
- the JWT stays in localStorage, as I specified, with the XSS trade-off noted.

I approved it in the panel, which also approved the four commands the agent could run (installs,
server tests, client build).

![Plan approved: the allowed commands and the 16-task tree with Run all / Run phase](screenshots/02-plan-approved.png)

### 2.2 Building it (15 Dec)

The first two **Run all** presses didn't build anything. The agent couldn't find a checkout of
`vigildas05/placement-tracker` on the machine, and it was only allowed to write inside the open
workspace. It **stopped and reported** rather than building the app inside the wrong repository. I
told it the repository was the `Frigga` folder (its git remote is `placement-tracker`; the folder
name differs), and it carried on from task 1.

![Running the phases: the approved commands are handed to the agent and the tasks run in order](screenshots/03-running-the-phases.png)

The agent then worked through the tasks one at a time, closing each with evidence:

- **Backend (tasks 1–6):** Express app split from `server.js` so tests can import it; central error
  handler mapping validation errors, bad ObjectIds, duplicate emails and JWT errors to one response
  shape; models, controllers, routes, validators; README.
- **Frontend (tasks 7–13):** after each task it ran `npm --prefix client run build` as evidence.
  Things it caught and fixed along the way:
  - a network error (`ECONNRESET`) on the first client install, retried once;
  - a **race in the debounced search**: "Clear filters" could bring back the old search term; it
    switched to debouncing the input handler instead;
  - after login, users are now sent back to the page they originally asked for.
- **Tests (tasks 14–16):** Jest + Supertest + an in-memory MongoDB. The first test run passed the
  10-minute limit while downloading the MongoDB binary, and the session ended mid-run; when I asked
  how MongoDB was set up, the agent explained the two setups (Atlas for the app, an in-memory server
  for tests). On the next run: 3 app tests, 16 auth tests, 29 application tests, **48 passing**.
  These include accessing another user's application (404 on every method), wrong password, missing
  fields, expired and forged tokens, and the stats date window.

CodeZero offered to commit after each task; this is the prompt shown when a task's check didn't
confirm everything:

![Per-task commit prompt: "This task was not committed… Commit anyway / Leave it"](screenshots/04-commit-each-task.png)

Commits from this stage: `78b8447` "Scaffold server" (it contains the code for all 13 backend and
frontend tasks, plus my first screenshots), then `d61bd12` test harness, `9c9e5e1` auth tests and
`bd8f903` application tests.

### 2.3 Running it against a real database (15 Dec)

The agent can't start long-running servers or open a browser, so this part was mine. After I added
my `.env`, the server failed with `bad auth : authentication failed`. CodeZero diagnosed it from the
message alone, without reading my `.env`: the Atlas *database user* credentials were wrong, not the
code. It listed the usual causes (leftover `<password>` brackets, using the website login,
unencoded special characters). I fixed the connection string, and then tested every feature by hand.

![Checking the backend: the Atlas "bad auth" error during the first manual run](screenshots/05-checking-the-backend.png)

### 2.4 Security audit: first attempt (16–17 Dec)

`npm audit` reported **critical** advisories in the MongoDB driver used by Mongoose 8, including an
SRV-record redirect that affects `mongodb+srv://` Atlas connections, and **high** advisories in
React Router 6. The agent explained that no patched release existed on either major line, and planned
Mongoose 9 and React Router 7, editing the version numbers directly instead of running
`npm audit fix --force`.

![The audit-fix plan: why Mongoose 9 and React Router 7, and the risks](screenshots/06-npm-audit-plan.png)

What happened next:

1. Node was v23.6.0, which meets the Node 20+ requirement. Mongoose 9.13.6 installed, but **all 48
   tests failed** with Jest's 30-second hook timeout. The agent **stopped and reported** with two
   options. I chose to upgrade the in-memory test server too and add a diagnostic command.
2. The diagnostic showed that *outside* Jest the database started in 992 ms and Mongoose 9 connected
   in 28 ms. The agent then added temporary timing logs inside the test setup and found the real
   error hidden behind the timeout: **`Missing required sub-document 'driver' in the client metadata
   document`**. The new driver's connection handshake was being rejected when it ran inside Jest's
   sandbox.
3. The VS Code window closed mid-task, and the session lost its approval, so even `node --version`
   was refused. The agent didn't try to work around it; it reported where things stood, and I
   re-ran the plan.
4. Jest 30 failed the same way. On my instruction the agent **reverted Mongoose and the test server**
   to the last passing versions (Mongoose 8, mongodb-memory-server 10), kept Jest 30, removed the
   diagnostic lines, and confirmed **48 passing**. It reported which audit findings were production
   and which dev-only, and that `npm audit fix` (without `--force`) could not clear the dev-only ones.

I committed that state as `1109458` "chore: upgrade jest to 30, keep mongoose 8 (tests green)".

### 2.5 Security audit: Mongoose 9 on a separate branch (17 Dec)

I asked for one more attempt on a new branch, `mongoose-9-attempt`, in a set order:

1. **Pin a patched 6.x driver.** The agent checked the advisory before planning: the fix
   (CVE-2026-126837) only exists in driver **7.8.0+**, so no override can keep Mongoose 8. Not
   possible, so it changed nothing for this step.
2. **Mongoose 9 + mongodb-memory-server 12, with Jest replaced by Vitest**, which runs test files in
   separate processes instead of Jest's sandbox. Vitest 4.1.11 crashed npm itself
   (`Cannot read properties of null (reading 'edgesOut')`), even after a clean install, so the agent
   used **Vitest 3.2.7** and said so in its report. The test files needed **no changes**. Result:
   **48 passing**, and **production audit 0**.

![Mongoose 9 + Vitest task running on the mongoose-9-attempt branch](screenshots/07-mongoose-9-branch.png)

CodeZero committed the branch automatically (`661c14a`, "Work in progress…") when it switched back
to `main` for the next plan. I squash-merged it into `main` with my own message: `5159f5f`
"fix(server): upgrade to mongoose 9 (CVE-2026-126837), switch tests to Vitest".

### 2.6 Client: React Router 7 and Vite 7 (17 Dec)

- **React Router 7.18.8:** no code changes, and the build passed. I committed it as `72b80d5`; that
  commit is titled "Server: mongoose 9…" but contains the client React Router change.
- The client audit still showed two dev-only findings in Vite 5 / esbuild. The agent compared
  options; I picked **Vite 7**, since the existing React plugin already supported it. Vite 7.3.8
  brought the **full client audit to 0**.
- The agent added the README's *Known limitations / Security* section, stating only what the audits
  actually reported.
- I tested both dev servers by hand (this was also the first time Mongoose 9 connected to Atlas),
  then merged: `0375ac0`.

---

## 3. Human vs. agent

| Step | Me | CodeZero |
|---|---|---|
| Requirements and scope | Wrote the brief | Asked only the open decisions |
| Planning | Approved or redirected each plan | Wrote plans, task trees and the allowed commands |
| Building | Pressed Run all / Run phase | Wrote all the code, one task at a time, with evidence |
| Tests | Reviewed the results | Wrote and ran all 48 tests |
| Debugging | Chose between the options offered | Found causes (Atlas credentials, the Jest `driver` error, the npm crash) |
| Manual testing | Ran the servers against Atlas, clicked through the app | Gave checklists; it can't start servers or use a browser |
| Git | Committed, merged, pushed, picked the branches | Committed per task when asked, and once on its own when switching branches (`661c14a`); never pushed |

Places where the agent **stopped or corrected itself** instead of carrying on:

- It wouldn't build inside the wrong repository when it couldn't find the checkout.
- It stopped when Mongoose 9 broke the tests, and again when the session lost its approval.
- It disclosed that it had run one command outside the approved list (a read-only
  `npm audit --omit=dev` on the client).
- When I asked it to mark a task done with the note "documented in README", it **didn't record it**
  as written: the README didn't mention the findings yet, and the fix wasn't merged into `main`. It
  recorded the accurate state instead.

---

## 4. Results

| | Before | After |
|---|---|---|
| Mongoose / MongoDB driver | 8.24 / 6.x | 9.13.6 / 7.10.1 |
| Test runner | Jest 29 | Vitest 3.2.7 (same test files) |
| React Router | 6.30 | 7.18.8 |
| Vite | 5.4 | 7.3.8 |
| Tests | 48 passing | 48 passing |
| Server production audit | 2 critical | 0 |
| Client audit | 1 high, 1 moderate | 0 |

The remaining server findings are dev-only: `tinypool` and `@vitest/mocker` via Vitest, and
`minimatch` via nodemon. See the README for why they don't ship.

## 5. Commit history

| Commit | Date | Message | Contains |
|---|---|---|---|
| `62d5b75` | 15 Dec | first commit | README |
| `78b8447` | 15 Dec | Scaffold server | All backend and frontend code (tasks 1–13), first screenshots |
| `d61bd12` | 15 Dec | Test harness | In-memory MongoDB test setup |
| `9c9e5e1` | 15 Dec | Auth endpoint tests | 16 auth tests |
| `bd8f903` | 15 Dec | Application endpoint tests | 29 application tests |
| `1109458` | 17 Dec | chore: upgrade jest to 30, keep mongoose 8 (tests green) | Fallback after attempt 1 |
| `96883e3` | 17 Dec | chore: update .gitignore | Ignore root screenshots |
| `ec9c528` | 17 Dec | docs: add Code0 task record | `.code0/tasks` record |
| `72b80d5` | 17 Dec | Server: mongoose 9, test harness and audit to zero | React Router 7 (client) |
| `5159f5f` | 17 Dec | fix(server): upgrade to mongoose 9 (CVE-2026-126837), switch tests to Vitest | Squash of `mongoose-9-attempt` |
| `0375ac0` | 17 Dec | Bump Vite to ^7 and add README Known limitations / Security section | Vite 7, README security section |
