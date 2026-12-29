/* Fast logic checks, no browser: the plan, pace and forecast, importing a plan or a zápis, topic test scores, saved data.
     node dev/logic-check.js            all of dev/logic/*.test.js (a few seconds)
     node dev/logic-check.js pace       only the files whose name contains "pace"
   Expected numbers are worked out by hand from dev/logic/fixtures (all made up: nobody's own plan or progress). */
const fs = require("fs"), path = require("path"), {spawnSync} = require("child_process");
const dir = path.join(__dirname, "logic"), want = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => f.endsWith(".test.js") && (!want.length || want.some(w => f.includes(w)))).map(f => path.join(dir, f));
if(!files.length){ console.error(`No such test file; there are: ${fs.readdirSync(dir).filter(f => f.endsWith(".test.js")).join(", ")}`); process.exit(2); }
process.exit(spawnSync(process.execPath, ["--test", "--test-reporter=spec", ...files], {stdio:"inherit"}).status || 0);
