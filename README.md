# FitTrack

A lightweight, adaptive workout tracker for a small private group. Built with React, TypeScript, Vite, Cloudflare Pages Functions, and Cloudflare D1.

## Features in the first release

- Private username/password authentication with PBKDF2 password hashes and signed session cookies.
- Independent user profiles and workout history.
- Daily workout suggestions based on recent muscle-group training and recovery feedback.
- Exercise library with lightweight SVG movement demonstrations.
- Workout logging with sets, reps, weight, rest timer, and session notes.
- Workout history and weekly consistency summary.
- Responsive mobile-first interface.

## Stack

- React 18 + TypeScript + Vite
- Cloudflare Pages Functions (Workers runtime)
- Cloudflare D1 (SQLite)
- Web Crypto API for password hashing and session signing
- Plain CSS and inline SVG; no heavy animation or charting dependencies

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .dev.vars.example .dev.vars
```

Create a local D1 database and apply the schema:

```bash
npx wrangler d1 create fittrack-db
```

Copy the returned database ID into `wrangler.toml`, then:

```bash
npm run db:migrate:local
npm run seed:users
npm run dev
```

The `dev` command builds the frontend and runs the Cloudflare Pages Functions locally, so API routes and D1 bindings work. Use `npm run dev:vite` only for frontend-only styling work (the API will not be available).

The local seed script reads `FITTRACK_USERS_JSON` from `.dev.vars`. Keep that file private and never commit it.

Example `.dev.vars` (use the supplied initial credentials locally; change them before public deployment):

```dotenv
SESSION_SECRET="replace-with-a-long-random-secret"
FITTRACK_USERS_JSON='[{"username":"your-user","password":"use-a-strong-password","displayName":"Your Name"}]'
```

To generate a secure secret: `openssl rand -base64 48`.

## Cloudflare deployment

1. Create a D1 database named `fittrack-db`.
2. Add its database ID to `wrangler.toml`.
3. Apply the schema remotely: `npm run db:migrate:remote`.
4. Set Worker secrets `SESSION_SECRET` and `FITTRACK_USERS_JSON` in Cloudflare.
5. Deploy with `npm run deploy`.
6. Configure the same secrets for the deployed Pages Functions environment if prompted by your Cloudflare project.

For production, replace all initial passwords with unique strong passwords. The app does not contain plaintext credentials in source control.

## Notes

This is an early, usable foundation. Fitness suggestions are conservative scheduling aids, not medical assessments. Recovery status combines training recency with user-reported soreness and energy; it is not a direct measurement of muscle recovery.
