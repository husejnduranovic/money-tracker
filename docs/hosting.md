# Hosting on Railway

Written on 28 December 2026. **Nothing is created or bought yet.** Prices and rules were read that day in Railway's and Google's own documents. Look at the prices once more on the screen before paying.

## Short answers

| Question | Answer |
|---|---|
| Which plan | **Hobby** |
| Expected price | **About $5 to $7 a month.** The plan costs $5 and includes $5 of use. The whole app needs about 0.27 GB of memory without visitors (measured on 28 December), which is about $3 of use. Processor, storage and traffic are cents with a few people. Railway doesn't say on its pages if tax is added |
| Automatic backups included | **Yes, but they are OFF until you turn them on** (part D). Daily ones are kept 6 days, weekly 27 days, monthly 89 days. They are paid like storage, $0.15 for each GB a month, so a few cents |
| Limit for spending | Yes. The smallest hard limit is **$10**. When it is reached, the whole app goes offline until the next month or a higher limit |
| Where the data is | Amsterdam. The documents don't say if Hobby may choose it. **If you can't choose EU West (Amsterdam), stop and tell Claude** |

Use costs $10 for each GB of memory, $20 for each processor, $0.15 for each GB stored and $0.05 for each GB sent, all per month.

## What is ready in the repo

- `apps/api/Dockerfile` and `apps/web/Dockerfile`: how Railway builds the two programs. Both were built and started on this computer, together with an empty database.
- `.dockerignore`: only named files get into them. Private files, tests and the program for invented data don't.
- **The list of allowed emails**, `ALLOWED_EMAILS`. It is checked at login and again on every request. Empty or missing means nobody gets in. Google lets in everybody with an account, so this list is the door.
- The API **refuses to start** on Railway when the database isn't on its private address, the region isn't Amsterdam, the address of the app isn't `https`, or the database is one for invented data. `npm run dev:mock` refuses to run there at all.
- Only the web app gets an address on the internet. The API and the database are reached only inside Railway.

Railway's old settings file (`railway.toml`) can't be used by new projects. The new one needs an extra program and its documents don't say how to choose the region of the database, so the settings below are clicked by hand.

## What you click, in order

You type every secret yourself. Never send one in the chat.

**A. Account and limit**

1. Merge `design-v2` into `main` first. Railway builds from `main`.
2. Open railway.com and log in with GitHub. Choose the plan **Hobby** and add your card.
3. Open railway.com/workspace/usage, click **Set Usage Limits**. Email alert: **$7**. Hard limit: **$10**.

**B. Project and database**

4. **New Project**, then **Empty Project**. Name it `money-tracker`.
5. **Create** (or **+ New**), then **Database**, then **PostgreSQL**. Leave its name `Postgres`.
6. Click it, then **Settings**, and find the region. Choose **EU West (Amsterdam)**. Do this now, while it is empty.
7. In **Settings**, **Networking**: there must be **no** public access. That is how it starts, so don't add it.

**C. The two programs**

8. **Create**, **Empty Service**. Name it exactly `api`. Under **Settings** set:

| Setting | Value |
|---|---|
| Region | EU West (Amsterdam) |
| Pre-deploy command | `npm run db:deploy` |
| Healthcheck path | `/api/health` |
| Public networking | nothing, never generate a domain here |

9. **Create**, **Empty Service**. Name it exactly `web`. Under **Settings** set:

| Setting | Value |
|---|---|
| Region | EU West (Amsterdam) |
| Healthcheck path | `/api/health` |
| Networking, **Generate Domain** | port `3000`. Copy the address, such as `https://web-production-abcd.up.railway.app` |

10. In `web`, tab **Variables**:

| Name | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `apps/web/Dockerfile` |
| `PORT` | `3000` |
| `API_URL` | `http://api.railway.internal:4000` |

11. Now Google. Open console.cloud.google.com, choose the project of Money Tracker, **Google Auth Platform**, **Clients**, **Create client**. Type **Web application**, name `Money Tracker online`. The local one stays as it is.
12. Under **Authorized redirect URIs** add your address from step 9 with `/api/auth/google/callback` at the end, such as `https://web-production-abcd.up.railway.app/api/auth/google/callback`. It must match letter for letter. **Authorized JavaScript origins** stays empty. Click **Create**. Google shows the secret only once, so keep the window open.
13. Under **Audience** leave **External** and **Testing**.
14. Open platform.claude.com and make a **new API key** only for the server, named `money-tracker-online`. So it can be turned off alone.
15. Back in Railway, in `api`, tab **Variables**:

| Name | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile` |
| `PORT` | `4000` |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (exactly like this, Railway fills it in) |
| `APP_URL` | your address from step 9, without a slash at the end |
| `ALLOWED_EMAILS` | your Google address. More people later, separated by commas |
| `OWNER_EMAIL` | your Google address |
| `GOOGLE_CLIENT_ID` | from step 12 |
| `GOOGLE_CLIENT_SECRET` | from step 12, a secret |
| `ANTHROPIC_API_KEY` | from step 14, a secret |

16. For the two secrets click the three dots beside them, then **Seal**. Then nobody can read them again, also not you.
17. In `api`: **Settings**, **Source**, **Connect Repo**. Give Railway access to **only** the repository `money-tracker`, choose it and the branch `main`. When `api` is green, do the same in `web`.
18. If something is red, open its logs. A wrong setting is named there in one sentence, without its value.

**D. Backups. Don't skip this: they are off until you do it**

19. Click `Postgres`, tab **Backups**. Turn on **Daily**, **Weekly** and **Monthly**.
20. Click the button for a new backup once, so there is one right away.

**E. Check**

21. Open the address on your phone, without Wi-Fi, and log in. It can take from 5 minutes to a few hours until Google accepts a new address.
22. Ask someone who isn't on the list to try. They must see "Ovaj Google račun nema pristup" and nothing else.
23. Add three expenses. Then do the test below.

## One test of a backup

A backup that was never restored isn't a backup yet. This test doesn't touch the real database.

1. In `Postgres`, tab **Data**, open the table `Expense`. Write down how many expenses there are, and the last three.
2. Tab **Backups**: make a new one by hand and wait until it is in the list.
3. Add one more expense in the app, named `Proba`, so that you can see a difference.
4. Beside the backup click the three dots, then **Restore into new service**, and then **Deploy**. Railway makes a second database beside the first. The app still uses the first one.
5. Open the **new** database, tab **Data**, table `Expense`. It must have the same expenses as in step 1, and no `Proba`. In this tab rows can also be changed, so only look.
6. Look at two or three rows. Names, amounts and dates must be right. Amounts are stored in feninga, so 3 KM is `300`.
7. Open **Settings** of the **new** database and check that it has no public access. Then delete the **new** one. Read its name twice before confirming.
8. Tell Claude the date and the two numbers. They go into this file.

**If the real database is ever lost:** `Postgres`, tab **Backups**, **Restore** beside the last good one, read **Details**, then **Deploy**. Everything written after that backup is lost, so at most one day.

**Never delete the volume of the database.** That deletes all of its backups too.

## Later

- **To add or remove a person:** `api`, **Variables**, `ALLOWED_EMAILS`, then **Deploy**. Who is removed is out at the next click. Their data stays until they or you delete it. An invite link to a group doesn't put anybody on the list.
- **Not solved yet:** if the Railway account itself is lost, its backups are lost with it. One encrypted copy every night with another company is planned (`docs/plan.md`) and needs its own OK, because it is a new service.
- An own web address isn't needed now. Before the public launch it is: Google shows the name and logo of the app only for an address that we own.

## Why not Render

It was compared on 27 December. Render costs about $20 a month and its backups are on from the start, but go back only 3 days. Railway costs about a third, and its backups go back further once they are on.

## Sources

- Railway: [plans](https://docs.railway.com/reference/pricing/plans), [backups](https://docs.railway.com/volumes/backups), [limits](https://docs.railway.com/pricing/cost-control), [regions](https://docs.railway.com/deployments/regions), [Dockerfiles](https://docs.railway.com/builds/dockerfiles), [health checks](https://docs.railway.com/deployments/healthchecks), [private network](https://docs.railway.com/networking/private-networking/how-it-works), [variables](https://docs.railway.com/variables/reference), [PostgreSQL](https://docs.railway.com/databases/postgresql), [the old settings file](https://docs.railway.com/config-as-code), [the new one](https://docs.railway.com/infrastructure-as-code/reference)
- The visitor's address in `X-Real-IP`: [Railway's list of headers](https://docs.railway.com/networking/public-networking/specs-and-limits). That a made-up one is replaced is written only by their staff on the forum, so we test it after the first start
- Google: [clients](https://support.google.com/cloud/answer/15549257), [audience](https://support.google.com/cloud/answer/15549945), [branding](https://support.google.com/cloud/answer/15549049)
