# Money Tracker

A web app for tracking spending, made for people in Bosnia and Herzegovina. You write, say or photograph what you spent, and AI turns it into expenses.

**Status:** phase 0, the foundation. There is nothing to use yet, only a page showing that all parts are connected. See [the plan](docs/plan.md).

## Start it on Windows

You need [Git](https://git-scm.com), [Docker Desktop](https://www.docker.com/products/docker-desktop/) (started) and Node 24. With [nvm for Windows](https://github.com/coreybutler/nvm-windows), get Node 24 with `nvm install 24` and `nvm use 24`.

In PowerShell:

```powershell
git clone https://github.com/husejnduranovic/money-tracker.git
cd money-tracker
npm install
npm run setup:env
npm run db:up
npm run dev
```

Open http://localhost:3000. Both lines should say "Radi". Press Ctrl+C to stop the apps, and run `npm run db:down` to stop the database. Your data is kept.

`setup:env` creates a `.env` file with a random password for your local database. It never changes an existing one.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the web app (port 3000) and the API (port 4000) |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks types |
| `npm test` | Runs all tests. Needs the database running |
| `npm run build` | Builds everything for production |
| `npm run db:up` / `npm run db:down` | Starts / stops the local database |

## If something goes wrong

- **`docker` is not recognized:** start Docker Desktop, then open a new PowerShell window.
- **`EBADENGINE` or "needs Node 24" during install:** run `nvm use 24`, then try again.
- **Port 3000, 4000 or 5432 is busy:** another program is using it. Stop that program first.
- **The database refuses the password:** this happens when `.env` was deleted and created again while the old database remained. If you don't need the local data, run `docker compose down -v` (this deletes it), then `npm run db:up`.

## Folders

- `apps/web`: Next.js web app
- `apps/api`: NestJS API and Prisma
- `packages/shared`: data formats and money functions used by both
- `docs`: the plan
