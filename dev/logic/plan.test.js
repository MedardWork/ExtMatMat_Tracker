/* The plan as data: which item lands in which block, reading a pasted plan, its errors, patches, fingerprint. */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp, fixture} = require("./app.js");
const plan = () => JSON.parse(fixture("plan.json")), two = () => JSON.parse(fixture("plan-two-exams.json"));
/* the items of a day's blocks, in time order: "a5 1/4" */
const day = (app, d) => app.run(d => PLAN_SLOTS[d].filter(s => s.it).map(s => `${s.it.id} ${s.n}/${s.of}`), d);
const errors = def => openApp().run(d => validatePlan(d), def);

test("topics fill the week's maths blocks in order, one block = half a session", () => {
  const app = openApp({plan:plan()});
  assert.deepEqual(day(app, "2027-01-04"), ["a5 1/4", "a5 2/4"]);
  assert.deepEqual(day(app, "2027-01-05"), ["a5 3/4", "a5 4/4"]);
  assert.deepEqual(day(app, "2027-01-06"), ["a6 1/4", "a6 2/4"]);
  assert.deepEqual(day(app, "2027-01-08"), ["a7 1/2", "a7 2/2"]);
  assert.deepEqual(day(app, "2027-01-09"), [], "the reserve stays free when the week fits");
});

test("what does not fit goes to the reserve, the rest is reported as over", () => {
  const app = openApp({plan:plan()});
  assert.deepEqual([day(app, "2027-01-16"), day(app, "2027-01-17")], [["a10 1/2"], ["a10 2/2"]]);
  assert.deepEqual(day(app, "2027-01-24"), ["a12 12/12"]);
  assert.deepEqual(app.run(() => Object.entries(PLAN_OVER).map(([w, o]) => [w, o.map(x => [x.it.id, x.blocks])])), [["w2", [["opak:a5", 1]]]]);
});

test("a test takes its own day's template and no topic lands there", () => {
  const app = openApp({plan:plan()});
  assert.equal(app.run(() => planDayType("2027-01-30")), "test");
  assert.deepEqual(day(app, "2027-01-30"), ["t1 1/1"]);
});

test("one-day changes cut into the template; periods choose another one", () => {
  const def = plan();
  def.changes = [{date:"2027-01-04", from:"16:00", to:"18:00", kind:"free", label:"Oslava"}];
  def.periods = [{from:"2027-01-05", to:"2027-01-10", day:"vikend", weekdays_only:true}];
  const app = openApp({plan:def});
  assert.deepEqual(app.run(() => PLAN_SLOTS["2027-01-04"].map(s => [s.f, s.t, s.k])),
    [["08:00", "14:00", "school"], ["15:30", "16:00", "math"], ["16:00", "18:00", "free"]]);
  assert.equal(app.run(() => planDayType("2027-01-07")), "vikend");
  assert.equal(app.run(() => planDayType("2027-01-11")), "skola");
});

test("a template derived by base and shift moves every block and the calendar's hours", () => {
  const def = plan();
  def.days.neskoro = {base:"vikend", shift:"+4:00", name:"Neskoro"};
  def.weekdays.So = "neskoro";
  const app = openApp({plan:def});
  assert.deepEqual(app.run(() => PLAN_DAYS.neskoro.s.map(s => s.slice(0, 2))), [["14:00", "14:45"], ["15:00", "24:00"]]);
  assert.deepEqual(app.run(() => PLAN_HOURS), [8, 24]);
  def.days.neskoro.shift = "+5:00";
  assert.match(errors(def).join("\n"), /days\.neskoro\.shift: posun \+5:00 vysunie bloky/);
});

test("a tracked block takes only its track; what does not fit there spills into the free ones", () => {
  const app = openApp({plan:two()});
  assert.deepEqual(day(app, "2027-01-04"), ["a5 1/10", "a5 2/10", "c1 1/4"]);
  assert.deepEqual(day(app, "2027-01-08"), ["a5 9/10", "a5 10/10"], "the second exam's block stays free, a5 does not take it");
  assert.deepEqual(day(app, "2027-01-20"), ["c3 3/6", "c3 4/6"], "c3's sixth block sits in a free block, numbered by time");
  assert.deepEqual(app.run(() => [PLAN_TRACKS, planTrackName("druha"), planTrackName("")]), [["druha"], "Second exam", "Maturita"]);
});

test("a plan is found in an AI's whole answer, in bare JSON and in a full backup", () => {
  const app = openApp(), def = plan(), json = JSON.stringify(def, null, 2);
  const read = t => app.run(t => planFromText(t), t);
  assert.deepEqual(read("Tu je plán:\n\n```json\n" + json + "\n```\nZmenil som {dva} týždne."), {def});
  assert.deepEqual(read(json), {def});
  assert.deepEqual(read(JSON.stringify({v:4, slv:{}, plan:{def}})), {def, backup:true});
  assert.deepEqual(read('```json\n{"format": "maturita-plan-patch-1", "exam": "2027-03-01"}\n```'), {patch:{format:"maturita-plan-patch-1", exam:"2027-03-01"}});
  assert.equal(read("Ahoj, plán ešte nemám."), null);
});

test("a good plan has no errors, a bad one names each place", () => {
  assert.deepEqual(errors(plan()), []);
  assert.deepEqual(errors(two()), []);
  const bad = plan();
  bad.weeks[0].items[1].id = "a5";
  bad.weeks[1].items[0].sessions = 0.75;
  bad.weeks[2].from = "2027-01-17";
  bad.tests[0].date = "2027-02-30";
  bad.days.skola.slots[1][2] = "matika";
  const e = errors(bad).join("\n");
  for(const p of [/weeks\[0\]\.items\[1\]\.id: a5 je v pláne dvakrát/, /weeks\[1\]\.items\[0\]\.sessions/, /weeks\[2\]\.from/, /tests\[0\]\.date/, /days\.skola\.slots\[1\]: neznámy druh/])
    assert.match(e, p);
});

test("a stored plan with errors is not used and the errors are kept", () => {
  const def = plan(); def.exam = "2026-01-01";
  const app = openApp({plan:def});
  assert.deepEqual(app.run(() => [PLAN_NONE, PLAN_ERR.length > 0, PLAN_ITEMS.length]), [true, true, 0]);
});

test("a patch changes only what it names and leaves the original alone", () => {
  const app = openApp(), def = plan();
  const patch = {format:"maturita-plan-patch-1", exam:"2027-02-06", weeks:{"2027-01-18":{items:[{id:"a12", sessions:5}]}, "2027-01-25":null},
    tests:null, days:{test:null, vikend:{...def.days.vikend, name:"Víkend 2"}}, rules:[{title:"Nové"}]};
  const r = app.run(({def, patch}) => { const before = JSON.stringify(def), r = planPatch(def, patch); return {...r, same:JSON.stringify(def) === before}; }, {def, patch});
  assert.deepEqual([r.errs, r.same], [[], true]);
  const want = plan();
  want.exam = "2027-02-06"; want.weeks[2].items = [{id:"a12", sessions:5}]; want.weeks.pop();
  delete want.tests; delete want.days.test; want.days.vikend.name = "Víkend 2"; want.rules = [{title:"Nové"}];
  assert.deepEqual(r.def, want);
  assert.match(app.run(d => planPatch(d, {weeky:[], weeks:{"2027-06-01":null}}).errs.join("\n"), def), /weeky: neznámy kľúč[\s\S]*2027-06-01/);
});

test("the fingerprint follows the content, not the order of keys", () => {
  const app = openApp(), def = plan(), print = d => app.run(d => planPrint(d), d);
  const turned = Object.fromEntries(Object.entries(def).reverse()), other = plan();
  other.weeks[0].items[0].sessions = 2.5;
  assert.equal(print(turned), print(def));
  assert.notEqual(print(other), print(def));
  assert.match(print(def), /^[0-9a-z]{7}$/);
});

test("the preview says what moved, was added, removed and resized; the same plan says nothing", () => {
  const app = openApp(), b = plan();
  b.weeks[1].items.push(b.weeks[0].items.pop());        /* a7 a week later */
  b.weeks[0].items[0].sessions = 1.5;
  b.weeks[3].items[0] = {id:"a14", sessions:2};         /* a13 out, a14 in */
  const diff = Object.fromEntries(app.run(({a, b}) => planDiff(a, b), {a:plan(), b}));
  assert.match(diff["Presunuté do iného týždňa"].join(), /z týždňa 4\. 1\. – 10\. 1\. do 11\. 1\. – 17\. 1\./);
  assert.match(diff["Pridané položky"].join(), /\(a14\)/);
  assert.match(diff["Odobraté položky"].join(), /\(a13\)/);
  assert.match(diff["Iný počet sedení"].join(), /2 → 1,5/);
  assert.deepEqual(app.run(a => planDiff(a, JSON.parse(JSON.stringify(a))), plan()), []);
});

test("the plan written for an AI reads back as the same plan", () => {
  const app = openApp({plan:plan()});
  assert.deepEqual(app.run(() => planFromText(planAiText())), {def:plan()});
});
