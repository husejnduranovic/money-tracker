# Hosting

Prepared on 27 December 2026. **Nothing is created or bought yet.** Everything here was read that day in the companies' own documents. Check the prices once more on the screen before paying.

What has to run: the web app, the API and one PostgreSQL database. All three stay awake, and all three are in the EU.

## Comparison

| | Render | Railway, Hobby |
|---|---|---|
| **Price a month** | **About $20, always the same:** web $7, API $7, database $6, plus $0.30 for each GB the database stores | **About $5 to $10, depends on use:** $5, which includes $5 of use. Then $10 for each GB of memory, $20 for each processor, $0.15 for each GB stored, $0.05 for each GB sent |
| **Automatic backups** | On from the first minute, nothing to turn on. The database can go back to any moment of the **last 3 days** | **Off until you turn them on.** Then daily (kept 6 days), weekly (27 days) and monthly (89 days). Going back to any moment of about 4 weeks can be turned on too, and costs its storage |
| **Where** | Frankfurt, Germany | Amsterdam, Netherlands. The documents don't say if Hobby may choose it |
| **Setup** | Medium. One file in the repo describes everything: the region, both programs, the database and its updates. The owner clicks once and types the secrets | Medium. Each part is made and connected by hand, then the region and the backups are set by hand |
| **When it costs more than expected** | Prices are fixed. Only traffic above 5 GB a month costs more, $0.15 for each GB | A limit can be set, at least $10. When it is reached, the app goes offline |
| **Memory** | 512 MB for each program, 256 MB for the database | As much as is used |

On this computer, almost without use, the web app needs about 120 MB, the API 130 MB and the database 70 MB. That fits into Render's smallest sizes. The price for Railway is an estimate from these numbers.

Neither company says on these pages if tax is added.

## Recommendation: Render

It costs about $10 a month more. For that, the backups run from the start and can't be forgotten, the price is known, and the region stands in a file that we can check. With other people's money data that is worth more than $10. Railway is the choice if the price matters most. Then the first thing to do is turn on the backups.

Three days are short. So one more encrypted copy every night with a different company is still planned (`docs/plan.md`, step 2), and needs its own OK.

## What Claude does first, after the OK for step 2

1. **A list of allowed emails.** Without it anybody with the address could log in. Google doesn't stop them, see below.
2. The file for Render (`render.yaml`): Frankfurt, both programs, the database, and updating the database before every new version.
3. The settings that differ on a server: where the API listens, and which address of a visitor it may trust (`trust proxy`).
4. Installing the app on the phone (PWA), and one tested restore of a backup.

## What the owner does

**Render**

1. Open render.com and register with your GitHub account. Choose the free workspace **Hobby**. The programs and the database are paid, the workspace isn't.
2. Under **Billing** add your card.
3. When Render asks for access to GitHub, choose **Only select repositories** and only `money-tracker`.
4. Tell Claude. When `render.yaml` is in `main`: **New**, then **Blueprint**, then `money-tracker`. Check that it says Frankfurt and about $20 a month.
5. Render asks for the secrets. Copy them in there yourself, never into the chat:

| Name | Value |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from Google, step 8 |
| `ANTHROPIC_API_KEY` | a new key only for the server, from platform.claude.com, so that it can be turned off alone |
| `OWNER_EMAIL` | your Google address |
| the allowed emails | your address, later the testers. Claude says the exact name |
| `APP_URL` | the address of the web app, such as `https://money-tracker-abcd.onrender.com`, without a slash at the end |

6. Click **Apply**. The first start takes a few minutes. Copy the address of the web app. If it isn't the one in `APP_URL`, correct it there.

**Google login for the new address**

7. Open console.cloud.google.com, choose the project of Money Tracker, then **Google Auth Platform**, then **Clients**.
8. **Create client**, type **Web application**, name "Money Tracker online". The local one stays as it is. Google shows the secret only once.
9. Under **Authorized redirect URIs** add exactly this, with your address: `https://money-tracker-abcd.onrender.com/api/auth/google/callback`. It must match letter for letter, with `https` and without a slash at the end. **Authorized JavaScript origins** stays empty.
10. Under **Audience** leave **External** and **Testing**. We ask only for the name, email and profile, and for such apps Google lets in everyone, also people who aren't on the list of test users. That is why the app needs its own list.
11. Save. It can take from 5 minutes to a few hours until it works.

**Check**

12. Open the address on your phone, not on your Wi-Fi, and log in.
13. Ask someone who isn't on the list to try. They must be refused.
14. Tell Claude, who then tests a restore of the backup with you.

An own web address isn't needed for this. Two are included at Render, but the name itself costs extra, once a year. Before the public launch it is needed: Google shows the name and the logo of the app only after checking an address that we own.

## Sources

- Render: [prices](https://render.com/pricing), [backups](https://render.com/docs/postgresql-backups), [regions](https://render.com/docs/regions), [blueprints](https://render.com/docs/blueprint-spec), [new database](https://render.com/docs/postgresql-creating-connecting)
- Railway: [plans](https://docs.railway.com/reference/pricing/plans), [backups](https://docs.railway.com/volumes/backups), [what it manages](https://docs.railway.com/databases), [regions](https://docs.railway.com/deployments/regions), [limits](https://docs.railway.com/pricing/cost-control)
- Google: [clients](https://support.google.com/cloud/answer/15549257), [audience](https://support.google.com/cloud/answer/15549945), [branding](https://support.google.com/cloud/answer/15549049)
