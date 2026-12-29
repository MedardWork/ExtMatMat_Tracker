/* Topic tests' scores, levels, and the saved data: old saves, merging two copies, what an import may replace. */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp, fixture} = require("./app.js");
const written = (app, marks) => app.run(ms => { const x = addTest("a5"); ms.forEach(r => { addNote("a5", "", x.id).res = r; });
  return {score:testScore("a5", x), txt:scoreTxt("a5", x), pct:pctTxt("a5", x), grade:testGrade(testPct("a5", x)), weak:weakTopic("a5")}; }, marks);

test("a test's score is the sum of its marks: ✓ 1, ½ 0.5, ✗ 0", () => {
  assert.deepEqual(written(openApp(), ["ok", "ok", "part", "bad"]), {score:{s:2.5, m:4, open:0, hand:false}, txt:"2,5/4", pct:"63 %", grade:2, weak:true});
  assert.deepEqual(written(openApp(), ["bad", "bad"]).score, {s:0, m:2, open:0, hand:false});
});

test("tasks without a mark count to the maximum and are reported; no marks at all is no score", () => {
  assert.deepEqual(written(openApp(), ["ok", ""]).score, {s:1, m:2, open:1, hand:false});
  assert.deepEqual(written(openApp(), ["", ""]), {score:{s:null, m:2, open:2, hand:false}, txt:"—", pct:"", grade:0, weak:false});
});

test("grades change at 90, 70 and 40 %; below 70 % is weak", () => {
  assert.deepEqual(openApp().run(() => [1, .9, .89, .7, .69, .4, .39, 0, null].map(testGrade)), [4, 4, 3, 3, 2, 2, 1, 1, 0]);
  const at = n => written(openApp(), Array.from({length:10}, (_, i) => i < n ? "ok" : "bad")).weak;
  assert.deepEqual([at(7), at(6)], [false, true]);
});

test("a score typed by hand wins until it is cleared; the latest test decides by the day written", () => {
  const app = openApp();
  assert.deepEqual(app.run(() => {
    const x = addTest("a5", "2027-01-03"); addNote("a5", "", x.id).res = "bad"; Object.assign(x, {s:8, m:10});
    const y = addTest("a5", "2027-01-02"); addNote("a5", "", y.id).res = "bad";
    const a = [scoreTxt("a5", x), lastScored("a5").id === x.id, weakTopic("a5")];
    Object.assign(x, {s:null, m:null});
    return [...a, scoreTxt("a5", x), weakTopic("a5")];
  }), ["8/10", true, false, "0/1", true]);
});

test("deleting a test takes its tasks, undo brings both; an ordinary note stays", () => {
  assert.deepEqual(openApp().run(() => {
    addNote("a5").title = "moja"; const x = addTest("a5"); addNote("a5", "", x.id).res = "ok";
    const gone = removeTest("a5", x.id), mid = [testsOf("a5").length, notesOf("a5").length];
    restoreTest("a5", gone);
    return [mid, testsOf("a5").length, topicNotes("a5").length, scoreTxt("a5", findTest("a5", x.id))];
  }), [[0, 1], 1, 1, "1/1"]);
});

test("a topic's level: perfektne only when every subtopic is, otherwise the rounded average up to 'ide to'", () => {
  const app = openApp(), lvOf = f => app.run(`f => { subsOf("a5").forEach((x, i, l) => setSubLevel("a5", x.k, (${f})(i, l.length))); return lv("a5"); }`);
  assert.deepEqual([lvOf("() => 0"), lvOf("() => 4"), lvOf("i => i ? 4 : 3"), lvOf("i => i ? 0 : 1")], [0, 4, 3, 1]);
});

test("exam-form speed: median minutes over every try, accuracy over first tries and marked EČ tasks", () => {
  const s = openApp().run(() => {
    addEcRun("2025/1", {s:240, r:"bad", at:1, t:"a5"}); addEcRun("2025/1", {s:120, r:"ok", at:2, t:"a5"}); addEcRun("2025/2", {s:600, r:"ok", at:3, t:"a5"});
    const x = addTest("a5"); Object.assign(addNote("a5", "", x.id), {res:"part", ec:true, min:6}); addNote("a5", "", x.id).res = "ok";
    return ecSpeed(null);
  });
  assert.deepEqual([s.n, s.nT, s.med, s.nA, s.acc, s.fast], [4, 4, 5, 3, 0.5, 2]);
});

test("the oldest saves still open: one level per topic becomes the level of its subtopics", () => {
  const app = openApp();
  assert.deepEqual(app.run(() => { state = migrate({a5:2, a6:{p:1}, nic:2}); return [state.v, lv("a5"), lv("a6"), Object.keys(state.slv).some(k => k.startsWith("nic"))]; }), [4, 4, 2, false]);
  assert.deepEqual(app.run(() => { state = migrate({v:2, lv:{a5:3}, lvAt:{a5:5}, notes:{a5:"stará"}, upd:{}}); return [lv("a5"), notesOf("a5").map(n => n.body)]; }), [3, ["stará"]]);
});

test("a save goes through migrate unchanged", () => {
  const app = openApp({plan:JSON.parse(fixture("plan.json")), today:"2027-01-11"});
  const [a, b] = app.run(() => {
    setLevel("a5", 3); const x = addTest("a5"); Object.assign(addNote("a5", "", x.id), {res:"ok", min:7, ec:true}); addNote("a6").title = "p";
    Object.assign(addLog("2027-01-10", "sedenie", [{t:"a5"}]), {k:"s", m:60, from:"16:00", to:"17:00"});
    addEcRun("2025/1", {s:240, r:"ok", at:1, t:"a5"}); state.ex["a5/x"] = {r:"ok", a:"5", h:0, n:1, u:1}; planSyncDone();
    const s = JSON.parse(JSON.stringify(state)); return [s, migrate(JSON.parse(JSON.stringify(s)))];
  });
  assert.deepEqual(b, a);
});

test("merging two copies keeps the newer of each piece, and a deletion stays deleted", () => {
  const app = openApp({today:"2027-01-04"});
  app.run(() => { globalThis.n1 = addNote("a5"); globalThis.n2 = addNote("a5"); setLevel("a6", 2); globalThis.A = JSON.stringify(state); });
  app.setToday("2027-01-05");
  const r = app.run(() => {
    state = migrate(JSON.parse(A)); updateNote("a5", n1.id, {body:"nové"}); removeNote("a5", n2.id); setLevel("a6", 3); addTest("a7");
    const B = state, C = migrate(JSON.parse(A)), ends = [mergeStates(B, C), mergeStates(C, B)];
    return ends.map(s => { state = s; return [notesOf("a5").map(n => n.body), lv("a6"), testsOf("a7").length]; });
  });
  assert.deepEqual(r, [[["nové"], 3, 1], [["nové"], 3, 1]], "the same whichever copy merges");
});

test("an import starts a new epoch and wins over the older copy", () => {
  assert.equal(openApp().run(() => { setLevel("a5", 4); const old = JSON.parse(JSON.stringify(state)); state = migrate({v:4, slv:{}, epoch:0}); newEpoch(); state = mergeStates(state, migrate(old)); return lv("a5"); }), 0);
});

test("of two copies the plan set later wins", () => {
  assert.deepEqual(openApp().run(d => {
    const mk = (exam, at) => { const s = emptyState(); s.plan.def = {...d, exam}; s.plan.at = at; return s; };
    return [mergeStates(mk("A", 1), mk("B", 2)).plan.def.exam, mergeStates(mk("A", 3), mk("B", 2)).plan.def.exam];
  }, JSON.parse(fixture("plan.json"))), ["B", "A"]);
});

test("a pasted plan, patch, zápis or unknown format never replaces the progress; a backup does", () => {
  const app = openApp();
  app.run(() => { setLevel("a5", 4); render = () => {}; toast = () => {}; document.querySelector = () => ({}); zapisShow = () => {}; });
  const after = t => app.run(t => { importText(t); return lv("a5"); }, t);
  for(const t of [fixture("plan.json"), "```json\n" + fixture("plan.json") + "```", '{"format":"maturita-plan-patch-1","exam":"2027-03-01"}', fixture("zapis-answer.md"), '{"format":"iné","slv":{}}', "nie je JSON", "", '{"v":4,"slv":{"a5/x"', "{}", "[]", '{"v":9,"slv":{}}'])
    assert.equal(after(t), 4, t.slice(0, 40));
  assert.equal(after('{"v":4,"slv":{}}'), 0);
  assert.equal(after('{"a5":2}'), 4, "the oldest backups had no version");
});

test("answers to worked examples: comma, fractions, roots, units; a wrong number is wrong", () => {
  const chk = (res, a) => openApp().run(([res, a]) => exCheck(exExpect({ex:"", res}), exParse(a)), [res, a]);
  assert.deepEqual([["$x = 2{,}5$", "2,5"], ["$x = 2{,}5$", "5/2"], ["$2\\sqrt{3}$", "2√3"], ["$12$ cm", "12 cm"], ["$x = 4$", "5"]].map(([r, a]) => chk(r, a)), ["ok", "ok", "ok", "ok", "wrong"]);
});
