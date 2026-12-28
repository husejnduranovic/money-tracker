import { differenceOf, addDays, CATEGORY_STEP, divideAmount, formatDate, formatKm, monthOf, type Budget, type Category, type CategoryMonth, type Cut, type BusyWeekday, type ComparedDay, type ErrorCode, type LoginProblem, type PlannedCut, type Summary } from '@money-tracker/shared';

/** All text shown to users. Bosnian, Latin script, ijekavica, informal "ti". */
export const bs = {
  appName: 'Money Tracker',
  appDescription: 'Praćenje troškova bez dosadnog upisivanja.',

  common: {
    loading: 'Učitavam…',
    retry: 'Pokušaj ponovo',
    cancel: 'Odustani',
    save: 'Sačuvaj',
    saving: 'Čuvam…',
    edit: 'Uredi',
    delete: 'Obriši',
    deleting: 'Brišem…',
    choose: 'Izaberi',
    close: 'Zatvori',
    copy: 'Kopiraj link',
    copied: 'Kopirano',
    copyFailed: 'Kopiranje nije uspjelo. Označi link i kopiraj ga ručno.',
    share: 'Podijeli',
    formerMember: 'Bivši član',
    me: 'Ti',
  },

  nav: {
    label: 'Glavna navigacija',
    home: 'Početna',
    expenses: 'Troškovi',
    add: 'Dodaj trošak',
    savings: 'Uštedi',
    profile: 'Profil',
  },

  errors: {
    not_logged_in: 'Prijava je istekla. Prijavi se u novoj kartici, pa pokušaj ponovo.',
    wrong_origin: 'Zahtjev je odbijen. Osvježi stranicu i pokušaj ponovo.',
    too_many_requests: 'Previše pokušaja. Sačekaj minutu, pa pokušaj ponovo.',
    invalid_input: 'Nešto nije ispravno popunjeno. Provjeri unos.',
    not_found: 'Ovo više ne postoji ili nemaš pristup.',
    not_allowed: 'Nemaš dozvolu za ovo.',
    other_person: 'U međuvremenu se prijavila druga osoba, pa ništa nije sačuvano.',
    already_saved:
      'Prethodni pokušaj je ipak uspio i trošak je već sačuvan. Provjeri listu troškova prije nego što ponovo sačuvaš.',
    private_space: 'Ovo nije moguće u privatnom prostoru.',
    owner_must_transfer: 'Prvo izaberi novog vlasnika grupe.',
    last_member: 'Ti si jedini član. Ako napustiš grupu, ona se briše.',
    name_mismatch: 'Ime grupe nije tačno upisano.',
    invite_invalid: 'Ovaj link više ne važi. Zatraži novi od vlasnika grupe.',
    text_too_long: 'Tekst je predugačak. Podijeli ga na više manjih.',
    ai_failed: 'Nismo uspjeli pročitati troškove iz teksta. Upiši ih ručno.',
    ai_daily_limit: 'Za danas je dostignut najveći broj čitanja teksta. Do sutra troškove upiši ručno.',
    ai_unavailable: 'Čitanje teksta trenutno ne radi. Troškove možeš upisati ručno.',
    server_error: 'Nešto nije u redu na našoj strani. Pokušaj ponovo za koji trenutak.',
    no_connection: 'Nema veze sa serverom. Provjeri internet i pokušaj ponovo.',
  } satisfies Record<ErrorCode | 'no_connection', string>,

  session: {
    login: 'Prijavi se Google računom',
    loginAgain: 'Prijavi se ponovo',
    expired: 'Prijava je istekla. Tvoj unos ostaje ovdje.',
    logout: 'Odjavi se',
    inApp: {
      title: 'Otvori stranicu u pregledniku',
      ios: 'Google ne dozvoljava prijavu unutar ove aplikacije. Otvori u Safariju: kopiraj link i zalijepi ga tamo.',
      android:
        'Google ne dozvoljava prijavu unutar ove aplikacije. Otvori u Chromeu: kopiraj link i zalijepi ga tamo.',
    },
  },

  spaces: {
    label: 'Privatno ili grupa',
    private: 'Privatno',
    privateHint: 'Vidiš samo ti.',
    groupHint: 'Vide svi članovi grupe.',
    openGroup: 'Članovi i pozivi',
    openGroupLabel: (group: string) => `Članovi i pozivi: ${group}`,
  },

  home: {
    title: 'Početna',
    today: 'Potrošeno danas',
    week: 'Potrošeno ove sedmice',
    withBills: 'zajedno s računima',
    sinceMonday: 'od ponedjeljka',
    comparedMore: 'Više nego prošli mjesec',
    comparedLess: 'Manje nego prošli mjesec',
    comparedSame: 'Isto kao prošli mjesec',
    /** Under the three above: "nego od 1. do 27. novembra". */
    comparedWith: (when: string, isSame: boolean) => `${isSame ? 'kao' : 'nego'} ${when}`,
    perDay: 'Prosjek na dan, s računima',
    countSoFar: (count: string) => `${count} ovaj mjesec`,
    largest: 'Najveći trošak ovaj mjesec',
    expected: 'Očekivano za cijeli mjesec',
    underBudget: (amount: string) => `${amount} ispod budžeta`,
    overBudget: (amount: string) => `${amount} preko budžeta`,
    fromEarlier: 'prema ranijim mjesecima',
    /** "Potrošeno u decembru" */
    spentIn: (month: string) => `Potrošeno u ${month}`,
    mostly: (category: string, percent: string) => `Najveća kategorija: ${category}, ${percent}`,
    ringLabel: (parts: string) => `Po kategorijama: ${parts}`,
    /** Today beside a usual day. */
    compared: {
      more: (spent: string, by: string) => `Danas je potrošeno ${spent}, ${by} više nego obično.`,
      less: (spent: string, by: string) => `Danas je do sada potrošeno ${spent}, ${by} manje nego obično.`,
      same: (spent: string) => `Danas je potrošeno ${spent}, otprilike kao i obično.`,
    },
    comparedNote: 'Bez stanarine, kredita i računa.',
    busy: (on: string, rest: string) => `${on} obično potrošiš više. ${rest}`,
    busyAverage: (amount: string) => `U prosjeku to bude ${amount}.`,
    nothingYet: 'Ovaj mjesec još nema troškova.',
    /** After the five largest, in the list and in the ring. */
    rest: 'Ostale kategorije',
    days: 'Ovaj mjesec, dan po dan',
    byCategory: 'Ovaj mjesec po kategorijama',
    latest: 'Posljednji troškovi',
    all: 'Vidi sve',
    allLabel: 'Vidi sve troškove',
    empty: {
      title: 'Ovdje će biti tvoj mjesec',
      group: 'Ovdje će biti troškovi grupe',
      text: 'Napiši prvi trošak u polje iznad. Prije čuvanja sve provjeriš.',
      examples: ['kafa 2', 'gorivo 60', 'jučer ručak 12'],
      examplesLabel: 'Probaj s primjerom',
    },
  },

  budget: {
    title: 'Mjesečni budžet',
    set: 'Postavi mjesečni budžet',
    change: 'Promijeni budžet',
    dialogText: (space: string) => `Koliko najviše želiš potrošiti u jednom mjesecu. Važi za: ${space}. Ostavi prazno ako ne želiš budžet.`,
    amount: 'Iznos u KM',
    placeholder: 'npr. 1500',
    problem: 'Upiši iznos veći od nule, npr. 1500, ili ostavi prazno.',
    left: (amount: string) => `Danas možeš potrošiti još ${amount}.`,
    /** After a sentence that already speaks of spending. */
    leftShort: (amount: string) => `Danas možeš još ${amount}.`,
    leftToday: 'Danas možeš potrošiti još',
    over: (amount: string) => `Danas je potrošeno ${amount} više nego što budžet dozvoljava.`,
    tomorrow: (amount: string) => `Od sutra možeš trošiti ${amount} na dan.`,
    goal: (amount: string) => `Ostalo je još ${amount}, a to je dio za tvoj cilj uštede.`,
    almost: (amount: string) => `Ostalo je još ${amount} do kraja mjeseca.`,
    spent: (month: string) => `Budžet za ${month} je potrošen.`,
    spentBy: (month: string, amount: string) => `Budžet za ${month} je potrošen, ${amount} preko.`,
    remaining: 'Do kraja mjeseca ostalo je',
    of: 'od',
    /** The amount for today already leaves this part out. */
    withGoal: (goal: string) => `Od toga ${goal} čuvaš za cilj uštede.`,
  },

  /** What opens after a tap on a number or a part of a chart. */
  details: {
    /** Above "Dan po dan", before a day is chosen. */
    chooseDay: 'Dodirni dan da vidiš troškove.',
    chooseMonth: 'Dodirni mjesec da ga otvoriš.',
    previousDay: 'Prethodni dan',
    nextDay: 'Sljedeći dan',
    addOnDay: 'Dodaj trošak za ovaj dan',
    wholeDay: 'Vidi cijeli dan',
    emptyDay: 'Ništa nije upisano',
    show: 'Vidi troškove',
    hide: 'Sakrij troškove',
    which: 'Koji troškovi',
    together: 'Ukupno',
    more: (count: string, amount: string) => `Još ${count}, ${amount}`,
    asUsual: 'Kao i obično',
    aboveUsual: (amount: string) => `${amount} više nego obično`,
    belowUsual: (amount: string) => `${amount} manje nego obično`,
    belowSoFar: (amount: string) => `Do sada ${amount} manje nego obično`,
    usualNote: (usual: string) => `Obično je to ${usual} na dan.`,
    usualWithout: 'Stanarina, krediti i računi nisu u ovom poređenju.',
    fixed: 'Stanarina i računi',
    andFixed: (amount: string) => `i stanarina i računi ${amount}`,
    wholeMonth: 'Ukupno u mjesecu',
    since: (date: string) => `od ponedjeljka, ${date}`,
    comparedMore: 'Više nego mjesec prije',
    comparedLess: 'Manje nego mjesec prije',
    comparedSame: 'Isto kao mjesec prije',
    share: (category: string, own: string, all: string, percent: string) => `${category}: ${own} od ukupno ${all}, a to je ${percent}.`,
    last30: 'zadnjih 30 dana',
    noBills: 'bez stanarine, kredita i računa',
    why: (label: string) => `${label} Kako je izračunato?`,
    backTo: (month: string) => `Nazad na ${month}`,
    habit: (one: string) => `Jednom sedmično manje je oko ${one} mjesečno.`,
    usualOfCut: (usual: string) => `Obično za 30 dana bude ${usual}. To je prosjek ranijih mjeseci, bez onoga što nikad ne predlažemo, kao lijekovi, i što je posebno na ovoj listi.`,
    usual30: (usual: string) => `Obično za 30 dana bude ${usual}. To je prosjek ranijih mjeseci.`,
    perWeekDay: (amount: string, days: string, average: string) => `${amount} za ${days}, to je ${average} na dan.`,
  },

  savings: {
    title: 'Uštedi',
    /** On top: what stands out, what to change first, and why. */
    advice: {
      title: 'Naš savjet',
      writing: 'Pišemo ti savjet za ovu sedmicu…',
      writtenOn: (date: string) => `Napisano ${date}, iz troškova do tog dana. Svaki iznos je provjeren.`,
      own: 'Računamo iz zadnjih 30 dana.',
      demo: 'Primjer. U tvojoj aplikaciji savjet pišemo za tebe, najviše jednom sedmično.',
      nothing: 'U zadnjih 30 dana ne vidimo ništa što bismo ti predložili da smanjiš. Tako i nastavi.',
      /** What our own code says, without AI. Every amount comes from the same calculation as the suggestions below. */
      noticed: {
        habit: (name: string, times: string, amount: string) => `Izdvaja se jedna navika: ${name}, ${times} sedmično. To je ${amount} mjesečno.`,
        category: (name: string, amount: string, usual: string) => `Izdvaja se jedna kategorija: ${name}, ${amount} mjesečno. Obično je to ${usual} mjesečno.`,
        newCategory: (name: string, amount: string) => `Izdvaja se jedna kategorija: ${name}, ${amount} mjesečno. Ranije tu nije bilo ništa.`,
        subscription: (name: string, amount: string) => `Izdvaja se nešto što plaćaš svaki mjesec: ${name}, ${amount} mjesečno.`,
      },
      start: {
        habit: (then: string, saving: string) => `Kreni od toga. Spusti na ${then} sedmično i uštediš ${saving} mjesečno.`,
        habitGone: (saving: string) => `Kreni od toga. Bez te navike uštediš ${saving} mjesečno.`,
        category: (then: string, saving: string) => `Kreni od toga. Spusti na ${then} mjesečno i uštediš ${saving} mjesečno.`,
        subscription: (saving: string) => `Provjeri koristiš li to. Ako ne, otkaži i uštediš ${saving} mjesečno.`,
      },
      why: {
        reached: (goal: string) => `Samo to je dovoljno za cilj od ${goal} mjesečno.`,
        habit: 'Često se ponavlja, pa se i mala promjena brzo vidi.',
        category: 'Tu sada ide više nego ranije, pa je tu i najlakše naći višak.',
        subscription: 'To uradiš jednom, a vrijedi svaki mjesec.',
      },
    },
    /** Step 1 */
    goalStep: 'Koliko želiš uštedjeti mjesečno?',
    goalNote: 'Uštedjeti znači potrošiti toliko manje nego sada.',
    otherGoal: 'Drugi iznos',
    groupGoal: (goal: string) => `Cilj grupe je ${goal} mjesečno. Mijenja ga vlasnik grupe.`,
    noGroupGoal: 'Grupa još nema cilj. Postavlja ga vlasnik grupe, a prijedloge ispod možeš pogledati i bez njega.',
    tooHigh: (amount: string) => `To je više nego što vidimo u troškovima. Svi naši prijedlozi zajedno daju ${amount} mjesečno.`,
    change: 'Promijeni cilj',
    goalTitle: 'Cilj uštede',
    goalDialog: (space: string) => `Koliko manje želiš potrošiti u jednom mjesecu. Važi za: ${space}. Ako imaš budžet, ovaj dio se čuva sa strane. Ostavi prazno ako ne želiš cilj.`,
    goalAmount: 'Iznos u KM, mjesečno',
    goalPlaceholder: 'npr. 150',
    goalProblem: 'Upiši iznos veći od nule, npr. 150, ili ostavi prazno.',
    goalNow: (goal: string) => `Cilj uštede: ${goal} mjesečno`,
    /** Step 2 */
    howStep: 'Evo kako možeš',
    howNote: 'Uz svaki prijedlog izaberi „Prihvatam” ili „Preskoči”. Aplikacija samo sabere ono što prihvatiš, a troškove smanjuješ ti.',
    /** Under "Ostala hrana": other than what. */
    restNote: (category: string) => `Kategorija ${category}, bez onoga što je na ovom spisku posebno, bez zdravlja i bez stalnih mjesečnih troškova.`,
    noCuts: 'U zadnjih 30 dana ne vidimo ništa što bismo ti predložili da smanjiš.',
    fromNow: 'Od sada',
    accept: 'Prihvatam',
    skip: 'Preskoči',
    keepIt: 'Da, ostavi',
    cancelIt: 'Ne, otkazaću',
    undo: 'Promijeni',
    undoLabel: (name: string) => `Promijeni odluku: ${name}`,
    acceptLabel: (name: string) => `Prihvatam: ${name}`,
    skipLabel: (name: string) => `Preskoči: ${name}`,
    skipped: (name: string) => `${name}: preskočeno.`,
    kept: (name: string) => `${name}: ostavljaš kako jeste.`,
    cancelled: (name: string, saving: string) => `${name}: otkazuješ i uštediš ${saving} mjesečno.`,
    cancelNote: 'Otkazati moraš ti, tamo gdje plaćaš. Aplikacija to ne može umjesto tebe.',
    more: (count: number) => `Prikaži još prijedloga (${count})`,
    /** What is left of a category when a part of it stands on its own in the list. */
    rest: {
      food: 'Ostala hrana',
      drinks: 'Ostala pića',
      tobacco: 'Ostale cigarete i duhan',
      transport: 'Ostali prijevoz',
      bills: 'Ostali računi',
      shopping: 'Ostala kupovina',
      health: 'Ostalo za zdravlje',
      entertainment: 'Ostala zabava',
      other: 'Ostalo',
    } satisfies Record<Category, string>,
    keptHere: 'Tvoji izbori se pamte samo u ovom pregledniku.',
    /** Step 3 */
    resultStep: 'Koliko ukupno uštediš',
    result: 'Ako ovo uradiš, uštediš',
    perMonth: 'mjesečno',
    resultEmpty: 'Prihvati neki prijedlog, pa ovdje odmah vidiš koliko uštediš mjesečno.',
    missing: (amount: string) => `Do cilja fali još ${amount} mjesečno.`,
    reached: (goal: string) => `To je dovoljno za cilj od ${goal} mjesečno.`,
    noGoalYet: 'Izaberi cilj na vrhu, pa vidiš koliko još fali.',
    /** The facts at the end */
    above: 'Više nego obično',
    aboveText: 'Zadnjih 30 dana prema ranijim mjesecima.',
    aMonth: 'mjesečno',
    usually: (amount: string) => `obično ${amount} mjesečno`,
    when: 'Kad najviše trošiš',
    whenText: 'Bez stanarine, kredita i računa.',
    busyWeekday: (on: string, amount: string) => `Najviše trošiš ${on}, u prosjeku ${amount}.`,
    busyPart: {
      start: (amount: string) => `U mjesecu najviše trošiš na početku, od 1. do 10. U prosjeku ${amount} na dan.`,
      middle: (amount: string) => `U mjesecu najviše trošiš u sredini, od 11. do 20. U prosjeku ${amount} na dan.`,
      end: (amount: string) => `U mjesecu najviše trošiš na kraju, od 21. nadalje. U prosjeku ${amount} na dan.`,
    },
    busyPartTitle: { start: 'Početak mjeseca', middle: 'Sredina mjeseca', end: 'Kraj mjeseca' },
    lastWeeks: (weeks: number) => (weeks < 5 ? `zadnje ${weeks} sedmice` : `zadnjih ${weeks} sedmica`),
    weekText: (weeks: string) => `Prosjek za jedan dan, ${weeks}:`,
    weekend: 'Dan vikenda',
    workday: 'Radni dan',
    weekendMore: (amount: string) => `Dan vikenda košta ${amount} više od radnog dana.`,
    weekendLess: (amount: string) => `Dan vikenda košta ${amount} manje od radnog dana.`,
    days: 'Najskuplji i najjeftiniji dani',
    daysText: 'Zadnjih 30 dana, bez stanarine, kredita i računa. Dani kad ništa nije upisano nisu uračunati.',
    dearDays: 'Najskuplji',
    cheapDays: 'Najjeftiniji',
    mostly: (item: string, amount: string) => `najviše: ${item}, ${amount}`,
    bills: 'Vrijedi provjeriti',
    billsText: 'Ovi računi su zadnji put bili viši nego obično. Dodirni račun da vidiš kako se mijenjao.',
    billsRange: 'zadnja 3 mjeseca',
    /** Too little data */
    tooEarly: 'Još je rano za prijedloge',
    tooEarlyText: 'Dobar savjet traži bar 30 dana i 20 troškova. Nastavi upisivati, a mi ćemo ti ovdje pokazati gdje možeš manje.',
    days30: 'Dani od prvog troška',
    expenses20: 'Upisani troškovi',
    outOf: (has: number, needs: number) => `${has} od ${needs}`,
  },

  add: {
    text: 'Napiši troškove',
    /** Typed one after another in the empty field. */
    examples: ['npr. kafa 3 KM, gorivo 60', 'npr. jučer ručak 12', 'npr. 3 piva po 4'],
    textHint: 'Možeš napisati više troškova odjednom i reći kad su bili, npr. „jučer ručak 12”.',
    read: 'Pretvori u troškove',
    reading: 'Čitamo…',
    readingLong: 'Čitamo tekst. Ovo obično traje nekoliko sekundi.',
    nothingFound: 'U ovom tekstu nema troškova. Dopuni ga ili upiši trošak ručno.',
    /** Money that came to the user. "amounts" is empty when the text doesn't say how much. */
    received: (amounts: string) => `Primljeni novac nije trošak, pa ga nismo upisali${amounts && `: ${amounts}`}.`,
    onlyReceived: 'Ako je ovo ipak trošak, upiši ga ručno.',
    maybeNotSpent: 'Nije jasno je li ovo tvoj trošak. Ako nije, ukloni ga.',
    manual: 'Upiši ručno',
    manualTitle: 'Ručni unos',
    back: 'Nazad na pisanje',
    yourText: 'Tvoj tekst',
    preview: 'Provjeri prije čuvanja',
    previewText: 'Ovo smo pročitali. Još ništa nije sačuvano: provjeri, a trošak dodirni da ga ispraviš.',
    unusedNumbers: (numbers: string) =>
      `Broj iz teksta koji nije ni u jednom trošku: ${numbers}. Provjeri da li nešto nedostaje.`,
    row: (number: number) => `Trošak ${number}`,
    done: 'Gotovo',
    noAmount: 'bez iznosa',
    amountIn: (currency: string) => `Iznos u ${currency}`,
    remove: 'Ukloni',
    removeLabel: (number: number) => `Ukloni trošak ${number}`,
    calculation: (quantity: string, price: string) => `${quantity} × ${price}`,
    total: 'Ukupno',
    totalIncomplete: 'Troškovi bez iznosa nisu uračunati.',
    savedTitle: 'Sačuvano:',
    savedIn: (space: string) => `Upisano u: ${space}`,
    monthNow: (space: string) => `Potrošeno ovaj mjesec, ${space}`,
    beside: 'Šta je već upisano',
    /** Under the empty field. A tap writes the sentence into it. */
    ideas: {
      title: 'Možeš pisati ovako',
      text: 'Dodirni primjer, pa ga promijeni po svome.',
      list: [
        { write: 'kafa 3, gorivo 60', get: 'dva troška odjednom' },
        { write: 'jučer ručak 12', get: 'sa jučerašnjim datumom' },
        { write: '3 piva po 4', get: 'ukupno izračunamo mi' },
        { write: 'kino 8 eura', get: 'preračunato u KM' },
      ],
    },
    another: 'Dodaj još',
    home: 'Vidi na početnoj',
    problems: {
      amount: 'Nedostaje iznos. Upiši ga.',
      unconfirmed: 'Nismo sigurni koliki je iznos. Upiši ga.',
      otherCurrency: 'Ovu valutu ne preračunavamo. Upiši iznos u KM.',
      date: 'Nije jasno koji je dan. Upiši datum.',
    },
  },

  expenses: {
    title: 'Troškovi',
    addTitle: 'Dodaj trošak',
    item: 'Naziv',
    itemPlaceholder: 'npr. Kafa',
    amount: 'Iznos',
    amountPlaceholder: '0,00',
    currency: 'Valuta',
    currencies: { BAM: 'KM', EUR: 'EUR' },
    otherCurrencies: 'Za druge valute upiši iznos u KM.',
    equals: (amount: string) => `= ${amount}`,
    category: 'Kategorija',
    date: 'Datum',
    datePlaceholder: '27.12.2026.',
    openCalendar: 'Otvori kalendar',
    calendar: 'Kalendar',
    editTitle: 'Uredi trošak',
    editLabel: (item: string) => `Uredi: ${item}`,
    deleteTitle: 'Obrisati trošak?',
    deleteText: (item: string, amount: string) => `${item}, ${amount}. Ovo se ne može vratiti.`,
    entered: (amount: string) => `upisano ${amount}`,
    /** What the user typed, when the short name in the list is different. */
    typed: (item: string) => `Upisano: „${item}”`,
    openLabel: (item: string) => `Otvori: ${item}`,
    addedBy: (name: string) => `Unos: ${name}`,
    view: 'Prikaz',
    byCategories: 'Po kategorijama',
    /** On a phone, under the first four. */
    showAll: (count: number) => `Prikaži sve kategorije (${count})`,
    byDays: 'Po danima',
    perDay: 'Prosjek na dan, s računima',
    expected: 'Očekivano za cijeli mjesec',
    tooEarly: 'Još je rano',
    count: 'Broj troškova',
    same: (when: string) => `Isto kao ${when}.`,
    more: (amount: string, when: string) => `${amount} više nego ${when}.`,
    less: (amount: string, when: string) => `${amount} manje nego ${when}.`,
    lastTime: (day: string) => `zadnji put ${day}`,
    /** On the card of a category. */
    largestOne: (item: string) => `Najveći: ${item},`,
    averageIs: (amount: string) => `prosjek mjesečno ${amount}`,
    averageMark: 'Crtica na traci pokazuje koliko obično potrošiš za cijeli mjesec.',
    smallLine: 'Mala linija pokazuje kako se iznos mijenjao iz mjeseca u mjesec.',
    onWhat: 'Na šta je otišlo',
    untilDay: (day: number, month: string) => (day === 1 ? `1. ${month}` : `od 1. do ${day}. ${month}`),
    inMonth: (month: string) => `u ${month}`,
    changeNote: (when: string) => `Strelica pokazuje razliku: koliko više ili manje nego ${when}.`,
    changeUp: 'više',
    changeDown: 'manje',
    changeSame: 'isto',
    openCategory: (category: string) => `Otvori kategoriju ${category}`,
    shareLabel: 'Dio svih troškova',
    of: 'od',
    months: 'Mjesec po mjesec',
    dayByDay: 'Dan po dan',
    daysIn: (month: string) => `Dan po dan, ${month}`,
    largest: 'Najveći troškovi u mjesecu',
    average: 'Prosjek mjesečno',
    averageOf: (months: number) => (months === 1 ? 'iz prethodnog mjeseca' : months < 5 ? `iz prethodna ${months} mjeseca` : `iz prethodnih ${months} mjeseci`),
    noAverage: 'Još nema ranijih mjeseci',
    back: 'Svi troškovi',
    emptyCategory: (month: string) => `Nema troškova u ovoj kategoriji, ${month}`,
    allCategories: 'Sve kategorije',
    previousMonth: 'Prethodni mjesec',
    nextMonth: 'Sljedeći mjesec',
    total: 'Ukupno potrošeno',
    list: 'Lista',
    search: 'Traži po nazivu',
    clearSearch: 'Obriši pretragu',
    searching: 'Tražimo u cijelom mjesecu…',
    found: (count: string, amount: string) => `Pronađeno: ${count}, ${amount}`,
    notFound: (text: string) => `Ovaj mjesec nema troška „${text}”.`,
    allShort: 'Sve',
    empty: 'Nema troškova za ovaj izbor.',
    showMore: 'Prikaži još',
    problems: {
      item: 'Upiši naziv troška.',
      amountMissing: 'Upiši iznos.',
      amount: 'Upiši iznos veći od nule, npr. 12,50.',
      amountTooLarge: 'Najveći iznos je 1.000.000,00.',
      category: 'Izaberi kategoriju.',
      date: 'Upiši datum kao 27.12.2026., ali ne iz budućnosti.',
      space: 'Izaberi: privatno ili grupa.',
    },
  },

  categories: {
    food: 'Hrana',
    drinks: 'Kafa i piće',
    tobacco: 'Cigarete i duhan',
    transport: 'Prijevoz',
    bills: 'Računi',
    shopping: 'Kupovina',
    health: 'Zdravlje',
    entertainment: 'Zabava',
    other: 'Ostalo',
  } satisfies Record<Category, string>,

  months: [
    'januar',
    'februar',
    'mart',
    'april',
    'maj',
    'juni',
    'juli',
    'august',
    'septembar',
    'oktobar',
    'novembar',
    'decembar',
  ],

  /** "27. novembra" */
  monthsOf: ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'augusta', 'septembra', 'oktobra', 'novembra', 'decembra'],
  /** "u novembru" */
  monthsIn: ['januaru', 'februaru', 'martu', 'aprilu', 'maju', 'junu', 'julu', 'augustu', 'septembru', 'oktobru', 'novembru', 'decembru'],

  weekdays: ['ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota', 'nedjelja'],
  /** "petkom": every Friday. */
  onWeekdays: ['ponedjeljkom', 'utorkom', 'srijedom', 'četvrtkom', 'petkom', 'subotom', 'nedjeljom'],

  groups: {
    title: 'Grupe',
    open: 'Sve grupe i nova grupa',
    toProfile: 'Profil',
    intro: 'U grupi svi članovi vide sve troškove i ko ih je dodao.',
    empty: 'Još nisi ni u jednoj grupi.',
    owner: 'Vlasnik',
    newTitle: 'Nova grupa',
    name: 'Ime grupe',
    namePlaceholder: 'npr. Porodica',
    nameProblem: 'Upiši ime, najviše 60 znakova.',
    create: 'Napravi grupu',
    creating: 'Pravim…',
    back: 'Sve grupe',
    members: 'Članovi',
    remove: 'Ukloni',
    removeLabel: (name: string) => `Ukloni: ${name}`,
    removeTitle: (name: string) => `Ukloniti člana ${name}?`,
    removeText:
      'Ova osoba više neće vidjeti grupu. Njeni troškovi ostaju, a svi otvoreni linkovi za poziv se poništavaju.',
    makeOwner: 'Postavi za vlasnika',
    makeOwnerLabel: (name: string) => `Postavi za vlasnika: ${name}`,
    makeOwnerTitle: (name: string) => `Novi vlasnik: ${name}?`,
    makeOwnerText:
      'Samo vlasnik poziva i uklanja članove i može obrisati grupu. Ti ostaješ običan član.',
    invites: 'Pozivi',
    invitesText: 'Ko ima link, može ući u grupu. Link važi 7 dana i možeš ga poništiti.',
    createInvite: 'Napravi link za poziv',
    newInvite: 'Link za poziv',
    newInviteText: 'Pošalji ga osobi koju pozivaš. Kasnije ga više ne možemo prikazati.',
    noInvites: 'Nema otvorenih poziva.',
    inviteUntil: (date: string) => `Link važi do ${date}`,
    revoke: 'Poništi link',
    revokeLabel: (date: string) => `Poništi poziv koji važi do ${date}`,
    settings: 'Postavke grupe',
    leaveOrDelete: 'Napuštanje i brisanje',
    leaveTitleOnly: 'Napuštanje grupe',
    thisMonth: 'Ovaj mjesec',
    noTotal: 'Iznos se nije učitao.',
    rename: 'Promijeni ime',
    leave: 'Napusti grupu',
    leaving: 'Napuštam…',
    leaveTitle: 'Napustiti grupu?',
    leaveText: 'Više nećeš vidjeti ovu grupu. Tvoji troškovi ostaju u njoj s tvojim imenom.',
    leaveLastText:
      'Ti si jedini član, pa se grupa briše zajedno sa svim troškovima. Ovo se ne može vratiti.',
    leaveOwner: 'Da napustiš grupu, prvo postavi drugog člana za vlasnika.',
    delete: 'Obriši grupu',
    deleteTitle: 'Obrisati grupu?',
    deleteText: 'Brišu se svi troškovi svih članova. Ovo se ne može vratiti.',
    deleteConfirm: (name: string) => `Za potvrdu upiši ime grupe: ${name}`,
  },

  invite: {
    title: 'Poziv u grupu',
    login: 'Imaš poziv u grupu. Prijavi se da vidiš u koju.',
    from: (owner: string) => `${owner} te poziva u grupu`,
    visible: 'Članovi vide sve troškove u grupi. Tvoji privatni troškovi ostaju vidljivi samo tebi.',
    accept: 'Uđi u grupu',
    accepting: 'Ulazim…',
    already: (group: string) => `Već si član grupe „${group}”.`,
    open: 'Otvori grupu',
    home: 'Idi na početnu',
  },

  /** Only the owner of the app sees these. */
  wrong: {
    mark: 'Pogrešno pročitano',
    kept: 'Zapamćeno u ovom pregledniku. Datoteka je na profilu.',
    failed: 'Preglednik ovo nije sačuvao. Možda je privatni prozor ili nema mjesta.',
    title: 'Pogrešno pročitane rečenice',
    text: 'Rečenice koje označiš ostaju samo u ovom pregledniku, dok ih ne preuzmeš. Ako obrišeš podatke preglednika, nestaju.',
    count: (count: number) => (count === 0 ? 'Još nema označenih.' : `Označeno: ${count}`),
    download: 'Preuzmi datoteku',
    delete: 'Obriši označene',
    deleteTitle: 'Obrisati označene rečenice?',
    deleteWarning: 'Ovo se ne može vratiti. Prvo ih preuzmi, ako ih još trebaš.',
  },
  profile: {
    title: 'Profil',
    account: 'Prijava',
    export: 'Tvoji troškovi u Excelu',
    exportText: 'Datoteka (CSV) s tvojim privatnim troškovima i tvojim troškovima iz grupa. Otvara je Excel.',
    exportButton: 'Preuzmi troškove',
    // Never "račun" for what a person has here: in this app that word means a bill.
    delete: 'Brisanje profila',
    deleteText: 'Trajno briše tvoj profil, privatne troškove i prijave na svim uređajima.',
    deleteButton: 'Obriši profil',
    deleteTitle: 'Obrisati profil?',
    deleteWarning: 'Ovo se ne može vratiti. Prije brisanja možeš preuzeti svoje podatke:',
    deleteExpenses: 'Obriši i moje troškove iz grupa',
    deleteExpensesHint:
      'Briše ih u svim grupama, i u onima u kojima više nisi član. Ako ne označiš, troškovi ostaju pod imenom „Bivši član”.',
    newOwner: (group: string) => `Novi vlasnik grupe „${group}”`,
    longestMember: 'Najduže u grupi',
    groupsDeleted: (names: string) =>
      `Nema drugih članova, pa se briše zajedno s troškovima: ${names}.`,
  },
};

/** "1 trošak", "3 troška", "5 troškova", "11 troškova" */
export function expenseCount(count: number): string {
  const last = count % 10;
  const teen = count % 100 >= 11 && count % 100 <= 14;
  if (last === 1 && !teen) return `${count} trošak`;
  return `${count} ${last >= 2 && last <= 4 && !teen ? 'troška' : 'troškova'}`;
}

/** The one sentence about the budget, on Početna and after saving. "today" is a date. */
export function budgetSentence({ state, goal }: Budget, today: string): string {
  const text = bs.budget;
  const month = bs.months[Number(today.slice(5, 7)) - 1]!;
  if (state.kind === 'left') return text.left(formatKm(state.today));
  if (state.kind === 'over') return [text.over(formatKm(state.by)), state.tomorrow !== null && text.tomorrow(formatKm(state.tomorrow))].filter(Boolean).join(' ');
  if (state.kind === 'goal') return (goal > 0 ? text.goal : text.almost)(formatKm(state.left));
  return state.by === 0 ? text.spent(month) : text.spentBy(month, formatKm(state.by));
}

/** "Kafa", or for a whole category "Hrana". When a part of it stands on its own in the list: "Ostala pića". */
export const cutName = ({ name, category, isRest }: Pick<Cut, 'name' | 'category' | 'isRest'>) => name ?? (isRest ? bs.savings.rest : bs.categories)[category];

/** "38 KM", but "34,66 KM": without the zeros, for sentences. */
export const shortKm = (amount: number) => formatKm(amount).replace(',00 KM', ' KM');

/** Keeps an amount and its "KM" in the same line, wherever a sentence breaks. */
export const unbroken = (sentence: string) => sentence.replace(/(\d) KM/g, '$1\u00a0KM');

type Suggested = Pick<PlannedCut, 'cut' | 'less' | 'saving'>;

/** What plus and minus change: "5 puta sedmično" or "100 KM mjesečno". */
export const targetOf = ({ cut, less, saving }: Suggested) => (cut.kind === 'habit' ? `${timesCount(cut.times! - less)} sedmično` : `${shortKm(cut.amount - saving)} mjesečno`);

/** One suggestion as a full sentence: how it is now, what to change, and what that saves. */
export function suggestionSentence({ cut, less, saving }: Suggested): string {
  const name = cutName(cut);
  if (cut.kind === 'subscription') return `${name}, ${shortKm(cut.amount)} mjesečno. Koristiš li ${/a$/i.test(name.split(' ')[0]!) ? 'je' : 'ga'}?`;
  const saves = `uštediš ${shortKm(saving)} mjesečno.`;
  if (cut.kind === 'category') return `${name}: sada ${shortKm(cut.amount)} mjesečno. Smanji na ${shortKm(cut.amount - saving)} i ${saves}`;
  const now = `${name}: sada ${timesCount(cut.times!)} sedmično.`;
  return less === cut.times ? `${now} Bez toga ${saves}` : `${now} Smanji na ${cut.times! - less} i ${saves}`;
}

/** The same after "Prihvatam", in one line. */
export function acceptedSentence({ cut, less, saving }: Suggested): string {
  const name = cutName(cut);
  if (cut.kind === 'subscription') return bs.savings.cancelled(name, shortKm(saving));
  const change = cut.kind === 'habit' ? (less === cut.times ? `sa ${timesCount(cut.times)} sedmično na nijednom` : `sa ${cut.times} na ${timesCount(cut.times! - less)} sedmično`) : `sa ${shortKm(cut.amount)} na ${shortKm(cut.amount - saving)} mjesečno`;
  return `${name}: ${change}. Uštediš ${shortKm(saving)} mjesečno.`;
}

/** For a screen reader: what one step of minus and plus does. */
export const stepLabel = ({ kind, name, category, isRest }: Pick<Cut, 'kind' | 'name' | 'category' | 'isRest'>, way: 'manje' | 'više') => `${cutName({ name, category, isRest })}: ${kind === 'habit' ? `jednom sedmično ${way}` : `${shortKm(CATEGORY_STEP)} mjesečno ${way}`}`;

/** "1 put", "3 puta", "14 puta", "21 put" */
export function timesCount(count: number): string {
  return count % 10 === 1 && count % 100 !== 11 ? `${count} put` : `${count} puta`;
}

/** "1 dan", "5 dana", "21 dan" */
export function dayCount(count: number): string {
  return count % 10 === 1 && count % 100 !== 11 ? `${count} dan` : `${count} dana`;
}

/** "9 KM", in whole KM: a usual day is itself only a middle one. */
const wholeKm = (amount: number) => shortKm(divideAmount(amount, 100) * 100);

/** Above the expenses of one day: "9 KM više nego obično". A day that isn't over is only "do sada" cheaper. */
export function usualSentence(compared: ComparedDay, isToday: boolean): string {
  const { kind, by } = differenceOf(compared);
  if (kind === 'same') return bs.details.asUsual;
  return (kind === 'more' ? bs.details.aboveUsual : isToday ? bs.details.belowSoFar : bs.details.belowUsual)(wholeKm(by));
}

/** On Početna and after saving: "Danas je potrošeno 23 KM, 9 KM više nego obično." */
export function todaySentence(compared: ComparedDay): string {
  const { kind, by } = differenceOf(compared);
  return bs.home.compared[kind](shortKm(compared.day), wholeKm(by));
}

export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * On a weekday that usually costs the most: "Petkom obično potrošiš više. Danas možeš još 40 KM." Null when the budget
 * has nothing left for today, because the budget itself already says that.
 */
export function busySentence({ weekday, average }: Pick<BusyWeekday, 'weekday' | 'average'>, budget: Budget | null): string | null {
  const on = capitalized(bs.onWeekdays[weekday]!);
  if (budget === null) return bs.home.busy(on, bs.home.busyAverage(shortKm(average)));
  return budget.state.kind === 'left' && budget.state.today > 0 ? bs.home.busy(on, bs.budget.leftShort(shortKm(budget.state.today))) : null;
}

/** "2.698,40 KM za 27 dana, to je 99,94 KM na dan." */
export const averageSentence = (total: number, days: number, average: number) => bs.details.perWeekDay(formatKm(total), dayCount(days), formatKm(average));

export function averageOfMonths({ amount, months, total }: NonNullable<CategoryMonth['average']>): string {
  if (months === 1) return `Mjesec prije ovog potrošeno je ${formatKm(total)}. Raniji mjeseci još nisu upisani.`;
  return `U ${months} mjeseci prije ovog potrošeno je ${formatKm(total)}, to je prosječno ${formatKm(amount)} mjesečno.`.replace(/^U ([2-4]) mjeseci/, 'U $1 mjeseca');
}

/** "Od 1. do 27. decembra: 100,00 KM. Od 1. do 27. novembra: 80,00 KM." or "U novembru: … U oktobru: …" */
export function comparisonSentence(now: { until: string; amount: number }, before: { until: string; amount: number }, whole: boolean): string {
  return [now, before].map(({ until, amount }) => `${comparedWith(until, whole).replace(/^./, (letter) => letter.toUpperCase())}: ${formatKm(amount)}.`).join(' ');
}

/** How "Očekivano do kraja mjeseca" was counted, with the real numbers. */
export function expectedSentences({ total, expected, from: { rest, months }, budget, today }: { total: number; expected: number; from: NonNullable<Summary['selected']['expectedFrom']>; budget: Budget | null; today: string }): string[] {
  const day = Number(today.slice(8));
  const spent = `Do sada je potrošeno ${formatKm(total)}.`;
  const isLast = monthOf(addDays(today, 1)) !== monthOf(today);
  const list = months.map(({ month, amount }) => `${bs.months[Number(month.slice(5)) - 1]} ${formatKm(amount)}`).join(', ');
  const why = isLast
    ? 'Danas je zadnji dan mjeseca, pa se više ništa ne dodaje.'
    : months.length > 0
      ? `Poslije ${day}. u mjesecu obično dođe još ${formatKm(rest)} (${list}).`
      : `Ako nastaviš isto, do kraja mjeseca dođe još ${formatKm(rest)}. Računi nisu u toj procjeni, jer dolaze jednom mjesečno.`;
  return [`${spent} ${why}`, ...(budget ? [`To je ${(expected > budget.amount ? bs.home.overBudget : bs.home.underBudget)(formatKm(Math.abs(budget.amount - expected)))} od ${formatKm(budget.amount)}.`] : [])];
}

/** How "Danas možeš još" was counted, with the real numbers. */
export function budgetReasons({ amount, goal, spent, daysLeft, limit, state }: Budget): string[] {
  const km = formatKm;
  if (state.kind === 'spent') return [`Budžet je ${km(amount)}, a potrošeno je ${km(spent)}.`];
  if (state.kind === 'goal') return [`Od budžeta ${km(amount)} potrošeno je ${km(spent)}, pa ostaje ${km(state.left)}.`, goal > 0 ? `Za cilj uštede čuvaš ${km(goal)}, zato za danas ne ostaje ništa.` : 'To više nije dovoljno da se podijeli na preostale dane.'];
  const spentToday = state.kind === 'left' ? limit - state.today : limit + state.by;
  const before = spent - spentToday;
  const less = [goal > 0 && `${km(goal)} za cilj uštede`, before > 0 && `${km(before)} potrošenih prije danas`].filter(Boolean).join(' i ');
  return [
    `Budžet je ${km(amount)}.${less && ` Kad se oduzme ${less}, ostaje ${km(amount - goal - before)}.`} Za još ${dayCount(daysLeft)}, s današnjim, to je ${km(limit)} na dan.`,
    state.kind === 'left'
      ? spentToday > 0 ? `Danas je već potrošeno ${km(spentToday)}, pa ostaje ${km(state.today)}.` : 'Danas još ništa nije potrošeno.'
      : `Danas je potrošeno ${km(spentToday)}, a to je ${km(state.by)} više.${state.tomorrow === null ? '' : ` Ono što ostaje dijeli se na ${dayCount(daysLeft - 1)}, pa je od sutra ${km(state.tomorrow)} na dan.`}`,
  ];
}

/** "2026-12" -> "decembar 2026." */
export const monthName = (month: string) => `${bs.months[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}.`;

/** What a month was compared with: "od 1. do 27. novembra" for a part of it, "u novembru" for a whole one. */
export function comparedWith(until: string, whole: boolean): string {
  const month = Number(until.slice(5, 7)) - 1;
  return whole ? bs.expenses.inMonth(bs.monthsIn[month]!) : bs.expenses.untilDay(Number(until.slice(8)), bs.monthsOf[month]!);
}

/** "1 član", "3 člana", "5 članova" */
export function memberCount(count: number): string {
  const last = count % 10;
  const teen = count % 100 >= 11 && count % 100 <= 14;
  if (last === 1 && !teen) return `${count} član`;
  return `${count} ${last >= 2 && last <= 4 && !teen ? 'člana' : 'članova'}`;
}

/** "Danas", "Jučer", or "24.12.2026." */
export function dayLabel(date: string, today: string): string {
  if (date === today) return 'Danas';
  return date === addDays(today, -1) ? 'Jučer' : formatDate(date);
}

/** "Jučer, 26.12.2026." For the preview, where the day must be checked. */
export function dayWithDate(date: string, today: string): string {
  const label = dayLabel(date, today);
  return label === formatDate(date) ? label : `${label}, ${formatDate(date)}`;
}

/**
 * The public pages, the demo and the pictures of the app on them. Kept apart from "bs", which
 * is for the screens after login. Everything that doesn't work yet says "Uskoro".
 */
export const site = {
  soon: 'Uskoro',
  skip: 'Preskoči na sadržaj',

  nav: {
    label: 'Glavni meni',
    features: 'Mogućnosti',
    how: 'Kako radi',
    demo: 'Demo',
    login: 'Prijavi se',
    start: 'Započni',
    open: 'Otvori meni',
    close: 'Zatvori meni',
    privacy: 'Privatnost',
    terms: 'Uslovi',
    contact: 'Kontakt',
    home: 'Naslovna',
  },

  cta: { google: 'Započni uz Google', demo: 'Pogledaj demo', features: 'Pogledaj sve mogućnosti' },
  motion: { pause: 'Zaustavi kretanje', play: 'Nastavi kretanje', replay: 'Pusti ponovo' },

  footer: {
    pitch: 'Upiši troškove rečenicom i vidi gdje ti ode novac.',
    groups: { app: 'Aplikacija', start: 'Početak', about: 'Pravila i kontakt' },
    made: 'Napravljeno za Bosnu i Hercegovinu.',
  },

  home: {
    hero: {
      title: ['Troškovi u', 'jednoj rečenici'],
      text: 'Napišeš „gorivo 60 i kafa 2”, a mi od toga napravimo uredne troškove i pokažemo ti gdje ode novac.',
      picture:
        'Primjer iz aplikacije: rečenica „jučer burek 5 i kafa 2” postaje dva troška, Burek 5,00 KM i Kafa 2,00 KM.',
      sentence: 'jučer burek 5 i kafa 2',
    },
    strip: {
      label: 'Primjeri rečenica koje možeš napisati',
      sentences: [
        { text: 'gorivo 60', category: 'transport' },
        { text: '3 piva po 4', category: 'drinks' },
        { text: 'jučer ručak 12', category: 'food' },
        { text: 'struja 48,20', category: 'bills' },
        { text: 'u petak čizme 89', category: 'shopping' },
        { text: 'apoteka 16,30', category: 'health' },
        { text: 'kafa u Zagrebu 3 eura', category: 'drinks' },
        { text: 'pita 4 i jogurt 1,50', category: 'food' },
        { text: 'kino 12', category: 'entertainment' },
        { text: 'frizer 20', category: 'other' },
        { text: 'cigarete 7', category: 'tobacco' },
        { text: 'parking 3 marke', category: 'transport' },
      ],
    },
    basics: {
      title: ['Kratko napišeš,', 'jasno vidiš'],
      write: {
        title: 'Piši kao što pričaš',
        text: 'Može više troškova odjednom, i dan kad su bili. Prije čuvanja sve vidiš i popraviš šta treba.',
      },
      time: {
        title: 'Koliko je otišlo do sada',
        text: 'Danas, ova sedmica i razlika od prošlog mjeseca uvijek su na početnoj.',
        chart: 'Grafikon kroz mjesec',
      },
      categories: { title: 'Kategorije se slažu same', text: 'Kafa ide u „Kafa i piće”, gorivo u prijevoz. Ako nešto promaši, promijeniš.' },
      groups: { title: 'Zajednički troškovi', text: 'Napravi grupu, pošalji link i upisujte zajedno.' },
      devices: { title: 'Na telefonu i računaru', text: 'Otvoriš u pregledniku i nastaviš gdje je stalo. Ništa se ne instalira.' },
    },
    control: {
      title: ['Tvoji troškovi', 'ostaju tvoji'],
      privacy: {
        title: 'Privatno je privatno',
        text: 'Troškove iz svog privatnog prostora vidiš samo ti. Članovi grupe vide samo ono što je u grupi.',
      },
      list: {
        title: 'Cijela lista, red po red',
        text: 'Izaberi mjesec ili kategoriju, ispravi iznos, obriši višak. Svoje troškove preuzmeš kao CSV i otvoriš u Excelu.',
      },
    },
    reports: {
      title: ['Vidi kako ti', 'prolazi mjesec'],
      months: {
        title: 'Mjesec po mjesec',
        text: 'Vrati se na bilo koji raniji mjesec i vidi koliko je ukupno potrošeno i na šta.',
        points: [
          'Ukupno za dan, sedmicu i mjesec',
          'Svaki mjesec podijeljen po kategorijama',
          'Grafikon za šest mjeseci, ukupno i za svaku kategoriju',
        ],
      },
      categories: { title: 'Na šta najviše ode', text: 'Kategorije su poredane od najveće do najmanje, s iznosom i postotkom.' },
      budget: {
        title: 'Budžet i cilj uštede',
        text: 'Postaviš koliko želiš potrošiti i koliko ostaviti sa strane, a aplikacija ti kaže koliko još imaš na dan.',
      },
    },
    orbit: {
      title: ['Devet kategorija', 'za svaki dan'],
      text: 'Od hljeba do struje. Kad pišeš rečenicom, kategorija je već izabrana.',
      label: 'Kategorije',
    },
    people: {
      title: ['Za tebe, za dvoje', 'i za punu kuću'],
      label: 'Za koga je',
      one: { title: 'Za jednu osobu', text: 'Tvoj privatni prostor. Kafa, gorivo i sve što se inače zaboravi.' },
      couple: { title: 'Za par', text: 'Jedna grupa za ono što plaćate zajedno. Ostalo ostaje privatno.' },
      family: { title: 'Za porodicu', text: 'Namirnice, računi i škola na jednom mjestu, ko god da plati.' },
      flat: { title: 'Za cimere', text: 'Uz svaki trošak piše ko ga je upisao. Dugove među vama ne računa.' },
    },
    reviews: {
      title: ['Šta kažu ljudi', 'koji je koriste'],
      note: 'Samo u prijedlogu dizajna. Na javnoj stranici se ne vidi dok ne dodaš prave recenzije.',
      name: 'Ime korisnika',
      text: 'Ovdje dolazi prava recenzija',
      number: '00',
      numberLabel: 'Ovdje dolazi opis broja',
    },
    closing: { title: ['Počni od', 'današnje kafe'], text: 'Prijaviš se Google računom i upišeš prvu rečenicu. To je sve.' },
  },

  features: {
    title: ['Šta sve', 'možeš'],
    description: 'Pisanje troškova rečenicom, kategorije, budžet, cilj uštede, grupe i izvoz. I šta stiže uskoro.',
    intro: 'Ovo radi već sada. Na dnu je i ono što tek pravimo, da znaš šta dolazi.',
    now: 'Radi sada',
    later: ['Ovo tek', 'pravimo'],
    laterText: 'Još ne radi. Ovo je plan, pa se nešto može i promijeniti.',
    write: {
      title: 'Napiši rečenicu',
      text: 'Upiši šta je kupljeno i koliko je koštalo, redom kojim ti dođe.',
      points: ['Više troškova u jednoj rečenici', 'Danas, jučer, u petak ili tačan datum', 'Količina puta cijena, npr. „3 piva po 4”'],
    },
    preview: {
      title: 'Provjeri prije čuvanja',
      text: 'Ništa se ne sačuva samo. Prvo vidiš šta je pročitano i možeš promijeniti svako polje.',
      points: ['Iznos kojeg nema u tvom tekstu ostaje prazan', 'Ako neki broj ostane viška, najčešće te na to upozorimo'],
    },
    manual: {
      title: 'Ili upiši ručno',
      text: 'Kad ti je brže s poljima. Iznos može biti u markama ili eurima, a eure pretvaramo po kursu 1,95583.',
    },
    categories: { title: 'Kategorije', text: 'Devet ih je i poredane su po iznosu, pa odmah vidiš šta je najveće.' },
    totals: { title: 'Danas, sedmica, mjesec', text: 'Vidiš i da li trošiš više nego prošli mjesec, i koliko očekujemo do kraja ovog.' },
    list: {
      title: 'Lista koju možeš srediti',
      text: 'Prvo kategorije, a jednim dodirom i svi troškovi po danima.',
      points: ['Ispravi naziv, iznos, datum ili kategoriju', 'Obriši ono što ne treba', 'Prelistaj ranije mjesece'],
    },
    groups: {
      title: 'Grupe',
      text: 'Za kuću, stan ili put. Svi članovi vide troškove grupe i ko ih je upisao.',
      points: ['Pozivaš linkom koji važi 7 dana', 'Link možeš poništiti kad hoćeš', 'Tvoj privatni prostor niko iz grupe ne vidi'],
    },
    export: { title: 'Izvoz u CSV', text: 'Svoje privatne troškove i one iz grupa u kojima si preuzmeš u jednoj datoteci koju otvara Excel.' },
    account: { title: 'Brisanje profila', text: 'Obrišeš profil kad hoćeš, bez slanja zahtjeva. Biraš i da li se brišu tvoji troškovi iz grupa.' },
    budget: { title: 'Budžet', text: 'Vidiš koliko je ostalo do kraja mjeseca i koliko danas još možeš potrošiti.' },
    goal: { title: 'Cilj uštede', text: 'Kažeš koliko želiš trošiti manje, a mi ti iz tvojih troškova pokažemo gdje. Svaki prijedlog pomjeriš kako ti odgovara.' },
    soon: {
      receipt: { title: 'Slika računa', text: 'Slikaš račun iz trgovine, a stavke se upišu umjesto tebe.' },
      email: { title: 'Računi e-mailom', text: 'Proslijediš račun na svoju adresu i on te čeka da ga potvrdiš.' },
      voice: { title: 'Glasovni unos', text: 'Kažeš šta je potrošeno, a tekst se napiše sam.' },
    },
  },

  how: {
    title: ['Od rečenice', 'do cijelog mjeseca'],
    description: 'Kako rečenica postane trošak, šta aplikacija provjerava i odgovori na česta pitanja.',
    intro: 'Četiri koraka. Prva tri traju koliko i poruka prijatelju.',
    steps: [
      { title: 'Napišeš šta je potrošeno', text: 'Bez pravila i bez formulara. Dan ne moraš pisati ako je bilo danas.' },
      {
        title: 'Rečenica postane troškovi',
        text: 'Umjetna inteligencija nam pomaže da pročitamo rečenicu i nađemo stavke i iznose. Množenje, datume i pretvaranje eura radi naš kod, i on provjerava da li iznos stvarno stoji u tvom tekstu.',
      },
      { title: 'Provjeriš i sačuvaš', text: 'Popraviš šta treba, pa klikneš „Sačuvaj”. Prije toga se ništa ne upisuje.' },
      { title: 'Vidiš cijeli mjesec', text: 'Koliko je potrošeno, na šta, i svaki trošak posebno.' },
    ],
    examples: {
      title: ['Kako možeš', 'pisati'],
      text: 'Ovo su samo primjeri. Piši onako kako ti je prirodno.',
      write: 'Napišeš',
      get: 'Dobiješ',
      rows: [
        { write: '3 piva po 4', get: '3 × 4,00 = 12,00 KM' },
        { write: 'jučer ručak 12', get: 'Ručak, 12,00 KM, jučerašnji datum' },
        { write: 'burek 5 i po', get: 'Burek, 5,50 KM' },
        { write: 'žvake 80 feninga', get: 'Žvake, 0,80 KM' },
        { write: 'kafa 2 eura', get: 'Kafa, 3,91 KM' },
        { write: 'kafa 2, kino', get: 'Kafa, 2,00 KM. Kino bez iznosa, koji upišeš' },
      ],
    },
    questions: {
      title: ['Česta', 'pitanja'],
      list: [
        {
          q: 'Šta ako pogrešno pročita rečenicu?',
          a: 'Zato uvijek prvo vidiš pregled. Svako polje možeš promijeniti, trošak možeš ukloniti, a tvoj tekst ostaje dok ne sačuvaš.',
        },
        {
          q: 'Moram li pisati „KM”?',
          a: 'Ne. Broj bez valute znači marke. Ako napišeš eure, pretvorimo ih u marke. Druge valute ne pretvaramo, pa iznos upišeš u markama.',
        },
        { q: 'Mogu li upisati trošak od prošle sedmice?', a: 'Da. Napiši dan ili datum, npr. „u petak” ili „24.12.”, ili izaberi datum u pregledu.' },
        { q: 'Ko vidi moje troškove?', a: 'Ono što je u privatnom prostoru vidiš samo ti. Ono što upišeš u grupu vide svi članovi te grupe.' },
        {
          q: 'Šta se dešava s tekstom koji napišem?',
          a: 'Umjetna inteligencija pomaže da ga pročitamo, pa ga za to šaljemo izvan aplikacije. Najviše jednom sedmično, kad otvoriš „Uštedi”, šaljemo i cilj, izračunate iznose i nazive stavki iz prijedloga, da ti napišemo savjet. Ne šaljemo tvoje ime ni email, a ručni unos ne šalje ništa. Kome šaljemo i šta čuvamo piše na stranici Privatnost.',
        },
        { q: 'Računa li ko kome duguje u grupi?', a: 'Ne. Grupa pokazuje šta je potrošeno i ko je upisao, ali ne dijeli račune.' },
        { q: 'Povezuje li se s mojom bankom?', a: 'Ne. U aplikaciji je samo ono što upišeš.' },
        {
          q: 'Mogu li slikati račun ili izgovoriti trošak?',
          a: 'Još ne. Slike računa, računi e-mailom i glasovni unos označeni su sa „Uskoro” dok ne prorade.',
        },
        {
          q: 'Trebam li instalirati aplikaciju?',
          a: 'Ne. Otvori je u pregledniku na telefonu ili računaru i prijavi se istim Google računom.',
        },
        {
          q: 'Kako da odem i ponesem podatke?',
          a: 'U profilu preuzmeš CSV sa svojim troškovima, a zatim obrišeš profil. Privatni troškovi se tada trajno brišu. CSV preuzmi prije nego što napustiš grupu, jer poslije u njemu nema troškova iz te grupe.',
        },
      ],
    },
  },

  login: {
    title: 'Drago nam je da si tu',
    description: 'Prijava i registracija jednim Google dugmetom.',
    text: 'Isto dugme je i za prijavu i za prvi dolazak.',
    button: 'Nastavi uz Google',
    google: 'Od Googlea uzimamo samo tvoje ime, email i oznaku računa, a lozinku nikad ne vidimo.',
    agree: ['', 'Uslovi', ' i ', 'Privatnost', ' su još nacrt, ali možeš pročitati šta radimo s podacima.'],
    errorTitle: 'Prijava nije uspjela',
    problems: {
      greska: 'Nešto je pošlo po zlu između nas i Googlea. Pokušaj ponovo.',
      otkazana: 'Prijava je prekinuta prije kraja. Kad želiš, probaj opet.',
      'nije-podesena': 'Prijava na ovom serveru još nije podešena, pa trenutno ne radi. Možeš pogledati demo.',
      'nije-na-spisku': 'Ovaj Google račun nema pristup. Aplikaciju za sada koriste samo osobe koje smo pozvali. Ako imaš i drugi Google račun, probaj njime. Demo može pogledati svako.',
    } satisfies Record<LoginProblem, string> as Record<string, string | undefined>,
    first: {
      title: 'Prvi put?',
      steps: ['Izabereš svoj Google račun.', 'Dobiješ prazan privatni prostor.', 'Napišeš prvu rečenicu, npr. „kafa 2”.'],
    },
    demo: 'Prvo bih da pogledam demo',
  },

  welcome: {
    title: 'Prva dobrodošlica',
    greeting: (name: string) => `Zdravo, ${name}`,
    text: 'Ovo je tvoj privatni prostor. Prazan je i vidiš ga samo ti.',
    ask: 'Šta je danas potrošeno?',
    hint: 'Izaberi primjer ili napiši svoje. Prije čuvanja sve provjeriš.',
    examples: ['kafa 2', 'gorivo 60', 'jučer ručak 12'],
    later: 'Preskoči, idem na početnu',
    group: 'Troškove dijeliš s nekim? Grupu možeš napraviti kasnije.',
    note: 'Ovo je samo izgled. Ništa se ne čuva.',
  },

  contact: {
    title: ['Piši', 'nam'],
    description: 'Kako da nas dobiješ.',
    text: 'Nešto ne radi, nešto fali ili imaš pitanje? Javi se.',
    email: 'Email',
    placeholder: 'ovdje dolazi email adresa',
    placeholderNote: 'Adresa još nije dodana, pa poruku za sada ne možeš poslati.',
    topicsTitle: 'Da ti brže pomognemo',
    topics: [
      { title: 'Nešto ne radi', text: 'Napiši šta si htio ili htjela uraditi, šta se desilo i koji telefon ili preglednik koristiš.' },
      { title: 'Pogrešno pročitana rečenica', text: 'Pošalji rečenicu i šta je trebalo da ispadne. Slobodno promijeni iznose.' },
      { title: 'Prijedlog', text: 'Reci šta ti fali i kad bi ti to trebalo.' },
      { title: 'Tvoji podaci', text: 'CSV i brisanje računa imaš u profilu. Za sve ostalo piši s emaila kojim se prijavljuješ.' },
    ],
    safe: 'Ne šalji nam lozinke, brojeve kartica ni slike računa.',
    before: 'Možda je odgovor već tu',
  },

  notFound: {
    title: ['Ove stranice', 'nema'],
    text: 'Link je možda star ili je negdje pobjeglo slovo.',
    item: 'Tražena stranica',
    detail: 'Nije pronađena',
    home: 'Na početak',
    demo: 'Pogledaj demo',
  },

  demo: {
    title: 'Demo',
    description: 'Isprobaj aplikaciju bez prijave, s izmišljenim podacima.',
    banner: 'Demo s izmišljenim podacima. Ništa se ne čuva.',
    exit: 'Izađi iz dema',
    reset: 'Kreni ispočetka',
    addTitle: 'Dodaj trošak',
    choose: 'Drugi primjeri',
    chosen: 'Napiši troškove',
    show: 'Pokaži troškove',
    own: 'Svoje rečenice pišeš kad se prijaviš.',
    previewText: 'Još ništa nije sačuvano.',
    seeHome: 'Vidi na početnoj',
    another: 'Još jedan primjer',
    real: 'Želiš upisati svoje troškove?',
    sentences: {
      two: 'jučer burek 5 i kafa 2',
      times: '3 piva po 4',
      fuel: 'gorivo 60',
      friday: 'u petak pizza 14 i 2 soka po 3',
      euro: 'ručak 12 eura',
      missing: 'kafa 2, kino',
    },
    items: { burek: 'Burek', coffee: 'Kafa', beer: '3 piva', fuel: 'Gorivo', pizza: 'Pizza', juice: '2 soka', lunch: 'Ručak', cinema: 'Kino' },
  },

  /** Inside the pictures of the app, the demo and the design previews. */
  app: {
    budget: 'Budžet',
    left: 'Ostalo',
    daysLeft: (days: number) => `još ${days} dana`,
    goal: (amount: string) => `Cilj ${amount}: možeš potrošiti `,
    perDay: ' na dan',
    spent: 'Potrošeno',
    spentByCategory: 'Potrošeno po kategorijama',
    today: 'Danas',
    placeholder: 'npr. kafa 3 KM, gorivo 60',
    name: 'Naziv',
    total: 'Ukupno',
    times: (quantity: number, price: string) => `${quantity} × ${price}`,
    invite: 'Link za poziv',
    inviteUntil: 'Važi do 03.01.2027.',
    link: '/poziv/primjer',
    monthsLabel: 'Ukupno po mjesecima, od jula do decembra',
    suggestion: 'Kafa vani: dva puta sedmično manje',
    receipt: 'Račun iz trgovine',
    waiting: 'Na čekanju',
    invoice: 'Račun za struju',
    listening: 'Slušam…',
    file: 'troskovi.csv',
    groups: {
      couple: 'Nas dvoje',
      family: 'Kuća',
      flat: 'Stan',
      trip: 'Stan 14',
      people: { amra: 'Amra', emir: 'Emir', lejla: 'Lejla', dino: 'Dino' },
    },
    items: {
      rent: 'Kirija',
      groceries: 'Namirnice',
      power: 'Struja',
      dinner: 'Večera',
      internet: 'Internet',
      school: 'Sveske',
      cleaning: 'Deterdžent',
      milk: 'Hljeb i mlijeko',
      coffee: 'Kafa',
      fuel: 'Gorivo',
      cinema: 'Kino',
    },
  },
};

/**
 * Drafts, written only from what the code does. [[...]] marks a gap that the owner or a lawyer
 * must fill in. When the code changes what it stores, sends or deletes, change this text too.
 */
export const legal = {
  draft: 'Nacrt',
  draftText: 'Ovo je nacrt i još ne važi. Mjesta u uglastim zagradama treba dopuniti, a cijeli tekst treba pregledati pravnik.',
  date: 'Stanje aplikacije na dan 27.12.2026.',
  contents: 'Na ovoj stranici',
  lawyerTitle: 'Šta pravnik treba provjeriti',
  privacy: {
    title: 'Privatnost',
    description: 'Koje podatke čuvamo, kome ih šaljemo i kako ih obrišeš.',
    short: [
      'Čuvamo ono što upišeš i osnovne podatke iz Google računa.',
      'Rečenice koje pišeš čita Claude, model firme Anthropic. Najviše jednom sedmično, kad otvoriš „Uštedi”, napiše i „Naš savjet”. Uz to ne šaljemo tvoje ime ni email.',
      'Nema oglasa ni alata za praćenje posjeta.',
      'Podatke možeš preuzeti, a profil obrisati, kad god hoćeš.',
    ],
    sections: [
      { id: 'ko', title: 'Ko vodi aplikaciju', text: ['Za tvoje podatke odgovara [[naziv firme ili ime osobe, adresa, ID broj]]. Za pitanja o podacima piši na [[email adresa]].'] },
      {
        id: 'sta',
        title: 'Šta čuvamo',
        text: ['Samo ono što je potrebno da aplikacija radi:'],
        list: [
          'Iz Google računa: ime, email adresu i stalnu oznaku računa. Ime i email osvježimo pri svakoj prijavi. Sliku profila ne čuvamo.',
          'O tvom profilu ovdje: kad je napravljen i koji ti je prostor zadnji bio otvoren.',
          'Troškove: naziv, iznos, valutu, kategoriju, datum, način unosa i vrijeme kad su dodani i mijenjani.',
          'Grupe: ime grupe, ko je vlasnik, ko su članovi, kad su ušli i kad je grupa napravljena. Od linka za poziv čuvamo šifrirani otisak, kad je napravljen, dokle važi i da li je i kad poništen. Sam link ne čuvamo.',
          'Prijave: šifrirani otisak prijave, kad je počela, kad je zadnji put korištena i kad ističe.',
          'Zapisnik čitanja rečenica i pisanja savjeta: ko je to tražio i kada, koji model, koliko je teksta obrađeno, cijenu, trajanje i ishod. Sam tekst nije u zapisniku.',
        ],
      },
      {
        id: 'zasto',
        title: 'Zašto',
        text: [
          'Podaci iz Google računa služe da te prepoznamo i da članovi grupe znaju ko je šta upisao. Troškovi služe za liste i zbirove. Zapisnik čitanja služi da ograničimo broj čitanja i troškove aplikacije.',
          'Pravni osnov za obradu: [[dopunjava pravnik]].',
        ],
      },
      {
        id: 'citanje',
        title: 'Čitanje rečenica',
        text: [
          'Kad pošalješ tekst iz polja „Napiši troškove”, šaljemo ga firmi Anthropic, čiji model Claude vrati prijedlog troškova. Šaljemo samo taj tekst i naša uputstva. Ne šaljemo tvoje ime, email, grupe ni druge troškove. Ako u rečenicu napišeš nečije ime ili drugi lični podatak, i to ide s tekstom.',
          'Rečenicu ne čuvamo u svojoj bazi. Čuvaju se samo troškovi koje potvrdiš. Koliko dugo Anthropic čuva tekst i u kojoj ga zemlji obrađuje: [[provjeriti ugovor i uslove]].',
          'Kad otvoriš stranicu „Uštedi” i prošla je bar sedmica od zadnjeg savjeta, šaljemo istoj firmi cilj, izračunate iznose i nazive stavki iz naših prijedloga, npr. „Kafa”, a ona vrati tekst za „Naš savjet”. Ne šaljemo pojedinačne troškove ni datume. Ako u nazivu stavke piše nečije ime, i ono ide s nazivom. Napisani savjet čuvamo uz prostor dok ga ne zamijeni novi ili dok se prostor ne obriše. Briše se i kad uz račun obrišeš i svoje troškove iz grupa. U grupi ga vide svi članovi.',
          'Ako ne želiš da se tekst šalje, koristi ručni unos i ne traži objašnjenje.',
        ],
      },
      {
        id: 'ko-vidi',
        title: 'Ko šta vidi',
        text: [
          'Troškove iz privatnog prostora ne vidi nijedan drugi korisnik. U grupi svi članovi vide sve troškove grupe i ime osobe koja ih je dodala. Tvoj email članovi ne vide.',
          'Ko ima važeći link za poziv i prijavi se, vidi ime grupe i ime vlasnika prije nego što uđe.',
          'Osoba koja održava server tehnički može pristupiti bazi. Ko je to i pod kojim uslovima: [[dopuniti]].',
        ],
      },
      {
        id: 'drugi',
        title: 'Kome šaljemo podatke',
        list: [
          'Google, da te prijavi. Google zna da se prijavljuješ u ovu aplikaciju.',
          'Anthropic, da pročita rečenicu ili napiše savjet za uštedu, kako je opisano iznad.',
          'Server i baza: [[naziv i zemlja firme kod koje je aplikacija smještena]].',
        ],
      },
      {
        id: 'kolacici',
        title: 'Kolačići',
        text: ['Koristimo samo dva kolačića i oba su potrebna za prijavu:'],
        list: [
          '„session” te drži prijavljenim. Prijava prestaje poslije 30 dana bez korištenja, a najkasnije poslije 180 dana.',
          '„login” postoji najviše 10 minuta, dok traje prijava preko Googlea.',
        ],
      },
      {
        id: 'koliko',
        title: 'Koliko dugo',
        list: [
          'Privatni troškovi ostaju dok ih ne obrišeš ili ne obrišeš profil. Obrisan trošak se odmah briše iz baze.',
          'Troškovi u grupi ostaju i kad odeš iz nje ili obrišeš račun, osim ako pri brisanju računa izabereš da se obrišu i oni. Nestaju i kad vlasnik obriše grupu.',
          'Tvoje izbore na stranici „Uštedi” („Prihvatam” i „Preskoči”) pamti samo tvoj preglednik, bez naziva i iznosa. Ne šalju se nama, a nestaju kad obrišeš podatke preglednika.',
          'Link za poziv važi 7 dana. Zapis o njemu ostaje dok postoji grupa.',
          'Stari zapis o prijavi brišemo kad se odjaviš, a istekle kad se sljedeći put prijaviš.',
          'Zapisnik čitanja ostaje i poslije brisanja profila, ali bez veze s tobom. Rok: [[odrediti]].',
          'Rezervne kopije: [[opisati kad budu uvedene i koliko se čuvaju]].',
        ],
      },
      {
        id: 'brisanje',
        title: 'Brisanje profila',
        text: [
          'Profil brišeš na dnu stranice „Profil”. Tada se trajno brišu privatni prostor sa svim troškovima, tvoji podaci iz Google računa i prijave na svim uređajima.',
          'Troškovi iz grupa ostaju pod imenom „Bivši član”, da se zbirovi drugih ne promijene. Ako označiš „Obriši i moje troškove iz grupa”, brišu se i oni, i u grupama iz kojih si otišao ili otišla.',
          'Grupu čiji si vlasnik preuzima član kojeg izabereš. Ako nema drugih članova, grupa se briše.',
        ],
      },
      {
        id: 'prava',
        title: 'Tvoja prava',
        text: [
          'Svoje privatne troškove i troškove u grupama u kojima si možeš sam ili sama ispraviti, obrisati i preuzeti kao CSV.',
          'Kad odeš iz grupe, svoje troškove u njoj više ne možeš vidjeti, mijenjati ni preuzeti, a može ih mijenjati i brisati vlasnik grupe. Zato CSV preuzmi prije odlaska. Obrisati ih tada možeš samo zajedno s profilom.',
          'Za ostala pitanja o podacima piši na [[email adresa]].',
          'Koja prava imaš po zakonu, rok za odgovor i kome se možeš žaliti: [[dopunjava pravnik]].',
        ],
      },
      {
        id: 'sigurnost',
        title: 'Kako ih čuvamo',
        text: [
          'Kod svakog zahtjeva provjeravamo da li imaš pristup prostoru. Kolačić prijave ne mogu čitati skripte na stranici. U zapisnike grešaka ne upisujemo troškove ni ono što si napisao ili napisala.',
          'Adresu tvog uređaja (IP) koristimo kratko, u memoriji, da ograničimo prevelik broj zahtjeva. Šta bilježi firma kod koje je server: [[provjeriti]].',
        ],
      },
      { id: 'izmjene', title: 'Izmjene', text: ['Kad se nešto bitno promijeni, npr. kad dodamo slike računa ili račune e-mailom, promijenit ćemo i ovu stranicu. Kako te obavještavamo: [[odrediti]].'] },
    ],
    lawyer: [
      'Ko je odgovoran za podatke i da li treba prijaviti obradu ili imenovati odgovornu osobu.',
      'Koji zakon važi: propisi BiH o zaštiti ličnih podataka i, za korisnike iz EU, GDPR.',
      'Pravni osnov za svaku vrstu podataka, posebno za slanje teksta firmi Anthropic.',
      'Ugovor o obradi podataka s firmom Anthropic i s firmom za server, i prenos u druge zemlje.',
      'Rokovi čuvanja za zapisnik čitanja, pozive i rezervne kopije.',
      'Da li je u redu da troškovi u grupi ostanu pod „Bivši član” poslije brisanja profila.',
      'Da li osoba koja je otišla iz grupe mora moći preuzeti ili obrisati svoje troškove u njoj, bez brisanja profila.',
      'Najniža dob korisnika i podaci o zdravlju koji se mogu vidjeti iz troškova, npr. lijekovi.',
      'Tekst o pravima korisnika, rok za odgovor i nadležna agencija.',
      'Da li je za dva potrebna kolačića dovoljno obavještenje bez pristanka.',
    ],
  },
  terms: {
    title: 'Uslovi',
    description: 'Šta aplikacija radi, šta ne radi i šta se očekuje od tebe.',
    short: [
      'Aplikacija služi za praćenje troškova koje sam ili sama upišeš.',
      'Prije čuvanja provjeri iznose, jer čitanje rečenice može pogriješiti.',
      'U grupu upisuj samo ono što članovi smiju vidjeti.',
      'Možeš otići kad želiš. Troškove prije toga preuzmi kao CSV.',
    ],
    sections: [
      { id: 'ko', title: 'Ko nudi aplikaciju', text: ['Money Tracker vodi [[naziv firme ili ime osobe, adresa, ID broj]]. Prijavom prihvataš ove uslove.'] },
      {
        id: 'sta',
        title: 'Šta aplikacija radi',
        text: [
          'Upisuješ troškove rečenicom ili ručno, razvrstavaš ih po kategorijama, gledaš zbirove i dijeliš troškove s grupom.',
          'Aplikacija nije banka, ne izvršava plaćanja, ne računa dugove među članovima i ne daje finansijske, porezne ni pravne savjete. Ono što je označeno sa „Uskoro” još ne postoji i ne obećavamo kad će biti gotovo.',
        ],
      },
      {
        id: 'racun',
        title: 'Tvoj račun',
        text: ['Za prijavu ti treba Google račun s potvrđenim emailom. Čuvaj pristup tom računu, jer ko ga ima može ući i ovdje. Najniža dob za korištenje: [[odrediti]].'],
      },
      {
        id: 'citanje',
        title: 'Čitanje rečenica',
        text: [
          'Rečenice čitamo automatski, pa se može desiti greška. Zato prije čuvanja uvijek vidiš pregled. Ono što potvrdiš smatra se tvojim unosom.',
          'Broj čitanja po danu i dužina teksta su ograničeni. Čitanje se može i privremeno isključiti kad se potroši mjesečni iznos za cijelu aplikaciju. Ručni unos tada i dalje radi.',
        ],
      },
      {
        id: 'grupe',
        title: 'Grupe',
        list: [
          'Svi članovi vide sve troškove grupe i ko ih je dodao.',
          'Vlasnik poziva i uklanja članove, mijenja ime i može obrisati grupu sa svim troškovima.',
          'Ko ima važeći link za poziv, može ući. Šalji ga samo ljudima koje želiš u grupi.',
          'Kad napustiš grupu, tvoji troškovi ostaju u njoj s tvojim imenom, a ti ih više ne vidiš. Vlasnik ih tada može mijenjati i brisati.',
        ],
      },
      {
        id: 'ponasanje',
        title: 'Šta nije dozvoljeno',
        list: [
          'Pokušavati doći do tuđih podataka ili zaobići ograničenja.',
          'Slati automatske zahtjeve koji opterećuju aplikaciju.',
          'Upisivati tuđe lične podatke bez njihovog znanja.',
        ],
      },
      { id: 'cijena', title: 'Cijena', text: ['Aplikacija trenutno nema plaćanja. Da li će tako ostati i kako se najavljuje promjena: [[odrediti]].'] },
      {
        id: 'odgovornost',
        title: 'Rad i odgovornost',
        text: [
          'Aplikacija se još razvija, pa se može desiti da neko vrijeme ne radi ili da se nešto promijeni. Povremeno preuzmi CSV ako su ti podaci važni.',
          'Granice odgovornosti: [[dopunjava pravnik]].',
        ],
      },
      {
        id: 'kraj',
        title: 'Prestanak',
        text: ['Profil možeš obrisati u svakom trenutku. Kad mi možemo zatvoriti nečiji profil i kako to najavljujemo: [[odrediti]].'],
      },
      { id: 'zakon', title: 'Zakon i sporovi', text: ['Mjerodavno pravo, nadležni sud i način rješavanja žalbi: [[dopunjava pravnik]].'] },
      { id: 'izmjene', title: 'Izmjene uslova', text: ['Kako objavljujemo izmjene i od kada važe: [[odrediti]]. Pitanja šalji na [[email adresa]].'] },
    ],
    lawyer: [
      'Ko nudi uslugu i koje podatke o firmi zakon traži na stranici.',
      'Da li prijava preko dugmeta, uz link na uslove, važi kao prihvatanje.',
      'Najniža dob i pristanak roditelja.',
      'Granice odgovornosti, posebno za pogrešno pročitane iznose i izgubljene podatke.',
      'Zaštita potrošača: žalbe, izmjene uslova i prestanak usluge.',
      'Pravila za zatvaranje računa i grupa, i šta tada biva s podacima drugih članova.',
      'Mjerodavno pravo i nadležni sud, i za korisnike izvan BiH.',
      'Prava na ime Money Tracker i znak aplikacije.',
      'Uslovi firmi čije usluge koristimo, a koje moramo prenijeti korisnicima.',
    ],
  },
};
