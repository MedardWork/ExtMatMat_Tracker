/* The app without a browser, for the logic tests (node dev/logic-check.js).
   openApp({today, plan, state}) loads the page's own scripts, in the page's order, into a fresh sandbox with a frozen clock
   and a document that finds nothing: everything that computes works, everything that draws does nothing.
     app.run(fn, arg)   runs fn inside the app (it sees the app's globals: state, PLAN_ITEMS, planPace …) and returns its
                        result as plain data, like Playwright's page.evaluate. fn cannot see the test's own variables: pass arg.
     app.setToday(iso)  moves the clock (noon of that day).
   Left out: main.js (starts the page), the tools (their engine core.js is in) and KaTeX. A new js file joins by its <script> tag. */
process.env.TZ = "Europe/Bratislava";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

const scripts = [...read("maturita-matematika-tracker.html").matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1])
  .filter(f => f !== "js/main.js" && (!f.startsWith("js/tools/") || f === "js/tools/core.js"))
  .map(f => new vm.Script(read(f), {filename:path.join(root, f)}));

const noop = () => {};
function openApp({today = "2027-01-04", plan = null, state = null} = {}){
  const doc = {addEventListener:noop, querySelector:() => null, querySelectorAll:() => [], getElementById:() => null,
    documentElement:{dataset:{}, style:{}}, body:{classList:{add:noop, remove:noop, toggle:noop}}, visibilityState:"visible"};
  const sb = {console, document:doc, location:{protocol:"file:", hash:"#/", href:"file:///"}, navigator:{},
    history:{state:null, replaceState:noop, pushState:noop}, addEventListener:noop, matchMedia:() => ({matches:false, addEventListener:noop}),
    setTimeout:() => 0, clearTimeout:noop, setInterval:() => 0, requestAnimationFrame:noop, MutationObserver:class { observe(){} }, __now:0};
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(`{ const Real = Date;
    globalThis.Date = class extends Real { constructor(...a){ if(a.length) super(...a); else super(__now); } static now(){ return __now; } }; }`, sb);
  const app = {
    setToday(iso){ sb.__now = new Date(iso + "T12:00:00").getTime(); },
    run(fn, arg){
      const out = vm.runInContext(`JSON.stringify((${fn})(${arg === undefined ? "" : JSON.stringify(arg)}))`, sb);
      return out === undefined ? undefined : JSON.parse(out);
    }
  };
  app.setToday(today);
  for(const s of scripts) s.runInContext(sb);
  if(state) app.run(s => { state = migrate(s); }, state);
  if(plan) app.run(d => { state.plan.def = d; state.plan.at = Date.now(); }, plan);
  app.run(() => { ensurePlan(); });
  return app;
}
const fixture = f => fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8");

module.exports = {openApp, fixture};
