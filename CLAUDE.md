# Bloom: project notes

> Start here, then read `docs/HISTORY.md` (full summary: features, owner's
> past choices, pitfalls, QA tools in `qa/`). Don't re-read old chats.

A pastel desktop calendar for Windows, made for the owner's girlfriend.
Used daily by two people (owner: English Windows; she: **Hebrew Windows**).
Keep this file updated whenever something important changes.

## How to work with the owner
- **Short, simple answers.** Reading a lot is hard for them. Bullets, no walls of text.
- **Ask questions with the question window** (AskUserQuestion), not in plain text.
- **Design changes: show a low-res demo image first, then ask**, then build.
  Offer ~10 options when they ask for ideas.
- **High quality control, no bugs.** Test every change in the real app
  (browser + desktop/Electron), both languages, light/dark, several window
  sizes and Windows scaling. Look for cut/hidden text. Report honestly.
- Usage is limited: work efficiently; prefer one solid pass over many small ones.
- **Check-in pauses (owner's rule for big jobs):** about every 15-20 minutes
  of work, stop at a SAFE point and ask with AskUserQuestion "Continue?"
  (options: "Yes, continue" / "Yes, continue (after a break)"). Owner will say
  yes; the pause is only so usage doesn't run out mid-change.
  A safe point means: the code builds, tests pass, nothing half-edited;
  commit + push to the work branch (`claude/...`). Push to `main` (= a
  release) only when a finished, tested piece is ready, never a half-done one.
  Before each pause, update "In progress" below with a checklist (done / next
  step / any gotchas) so a new session can pick up exactly there.

## Stack
Electron + React 18 + TypeScript + Vite; esbuild for main/preload
(`scripts/build-electron.mjs`); vitest. Sync: Firebase (project `bloom-cff50`).
Auto-update: electron-updater from GitHub Releases.

- `src/shared/` pure logic (types, db + migrations, recurrence, alerts,
  holidays (@hebcal), money, schedule, health). Unit-tested; no DOM here.
- `src/ui/` React UI. `store.tsx` = state + save/del. `season.tsx` = month
  colors/particles. `Stickers.tsx` + `stickerDesigns.ts`. `Wallet.tsx`.
  Health: `Health.tsx` (page + settings), `HealthProfile.tsx` (questionnaire),
  `HealthCheckin.tsx`, `HealthCards.tsx` (meds/body/tests/visits),
  `HealthIbd.tsx`, `HealthTrends.tsx` (trends/flares/food), `HealthExtras.tsx`
  (goals, challenges, sticker book, monthly summary, doctor report), `healthUi.tsx`.
- **Android app** (Capacitor 8, `android/`, `capacitor.config.json`): same
  `src/` web code. `src/platform/android.ts` = phone storage (files),
  notifications, share sheet, updates; `src/ui/phone.tsx` + `src/theme/phone.css`
  = phone layout (everything scoped to `.phone`). Native helper:
  `android/app/src/main/java/app/bloom/calendar/BloomNativePlugin.java`.
  Plan/notes: `ANDROID_PLAN.md`.
- `src/glance.tsx` startup "Coming up" window. `src/popup.tsx` reminder popup.
- `electron/` main process: windows, tray, scheduler (fires reminders),
  game-mode detection, file store, updater.
- `src/i18n/strings.ts` all text, English + Hebrew (RTL). Every new string
  needs both.
- Theme tokens in `src/theme/tokens.css`; styles in `app.css`; animations
  `motion.css`. Font sizes use `calc(Npx * var(--fs-scale))`.

## Commands
- `npm run build` (typecheck + web + electron), `npx vitest run`
- Preview for browser tests: `npx vite preview --port 4173`
- Health redesign check: `qa/run.sh health-redesign.cjs` (Today, Food, Body,
  pills, Add food, Create meal + Eat; PC + phone, EN/HE, light/dark).
- Phone layout check: `qa/run.sh phone.cjs` (browser with `?phone`; EN/HE,
  light/dark, 360/412 wide; shots in `qa/shots/phone-*`),
  `phone-menus.cjs` (opens every menu/pop-up/window at 320/360/412 wide and
  fails if any part is off screen or covered), `phone-fps.cjs` (frame rate of
  the phone animations with the CPU slowed 4x).
- Kitchen checks: `qa/run.sh kitchen.cjs recipe-window.cjs kt-nut-words.cjs`,
  desktop `xvfb-run -a node qa/kitchen-electron.cjs`; dish pictures
  contact sheet: `node qa/dish-sheet.cjs` (see docs/HISTORY.md).
- Electron tests: Playwright `_electron`, `xvfb-run`, env `BLOOM_USER_DATA`
  for a temp data folder; `--hidden` = launched at login, `--glance` forces
  the startup window.

## Release
Push to `main` = new release. CI (`.github/workflows/build.yml`) builds
`Bloom-Setup-X.Y.<run>.exe` + `latest.yml` and publishes the GitHub release;
installed apps auto-update. The `android` job builds `Bloom-X.Y.<run>.apk`
(signed with the key in GitHub secrets `ANDROID_KEYSTORE_BASE64` +
`ANDROID_KEYSTORE_PASSWORD`; never change the key or phones can't update)
and `android-release` attaches it to the same release. No Android SDK in the
cloud container: test APK builds with workflow_dispatch on the work branch. Commit messages: clear "what + why".

## Rules decided with the owner (don't break these)
- **Private by default.** Sharing is opt-in per item.
- **Security rules** (`firebase/firestore.rules`) are NOT deployed by CI: the
  owner pastes them in the Firebase console (Firestore → Rules → Publish).
  A full couple space is invisible to outsiders (get only for members or
  while it has < 2 members); a join to a full space reads as "full".
- **Data follows the account** (owner's rule): signed in = that account's
  data (calendar, Health, Wallet, everything synced) on any PC; signed out =
  this computer's own offline Bloom. Desktop files: `bloom-data.json`
  (offline) and `accounts/<uid>.json` (working copy of the account);
  `profile.json` remembers which is open so start-up shows the right one.
  Sign-out uploads everything first (`engine.flush()`; asks before losing
  unsynced changes), then deletes the account copy (`switchProfile(null,
  uid)`), so account data lives only online + in backups. Restoring a backup
  while signed out shows it in the offline data. First sign-in after this
  change adopts the old single file as the account's copy. Account settings
  offer "Add this computer's offline items to my account". Tests:
  `src/sync/profiles.test.ts`.
- **Settings follow the account** (owner, Nov 2026): language, week start,
  holidays, default reminder, snooze, currency, month colors and every Health
  switch sync through one private document (`ACCOUNT_SETTINGS` in
  `src/sync/engine.ts`). **Look is per device** (round 3): text size,
  light/dark, Hebrew dates; also start with Windows, tray, startup window,
  game mode, volume, sound, backup folder. While signed in, changing an
  account setting asks "All my devices / Only this device" (+ "Don't ask
  again"; `SettingsAsk.tsx`, `settings.localKeys` / `askOff`; the engine skips
  local keys both ways). First sync: a PC's settings beat a new phone's
  defaults; afterwards the newest change of each setting wins. Tests:
  `src/sync/prefs.test.ts`.
- **Sync reliability** (owner, Nov 2026: phone changes never reached the PC):
  every item gets a server save time (`serverAt`); listeners download only
  what changed since the last one (`marks` per area), a full download every
  12 h / first time / "Sync now" (Account tab: status, "last HH:MM", error
  text). Firebase free tier = 50k reads/day: never re-download everything on
  every resume. A stopped listener (quota, expired sign-in) listens again by
  itself (5 s -> 10 min backoff). Re-listen on resume (>15 s hidden), on
  `online`, after sleep (clock jump) and every 10 min. Push on hide
  (`flush`). One refused record never blocks others (shown as "refused: …");
  a failed photo only holds back its own entry. Tests: `src/sync/reliable.test.ts`,
  `delete.test.ts`; real Firestore emulator + rules: `qa/sync-emulator.sh`;
  real app PC + phone windows on the emulator: `qa/sync-e2e.sh` (LANG_UI=he).
  Dev-server-only switches (stripped from builds): `qa-emulator`, `qa-signed-in`.
- **Day info (busy dot, notes, to-dos, stickers) is always private.** Saves go
  to the person's own private day record (`asPrivateDay`); the UI shows one
  record per date (`personalDays`). Never edit a shared day record.
- **Window buttons can be on either side**: Hebrew Windows puts them top-LEFT.
  `src/ui/windowControls.ts` measures them live; never assume a side.
- **Week view = agenda list** (owner chose demo A, Dec 15 2026; the hour
  grid was unreadable on the phone: names cut to "W."): each day lists
  all-day items, then events + bell reminders by time ("09:00–13:00",
  "from 22:00" / "until 10:00" for multi-day, past ones today dimmed),
  "Nothing planned" when empty; holiday / Hebrew date / countdown / day
  title / to-do chips on top. PC = 7 day columns (each scrolls, hover + =
  new event); phone = one day per row (date on the side), opens at today.
  Day title in the calendar = the same size as holiday names (owner, Dec 15).
  QA `qa/run.sh week.cjs` (PC 1093-1536 + phone 320-412, EN/HE, light/dark,
  3 text sizes; rows, order, cut text, clicks).
- **Calendar look is identical in light and dark**; day lines are a slightly
  darker shade of each day's own color.
- Month colors: "Earth & clay" palette, 3–4 day blend between months, custom
  color per month in Year view.
- **Season particles**: calendar follows the month on screen; other pages
  follow today's season. Owner (Nov 29): realistic but gentle leaves
  (maple / oak / birch, soft gradients + fine veins), thin minimal
  snowflakes (no fat cartoon flakes), only a tiny 0.3px blur (no strong
  blur). Only leaves + snowflakes, never dots (summer = green leaves). Two depths:
  far = smaller, blur 1px, 15% faster; near = bigger, blur 0.35px, 20% faster
  (never zero blur). More (bar 26, backdrop 44, phone 22) (owner, Nov 29). Animations
  pause when the app is hidden in the tray.
- **Wallet**: Mine = private only; Shared page = shared items only.
  Monthly limit vs. purchases + repeating payments. **Yearly payments count
  only in their charge month.** Cancel keeps already-paid charges. Price or
  monthly<->yearly changes apply "from now on" (old part ends after today,
  history kept). A cancelled payment shows once, dimmed with a red X and a
  "Cancelled" pill (not counted, not clickable), on the charge that no longer
  happens. Shared goals: each deposit is its own record (sync-safe).
  **Month card** (owner, Dec 2026): "Spent so far" = purchases + charges
  dated up to today, "Still to pay X" (own line) = the rest of this month;
  the limit still counts both. Year card counts up to today. A goal whose
  date passed: "Date passed · X to go" (red), no monthly amount
  (`monthSpending(…, today)`, `goalDatePassed` in money.ts).
  Goal cards fill with banknote green, animate only when money is added.
  **Wallet month** (owner, Dec 11 2026, "תשלום בעשירי"; chose demo A):
  Settings "Wallet month" = From the 1st | From the 10th (account setting
  `walletMonthStart`). From the 10th = the 10th to the 9th of the next month,
  named by the month it starts in ("December 2026" + small "10 Dec – 9 Jan"
  under it); purchases count by date, payments by their charge day (every
  monthly payment exactly once per Wallet month, yearly in the Wallet month
  of its charge day); the year card = its 12 Wallet months ("10 Jan 2026 – 9
  Jan 2027"); goals' "a month" stays calendar months. Each person's own
  choice is used on both their Mine and Shared pages (owner chose).
  Logic: `periodOf` / `periodKeyFor` / `MonthRef` in money.ts (tested);
  QA `qa/run.sh wallet-month.cjs`. Dec 17: owner saw amounts / payments
  "change": checked old vs new code (7,200 random months, From the 1st =
  identical, nothing doubled); cause = their From the 10th + "Spent so far".
  Layout: two columns that scroll separately (this month | year, goals,
  payments); one column on narrow windows. Money numbers use the Outfit font.
- **Repeating stickers** follow their event from the day added; editing asks
  "Only this day / All days".
- **Repeating events** (owner, Dec 2026): "Repeat until" (old ones = no end);
  the window opens the clicked day; a change or delete asks "Only this day /
  All days" (repeat-rule changes never ask). All-day reminders = a day + a
  time ("On the day, 09:00"); "When it starts" for timed events. The "N
  before" number box takes 1-99 and can be emptied and retyped (owner's
  phone bug, Dec 10: it jumped back to 1; draft text in `RemindersPicker`,
  QA step "reminder number box" in calendar3.cjs). Scheduled
  keeps unticked to-dos of past days on top ("Not done yet"); passed one-time
  countdowns fold into "Past". **Bell reminders work exactly the same**
  (owner chose after a video demo): every N, until, the clicked day,
  "This reminder repeats: Only this day / All days". Repeating reminders
  stay OFF Scheduled (owner: "keep as is"); one-time ones show there.
- **Stickers: nothing drawn on top of them** (owner, Dec 2026): no ⇄ badge,
  no hover lock. Tap a locked sticker = small "Unlock" bubble; unlock =
  tools (lock / rotate / delete). Bubble + tools float over the page
  (`FloatOver` portal in Stickers.tsx) so pills / phone squares never cut
  them. QA: `qa/run.sh sticker-lock.cjs`.
- Scheduled tab: two sections side by side, "Coming up" (next 30 days: all
  one-time items by day, plus each repeating event ONCE on its next date with
  an "Every …" pill; shared ones carry the people icon; re-checks every
  minute so finished items drop off) | "Repeating" (each
  repeating event once, "Every 2 weeks · next …"), each scrolling on its own,
  same row look as before; multi-day events once with "until …".
- Countdowns show on their date (yearly ones every year; 29 Feb -> 28 Feb)
  and use sticker art, not emoji (same for Wallet goals and payments).
- Reminders must never pull her out of a full-screen game (game mode;
  popups never take focus). Reminders also post a Windows notification.
- **One reminder per series** (owner, Nov 2026): water, the same medicine,
  the same event (`seriesOf`). A new one while the last is still unanswered
  replaces it and shows "Missed N" (`stackAlerts` in src/shared/alerts.ts,
  tests `stack.test.ts`). PC: one pop-up card + the Windows notification is
  replaced. Phone: `StackReceiver.java` (alarm ~3 s after each fires) removes
  the older ones from the shade and updates the newest ("Missed N"), its
  buttons keep working; the app sends the series via `setStacks`.
- Startup "Coming up" window: next 5 events, on the Start button's side,
  stays until closed, setting to turn off (default on).
- Text size setting (small/medium/large); day squares never cut text
  (fit logic folds events into "+N more").
- **Health tab is always private.** `health` collection: visibility forced to
  'private' on save/load/merge (`asPrivateHealth`); the sync engine only puts it
  in the person's own area (`ALWAYS_PRIVATE`) and ignores any found in a shared
  calendar (test: `src/sync/health.test.ts`). No share toggle. Never shown in
  Search, the calendar, Scheduled (a doctor visit adds a private calendar event
  only if asked).
- Health settings are **default OFF** and follow the account (see above):
  `healthEnabled`, `healthIbd`, `healthMedNames`. Rail heart tab always visible, dimmed when off
  ("Health is off · Turn on in Settings"). Her PC keeps both off.
- **IBD off = every IBD part completely hidden** (IBD card, flare timeline, food
  insights, IBD tests like calprotectin, IBD profile questions, symptoms trend).
  Food insights: a food counts for the day it was eaten and the next day
  (owner, Dec 2026; symptoms often show up the day after).
  IBD cards use the soft pink tint + "IBD" tag.
- Medication reminders use the normal scheduler, only where Health is on; text
  is just "Medication" unless "Show medicine names" is on; popup has "Taken".
- Health profile questions: the "Your health profile" card stays on the Health
  page until the questions are gone through to the end (`completed`); closing
  early keeps it ("2 of 10 answered" + Continue, resumes at the first
  unanswered). Turning IBD on later brings it back for the IBD questions.
- **Health design A** (approved): "Today" tiles (water wide with − / + glass;
  mood, sleep, energy·stress open a small popover), medications as
  Scheduled-style rows with a sticker per medicine and a tick, IBD card always
  open with a side minimize button (remembered per computer) and one-tap
  Bristol quick log. Cards use sticker art in their headers. Weight chart
  (trend line) and test history chart are hidden behind show/hide buttons.
- Health extras: medicines can repeat every N days/weeks/months (next date
  shown, reminders only on due days); sleep = hours by default, per day can
  switch to bed/wake times; visit questions checklist; Doctor report (30/90
  days, print / PDF, IBD parts only when IBD on); streak chips; monthly
  summary card (first week of a month). Settings > Health, all OFF by default:
  water reminders (even pace, ~one glass per nudge, only between the set
  hours: default 09:00-00:00, `healthWaterFrom`/`healthWaterTo`, account
  setting; dropped while gaming), weekly weigh-in day, My goals
  (N times every N days/weeks/months, stays done until the next period),
  7-day challenges, Achievements book ("הישגים"; dimmed book button in the Health top bar;
  22 families / 120+ badges from day 1 to 5+ years; IBD ones only with IBD).
  Logic in `src/shared/healthExtras.ts` (tested).
- **Health layout = tabs inside Health** (redesign, owner Nov 2026): Today |
  Food | Medicines (+ Visits) | Body (Body, Trends, Tests, About you, month
  summary) | IBD (only with IBD) | Goals (only if goals/challenges on). Last
  tab remembered per computer (old "trends" opens Body).
- **Today = calm list** (owner, Nov 29; replaced layout A): rings (kcal /
  protein / water / meds) + one list (water one-button with sizes, mood,
  sleep, energy·stress, each dose with a tick, food, body, the day's tests
  and visits); side: monthly summary, IBD card. See "Health calm redesign"
  in In progress. No Quick add row, no separate food/body cards.
- Trends = line chart, a dot per logged day joined by a line, dashed trend
  line, goal line; Week / Month / Year / From the start.
- Body is pre-filled from the health questions / last weight; the
  questionnaire's weight is also saved to today's Body log. Settings > Health
  has "Start again" for the questions (opens Health + questions from the start).
- **Food tab**: Meals (breakfast/lunch/dinner + IBD food tags) and a separate
  Snacks area; calories + protein/carbs/fat per portion; day total.
  Offline (default): built-in Israeli Ministry of Health national nutrition
  database (`src/data/foods-il.json`, 4,600+ foods incl. Israeli brands,
  rebuilt by `scripts/fetch-foods-il.mjs`, lazy-loaded chunk). Setting
  "Online food search" (default OFF) adds Open Food Facts search and barcode
  lookup (webcam / typed number / photo, @zxing/browser); only the search
  word or barcode is sent; free, no AI. OFF search is rate-limited (~10/min):
  the app shows "busy, try again" instead of failing.
- **Food tab** (redesign, owner Nov 2026): ONE "Add food" box; the food's
  **pill** is picked in it: **Meal / Snack / Drink only** (owner, Dec 2026;
  healthy or not = the dot only). Old pills are read, never rewritten:
  Healthy -> Meal + green dot, Treat -> Snack + orange dot, Fast food -> Meal
  + orange dot (`labelOf` / `lineMark` in food.ts; also old My meals). ONE
  list of the day with the pill on every line (tap = change). Drink pill =
  ml amounts, no water (water stays on Today). **Drinks from Food count
  toward water** (owner chose, EFSA counts all drinks; not alcohol): water
  ring / total / goal / streaks / Trends = Today's water + drinks (`dayWater`,
  `waterTotals`, `drinkMl`); the water pop-up says "Water X + drinks from
  Food Y". Calories of drinks are counted as before. Time of day
  (breakfast/lunch/dinner) is kept automatically from the clock, not asked.
- **My meals** (owner): fixed meals = `recipe` health records (name, pill,
  foods + amounts). "Create meal" window: search/add foods, change amounts,
  totals (kcal, protein, grams, carbs, sugars, fat). "+ Eat" / the chips add
  it as ONE food line with its name (`recipe`: foods inside, portions x0.5-3
  in its editor). Logic: `recipeTotals`/`recipeFood` in food.ts (tested).
- Food v5 (older, still true where not replaced above): Search shows real products first
  ("coke" -> Coca-Cola), general foods below (`ALIASES` in `src/shared/food.ts`).
  Tags (fried, sugary…) are auto-picked and editable in a foldable list; every
  logged item opens an editor (amount re-calculates calories).
- **Food amounts: Grams | Pieces | Part of box** (foods, not drinks). Owner
  chose "free, no AI" (no photo AI). One piece's weight, in order: "My box"
  (box weight ÷ pieces, asked once, remembered per product as a private
  `foodpack` health record) > product data (MoH "piece" portion, Open Food
  Facts serving like "3 biscuits (30 g)") > typical weight (shown "≈",
  "typical estimate"). Box weight: yours > MoH package portion > OFF
  `product_quantity`. Logic: `pieceWeight`/`packWeight` in `src/shared/food.ts`.
- **"Show as" name**: search results keep the full product titles; after
  picking, a "Show as" box (e.g. "XL") sets the name shown in the day
  (`text`); the full title is kept in `product` and shown in the editor.
  The last "show as" name for that product comes back next time.
- **Food rows = table "C"** (owner, Nov 2026; `FoodTable` in HealthFood.tsx):
  pill | food + amount | kcal | protein | edit, units once in the header,
  rows share columns (subgrid). Narrow (card < 360px, phone): the amount goes
  under the name, the pill stays. Rows you tap are divs (not buttons: the
  pill inside is a button). Used by the Food tab, Today, the day pop-up.
- **Protein shown like calories** (owner, Nov 2026): every food line shows
  its protein; day totals (Today's log tile, Food today card,
  Food tab total, day pop-up). Filled in from the product; the food editor
  has a "Protein (g)" box to correct it (saved per 100 g too, so changing the
  portion keeps the correction); typed-in foods can get protein when added.
- Picked food/drink shows as a **nutrition label** (owner chose design C):
  name + brand, amount pill, big Calories line, protein / carbs (sugars) /
  fat / fiber for the amount, per-100 g line, source (`NutritionLabel`).
- IBD "Other problems today" has a "Something else…" box for any custom
  problem (shown in the report; not counted in HBI).
- Medicines tab: under the list, **one "Taken / not taken" card per medicine**
  (no picker), headline = medicine name, own range (30 / 90 days / year /
  from the start) and a "Mark taken today" button for the chosen day only
  (marks all its planned doses; click again = undo). Same `taken` records as
  the Today ticks, so both stay in sync.
- No steps goal (owner's choice). Steps badge + 7-day steps challenge use
  7,000 steps (owner, Dec 2026; Paluch 2021 / Ding 2025: benefits level off
  around 7-8k; 10,000 came from a 1960s pedometer ad).
- **Calorie goal lives in the Food tab only** (owner's choice): the History
  card shows goal + protein goal (with "Change"), a dashed goal line and a
  dotted "keep weight" line on the Calories chart (protein chart: protein
  goal line), and avg a day / vs. burn / about kg a week for the range
  (days with no food logged are skipped). Goal + pace are also questions in
  the health questionnaire. `PROFILE_VERSION` (HealthProfile.tsx): raising it
  asks everyone the questions again (answers kept); 2 = goal added.
- Food tab side: **History** line chart (same `LineChart`): Calories /
  Carbohydrates / Fat / Protein per day; Week / 30 / 90 days / Year / From the
  start; click a dot = day pop-up (`foodSeries` in healthExtras.ts).
- **Calorie balance card** (owner chose the demo, Nov 2026; Food tab side,
  under History): per day eaten minus burn (+ surplus = gaining, - deficit =
  losing); today so far vs burn + goal pill; yesterday; line chart (0 = keep
  weight dotted, goal dashed); avg a day, about kg/week, days counted. Green
  = good for the goal. **Today and days under 40% of burn logged are left
  out of averages** (owner chose; that was why "vs. burn" looked too high);
  the History summary uses the same rule (`calorieBalance`, `energySummary`,
  `LOW_DAY_SHARE` in health.ts, tests energy.test.ts).
- Icons: only names in `paths` (common.tsx) exist (pencil = "pen"); a missing
  name type-checks but draws nothing.
- **Doctor visits = full history**, never filtered by the chosen day, scrolls
  when long; each visit can hold documents (PDF/images): sticker icon + count
  when attached, plus icon when not. Big PDFs (> ~700 KB) stay on this PC +
  backups, they don't sync online.
- Trends: hover a dot = its date; click = day summary pop-up (blurred
  background): check-in, water, medicines, food, body, tests, IBD only when
  on, visit documents only if any (`src/ui/HealthDay.tsx`).
- **Less text in Health**: explanations are hover tips (`Tip`, shows after
  1.3 s), not lines on screen; safety notes (red flag, stoma/ORS) stay visible.
  IBD "Other problems today" is folded (button shows how many are picked).
  IBD history: 30 / 90 days / year / from the start (no limit); it is the
  same line chart as Trends (dots + dashed trend, click = day pop-up) with
  Overall (average of pain, feeling, tiredness and flare score, 0-10) | Belly
  pain | Feeling | Tiredness | Flare score (dotted "flare from" line: HBI 8,
  SCCAI 5); higher = worse on every line (`ibdSeries` in healthExtras.ts).
  **Every chart line in Health uses the same `LineChart`.** Hebrew day
  label uses the modern sans font.
- **Doctor report**: 30 days default; 1 week / 90 days / any dates. Summary
  boxes, week-by-week table (IBD: bowel movements/day, loose/day, blood days,
  feeling, pain, tiredness, flare days; otherwise water/sleep/mood), other
  symptoms with first date + days, flare day ranges, bowel movements per day
  (<= 31 days), meds taken of planned, weight, tests, visit questions. Printed
  from a clean hidden frame (white page) so "Microsoft Print to PDF" works.
  Logic: `reportData` in `src/shared/healthExtras.ts` (tested).
- Startup window: shows today's remaining medication doses only when Health is
  on; never any IBD item.
- **Automatic backups** (Settings > Backup, desktop only): per-computer
  `backupFolder` (e.g. OneDrive); weekly (checked at start-up, every 3 h and on
  wake) a full backup (same file as "Save backup") is written there as
  `bloom-backup-YYYY-MM-DD.json` (via `.tmp`, then renamed); keeps the newest 8
  of those files and never touches other files; shows "Last backup" or a
  clear error. Logic: `src/shared/backup.ts` (tested), `electron/autoBackup.ts`.
- **Backup file = everything** (Dec 2026): the data + `photoFiles` (visit
  documents, journal photos; base64, same on PC and phone) + `soundFiles`
  (PC). PC: `backupJson` (autoBackup.ts) for Save + weekly. Phone: written
  one file at a time (`backupPieces`, appendFile) for Save + weekly.
  **Restore** (owner chose): `restoreBackup` (db.ts) brings back items
  deleted since the backup with a new save time (so they come back on the
  account too), keeps newer edits and items added later, never deletes
  (deletions inside the backup are ignored), keeps this device's settings,
  writes the document files back. QA: `qa/backup-electron.cjs`,
  `qa/backup-web.cjs`, unit tests backup.test.ts + android.test.ts.
- Health formulas live in `src/shared/health.ts` with sources in comments.
  Researched with the owner's OK; don't change without new sources:
  - **Water = drinks goal from EFSA 2010** (80% of adequate total water):
    women 1.6 L, men 2.0 L, children by age; **body weight is NOT used**
    (35 ml/kg gave ~4 L). + ~500 ml/h exercise (max +1 L), + 500 hot days,
    IBD: ileostomy/J-pouch + 500 with
    oral-rehydration + high-output-stoma warning, colostomy nothing, loose
    stools + 200 each (max + 1 L, ORS tip). Clamp 1.2-3.5 L; doctor's limit wins.
  - BMI: WHO adult bands, neutral wording, no band under 18.
  - **Nothing pregnancy-related anywhere in Health** (owner's rule).
  - Crohn's: Harvey-Bradshaw (<5 / 5-7 / 8-16 / >16); the belly-lump (mass)
    item was removed at the owner's request and counts as 0; note that it
    isn't validated with an ileostomy.
  - UC: SCCAI (Walmsley 1998) from the bathroom log (day/night count,
    urgency, blood none/trace/obvious) + well-being + 4 extra-intestinal items;
    <=2 calm, 3-4 mild, >=5 active.
  - Red-flag note (blood, severe pain, fever, dehydration -> doctor today).
    Sleep line = 7 h (adults 7+). Always "Not medical advice".
  - **Calorie + protein goal** (owner, Nov 2026; `energyGoal` in health.ts,
    tests `energy.test.ts`): Mifflin-St Jeor BMR (Frankenfield 2005: most
    accurate) x PAL from FAO/WHO/UNU 2004 (mostly sitting 1.40, a little
    1.55, active 1.85, very active 2.20). Goals: Lose fat (חיטוב) -250 /
    -500 / -750 kcal a day (AHA/ACC/TOS 2013), max ~1% body weight a week
    (Helms 2014), floor 1200 women / 1500 men (1350 other); Keep weight
    (ללא שינוי) = burn; Build muscle (מסה) +10% / +20% (Iraki 2019);
    Recomp (רה-קומפוזיציה) = burn (Barakat 2020). Protein 0.8 g/kg keep
    (RDA), 1.6 g/kg other goals (Morton 2018). Under 18 -> keep only; BMI
    < 18.5 -> no fat-loss goal; IBD -> "set with your doctor" note.
    kg/week shown as "about" (7700 kcal/kg; Hall 2011 caveat).

- **Android app (owner's choices):** both of them install it (she in Hebrew).
  Everything from the PC app, same icons/stickers/colors, phone layout:
  bottom tabs (Calendar, Scheduled, Countdowns, Wallet, Health), gear + search
  on top, Month/Week/Year + Hebrew-date + Today on a 2nd row. Calendar
  "combo": full month with short event names; tap a day -> month shrinks to
  small squares with color dots and the day panel shows underneath (not a
  popup); close with X, the same day again, or swipe the panel down; smooth
  animation. Swipe sideways = next/previous month. "+" button = new event.
  Windows open as bottom sheets. Android back button closes the top thing.
  Reminders = Android notifications scheduled a month ahead (water nudges 2
  days), rescheduled on every change; "Taken" / "Snooze" buttons. Update =
  "Update available" banner -> downloads the APK, Android asks "Install?" (no
  silent updates, no Play Store). Same account = same data. PC-only parts are
  hidden on the phone (game mode, tray, start with Windows, startup window,
  folder backups, custom reminder sounds). Backup "Save" = share sheet.
  Phone weekly auto backup (default ON, Settings > Backup can turn it off):
  Documents/Bloom (fallback: the app's own folder), newest 8 kept.
  Stickers scale with the phone's day squares (`Stickers.tsx`).
  **Phone animations = transforms/opacity only** (round 3 root cause: the
  month resized + the season particles animated `top`, so the whole page was
  re-laid out every frame). Day panel: rows slide up (`--row`/`--shrink`),
  panel slides over (`--sheet-top`). Month/week/year swipe follows the finger
  (`useSwipe` in phone.tsx; 25% or a flick, RTL aware). Never animate
  layout properties on the phone. Checks: `qa/phone-fps.cjs`.
  **Phone Wallet = layout A** (owner): tabs This month | Year | Savings |
  Payments (remembered), "+ Purchase" opens the purchase window; the PC
  Wallet keeps its two columns. Check: `qa/phone-wallet.cjs`.
  **Keyboard** (target SDK 36 = edge-to-edge, `adjustResize` alone doesn't
  help): `useKeyboard` (phone.tsx) + native `bloomKeyboard` event (how much
  the keyboard covers): `kb-open` on <html>, tabs/+ hide, windows sit above
  the keyboard, the day panel fills the page while typing in it, the box is
  scrolled into view. Check: `qa/phone-keyboard.cjs` (resize + overlay).

## In progress
- **Big audit round (owner, Dec 8 2026; all decided with the owner, demos in
  the session scratchpad were approved).** Owner rule for this job: every
  change must be logical, true to real life, fact-checked; check-in pause
  every ~15-20 min; release only when the owner says. Order + checklist:
  RELEASED Dec 10 (owner: "after full check"): phases 1-5, 6a and 6b so far
  (tahini, silan, hummus, peanut butter) + the owner's phone bug (reminder
  "N before" number box). Full check before it: every qa/ browser script,
  every desktop script, unit tests, test exe + APK build (run 83). Ask the
  owner how the reminder box works on the phone now.
  RELEASED Dec 11 (owner: "release now and then continue"): commit 9284231 =
  Wallet month (From the 1st | From the 10th) + phase 6 up to whole wheat
  bread (cornflakes, pita, flour, labneh, tuna, bread). Full check before
  it: all 25 qa/ scripts (browser + desktop) on that exact build, unit
  tests, test exe + APK (run 85). Olive oil (eeb11c1) came after: NOT in it.
  Ask the owner how the Wallet month looks on their PC + phone.
  RELEASED Dec 15 (owner: "release now"): commit 3702418 = olive oil
  brands + week view as an agenda list + day title the size of holidays.
  Checked: unit tests, week / phone / phone-menus / clip-check / calendar3
  / phone-fps / texts / brands (browser). Ask how the new week view feels.
  OWNER DECIDED (Dec 15) for the rest of phase 6 (rice, pasta, oats,
  couscous, bulgur, canola oil, canned tomatoes, chickpeas…): "search the
  web for other brands in Israel; if no information exists don't use it,
  or show the product design but with NO INFO".
  NEW SOURCE (Dec 15): Victory online supermarket = official GS1 Israel
  photos: 40-frame 360° spin per pack at 2560 px (front + back label
  readable). Allowed hosts added to the environment: www.victoryonline.co.il,
  dlv1nnscfbvda.cloudfront.net (images), also www.foodsdictionary.co.il
  (JS page, no numbers in the HTML), www.shufersal.co.il (maintenance
  page), www.rami-levy.co.il (403). Tool (scratchpad webtools/vic.py, run
  with python3 -I): `cat <out> <category>` (e.g. קטניות-ואורז, אורז-פסטה-
  ומזון-יבש-להכנה, סולת-וקמח, פסטה-ניוקי-ולזניה; list in web/raw/cats.txt)
  -> product slugs; `prod <out> <slug>…` -> barcode + typed text (the
  typed text is often OLD/wrong: Sugat site 347 vs pack 336; never use
  it); `imgs <out> <code> 1,11,21,31` -> spin frames; `webtools/crop.py
  img out x0 y0 x1 y1 [W]` to read the label. Downloads in scratchpad
  web/v/p/<barcode>/.
  DONE Dec 15 from the GS1 photos (data + drawings + tests + brands.cjs):
  RICE (per 100 g dry): Sugat Persian 7290000211442 (default; 336, fiber
  3.0 inside carbs, counts 0 kcal), Daawat Persian 7290108509700 (chef
  photo -> plain rice-plant emblem), Sunwhite Calrose 7290002954460,
  Shkedia jasmine 7290117907740 (prints 358, macros add to 348). Pick for
  Sugat / Sunwhite = Daawat (protein only). PASTA (dry; names = "Durum
  wheat pasta", NOT the shape: a penne dish must not say spaghetti): Barilla
  n.5 8076800195057 (default, closest to MoH), Osem penne 7290107871990 (pick
  for it = Barilla, protein), La Molisana n.15 8004690051573. CRUSHED
  TOMATOES: Pri-Nir 800 g 7290002019763 (default; sugar + E330 on its list,
  brand written פריניר as on the can), Mutti Polpa 3x400 8005110170300 (pick:
  salt 120 vs 349). Size pill now also does "ml" (`sizeText`).
  NOT POSSIBLE (no readable label on any photo): oats (HaOfe / Quaker /
  Shkedia have no spin), tomato paste (only Bella Italia 7290016372373 has
  photos; Yachin / HaOfe / Pri-Nir 22bx none), Bella Italia Polpa (label
  hidden under the sleeve), bulgur (HaNamal 835811006985 prints 517 kcal /
  fat 9 / protein 21: impossible for bulgur -> not used; only Sugat left).
  WHOLE WHEAT COUSCOUS DONE: Couscous Mazon 7290002040088 (default; 357,
  fiber 8.2 outside carbs at 0 kcal) + Sugat instant 7290100702284 (338,
  fiber inside carbs); pick for Sugat = Mazon (fiber + protein, but kcal).
  Couscous grains = round dots (`couscousGrains`, keeps drawings < 40 KB).
  Ptitim: only Osem has photos (HaOfe none) -> one brand, skipped.
  OLIVES DONE (owner chose green olives, Dec 16): per 100 g drained, red
  sodium label on every front, Nutri-Score D: Motola pitted 7290002317081
  (default, closest to MoH; 117 kcal), Beit HaShita whole 7290113192324
  (174), Pri-Nir pitted 7290013284112 (162); pick for both = Motola (less
  kcal + sat fat). E260 acetic acid = a food acid, NOT a preservative
  (`addClass`; the cans say "no preservatives"). Drawings: `oliveCan`,
  `greenOlive`.
  CANOLA OIL DONE (Dec 16): per 100 ml (`perMl` 0.915), all B, no red, no
  pick (within 1 g sat fat): Milomor (Shemen, Israel) 7290002374312
  (default; no sugars line), Etz HaZait + vitamin E 7290002692393,
  Willi-Food (Ukraine) 7290010259977 (sat 7, trans 1.4: trans isn't scored).
  Drawings: `oilBottle` (`bottlePath` from (y, half width) points),
  `canolaSprig`. Canned chickpeas: no GS1 photos for any brand -> skipped.
  DIJON MUSTARD DONE (Dec 16): per 100 g, all French, red sodium label on
  each, all Nutri-Score E, no pick (Maille's 2000 vs 2400 mg sodium is a
  real "less salt" reason but below the 1-point bar): Reine de Dijon
  7290003054657 (default, closest to MoH 180 kcal), Maille 8720182556738,
  Hellmann's 7290112490582 (no fiber line; its list says "sulfite" with no
  number -> adds 'sulfite' = preservative in `addClass`). Master Chef
  7290105439581 NOT used: prints fiber 13 g + sugars 5.9 of 6 g carbs
  (impossible from 30% seeds; others 3.8-4.4). Drawings `reineMustard`
  (`fleur`, `mustardSketch`), `mailleMustard` (pot drawn 86% wide),
  `hellmannsMustard`; `NARROW` font. QA brands.cjs: "Turkey breast in
  mustard & silan".
  LIGHT MAYO DONE (Dec 16): Hellmann's LIGHT 424 g 7290000120874 (default
  = the MoH entry; red sodium, D; same product as the 7290116535951 jar)
  and Master Chef "ממרח מופחת קלוריות" 522 g 7290105439505 (made in
  Holland; C, no red label: sugars 9.5 not above 10). Pick for Hellmann's =
  Master Chef (less salt + sat fat; "but" more sugar + kcal, shown).
  Drawings `hellmannsMayoLight`, `masterChefMayoLight` (+ `rollSandwich`).
  QA brands.cjs: "Potato salad".
  BREADCRUMBS DONE (Dec 16): Osem "פירורית" 350 g 7290100680728 (default =
  the MoH entry; flour, salt, yeast; no sat-fat / fiber line), Sugat golden
  200 g 7290100700075 (palm oil, paprika extract E160c), Master Chef golden
  320 g 7290013358356 (made by Mana; no sat-fat / fiber line). No red
  labels; Osem = the pick for both (less salt, no colour, more protein).
  Drawings `osemBreadcrumbs`, `sugatBreadcrumbs`, `masterChefBreadcrumbs`
  (`sealedBag`, `schnitzel`, `crumbs`). QA brands.cjs: "Oven-baked schnitzel".
  SKIPPED (Dec 16): reduced-sodium soy sauce (only Yamasa), honey (only Yad
  Mordechai on Victory), stock (shops sell powder / cubes; the recipes use
  liquid stock, so a powder label would be wrong per gram), whole wheat
  pita (only Tanaami; spelt pitas are not whole wheat).
  BUTTER DONE (Dec 16): per 100 g, no fiber line on any: Tnuva 200 g
  7290116932033 (default, closest to MoH; red sat-fat label), Euro
  (Belgium) 7290015039130 (sat 60; red sat-fat label), Valio (Finland,
  unsalted) 7290008175173 (sat 48, no sugars line, NO red label on the
  pack: the red oval on its back is the importer Gold Frost's logo). Pick
  for Tnuva + Euro = Valio (less sat fat; Nutri-Score sat/fat ratio).
  Drawings `butterBrick` (foil brick, folded end), `silver`, `tnuvaButter`,
  `euroButter`, `valioButter`. QA brands.cjs: "Pancakes".
  QUINOA DONE (Dec 17): per 100 g dry, no sugars line on either: HaNamal
  500 g 0835811008743 (the bag prints UPC 0 835811 008743; default, matches
  the MoH quinoa; Hebrew label sat 0.7 used, its English panel says 1;
  fiber outside carbs at 2 kcal), Sugat 500 g 7290100700273 (352; fiber 8.3
  inside carbs at 0 kcal). Both A, no pick (Sugat less kcal + more fiber,
  HaNamal more protein). Drawings `standBag` (any-size bag), `crimpTop`,
  `quinoaSeeds`, `haNamalQuinoa`, `sugatQuinoa`. QA brands.cjs: "Chicken
  quinoa bowl". SKIPPED Dec 17: whole wheat pasta (only Barilla on
  Victory), canned corn (no GS1 photos for any brand), amba (only HaNamal).
  COCONUT CREAM DONE (Dec 17): per 100 ml (`perMl` 1.0, worked out from
  water / fat / solids), no fiber line, red sat-fat label on all: Master
  Chef 17-18% carton 250 ml 7290117381199 (default; coconut + water only),
  Taste of Asia can 7290012911477 (E412, E435, E223), Master Chef LIGHT can
  7290114604925 (86 kcal, 8.9 fat; 6 additives + sulfite) = the pick for
  both. New honest "but" notes in `whyBetter`: `butPres` (the pick has a
  preservative, the other none) + `butAdds` (2+ more additives); picks
  unchanged, Lachmenu bread + Master Chef mayo now also say "but more
  additives". Label footer names the real photo source: `Product.photos`
  'gs1' (every pack checked from Dec 15 on) -> "GS1 Israel pack photos",
  else Open Food Facts (it said OFF for all before). Drawings
  `masterChefCoconut` (carton() got `straw`), `masterChefCoconutLight`,
  `tasteOfAsiaCoconut` (+ `greekKey`, `coconutHalf`, `coconutWhole`,
  `palmLeaf`, `mcLogo`). QA brands.cjs: "Pumpkin & ginger soup".
  MARGARINE DONE (Dec 22): parve 200 g bricks, per 100 g, no fiber line:
  Blue Band "מחמאה" 8719200998018 (default: the MoH margarine is this line;
  sat 35.5, Na 76, red sat-fat label), Mazola unsalted for baking
  8719200998094 (sat 30.8, 28.6% canola, trans 0.7 printed; red label) =
  the pick for both (less sat fat), Shimrit (made in Denmark for Paka)
  7290000453897 (sat 36; NO red label on any of its 40 frames -> red []).
  Blue Band unsalted 8719200998001 = the same as מחמאה without salt (not
  added: a variant, not a brand). Lurpak "ממרח מחמאת" = butter (dairy),
  not margarine. Drawings `blueBandMahmaa` (`blueBandBow`, `cookie`),
  `mazolaMargarine` (`cinnamonBun`), `shimritMargarine` (on `butterBrick`).
  QA brands.cjs: "Tahini cookies". SKIPPED Dec 22: canned white beans (no
  GS1 photos).
  SOY DRINK + PARMESAN + PUFF PASTRY DONE (Dec 22): SOY (per 100 ml,
  `perMl` 1.03): Tnuva Alternative 7290004125578 (46 kcal, sugar 3.8, 5
  additives), Alternative SIMPLE 7290116936116 (default: the MoH soy drink
  is unsweetened; water + soybeans + salt) = the pick for both, Alpro
  Barista 7290119385607 (no fiber line). Calcium carbonate listed as a
  nutrient is not an additive. GO by Tnuva = protein drink, not added.
  PARMESAN (all red sat-fat + sodium, protein 32): Euro Parmigiano Reggiano
  7290108506709 (default = the real one; milk, salt, rennet; no pick),
  Tnuva "השף הלבן" Geva flakes 7290004122119 (Na 1020, E202/E235/E252),
  Zanelli "פרמז׳נו" 7290001482094 = printed "רכיבי חלב ושומן צמחי" (8%
  olive oil): its NAME says so; it is the pick for Tnuva (less salt, no
  preservatives; "but" sat fat + kcal shown). PUFF PASTRY (parve 1 kg,
  red sat-fat): Yinon 7290002735007 (default, closest to MoH; Victory
  typed sat 16.4, the pack says 11.9), Maadanot 7290000238029 = the pick
  (less kcal + sat fat, fewer additives). `addClass`: E170 calcium
  carbonate = 'other' (not a colour). Drawings `alternativeSoy`,
  `alternativeSimpleSoy`, `alproBaristaSoy` (`dripBand`, `kraftFlecks`),
  `euroParmigiano`, `zanelliParmesano`, `tnuvaGevaParmesan`, `yinonPuff`,
  `maadanotPuff` (`pastryTri`). QA brands.cjs: "Chia pudding", "Tomato
  pasta with mozzarella", "Potato bourekas". SKIPPED Dec 22: sour cream
  (only Yotvata on Victory), challah (only Angel).
  NEXT: more ingredients with 2+ GS1 brands (ricotta, dark chocolate,
  halva, phyllo, tofu, kidney beans…), then 6e QA.
  NOT worth brands: single foods that are the same in
  every pack (salt, spices, sugar, almonds, sesame, raisins, dates, nuts).
  Search Victory (categories in web/raw/cats.txt; slugs saved in
  web/c/cat-*.json); GS1 photos only when `vic.py prod` shows "frames 40".
  Rule: 2+ brands with readable, sane labels, else skip. Then 6e QA.
  - [x] 1 Bugs (DONE, Dec 8): reminders any time ahead (alerts.ts: one
        window per reminder, test); yearly countdown 29 Feb = same day as the
        calendar (`countdownTarget` in schedule.ts, test); ALLERGIES complete
        (test: every allergen ingredient listed, suggest() never shows one);
        recipe time >= its step timers (test); shopping: only real basics
        count as at home (`isStaple`); meat / dairy / parve by WHOLE words in
        `src/shared/foodWords.ts` (prefix letters ב ו ה ש מ, not ל "for" / כ
        "like"; lookalikes taken out: "קציצות דגים", "בטעם עוף", "סירופ כבד",
        "חלב סויה", "גבינת כבשים"; MoH groups first, 26 fish = parve,
        81101 butter only) - also feeds the automatic dairy / red-meat food
        tags ("חלבון" is not milk); checked on all 5,800 built-in names,
        tests foodWords.test.ts; phone HE nutrition boxes: 2 rows on small
        phones with large text (QA `qa/run.sh kt-nut-words.cjs`).
  - [x] 2 Wrong texts (DONE, Dec 8; EN + HE): Health settings line =
        "These follow your account (PC and phone)", only when signed in
        (`hlSetAccount`); "Health tab" (no "on this computer"); Health
        privacy intro + label editor + healthy-dot hints say only food
        name/numbers you fix and healthy marks are shared with Bloom users,
        nothing about you (signed in only); online-search hint lost
        "nothing sent"; backup intro = calendar, notes, countdowns, Wallet,
        Health, "new computer or phone" (no journal); privacy note = private
        items, notes, to-do lists, Health; sex/weight question hints name
        the calorie (+ protein) goals; search = "events and notes"; Wallet
        "Payments & subscriptions", yearly ones count in their month; food
        source tip names MoH + built-in Israeli OFF products + labels from
        Bloom users; calorie floor note shows the person's own minimum
        (`EnergyGoal.floor`: 1200 / 1500 / 1350, test); account notes say
        "device" / "PC and phone"; phone water-reminder hint has no "never
        during a game" (PC-only; `hlSetWaterHintPhone`). Also fixed cut text
        found by the check: healthy-dot pop-up hint wraps (`.hl-dot-pop`),
        phone Wallet tabs grow for a long word ("This month" at 360 + large
        text), bottom-tab labels shrink under 360 px, "Values from the
        package" boxes shrink so units stay visible. QA: `qa/run.sh
        texts.cjs` (PC + phone 320/412, EN/HE, medium/large).
  - [x] 3 Calendar (DONE, Dec 9; owner approved demo cal3, all 6 parts):
        `repeatUntil` + `skipDates` on events (`eventOccurrencesBetween` in
        recurrence.ts: calendar, Scheduled, startup window, reminders; old
        events = forever). Event window opens the CLICKED day (App passes
        `occ`; Search opens `firstOccurrence`); "Until" = [No end | A date]
        + date (default +3 months daily/weekly, +1 y monthly, +5 y yearly).
        Save/delete of a repeating event asks "This event repeats: Only this
        day / All days" (`RepeatAsk` in editors.tsx) only when something
        changed; repeat-rule changes never ask (apply to all); "Does not
        repeat" from a day = days before stay (series ends the day before)
        + that day becomes one-time (`stopRepeat`); "Only this day" delete =
        `skipDay` + Undo toast. `src/shared/eventEdit.ts` (calendar days,
        never ms; stickers move along with "All days"), tests
        eventEdit.test.ts. Reminders: "When it starts" (0) first in the unit
        list (number hidden); all-day events = [n] [On the day | days before
        | weeks before] at [09:00] (stored as minutes before 00:00: -540 =
        on the day 09:00, 900 = 1 day before 09:00; `allDayRemind` in
        dates.ts, `formatAllDayRemind` in strings.ts; old values show when
        they really ring, e.g. "1 day before, 23:45"); Hebrew uses יומיים /
        שבועיים / שעתיים / חודשיים. All-day pop-up / Android / Windows text =
        Today / Tomorrow / day + "In N days", never 00:00 (`FiredAlert.allDay`).
        Scheduled: "Not done yet" = unticked to-dos of past days on top
        (newest day first, 5 + "+N more", tick, date opens the day).
        Countdowns: folded "Past (N)" (one-time ones that passed, dimmed,
        "5 days ago" / "2 months ago", opens the editor). Tests:
        src/i18n/format.test.ts; QA `qa/run.sh calendar3.cjs` (PC + phone,
        EN/HE, light/dark, medium/large; checks saved data + cut text).
        3f (owner approved video demo, Dec 9): bell reminders got the same
        tools: `Reminder.repeatEvery/repeatUntil/skipDates`,
        `reminderOccurrencesBetween` (recurrence.ts; alerts, calendar,
        Android + Windows), reminder helpers in eventEdit.ts (`reminderAt`,
        `detachReminderDay`, `reminderToAll`, `stopReminderRepeat`,
        `skipReminderDay`, `firstReminderOccurrence`), `ReminderEditor`
        opens the clicked day (`occAt`), shared `UntilField` / `RepeatAsk
        what="reminder"`. Search lists + opens the first real day. Desktop
        check: `xvfb-run -a node qa/calendar3-electron.cjs` (also: reminders
        ring only on real days).
  - [x] 4 Health/Wallet (DONE, Dec 9; rules above updated): Food pill =
        Meal / Snack / Drink, healthy = the dot (old pills mapped at read
        time, `labelOf` / `lineMark`); drinks from Food count toward water,
        not alcohol (`dayWater`, `waterTotals`; ring, total, goal, streaks,
        Trends, water nudges); IBD food insights: a food counts for the day
        eaten + the next day (`foodInsights`, test); steps badge + challenge
        7,000; Wallet "Spent so far" + "Still to pay" (own line), year card
        up to today, past-date goal "Date passed · X to go"; Kitchen Taste
        waiting times (`kt-wait`); Quick = 25 min (old 20 -> 25); Restore =
        `restoreBackup` + document files; every backup (PC + phone, Save +
        weekly) carries visit documents (`backupJson`, `backupPieces`);
        backup intro reworded (EN + HE). Dead code removed: quickAdd.ts
        (+ its test), `checkinFilled`, 125 unused texts (EN + HE; incl.
        old pill names, journal, quick add, old tiles) after checking every
        dynamic key (`t(\`prefix_${x}\`)` and prefixes passed as values).
        QA passed (all, Dec 9): unit tests (258), `qa/run.sh phase4.cjs
        backup-web.cjs health-redesign.cjs kitchen.cjs phone-wallet.cjs
        texts.cjs phone.cjs phone-menus.cjs`, desktop `backup-electron.cjs`,
        `kitchen-electron.cjs`, `calendar3-electron.cjs`. Not testable here:
        the phone's own backup writing (unit-tested with a fake file system;
        check on the real phone; a test APK build via workflow_dispatch
        before release). NEXT: phase 5 (Kitchen recipe window, demo 1).
  - [x] 5 Kitchen (DONE, Dec 10): recipe window (demo 1): Ingredients | Steps tabs, Meals
        −/+ replaces the global batch switch, tick "I have it" + "Add N to
        Shopping", sticker per ingredient, ⓘ per ingredient, ⋯ = Swap for… /
        Never suggest (was ✕), "Cooked N×" + chip, My note, buttons pinned at
        the bottom (♥ · Plan · I ate it · Cook it); "I ate it" on every
        recipe + own recipes in Food's My meals; recipe list = tiles 3 per
        row (2 on phone) with a drawn picture PER DISH; mix filters (several
        chips) + "show more chips" arrow; Taste cuisines + spice = real
        filters, removable (spice "Any"); search shows why it matched +
        "Dishes | Products" switch (Products = recipes using that product);
        main page: pick Breakfast/Lunch/Dinner -> one idea card per picked
        meal (‹ Back / Other › each, remembered per device), day total;
        craving / fridge / search move into Recipes.
        Progress (Dec 9):
        [x] 5a recipe window: `src/ui/KitchenRecipe.tsx` (RecipeView, CookMode,
            MyRecipeEditor), shared bits `kitchenCore.tsx` (FloatPanel = pop-up
            panel that stays inside the window, Stepper, mealsText), ingredient
            stickers `ingArt.tsx` (all 170). Per recipe in the kitchen record:
            `meals`, `notes`, `swapIn` (my swaps), `cooked` (Cook-mode days),
            `shopFor` (added to Shopping; 14 days / until cooked or eaten).
            Logic (kitchen.ts, tested): `myVersion` (my swaps -> never/allergy
            swaps -> my meals), `swapChoices` (kosher-safe), `cookedDays`
            (eating again within 3 days = leftovers, USDA 3-4 days),
            `shopDishes`, `recipeFood` (I ate it). QA `qa/run.sh
            recipe-window.cjs` (PC + phone, EN/HE, light/dark, 320-1280).
        [x] 5b own Kitchen recipes in Food > My meals (chips + window; + Eat =
            one meal with my swaps; name opens the recipe window).
            `loadFoodsIL` moved to `src/ui/foodsData.ts` (no import cycle).
        [x] 5c tiles (`RecipeTile`, 3/row, 2 phone, missing-count badge once
            something is ticked, ♥), chips several at once (`CAT_GROUP`: same
            group = either, groups = both; "Cooked before"; remembered
            `bloom-kt-cats`), ⌄ "+N" shows the rest (`CatChips` measures;
            hidden chips = visibility hidden), Taste = real filter (`tasteOK`:
            kitchens + spice levels `spices`, none = all; own recipes skip the
            kitchen filter; hawaij = well spiced, not hot), "Your taste:"
            removable chips in Recipes + empty idea card.
        [x] 5d search shows WHY each dish matched (`src/shared/recipeSearch.ts`,
            tested: name > ingredient > tag per word, matched words marked,
            rows instead of tiles while searching, best matches first; EN + HE
            words both work, geresh/apostrophes unified). The "Products"
            switch (recipes that use a product) moves to phase 6, because it
            needs that phase's brand list. Shopping amounts round pieces UP
            (`amountLabel(..., buy)`) and wrap on small phones.
        [x] 5e whole-day main page (demo F): meal chips Breakfast / Lunch /
            Dinner (`bloom-kt-meals`, at least one stays on), one idea card
            per picked meal still ahead (‹ Back / Other › each; ideas kept per
            device for the day in `bloom-kt-ideas`), "Together: X kcal · Y g
            protein" + fits / N kcal over what's left today (2+ cards),
            "Tell me what you like" only until Taste is set. Logic (kitchen.ts,
            tested): `dayPlan` (meals not eaten yet and before 11 / 16 / 22;
            none left -> tomorrow's), `MEAL_SHARE` 25 / 40 / 35 % (no official
            split; common advice 20-30 / 35-40 / 25-35 %), `mealsEaten` (Meal
            pill only), `pickIdea` (not seen, not on another card, meat/dairy
            waits between the cards = `kosherPairOK`, another main protein),
            `startAt` + `READY_SLACK_MIN` 90 (a dish must be ready by the meal
            + 1.5 h: no 12-hour hamin for lunch at 07:30). Craving / My fridge
            moved into the Recipes window (`.kt-modes`, `anyMeal`).
            CSS: `.kt-ideas` (NOT `.kt-meals`: that is the recipe window's
            meals stepper). QA: kitchen.cjs (cards, Back/Other, reload, chips),
            phone-menus checks only the top window when windows stack.
        [x] 5f a drawn picture PER DISH (owner approved demo D, tiles "B"):
            `src/data/dishPics.ts` = all 201 recipes, each drawn to look like
            the real dish (its pan / pot / plate / pita / glass + the main
            ingredients, e.g. cholent = dark pot + brown eggs), from the kit
            `src/data/dishKit.ts` (120x90, outline #5b4636, flat fills + light
            "shine", NO ids / gradients: many share a page; items drawn
            around 0,0 and placed with `at`). Own recipes: built from their
            ingredients (`autoPic`). Lazy chunk with the recipes (65 KB).
            `DishArt` (kitchenCore) = an image (data URL with the sticker edge
            inside; drawn once, so 200 tiles scroll smoothly); lists pass
            `lazy` = made when within 500 px, the rest a few at a time while
            idle (phone with CPU x4: open 0.6 s, scroll 44-58 fps; live SVG
            was 32-44). Test dishPics.test.ts: every built-in recipe has its
            own picture + well-formed. Drawing tool: `node qa/dish-sheet.cjs
            [from] [to] [height]` (PICK=1,2 / DARK=1) -> qa/shots. Phase 7's
            new recipes each need a picture (the test fails otherwise).
            Old 14 generic drawings (src/ui/dishArt.ts) removed.
        [x] 5g QA + docs (Dec 10): phase4, phone, phone-fps (now fixes the
            date: the sample days are Nov 2026), kitchen, recipe-window,
            kt-nut-words, phone-menus, health-redesign, texts, desktop
            kitchen-electron all pass; docs/HISTORY.md has the Kitchen.
        NEXT: phase 6 (products + brands): start with a demo for the owner.
  - [ ] 6 Products: ⓘ = the product in the recipe + all main Israeli brands
        + Recipes search "Dishes | Products" switch (moved here from 5d)
        (~60 packaged ingredients x 3-5 brands), detailed sticker drawn from
        the real pack (details must match, nothing cut), EXACT numbers
        checked against each product's package photos (label + ingredients),
        "★ Healthier" with the reason (kcal / salt / additives, colorings),
        tapping a brand shows its label, "Use it" changes the meal's numbers.
        OFF photos: images.openfoodfacts.org (allowed in the environment).
        Approved demos (Dec 8, scratchpad demo/): A (photo -> sticker), B (the
        ⓘ panel: In this recipe · ★ Healthier + reason + Use it · All brands
        tiles with "meal 413 (−11)" · label of the tapped brand · meal line),
        C column 2 = DETAILED drawing (3/4 view, lid top, real colours/text).
        Plan: 6a system + dairy, 6b spreads/sauces, 6c grains/bakery, 6d
        cans/frozen/sweets, 6e QA. Progress (Dec 10):
        [~] 6a (system DONE + 7 dairy products; more dairy NEXT):
            `src/shared/products.ts` (tested): Product = label per 100 g/ml
            AS PRINTED (3.25 stays 3.25 everywhere), ingredients HE/EN,
            E-numbers, checked date; healthPoints = Nutri-Score points +
            colours (+2 Southampton six / +1) + sweeteners +2 + preservatives
            +1 + other +0.25; healthierThan (>= 1 point better), whyBetter
            (real label differences + trade-offs), withProducts (product
            numbers AND names replace the MoH ones in every dish total /
            shopping / search), productName. Data `src/data/products.ts`
            (BRANDS, PRODUCTS, DEFAULT_PRODUCT per ingredient). Kitchen
            record `brand` (ingredient -> product id; default = key deleted;
            follows the account). Drawings `src/data/productPics.ts` (3/4
            view packs, each checked against the real photos; test
            productPics.test.ts: every product has one + well-formed, text
            uses textLength, Hebrew rtl) -> `ProductArt` (kitchenCore, data
            URL + sticker edge). Never draw a brand mascot or a famous
            character from a pack (a cartoon tuna, a cereal rooster): put a
            plain original picture in its place (StarKist: a small blue
            fish, `tunaFish`; Kellogg's: an ear of corn in green husks). ⓘ on a branded ingredient = `ProductWindow`
            (KitchenProducts.tsx, demo B): in this recipe + chips (Nutri-
            Score, red labels, additives), ★ Healthier card + reason + Use
            it, all brands tiles (meal kcal + diff), label of the tapped
            brand, "Meal with X" footer + Use it / ✓ In use. Recipes search:
            Dishes | Products switch while typing (Products = recipes using
            that product, "Uses: …"). Modal fix (common.tsx): Escape closes
            ONLY the top window (it closed 2 stacked windows). QA `qa/run.sh
            brands.cjs` (PC + phone 320-1280, EN/HE, light/dark: numbers,
            badges, Use it saved, Escape, search); drawings sheet `node
            qa/product-sheet.cjs [h] [out]` (PHOTOS=dir, DARK=1, SMALL=1).
            Done: cottage Tnuva 3/5/9, Strauss 5, Tara 5, Tnuva white 5,
            Piraeus feta 5; yogurt Tnuva Bio 3, Danone Bio 3, Danone MULTI 3
            (cups: `roundCup`, `squareTub` + CUP_SHAPE); milk (labels per
            100 ml, `perMl` 1.03) Tnuva 1% (old carton: no sat fat printed
            -> `notPrinted`, shown "—", never a reason), Tnuva 3%, Tara 3%,
            Yotvata 3% (carrageenan) (`carton` with a Box per pack size,
            gable or cap; Yotvata bottle). Plain milk = no red label
            (`factsFor` single; none of the packs has one). QA brands.cjs
            also opens milk + yogurt (overnight oats).
            Done (Dec 10, 2nd batch): yellow cheese Gilboa 5% (default;
            annatto + E202 on its list), Emek 9% (small photo: kcal /
            sodium / protein read, fat 9 + sat 5.9 fit the kcal), Emek 15%
            (`cheeseTray` = film top + clear side with slices); mozzarella
            Tnuva grated 22% (default; black pouch), Piraeus ball 22%, Gad
            baby 18% (lid tubs seen from above: round / D shape). Israeli
            red label drawn by `redMark` (sodium / sat fat), `stamp` =
            kashrut stamp. Fairness: `healthierThan` counts additives only
            when BOTH ingredient lists are known (an unknown list never
            wins); `whyBetter(a, b, ing)` never gives plain dairy's lactose
            (both <= 5.5 g sugars) as a sugar reason. `size` may be '' (no
            photo shows it; the pill is hidden). QA brands.cjs also opens
            mac & cheese (yellow cheese) + homemade pizza (mozzarella).
            Sheet: `ONLY=gilboa,emek PHOTOS=... node qa/product-sheet.cjs`.
            Labneh DONE (Dec 11): Jacobs Farm 500 g (default, closest to
            the MoH labneh; no red label) and Rama "לבנה אלהנא" 800 g (red
            sodium label on the tub, E202 + E1401); pick for Rama = Jacobs
            (less salt + more protein, but more kcal). Drawings `ramaLabneh` /
            `jacobsLabneh`: `roundTub` got options (body width `bw`, rim fill,
            `groove` = double rim, inner disc colours, shine) and
            `tubPrint(geo)` = prints that curve around the tub in the 3/4 view
            (`y`, `arc`, `band`, `half`); `cow()` (Holstein or one colour),
            `smooth()`. QA brands.cjs opens the labneh pita too.
            Butter, parmesan: only ONE pack each has a label photo on OFF.
        [~] 6b spreads/sauces. Tahini DONE (Dec 10): Al Arz 1 kg (default),
            Har Bracha (no fiber line -> `notPrinted` fiber; `gradeOf` gives
            no Nutri-Score fiber points for it, the official rule; red sat-fat
            label on its front), Achva 350 g, Baraka whole-sesame 310 g
            (★ healthier: less sat fat + salt, more fiber), Shufersal.
            `Product.red` = red labels as printed on the front (100% sesame
            fronts show none, Har Bracha's shows one), `redOf`. Hulled tahini
            160-220 mg sodium (salt-water hulling), whole-sesame ~10-20.
            Drawings: `packBody`, `screwCap`, `grains` (seeds, one path per
            colour = small SVG). `.pr-better` wraps on narrow phones (Use it
            under the reason). QA brands.cjs opens homemade hummus too.
            Silan DONE (Dec 10): Yad Mordechai 630 g (default; no fiber line
            -> `notPrinted`) and Kaliat Gat 840 g; 100% dates = single food,
            no red label on either front, same Nutri-Score (D) -> no ★ pick.
            Drawings `yadMordechaiSilan` / `kaliatGatSilan` (+ helpers
            `dateFruit` = a crinkled Medjool date, `veganHeart`). QA
            brands.cjs opens "Chicken thighs with silan" too.
            Skipped (no label photo on OFF): honey, mustard, soy sauce,
            mayo-light; amba / halva / broth not checked yet.
            Hummus DONE (Dec 10): Tzabar restaurant 700 g (default; no fiber
            line -> `notPrinted`; OFF's 7.9 g fiber is not on the pack) and
            Shamir Abu Gosh 200 g. Fairness rule: `healthierThan` drops fiber
            from BOTH sides when either label leaves it out (like additives
            only when both lists are known) -> Tzabar beats Shamir (less kcal
            / sat fat, more protein; but more salt). Shufersal Asli (blurry
            label) and Achla (front only) skipped.
            Peanut butter DONE (Dec 10): Skippy classic 454 g (default, closest
            to the old MoH numbers; red sat-fat label by the rules: 9.4 > 4,
            sodium 400 is not ABOVE 400; its only front photo is an older jar
            without one), B&D natural 350 g and Shkedei Tavor 1 kg (peanuts
            only: `red: []`, both fronts carry the green mark), Shufersal
            "Let's Go Nuts" 510 g (no photo of its ingredient list -> ingHe ''
            = no additive claims; one red label at the jar's edge = sat fat).
            Each label adds up by its own rule (Skippy counts fiber as 4 kcal,
            B&D / Shufersal 2, Tavor 0; tests check each). Tavor is the
            healthier pick for all three. `whyBetter`: no salt / sugar reason
            when both are inside the EU "low" range (Reg. 1924/2006: sodium
            <= 120 mg, sugars <= 5 g, 2.5 g for drinks): B&D 6 vs Tavor 32 mg
            sodium is no reason. Drawings: `podShape` / `peanutPod`, `kernel`;
            Tavor's pile = one pod in <defs> reused with <use href> (a
            drawing must stay under 40 KB, test). QA brands.cjs opens "Apple
            with peanut butter" (4 tiles, Skippy red label, Tavor pick,
            Shufersal "not known" list, B&D no red label).
            Amba / halva / broth skipped (no readable label photo on OFF).
        [~] 6c grains / bakery (started Dec 10). Cornflakes DONE: Telma
            "קורנפלקס של אלופים" 850 g (default; the MoH cornflakes entry is
            Telma's; no sat-fat line -> notPrinted; E471 emulsifier),
            Kellogg's Corn Flakes MAXI 750 g (red sodium label on its front;
            Hebrew list = translation of its English one), Rami Levy 750 g
            (Na 400 is not ABOVE 400: no red label). Labels add up with fiber
            at 2 kcal (tests). Pick: Kellogg's -> Telma (less salt + sugar);
            none for Telma / Rami Levy. Fairness rules in `healthierThan`
            (products.ts): `alignTo` = label numbers that are not really
            different (same bars as whyBetter: kcal 5 / 5%, sat fat 0.5, salt
            20 mg / 10% and only above 120 mg, sugars 1 g and only above 5 g,
            fiber 1 g, protein 1 g) count as equal, so a Nutri-Score step
            (protein 7.9 vs 7.0) can't make a pick alone; a pick needs at
            least one real reason (a pro in whyBetter); near ties (< 0.5
            point) -> fewer "but" trade-offs, then fewer additives. Every
            earlier pick stayed the same (checked). Drawings: `cerealBox`
            (3/4 box, side strip skewed on, tuck flap), `FLAKE` + `flakes`
            (one flake in <defs>, a <use> per flake), `telmaCornflakes`,
            `kelloggsCornflakes` (name in a script font: Segoe Script on
            Windows, Dancing Script on Android; other fonts still fit, the
            width is fixed), `ramiLevyCornflakes`. QA brands.cjs opens "Oven-
            baked schnitzel" (3 tiles, Kellogg's red label, Use it -> Telma
            pick -> back to default, Rami Levy no red label). The kosher test
            in products.test.ts uses `nameKind` (whole words: "מתחלב" =
            emulsifier, not milk).
            White pita DONE (Dec 10): Eichut HaPita 1 kg (default, closest
            to the MoH white pita; no sat-fat line -> notPrinted; fiber 0.1
            as printed) and Bernoli (no pack weight on the photos -> size
            ''); neither ingredient list is visible (ingHe ''); no red
            labels; no pick (one has less salt, the other more fiber).
            Merkaz HaPita "אסלית" skipped (blurry label). Drawings `pitaBag`
            (tied bag, pita inside), `wheat`. QA brands.cjs opens "Classic
            sabich pita" (Hebrew row found by "פיתות": "פית" is also in
            "כפית"). Fixed: tile "meal 734 (−3)" showed "(3−)" in Hebrew ->
            `<bdi dir="ltr">` (QA checks the minus is on the left).
            White flour DONE (Dec 11): Dagan "לבן בהיר" 1 kg (default) and
            Sugat 1 kg, both milled by Stibel, 347 kcal; no fiber / sat-fat
            line (notPrinted: the sat-fat row shows "—", a missing fiber
            row is left out); same food -> no pick. Drawings `flourBag`
            (front + side gusset, top = folded paper / crumpled plastic),
            `earLine` (outlined wheat ear). Pack size pill is now in the
            reader's language (`sizeText`: "1000 גרם", "1 ק״ג", "1 ליטר";
            a bare "1000 g" showed as "g 1000" in Hebrew). QA brands.cjs
            opens the latkes too.
            Chickpeas (can): Willifood's label says "per 100 g drained" but
            its numbers (85 kcal, 278 mg sodium) are the whole can with its
            water (50% chickpeas, 0.7% salt) -> NOT used (dish numbers
            would be half). Yachin "חומוס הבית" is fine (drained column 113
            kcal, Na 380, fiber 6, protein 6; + baking soda) but needs a 2nd
            trustworthy brand; Strauss' "label" photo on OFF is a UK cookie.
            Tuna DONE (Dec 11): every label is per 100 g DRAINED
            (`Product.drained`: the label says "Per 100 g drained", the
            recipes weigh drained tuna too). Viliger 4 x 140 g (default,
            closest to the MoH tuna; OFF had its sodium as 180, the label
            says 280), StarKist 4 x 160 g (the pick for Viliger and Filtuna:
            less salt + more protein, but more kcal), Filtuna (one can; no
            photo of its ingredient list or weight), Rami Levy 4 x 160 g
            (sodium printed 197.72). No red labels. Drawings: `tunaSleeve`
            (4-can sleeve in 3/4 view: printed front with a cap over each
            can, `Caps` round (StarKist) or flat tab, top with ridges, open
            end with the silver cans), `filtunaCan` (squat can, printed
            lid), `tunaFlakes`, `tunaRoll`, `tunaSalad`, `tunaFish`, `frill`
            (lettuce), `blob`. QA brands.cjs opens "Tuna salad" (4 tiles,
            drained wording, StarKist pick, Filtuna no size, Use it + back).
            Whole wheat bread DONE (Dec 11): Duet "לחם מלא אמיתי נורווגי"
            ~650 g (default, closest to the MoH bread; sourdough, seeds,
            E282; 399 mg sodium is not ABOVE 400 = no red label) and
            Lachmenu "לחם 100% קמח מלא" 600 g (172 kcal, protein 14.1, fiber
            13.1: added gluten + oat fiber; no sugars line -> notPrinted;
            sodium 495 but its 2025 panel shows no red label -> red [] as
            printed; E282, E202 + emulsifiers). Its energy adds up with fiber
            at 0 kcal: the label-sum test now takes the best of fiber 0 / 2
            / 4 kcal per g. Pick: Lachmenu for Duet (72 kcal less, more fiber
            + protein, but more salt). Drawings: `loafBag` (sliced loaf
            standing in a clear bag, 3/4 view; twisted neck + clip, or a
            folded flap), `sliceLines`, `seededCrust`, `lmIcon` (Lachmenu's
            tile icons), `duetBread`, `lachmenuBread`. QA brands.cjs: the
            same "Tuna salad" (120 g bread): 2 tiles, Duet label, Lachmenu
            pick + "—" sugars, Use it + back.
            Rice DEFERRED (Dec 11): the "jasmine" pack 7290008597906 is
            Shkedia (not Sugat) and its label is per 100 g COOKED only (123
            kcal; recipes weigh dry rice); Shufersal basmati 7296073286073 =
            dry label (336 kcal, protein 7, carbs 78 incl. fiber 2, fat 0,
            Na 0; "אורז לבן ארוך"); a vacuum "אורז לבן קלאסי" 7290010068531
            has a dry label (360 / 7.13 / 80 / fiber 1.3 / fat 1 / sat 0.2)
            but no readable brand; Shufersal long, Rizelle, Tilda, Field
            Good, Sugat basmati: no photos on OFF. Needs a 2nd branded dry
            label.
            Olive oil DONE (Dec 11; 113 recipes): every label per 100 ml
            (`perMl` 0.915 = olive oil at 20 °C), extra virgin only: Jahshan
            1 L tin (default: made in Israel, per 100 g its sat fat is the
            closest to the MoH olive oil; no sugars line -> notPrinted),
            Ybarra, Taaman, Shufersal (clear glass), Neria (Shufersal's own,
            dark glass; OFF had its sat fat as 0.4, the label says 14.6).
            No red labels, all Nutri-Score B (`factsFor`: olive / canola /
            walnut oil count as 100% "fruit & veg", the Nutri-Score 2023
            rule, same as nutrition.ts `goodOil`), no ★ pick (all but the
            same). Drawings: `squareBottle` (the 750 ml "Marasca" in 3/4:
            front + side face, shoulders into a round neck, bead, cap;
            `front` / `side` / `inside` / `shoulder`), `oliveLeaf`, `olive`,
            `waxSeal`, `HSERIF` (Hebrew book serif), `jahshanOil` (tin with
            a silver top + small cap; no photo shows the top). QA brands.cjs
            opens the olive oil in Homemade hummus (5 tiles, per 100 ml, B,
            no pick, Neria label, Use it + back). Canola oil: only Taaman
            has a label photo (needs a 2nd brand).
            Grains checked (Dec 11, 30 packs downloaded to prod/det): only
            ONE readable label each, so no brand list yet: pasta = La Pasta
            Italia fusilli (Tomer) 7290014534681 dry 360 / fat 1.5 / Na 0 /
            carbs 73 / sugars 3 / fiber 2.9 / protein 12.5; whole couscous
            Couscous Mazon 7290002040088 dry 360 / 1.8 / sat 0.5 / Na 2.5 /
            73 / sugars 0.8 / fiber 8 / protein 11 (OFF's sat fat 1.2 is
            wrong); bulgur Sugat 7290100700419 dry 359 / 1.3 / Na 12 / 76.5 /
            sugars 0.6 / protein 10.4 (no fiber or sat-fat line); oats,
            breadcrumbs, lentils: no label photo at all. Other grains (only
            ONE label photo so far for tortilla Saborito 7290015009126,
            ptitim Osem 7290106575011, whole wheat pita Al-Shams
            7290015410304). Cans: chickpeas only Yachin (2 packs, same
            brand: deferred); crushed tomatoes / tomato paste / olives: no
            label photos on OFF (only Rami Levy green olives). Labneh: done
            (see 6a); parmesan Zanelli only. Most used: crushed tomatoes 27
            recipes, rice 23, pita 17, flour 15, whole wheat bread 14,
            chickpeas 14, tomato paste 11, olives 11.
            Photos are in scratchpad prod/det/<code>; `node sheet.cjs
            $PWD/det $PWD/out.png codes...` (FULL paths) = label sheet;
            `node raws.mjs det <code> full` = every raw photo; OFF search
            results in prod/dl2 (`python3 -I cands.py dl2 <keys>`); box
            fronts on a 10% grid: `python3 -I scratchpad/tools/grid.py img
            out x0 y0 x1 y1 [W]`. Israeli shop / maker sites are blocked here
            (only OFF works).
        Data tools (scratchpad prod/): OFF v2 search needs an account now, but
        `cgi/search.pl?...&json=1` works (search.mjs, 7 s apart, 503s happen);
        product API + images work (detail.mjs -> det/<code>/{p.json,front,nut,
        ing}.jpg); sheet.cjs = contact sheet; crop.py = zoom. OFF numbers DO
        have mistakes: Tnuva cottage 3% sat fat label 1.8 (OFF 1.95), Tara
        cottage sodium 380 (OFF 350) -> always read the photo.
        Verified so far (label photos): cottage Tnuva 5% 95/p11/c1.5/s1.5/f5/
        sf3.25/na350; Tnuva 3% 77/11/1.5/1.5/3/1.8/350; Tnuva 9% 128/10.5/1.2/
        1.2/9/5.85/350 (milk, salt, calcium); Strauss 5% 97/10.2/2.4/2.4/5/3/
        320 (+cream, carrageenan, locust bean, guar); Tara 5% 97/10.1/3/3/5/3/
        380 (milk, milk components, salt).
  - [ ] 7 +100 recipes: kosher only (no shellfish, no meat+dairy), from all
        over the world, made with Israeli products, recommended product per
        ingredient.
- Round 5 released (Food upgrade + Kitchen, Nov 28 2026; owner pasted the
  library Firestore rules). Details of what it contains: "Round 5" notes
  below. Ask the owner how it feels in daily use (Kitchen ideas, cook mode,
  shopping list) and how the keyboard + "Missed N" (round 4) behave on the
  real phone.
- Kitchen idea cards: now one card per meal (phase 5e, demo F, above).
  Each card keeps the ideas it showed (`hist`/`pos` in KitchenTab): Back
  goes to the previous ones, Other goes forward through them, then new
  ideas. Search lives in the Recipes window (every word must match name,
  ingredient, kitchen, meat/dairy/parve, meal, craving).
- **Health calm redesign (owner, Nov 29; chose "A + current layout"):**
  - [x] Today: `HealthToday.tsx` = `TodayRings` (4 rings kcal / protein /
        water / meds) + `TodayList` (one list: Water row with − | "+ 150 ml"
        split button | total, ▾ = 50/100/150/250 + other, remembered per
        device in localStorage `bloom-water-step`; Mood / Sleep / Energy·
        Stress rows open the old pop-ups; one row per dose with a tick;
        Food row -> `DayFoodWindow` (table + Add); Body row -> BodyEdit;
        that day's tests/visits as rows). Old CheckinCard / TodayTiles /
        TodayFoodCard / TodayBodyCard removed. CSS `.cl-*` in app.css.
        QA: health-redesign (water +/−/sizes, rows, tick) + phone-menus pass.
  - [x] Food (owner approved demo; + sugars as teaspoons, 1 tsp = 4 g):
        `FoodTab` = search bar with tool icons inside (barcode, ★ Again,
        My meals -> chips under the bar), pills + Add button only once you
        type (`FoodAdd calm`), day list card ("Today's food · N", Repeat at
        the bottom); side = Totals (`cl-card`) + rows History / Calorie
        balance / My meals that open windows (`cl-win`). Water card removed
        from Food (it's on Today).
  - [x] `Modal` now renders into `.app` (portal; keeps `.phone` styles) and
        Escape closes only the top window: windows opened from windows /
        cards are never clipped. All QA passed after it.
  - Medicines: owner said the current page is better -> UNCHANGED.
  - [x] Body (owner: keep EVERY feature): `BodyCard` = calm list, type
        straight into Weight / Exercise / Steps rows (prefill + "since"
        change + weigh-in day kept), "Weight chart ›" row -> window (ranges,
        trend line). `TestsCard` = rows (name · value · date ›), show all,
        "Results over time ›" -> window (chart + list), "+ Add a result"
        row. Trends + About you + month summary unchanged. QA: steps typed
        are saved, chart / test windows open (health-redesign).
  - Released (owner said release, Nov 29). Ask how it feels in daily use.
- **More recipes (owner, Dec 4): +130 → 201 recipes** (111 Israeli /
  Middle Eastern / North African): `src/data/recipesIL1.ts` (classics,
  spreads, salads, rice/ptitim), `recipesIL2.ts` (chicken, meat, fish,
  soups), `recipesIL3.ts` (patties, pies, dairy pasta, breakfast, sweets,
  + 12 favourites); helper `recipeKit.ts` (`R`); 34 new ingredients in
  ingredients.ts (MoH codes; dark chocolate counted dairy to be safe).
  Recipes window: one scrolling row of category chips (All · Israeli ·
  Soups · Salads · Chicken · Meat · Fish · Vegetarian · Breakfast ·
  Snacks · Sweet · ≤25 min · Easy · Liked · Mine; `inCat` in Kitchen.tsx,
  from cuisine / tags / main protein / meal / time) + count + Sort
  (A–Z / Quickest / Most protein / Lightest); both remembered per device.
  Tests: kitchen.test.ts (side salads may be 60+ kcal). QA kitchen.cjs
  checks every category has recipes.
- Later (not started): grow the built-in Israeli product list (run
  `scripts/fetch-foods-off-il.mjs` again: grade c + unknown/all slices were
  missing), more recipes (owner: "~60 now, more later"), maybe kitchen
  tools (no oven / air fryer) in Taste.
- Owner rule: every feature always goes to BOTH the PC and the phone app.

### Round 5 (released): what it contains
- **Round 5 = Food upgrade (owner chose, Nov 2026; released).** Every
  part must be really accurate and logical (owner). PC + phone.
  - ml for drinks AND liquid foods (e.g. Modulen), not only grams.
  - Healthy / not healthy: auto by logic first (Nutri-Score-style from the
    MoH data: sugars, sat fat, sodium, fiber, protein; refetch with
    `saturated_fat`, `sodium` from data.gov.il), separate small mark next to
    the pill (green "Healthy" / orange "Less healthy"), tap to change; a
    correction is remembered and shared with all Bloom users (only food
    name + healthy/not, never who/when).
  - Accuracy: cups/spoons/slices (MoH portions in foods-il.json `units`),
    copy from package label (still look up the product data first; label
    edits = "my product"), cooking-oil quick add, exact-mark per line
    (weighed/label/barcode = exact, pieces/typical = "≈") + day ± range.
  - Knowledge: shared product library (all users, name + nutrition only),
    bigger offline DB (Israeli Open Food Facts products with barcodes,
    built in), online search ON by default, phone camera barcode scan.
  - Features: recent + favorites first, repeat a meal / copy a day, macro
    goals (carbs/fat split from the calorie goal), Israeli red-label marks
    (sugar/salt/sat fat) + day count, weekly food report, fiber + sugar
    goals (fiber 25-30 g; WHO free sugars < 10% kcal), eating out S/M/L
    (typical weights, "≈").
  - Shared data needs new Firestore rules (owner pastes them) + a design
    demo before building.
- **Round 5 also = Recipes / Kitchen (owner, Nov 2026; build TOGETHER with
  the Food upgrade, one release; check-in pause every ~15 min).** NO AI:
  built-in recipe database + rules (filters + scoring), offline. Recipes
  are original (no copying sites), nutrition computed per gram from MoH data
  (USDA cross-check); accurate amounts (real-recipe quantities).
  - Suggest by: time of day / what's eaten today (calories left, protein
    left, fiber), variety (already fried -> grilled/baked; no same protein
    twice a day), taste profile, ratings; "Another one" button; real
    research rules (MoH guidelines, protein ~0.4 g/kg per meal, veg+fiber
    daily, limit fried, WHO sugars).
  - Kosher only: never meat + dairy; waiting times from logged food (real
    clock): Taste > "Waiting between meat and dairy" (Dec 2026): after meat
    1 / 3 / 6 h (default 6), after dairy rinse only / 30 min / 1 h (default
    30; tip: hard cheese often like meat) (`meatWaitH` / `dairyWaitMin`,
    `kosherClock`). "Quick" = 25 min everywhere. Parve alternatives (margarine
    for butter, non-dairy cream…); NO vegan meat substitutes.
  - Taste profile setup (cuisines e.g. Middle Eastern, spice level,
    dislikes/allergies, kitchen tools, servings). "Never suggest X" button
    per ingredient (e.g. tofu): never again; recipes swap it for a real,
    working substitute.
  - Easy/medium/hard + short/long time filters; clear step-by-step; Cook
    mode (big steps + timer per step) -> one tap logs it to Food.
  - Rate + learn (thumbs up/down). My own recipes (create; nutrition from
    ingredients: kcal, sugars, protein, etc.).
  - Weekly plan + shopping list; shopping list items can be marked
    out / in stock manually (finished chicken -> mark; re-mark when bought).
  - "What can I make?" (pick what's in the fridge), Craving swap (healthier
    version of the craved dish), Batch cooking = toggle + number of meals
    (covers cooking for two); amounts scale accurately.
  - Ingredients/products must be available in Israel (general items ok).
  - **Layout = "Mix A + B" (owner chose; the first busy demo was rejected as
    messy: keep it MINIMAL, few words, lots of space):** Health tab
    "Kitchen" opens to ONE meal idea (sticker, name, "35 min · 520 kcal ·
    46 g protein", buttons Cook it / Other), "Why this?" behind a small ⓘ,
    a small "I'm craving… · My fridge" link under it, and 4 small icons at
    the bottom: Recipes, Plan, Shopping, Taste. Each opens its own clean
    page/window. Same on the phone. (Dec 2026, phase 5e: one idea card per
    picked meal; craving / fridge moved into Recipes. Still minimal.)
  - **Build phases (check off; pause every ~15 min):**
    - [x] 1 Data: foods-il.json now has saturated fat + sodium (rows: ...,
          sugars, fiber, satFat, sodiumMg); `src/shared/nutrition.ts`
          (tested): Nutri-Score 2023 (thresholds from Open Food Facts'
          reference code, raw.githubusercontent.com reachable; wikipedia /
          pubmed / santepubliquefrance are blocked here), A/B healthy, C no
          mark, D/E less healthy; Israeli red labels (solid 400 mg Na / 10 g
          sugar / 4 g sat; liquid 300 / 5 / 3; plain single foods exempt);
          liquid detection + density (cup grams / 240). `ilProduct` fills
          grade, red, liquid, density. NEXT: phase 2 UI.
    - [x] 2 Food UI (owner approved demo food2: Add = one number + one unit
          menu g/ml/cup/tbsp/piece/box, "Fix values" + "+ oil" small links;
          list = one small dot green/orange + ≈ for estimates; totals =
          kcal/protein/carbs/fat/fiber/sugar bars + red-label count + Week
          report). DONE 2a: one number + unit menu in Add food
          (`amountUnits`/`unitGrams`/`nutrientsFor`/`startGrams` in food.ts,
          tested; ml for liquids incl. Modulen; cup/spoon/slice from MoH =
          "≈"; food lines store ml/qty/unit/exact/grade/red + fiber/satFat/
          sodium; editor = one amount field in the line's own unit;
          `amountText` shows "≈" for estimates). DONE 2b: `HealthDot` on
          every line (green/orange/none; tap = Healthy / Less / Automatic,
          saved as `foodpref` {key, healthy}; `healthMark`/`gradeOfFood`/
          `foodKey` in food.ts), nutrition label shows the mark + Israeli
          red labels (עתיר סוכר/נתרן/שומן רווי). Tiny pieces (<5 g) don't
          start in pieces. DONE 2c: Totals card = kcal (≈ + "± N" from
          estimates) + Protein/Carbs/Fat(max)/Fiber/Sugars(max) bars vs
          `macroGoals` (health.ts, sourced, tested) + red-label food count
          (`foodTotals`). DONE 2d: "Fix values" link under the nutrition
          label + "Copy from the package" (typed food / nothing found) =
          `LabelEditor` -> `myproduct` health record {key (product id or
          my:<id>), name, brand, per100 incl. satFat/sodium, liquid};
          `withMine`/`searchMine`/`ilByCode` (food.ts, tested): your
          products come first ("Mine") and replace database values; "+ oil"
          link = olive oil (MoH 82104000) by its own spoons, "≈". Eating out
          S/M/L = the MoH small/medium/large portion units already in the
          unit menu ("≈"). DONE 2e: "Again" chips (`RecentChips`: ★
          favorites first, then recent foods, one tap = same amount again;
          in the Food tab and Today's Add food window), ★ in the food
          editor (`FavStar`, foodpref.fav), "Repeat…" link on the day's
          list (`RepeatMeal`: last 7 days' meals, copies all its foods)
          (`recentFoods`/`pastMeals`/`copyFood`, tested). DONE 2f: "Week
          report ›" under Totals = `WeekReportModal` (`weekReport` in
          food.ts, tested): avg kcal/protein of finished fully-logged days,
          healthy/less % of calories bar, red-label count, top 5 calorie
          sources, most eaten, closest/farthest day to goal. Phase 2 QA:
          health-redesign + phone-menus pass. NEXT: phase 3.
    - [x] 3 Shared: `library` Firestore collection (one doc per product:
          key, name, brand, barcode, liquid, per100, up/down votes,
          updatedAt; rules in firebase/firestore.rules: any signed-in user
          reads/adds, votes move by 1 only, no other fields, no deletes;
          tested on the emulator). `src/ui/foodLibrary.ts` = cached copy
          (downloads only changes, max every 10 min): "Fix values" /
          "Copy from the package" publish name + values; the healthy dot
          sends your vote (`voteDelta`, each person counts once); mark =
          yours > users' majority (>= 2 votes, `votedMark`) > automatic.
          Shared products show in search as "Bloom". Online food search
          ON by default (one-time switch `foodOnlineV2` in normalizeSnapshot).
          Barcode: back camera (facingMode environment), your own + shared
          products first (works offline), unknown barcode -> "Copy from the
          package" saved as off:<barcode>. Dot order (Dec 2026): yours >
          the line's own old pill (Healthy / Treat / Fast food) > users'
          votes > automatic. **OWNER MUST PASTE THE NEW RULES
          before release (Firebase console -> Firestore -> Rules).**
    - [x] 4 Bigger offline DB: `offILProduct`/`searchOffIL`/`offILByBarcode`
          (food.ts, tested), lazy `loadFoodsOffIL`; products before MoH
          general foods; barcode: own -> shared -> built-in -> online.
          DATA: src/data/foods-off-il.json = 1,248 Israeli OFF products
          (ODbL, "partial": true). OFF caps a search at 1,000 results and
          answers 503 a lot, so `scripts/fetch-foods-off-il.mjs` goes in
          slices (default order, Nutri-Score a-e, unknown/all by sort),
          caches pages in /tmp/bloom-off-il, skips bad rows (kcal vs
          macros > 30% off, sugars > carbs, sat > fat); `CACHE_ONLY=1`
          rebuilds from cache. To grow it later: run it again (grade c and
          the unknown/all slices were still missing).
    - [x] 5 Recipes DB: `src/data/ingredients.ts` (130+ ingredients, each =
          a MoH code; a few spices/red lentils use USDA values with source;
          kosher meat/dairy/parve, group, aisle, piece weight, swaps that
          never add dairy to meat) + `src/data/recipes.ts` (71 original
          recipes, EN/HE, grams of raw ingredients, steps with timers, meal,
          cuisine, method, time, level, servings, art, tags, crave keys).
          `src/shared/kitchen.ts`: `recipeNutrition` (sum per gram from
          foods-il.json), `kosherOf`, `kosherProblem` (tests: no meat+dairy,
          no fish with meat/dairy, kcal ranges, Atwater check).
    - [~] 6 Kitchen. DONE 6a engine (`src/shared/kitchen.ts`, tests in
          kitchen.test.ts): `slotFor` (clock), `foodKosher` (MoH group /
          words / saved `kosher` on food lines), `kosherClock` (6 h / 30 min),
          `applySwaps` (never + ALLERGIES -> swap or drop spice or skip dish),
          `suggest` (calories left per meal, protein 0.4-0.6 g/kg a meal,
          fiber, veg >= 150 g, fried never twice a day, Nutri-Score of the
          dish (`dishGrade`), sodium/sugars, variety of main protein + recent
          dishes, taste cuisines/spice/thumbs, crave, fridge with `missing`),
          `scaleRecipe` (batch), `kitchenAmount` (pieces / tsp / tbsp),
          `shoppingNeeds`. Types: `HealthKitchen` (one record: taste, rated,
          plan, have/out, batch), `HealthMyRecipe`, HealthFood.kosher.
          DONE 6b `src/ui/Kitchen.tsx` (Health sub-tab "Kitchen", after Food):
          idea card (DishArt: a picture per dish since 5f, Cook it / Other, ⓘ why,
          kosher wait pill, "I'm craving… · My fridge"), 4 tools: Recipes
          (search + filters + "My own recipe" editor with meat+dairy block),
          Plan (7 days, "Fill the week" = `planWeek`: dinner ~35% of the day,
          no repeat, not same protein 2 days running, red meat <= 2, fish >=
          2, one legume), Shopping (plan needs by aisle - at home; tick =
          bought -> "At home"; "Ran out" -> back to buy; staples assumed),
          Taste (cuisines, spice, allergies, never list, time, level).
          Recipe view: per-meal nutrition grid, batch toggle + meals, never
          per ingredient (✕), like / not for me, add to plan (day chips),
          Start cooking -> Cook mode (get ready checklist, steps, timers with
          beep, log to Food as `kitchen:<id>` with kosher, ≈). Strings kt*.
          QA: `qa/run.sh kitchen.cjs` (PC + phone, EN/HE, light/dark) passes.
          NEXT: owner look; maybe kitchen tools (no oven / air fryer) in Taste.
          Rest of the original plan: suggestion engine (rules + scoring + kosher clock),
          taste profile, never-suggest + swaps, cook mode + log it, ratings,
          my recipes, craving swap, fridge, batch toggle + meals count, week
          plan, shopping list + pantry (out / bought).
    - [~] 7 QA: PASSED unit tests (198), health-redesign, kitchen.cjs,
          phone-menus (now opens every Kitchen window too), phone.cjs, real
          desktop app `xvfb-run -a node qa/kitchen-electron.cjs` (cook + log,
          EN/HE; needs `node node_modules/electron/install.js` in a fresh
          container). Test APK build started (workflow_dispatch on the work
          branch): run 75 PASSED (exe + apk). Product list built (1,248).
          BEFORE RELEASE: owner
          pastes firebase/firestore.rules (library) + says "release".


## Open ideas
- (none right now)
