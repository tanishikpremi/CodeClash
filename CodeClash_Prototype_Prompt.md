# CodeClash: Prototype Development Prompt

## 1. Project Overview

Build **CodeClash**, a full-stack, real-time, 1v1 competitive coding game. Players compete against friends or random online opponents in short, timed programming challenges.

It should feel like a **game**, not a traditional coding site like LeetCode or HackerRank. Challenges are short, fun and competitive.

Users can:

- Create an account and pick an avatar
- Challenge a friend with an invitation link
- Find a random opponent through matchmaking
- Play real-time 1v1 battles (debugging, output prediction, SQL)
- Earn points, track statistics and climb a global leaderboard

**Goal of this version:** a working first prototype with all core features, kept simple.

**Out of scope for now:** AI question generation, Docker, CI/CD, cloud deployment, multiple backend instances, skill-based matchmaking, weekly/monthly leaderboards.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript (easy to migrate to TypeScript), Tailwind CSS, React Router, Axios, Socket.IO Client |
| Backend | Node.js, Express, Socket.IO, JWT, bcrypt |
| Database | PostgreSQL with Prisma |
| Temporary data | Redis (matchmaking queue, presence, live game state) |

Run everything locally. PostgreSQL and Redis can be local installs or hosted instances (on Windows, run Redis through WSL or use a hosted one). Keep all secrets in `.env` files and provide a `.env.example`.

Suggested structure:

```
codeclash/
  client/src/    pages, components, context, services
  server/src/    routes, controllers, services, sockets, middleware
  server/prisma/ schema and seed files
```

---

## 3. Features

### A. Authentication
- Register, log in, log out
- Unique username and email, with basic validation
- Passwords hashed with bcrypt
- JWT sessions that survive a page refresh
- Protected pages and endpoints

### B. Profile and Avatar
- Username, display name, email (visible only to the owner), avatar
- Total points, matches played, won, lost, drawn, win rate and rank
- A set of predefined gaming avatars the user can change
- Avatars shown in matchmaking, lobby, game, profile and leaderboard

### C. Dashboard
Two main actions: **Challenge a Friend** and **Find Online Players**.

### D. Challenge a Friend
1. Host selects "Challenge a Friend" and a category.
2. The server creates a unique, hard-to-guess invitation link.
3. A logged-in friend opens it and accepts or declines.
4. Both enter the lobby, which shows avatars, usernames and ready status.
5. The match starts when both are ready.

Rules: links expire after 15 minutes and work once, the host can cancel before the start, users can't accept their own invite, and no third player can join.

### E. Online Matchmaking
1. Player picks a category (or Random) and clicks "Find Match".
2. An animated searching screen is shown.
3. The server pairs players using a FIFO queue in Redis.
4. Both are notified, enter the lobby and click Ready.

Rules:
- Random can match with any category; two specific categories must be the same
- No self-matches, duplicate matches or multiple queues per user
- Cancelling or disconnecting removes the player from the queue
- If a player doesn't ready up within 30 seconds, the lobby is cancelled

---

## 4. Questions

Write 20–30 questions by hand and load them with a seed script. Aim for at least 8 per category so matches don't feel repetitive. No AI generation.

| Category | Player does | How the server checks it |
|---|---|---|
| **Debugging** | Fixes the buggy line in a short JavaScript snippet | Compares the edited line with a list of accepted fixes (ignoring extra spaces) |
| **Predict the Output** | Types the output of a snippet (coercion, loops, arrays, objects, scope, functions) | Exact match after trimming whitespace and line endings |
| **SQL** | Writes a query using a given schema and sample rows (filters, JOIN, GROUP BY, subqueries, duplicates, second-highest salary) | Runs the query and compares the rows with the expected result (row order matters only if the question asks for it) |

For this prototype, **never execute user-submitted JavaScript**.

### SQL safety (required)
- Use a **separate database** for challenge data, never the app database
- Connect with a **read-only role** that can access only the challenge tables
- Allow a single `SELECT` statement only
- Set a short statement timeout (2 seconds) and limit returned rows
- Never show raw database errors that reveal internals

---

## 5. Game Rules

- 5 questions per match, same questions in the same order for both players
- Match duration: 5 minutes by default (configurable)
- Each player moves through the questions at their own pace
- **One submission per question**
- Players see the opponent's score and progress, never their answers

**Scoring**
- Correct answer: 100 points
- Time bonus: up to 20 points for faster correct answers
- Wrong or unanswered: 0 points
- Match winner: +50 ranking points

**Winner**
1. More correct answers wins.
2. If equal, the lower total time taken on correct answers wins.
3. If still equal, it is a draw.

The match ends when the timer expires or both players have answered everything.

**Disconnects:** a player has 30 seconds to reconnect while the timer keeps running. After that they forfeit. If both leave, cancel the match with no stat changes.

**Results screen:** winner, both scores, correct answers, completion times and points earned. Stats and leaderboard update once per match.

---

## 6. Real-Time Events (Socket.IO)

| Client → Server | Server → Client |
|---|---|
| `queue:join`, `queue:leave` | `queue:joined`, `queue:left`, `match:found` |
| `room:join`, `player:ready` | `room:state`, `game:start` |
| `answer:submit` | `answer:result`, `opponent:progress` |
| | `player:disconnected`, `player:reconnected`, `game:over` |

On reconnect, the server resends the full game state.

The server is the authority:
- It owns the timer and sends the match end time to clients
- It calculates every score and never trusts client results
- It checks that the socket is authenticated and belongs to the room
- It rejects duplicate or late submissions
- It never sends correct answers to the client during a match

---

## 7. Database Design

| Model | Holds |
|---|---|
| `User` | login details, display name, avatar |
| `PlayerStats` | points, wins, losses, draws, correct answers |
| `Question` | category, prompt, code or schema, expected answer |
| `Match` | category, status, start and end time, winner |
| `MatchPlayer` | each player's score, correct count, time and result |
| `Submission` | answer, correctness, points, time taken (unique per match, player and question) |
| `FriendInvitation` | token, host, status, expiry |
| `PointTransaction` | history of points earned |

Profile data lives in `User`, match results live in `Match` and `MatchPlayer`, and category is an enum, so no extra tables are needed. Compute win rate and rank rather than storing them.

PostgreSQL holds permanent data. Redis holds only temporary data.

---

## 8. Leaderboard

One global leaderboard, ordered by total points, showing rank, avatar, username, points, matches played and win rate. It refreshes live when a match finishes.

---

## 9. Pages and Design

**Pages:** Landing, Register, Login, Dashboard, Profile, Challenge a Friend, Matchmaking, Game Lobby, Live Game, Match Results, Leaderboard, Not Found.

**Live game screen:** both players' avatars, names and scores, timer, question number, question text, code or SQL editor, submit button, feedback and opponent progress.

**Style:** dark gaming theme, neon accents, modern typography, smooth transitions, interactive player cards, responsive on desktop and mobile. A styled text area is enough for the editor in the first version.

---

## 10. Security

- bcrypt password hashing and JWT authentication
- Protected REST endpoints and authenticated sockets
- Input validation
- Rate limits on login, registration, invites and submissions
- Room authorization on every game event
- No secrets in frontend code

---

## 11. Development Phases

Finish and test each phase before starting the next.

| Phase | Build | Done when |
|---|---|---|
| 1. Foundation | Client, server, PostgreSQL, Redis | Frontend can call the backend |
| 2. Auth and profiles | Register, login, avatars, protected routes | A user stays logged in after refresh |
| 3. Questions | Models, seed data, validation, safe SQL | All three categories are checked correctly |
| 4. Friend challenge | Invites, lobby, ready status | Two browsers reach the same lobby |
| 5. Game engine | Timer, submissions, scoring, winner, reconnects | A full private match works end to end |
| 6. Matchmaking | Redis queue, cancel, presence | Two random users get paired and play |
| 7. Leaderboard | Stats, points, live ranking | Results update after a match |
| 8. Testing and polish | Tests for scoring, auth and socket flows; UI polish | The full demo runs without errors |

---

## 12. Development Rules

1. Write clean, modular code a beginner-to-intermediate developer can maintain.
2. Avoid overengineering, extra folders and unnecessary technologies.
3. Keep routes, controllers, services, middleware and socket handlers separate.
4. Use reusable React components.
5. Document important architecture decisions briefly.
6. Do not add AI features.

### Most Important Instruction

Do **not** generate the whole application at once. Before implementing each feature, explain:

- What we are building and why
- How the frontend, backend, database and sockets interact
- What database changes are needed
- What API endpoints or socket events are needed

Then build it in small, testable steps, and wait for my confirmation before the next phase.

**Start with Phase 1.**
