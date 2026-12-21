# Working on this repository

A tracker for preparing for the Slovak external maths maturita (plus Danish Matematik A). Plain
`<script>` tags sharing one global scope, no build step, must keep working from `file://`, from
`server/main.js` (Docker, desktop app) and on GitHub Pages. README.md has the full layout.

## Two repos: private and public (from 2026-11-18)

- **MedardWork/ExtMatMat_Tracker_Privat** (private) is where all work happens: commit and push here, release here.
  Its `js/data/plan.js` holds the person's own study plan (dates, events, names of friends): **private, never public**.
- **MedardWork/ExtMatMat_Tracker** (public, GitHub Pages) gets the same code with `js/data/plan.js` replaced by
  `dev/public/plan.js` (`PLAN_DEFAULT = null`: everyone makes a plan with an AI). **Never push the private history
  there** (old commits contain the plan). Publish only with `dev/publish-public.sh`: it makes one commit on top of the
  public `main` from the current tree with the plan swapped, and pushes it. Then start the public release the same way
  as the private one (`actions_run_trigger` on ExtMatMat_Tracker). Publish when the person asks for it
  (first time 2026-11-18, version 1.5.1).
- Everything except `js/data/plan.js` is identical in both repos, so keep personal things out of code, docs and
  commit messages that may be published: CLAUDE.md and README.md are public too.

## The person

- Write to them in **Slovak**. Code comments, commits and docs stay in English.
- Usage limits matter to them. Keep context small: don't re-read files you already know, look at
  screenshots only when a check can't answer the question, keep command output short.
- Commit and push to the working branch after every finished topic or batch (the container is
  ephemeral and sessions get cut off). After every finished batch or bigger change, also merge to
  `main` of this private repo without asking (the person, 2026-11-14; Pages no longer applies, see above).

## Starting a session

- "Pokračuj ďalšou dávkou teórie" meant: take the next batch from the list under *Next*, do it, check
  it, update this file, commit, push. No questions needed.
- **A batch** is one stretch between two arrows in that list (usually 2–4 topics, plus the new tool they
  need). Finish and push one batch before starting the next.
- `main` holds everything listed under *Done* (last merged 2026-11-16). Start from `main`. If this file or a
  theory file listed under *Done* is missing on the session's branch, the branch is behind: fast-forward
  it to `origin/main` first.
- Before finishing: move the topics from *Next* to *Done* here, add anything new that bit, commit, push
  the working branch, then merge to `main` (a fast-forward: `git push origin HEAD:main`; if `main` moved,
  rebase on `origin/main` first).

### Which model does what

Agreed with the person on 2026-11-13, to save usage. `get_session` (no arguments) tells a session which
model it runs on; it cannot switch itself, the person picks the model when starting the session.

- **Every tool is written** (Fable, 2026-11-15). What is left is theory, and that is **Opus's** job: the table
  *Which tool for which topic* below says what to use where. Adding a small option to an existing tool is fine.
- **Strongest model (Fable):** only if a topic turns out to need a genuinely new tool. Then note the topic and
  the tool under *Next*, go on with the next topic, and tell the person.
- **The aim is the best learning experience** (the person, 2026-11-15; this replaces the old rule "no tool, no
  theory"). Use a tool wherever it helps to see or try something. Where a tool makes no sense (c37–c42 and
  single subtopics elsewhere), write the theory without one: text, formula boxes, steps, cards, worked examples.
- If the session runs on a model other than the one the work is meant for, say so in one line at the start
  and wait for the person's answer before spending usage.
- With any model, the page check does not catch wrong maths. Recompute every number of every worked
  example with `node -e` before committing, and read the Slovak once more as a reader would.

**Trial verdict (2026-11-13):** the person checked b12–b15, the first batch written by Opus, and was happy with it.
The split stays: theory by Opus, new tools by Fable.

## Ongoing job: theory + tools for all 128 topics

Decided with the person, don't reopen:

- **Full theory**, a topic can be learned from it from zero. Slovak for `a…`/`b…` topics,
  **English for the Danish `c…` topics**.
- Short pieces of text (2–3 sentences), **each followed by a visual**: an interactive tool, a formula
  box, cards, steps or a worked example. Many tools per subtopic, not one.
- A tool inside theory has **only the values that matter for that point unlocked** (`lock:true` on the rest).
  Each has a prompt (`ask`) and a one-sentence conclusion (`take`). Some are small tasks (`kind:"uloha"` + `goal`).
- Every formula worth remembering gets its own `def` box. Quantities keep one colour everywhere
  (`\va{}` `\vb{}` `\vc{}` `\vd{}` in formulas = `color:"a"…"d"` on params).
- Per subtopic roughly: explanation → formula box → tool(s) → worked example of the maturita kind →
  typical mistake (`warn`). Recompute every number in worked examples.
- Tools also live on their own under Nástroje, where everything is unlocked and values can be typed.

### Done

Theory, all 126 topics (finished 2026-11-15): a1–a17, b1–b7 (Základy), a18 a19 a20 a21 a22 a23 a24 a25 a26 b8 b9 b10 b11 b12 b13 b14 b15 (Funkcie), a27–a35, b16–b28 (Planimetria), a36 a37 b29–b35 (Stereometria), a38–a42 b36–b42 (KPŠ), c1–c42 (Danish, English).
Added 2026-12-03 after comparing with the stx Matematik A curriculum of 2024 (UVM's guidance of November 2025): c43 piecewise
functions (gaffelforskrift), c44 mathematics in history (supplementary material), and the subtopics c14 "y′ = f(x)",
c30 "Estimating p" and c42 "Proofs named in the curriculum" (vertex formula, sine and cosine rules, area formula, K(n, r),
binomial formula, sum rule). Nothing else in the 2024 core content is missing from the app.
Tools (each file starts with its options and its `presets`; `topics` in each says where it belongs):

| Tool | For | What it does |
|---|---|---|
| `graf` | functions, b1–b3, b4, a14–a17 | graphs with parameters (JSXGraph); presets incl. sin, cos, tg, log |
| `trojuholnik` | a28 | triangle with its lines and circles |
| `statistika` | b40 b41 | dots on a line: mean, median, mode; `on:{var:true}` = deviations, variance, standard deviation (h.stat.var, .sd) |
| `postupnost` | a25 a26 | terms as bars/dots, sums |
| `kruznica` | b8–b11 | unit circle, sin/cos/tg segments, graph unrolling, `eq` = sin x = c |
| `os` | a6 a12–a14 a16 b4 b5 | number line: interval, two sets (∩ ∪ − ′), \|x − s\| < r, sign chart |
| `percenta` | a1 | percent of a base, change by %, ratio parts, direct/inverse proportion |
| `urok` | a2 | deposit, regular saving, loan plan (table with bars) |
| `sustavy` | a4 | bases 2–16, place values, division ladder, Roman numerals |
| `rozklad` | a5 | prime factorisation, gcd/lcm table, Euclid |
| `mnoziny` | a6 a41 | Venn 2/3 sets: shade an expression, click regions (`hladaj` = task), counts |
| `vyroky` | a7–a9 | truth table, several statements compared (equivalence, tautology) |
| `plochy` | a10 a15 | (a±b)², a²−b², (a+b)(c+d), completing the square as areas |
| `pytagoras` | a29 a30 b16 | squares on sides, Euclid's theorems, kind of triangle from sides |
| `kruh` | a31 a34 b18 | arc/sector/segment, chord, tangents, central and inscribed angle, Thales |
| `podobnost` | a32 b27 | triangle and its k-copy, shadow problem |
| `zobrazenia` | b26 b27 | reflections, translation, rotation, homothety on a grid |
| `uhly` | a27 | vertical/adjacent/corresponding/alternate angles |
| `utvary` | a33 a35 | perimeter and area of plane figures, kite (`deltoid`), regular polygons |
| `analyticka` | b19–b25 | points, vectors (`nasobok` k·u), line forms, two lines (distance when parallel), circle + line, area (JSXGraph); `en:true` (added 2026-11-15 for c19–c21) |
| `kocka` | b29–b34 | cube/cuboid: section through 3 points, distance (`stred`), angle; `vrchol` = corner–plane distance, `stena` = angle with a face |
| `telesa` | a36 a37 b35 | volume, surface, nets of solids; `siete` = the 11 cube nets (+ a T shape) folded, opposite faces coloured |
| `premietanie` | b29 | building of unit cubes (click the top view) or one solid in oblique projection (ω, q) with front/top/side views; `ciel` = views to match |
| `poloha` | b31 (b33 b34) | two lines / line and plane / two planes through corners of a cube: position, angle, distance; `hrany` colours the 12 edges by position to p |
| `strom` | a38 a40 b36 | tree of choices: product rule (`volby`), choosing k of n with switches order / repetition (variations, permutations, combinations), letters of a word |
| `pascal` | a39 b37 | Pascal's triangle (click a number; sum rule, symmetry, row sum), n over k with cancelling, factorial table, binomial theorem (p·x + q)^n |
| `pravdepodobnost` | a41 b38 b39 | two dice as a 6×6 grid with named events (or marked by the reader), one die, repeated experiment (law of large numbers), independent events as a unit square, “at least one”, geometric probability (segment, circle in square, target, meeting problem) |
| `histogram` | a42 b42 | frequency table → bar chart + pie chart (drag the bars), raw data sorted into classes → histogram, frequency polygon |
| `derivacia` | c1 c2 c4–c7 (c3) | JSXGraph: secant → tangent (`secna`), tangent line + graph of f′ (`dotycnica`), rising/falling + stationary points (`priebeh`), Newton's method, limit at a point / at infinity (`limita`, `inf`) |
| `integral` | c8–c12 | JSXGraph: rectangle sums (`sucty`, `druh`), signed area + antiderivative `F` + area function (`plocha`), area between graphs (`medzi`), solid of revolution (`rotacia`); `simpson()` is global |
| `smerpole` | c13–c18 | JSXGraph: slope field of y′ = F(x, y) with parameters, solution through the draggable point A, Euler's steps with a table |
| `rozdelenie` | b42 c26–c28 c30 | binomial bars with P(a ≤ X ≤ b), normal curve with area and 68–95–99.7 bands, random variable from a table, binomial test (critical region, p-value) |
| `boxplot` | c29 | cumulative curve of grouped data with quartiles/percentile read off, box plot; raw data as draggable dots with a box plot, two sets compared |
| `regresia` | c31–c36 | draggable data + fitted model (lin, exp, pot, kvad, sin), r², residuals and residual plot, prediction, semi-log / log-log axes; `regFit()` is global |
| `vektory3d` | c22–c25 | turnable 3D view: cross and dot product, plane (point + normal, or two directions), line (+ plane: intersection, angle; + point: distance), sphere |
| `konstrukcia` | b28 | ruler-and-compass constructions in 4 steps (`krok`): os, osuhla, kolmica, rovnobezka, dotycnica, sss, sus, usu, ssu, cvt, cvg; counts solutions |

The tools from `premietanie` on were written by Fable on 2026-11-15, all in one go on the person's request
("dokonči všetky nástroje"), each checked by `dev/check.js` and by eye (every preset). No theory uses them yet
except b28 (`konstrukcia`). The tools for the Danish topics take **`en:true`** in `cfg`: every text the tool
prints itself is then English (the frame around a tool, "Vyskúšaj" / "Čo si videl" / "Odomknúť všetko", is the
app's own and stays Slovak). Checked by mounting every preset with `en:true` and looking for Slovak letters in what the tool printed.

The tools from `kruznica` on were written by Fable on 2026-11-13 and checked by `dev/check.js` and by eye
(every preset), and theory uses `kruznica` (b8–b11) and every tool of Základy it reached so far (see the theory files). Opus writes the theory; if a tool lacks a small option, add it.

Size to aim for, from the last batch: 3–4 subtopics per topic, 3–4 tools per subtopic (one of them a
task), 2–4 worked examples per subtopic, about 150 lines per theory file.

### Calendar (2026-11-18)

Header tab **Kalendár** (`#/kalendar[/m|t[/<iso>[/p]]]`), from the person's "Maturitný plán z matematiky" page.
Reworked the same day on their request:

- **Témy, week**: an hour grid 7–23 h; each day is its template (`days`) with that day's `changes` applied
  (a party, an evening out, a day trip, the diagnostic test). The week's topics fill its maths blocks
  in order, 1 block = half a session; what does not fit goes into reserve blocks (`flex` on Po / weekend /
  holiday days, as the plan's rules say); what still does not fit is listed in the week head (`PLAN_OVER`). Phones get the same week as a list of days. **Month** shows chips per day.
- **Poznámky** replaces the old Denník tab (journal.js is gone; `#/dennik…` routes land here): a note per day
  (`state.log` entry `k:"day"`) and per topic per day (`k:"t"`, links[0].t), saved as you type; the topics of a
  day are the planned ones plus those rated (`slvAt`) or noted that day. Entries without `k` are the old ones.
  The topic page's "Dnes v denníku" box writes the `k:"t"` note of today.
- **Topic page head** (`topicPlanHtml` in topic.js, 2026-12-19): one line per plan item of the topic (its own blocks, its review):
  the days as links to that calendar week, sessions, status (hotové / mešká / o n dní / práve teraz); "not in the plan" otherwise.
- **Overview** (js/components/plancards.js): today by the plan, next in the plan's order (replaced "Čo ďalej"),
  last study day (replaced "Pokračuj"), pace, milestones, rules.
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
  shows it `planStarter()`, a small valid example plan. Test the public variant by copying the tree, putting
  `dev/public/plan.js` in, and opening it from `file://`.
- Check after touching the model: the compiled default must not change (compare `PLAN_SLOTS`/`PLAN_OVER` before and after
  in a browser), then paste a changed plan in Stav plánu and apply it.

### Worked examples as tasks (2026-11-28)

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
- **A choice** (the person, same day: "where a choice makes sense, a choice; where a number, a number"): `opts:["right", "wrong", …]`,
  the **first is right**, shown shuffled per example key (`exOrder`). A wrong click is struck through, the right one at the
  first try = ✓, later = ½. Options are Markdown with `$…$`. Every example whose answer is not a plain number has one
  (interval, set, equation, yes/no, which formula…), unless it is a proof, construction or table (marked by the reader).
  After 2026-11-28: 420 checked as numbers, 228 choices, 28 by the reader. Every new example gets `opts` or a numeric `res`.
  `mathcheck` does not read `opts` (the wrong options are wrong on purpose).

### Topic tests (2026-11-21)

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
- Which check when (the person, 2026-12-17, to save time): `node dev/check.js` (~5 min, in parts) only after changing theory or
  tools; after changes to the plan, calendar or other app pages `node dev/app-check.js` is enough.
- `node dev/app-check.js` drives the app's own pages and the tests end to end (fresh profile, file://, about 30 s; `SHOTS=<dir>`
  saves pictures). Run it after touching state, the topic page, the calendar or the overview.

### EČ scope (2026-11-26)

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

### Layout (2026-11-26)

The person asked to reorder the app; they **keep its look** (Georgia titles, paper grey, indigo, level colours, the line
icons in the nav, five level buttons, dense rows) and rejected an Apple-like restyle. Only the order changed:

- Nav: Prehľad · Témy · Kalendár · Nástroje; Info became **Nastavenia**, a gear in the top bar (`VIEWS.nastavenia` in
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

### Where things were left, and back (2026-12-05)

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

### Pokrok (2026-12-18)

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

### Tools on their own page (2026-11-16, Fable)

The person found the tools awkward to use standalone. What the engine (`js/tools/core.js`) offers for that now,
use it when a tool gets a new option:

- `when:P => …` on a param: the control is listed only while it holds (a slider that belongs to a switch).
- `type:"pick", opts:[…]` on a param: one of several as buttons, value = index; locked like a switch (theory: `toggles:["co"]`).
- `picks:[{name, opts, v, set(k, st) → cfg}]` on the widget: a choice that rebuilds the tool from another config and
  keeps the data (model in `regresia`, event in `pravdepodobnost`, cube/cuboid in `kocka`, interval kinds in `os`). Full page only.
- `row:"a", rowName, rowNote` on params: on the full page neighbours share one line of typed fields (`vektory3d`).
- `inputs` take `keys:["∩", "∪"]` (buttons that type a symbol) and `apply(text, st)`; an input with `read(st)` follows the picture.
- The `tip:"…"` of a preset is shown above the tool as "Vyskúšaj". Every preset has one; write one for a new preset.
- "Pôvodné hodnoty" goes back to the config the tool was mounted with (`st.cfg0`): it also undoes a typed-in function,
  equation or data and a `picks` choice, not only the sliders.
- Number fields step with ↑ ↓ (Shift: ten steps). The picture stays in view while the controls scroll (`tw-pin`).
- Points are pulled to the grid when a board is built: a rebuild with off-grid points needs a fine `snap` (see `gridOf` in `analyticka`).

New functions: `percenta` looks for the base / percent / original value (`co`), `pytagoras` for a leg, `analyticka` reads a line
or a circle typed as an equation, `trojuholnik` takes three sides, `zobrazenia` the corners of the shape, `histogram` and
`boxplot` their categories, counts and interval ends, `poloha` lines and planes typed by corners (AG, BDE).

**Theory check, same day:** `node dev/mathcheck.js` recomputes every numeric equality written in theory (about 1 200) and,
with letters, tries identities at random values (about 3 000; `SYM=1` lists the ones that are not identities, mostly
equations). All 126 topics pass; fixed were three "=" that only held after rounding and one rounded prediction in c35.
Read in full: a1–a4 and b31–c42; of a5–b5 the formula boxes, warnings and tool conclusions. Not read: a18–a37, b6–b30
(only machine-checked): the person stopped the reading to save usage. Run `mathcheck` after writing or changing theory.

### Visuals skipped for lack of a tool (flagged, add later)

Checked 2026-11-14 for every topic written that day (b8–b11, a1–a17, b1–b7, a27–a37, b16–b28, b30,
b32–b35). Agreed: a topic that does not need a tool of its own is fine without one (number sets,
"which theorem when", algebra of a circle equation…). Flagged are only the places where a picture was
left out because the tool or an option was missing. Each such file has a `/* TOOL-TODO: … */` line
(`grep -l TOOL-TODO js/data/theory/*.js`); add the visual and remove the line when the tool exists.

| Topic | Skipped visual | Needed |
|---|---|---|
| (none) | | |

The small options for b20, b23, b30, b33, b34, a35 and b35 were added on 2026-11-14 and the visuals put in.

Nice to have, nothing skipped: `graf` axis ticks in multiples of π (b9 uses degrees instead).

### Next

Every topic has theory (the last batches, b29–c42, were written by Opus on 2026-11-15 in one long session on the
person's request "sprav čo najviac vieš"). Nothing is queued. What may come next: the person reads the new topics
and reports what to fix; "Pokračuj ďalšou dávkou teórie" now means asking them which topic to improve.
The Danish topics c37–c42 have no tool of their own (only one `derivacia` picture each in c41 and c42).

## How to add theory for a topic

1. Copy the shape of an existing file: `js/data/theory/a22.js` (graph tool), `a28.js` (triangle),
   `b40.js` (statistics), `a25.js` (sequences). Block types are listed at the top of `js/theory.js`; the graph tool's options at
   the top of `js/tools/graf.js`; the engine at the top of `js/tools/core.js`.
2. Keys of `subs` must equal the subtopic names in `js/data/subtopics.js` character for character.
3. Add the id to `THEORY_LIST` in `js/data/theory/index.js`.
4. `node dev/check.js <id>` must print `ok` at both widths (a tool's name checks its Nástroje page). `SHOTS=<dir>` saves a picture of each tool
   when something needs a look.

Things that bite:

- Write strings containing backslashes as ``R`…` `` (String.raw). `${…}` still interpolates inside.
- In expressions letters are separate variables (`kx` = k·x). Multi-letter names work only for functions
  and for names of the tool's own params/points (`k1`, `Ax`). Powers: `x^2`; division binds like `*`.
- `fns` entries: `ghost:true` for helper curves, `lhs:"y"` to set the left side, `dom:[a, b]` to cut.
  With `free:true` (axes scaled apart) give `tick:[x, y]` and an `aspect`.
- `if:` and coordinates accept a number, an expression string or `P => …`.
- In `out`, use `h.tn(n)` inside formulas (decimal comma) and `h.n(n)` in plain text; `h.eq(i)` prints
  function i with current values, coloured.
- `shortName()` cuts topic names at the first comma/colon/dash outside brackets (a32 keeps "(sss, sus, …)"; 2026-12-17).
- `.gitignore` ignores `/data/` at the root only. `js/data/` is tracked.
- A plain-SVG tool (`statistika`, `postupnost`) is the quicker kind to write: `svg(P, st)` returns the
  whole picture on every change, `bind(el, st)` adds clicks once. Hand theory its computed values through
  `h` in `out` (`h.stat`, `h.seq`) so a theory file's own `out` can print them.
- Inside `${…}` in an `R`…`` string, a nested plain template is not raw: write `\\vb{…}` there, or `\v` becomes a
  vertical tab and KaTeX fails. `dev/check.js` prints the failing formula.
- `if:` on a `show` item: use a number, a param name or `P => …`; a comparison string like `"abs(a-1) > 0.01"`
  silently hides the item.
- `findRoots(f, lo, hi)` from `core.js` is global; a theory `out` can use it to count roots.
- Labels of `inputs` are plain text: `$…$` inside them renders spaced out.
- A hint or caption that ends with a formula followed by a full stop wraps the stop onto its own line;
  put the formula mid-sentence.
- In theory give a tool a fixed vertical range (`y:` / `view:`); with a fitted range the picture rescales
  and moving a slider seems to change nothing.
- To look at many tool pictures at once, tile the `SHOTS` files into one image and read that.
- Writing a plain-SVG tool: use the kit in `core.js` (comment block "PLAIN-SVG KIT"): `toolParams` (cfg
  numbers/objects over default sliders, `free`/`lock`/`hide`/`on`/`toggles`), `SV.*` and `SG.*` writers with
  colour classes (`s ca`, `bg cb`, `t mid` …, CSS in theory.css "plain-SVG kit"), `svFit` for a plane in the
  picture, `svgDrag` / `svgPoint` for dragging and clicks, `toolTextIn` / `toolTextOut` for notes. A tool
  that shows a table returns `<div class="tw-tab">…` from `svg()`. `"c_a"` in `SV.text` writes a subscript.
- A full `node dev/check.js` in the background crawls (the container sleeps between calls): run it in the foreground in
  halves with a 10-minute timeout instead.
- `node dev/check.js <tool>` clicks through every preset of the tool. `node dev/app-check.js` covers the app's own pages (dev/check.js only theory and tools). `node dev/tile.js <dir> [prefix]`
  tiles `SHOTS` pictures into `<dir>/_all.png`. A full `node dev/check.js` takes over 2 minutes.
- A new tool needs its `<script>` tag in `maturita-matematika-tracker.html` and its styles in
  `css/theory.css`; `dev/check.js` picks it up from `js/tools/` by itself.
- **No eval anywhere** (2026-11-16): `server/app.js` sends a Content-Security-Policy without `'unsafe-eval'`, so in Docker and
  in the desktop app `eval` / `new Function` throw, while `file://` and GitHub Pages have no policy. JSXGraph compiles every
  *string* it is given as a term or coordinate with eval (its JessieCode): `functiongraph` passes the string `"x"` itself, and
  the graphs came out empty in the app. Hand JSXGraph functions and numbers only; `g.fn` draws a `curve` with `t => t`.
  `dev/check.js` forbids eval in the page, so this now fails there too.
- `node dev/desktop-check.js` (after `npm ci`; `xvfb-run -a` in front in a cloud session, `quick` for a few pages) drives the
  real Electron app: every tool with every preset, saving, reload, export, clipboard, import, outside links, closing.
  If the Electron binary is missing after `npm ci`, run `node node_modules/electron/install.js`.
- `rm` with a shell variable in the path is refused by the safety check; write screenshots to a fresh folder.
- Trig graphs in degrees with `graf`: `f:"sin(b*x*pi/180)"`, `view:[-30, 1.7, 390, -1.7], tick:[90, 1], free:true,
  aspect:"2.2"` (see `b9.js`). Don't name the axis `"x (°)"`, the label covers the 360.
- `kruznica` in theory: `uhol:{v, min, max, step, lock:true}` fixes the angle for `eq` tools; `h.kr` is filled before a
  theory `out` runs (sin, cos, tg, rad, sols). `b11.js` has an `out` for sin/cos inequalities.
- `R"…"` (raw tag on a plain string) is a syntax error and the whole theory file renders nothing; always ``R`…` ``.
- `percenta` with `typ:"zmena"`: the second change `q` is an unlocked slider even when `druha` is off; add `hide:["q"]`.
- `graf` `meet` (and `roots`) between functions with a vertical asymptote can give NaN at 400px ("ellipse cy NaN"); draw the known intersections as `pt` instead. `pt` takes `open:true` for a hole.
- `mnoziny` `hladaj` prints the wanted set; add `skry:true` when the task text must not give it away.
- A half-plane in `graf`: `show:[{poly:[[-6, "k*(-6)+q"], [7, "k*7+q"], [7, 9], [-6, 9]], color:"c"}]` (see `b7.js`); poly corners take expressions.
- Labels and `text` in `graf` show "—" for `round(…)`; write the number in `out` instead.
- `kocka`: a task goal can read the section through `(P, st) => st.h.cube.n` (goal runs after `out`). With `kvader:true` lock a, b, c unless they matter.
- A formula box (`def`) is split at top-level `\qquad` into relations that wrap as wholes and shrink to fit (`defParts`, `fitDefs` in js/theory.js). Separate independent relations with `\qquad` (no comma), use one-column `aligned` blocks, put long words into `note`. `node dev/defwrap.js [ids]` lists boxes still too wide at 1280/900/400 px.
- Layout (2026-11-14): theory column fills the page (`.th-cols` 220px + 1fr), the topic page is 1320px from
  1400px screens, paragraphs stay at 68ch. A board is capped to `(100vh - 170px) * --ar` so it fits on screen;
  `--ar` comes from the tool's `aspect` (core.js `toolStart`).
- Long shell heredocs containing backticks or `${}` trip the command safety check. Put patch scripts
  in a file (Write tool) and run the file.
- In a patch script, `s.replace(a, b)` with a string `b` treats ``$` `` and `$'` as "text before / after the match" and
  pastes half the file in. Always pass a function: `s.replace(a, () => b)`.
- `h.p(…)` goes through the markdown writer and escapes HTML: for a `<span class=…>` in `out` return a plain `<div>…</div>`
  (and `h.m(…)` for the part with `$maths$`).
- `cfg.free` belongs to `toolParams` (the list of unlocked sliders). The new board tools (`derivacia`, `integral`, `smerpole`)
  therefore take **`apart:true`** for axes scaled separately; only `graf` uses `free:true` for that.
- `fact(n)` and `binom(n, k)` are global (core.js), so are `V3.*` (vectors in space), `solidEdges`, `simpson`, `binomPmf`,
  `normCdf`, `fiveNum`, `regFit`: a theory `out` can use them to recompute a worked example.
- `node dev/entext.js c1 c2` lists Slovak words that tools print on English pages (the frame's "Nápoveď" is ignored).
  `graf` has no `en`, but it prints only formulas and the notes you give its params, so it is fine in `c…` topics.
- `derivacia` takes `out` (it replaces the tool's own text): c3 uses it to print the slope next to the rule's value.
- `smerpole`: the drawn solution of `y′ = −x/y` (and anything that reaches y = 0) goes wild; use `on:{riesenie:false}` there and
  draw the curve with `graf`. `A` snaps to 0,5, so a goal can test `st.h.sp.x0`, `.y0` exactly.
- `vektory3d`: a line that points straight at the viewer shows as a dot; change `otoc` / `sklon` rather than the line.
- `git push origin HEAD:main` can be refused by the session's own permission check until the person says "merge to
  main" in that session. Then push the branch, say that `main` still waits, and merge once they answer.
- **Desktop app release:** add the version's section `## <version> (<date>)` to the top of `CHANGELOG.md` (Slovak, for the
  person and users; short and qualitative, one line per change, no technical details (the person, 2026-12-14); the workflow puts it on the release page via `dev/release-notes.js` and
  fails without it; started 2026-12-14 with 2.3.0), bump `version` in `package.json` and both `version` fields at the top of `package-lock.json`,
  merge to `main`, then push the tag `v<version>` (or *Actions → Desktop app → Run workflow* on `main`). The workflow
  builds the macOS installer (Windows and Linux dropped on the person's word, 2026-12-17: unused, storage) and publishes it under Releases with web.json. Do it only when the person asks for a new version
  (2026-11-21: never on your own after a change; they check for bugs first and then say so).
  From a cloud session a tag push hangs up ("remote end hung up"); start the workflow with the GitHub tool
  `actions_run_trigger` (`run_workflow`, `desktop.yml`, ref `main`) instead: it tags `v<version>` itself (1.2.0 and 1.2.1, 2026-11-16).
- **Updates without reinstalling (2026-11-20, from 1.5.3):** the release job runs `dev/webbundle.js`, which attaches
  `web.json` + `Maturita-<v>-web.json.gz` (the page files, never `js/data/plan.js`). `desktop/update.js` reads
  `releases/latest/download/web.json` of `updateRepo` (package.json, the public repo) and applies it only if the pack's
  `shell` equals its own `shellId()` (server/webfiles.js: a hash of `server/*.js` + `desktop/*.js`). So any change to
  server/ or desktop/ means users must install the new installer (the app offers the page once); keep such changes
  rare and release them on their own. Test: `MATURITA_UPDATE_URL=<local server>` makes an unpackaged app check too
  (`xvfb-run -a node dev/update-check.js` drives the real app through update, restart, reset, other shell, bad checksum); `MATURITA_NO_UPDATE=1` turns it off.
- **macOS build:** without an Apple certificate electron-builder signs nothing, and macOS then refuses the app
  ("is damaged"). `package.json` therefore has `mac.identity: "-"` (ad-hoc) with `hardenedRuntime: false`; keep both. The Mac build is `arm64` only (the person, 2026-11-18: only Macs with an M chip; universal was ~550 MB), output in `dist/mac-arm64/`.
  The workflow checks the signature and starts every packaged build with `MATURITA_SMOKE=1` (desktop/main.js: page
  rendered + database answers + the graph tool drew a curve, exit code 0/1). Locally: `npx electron-builder --linux dir`, then
  `MATURITA_SMOKE=1 xvfb-run -a dist/linux-unpacked/maturita-tracker --no-sandbox`. `dev/check.js` uses `file://`,
  so it does not cover the app shell.
