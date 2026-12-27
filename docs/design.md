# Design

The look of Money Tracker: near-black, with a green light that goes from teal over mint to a little warm brown. The public pages, the demo and the previews under `/design` use it now. The real screens after login will use it later; "Using it after login" below says how.

Every colour, font and shared size is in `apps/web/src/theme.css`, inside the class `.design`. If this file and `theme.css` disagree, `theme.css` is right and this file needs a fix.

## Colours

The ten colours everything is made of:

| Name | Value | Used for |
|---|---|---|
| ink | `#0A0F0D` | the page |
| moss | `#0C1E04` | the darkest part of a glow |
| teal | `#1A5D6B` | the cold end of the glow |
| warm | `#5F5430` | the warm end of the glow, only a little |
| olive | `#697D44` | spare, not used yet |
| leaf | `#9ED67E` | the glow |
| forest | `#428558` | bars in charts, the glow |
| pale | `#B3F49F` | the brightest edge, the focus ring, one important number |
| mint | `#6AD89D` | **the accent**: main buttons, selected things, checkmarks |
| sage | `#BFC5A4` | the second line of a heading, borders (at 10 to 25 %) |

In components use the names (`bg-card`, `text-muted-foreground`, `border-sage/15`, `text-mint`), never a colour code. The only exceptions are Google's own mark and the white of its button, the darker end of our symbol, and the file `icon.svg`.

- **Text:** `foreground` for what matters, `muted-foreground` for details. Nothing lighter than that for text someone has to read.
- **Accent:** at most one mint button in view. The Google button is light, because it is the most important one on the public pages.
- **Warm notes** (`note`, `note-line`, `note-text`): "Uskoro", "Nacrt", the demo bar, placeholders, a missing amount. They mean "careful, this isn't finished".
- **Errors** are `destructive`, always with words, never only a colour.
- **Chosen** (`chosen`): something selected, or a message that something worked.

### Categories

One colour per category, the same everywhere:

| Category | Colour | Category | Colour |
|---|---|---|---|
| Hrana | `#6AD89D` | Zdravlje | `#DF8A86` |
| Prijevoz | `#4BB2D3` | Cigarete i duhan | `#7D9C22` |
| Računi | `#E8BB45` | Zabava | `#7A78D8` |
| Kupovina | `#A8447F` | Ostalo | `#98A08C` |
| Piće | `#8F5F2A` | | |

Some pairs look close to a colour-blind person, so a category colour never stands alone: there is always an icon or a name with it (`CategoryIcon`, `Row`, the list beside a ring).

## Text

- One font, Geist, with Bosnian letters. Weights: 400, 500 for headings and buttons, 600 for amounts.
- Page title 44 px on a phone, 72 px on a computer. Section title 36 / 56 px. Tight letter spacing (-0.035em).
- A section title is two short lines: the first bright, the second in sage (`Heading`).
- Running text 17 px, details 15 px, never under 12 px. Lines at most about 60 characters.
- Amounts always with `tabular-nums`. In a large amount the feninga and "KM" are smaller (`BigAmount`).

## Space and shape

- Pages are at most 1200 px wide, with 16 px at the sides on a phone and 32 px from 768 px. Between sections 96 / 144 px.
- Corners: large cards 28 px (`.panel`), pieces of the app 18 px (`.piece`), app cards 16 px, fields 12 px. Buttons are pills on the public pages.
- Everything you can tap is at least 44 px high (`h-control`); the main buttons are 52 px.

## The light

- `.glow-ring`: the large ring of light, sharp inside and soft outside. It is the shape of the rings in the app, seen very close. Once or twice per page: at the top and in the closing card.
- `.glow-corner`: light in one corner of a card. `.ambient`: a quiet light behind a section. `--glow`: behind the top of an app screen.
- They are plain gradients, without blur filters, so they are cheap on phones.
- Text never lies on the bright edge.

## Pieces

| Where | What |
|---|---|
| `components/app` | `CategoryIcon`, `Row`, `SplitBar`, `BigAmount`, `BudgetRing`, `CategoryRing`, `DayBars`, `MonthBars`, `SpendingLine`, `SideNav`, `BottomNav`, and the frames `Window` and `Phone` |
| `components/public` | `Symbol`, `Section`, `Heading`, `Panel`, `Points`, `PillLink`, `Soon`, `Moving`, `Replay` |
| `features/public/pictures.tsx` | the pictures of the app on the public pages, made of the pieces above and invented data |
| `features/demo` | the demo, its invented data and `HomeView` (Početna) |

Icons are from lucide only.

## Rings and charts

- A ring that says **"Ostalo"** colours the part that is **left**, never the part that was spent.
- A ring that says **"Potrošeno"** is split by category, the largest first.
- The amount per day in the budget: (budget − goal − spent before today) ÷ days left, **with today**. `perDay` in `features/demo/data.ts`.
- One scale per chart. Today is mint, other days are forest. The numbers are also written as text.
- Charts have a label for screen readers (`role="img"`).

## Movement

- Parts of a page rise a little when they come into view (`.reveal`), bars grow (`.grow`), the top picture types its sentence once, the strip and the circling icons move slowly and have a pause button.
- All of it is inside `prefers-reduced-motion: no-preference`. When people turn movement off, or in an old browser, everything simply stands in its final state. So content never depends on movement.
- A parent of `.reveal` uses `overflow-clip`, not `overflow-hidden`, otherwise the movement doesn't start.

## Words

- Short, as you'd explain it to a friend, informal "ti". No advertising words.
- Everything that doesn't work yet has the mark "Uskoro" (`Soon`). When a feature is finished, remove the mark and check the sentences beside it.
- No invented numbers of users, results or partners. Amounts inside the pictures are invented, and they add up.
- All of it is in `apps/web/src/text/bs.ts`: `site` for the public pages and the demo, `legal` for Privatnost and Uslovi. In `legal`, `[[...]]` is a gap to fill in.

## Pages

| Address | Page |
|---|---|
| `/` | public home page (people who are logged in see Početna there) |
| `/mogucnosti`, `/kako-radi`, `/kontakt` | public pages |
| `/privatnost`, `/uslovi` | drafts, not checked by a lawyer |
| `/prijava` | login and registration. `/?prijava=...` from the API leads here with the reason |
| `/demo`, `/demo/troskovi`, `/demo/dodaj` | demo: no login, no AI, nothing saved |
| any other address | page not found |
| `/design` | proposal for Početna |
| `/design/naslovna` | the home page with the reviews section, which is hidden on the site |
| `/design/dobrodosli` | proposal for the first screen after the first login |

**Reviews:** when there are real ones, write them into `site.home.reviews` in `bs.ts` in place of the placeholders and use `<PublicHome reviews />` on the site.

**Drafts:** when a lawyer has approved Privatnost and Uslovi, remove the mark "Nacrt" and change `site.login.agree`, which now says they are drafts, back to "Nastavkom prihvataš Uslove".

## Using it after login

Not done yet, and only after the look is approved.

1. Put the class `design` on `<body>` instead of on single pages. Dialogs open directly in `<body>`, so with the class lower down they would stay light.
2. Use `AppShell` as the frame: `SideNav` from 1024 px, `BottomNav` below that.
3. Replace the lists with `Row` and the chart on Troškovi with `CategoryRing` or `SplitBar`.
4. On Početna use `HomeView` with real data. Until the budget exists, show the ring "Potrošeno" (`budget="no"`).
5. Editing opens in place of the row, as in the demo. Keep the confirmation before deleting: the demo can put an expense back, the real app can't.
6. Look at every screen at 360, 390, 768 and 1440 px, with the keyboard, and with reduced motion.
