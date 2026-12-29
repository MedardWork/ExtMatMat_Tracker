/* A zápis (fixtures/zapis-answer.md, an AI's whole answer) read, previewed and added to the progress. */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp, fixture} = require("./app.js");
const answer = fixture("zapis-answer.md");

/* a save with the notes the session wrote: A1 is found by its id, A2 only by its title (the AI made its id up) */
function start(){
  const app = openApp({today:"2027-01-09"});
  app.run(() => {
    const mk = (id, title, body, lv = 0) => { Object.assign(addNote("a12"), {id, title, body, lv, c:Date.now() - 86400000}); };
    mk("note-a1", "A1: zlomok", "postup A1"); mk("note-a2", "A2: definicny obor", "postup A2"); mk("note-v", "Vzorce", "…", 2);
  });
  return app;
}
const preview = (app, t = answer) => app.run(t => zapisPreview(zapisFromText(t)), t);
const add = (app, t = answer) => app.run(t => zapisApply(zapisPreview(zapisFromText(t))), t);

test("the block is found in the whole answer; anything else is not a zápis", () => {
  const app = openApp();
  assert.deepEqual(app.run(t => zapisFromText(t).map(z => z.date), answer), ["2027-01-08"]);
  assert.equal(app.run(t => zapisFromText(t + "\n" + t).length, answer), 1, "the same block twice counts once");
  assert.deepEqual(app.run(() => [zapisFromText("nič").length, zapisFromText('{"format":"maturita-plan-1"}').length]), [0, 0]);
});

test("the preview says what will happen and changes nothing", () => {
  const app = start(), before = app.run(() => JSON.stringify(state)), p = preview(app);
  assert.equal(app.run(() => JSON.stringify(state)), before);
  assert.match(p.lines.join("\n"), /test 8\. 1\. „Mini test“ · <b>2,5\/4<\/b> · 1 v tvare EČ · 2 poznámky sa presunú/);
  assert.match(p.lines.join("\n"), /1 záznam, <b>68 min<\/b> \(16:18–17:26\)/, "minutes come from the times");
  assert.match(p.skip.join("\n"), /Téma, ktorá nie je/);
  assert.match(p.skip.join("\n"), /„zz9“/);
});

test("tasks take the session's notes with their text, others become new; the score counts itself", () => {
  const app = start();
  assert.deepEqual(add(app), {tests:1, removed:0, notes:1, logs:1});
  const r = app.run(() => { const x = state.tests.a12[0]; return {d:x.d, score:scoreTxt("a12", x),
    tasks:testTasks("a12", x.id).map(n => [n.id.startsWith("note-") ? n.id : "new", n.res, n.body, n.min || 0, !!n.ec])}; });
  assert.equal(r.d, "2027-01-08");
  assert.equal(r.score, "2,5/4");
  assert.deepEqual(r.tasks, [["note-a1", "ok", "postup A1", 7, false], ["note-a2", "part", "postup A2", 0, false],
    ["new", "bad", "$\\frac{1}{2}$", 0, false], ["new", "ok", "Zadanie", 6, true]]);
  assert.deepEqual(app.run(() => topicNotes("a12").map(n => [n.title, n.lv])), [["Vzorce", 4], ["Otočenie znaku", 2]]);
  assert.deepEqual(app.run(() => state.log.map(e => [e.d, e.k, e.m, e.links])), [["2027-01-08", "s", 68, [{t:"a12"}]]]);
});

test("the same zápis twice adds nothing the second time", () => {
  const app = start();
  add(app);
  const counts = () => app.run(() => [state.tests.a12.length, state.notes.a12.length, state.log.length]), before = counts();
  assert.deepEqual(add(app), {tests:0, removed:0, notes:0, logs:0});
  assert.deepEqual(counts(), before);
});

test("levels are set as of the session's day and never over a later rating", () => {
  const app = start();
  app.run(() => setSubLevel("a12", subsOf("a12")[0].k, 4));     /* rated on 9 Jan, after the session */
  add(app);
  const r = app.run(() => subsOf("a12").map(x => [subLv("a12", x.k), isoOf(state.slvAt["a12/" + x.k])]));
  assert.deepEqual(r[0], [4, "2027-01-09"]);
  assert.ok(r.length > 1 && r.slice(1).every(x => x[0] === 3 && x[1] === "2027-01-08"));
});

test("from_note replaces the note that held the whole test; a task's id under notes takes it out of its test", () => {
  const app = start(), z = t => JSON.stringify({format:"maturita-zapis-1", date:"2027-01-08", topics:[{topic:"a12", ...t}]});
  assert.deepEqual(add(app, z({tests:[{name:"Starý", from_note:"vzorce", tasks:[{res:"ok", note:"note-a1"}]}]})), {tests:1, removed:1, notes:0, logs:0});
  assert.deepEqual(app.run(() => topicNotes("a12").map(n => n.id)), ["note-a2"]);
  add(app, z({notes:[{note:"note-a1", level:"slabo"}]}));
  assert.deepEqual(app.run(() => { const n = findNote("a12", "note-a1"); return [isTask("a12", n), "res" in n, n.lv, n.body]; }), [false, false, 2, "postup A1"]);
});
