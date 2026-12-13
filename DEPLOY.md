# EMPIRE v24 — hosted, with accounts and saved games

Live on Render (free plan). Settings that matter:

| Env var | What it does |
|---|---|
| `DATABASE_URL` | Postgres connection string (Neon free tier). Required so accounts and games survive restarts. |
| `ADMIN_EMAIL` | Only this email can do first-time setup (the first admin account). |

## How it works
- First visit with an empty database: sign up with ADMIN_EMAIL to create the admin account.
- Admin adds team members (Team tab) with a temporary password; they choose their own on first sign-in.
- Admin creates games (New game tab): pick players, pace, rounds.
- Every move is saved immediately. Games run on a real clock: each player's turn auto-ends after the pace's turn time, and shared phases continue when everyone taps "I'm ready" or the phase time runs out.
- Paces: Fast test (1 h turns), Standard (24 h turns / 12 h phases, about a week per game year), Relaxed (48/24), Slow (72/36).
- Render free sleeps after 15 min idle; deadlines catch up on the next visit.

## Rebuild after editing the game
Edit `empire.html`, `src/glue4.js` or `src/overlay4.js`, then `npm run build` and push.
