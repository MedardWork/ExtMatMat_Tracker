# How the app's features work, and why

For whoever changes the code: the rules behind each feature and the person's decisions about it. README.md describes the same
things for users and lists every file; each js file's header holds its details. Read only the section you are changing.

## Calendar (2026-11-18)

Header tab **Kalendár** (`#/kalendar[/m|t[/<iso>[/p]]]`):

- **Témy, week**: an hour grid over the plan's hours (`PLAN_HOURS`); each day is its template (`days`) with that day's `changes` applied
  (a party, an evening out, a day trip, the diagnostic test). The week's topics fill its maths blocks
  in order, 1 block = half a session; what does not fit goes into reserve blocks (`flex` on Po / weekend /
  holiday days, as the plan's rules say); what still does not fit is listed in the week head (`PLAN_OVER`). Phones get the same week as a list of days. **Month** shows chips per day.
- **Poznámky** replaces the old Denník tab (journal.js is gone; `#/dennik…` routes land here): a note per day
  (`state.log` entry `k:"day"`) and per topic per day (`k:"t"`, links[0].t), saved as you type; the topics of a
  day are the planned ones plus those rated (`slvAt`) or noted that day. Entries without `k` are the old ones.
  The topic page's "Dnes v denníku" box writes the `k:"t"` note of today.
- **Topic page head** (`topicPlanHtml` in topic.js, 2026-12-19): one line per plan item of the topic (its own blocks, its review):
  the days as links to that calendar week, sessions, status (hotové / mešká / o n dní / práve teraz); "not in the plan" otherwise.
- **Overview** (js/components/plancards.js): today by the plan, next in the plan's order,
  last study day, pace. Milestones and rules are on Stav plánu.
- No separate ticks: a topic is done at level "ide to" or more (a lower level says nothing about work done: people rate
  topics "neviem" long before the plan reaches them); a review (`PLAN_REVIEW`)
  is done once the diary or the topic's own notes (not test tasks; `n.c`, non-empty) have a note about its topic from that week on; test scores live in `state.plan.tests`
  (merged per test by `at`, see `tidy` and `mergeStates` in state.js).
- **Pace** (`planPace` in calendar.js, 2026-11-20): only finished items count. The plan wants an item finished once
  `planEndOf(x)` is past: its last planned day; a test its date; an item with blocks in `PLAN_OVER` the end of the next week
  (the week head sends the rest to that week's reserve). Items whose days are running (today included) or still to come neither
  help nor hurt until finished: a finished one whose days have begun counts on both sides, one finished before its first day is a
  lead. `open` = past their end and unfinished, in plan order: the pace card's "Najprv dotiahni" (tests: "zapíš body"), "mešká"
  in "Ďalej na rade", and the AI text. Keep these three on `planEndOf`.
- **Measured pace** (`planMeasured` in calendar.js, 2026-12-14): `state.plan.doneAt[item] = {d, at}` = the day an item was first
  finished (`planSyncDone` in `render`/`refresh`; the day from the data: a topic's latest subtopic rating, a review's first note,
  a test's day; `d:null` once it drops below done, merged per item by `at`). Rate = sessions finished in the last 21 days ÷ 3 (total
  and per track); need = the slowest rate at which that forecast cuts nothing (largest "sessions up to an item in plan order ÷ weeks
  to its deadline"; a track's deadline = the end of its last week with a topic, a test its day; not deadline-first, which
  disagreed with the forecast when tracks interleave); forecast walks the unfinished in-scope items in plan order at the rate, items after their
  deadline are "pod čiarou". Card `#planForecast` on Stav plánu (slider = another rate, `cal.fcRate`), one line in the pace card,
  `planMeasuredText(m, full)` in `planAiText`; reuse `planMeasured()` / `planMeasuredText()` for any other status text. Minutes
  come from diary entries with `m` (the zápis `log`) and show only once one has them.
- **Review queue** (`reviewQueue` in calendar.js, 2026-12-14, A4 of the person's spec): priority = EČ points per test
  (`ecTopicIn(id).pts`, current scope) × weakness (1 − last scored topic test, else 1 − `LV[lv].w`). Candidates: in scope, points,
  level ≥ 1, **studied** (a scored test, its new-topic item begun, or level ≥ "slabo" and not ahead in the plan: a level alone means
  nothing), still weak (test < `TEST_WEAK`, or no test and below perfektne), and no review in the plan (open, starting within
  `REVIEW_DAYS` = 14 or late; or written in the last 14 days). Top 5: card `#reviewQueue` on Stav plánu, `reviewQueueText(5, true)`
  in Stav pre sedenie, "Návrhy opakovaní" in `planAiText`. `ensurePlan` recompiles only when `planDef()` is another object.

**The plan is data (2026-11-18).** The person never edits it by hand: they copy it for an AI in Kalendár → *Stav plánu* (card Plán),
ask for a change and paste the answer back; so the format is made to be easy for the next Claude to read and edit.

- `js/data/plan.js` holds `PLAN_DEFAULT`, a JSON object in the format `"maturita-plan-1"` (weeks with ordered items
  `{id, sessions, name?}`, tests, day templates `days`, `weekdays` / `periods` choosing the template, one-day `changes`,
  events, day_texts, milestones, rules). A pasted plan lives in `state.plan.def` (null = the default) with `at` and
  `hist` (the 10 plans it replaced); a full backup carries it, a plan-only paste changes only it.
- `js/planmodel.js`: `compilePlan(def)` builds the `PLAN_*` tables the calendar and the overview read (internal short keys:
  items `{id, w, s, n}`, `PLAN_REVIEW` = "opak:<topic>" items); `ensurePlan()` in `render`/`refresh` recompiles when the def
  changes. `validatePlan` (messages in Slovak with the JSON path), `planDiff` (preview), `planJson` (short lists on one line),
  `planFromText` (finds the plan in a whole AI answer or a full backup), `planAiText` (instructions + progress + plan).
  **When the format grows, change `compilePlan`, `validatePlan`, `planAiText` and `planDiff` together.**
- **A second exam after the maturita (2026-12-14), all optional, old plans compile unchanged:** `end` = the plan's last day
  (default `exam`; `inside()`, the day loop and `inPlan` use it, `exam` stays the maturita); `exams: [{date, name, track?}]`
  only shown (countdown card rows, notes-grid marks; an exam's `track` names that track's pace); a test's `day` (its own
  template, must hold a `"test"` block) and `points` (max, default 30); `track` on a week item, as the 5th element of a slot and
  on a change: a tracked block takes only its track's items, an untracked one anything (each track fills its blocks first, the
  rest in plan order; an item split between both is renumbered by time). `planPace(tr)` counts one track ("" = maturita);
  the pace card and the AI text list them when `PLAN_TRACKS` is not empty. Compiled `PLAN_END`, `PLAN_EXAMS`, `PLAN_TRACKS`.
- **Hours, patches, derived templates, fingerprint, CLI check (2026-12-17):** slot times run 00:00–24:00; the week grid shows
  `PLAN_HOURS` = whole hours from the earliest start to the latest end of any compiled day (7–23 without a plan), one window
  for the whole plan. A template `{base, shift:"+1:00", name?, note?}` is the base's slots moved (`planDays()` resolves it for
  `compilePlan`, `validatePlan` and `planDiff`; no `slots` beside `base`). A patch `{"format":"maturita-plan-patch-1", base, …}`
  (`planPatch`): top-level keys replace (null removes), `days` / `weekdays` merge per key, `weeks` as an object keyed by `from`
  merges fields into that week (null removes, new from adds), as a list replaces all. `base` = `planPrint(def)`, a 7-character
  hash of the content (key order does not matter), shown on the plan card and in `planAiText`; a patch for another print gets a
  warning in the preview. Applying a plan has "Späť" in the toast (it must set a fresh `at`, or the merge in `save` keeps the newer
  plan). `node dev/plan-check.js plan.json [new-or-patch.json] [--write out.json] [--from d --to d]`: errors, print, hours, items per
  block per day; with two files the app's diff and every day whose blocks changed.
- Template of a date: a test that day → its `day` or `"test"`; else the first `periods` entry it falls in (`weekdays_only` skips
  Sat/Sun); else `weekdays`. Ids: a topic id, `"opak:<topic>"` for a review, or a test id; each at most once.
- The UI (card, preview, history, `setPlan`) is in `js/views/info.js`. "Skopírovať len plán" copies `planText(planDef())` (the bare JSON, no AI instructions; 2026-11-20). Pasting a plan into "Vložiť postup" routes it to the plan card.
- A stored def that fails `validatePlan` is not used: the calendar falls back to the default and the Plán card says why (`PLAN_ERR`).
- No plan at all (`PLAN_DEFAULT = null` and nothing pasted, the public app): `PLAN_NONE`, empty tables; the calendar's Témy,
  the overview and Stav plánu offer "Vytvoriť plán s AI", whose text (`planCreateText`) asks the AI to ask the person first and
  shows it `planStarter()`, a small valid example plan. A fresh browser profile on `file://` shows this state.
- Check after touching the model: `node dev/logic-check.js plan pace`; `node dev/plan-check.js` shows a real plan day by day.

## Worked examples as tasks (2026-11-28)

The person asked that the worked examples of theory (`{ex:…}` blocks, 676 of them) be answered first and remembered.
js/exercise.js (header has the details): the steps and the result stay hidden; the reader types an answer. When `res` is a
plain number or a few (`exExpect` reads them from the TeX; intervals, ±, sets of words, equations are left out), the answer is
checked: decimal comma, fractions `26/3`, `2√3`, `π`, units and "x =" are fine, rounding to the decimals written passes,
values in any order unless the result is a point. Otherwise "Ukázať riešenie" opens it and the reader marks it. Marks are the
tests' ✓ / ½ / ✗ (✓ first try without help, ½ after a solution step shown or a later try, ✗ solution opened without a right
answer), changeable afterwards; "Skúsiť znova" hides it again (undo in the toast).

- `state.ex = {"<topic>/<hash of ex + res>": {r, a, h, n, u}}`, merged per key by `u`, reset = tombstone `del["ex:" + key]`.
  Editing an example's task or result gives it a new key (it starts again). STATE_V stays 4.
- Shown: "n z m riešených príkladov spravených" under the theory head, `done/all` per subtopic in the side list, "n príkladov ✓"
  on the Teória tab.
- A block can override the reading: `ans:[numbers]` (`ord:true` = in this order, `exact:true` = no rounding) or `ans:false`.
  `node dev/excheck.js` (`LIST=1` checked ones with their numbers, `LIST=2` the hand-marked rest, `LIST=3` choices) lists them;
  run it after writing examples and look at new lines: numbers that repeat the task (`f(x) = 7 pre x = 3`) need an `ans`.
  In `res`, bold numbers win over the plain text.
- `want:"v km²"` is shown next to "Tvoja odpoveď": the unit, or which numbers are asked for. It is not part of the key, so adding
  `want`, `ans` or `opts` keeps the reader's marks. Use `opts` when copying the task would pass as the answer ("vykráť 84/120").
- Leniency: a rounded result accepts the more exact value (20 for 20,15), `78,5 %` = `0,785`, an answer rounded within 5 % passes,
  one rounded further (0,1 for 0,069) gets "Blízko, ale zaokrúhlené príliš" and does not count as a try.
- 2026-12-30: all 808 examples were solved again by hand and the numeric ones by script. One result was wrong (c36, 0,4 % → 0,3 %);
  the other fixes were in what the app expected (numbers nobody asked for, right answers refused).
- **A choice** (the person, same day: "where a choice makes sense, a choice; where a number, a number"): `opts:["right", "wrong", …]`,
  the **first is right**, shown shuffled per example key (`exOrder`). A wrong click is struck through, the right one at the
  first try = ✓, later = ½. Options are Markdown with `$…$`. Every example whose answer is not a plain number has one
  (interval, set, equation, yes/no, which formula…), unless it is a proof, construction or table (marked by the reader).
  After 2026-11-28: 420 checked as numbers, 228 choices, 28 by the reader. Every new example gets `opts` or a numeric `res`.
  `mathcheck` does not read `opts` (the wrong options are wrong on purpose).

## Topic tests (2026-11-21)

The person asked for a short test per topic (written at the end of learning it): a score, a day, and the tasks as notes bound
to that test; shown in the calendar per day and topic, and wherever else it helps.

- Data (js/state.js, "topic tests"): `state.tests = {topicId: [{id, d, n, s, m, c, u}]}`: d = the day written, n = optional name.
  Not `state.plan.tests` (the plan's past papers, scored /30). **The score is counted from the tasks** (the person, same day):
  `testScore(tid, x)` = {s: sum of marks (✓ 1, ½ 0.5, ✗ 0), m: number of tasks, open: unmarked}. `testPct`, `scoreTxt`,
  `pctTxt`, `testCls`, `hasScore` therefore all take `(topicId, test)`. `s`/`m` on a test are only a score typed by hand in the
  first version; it wins until "Počítať z úloh" (`test-hand-off`) clears it.
  Its tasks are ordinary notes with `test` = the test's id and `res` = "ok" | "part" | "bad" | "", so editor, search, tombstones and
  merging are the notes' own. `topicNotes(id)` = the topic's own notes: use it wherever notes are listed or counted for a topic;
  `notesOf` stays for storage and search. A task whose test is gone shows as an ordinary note (`isTask`).
- Merged per test by `u` in `mergeStates`; `removeTest` buries the test and its tasks, `restoreTest` is the undo.
  STATE_V stays 4: `tests` is an optional key. Never bump STATE_V for an optional key: an older app reads an unknown v as v1.
- Topic page: js/views/topictests.js, section `#tTests` on the tab Precvičovanie. `ui.testEdit` = the test whose fields are open,
  `finishTest` drops a test left without name and tasks; route `#/tema/<id>/t/<testId>`; key T. "+ ✓ / ½ / ✗" (`task-quick`) adds a
  task with only its mark, shown as a chip (`bareTask`), and keeps the focus so Enter adds the next; "+ s poznámkou" opens the
  editor. The hint compares the latest score with the topic's level.
- Elsewhere through js/components/testcards.js (styles in css/tests.css): month cells and day heads of both calendar panes,
  diary rows (with "+ test": `ui.pendingTest` opens the topic with a new test on that day), the overview card "Testy z tém"
  (latest, na zopakovanie, hotové bez testu), the topic list (badge, filter "Slabý test"), quick search, "Naposledy",
  and "na konci krátky test" / the score on a topic's last block in "Dnes podľa plánu".
- **Zápis zo session** (js/zapis.js, 2026-11-21): the person moves tests kept as notes in old AI study sessions into tests.
  `zapisPrompt()` (button in the import box of Nastavenia) asks that session's AI for a `"maturita-zapis-1"` block: per topic a level
  (as of the session day; skipped for a subtopic rated on a later day), tests with tasks, `from_note` (the note that held the
  test, removed), notes re-rated. The person's tutor (their own rules, 2026-11-21) writes **one note per task**, mini tests too
  (part A + B, "Ako sa darilo"), so a task names its note (`note`: id, plus `title`: its exact title, tried when the id is not in the app; an AI that lacks the ids makes up plausible ones, 2026-11-21) and that note **moves** under the test with its
  text (no duplicate); ✓ = first try without help, ½ = fixed later / after theory or a similar task, ✗ = after "ukáž postup".
  Levels may be names ("ide to"). The prompt tells the session not to return the whole tracker file (its rules otherwise do). `importText` routes such a paste to `zapisPreview` → "Pridať do postupu" → `zapisApply`
  (adds, never replaces; undo restores the state before). Its `notes` (2026-11-27): an existing note is re-rated; one with `text`
  the app lacks (exact title) becomes a new ordinary note; the id of a test's task takes it out of the test (`taskToNote`). On the
  topic page a task has "Do poznámok" (`task-out`) and an open test "Zrušiť test, úlohy do poznámok" (`test-unwrap`), both with undo. Names are matched without case/accents (`zNorm`, `zFind`).
  `importText` refuses any other JSON with a `format` key, so nothing but a backup can replace the progress.
- **Zápis `log` and Stav pre sedenie (2026-12-14, A1 + A2 of the person's spec):** a zápis may carry a top-level
  `log: {text, from, to, minutes, topics}` = one diary entry `k:"s"` with `m` (minutes), `from`, `to` (tidy keeps them; the same
  day + text again is skipped; minutes from from/to when missing); `min` on a test task or a note = minutes to the first answer
  (`n.min`, shown "~7 min"). Sessions show in the calendar's day (`.cn-ses`), month cells and the topic's diary list; the minutes
  feed `planMeasured` (A3). js/sedenie.js `sessionStatusText()` = the short status the person pastes at the start of a tutor
  session (button "Stav pre sedenie" on the plan card and on Prehľad): week, next 5, open reviews, pace + `planMeasuredText`,
  weak tests, levels of topics in scope grouped by level; keep it near 1,500 characters.
- `testGrade`: from 90 / 70 / 40 % = colours tg4–tg1 (the level colours); `TEST_WEAK` = 0.7 (weak topic, hint, AI text).
- A scored test counts as the plan's review (`opak:<topic>`) from that week on (`planStatus`). Tests don't feed the pace or the
  estimate. `planFormatText`, `planAiText` and `planCreateText` mention them.
- `node dev/eccheck.js` checks the EČ data (see *EČ scope*).
- `node dev/app-check.js` drives these pages end to end (`SHOTS=<dir>` saves pictures); the scoring and the import alone are in
  `dev/logic/state.test.js` and `zapis.test.js`.

## EČ scope (2026-11-26)

The person wanted to learn only what the external part (EČ) asks. They gave the past tests with keys (PDFs, not in the repo:
no clear licence; only the derived mapping is).

- `js/data/ec.js`: `EC_TESTS` = 19 tests 2005–2025, 30 tasks each (all 1 point), a task = `["a6.0 b38.1", difficulty 1–3, label]`.
  A ref is `<topic>.<index into SUBS[topic]>`, the first one the main subtopic (weight 2, the others 1). **Refs are indices: after
  reordering, inserting or renaming in `SUBS`, fix the refs and run `node dev/eccheck.js`** (`list` prints every subtopic with its
  numbers). `EC_NEEDS`: what a subtopic builds on; pulled into a scope with it. The 2022 file was the test prepared for 2020
  (`note`); 2005–2008 are level A. Difficulty is a judgement from the task and its key (the keys hold only answers).
- `js/ec.js` (definitions in its header): year weights `ecYearW`, points per subtopic normalised to 30 per average test,
  hours `0.5 + 0.5·difficulty` (1 h if never asked), `EC.set.min` / `.ec`, `ecScope()` = `state.prefs.scope` ("min" | "ec" | "all",
  default all). Danish topics and own subtopics are always in scope.
- What the scope changes: `lv` / `understanding` read `scopeSubs(id)` (all subtopics when none is in scope); `ecItems`; the gauge
  (`areaStats` weighs subtopics by their EČ points); `planPace` and "Ďalej na rade" skip `!planItemIn(x)`; calendar chips and slots
  get `ec-out`; Témy hides out-of-scope topics (`ui.showOut`) and sorts by points per hour (`ui.sortPph`); the topic page fades
  out-of-scope subtopics and shows badges (`ecSubBadge`). `planAiText` includes `ecAiText()` (empty in scope all).
- `ecPlanFit()`: remaining plan blocks in / out of scope, in-scope topics missing from the plan, verdict and "Preplánovať s AI" on
  the overview card (js/components/scopecard.js, css/scope.css).
- **Úlohy z maturít** on the topic page (js/views/topicpast.js, section `#tPast` on the tab Precvičovanie after the tests; 2026-11-26): the topic's past
  tasks, newest first, filtered by subtopic (`ui.pastSub`; the EČ badge of a subtopic row sets it, `past-go`), 8 shown until
  "Zobraziť všetky". **Copyright:** NIVAM (formerly NÚCEM) owns the tests and keys and allows copies only for teaching at schools
  (its "Vyhlásenie o autorstve"), so the public app never shows a task's text, picture or answer: only our own one-line label and a
  link. `EC_SRC` in js/data/ec.js = the official test and key PDFs under `EC_DL` (none for the test in 2005–2008) and `pg`, the
  page each task starts on (read from the PDF text; `ecTaskUrl` adds `#page=`). `EC_TASKS` / `ecTasksOf(tid)` in js/ec.js.
- **EČ speed (2026-12-14, A5 of the person's spec)**, js/ecspeed.js: "Riešim" on a past task's row opens it and starts a clock (one
  at a time, localStorage `maturita-ectimer`, survives reload); ✓ / ½ / ✗ stops it into `state.ecRuns["year/task"] = [{s, r, at, t}]`
  (no topic in the key: a task is the same on every topic; merged as a union by `at`, removal = tombstone `del["ecr:year/task@at"]`).
  A test task with `n.ec` (zápis `"ec": true` for Part C of a mini test, or the "EČ" switch on the task) counts too, with its `min`.
  `ecSpeed(tid|null)`: median minutes over every timed try against `EC_TASK_MIN` = 5; accuracy (✓ 1, ½ 0.5) over the first try of each
  past task (a second try knows the answer) and every marked ec task. Shown in the head of #tPast (bars of the last 24 tries with the
  5-minute line), one line in the overview's tests card (`ecSpeedLine`), one line in Stav pre sedenie (`ecSpeedText`).
  The `ecr-start` link redraws after the click (`setTimeout`): a link taken out of the page during its click does not open.

## Layout (2026-11-26)

The person asked to reorder the app; they **keep its look** (Georgia titles, paper grey, indigo, level colours, the line
icons in the nav, five level buttons, dense rows) and rejected an Apple-like restyle. Only the order changed:

- Nav: Prehľad · Témy · Kalendár · Nástroje (later also Pokrok); Info became **Nastavenia**, a gear in the top bar (`VIEWS.nastavenia` in
  js/views/info.js, `#/nastavenia`, old `#/info` lands there): backup, zápis import, history, shortcuts, sources.
- **Prehľad**: on top the estimate as the test's 30 boxes per block (`renderGauge`, a box fills from the bottom: teal from
  subtopics on perfektne, amber from those in progress), marks at 33 % and 80 % (`GAUGE_MARKS`; the person's choice, not
  the old 25/33 % "hranice úspešnosti"); then Dnes podľa plánu, Ďalej na rade. Side: countdown, pace, Testy z tém
  (Posledné / Na zopakovanie / Hotové bez testu, at most 3 each). No scope card here.
- **Kalendár → Stav plánu** (`#/kalendar/s`, `stavHtml` in calendar.js): Rozsah učenia (scopecard.js, with the
  *Zmestí sa?* bars `fitBarsHtml`: per scope `ecPlanFit(scope)` blocks in plan + missing against the plan's blocks from
  today, same numbers as the verdict), the Plán card (`planCardHtml`, moved from Info; a plan pasted in Nastavenia goes
  here via `ui.openPlan`), pace, milestones, rules. Links that changed the plan (`plan-goto`) point here.
- **Kalendár → Poznámky → Mriežka** (`#/kalendar/g/<iso>/p`, `notesGrid`): the old diary heatmap, 17 weeks back to the exam.
- **Topic page, four tabs** (`topicPane()` in topic.js; `topicTabs` in theory.js shows counts): Podtémy (`#/tema/<id>`: subtopics,
  O čom to je, Súvislosti), Teória, Precvičovanie (`/precvic`, also `/t/<testId>` and a task's `/n/<id>`: #tTests, #tPast, side card
  *Téma v maturitách* `ecVizHtml` in topicpast.js: squares per past test, subtopic points with level dots; year / subtopic filter
  `ui.pastYear` / `ui.pastSub`), Poznámky (`/poznamky`, `/n/<id>`: #tNotes, Dnes v denníku). Every section is drawn on every tab and
  hidden by `data-tp` (css/topic.css), so the draw functions need no guards. A new note / test asked for from elsewhere
  (`ui.pendingNew`, `ui.pendingTest`) moves the page to its tab with `history.replaceState`; N, T, "+ poznámka", "✎ n" and the EČ
  badge (`ui.pastJump`) switch tabs themselves; ← → keep the tab.
- **Help texts of more than two lines fold** under their first sentence, "viac ▾" opens the rest (the person, 2026-11-26:
  "dobré vedieť, ale zavadzia to"): `foldTxt(lead, rest, cls)` / `foldFirst(html, cls)` in js/utils.js, a `<details class="fold">`
  (so never inside a `<p>`). Use them for every new explanation. The estimate's verdict stays one line (percent + what is
  missing to the next mark); the pace card explains the red mark only on Stav plánu. Topic content (O čom to je) is not folded.
- Not wanted (asked 2026-11-26): a map of all topics by points, a "road to the exam" of weeks, a points-per-hour chart.

### Nástroje (2027-01-01)

`VIEWS.nastroje` in js/views/tools.js. The list is grouped by the syllabus (`TOOL_AREAS`), with the tools of the current topic
(`phoneNow()`) and the last used ones (`navMem.tools`) as chips above. The search goes through names, topics and the prepared examples
(`presets`), without accents; an example opens straight away at `#/nastroje/<tool>/<index of the preset>`. How the tools themselves
are operated: docs/theory.md, *Pulling the picture itself*.

### Phones (2026-12-29)

The person first got denser versions of the wide pages and asked for "real structural change and new UI build for better mobile
use". So up to 760 px (`isPhone()`) the app has its own frame and pages; a wider window looks as before. The rule about the look
holds here too: icons, serif names, level colours, notes and levels visible at a glance.

**Frame** (js/phone/shell.js): bottom bar Dnes · Témy · **Učiť sa** · Kalendár · Pokrok; top bar = ← →, where you are, search, ☰
(Nástroje, Stav plánu, Poznámky, Stav pre sedenie, theme, Nastavenia). Everything that chooses or edits something small is a
**sheet**: `openSheet(draw, {title, cls, live})`; `live` = drawn again by `refresh()`. Close it before `go()` only when the page
stays the same, a hash change closes it. Levels: `lv-sheet` (whole topic + each subtopic); note: `note-quick`.
`phoneNow()` decides the current topic (running block, next block today, unfinished block of today, next plan day, last topic).

**Pages**
- Dnes (js/phone/home.js, drawn by `VIEWS.prehlad` on a phone): the current topic, the day as a bar, Na zopakovanie, estimate, pace, tests.
- `#/uc/<id>[/<sub>]` (js/phone/learn.js): `deckCards()` cuts a theory into cards: text with the picture that follows, one example
  per card, a rating after each subtopic, a summary. Nothing in the theory files is written for it. Position: `navMem.deck`.
- `#/cvic/<id>|mix`: up to ten worked examples; new ones first, then ✗, then ½. An answered example is asked again through
  `exUi[k].redo` (`exOf` then says "not answered"); `pracStop` drops the flag, so an unfinished round keeps the old marks.
- On a wide window both routes fall back to the Teória tab (`parseRoute`). × returns to the page before; going on from the end of
  one to the other replaces the history entry (`lrnReplace`).
- Témy: one block at a time (`ui.area`), a search or filter looks through all. Topic page: three tabs, "Učenie" = subtopics as rows
  that open their cards; the scrolling Teória is one link away. Pokrok: four parts (`navMem.prog.pane`), filters in a sheet.
- Calendar week: only the section with `.sel` (= `calAnchor`) is shown; `calShowDay(d)` (tap, swipe) replaces the history entry.

**Bites**
- Two files: css/mobile.css = the shared pages in phone proportions, css/phone.css = the frame and js/phone/. All inside
  `max-width:760px`, except the lines that hide phone markup elsewhere (mind their specificity: `.mainnav button` beats one class).
- Sticky rows use `top:var(--top)`; `body.bar-off` (reading down) hides the top bar. Never move `.appbar` with a transform: the
  bottom nav inside it is `position:fixed` and would go along.
- Fields are 16 px, or iOS zooms in on focus. The keypad's field has `inputmode="none"`, so the phone's keyboard stays away.
- A swipe must not start inside a tool, a slider or something that scrolls sideways (`wide()` in learn.js).
- For a sideways-scroll check compare `scrollWidth` with the phone's width, not with `innerWidth`, which grows along.

## Where things were left, and back (2026-12-05)

The person asked that the app remember where each view was left and that "←" go back where they came from
(calendar → topic → back landed on the topic list). All in js/core.js ("where each part of the app was left"):

- `navMem` (localStorage `maturita-nav`, per device, not in backups): the calendar's pane + view (a bare `#/kalendar`, i.e. the
  nav tab, opens them; the day last shown is kept for 3 hours of this run, `calDay()`), the topic list's tab, filter and switches,
  per topic the tab it was left on (a bare `#/tema/<id>` opens it; **link Podtémy as `#/tema/<id>/podtemy`**, `paneSuffix`) and the
  subtopic last read in its theory (Teória opens there). `navKeep()` runs after every render and every `data-act` click.
- `ui.from` = where the open topic was entered from (`originOf`): its "←" and Esc go there (`topicBack`, `goBack`) and the
  page's scroll position comes back (`scrollMem`, `navBack`). Every history entry gets `{nav, from}` as its state, so browser
  back / forward restores scroll and origin too; pass `history.state` to any `replaceState`. From the calendar's Témy, ‹ › walk the
  plan's order ("z plánu"). The desktop app (no browser buttons) takes Cmd+[ / Cmd+], Alt+← / Alt+→ and the mouse side buttons (main.js).
- **Arrows ← → at the left of the top bar** (the person, 2026-12-22: "ísť tam a naspäť v tých oknách, ako som postupne išiel"):
  exactly the opened pages in order, a topic's tabs included. `navStack` / `navCur` in core.js (session storage, survives a
  reload) mirror the browser's history; `navStep(±1)`, also Cmd+[ / Cmd+] and the mouse side buttons. A topic's "← Kalendár"
  jumps to that page's own entry (`backEntry`), so → leads back to the topic.
- The app still starts on Prehľad.

## Pokrok (2026-12-18)

The person asked for a page to see all the data the app collects, for a period they choose, with charts. A fifth nav
tab **Pokrok** (`#/pokrok`, js/views/progress.js, numbers in js/progress.js, css/progress.css), approved from a mockup:
period chips + custom dates, compare with the period before, grouping, block filter, scope, track; tiles, a chart of one
metric (`PROG_METRICS`), weekday × hour heat map (sessions' from / to), plan burn-up with the forecast (planMeasured),
topic table (`progTopics`, sortable), level map with a day slider, Part C scatter by difficulty (`PROG_DIFF` from
EC_TESTS), tests timeline, examples by block, levels + estimate over time, `progText` (for an AI) and `progCsv`.
Switches are kept per device in `navMem.prog`.

- **Level history:** `state.lvLog = [{k:"topic/sub", v, at}]`, appended by `lvLogSync()` in `render` / `refresh` whenever a
  subtopic's level differs from its last entry (time = slvAt), merged as a union, started from slvAt; `state.prefs.histFrom`
  = the day it began (before it only each subtopic's last change is known, the page says so). `lvAtDays(days)`, `lvWith`,
  `estWith` give levels / the estimate on any day; use them for anything "over time". STATE_V stays 4.
- Drawing a page now writes derived data (lvLog, doneAt): a test comparing the state before / after must read it after a render.

## To the phone and back by QR code (2026-12-30)

The person studies in the Mac app and on an Android phone (the web app). No GitHub sync (their spec), so a transfer on request:
Nastavenia → Telefón → "Zosúladiť s telefónom", scan (the phone's camera, or ☰ → "Zosúladiť s počítačom" in the installed app).
The steps and the format are at the top of js/transfer.js, the relay and its setup in relay/README.md.

- **Say what happened** (the person, after the first try: "neviem či sa naozaj niečo zmenilo"): the phone shows both versions with their
  last change and asks "Ktorú verziu chceš použiť?" (both combined / the computer's / the phone's); afterwards both sides show ✓, which
  version was used and what changed there (`stateChanges`), and Nastavenia keeps "Naposledy zosúladené…". The phone says the computer is
  done only after the computer's own answer (`ack`).
- The choice is made once, on the phone; the computer applies it at once and offers "Vrátiť, čo tu bolo", like the phone.
- The key is made for one transfer and stands only in the QR code, after `#`. The relay is treated as a stranger: it gets ciphertext
  only. `recvTake` takes id and key out of the address before the router stores it anywhere.
- KV may take up to a minute to show a new value elsewhere, hence "niekedy až o minútu". A place on the relay is emptied by whoever
  reads it, so each direction has its own; the one for `ack` is worked out from the key, which needed no change of the worker.
- `combineStates` ignores the epochs: every import starts a new one, so after the first transfer they always differ, and
  `mergeStates` alone would let one side win outright.
- Any change of what is sent bumps `PACK_V`: the installed Mac app may be older than the web app, and then says to update.
- The feature shows only with a `RELAY_URL`, not from `file://` (the relay answers known addresses only).
