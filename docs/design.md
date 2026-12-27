# Design

The look of Money Tracker: near-black, with a green light that goes from teal over mint to a little warm brown. In the app, soft pastel cards with dark text and big numbers lie on that dark background. The public pages, the demo and the real app use the same style.

Every colour, font and shared size is in `apps/web/src/theme.css`. There is one dark theme for everything, no light one. If this file and `theme.css` disagree, `theme.css` is right and this file needs a fix.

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

And four pastels, mixed from those colours, for the cards of the app:

| Name | Value | Made from | Used for |
|---|---|---|---|
| `pastel-mint` | `#BDEBCF` | mint | the result of a sentence, the first space, Najveća kategorija, the month on Troškovi, Profil |
| `pastel-teal` | `#BFE0E5` | teal | the second space, Danas |
| `pastel-sand` | `#EBE1C4` | warm | the third space, Ova sedmica |
| `pastel-green` | `#D8EFC0` | pale, leaf | the fourth space, "Sačuvano", Ovaj mjesec |

In components use the names (`bg-card`, `text-muted-foreground`, `border-sage/15`, `text-mint`), never a colour code. The only exceptions are Google's own mark and the white of its button, the darker end of our symbol, and the file `icon.svg`.

- **Text:** `foreground` for what matters, `muted-foreground` for details. Nothing lighter than that for text someone has to read.
- **Accent:** at most one mint button in view. The Google button is light, because it is the most important one on the public pages.
- **Warm notes** (`note`, `note-line`, `note-text`): "Uskoro", "Nacrt", the demo bar, placeholders, a missing amount. They mean "careful, this isn't finished".
- **Errors** are `destructive`, always with words, never only a colour.
- **Chosen** (`chosen`): something selected, or a message that something worked.

### Pastel cards

- The class `.pastel` together with a colour, for example `pastel bg-pastel-mint`. It turns text, fields, buttons, notes and errors inside it dark, so normal components work there without changes. The main button on a pastel card is ink, not mint.
- They are for the few most important things on a screen: the spaces, the four numbers, the result, the message after saving. Lists stay on dark `bg-card`. If everything is pastel, nothing stands out.
- Light falls on them from the top left, the edge on top is bright, and the shadow has their own colour. They lie straight, never tilted.
- Icons on them stand in an ink circle (`CategoryIcon tone="ink"`).
- The colours have no meaning of their own. A space keeps its colour, whichever card is in front.

### Categories

One colour per category, the same everywhere:

| Category | Colour | Category | Colour |
|---|---|---|---|
| Hrana | `#6AD89D` | Zdravlje | `#DF8A86` |
| Prijevoz | `#4BB2D3` | Cigarete i duhan | `#7D9C22` |
| Računi | `#E8BB45` | Zabava | `#7A78D8` |
| Kupovina | `#A8447F` | Ostalo | `#98A08C` |
| Kafa i piće | `#8F5F2A` | | |

Some pairs look close to a colour-blind person, so a category colour never stands alone: there is always an icon or a name with it (`CategoryIcon`, `Row`, the list beside a ring).

## Text

- One font, Red Hat Display, for everything. The file is in `apps/web/src/fonts` with its licence, so nothing is loaded from Google. Urbanist was tried first: its digits aren't equally wide, so amounts didn't line up, and the version from Google has no đ.
- It is drawn lighter than most fonts, so `theme.css` makes every weight a little stronger. Use the usual names: `font-bold` for page titles, section titles and big numbers, `font-semibold` for small headings and buttons, `font-medium` for amounts in lists.
- Sizes are in rem, never in px, so text grows with the browser's setting. Check with text at 200 %.
- Page title 44 px on a phone, 72 px on a computer. Section title 36 / 56 px. Tight letter spacing (-0.035em).
- A section title is two short lines: the first bright, the second in sage (`Heading`).
- Running text 17 px, details 15 px, never under 12 px. Lines at most about 60 characters.
- Amounts always with `tabular-nums`. In a large amount the feninga and "KM" are smaller (`BigAmount`). With `fit`, a very long amount gets smaller instead of being cut off. Every other amount uses `Km`, which may break after a dot but is never cut off.
- Dates always look like 27.12.2026., whatever language the browser uses. Close ones are "Danas" and "Jučer" (`dayLabel`); in the preview the date stands beside them, because the day must be checked there (`dayWithDate`). A date is typed into `DateField` or chosen in our own `Calendar`, never in the browser's own date field.

## Space and shape

- Pages are at most 1200 px wide, with 16 px at the sides on a phone and 32 px from 768 px. Between sections 64 / 144 px.
- Corners: large cards 28 px (`.panel`), pastel cards and the large field 28 px, tiles 24 px, rows inside a pastel card 20 px, pieces in pictures 18 px (`.piece`), fields 12 px. Buttons are pills on the public pages.
- The focused button is never behind the bar at the bottom (`.bottom-bar` with `scroll-padding` in `theme.css`).
- Everything you can tap is at least 44 px high (`h-control`); the main buttons are 52 to 56 px. A `Chip` looks smaller, but its touch area is 44 px.

## Depth

Light falls from the top left. There are three levels: the page, a card, and what is raised above the card. Each is clearly lighter than the one behind it, with a bright thin edge on top and a wide, soft shadow. Menus and questions lie above all three.

| Class | For |
|---|---|
| `.page-light` | the page of an app screen: teal and green light from the top, fading into near-black. It stays in its place while the page scrolls |
| `layer` | a dark card |
| `raised`, with `--raise` | a second button or a chip |
| `main-button` | the one mint button |
| `sunken`, `.well` | fields, tracks and the large text field: darker, with the shadow inside |
| `.pastel` | light from the top left, a bright edge on top, and a shadow in the card's own colour (`--tone`) |
| `.in-stack` | a card in a stack: casts a shadow on the ones behind it, and those are darker (`data-back`) |
| `.bar` | the bar at the bottom of a phone. It floats, and the plus rises out of it |
| `floating`, `.sheet` | questions, menus, the calendar |
| `press`, `press-card` | a button or a card gives in a little under the finger. Off with reduced motion |

- While a panel, a menu or a question is open, the page gets darker and moves back a little (`.stage`, `StepBack`).
- The only blur is in `.bar`, on a small area, so scrolling stays smooth on a phone.
- Nothing is tilted. Text never lies on a strong light, and amounts keep full contrast.
- What can't be undone (deleting a group or the account) is `LastSection`: at the very end, apart from the rest, only an outline.

## Dropdowns and calendar

- `Picker` replaces every browser dropdown. Never use `<select>`. On a phone it is a panel from the bottom with rows of at least 56 px, on a computer a small menu under the field. Options have an icon where one helps, and a tick on the chosen one. With `chip` it is a small pill, as beside the title of Početna.
- Ready options: `categoryOptions` and `spaceOptions`.
- `Calendar` is in Bosnian and starts on Monday. Days in the future are off. "Danas" and "Jučer" are one tap.
- Keyboard: arrows, Enter, Escape and the first letters in a list; in the calendar also Home, End, Page Up and Page Down. After closing, the focus is back on the field.

## Public pages on a phone

A phone shows every section of the home page, but fewer cards and less text: one or two cards per section, no lists of points, no computer windows behind the phone. On Mogućnosti small features and the ones that come later are a title and a sentence, without a picture. The hidden parts carry `max-md:hidden`. When adding a card, decide if the phone needs it too.

## The light

- `.glow-ring`: the large ring of light, sharp inside and soft outside. It is the shape of the rings in the app, seen very close. Once or twice per page: at the top and in the closing card.
- `.glow-corner`: light in one corner of a card. `.ambient`: a quiet light behind a section. `--glow`: behind the top of a public page.
- They are plain gradients, without blur filters, so they are cheap on phones.
- Text never lies on the bright edge.

## Pieces

| Where | What |
|---|---|
| `components/app` | `AppFrame` and `ScreenHeader` (the frame of every app screen), `Composer` and `Chip` (the large text field), `SectionCard` and `LastSection` (the parts of a screen), `Avatar`, `SpaceCards`, `Tiles`, `CategoryBars`, `BigAmount`, `CategoryIcon`, `CategoryRing`, `BudgetRing`, `Row`, `SplitBar`, `DayBars`, `MonthBars`, and the frames for pictures `Window` and `Phone` |
| `components/public` | `Symbol`, `Section`, `Heading`, `Panel`, `Points`, `PillLink`, `Soon`, `Moving`, `Replay` |
| `features/expenses` | `ResultCard` (the expenses from a sentence), `SavedCard` (the message after saving), `ExpenseRow`, `MonthCard`, `SearchField` and `CategoryFilter` (the top of Troškovi) |
| `features/home` | `HomeView` and `HomeSection`: the layout of Početna |
| `features/public/pictures.tsx` | the pictures of the app on the public pages, made of the pieces above and invented data |
| `features/demo` | the demo and its invented data |

The real app, the demo and the pictures use the same pieces. So when a screen changes, the demo and most pictures change with it. `ComposerPicture` and `ResultPicture` are copies for pictures: after changing `Composer` or `ResultCard`, look at them too.

Icons are from lucide only.

## Dodaj trošak

- One column, 560 px wide. The large field comes first and is the only thing that matters: slightly sunken (`.well`), 20 px text, an example that types itself while the field is empty, small chips, and a round button to send. Ctrl+Enter also sends. We made it ourselves: the component that gave the idea has no clear licence.
- The result is one mint card: the total as a big number, then one row per expense with icon, name, category, day and amount. The whole row opens its fields.
- An amount that is missing makes its row yellow, with an icon, words and a field right there. The total says that something is missing.
- One main button, "Sačuvaj". Then a green card: the tick draws itself and the total of the month counts up, in about one second. No confetti.
- No sparkle icon and no word "AI" on the button. The app shows what it understood, not that it is clever.

## Početna

- On top the spaces as stacked cards. The next two look out from behind with their name and total. Swipe or tap to change. The list beside the title does the same: for the keyboard, for screen readers and for more than three spaces.
- Then the field, the four tiles, the latest five expenses and spending by category (the five largest, the rest in one line).
- On a phone one column. From about 670 px two columns, from about 1020 px the field and the tiles stand to the right of the cards. The layout looks at its own width (`@container`), so it also works in pictures.
- Only real data. The budget and the savings goal come here when they work.
- A new user sees the card with 0,00 KM, the field, three examples to tap and one sentence. While loading, the shapes are already in their place. An error stands where the data would be, with "Pokušaj ponovo", and the field still works.

## Troškovi

- The month with arrows, its total and the ring stand on one mint card. On a computer it is on the right with all the categories, and both stay in view.
- Then search and the categories of that month as chips, with their amounts on a phone. Search looks at the names in the whole month and doesn't care about č, ć, š, ž or đ. A chosen category stays in the row when another month doesn't have it.
- One card per day, with "Danas", "Jučer" or the date and the total of the day above it. With a filter or a search it is the total of what is shown.
- The whole row opens its fields, in its place. Deleting is inside, and always asks first. A row that isn't yours has no pencil.

## Grupe, Profil and an invite

- **Grupe:** one pastel card per group, in the colour it has on Početna: the name, the total of this month, and the members. The whole card opens the group. A new group is made below.
- **One group:** members, invites and the name are cards. Leaving and deleting come last.
- **Profil:** who is logged in and "Odjavi se" on the mint card, then the export. Deleting the account comes last.
- **Invite:** one pastel card: who invites you, the name of the group in large letters, what the others will see, and one main button.

## Rings and charts

- The track is sunken and darker than the card. The coloured parts lie raised above it, with a soft light at the end of the largest one.
- A ring that says **"Ostalo"** colours the part that is **left**, never the part that was spent.
- A ring that says **"Potrošeno"** is split by category, the largest first.
- The amount per day in the budget: (budget − goal − spent before today) ÷ days left, **with today**. `perDay` in `features/demo/data.ts`.
- One scale per chart. Today is mint, other days are forest. The numbers are also written as text.
- Charts have a label for screen readers (`role="img"`).

## Movement

- Parts of a page rise a little when they come into view (`.reveal`), bars rise (`.bars-rise`), the top picture types its sentence once, the strip and the circling icons move slowly and have a pause button.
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
| `/design/naslovna` | the home page with the reviews section, which is hidden on the site |
| `/design/dobrodosli` | proposal for the first screen after the first login |

**Reviews:** when there are real ones, write them into `site.home.reviews` in `bs.ts` in place of the placeholders and use `<PublicHome reviews />` on the site.

**Drafts:** when a lawyer has approved Privatnost and Uslovi, remove the mark "Nacrt" and change `site.login.agree`, which now says they are drafts, back to "Nastavkom prihvataš Uslove".

## Checking a screen

`.claude/skills/ui-ux-pro-max` is a checklist from the internet, for checking finished screens only. This file always wins over it.

Look at every screen at 360, 390 and 1440 px, with the keyboard, with long words and large amounts, with the text of the browser twice as large, and with reduced motion.
