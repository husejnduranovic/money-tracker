# Money Tracker

A web app for tracking spending, made for people in Bosnia and Herzegovina. You write, say or photograph what you spent, and AI turns it into expenses.

**Status:** phase 3. You can log in, keep private expenses, share groups through invite links, and see totals. You can add expenses by hand or by writing a sentence, such as "kafa 3 KM, gorivo 60". See [the plan](docs/plan.md) and [how the AI works](docs/how-the-ai-works.md).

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
5. Write your Google address in `ALLOWED_EMAILS` in `.env`. If the line isn't there, add it: `ALLOWED_EMAILS=ime@gmail.com`. More addresses are separated by commas. **When it is empty or missing, nobody can log in**, and people who are logged in are out at the next click.
6. Restart `npm run dev`.

Always open the app at `localhost`, not `127.0.0.1`, because Google accepts only the exact address.

## Trying it with invented expenses

```powershell
npm run dev:mock
```

This starts the same app at http://localhost:3000, with a database of its own called `money_tracker_mock`. Log in with your normal Google account. The first login gives you invented expenses from July 2026 until today (at most until the end of December 2026) and one group. The public demo at `/demo` uses the same expenses, always as on 27.12.2026.

- Stop `npm run dev` first, because both use the same ports. After switching, log in again.
- What you change stays until you run `npm run mock:reset`. That deletes only the invented database.
- "Pretvori u troškove" and, once a week, opening Uštedi ("Naš savjet") call the real Claude here too, and cost money. The limits count for each database apart, so what you spend here is not part of the monthly limit of your normal one.
- It can't reach your normal database or one on the internet: the address is written into the script, and the API refuses any other.

## Writing expenses as a sentence

This uses Claude and costs a small amount per sentence. Without a key everything else still works.

1. In the [Claude Console](https://platform.claude.com/), create an API key and add credit.
2. Put it in `ANTHROPIC_API_KEY` in `.env`. If the line isn't there, add it.
3. Restart `npm run dev`.

These lines in `.env` are optional:

| Name | Without it | What it does |
|---|---|---|
| `AI_TEXT_MODEL` | `claude-haiku-5-5` | The model. Its price must be in `apps/api/src/ai/models.ts` |
| `AI_TEXT_EFFORT` | `low` | How much the model thinks: `low`, `medium` or `high` |
| `AI_ADVICE_MODEL` | `claude-sonnet-5-6` | The model behind "Naš savjet" on Uštedi. At most one text a week for each space |
| `AI_MAX_TEXT_LENGTH` | `1000` | The longest text, in characters |
| `AI_DAILY_TEXT_LIMIT` | `50` | Calls per user per day |
| `AI_DAILY_ADVICE_LIMIT` | `4` | Calls for "Naš savjet" per user per day |
| `AI_MONTHLY_LIMIT_USD` | `5` | Whole dollars per month for the whole app. After that AI is off until the next month |
| `OWNER_EMAIL` | nobody | The Google address of the owner, who gets the button **Pogrešno pročitano** |

**Marking wrongly read sentences:** the owner taps **Pogrešno pročitano** after saving a corrected sentence, or when nothing was found. The sentence stays only in that browser. On Profil, **Preuzmi datoteku** gives a file. Put it in `apps/api/evals/private`, which git ignores, and `npm run eval:cost` shows which sentences need a look first. They only check the AI: never change the prompt because of them.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the web app (port 3000) and the API (port 4000) |
| `npm run dev:mock` | The same with invented expenses, in a database of its own |
| `npm run mock:reset` | Deletes the invented database, so that the next start makes a new one |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks types |
| `npm test` | Runs all tests. Needs the database running. Uses its own test database, never your data |
| `npm run build` | Builds everything for production |
| `npm run eval:cost` | Shows what a run of the AI tests costs, without calling anything |
| `npm run eval` | Tests the AI on sentences with known answers. Calls the real API and **costs money** |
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
- `docs`: the plan and how the AI works
