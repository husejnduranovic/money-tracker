# Ideas

Things that came up while working and are **not** in the app. Nothing here is approved. The plan is `docs/plan.md`.

## Small

- **Which subscriptions I use, remembered.** "Da, ostavi" and "Prihvatam" are kept only in this browser. Kept in the database they would also be there on the phone. Needs a new table, so an OK for the schema.
- **Did it work?** A month after "Prihvatam" the app could say: "Kafa: sa 9 na 6 puta sedmično. To je 31 KM manje." Needs the same table.
- **"Naš savjet" remembers the last one**, so that it doesn't say the same two weeks in a row.
- **Mark a bill as a bill by yourself.** Today our code decides by the category and by words such as "kirija" and "kredit". A bill written in an unusual way counts as everyday spending.
- **A day that is known to be expensive** (a birthday, a trip) could be left out of "obično" with one tap.
- **More people on the list of allowed emails without a new start of the app**, from Profil, only for the owner. Useful from about ten testers on.
- **Rounder targets.** "Smanji na 1.000 KM mjesečno" reads better than "1.000,40 KM". The steps are 10 KM down from what was really spent, so the target is rarely round.

## Online

- A second, encrypted copy of the database every night with another company. Already planned, a new service, needs an OK.
- A message to the owner when the app doesn't answer, when a backup fails, or when AI has used most of its monthly limit.
- Smaller images: the web app could be built as "standalone", for a faster start of a new version.

## Known and open

- `npm audit` (28 December 2026) names 4 serious problems, all inside `prisma` 7.10.1 (`effect` and `mysql2`). The app uses PostgreSQL, so as far as we saw that code never runs. The offered fix is Prisma 8, and an upgrade needs an OK. Worth deciding before the public launch.
- **"Naš savjet" refuses some good sentences**, such as "Napravi spisak prije kupovine" in the advice about food when Kupovina is a suggestion too, or "Time se približavaš cilju". It then asks once more or shows our own text, never a wrong amount. If our own text shows up often in the first week, look for other names only in sentences with an amount, and allow "približavaš se cilju".
- **"Naš savjet" can still name a second thing that isn't on the list**, such as "Na kafu i pušenje". Asking that every text names its own suggestion would stop most of it. A list of words never catches everything.
