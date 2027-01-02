# Writing theory and tools

All 130 topics have theory and every tool is written. This file is for improving them and for adding a topic or a tool.
README.md (*Theory and tools*) has the first steps; block types are listed at the top of `js/theory.js`, the graph tool's options
at the top of `js/tools/graf.js`, the engine at the top of `js/tools/core.js`.

## What good theory looks like (decided with the person)

- **Full theory**: a topic can be learned from it from zero. Slovak for `a…` / `b…` topics, **English for the Danish `c…` topics**.
- Short pieces of text (2–3 sentences), **each followed by a visual**: a tool, a formula box, cards, steps or a worked example.
  Per subtopic roughly: explanation → formula box → tool(s) → worked example of the maturita kind → typical mistake (`warn`).
  Size: 3–4 subtopics per topic, 3–4 tools per subtopic (one of them a task), 2–4 worked examples, about 150 lines per file.
- The aim is the best learning experience: a tool wherever it helps to see or try something, none where it makes no sense.
- A tool inside theory has **only the values that matter for that point unlocked** (`lock:true` on the rest), a prompt (`ask`)
  and a one-sentence conclusion (`take`). Some are small tasks (`kind:"uloha"` + `goal`).
- Every formula worth remembering gets its own `def` box. Quantities keep one colour everywhere
  (`\va{}` `\vb{}` `\vc{}` `\vd{}` in formulas = `color:"a"…"d"` on params).
- Every worked example gets `opts` or a numeric `res` (docs/features.md, *Worked examples as tasks*).
- A page check does not catch wrong maths: recompute every number and read the text once more as a reader would.

## Adding or changing a topic

1. Copy the shape of an existing file: `js/data/theory/a22.js` (graph tool), `a28.js` (triangle), `b40.js` (statistics), `a25.js` (sequences).
2. Keys of `subs` must equal the subtopic names in `js/data/subtopics.js` character for character.
3. Add the id to `THEORY_LIST` in `js/data/theory/index.js`. After changing `SUBS`, fix the refs in `js/data/ec.js` (`node dev/eccheck.js`).
4. Check: `node dev/check.js <id>` (must print `ok` at both widths; `SHOTS=<dir>` saves a picture of each tool, `node dev/tile.js <dir>`
   tiles them into one), `node dev/mathcheck.js <id>` (recomputes every equality; `SYM=1` lists the ones that are not identities),
   `node dev/excheck.js` (how each worked example is answered), `node dev/defwrap.js <id>` (formula boxes too wide),
   `node dev/entext.js <id>` (Slovak words left on an English page).

The read-through of 2026-11-16 left out a18–a37 and b6–b30; those are only machine-checked.
The Danish topics were compared with the stx Matematik A curriculum of 2024 (UVM's guidance of November 2025) on 2026-12-03: nothing
in its core content is missing. That added c43, c44, c14 "y′ = f(x)", c30 "Estimating p" and c42 "Proofs named in the curriculum".
On 2026-12-29 they were compared with the exam itself (the same guidance and the ministry's sample tasks of December 2025, uvm.dk). Facts to
keep: 5 hours = part 1, 3 h with only the clean formula booklet + part 2, 2 h with all aids; **not in the written exam**: descriptive
statistics, estimating p, hypothesis tests, numerical solutions of differential equations (part 2), solving by separation by hand.
That added c45 and c46 (exam-style tasks: text in Danish, solution in English, texts and numbers our own), the by-hand subtopics of c41,
two proof subtopics in c42, the sample tasks' missing types in c3–c33, and the Danish terms: `DK_TERMS` in js/data/dkterms.js, folded
above the theory of every `c…` topic (a new Danish topic needs an entry). Not seen: the A-level probability sample tasks (B level used).
A picture left out because a tool lacks an option gets a `/* TOOL-TODO: … */` line in its theory file (none now).

## Things that bite in theory

- Write strings containing backslashes as ``R`…` `` (String.raw). `${…}` still interpolates inside.
- In expressions letters are separate variables (`kx` = k·x). Multi-letter names work only for functions
  and for names of the tool's own params/points (`k1`, `Ax`). Powers: `x^2`; division binds like `*`.
- `fns` entries: `ghost:true` for helper curves, `lhs:"y"` to set the left side, `dom:[a, b]` to cut.
  With `free:true` (axes scaled apart) give `tick:[x, y]` and an `aspect`.
- `if:` and coordinates accept a number, an expression string or `P => …`.
- `if:` on a `show` item: use a number, a param name or `P => …`; a comparison string like `"abs(a-1) > 0.01"`
  silently hides the item.
- In `out`, use `h.tn(n)` inside formulas (decimal comma) and `h.n(n)` in plain text; `h.eq(i)` prints
  function i with current values, coloured.
- `findRoots(f, lo, hi)` from `core.js` is global; a theory `out` can use it to count roots.
- Inside `${…}` in an `R`…`` string, a nested plain template is not raw: write `\\vb{…}` there, or `\v` becomes a
  vertical tab and KaTeX fails. `dev/check.js` prints the failing formula.
- `R"…"` (raw tag on a plain string) is a syntax error and the whole theory file renders nothing; always ``R`…` ``.
- `h.p(…)` goes through the markdown writer and escapes HTML: for a `<span class=…>` in `out` return a plain `<div>…</div>`
  (and `h.m(…)` for the part with `$maths$`).
- A hint or caption that ends with a formula followed by a full stop wraps the stop onto its own line;
  put the formula mid-sentence.
- In theory give a tool a fixed vertical range (`y:` / `view:`); with a fitted range the picture rescales
  and moving a slider seems to change nothing.
- A formula box (`def`) is split at top-level `\qquad` into relations that wrap as wholes and shrink to fit (`defParts`, `fitDefs` in js/theory.js). Separate independent relations with `\qquad` (no comma), use one-column `aligned` blocks, put long words into `note`. `node dev/defwrap.js [ids]` lists boxes still too wide at 1280/900/400 px.
- `fact(n)` and `binom(n, k)` are global (core.js), so are `V3.*` (vectors in space), `solidEdges`, `simpson`, `binomPmf`,
  `normCdf`, `fiveNum`, `regFit`: a theory `out` can use them to recompute a worked example.

## Things that bite with single tools

- Trig graphs in degrees with `graf`: `f:"sin(b*x*pi/180)"`, `view:[-30, 1.7, 390, -1.7], tick:[90, 1], free:true,
  aspect:"2.2"` (see `b9.js`). Don't name the axis `"x (°)"`, the label covers the 360.
- A half-plane in `graf`: `show:[{poly:[[-6, "k*(-6)+q"], [7, "k*7+q"], [7, 9], [-6, 9]], color:"c"}]` (see `b7.js`); poly corners take expressions.
- `graf` `meet` (and `roots`) between functions with a vertical asymptote can give NaN at 400px ("ellipse cy NaN"); draw the known intersections as `pt` instead. `pt` takes `open:true` for a hole.
- Labels and `text` in `graf` show "—" for `round(…)`; write the number in `out` instead.
- `kruznica` in theory: `uhol:{v, min, max, step, lock:true}` fixes the angle for `eq` tools; `h.kr` is filled before a
  theory `out` runs (sin, cos, tg, rad, sols). `b11.js` has an `out` for sin/cos inequalities.
- `percenta` with `typ:"zmena"`: the second change `q` is an unlocked slider even when `druha` is off; add `hide:["q"]`.
- `mnoziny` `hladaj` prints the wanted set; add `skry:true` when the task text must not give it away.
- `kocka`: a task goal can read the section through `(P, st) => st.h.cube.n` (goal runs after `out`). With `kvader:true` lock a, b, c unless they matter.
- `cfg.free` belongs to `toolParams` (the list of unlocked sliders). The new board tools (`derivacia`, `integral`, `smerpole`)
  therefore take **`apart:true`** for axes scaled separately; only `graf` uses `free:true` for that.
- `derivacia` takes `out` (it replaces the tool's own text): c3 uses it to print the slope next to the rule's value.
- `smerpole`: the drawn solution of `y′ = −x/y` (and anything that reaches y = 0) goes wild; use `on:{riesenie:false}` there and
  draw the curve with `graf`. `A` snaps to 0,5, so a goal can test `st.h.sp.x0`, `.y0` exactly.
- `vektory3d`: a line that points straight at the viewer shows as a dot; change `otoc` / `sklon` rather than the line.
- Labels of `inputs` are plain text: `$…$` inside them renders spaced out.
- `node dev/entext.js c1 c2` lists Slovak words that tools print on English pages (the frame's "Nápoveď" is ignored).
  `graf` has no `en`, but it prints only formulas and the notes you give its params, so it is fine in `c…` topics.

## The tools

Each file starts with its options and its `presets`; `topics` in each says where it belongs. Tools for the Danish topics take
`en:true` in `cfg`: what the tool prints itself is then English (the frame around it stays Slovak).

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

## Writing a tool

- A new tool needs its `<script>` tag in `maturita-matematika-tracker.html` and its styles in
  `css/theory.css`; `dev/check.js` picks it up from `js/tools/` by itself.
- A plain-SVG tool (`statistika`, `postupnost`) is the quicker kind to write: `svg(P, st)` returns the
  whole picture on every change, `bind(el, st)` adds clicks once. Hand theory its computed values through
  `h` in `out` (`h.stat`, `h.seq`) so a theory file's own `out` can print them.
- Writing a plain-SVG tool: use the kit in `core.js` (comment block "PLAIN-SVG KIT"): `toolParams` (cfg
  numbers/objects over default sliders, `free`/`lock`/`hide`/`on`/`toggles`), `SV.*` and `SG.*` writers with
  colour classes (`s ca`, `bg cb`, `t mid` …, CSS in theory.css "plain-SVG kit"), `svFit` for a plane in the
  picture, `svgDrag` / `svgPoint` for dragging and clicks, `toolTextIn` / `toolTextOut` for notes. A tool
  that shows a table returns `<div class="tw-tab">…` from `svg()`. `"c_a"` in `SV.text` writes a subscript.
- Layout (2026-11-14): theory column fills the page (`.th-cols` 220px + 1fr), the topic page is 1320px from
  1400px screens, paragraphs stay at 68ch. A board is capped to `(100vh - 170px) * --ar` so it fits on screen;
  `--ar` comes from the tool's `aspect` (core.js `toolStart`).

### Pulling the picture itself (2027-01-01, phones only since 2027-01-02)

The person found the tools "unintuitive and manual": everything was a row of sliders beside the picture. So values could be
pulled in the picture everywhere, which was too much: on a computer the points were "the most eye striking thing on the screen" and
"more in the way than helping" (Dvojice uhlov). The rule now:

- **Computer**: no extra points. Only what always could be pulled (corners in `trojuholnik`, points in `analyticka`, …) and tools with
  `grips:true`, whose own points are what the picture is about (`derivacia`).
- **Phone** (`isPhone()`): grips, because the slider is out of sight below the picture. Only where the point has a meaning of its own (a corner, the end of a
  segment, a vertex of a graph), one to three in a picture, never among other marked points; no halo, no pulsing. `uhly`, `postupnost`,
  ratios, the rule of three and pictures with several graphs have none.

How it works:

- **Grip**: a coloured dot on the picture that is pulled to change one value or two (`"k"`, `"m,n"`). In `svg()` write
  `SV.grip(st, ids, x, y, colour)`; on a board `g.pt([x, y], {grip:"k"})`. There is no inverse to write: `gripSolve` tries the values
  (multiples of the step) and takes the one whose grip lies nearest to the finger. A locked value gets no grip by itself.
  Draw grips last, or a later line covers them.
- A picture that rescales with the value runs away from the finger: take the scale through `toolHold(st, key, v)`, which keeps the
  value of the moment the pull began. Pushing at the edge refits it, so the range still grows.
- `graf` finds the grips of common shapes (k·x + q, a(x − m)² + n, aˣ, a·sin(bx), …) itself: `GRAF_GRIPS`. `cfg.grips` gives others
  (`{"m,n":["m", "n"]}`) or `false`. In a task whose point is to work the value out, think whether a grip gives it away.
- **▶** on every slider runs it there and back; `play:"once"` stops at the end (steps of a construction), `play:false` leaves it out.
  A task with a `goal` never has one, it would solve itself.
- **− +** on both sides of the number take one step, held down they repeat.
- `math:true` on an input: keys for √ ² | | …, "y =" in front is ignored, the formula is shown as 2x² (`exprPretty`, `exprTyped`).
- Direct clicks: a digit in `sustavy`, a row in `vyroky`, adding and pulling out a dot in `statistika` and `regresia`.
- On a phone the result stays right under the picture and the controls come after it.

`node dev/tool-check.js [tool …]` pulls every grip of every preset and tries the steppers, ▶, formulas, clicks and the phone's touch.

### What the engine offers on a tool's own page

Every tool also lives under Nástroje, where everything is unlocked and values can be typed. Use these when a tool gets a new option:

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
