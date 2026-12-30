# CodeClash

Real-time 1v1 competitive coding game with **Debugging**, **Predict the Output**, and **SQL** battles.

## Stack

- **Frontend:** React, Vite, Tailwind CSS v4, React Router, Axios, Socket.IO Client (`client/`)
- **Backend:** Node.js, Express, Socket.IO, JWT, bcryptjs, `express-rate-limit` (`server/`)
- **Database:** PostgreSQL with Prisma (permanent app data) + separate read-only PostgreSQL database for SQL challenges (`pg`)
- **Temporary data:** Redis (matchmaking FIFO queue & queued user tracking)

## Setup

1. Copy `server/.env.example` → `server/.env` and `client/.env.example` → `client/.env`, then set your PostgreSQL, Redis, and strong `JWT_SECRET` values.
2. Install dependencies:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
3. Run migrations & seed the 24 hand-written questions (8 per category):
   ```bash
   cd server
   npx prisma migrate deploy
   npm run seed
   ```
4. **(Required for SQL matches)** Create a separate database named `codeclash_challenges`, run `server/prisma/sql-challenges-setup.sql` against it, and set `SQL_CHALLENGE_DATABASE_URL` in `server/.env`.

## Run Locally

```bash
npm --prefix server run dev   # http://localhost:5000
npm --prefix client run dev   # http://localhost:5173
```

## Tests & Build

```bash
npm --prefix server test      # unit tests (auth, JWT, scoring, SQL safety, matchmaking)
npm --prefix client run build # production bundle
```

## Architecture Notes

- **Server authority:** The backend owns timers, score calculations (100 base + up to 20 speed bonus + 50 win bonus), duplicate/late submission checks, and answer stripping (`sanitizeQuestion` never sends `expectedAnswer` to clients).
- **Safe execution:** User-submitted JavaScript is never executed. SQL runs only against a separate read-only database inside `BEGIN READ ONLY` with a 2-second `statement_timeout`, single-`SELECT` validation, and a 50-row cap.
- **Single-update results:** `finalizeMatch()` performs an atomic `ACTIVE -> COMPLETED|CANCELLED` status update so stats, `PointTransaction` rows, and live `leaderboard:updated` broadcasts fire once per match.
- **In-memory timers:** Match end timers, 30s lobby ready timeouts, and 30s disconnect forfeit timers live in memory (suited for this single-instance prototype).
