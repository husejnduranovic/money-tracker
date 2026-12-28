# Design

The look of Money Tracker: very dark green, with a light that goes from teal over mint to a little warm brown. In the app every screen starts with a coloured area at the top. One large pastel card with dark text and a big number lies over its lower edge, and lighter green cards lie on the page below, where a soft light goes on behind them. The public pages, the demo and the real app use the same style.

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
| `pastel-mint` | `#BDEBCF` | mint | the result of a sentence, the first space, the month on Troškovi, the field on Dodaj trošak, Profil |
| `pastel-teal` | `#BFE0E5` | teal | the second space |
| `pastel-sand` | `#EBE1C4` | warm | the third space, one category |
| `pastel-green` | `#D8EFC0` | pale, leaf | the fourth space, "Sačuvano", Uštedi |

In components use the names (`bg-card`, `text-muted-foreground`, `border-sage/15`, `text-mint`), never a colour code. The only exceptions are Google's own mark and the white of its button, the darker end of our symbol, and the file `icon.svg`.

- **Text:** `foreground` for what matters, `muted-foreground` for details. Nothing weaker than that for text someone has to read. On an important or a tinted card `muted-foreground` is lighter by itself. After changing a card or a tint, measure the text in its lightest corner: at least 4.5 : 1.
- **Accent:** at most one mint button in view. The Google button is light, because it is the most important one on the public pages.
- **Warm notes** (`note`, `note-line`, `note-text`): "Uskoro", "Nacrt", the demo bar, placeholders, a missing amount. They mean "careful, this isn't finished".
- **Errors** are `destructive`, always with words, never only a colour.
- **Chosen** (`chosen`): something selected, or a message that something worked.

### Pastel cards

- The class `.pastel` together with a colour, for example `pastel bg-pastel-mint`. It turns text, fields, buttons, notes and errors inside it dark, so normal components work there without changes. The main button on a pastel card is ink, not mint.
- Only for the main card of a screen (`main-card`, see Depth) and the spaces behind it. Everything else is dark. If everything is pastel, nothing stands out. The four tiles on Početna were pastel once and competed with the card of the space.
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

In a ring that lies directly on a pastel card every colour is a deeper version of itself (`.pastel .ring-parts`), because yellow and mint can't be seen there. All nine have a contrast of at least 3 : 1 on `pastel-mint`.

Some pairs look close to a colour-blind person, and the grey of Ostalo is close to its neighbours for everybody, so a category colour never stands alone: there is always an icon or a name with it (`CategoryIcon`, `Row`, the list beside a ring).

The card of a category is tinted with its colour (`categoryLight` gives `--tint`): strongest in the top left corner, weaker over the rest. Dark colours have a lighter version for light and lines, `--light-<category>`, because brown or violet light on dark green can't be seen. The four tiles on Početna use the same lights: blue for today, yellow for the week, olive for the comparison, green for the expected total.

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

- Pages are at most 1200 px wide, with 16 px at the sides on a phone and 32 px from 768 px. In the app that is the room beside the menu. From 1280 px large numbers and card titles are a little bigger.
- Two columns end at about the same height. When one would be much shorter, a part moves under it or goes over the whole width. No big empty hole.
- Between the sections of a public page 64 px on a phone, 144 px on a computer.
- Corners: large cards 28 px (`.panel`), pastel cards and the large field 28 px, tiles 24 px, rows inside a pastel card 20 px, pieces in pictures 18 px (`.piece`), fields 12 px. Buttons are pills on the public pages.
- The focused button is never behind the bar at the bottom (`.bottom-bar` with `scroll-padding` in `theme.css`).
- Everything you can tap is at least 44 px high (`h-control`); the main buttons are 52 to 56 px. A `Chip` looks smaller, but its touch area is 44 px.

## Depth

Light falls from the top left. From back to front:

1. **The page:** very dark green, never flat black. Teal, green and a little warm light go on down the page behind the cards (`--page-light`), under a very fine grain (`--grain`), so that the light has no stripes.
2. **The coloured area** at the top: strong teal and green light with a clear, round lower edge. It scrolls with the page.
3. **Quiet cards:** darker than the page and a little sunken into it. For what only adds to the rest: the days on Početna, the largest expenses, the most expensive days, the export.
4. **Normal cards:** lighter than the page, with a bright edge on top and a soft shadow.
5. **Important cards:** clearly lighter than the normal ones, higher, with a deep shadow. One or two on a page: the latest expenses on Početna, the months on Troškovi, the three steps on Uštedi, today on Dodaj trošak.
6. **The main card:** pastel, with a visible lower edge like thick card, and the deepest shadow. It starts on the coloured area and ends below it, so it visibly lies on top. **One on every page.**

Buttons and chips are raised above their card, fields and tracks are sunken into it. Menus and questions lie above everything. When two cards of different importance look the same, change the kind of one of them (`SectionCard kind="important"`, `"normal"` or `"quiet"`).

| Class | For |
|---|---|
| `.page-light` | the page with its light and grain. It stays in its place while the page scrolls |
| `.page-top` | the coloured area at the top. No line of text may run over its lower edge |
| `main-card`, always with `.pastel` | the one main card of a page |
| `layer` | a normal card |
| `layer-high` | an important card |
| `.tile` | one card in a row of equal ones, a little lower. With `--tint` it takes on a colour |
| `.icon-raised` | the larger icon on a category card, like a small raised button |
| `.usual-mark` | the thin light line on a bar that marks the average |
| `.lift` | a card that can be tapped rises 3 px under the mouse |
| `quiet` | a quiet card |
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
| `components/app` | `AppFrame` and `ScreenHeader` (the frame of every app screen), `Composer` and `Chip` (the large text field), `SectionCard` and `LastSection` (the parts of a screen), `Avatar`, `SpaceCards`, `Tiles`, `CategoryBars`, `BigAmount`, `CountingAmount`, `SmallLine`, `CategoryIcon`, `CategoryRing`, `BudgetRing`, `Row`, `SplitBar`, `DayBars`, `MonthBars`, and the frames for pictures `Window` and `Phone` |
| `components/public` | `Symbol`, `Section`, `Heading`, `Panel`, `Points`, `PillLink`, `Soon`, `Moving`, `Replay` |
| `features/expenses` | `ResultCard` (the expenses from a sentence), `SavedCard` (the message after saving), `ExpenseRow`, `MonthCard`, `SearchField` and `CategoryFilter` (the top of Troškovi) |
| `features/home` | `HomeView` and `HomeSection`: the layout of Početna |
| `features/public/pictures.tsx` | the pictures of the app on the public pages, made of the pieces above and invented data |
| `features/demo` | the demo and its invented data |

The real app, the demo and the pictures use the same pieces. So when a screen changes, the demo and most pictures change with it. `ComposerPicture` and `ResultPicture` are copies for pictures: after changing `Composer` or `ResultCard`, look at them too.

Icons are from lucide only.

## Dodaj trošak

- One column, on a computer with a second one beside it: what was spent today (important), what still can be, and the latest five expenses, so that nothing is added twice. Under the field stand four examples of what can be written. Tapping one puts it into the field, after what is already there. The large field is the main card of the page: light and raised here, sunken (`.well`) on Početna, 20 px text, an example that types itself while the field is empty, small chips, and a round button to send. Ctrl+Enter also sends. We made it ourselves: the component that gave the idea has no clear licence.
- The result is one mint card: the total as a big number, then one row per expense with icon, name, category, day and amount. The whole row opens its fields.
- An amount that is missing makes its row yellow, with an icon, words and a field right there. The total says that something is missing.
- One main button, "Sačuvaj". Then a green card: the tick draws itself and the total of the month counts up, in about one second. No confetti.
- No sparkle icon and no word "AI" on the button. The app shows what it understood, not that it is clever.

## Početna

- On top the spaces as stacked cards. The next two look out from behind with their name and total. Swipe or tap to change. The list beside the title does the same: for the keyboard, for screen readers and for more than three spaces.
- Then the field and four tiles. Right under the cards stands one sentence about today beside a usual day, without rent, loans and bills, and on a weekday that usually costs the most a gentle note. Our own code writes both, and they open what they are made of. Each tile answers a question that the total doesn't: today, this week, more or less than last month until the same day, and what we expect until the end of the month, under or over the budget. When there is nothing fair to compare with, the third tile shows the average for a day, and when there is too little to expect anything, the fourth shows the largest expense. Then the latest five expenses and spending by category (the five largest, the rest in one line, "Ostale kategorije"). With room for it also every day of the month.
- On a phone one column. From about 670 px the field and the tiles stand to the right of the cards. The layout looks at its own width (`@container`), so it also works in pictures.
- The budget stands on the card of the space: what can still be spent today, and what is left.
- A new user sees the card with 0,00 KM, the field, three examples to tap and one sentence. While loading, the shapes are already in their place. An error stands where the data would be, with "Pokušaj ponovo", and the field still works.

## Troškovi

- The month with arrows stands on one mint card: its total, the comparison with the same day last month, the average for a day, what we expect until the end of the month, and the ring.
- Then a switch, "Po kategorijama" or "Po danima", and search. Search looks at the names in the whole month and doesn't care about č, ć, š, ž or đ.
- **Po kategorijama** comes first: one tinted card per category with icon, name, total, share, number of expenses and the change from last month. Up is warm, down is mint, always with an arrow. The largest one takes the whole row on a computer.
- Under the bar of a category stand its largest expense (from three expenses on), its last day and a small line of up to six months (from three months on). On a phone only the first four cards stand there, and "Prikaži sve kategorije" shows the others (`?kategorije=sve`, so that "back" returns to the same list).
- All bars of a page have one scale, so they can be compared, and the thin mark on each is the average of up to five earlier whole months. One sentence below explains the mark and the line.
- A category opens on its own page: the total, six months, the average, the days, and its expenses. Equal ones are joined ("Kafa, 37 puta") and open to show each one.
- **Po danima:** one card per day, with "Danas", "Jučer" or the date and the total of the day above it. With a filter or a search it is the total of what is shown.
- The title of an expense is a clean name with a capital letter. What was typed stands only inside the expense, as a small note.
- The whole row opens its fields, in its place. Deleting is inside, and always asks first. A row that isn't yours has no pencil.
- On a computer the charts stand on the right. The largest expenses are where both columns then end together: under the cards with up to four categories, over the whole width with five or six, under the charts with more, and five instead of three with all nine. On a phone always three.

## Uštedi

- On top the green main card, "Naš savjet": three short texts, what stands out, what to change first, and why. While it is being written, a line says so and the card already has its height. In the demo it says that it is an example.
- Then three numbered steps, each on its own card: "Koliko želiš uštedjeti mjesečno?" with 50, 100, 150, 200 and an own amount, "Evo kako možeš", and "Koliko je to zajedno". On a computer the third stands beside the others and stays in view.
- Each suggestion is a `.tile` with one full sentence: now, the change, the result. Minus and plus change exactly the number between them, "6 puta sedmično" or "101,30 KM mjesečno", and minus always means spending less. Under them "Prihvatam" and "Preskoči". A subscription asks "Koristiš li ga?" instead. Once answered, it becomes one line with "Promijeni".
- Only what was accepted counts in the third step. Four suggestions at first, the rest with one tap.
- Every amount says its period: danas, sedmično or mjesečno.
- The facts stand at the end, in rows of equal height. A bill never has an amount there.
- A fact that says nothing isn't shown: "Vikend i radni dan" needs at least six different days with expenses on each side and a clear difference, and the most expensive days need at least six days.
- With too little data the main card says what is missing, with two bars, and there is nothing else.

## Grupe, Profil and an invite

- **Grupe:** one pastel card per group, in the colour it has on Početna: the name, the total of this month, and the members. The whole card opens the group. A new group is made below.
- **One group:** the total of this month and the members on the main card, then invites and the name. Leaving and deleting come last.
- **Profil:** who is logged in and "Odjavi se" on the mint card, then the groups and the export. Grupe has no place in the bar at the bottom, so it is reached from here and from the card of a group on Početna. Deleting the account comes last.
- **Invite:** one pastel card: who invites you, the name of the group in large letters, what the others will see, and one main button.

## Tapping a number

Every number and every part of a chart can be tapped, and shows exactly which expenses it is made of. The pieces are in `features/details`.

- A sum shows its expenses, the largest first. They always add up to the number. After eight comes one row, "Još 12 troškova", with the sum of the rest.
- A calculated number, such as the expected total or "Danas možeš još", is explained in one or two sentences with the real numbers.
- **On a phone** the details come in the panel from the bottom (`.sheet`). **On a computer** they open in their place, under or beside what was tapped. Nothing above them moves.
- What is open stands in the address (`?detalji=dan-2026-12-21`), but never the name of an expense: a cut on Uštedi has a short code there. So the back button closes it and returns to the same place. Going to another day is not another step back.
- **What can be tapped looks like it:** a small arrow to the right (`OpensMark`), a pencil for an expense, lighter under the mouse, and a line around what is open. What can't be tapped has none of these. In the pictures on the public pages nothing can be tapped, so nothing shows an arrow.
- The whole area can be tapped, not only the number (`.can-open` with `.opens`).
- **One day:** the day and date, the total, the comparison with a usual day, the expenses, arrows to the days beside it, and "Dodaj trošak za ovaj dan". A usual day is the middle one of the days with expenses in the 90 days before, without rent, loans and bills. An empty day says "Ništa nije upisano", and nothing more.
- **A month** in "Mjesec po mjesec" changes the whole page. Away from the current month there is always "Nazad na decembar".
- A category with expenses on fewer than five days in a month has no chart of days.

## Rings and charts

- The track is sunken and darker than the card. The coloured parts lie raised above it, with a soft light at the end of the largest one.
- The expected total of a month needs at least 20 expenses in the whole months before it, or, in somebody's first month, at least 10 in this one and a week of it. It is never the same as what is already spent while there are days left: then it is hidden.
- A ring that says **"Ostalo"** colours the part that is **left**, never the part that was spent.
- A ring that says **"Potrošeno"** is split by category, the largest first: the five largest, and the rest as one pale piece, "Ostale kategorije". With six categories the sixth keeps its own name.
- **"Dan po dan"** leaves rent and bills out of the bars, because one of them would make every other bar tiny. They stand under the chart as one line, "Stanarina i računi", and open their list. The day that is chosen says them apart.
- The amount per day in the budget: (budget − goal − spent before today) ÷ days left, **with today**. `perDay` in `features/demo/data.ts`.
- A ring on a pastel card lies directly on it, without a dark circle behind it.
- Bars are round, lit from the left, and stand on a slightly sunken plate. The current month shines.
- One scale per chart. Today and this month are mint, the others are forest. The whole column can be tapped, not only its bar. The chosen month has a line around its bar, the chosen day a light column and its number in mint.
- Each column is a button with its day or month and the amount as its name. The days are one stop for the keyboard: arrows go from day to day, Enter opens one. In pictures a chart has only a label (`role="img"`).

## Movement

- In the app, when a page opens, and when another month or space is loaded: the number on the main card counts up (0.65 s, and nothing around it moves), and bars, columns and rings grow. Cards that can be tapped rise a little under the mouse. After that nothing moves by itself.
- On the public pages, parts of a page rise a little when they come into view (`.reveal`), bars rise (`.bars-rise`), the top picture types its sentence once, the strip and the circling icons move slowly and have a pause button.
- All of it is inside `prefers-reduced-motion: no-preference`. When people turn movement off, or in an old browser, everything simply stands in its final state. So content never depends on movement.
- A parent of `.reveal` uses `overflow-clip`, not `overflow-hidden`, otherwise the movement doesn't start.

## Words

- Short, as you'd explain it to a friend, informal "ti". No advertising words.
- The app speaks as "mi": "Pročitali smo", "Naš prijedlog", "Naš savjet". It never names Claude, another model or a company. The one exception is Privatnost, which says honestly who processes the text. Kako radi may say that artificial intelligence helps to read the sentence. A test in `bs.test.ts` checks this.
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
| `/demo`, `/demo/troskovi`, `/demo/ustedi`, `/demo/dodaj` | demo: no login, no AI, nothing saved |
| any other address | page not found |
| `/design/naslovna` | the home page with the reviews section, which is hidden on the site |
| `/design/dobrodosli` | proposal for the first screen after the first login |

**Reviews:** when there are real ones, write them into `site.home.reviews` in `bs.ts` in place of the placeholders and use `<PublicHome reviews />` on the site.

**Drafts:** when a lawyer has approved Privatnost and Uslovi, remove the mark "Nacrt" and change `site.login.agree`, which now says they are drafts, back to "Nastavkom prihvataš Uslove".

## Checking a screen

`.claude/skills/ui-ux-pro-max` is a checklist from the internet, for checking finished screens only. This file always wins over it.

Look at every screen at 360, 390 and 1440 px, with the keyboard, with long words and large amounts, with the text of the browser twice as large, and with reduced motion.

## Words

- Every number says what it is and for which period: "Potrošeno u decembru", "mjesečno", "od 1. do 27. novembra".
- A button says what happens: "Prikaži sve kategorije", "Poništi link".
- "Račun" is only a bill. What a person has here is a "profil", and at Google a "Google račun".
- Something that can be tapped is "Dodirni…", a choice between answers is "Izaberi…".
- "Obično" is always compared without rent, loans and bills, and says so beside it. A total with them says "s računima".
