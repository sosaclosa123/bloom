# Bloom: full project summary (read this + CLAUDE.md, not old chats)

CLAUDE.md = the rules to follow. This file = what exists, why, what the owner
already chose or rejected, known pitfalls, and how to test. Keep it short and
up to date when something important changes.

## The product
- Pastel desktop calendar (Windows, Electron) made by the owner for his
  girlfriend. Two users: owner (English Windows), girlfriend (Hebrew Windows,
  plays full-screen games). App UI in English or Hebrew (RTL).
- Install: `Bloom-Setup-X.Y.Z.exe` from GitHub Releases (repo
  `sosaclosa123/bloom`, public). Every push to `main` = new release; installed
  apps auto-update. Starts with Windows, lives in the tray.
- Sync: Firebase project `bloom-cff50` (free plan), email login, a shared
  "space" for the couple. Private items sync only to the owner's own area.
- Data on disk: `%APPDATA%\Bloom\bloom-data.json` (+ `backups\`, `sounds\`).
  Program: `%LOCALAPPDATA%\Programs\Bloom`.

## Features (where to look)
- **Calendar** (`MonthView`, `WeekView`, `YearView`, `Header`): Month / Week /
  Year. Day squares with event pills, busy dot (green/yellow/red), Hebrew
  dates ("ט״ז בכסלו", toggle in top bar), holidays (@hebcal, Jewish/Christian),
  countdown labels, day headline (handwritten font: Caveat EN, Gveret Levin
  HE), chips (to-dos "1/3" opens a to-do popover above it; notes icon opens
  the note popover; bell). Hover buttons: sticker + note (always on top).
  Fit logic folds events into "+N more" and tightens in 3 levels so text is
  never cut (re-measures after fonts load). Year view: month color menu
  (wheel, pastel-only, hex). Clock pill (time · date) in top bar.
  Week view (Dec 2026) = agenda list, not an hour grid (owner chose; the
  grid's 7 narrow columns cut names on the phone): PC 7 day columns, phone
  one day per row. Check: `qa/run.sh week.cjs`.
- **Events** (`editors.tsx`): title, color, all-day, start/end, notify
  (number 1-60 + unit up to months, up to 20), sound (collapsed), shared
  toggle, repeat none/daily/weekly/monthly/yearly/Hebrew-yearly + "every N".
- **Stickers** (`Stickers.tsx`, `stickerDesigns.ts`): ~50 SVG stickers, drag,
  resize, rotate, lock. Repeating stickers ride on an event (`event.stickers`,
  `from`, `skip`), switch "Repeat with …" on by default; edits ask "Only this
  day / All days".
- **Notes**: rich text with highlight brush (yellow, ==mark==), note popover.
- **Scheduled** (`Pages.tsx` UpcomingPage): "Coming up" (30 days, one-time
  items by day + each repeating event once on its next date with an "Every …"
  pill) | "Repeating" list. Re-checks every minute.
- **Countdowns**: cards with sticker art, yearly option, shown on calendar.
- **Wallet** (`Wallet.tsx`, `shared/money.ts`): Mine | Shared pages. Monthly
  limit vs spent, quick "What did you buy?", spending list, This-year card
  (12 bars), repeating payments & subscriptions (history per payment, price
  changes "from now on", cancelled shown dimmed with red X next month),
  savings goals (banknote-green fill; shared goals = per-person deposits).
  Layout C: two columns scrolling separately. Numbers font: Outfit.
  Settings "Wallet month": From the 1st | From the 10th (10th to the 9th,
  like a card charged on the 10th; owner, Dec 2026): `periodOf` /
  `periodKeyFor` in money.ts, the name + "10 Dec – 9 Jan" under it, the
  year = its 12 Wallet months. QA: `qa/run.sh wallet-month.cjs`.
- **Health** (heart tab, `Health*.tsx`, `shared/health.ts`): see CLAUDE.md.
  Always private; per-PC switches Health / IBD, default off.
- **Kitchen** (Health sub-tab, `Kitchen.tsx`, `KitchenRecipe.tsx`,
  `kitchenCore.tsx`, `shared/kitchen.ts`, data `src/data/recipes*.ts` +
  `ingredients.ts`): 201 original kosher recipes, nutrition from the MoH
  data, no AI. Main page = Breakfast / Lunch / Dinner chips -> one idea per
  meal still ahead (‹ Back / Other ›, must be ready in time, meat/dairy
  waits respected) + day total; tools Recipes / Plan / Shopping / Taste.
  Recipes = tiles with a drawn picture per dish (`src/data/dishPics.ts` +
  kit `dishKit.ts`), category chips (several at once), sort, search that
  says why a dish matched, I'm craving / My fridge. Recipe window =
  Ingredients | Steps, Meals −/+, "I have it" ticks -> "Add N to Shopping",
  sticker + ⓘ + ⋯ (Swap for… / Never suggest) per ingredient, my note,
  "Cooked N×", ♥ · Plan · I ate it · Cook it (Cook mode: big steps +
  timers, logs to Food). Own recipes also show in Food > My meals.
- **Kitchen brands** (phase 6, Dec 2026; `src/shared/products.ts`, data
  `src/data/products.ts`, drawings `src/data/productPics.ts`, window
  `KitchenProducts.tsx`): ⓘ on a branded ingredient = the product used in
  the recipe + every main Israeli brand (tile with its drawn pack and "meal
  N (±x)"), the tapped brand's label, ★ Healthier + the reason, "Use it"
  (saved per account, changes every dish total / shopping / search).
  Done: cottage, white cheese, labneh, feta, yogurt, milk, yellow cheese,
  mozzarella, tahini, silan, hummus, peanut butter, cornflakes, white pita,
  flour, tuna, whole wheat bread, olive oil, rice, pasta, crushed tomatoes,
  whole wheat couscous, green olives, canola oil, Dijon mustard, light
  mayonnaise, breadcrumbs, butter, quinoa, coconut cream, margarine, soy drink, parmesan, puff pastry (34 ingredients, 97 products).
  Numbers = EXACTLY as printed on the pack (read from the label photos on
  Open Food Facts or the official GS1 Israel 360° photos on Victory's
  site, never anyone's typed numbers: they had mistakes); a value
  the label leaves out shows "—" and is never a reason. Healthier pick =
  Nutri-Score points + additives, only with a real label difference
  (`healthierThan`, `whyBetter`; fairness rules in CLAUDE.md). Recipes
  search: Dishes | Products. Owner's rule (Dec 15): only brands with a real
  readable label; no info = not used. Not possible so far: oats, tomato
  paste, bulgur (one sane label only), ptitim, canned chickpeas,
  reduced-sodium soy sauce, honey (one brand each), stock (only powders). A label
  that is impossible for the food (Master Chef Dijon: fiber 13 g) is not used.
- **Reminders** (`electron/scheduler.ts`, `popup.tsx`, `AlertCards.tsx`):
  popup never takes focus + Windows toast. Game mode (`electron/gameMode.ts`):
  D3D full-screen/presentation, or a non-maximized window covering the
  monitor; while gaming reminders wait silently, her sound plays at 65%.
- **Startup "Coming up" window** (`glance.tsx`): at login, next 5 events,
  mini day squares, on the Start button side (RTL Windows -> right).
- **Settings**: language, theme, text size, currency, week start, holidays,
  game mode, sounds, start with Windows, tray, startup window, backups folder,
  Health switches, account/sync.
- **Look**: "Earth & clay" month palette with 4-day blends, identical light
  and dark calendar, day lines = darker shade of each day, season particles
  (top bar + blurred backdrop, calendar follows shown month), logo = cream "b"
  with blush leaf on sage.

## Owner's choices (don't re-propose rejected options)
- Wants: short answers, question window, low-res demo before any design
  change, ~10 options when asking for ideas, very high QA.
- Fonts: hates "vintage" serif for numbers/titles in new UI -> Outfit.
  Month titles in calendar still use Fraunces (not complained about).
- Emojis -> sticker art everywhere (countdowns, wallet).
- Scheduled: rejected boxed "pill window" sections and table layouts; wants
  the current row look; no separate Shared section (people icon is enough).
  Repeating bell reminders stay off Scheduled (asked Dec 2026: "keep as is").
- Palettes: no purple palettes; chose palette 3 (Earth & clay). Dark mode:
  rejected heavy gaps; chose thin darker lines (option A, shade of the day).
- Wallet: removed accounts/budgets/transactions; layout C; cancel button
  "Cancel subscription" / "בטל מנוי" (non-subscription: "Stop payment").
- Kitchen: NO AI, kosher only (never meat + dairy, no shellfish), no vegan
  meat substitutes, products available in Israel. Keep it MINIMAL (the first
  busy demo was rejected). Recipe window = demo 1; tiles 3 per row with a
  real picture per dish (demo D "B"); whole-day page = demo F.
- Android app: Android only, free APK (no Play Store). Built Nov 2026:
  phone layout "combo" calendar (owner picked from demos A/B/C: B by
  default, turning into A when a day is tapped; swipe down to close).

## Pitfalls already hit (and fixed)
- Hebrew Windows puts min/max/close at top-LEFT -> measured live
  (`windowControls.ts`); never assume a side.
- 1366x768 at 125% scaling: tiny day squares; hover buttons were under event
  pills (fixed with z-index); fit logic + tight levels.
- Fonts load late on slow PCs -> re-measure on `document.fonts` events.
- Electron with backgroundThrottling off reports a tray-hidden window as
  "visible" -> main sends `app:hidden`; animations pause.
- Day records could be shared from old versions -> `asPrivateDay`.
- CSS: `.a .b` doesn't match one element with both classes (use `.a.b`).
- Don't run prettier on whole files (huge diffs); edit surgically.
- Long-running `vite preview` gets killed by the session; `qa/run.sh` starts
  and stops it per run.
- Android v0.2.65 (first phone feedback): the CSP in `index.html` blocked
  api.github.com (update check looked "offline": add any new online host to
  connect-src); Android WebView scaled all text with the phone's font size
  (fixed with setTextZoom(100) in MainActivity); grid items in `.scrim` grew to
  their content's width (settings tabs, search) -> `minmax(0, 1fr)`; Health
  tile pop-ups hid under the bottom tabs; animations stuttered because of
  per-label fades, a full-screen blur and `toLocale*String` calls (slow; use
  cached `Intl.DateTimeFormat`, see calendarData.ts).
- Monthly->yearly switch used to keep charging monthly until the first yearly
  date; now old part ends after today, yearly starts at next payment.
- Kitchen: a class name used in two places (`.kt-meals` = the recipe
  window's meals stepper) squeezed the phone idea cards off screen -> the
  cards use `.kt-ideas`. A 12-hour hamin was suggested for lunch at 07:30 ->
  a dish must be ready by the meal + 90 min (`READY_SLACK_MIN`).
- 200 live SVG pictures (with the sticker filter) made the Recipes list
  scroll at ~35 fps on a slowed phone -> each picture is an image (drawn
  once), made lazily near the screen + the rest while idle.
- QA scripts that click fixed sample dates (19 Nov 2026) must fix the date
  (`p.clock.setFixedTime` keeps real timers; `clock.install` fakes them).

## QA tools (`qa/`)
- `qa/run.sh <script…>`: builds, serves on :4173, runs browser scripts.
- `clip-check.cjs`: every screen x EN/HE x sizes x 125/150% scaling with slow
  fonts; reports cut/hidden text (pill-title "…" is by design).
- `sticker-buttons.cjs` (QUICK=1 for one size): hover buttons clickable.
- `week.cjs` (QUICK=1 = medium text only): week agenda on PC + phone, EN/HE,
  light/dark, text sizes; rows + order, cut text, clicks.
- Desktop (after `npm run build`, run with `xvfb-run -a node qa/<file>`):
  `window-buttons.cjs` (buttons left/right x EN/HE), `reminder-fires.cjs`,
  `reminder-in-game.cjs`, `startup-window.cjs`.
- `sample-data.cjs`: shared sample data (today = Thu 19 Nov 2026 11:40).
- `texts.cjs` (phase-2 wording, cut text), `calendar3.cjs` (repeat until,
  Only this day / All days, all-day reminders, "Not done yet", past
  countdowns, all-day pop-up text with a fake clock; seeds data relative to
  the real today).
- `phase4.cjs` (water + drinks, 3 food pills + old "Treat" line, Kitchen
  waiting times saved, Wallet "Spent so far / Still to pay" + past-date goal;
  PC + phone, EN/HE, light/dark, large text), `backup-web.cjs` (phone-layout
  restore brings back deleted items + the visit document, Save has it).
  Desktop: `backup-electron.cjs` (Save + weekly copy carry the document,
  Restore through the real Settings buttons with stubbed file dialogs).

- Kitchen: `kitchen.cjs` (main page cards, Back/Other, chips, every tool
  window, categories), `recipe-window.cjs` (every recipe-window part, saved
  data, 320-1280 wide), `kt-nut-words.cjs` (nutrition boxes never split a
  word); desktop `kitchen-electron.cjs` (cook + log, EN/HE).
  `node qa/dish-sheet.cjs [from] [to] [height]` (PICK=…, DARK=1) = contact
  sheet of the dish pictures for drawing new ones.
- Brands: `brands.cjs` (every branded ingredient's window: numbers, badges,
  ★ pick, Use it saved + back, Escape, search; PC + phone, EN/HE, light/
  dark); `ONLY=ids node qa/product-sheet.cjs [h] [out]` (PHOTOS=dir, DARK=1,
  SMALL=1) = contact sheet of the pack drawings next to the photos.

## Timeline (short)
v0.1-0.2.x: core calendar, reminders + game mode, sync, auto-update, journal
(later removed), wallet v1 -> Year view, Hebrew dates, new logo, text size,
stickers + repeating stickers, notes popover, Wallet v2 (limit, payments,
goals, history), Scheduled redesign, countdown stickers, startup window,
window-buttons fix, privacy fix for day info, Health tab + IBD, automatic
backups (v0.2.47 at the time of writing), Android app (Capacitor, Nov 2026).
Dec 2026 audit round: bugs (phase 1), true texts (phase 2), calendar
(phase 3: repeat until, only this day / all days, all-day reminders at a
time, "When it starts", "Not done yet" to-dos, past countdowns; then bell
reminders got the same tools: every N, until, only this day / all days),
Health + Wallet (phase 4: food pills Meal / Snack / Drink + healthy dot,
drinks count as water, IBD food = same + next day, 7,000 steps, "Spent so
far / Still to pay", past goal date, kosher waiting times, Quick = 25 min,
restore brings back deleted items, every backup carries visit documents,
dead code removed: quick add, 125 unused texts), Kitchen (phase 5: new
recipe window, own recipes in My meals, recipe tiles + mixed filters + real
Taste filters, search that says why, whole-day page with an idea per meal,
a drawn picture for every dish).
