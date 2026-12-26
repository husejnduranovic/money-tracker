# Money Tracker

A web app for tracking spending, made for people in Bosnia and Herzegovina. You write, say or photograph what you spent, and AI turns it into expenses.

**Status:** phase 1. You can log in, keep private expenses, share groups through invite links, add expenses by hand and see totals. AI comes in phase 3. See [the plan](docs/plan.md).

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

Open http://localhost:3000. You should see the start page with a login button. To log in, first add the [Google keys](#login-with-google). Press Ctrl+C to stop the apps, and run `npm run db:down` to stop the database. Your data is kept.

`setup:env` creates a `.env` file with a random password for your local database. It never changes an existing one. `db:up` also creates or updates the tables, so run it again after getting new code.

## Login with Google

1. In [Google Cloud](https://console.cloud.google.com/projectcreate), create a project.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), click **Get started** and register the app with the audience **External**. Leave it in testing and add no scopes.
3. Under [Clients](https://console.cloud.google.com/auth/clients), create a client of type **Web application** with this redirect URI: `http://localhost:3000/api/auth/google/callback`
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`. Google shows the secret only once.
5. Restart `npm run dev`.

Always open the app at `localhost`, not `127.0.0.1`, because Google accepts only the exact address.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the web app (port 3000) and the API (port 4000) |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks types |
| `npm test` | Runs all tests. Needs the database running. Uses its own test database, never your data |
| `npm run build` | Builds everything for production |
| `npm run db:up` / `npm run db:down` | Starts the local database and updates its tables / stops it |
| `npm run db:migrate` | For developers: creates a migration after a change to `schema.prisma` |

## If something goes wrong

- **`docker` is not recognized:** start Docker Desktop, then open a new PowerShell window.
- **`EBADENGINE` or "needs Node 24" during install:** run `nvm use 24`, then try again.
- **Port 3000, 4000 or 5432 is busy:** another program is using it. Stop that program first.
- **Google says `redirect_uri_mismatch`:** the address in step 3 above must match exactly. A change can take a few minutes to work.
- **The database refuses the password:** this happens when `.env` was deleted and created again while the old database remained. If you don't need the local data, run `docker compose down -v` (this deletes it), then `npm run db:up`.

## Folders

- `apps/web`: Next.js web app
- `apps/api`: NestJS API and Prisma
- `packages/shared`: data formats and money functions used by both
- `docs`: the plan
