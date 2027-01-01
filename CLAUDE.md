# Working on this repository

A tracker for preparing for the Slovak external maths maturita (plus Danish Matematik A): 130 topics with theory, interactive
tools, a study plan and a diary. Plain `<script>` tags sharing one global scope, **no build step**; the page must keep working
from `file://`, from `server/main.js` (Docker, the desktop app) and on GitHub Pages.

Keep this file short: it is read at the start of every session. Details go to the files below, history to git.

| Read this | When |
|---|---|
| README.md, *Layout* and *Extending* | to find a file; adding a topic, page, button or saved data |
| docs/features.md | changing the calendar, plan, tests, zápis, EČ scope, layout, navigation or Pokrok: only that section |
| docs/theory.md | writing theory or a tool |
| docs/release.md | the person asked for a new version, or you touch `desktop/`, `server/` or the workflow |

## Repository and privacy

- Work happens here, in the **public** repo: branch, commit, push, then merge to `main` after every finished piece without asking
  (`git push origin HEAD:main`; if `main` moved, rebase on it first). `main` is live on GitHub Pages at once.
- **Nothing personal goes in**: code, docs, fixtures, commit messages. The person's own plan and progress live in their app
  (`state.plan.def`), never here; `js/data/plan.js` stays `PLAN_DEFAULT = null`.
- The old private repo (ExtMatMat_Tracker_Privat) is retired (2026-12-29): everything but an old plan is here. Never work there or
  push anything from it here.
- The past exam tests belong to NIVAM: link to them, never copy a task's text, picture or answer.
- **Release a desktop version only when the person asks for it**, never on your own after a change.

## The person

- Answer in the language they write in (Slovak or English). The app's texts are Slovak, Danish topics English; code comments,
  commits and docs English.
- They pay for usage: don't re-read files you know, look at screenshots only when a check can't answer, keep output short.
- They keep the app's own look (serif titles, paper grey, indigo, level colours, icons, dense rows): no minimalist restyling.
  New help texts longer than two lines fold (`foldTxt` / `foldFirst` in js/utils.js).
- Theory is Opus's job; a genuinely new tool is for the strongest model.

## Which check when

| Changed | Run | Takes |
|---|---|---|
| anything in `js/` that computes: plan, pace, imports, scores, saved data | `node dev/logic-check.js` | 1 s |
| any page of the app, CSS, navigation | + `node dev/app-check.js` | 40 s |
| `js/phone/`, `css/phone.css`, `css/mobile.css` | + `node dev/phone-check.js` (`cards`: every theory card) | 25 s (1 min) |
| `js/transfer.js`, `relay/`, the CSP in `server/app.js` | + `node dev/transfer-check.js` | 15 s |
| theory or a tool | `node dev/check.js <topic or tool>` (+ `node dev/mathcheck.js <topic>`) | seconds each |
| how a tool is operated (grips, controls), the Nástroje list | + `node dev/tool-check.js [tool]` | 25 s |
| the tool engine, `js/theory.js`, `css/theory.css` | `node dev/check.js` in parts of about 32 topics | 5 min in all |
| subtopics (`SUBS`) or `js/data/ec.js` | `node dev/eccheck.js` | 1 s |
| worked examples | `node dev/excheck.js` | 1 s |
| a plan file | `node dev/plan-check.js plan.json [new-or-patch.json]` | 1 s |
| `desktop/`, `server/` | docs/release.md | |

Fixing a bug in something that computes: first a failing test in `dev/logic/` (fixtures there are made up; `app.run(fn)` runs code
inside the app, `app.setToday(iso)` moves the clock), then the fix. Work expected numbers out by hand, don't paste what the code gave.

## Rules that hold everywhere

- **No eval**: the server's Content-Security-Policy forbids `eval` / `new Function`, and JSXGraph evals every *string* given as a
  term or coordinate. Hand it functions and numbers. `file://` has no such policy, so only the checks and the desktop app notice.
- **Saved data**: an optional new key needs no new version. Never bump `STATE_V` for one (an older app reads an unknown version as
  v1). A new key goes into `emptyState`, `migrate`, `tidy` and `mergeStates` in js/state.js; deletions leave a tombstone.
- **The plan format** (`maturita-plan-1`): change `compilePlan`, `validatePlan`, `planAiText` and `planDiff` together.
- Anything pasted in is previewed or refused; nothing but a backup may replace the progress (`importText`).
- What comes from outside (an AI's answer, a note, a file) is escaped with `esc()` before it becomes HTML.
- A changed file in `server/` or `desktop/` forces users to reinstall: keep such changes rare and separate.
- A new js file needs its `<script>` tag in `maturita-matematika-tracker.html`, in load order.

## In a cloud session

- The container disappears: push after every finished piece. Work in the foreground, a background job crawls between calls.
- Text with backticks or `${}` trips the shell's safety check: write a patch script to a file and run that. In it use
  `s.replace(a, () => b)`: in a plain string `b`, `$'` and `` $` `` paste half the file in.
- `rm` with a variable in the path is refused; use a fresh folder for screenshots.
- `.gitignore` ignores `/data/` only at the root; `js/data/` is tracked.
