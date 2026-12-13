# EMPIRE — DFP Business Challenge: putting it online

The whole point of hosting this is simple: **everyone taps one link on their own
phone and plays the same game together — from any office, any network, no setup.**
No app store, no install, no "same WiFi" requirement.

The game server is a single file (`empire-server.js`) with **zero dependencies**,
so hosting it is quick and basically free.

---

## Easiest path — Render (free, ~5 minutes)

1. Put these files in a GitHub repo (or a folder Render can read):
   `empire-server.js`, `package.json`, `render.yaml`.
2. Go to https://render.com, sign in, and click **New + → Blueprint**.
3. Point it at the repo. Render reads `render.yaml` and does the rest.
4. In a minute or two you get a public address like
   `https://empire-dfp.onrender.com`.
5. Share that link with the managers. First person to open it and enter a name
   is the **host**; everyone else taps the same link, taps **Join**, and types
   their name. Host taps **Start** when everyone's in.

> Free Render services "sleep" after inactivity, so the very first open after a
> quiet spell takes ~30 seconds to wake up. For a scheduled session that's a
> non-issue — open it a minute before you start.

---

## Alternative — any container host (Railway, Fly.io, Cloud Run, a VPS)

A `Dockerfile` is included. For example, on a plain server with Docker:

```
docker build -t empire-dfp .
docker run -p 80:8080 empire-dfp
```

Then share that machine's address. These paid hosts don't sleep, so there's no
cold-start delay — worth it if you'll run sessions often.

---

## Quick local game (one office, same WiFi)

On any computer with Node 18+ installed:

```
node empire-server.js
```

It prints a `http://<your-computer-ip>:8080` address. Anyone on the **same WiFi**
opens that on their phone and joins. (For people on other networks, use the
Render path above instead — that's what it's for.)

---

## Running it as a team / training session

- **2–10 players.** Works great for a branch-managers' challenge.
- Everyone enters their **age** at join — it sets a realistic starting position
  and the game "locks in" each player's score at 75, so younger managers have
  more years to build. Leave it blank for a flat run.
- Pick **By year** or **By month** rounds, and a length, before starting.
- There's a built-in **tutorial** on the home screen, and a **real-life finances**
  mode where a player can enter their actual assets, debts, job and income and
  watch them play out — a genuinely useful teaching tool for the team.
- The game is bilingual (English / French) — toggle on the home screen.

## Notes
- State lives in the host server's memory. If the host process restarts
  mid-game, the game resets — fine for a single sitting, not meant to be paused
  for days.
- The server reads `PORT` from the environment automatically, which is why the
  hosts above "just work."
