/* Checks a study plan from the command line, with the app's own model (js/planmodel.js), no browser.
   node dev/plan-check.js plan.json              errors, fingerprint, hour window, then every day: which items go into which blocks
   node dev/plan-check.js plan.json new.json     what changes from plan.json to new.json (the app's preview) and every day
                                                 whose schedule changed, block by block
   node dev/plan-check.js plan.json patch.json   the same for a patch (format maturita-plan-patch-1) applied to plan.json
   --write out.json                              save the plan that results (as the app's "Stiahnuť plán" writes it)
   --from 2026-12-21 --to 2027-01-10             only these days in the day lists
   A file may hold the bare JSON, an AI's whole answer with a ```json block, or a full backup of the app.
   Exit code 1 when a plan or a patch has errors. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");

const args = process.argv.slice(2), opt = {};
for(let i = 0; i < args.length; i++) if(args[i].startsWith("--")) opt[args[i].slice(2)] = args[++i];
const files = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if(!files.length || files.length > 2){
  console.log("node dev/plan-check.js plan.json [new.json | patch.json] [--write out.json] [--from RRRR-MM-DD] [--to RRRR-MM-DD]");
  process.exit(2);
}

const ctx = {console, state:{plan:{}, prefs:{}}, document:{}, PLAN_DEFAULT:null};
vm.createContext(ctx);
for(const f of ["js/utils.js", "js/data/topics.js", "js/planmodel.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, {filename:f});
vm.runInContext(`var isObj = o => o && typeof o === "object" && !Array.isArray(o);
var calNum = x => (Math.round(x * 10) / 10).toString().replace(".", ",");
var skSed = n => { const r = Math.abs(n); return r === 1 ? "sedenie" : (r >= 2 && r <= 4 && Number.isInteger(r)) ? "sedenia" : "sedení"; };
var fmtD = s => { const d = dateOf(s); return d.getDate() + ". " + (d.getMonth() + 1) + "."; };`, ctx);
const run = (code, vars) => { Object.assign(ctx, {__:vars}); return vm.runInContext(code, ctx); };
const WD = ["Ne", "Po", "Ut", "St", "Št", "Pi", "So"];

function load(file){
  const got = run(`planFromText(__)`, fs.readFileSync(file, "utf8"));
  if(!got){ console.log(`${file}: nie je v ňom plán (JSON)`); process.exit(1); }
  if(got.backup && !got.def){ console.log(`${file}: záloha bez vlastného plánu`); process.exit(1); }
  return got;
}
function check(def, label){
  const errs = run(`validatePlan(__)`, def);
  if(errs.length){
    console.log(`${label}: ${errs.length} ${errs.length === 1 ? "chyba" : "chýb"}`);
    errs.forEach(e => console.log("  " + e));
    process.exit(1);
  }
  return run(`compilePlan(__)`, def);
}
const inRange = d => (!opt.from || d >= opt.from) && (!opt.to || d <= opt.to);
const dayHead = (P, d) => { const dd = new Date(d + "T12:00"); return `${WD[dd.getDay()]} ${d} ${P.dayType(d)}`; };
const place = s => s.it ? `${s.it.id}${s.it.tr ? "@" + s.it.tr : ""} ${s.n}/${s.of}` : "–";
/* one line a day: the day's span, then its maths, reserve and test blocks with what goes into them */
function dayLine(P, d){
  const sl = P.slots[d] || [];
  if(!sl.length) return dayHead(P, d);
  const bl = sl.filter(s => s.k === "math" || s.k === "test" || (s.k === "flex" && s.it))
    .map(s => `${s.f} ${s.k === "test" ? "test" : place(s)}${s.k === "flex" ? " (rezerva)" : ""}${s.tr ? " [" + s.tr + "]" : ""}`);
  return `${dayHead(P, d)} ${sl[0].f}–${sl[sl.length - 1].t}: ${bl.join(", ") || "bez blokov na matiku"}`;
}
const slotTxt = s => `${s.f}–${s.t} ${s.k}${s.l ? " " + s.l : ""}${s.tr ? " [" + s.tr + "]" : ""}${s.it ? " → " + place(s) : ""}`;
function overLines(P){
  return Object.entries(P.over).map(([wid, o]) => { const w = P.weeks.find(w => w.id === wid);
    return `  nezmestí sa v týždni ${w.from} – ${w.to}: ${o.map(x => `${x.it.id} (${x.blocks} ${x.blocks === 1 ? "blok" : "blokov"})`).join(", ")}`; });
}
const summary = (P, def) => `odtlačok ${run(`planPrint(__)`, def)} · ${P.weeks.length} týždňov · ${P.items.length} položiek · ${run(`calNum(__)`, P.total)} sedení · kalendár ${P.hours[0]}:00–${P.hours[1]}:00`;

const a = load(files[0]);
if(a.patch){ console.log(`${files[0]}: je to záplata; ako prvý súbor daj celý plán`); process.exit(1); }
const A = check(a.def, files[0]);
let def = a.def, P = A;

if(files.length === 1){
  console.log(`${files[0]}: v poriadku · ${summary(A, def)}`);
  overLines(A).forEach(l => console.log(l));
  for(const d of Object.keys(A.slots).sort()) if(inRange(d)) console.log(dayLine(A, d));
}else{
  const b = load(files[1]);
  if(b.patch){
    const pp = run(`planPatch(__.def, __.patch)`, {def:a.def, patch:b.patch});
    if(pp.errs.length){ console.log(`${files[1]}: záplata má chyby`); pp.errs.forEach(e => console.log("  " + e)); process.exit(1); }
    const pr = run(`planPrint(__)`, a.def);
    if(b.patch.base != null && b.patch.base !== pr) console.log(`POZOR: záplata je k plánu s odtlačkom ${b.patch.base}, ${files[0]} má ${pr}`);
    def = JSON.parse(JSON.stringify(pp.def));
  }else def = b.def;
  P = check(def, b.patch ? `${files[0]} + záplata ${files[1]}` : files[1]);
  console.log(`pred: ${summary(A, a.def)}\npo:   ${summary(P, def)}`);
  overLines(P).forEach(l => console.log(l));
  const diff = run(`planDiff(__.a, __.b)`, {a:a.def, b:def});
  if(!diff.length) console.log("Plán sa nemení.");
  for(const [h, ls] of diff){ console.log(`\n${h}`); ls.forEach(l => console.log("  " + l)); }
  const days = [...new Set([...Object.keys(A.slots), ...Object.keys(P.slots)])].sort().filter(inRange);
  const changed = days.filter(d => JSON.stringify((A.slots[d] || []).map(slotTxt)) !== JSON.stringify((P.slots[d] || []).map(slotTxt)));
  console.log(`\nDni s iným rozvrhom: ${changed.length} z ${days.length}`);
  for(const d of changed){
    const o = (A.slots[d] || []).map(slotTxt), n = (P.slots[d] || []).map(slotTxt);
    console.log(`${dayHead(P.slots[d] ? P : A, d)}${A.slots[d] && P.slots[d] && A.dayType(d) !== P.dayType(d) ? ` (predtým ${A.dayType(d)})` : ""}`);
    o.filter(x => !n.includes(x)).forEach(x => console.log("  - " + x));
    n.filter(x => !o.includes(x)).forEach(x => console.log("  + " + x));
  }
}
if(opt.write){
  fs.writeFileSync(opt.write, run(`planJson(planOrdered(__))`, def) + "\n");
  console.log(`\nZapísané do ${opt.write} (odtlačok ${run(`planPrint(__)`, def)})`);
}
