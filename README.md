# AI Scam Shield

**Detect, explain and prevent digital scams.** Paste a suspicious email, link, website address or
message and AI Scam Shield tells you how risky it is, shows you the exact warning signs, and gives
you clear steps to stay safe. An AI assistant answers questions about scams and online safety and
saves every conversation under a generated name, and your History keeps every check and answer with
its date and type.

- **Live app:** https://your-app.vercel.app <!-- replace with your Vercel URL -->
- **API health:** https://your-api.onrender.com/api/health <!-- replace with your Render URL -->

| Layer     | Technology                                                                | Hosted on |
| --------- | ------------------------------------------------------------------------- | --------- |
| Frontend  | React 19, React Router 7, Vite (JavaScript + JSX)                         | Vercel    |
| Backend   | Node.js 20+, Express 5, Zod 4                                             | Render    |
| Database  | PostgreSQL                                                                | Neon      |
| AI        | Google Gemini (`gemini-3.5-flash`, falls back to `gemini-3.1-flash-lite`) | Google    |
| Link data | Google Safe Browsing API (optional)                                       | Google    |

---

## The problem and how it is solved

Scam messages, fake websites and phishing emails are designed to look real and to rush people into
acting. Most people cannot tell what is wrong with a message, only that something feels off. AI
Scam Shield turns that feeling into a clear answer, in plain language, for everyone.

Every result has four parts, matching the problem statement:

1. **Detect threat**: risk level (safe, suspicious or dangerous), a 0–100 score and the threat type
   (phishing, impersonation, fake offer, financial fraud, malware, social engineering, tech-support
   scam).
2. **Explain clearly**: each red flag with the exact words that triggered it and why it matters.
3. **Prevent scams**: numbered, practical steps, always including how to report a risky item
   (cybercrime.gov.in or helpline 1930 in India).
4. **Empower everyone**: one tip worth sharing with family and friends, with a copy button. The tip
   changes with every check: a tip the user saw in their last five checks is swapped for a fresh one
   from a pool that fits the threat, even when the same content is checked again.

## How a check works

```
Browser ──POST /api/analyze──▶ Express API
                                 │
                                 ├─ 1. Rule engine (instant, offline)
                                 │     urgency, payment and OTP requests, look-alike domains,
                                 │     brand impersonation, risky TLDs, mismatched email headers…
                                 ├─ 2. Google Safe Browsing (links and websites, optional)
                                 ├─ 3. Gemini (JSON mode with a strict schema, validated by Zod)
                                 │     main model, then the lighter fallback if it is busy or slow
                                 │
                                 └─ 4. Report builder
                                       score = 60% AI + 40% rules (a blocklisted link scores ≥ 95)
                                       safe < 30 ≤ suspicious < 65 ≤ dangerous
                                       ▼
                     { detect, explain, prevent, empower }  →  saved to History (Neon)
```

The three sources run in parallel. If the main Gemini model is overloaded, rate-limited or slower
than 15 seconds, the request is retried once on the lighter fallback model. If that fails too, the
rule engine still returns a complete report and the page says so. Links are **never fetched** by the
server, which rules out server-side request forgery.

## Features

- **Sign in / sign up**: email and password. Sign-up needs a name and acceptance of the Privacy
  Policy, and enforces 8+ characters with an uppercase letter, a lowercase letter, a number and a
  special character, shown as a live checklist. The eye button reveals or hides the password.
- **Home**: “Welcome, name!” with four checks (Email analysis, Link scanning, Website check,
  Message review), samples to try, and `.txt` / `.eml` upload for emails and messages. An `.eml`
  file keeps the email headers, so a sender name that does not match its address is caught too.
- **AI Assistant**: a chat about threats and cyber-security, with suggested questions. Every
  conversation is saved. A sidebar has a **New conversation** button and, below it, your recent
  chats with short names that Gemini writes from the first question. Open a chat to carry on where
  you left off, or delete it.
- **History**: every check and question with its date and type, filters, delete one, clear all
  and paging. Assistant answers link back to their conversation.
- **You**: edit name and email, change password, add or remove a profile photo, sign out and
  delete the account.
- Skeleton loaders for every page, list and AI response, and a layout that works on phones.

## API

All routes except sign-up, sign-in and health need a `Bearer` token.

| Method and path                 | What it does                                                   |
| ------------------------------- | -------------------------------------------------------------- |
| `GET /api/health`               | Health check                                                   |
| `POST /api/auth/signup`         | Create an account                                              |
| `POST /api/auth/login`          | Sign in                                                        |
| `GET /api/auth/me`              | The signed-in user                                             |
| `PATCH /api/profile`            | Update name, email or photo                                    |
| `PUT /api/profile/password`     | Change the password (signs out other devices)                  |
| `DELETE /api/profile`           | Delete the account and all its data                            |
| `POST /api/analyze`             | Check an email, link, website or message                       |
| `POST /api/assistant/chat`      | Ask a question; send `conversationId` to continue a saved chat |
| `GET /api/conversations`        | Your saved chats, most recent first                            |
| `GET /api/conversations/:id`    | One chat with its messages                                     |
| `DELETE /api/conversations/:id` | Delete a chat                                                  |
| `GET /api/history`              | Your checks and questions, with paging and a type filter       |
| `DELETE /api/history/:id`       | Delete one history entry                                       |
| `DELETE /api/history`           | Clear your history                                             |

## Security

- Passwords hashed with **bcrypt** (cost 12). Login compares against a dummy hash when the email is
  unknown, so response time does not reveal which emails are registered.
- **JWT** (HS256, issuer-checked, 2 h expiry) carries a token version. Changing the password bumps
  the version, which signs out every other device. The token lives in `sessionStorage` and is
  cleared when the tab closes.
- **Authorization**: every History and conversation query is scoped to the signed-in user, and
  profile changes apply only to that user. The server builds the chat context from saved messages,
  so a client cannot invent earlier turns of a conversation. Changing the email or deleting the
  account requires the current password.
- **Validation**: strict Zod schemas on every body, query and route parameter. Unknown fields are
  rejected.
- **Hardening**: Helmet headers, a CORS allowlist, rate limits (API, auth and AI per user), body
  size limits, profile photos checked by their magic bytes (JPEG, PNG or WebP, 200 KB), and
  parameterised SQL only. The database connection uses `sslmode=verify-full`.
- **Prompt-injection defence**: user content is sent to Gemini inside delimiters with tags
  stripped, the model must answer in a fixed JSON schema, and the output is validated before use.
- **Secrets** stay on the server in environment variables. `.env` is never committed; only
  `.env.example` files are.
- **Frontend**: a Content-Security-Policy, HSTS and other headers via `vercel.json`. AI answers are
  rendered as text, never as HTML.
- Errors return one safe shape, `{ error: { message, details } }`. Stack traces are never sent.

## Accessibility

Built to WCAG 2.2 AA: semantic landmarks and a skip link, page titles on every route, labelled
inputs with `aria-invalid` / `aria-describedby` errors, focus moved to the first invalid field and
to new results, live regions for results, chat and copy feedback, a `role="meter"` risk score with
text, radio-group check cards, visible focus rings, reduced-motion and Windows high-contrast
support, and a bottom tab bar on phones. Decorative pictures are hidden from screen readers.

## Project structure

```
backend/
  src/
    analysis/      rule engine, URL inspector, scoring, prompts, guidance, report builder
    services/      Gemini, Safe Browsing, analyzer, assistant, conversations, auth, profile
    repositories/  SQL for users, history and conversations
    routes/        auth, profile, analyze, assistant, conversations, history
    middleware/    authenticate, validate, rate limits, error handler
    validation/    Zod schemas and the password policy
    db/            Neon pool and migrations
    config/        environment variables, checked at startup
    app.js         Express app (receives its dependencies)
    container.js   wires real services together
    server.js      runs migrations, starts the server, shuts down cleanly
  test/fakes.js    in-memory fakes used by the tests
frontend/
  src/
    api/           fetch client and one function per endpoint
    context/       auth state
    hooks/         forms, history feed, chat and saved conversations, page titles
    components/    UI building blocks and profile sections
    pages/         Login, Sign up, Home, AI Assistant, History, You, Privacy, 404
    utils/         validation, formatting, files, text helpers
    styles/        design tokens and global styles
render.yaml        Render blueprint for the backend
.github/workflows  CI: format, lint, tests with coverage, build
```

Every source file has a test file next to it (`name.test.js` / `name.test.jsx`).

## Running locally

Requirements: Node.js 20 or newer, a free [Neon](https://neon.tech) database and a
[Gemini API key](https://aistudio.google.com/apikey).

```bash
# 1. Backend
cd backend
cp .env.example .env        # Windows PowerShell: copy .env.example .env
npm install
npm run dev                 # http://localhost:4000 (creates the tables on first start)

# 2. Frontend, in a second terminal
cd frontend
npm install
npm run dev                 # http://localhost:5173 (calls to /api go to the backend)
```

Open http://localhost:5173 and create an account. Both terminals must stay running.

### Environment variables (`backend/.env`)

| Variable                | Required | Value                                                                     |
| ----------------------- | -------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`          | Yes      | Neon connection string, ending in `sslmode=verify-full`                   |
| `JWT_SECRET`            | Yes      | At least 32 random characters (see the command in `.env.example`)         |
| `GEMINI_API_KEY`        | Yes      | Key from [Google AI Studio](https://aistudio.google.com/apikey)           |
| `GEMINI_MODEL`          | No       | Defaults to `gemini-3.5-flash`                                            |
| `GEMINI_FALLBACK_MODEL` | No       | Defaults to `gemini-3.1-flash-lite`. Leave empty to turn the fallback off |
| `SAFE_BROWSING_API_KEY` | No       | Google Safe Browsing key. Leave empty to skip this check                  |
| `CORS_ORIGIN`           | No       | Allowed frontend origins, comma-separated. Defaults to `localhost:5173`   |
| `JWT_EXPIRES_IN`        | No       | Defaults to `2h`                                                          |
| `PORT`                  | No       | Defaults to `4000`                                                        |

The server checks these at startup and stops with a clear message if a required one is missing.

The frontend needs no `.env` locally. In production, set `VITE_API_URL` to the backend URL.

## Testing and quality

```bash
npm test                 # unit and integration tests (Vitest)
npm run test:coverage    # with a coverage report
npm run lint             # ESLint (complexity and accessibility rules included)
npm run format:check     # Prettier (npm run format fixes it)
```

Run them in `backend/` and in `frontend/`. The backend tests run the real Express app against
in-memory fakes for the database, Gemini and Safe Browsing. The frontend tests use Testing Library
and query by role and label, the way a screen-reader user would. GitHub Actions runs all four
checks, plus the production build, on every push and pull request.

## Deployment

### 1. Neon (database)

Create a project, click **Connect** and copy the connection string. Change its ending from
`sslmode=require` to `sslmode=verify-full`. The tables are created automatically when the API starts.

### 2. Render (backend)

Choose **New → Blueprint** and select this repository. `render.yaml` sets up the service with
`rootDir: backend`, a health check on `/api/health`, both Gemini models, and a generated
`JWT_SECRET`. Enter these values in the dashboard:

| Variable                | Value                                                                     |
| ----------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`          | Neon connection string ending in `sslmode=verify-full`                    |
| `GEMINI_API_KEY`        | Key from Google AI Studio                                                 |
| `CORS_ORIGIN`           | Your Vercel URL, e.g. `https://ai-scam-shield.vercel.app` (no trailing /) |
| `SAFE_BROWSING_API_KEY` | Optional. Leave empty to skip                                             |

### 3. Vercel (frontend)

Import the repository, set **Root Directory** to `frontend` (Vercel detects Vite), and add
`VITE_API_URL` = your Render URL, e.g. `https://ai-scam-shield-api.onrender.com`. `vercel.json`
handles client-side routes and security headers.

Then set `CORS_ORIGIN` on Render to the Vercel URL, so the site is allowed to call the API.

> Render’s free tier sleeps when idle, so the first request can take up to a minute. The frontend
> waits up to 60 seconds before showing a timeout message.

## Troubleshooting

| Problem                                       | Fix                                                                                                  |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `502 Bad Gateway` on `/api/...` locally       | The backend is not running. Start it with `npm run dev` in `backend/` and check its terminal output. |
| `password authentication failed for user ...` | `DATABASE_URL` is wrong or still the example. Copy it again from Neon with the password shown.       |
| `Invalid environment configuration`           | A required variable in `backend/.env` is missing or too short. The message names it.                 |
| Network or CORS error on the live site        | `CORS_ORIGIN` on Render must exactly match the Vercel URL, without a trailing `/`.                   |
| `format:check` flags every file on Windows    | The files have CRLF line endings. Run `npm run format`, or set VS Code to LF.                        |
| Checks say the AI was not used                | Check `GEMINI_API_KEY` and the server log. The fallback model and rule engine keep the app working.  |