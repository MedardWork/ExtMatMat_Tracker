/* ============================================================
   EČ SPEED — how fast and how well tasks in the exam's form go. The external part gives 150 minutes for 30 tasks,
   so about 5 minutes a task (EC_TASK_MIN).
   Two sources of tries:
     1. timed tries of past EČ tasks: "Riešim" on a row of Úlohy z maturít (js/views/topicpast.js) starts a clock,
        ✓ / ½ / ✗ stops it; state.ecRuns["year/task"] = [{s, r, at, t}] (js/state.js; a task is the same on every topic
        it belongs to, so the key has no topic). A removed try leaves the tombstone del["ecr:year/task@at"].
     2. tasks of topic tests marked ec (Part C of a tutor's mini test, from a zápis or the "EČ" switch on a task), with
        their minutes (n.min) and mark (n.res).
   ecSpeed(tid) = the stats of one topic (null: all): median minutes over every timed try, and the share of points
   (✓ 1, ½ 0.5, ✗ 0) over the first try of each past task (a second try knows the answer) and every marked ec task.
   The running clock is kept per device in localStorage (EC_TIMER_KEY), so a reload or another page does not stop it.
   Shown: the head of Úlohy z maturít (ecSpeedHtml), the overview's tests card (ecSpeedLine), Stav pre sedenie.
   ============================================================ */
const EC_TASK_MIN = 5;
const EC_TIMER_KEY = "maturita-ectimer";

const ecRunKey = (y, q) => `${y}/${q}`;
const ecRunsOf = k => (state.ecRuns || {})[k] || [];
const clockTxt = sec => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
const minNum = m => (Math.round(m * 10) / 10).toString().replace(".", ",");

function addEcRun(k, x){
  state.ecRuns ||= {};
  (state.ecRuns[k] ||= []).push(x);
  state.ecRuns[k].sort((a, b) => a.at - b.at);
  delete state.del[`ecr:${k}@${x.at}`];
}
function removeEcRun(k, at){
  const list = ecRunsOf(k), i = list.findIndex(x => x.at === at);
  if(i < 0) return null;
  const [x] = list.splice(i, 1);
  if(!list.length) delete state.ecRuns[k];
  bury(`ecr:${k}@${at}`);
  return x;
}

/* ---------- stats ---------- */
function ecSpeed(tid){
  const keys = tid ? new Set(ecTasksOf(tid).map(x => ecRunKey(x.y, x.q))) : null;
  const tries = [];
  for(const k in state.ecRuns || {}) if(!keys || keys.has(k))
    state.ecRuns[k].forEach((x, i) => tries.push({at:x.at, min:x.s / 60, r:x.r, first:i === 0, k}));
  for(const id of tid ? [tid] : Object.keys(state.notes)) for(const n of notesOf(id))
    if(n.ec && (n.min || n.res)) tries.push({at:n.c, min:n.min || null, r:n.res || "", first:true, note:true, t:id});
  tries.sort((a, b) => a.at - b.at);
  const ms = tries.filter(x => x.min != null).map(x => x.min).sort((a, b) => a - b);
  const med = ms.length ? (ms.length % 2 ? ms[(ms.length - 1) / 2] : (ms[ms.length / 2 - 1] + ms[ms.length / 2]) / 2) : null;
  const marked = tries.filter(x => x.first && x.r);
  const acc = marked.length ? marked.reduce((a, x) => a + TASK_PTS[x.r], 0) / marked.length : null;
  return {tries, n:tries.length, med, nT:ms.length, acc, nA:marked.length, fast:ms.filter(m => m <= EC_TASK_MIN).length};
}
const ecSpeedNone = s => !s.nT && !s.nA;

/* one line: "medián 6,5 min (cieľ 5) · 70 % správne · 12 úloh" (plain text) */
function ecSpeedText(s){
  const p = [];
  if(s.nT) p.push(`medián ${minNum(s.med)} min (cieľ ${EC_TASK_MIN})`);
  if(s.nA) p.push(`${Math.round(s.acc * 100)} % správne`);
  p.push(`${s.n} ${plural(s.n, "pokus", "pokusy", "pokusov")}`);
  return p.join(" · ");
}

/* the overview (tests card): one line, nothing before the first try */
function ecSpeedLine(){
  const s = ecSpeed(null);
  if(ecSpeedNone(s)) return "";
  const slow = s.nT && s.med > EC_TASK_MIN;
  return `<p class="ect-line"><b>EČ úlohy na čas:</b> ${s.nT ? `medián <b class="${slow ? "slow" : "ok"}">${minNum(s.med)} min</b> (cieľ ${EC_TASK_MIN})` : "bez času"}${s.nA ? ` · <b>${Math.round(s.acc * 100)} %</b> správne` : ""} · ${s.n} ${plural(s.n, "pokus", "pokusy", "pokusov")}</p>`;
}

/* the head of Úlohy z maturít: the topic's numbers and its last tries as bars against the 5-minute line */
function ecSpeedHtml(tid){
  const s = ecSpeed(tid);
  if(ecSpeedNone(s)) return foldTxt(`<b>Na čas:</b> „Riešim“ spustí stopky, ✓ / ½ / ✗ ich zastaví a zapíše.`,
    `Na externej časti máš na úlohu asi ${EC_TASK_MIN} minút (30 úloh za 150 minút). Tu uvidíš medián svojich časov a koľko úloh ti vyšlo na prvý pokus. Úlohy v tvare EČ z mini testov (zápis so session, prepínač „EČ“ pri úlohe testu) sa rátajú tiež.`, "ect-sum");
  const last = s.tries.filter(x => x.min != null).slice(-24), top = Math.max(EC_TASK_MIN * 2, ...last.map(x => x.min));
  const W = 8, G = 3, H = 34, y5 = H - EC_TASK_MIN / top * H;
  const bars = last.map((x, i) => {
    const h = Math.max(2, Math.min(H, x.min / top * H));
    return `<rect x="${i * (W + G)}" y="${(H - h).toFixed(1)}" width="${W}" height="${h.toFixed(1)}" class="r-${x.r || "no"}"><title>${fmtD(isoOf(x.at))}: ${clockTxt(x.min * 60)}${x.r ? ` ${TASK_MARK[x.r][0]}` : ""}${x.note ? " (test z témy)" : ""}</title></rect>`;
  }).join("");
  const w = Math.max(1, last.length) * (W + G);
  const chart = last.length ? `<svg class="ect-bars" viewBox="0 -2 ${w} ${H + 4}" width="${w}" height="${H + 4}" aria-label="Posledné časy">${bars}
    <line x1="0" x2="${w}" y1="${y5.toFixed(1)}" y2="${y5.toFixed(1)}" class="t5"><title>${EC_TASK_MIN} minút</title></line></svg>` : "";
  const slow = s.nT && s.med > EC_TASK_MIN;
  return `<div class="ect-sum has">${chart}<p><b>Na čas:</b> ${s.nT ? `medián <b class="${slow ? "slow" : "ok"}">${minNum(s.med)} min</b> (cieľ ${EC_TASK_MIN}), do ${EC_TASK_MIN} min ${s.fast} z ${s.nT}` : "zatiaľ bez času"}${s.nA ? ` · <b>${Math.round(s.acc * 100)} %</b> správne na prvý pokus` : ""} · ${s.n} ${plural(s.n, "pokus", "pokusy", "pokusov")}</p></div>`;
}

/* ---------- the clock ---------- */
let ecTimer = (() => { try{ const t = JSON.parse(localStorage.getItem(EC_TIMER_KEY)); return t && t.k && +t.at0 ? t : null; }catch(e){ return null; } })();
let ecTick = null;
function ecTimerSave(){ try{ ecTimer ? localStorage.setItem(EC_TIMER_KEY, JSON.stringify(ecTimer)) : localStorage.removeItem(EC_TIMER_KEY); }catch(e){} ecTicking(); if(typeof timerBar === "function") timerBar(); }
function ecTicking(){
  if(ecTimer && !ecTick) ecTick = setInterval(() => {
    const els = $$(".ect-clock");
    if(!ecTimer){ clearInterval(ecTick); ecTick = null; return; }
    els.forEach(el => { el.textContent = clockTxt((Date.now() - ecTimer.at0) / 1000); });
  }, 1000);
  if(!ecTimer && ecTick){ clearInterval(ecTick); ecTick = null; }
}
ecTicking();

/* the controls of one past task (a row of Úlohy z maturít) */
function ecRunHtml(tid, x, url){
  const k = ecRunKey(x.y, x.q), runs = ecRunsOf(k), last = runs[runs.length - 1];
  if(ecTimer && ecTimer.k === k) return `<span class="tp-run on">
    <span class="ect-clock" title="Stopky bežia">${clockTxt((Date.now() - ecTimer.at0) / 1000)}</span>
    <span class="nlv tres" role="group" aria-label="Ako dopadla úloha">${TASK_RES.map(r =>
      `<button class="tr-${r}" data-act="ecr-stop" data-r="${r}" title="${TASK_MARK[r][1]}: zastaviť a zapísať">${TASK_MARK[r][0]}</button>`).join("")}</span>
    <button class="ect-x" data-act="ecr-cancel" title="Zrušiť stopky bez zápisu">×</button></span>`;
  const tip = runs.length ? `Pokusy: ${runs.map(r => `${fmtD(isoOf(r.at))} ${clockTxt(r.s)} ${TASK_MARK[r.r][0]}`).join(", ")}` : "";
  const start = url
    ? `<a class="ect-go" href="${esc(url)}" target="_blank" rel="noopener" data-act="ecr-start" data-k="${k}" title="Otvoriť úlohu a spustiť stopky">Riešim</a>`
    : `<button class="ect-go" data-act="ecr-start" data-k="${k}" title="Spustiť stopky">Riešim</button>`;
  return `<span class="tp-run">${last ? `<span class="ect-last r-${last.r}${last.s > EC_TASK_MIN * 60 ? " slow" : ""}" title="${esc(tip)}">${clockTxt(last.s)} ${TASK_MARK[last.r][0]}${runs.length > 1 ? `<sup>${runs.length}×</sup>` : ""}<button data-act="ecr-del" data-k="${k}" data-at="${last.at}" title="Zmazať tento pokus">×</button></span>` : ""}${start}</span>`;
}

action("ecr-start", el => {
  const was = ecTimer && ecTimer.k !== el.dataset.k ? ecTimer.k : null;
  ecTimer = {k:el.dataset.k, t:ui.route.id || "", at0:Date.now()};
  ecTimerSave();
  setTimeout(drawTPast);   /* after the click: a link taken out of the page would not open */
  if(was) toast(`Stopky pri úlohe ${was.replace("/", " · ")} som zrušil, bežia pri tejto.`);
});
action("ecr-cancel", () => { ecTimer = null; ecTimerSave(); drawTPast(); });
action("ecr-stop", el => {
  if(!ecTimer) return;
  const k = ecTimer.k, x = {s:Math.max(1, Math.round((Date.now() - ecTimer.at0) / 1000)), r:el.dataset.r, at:Date.now(), t:BY_ID[ecTimer.t] ? ecTimer.t : ""};
  addEcRun(k, x);
  ecTimer = null; ecTimerSave();
  saveSoon(); drawTPast(); refreshEcViews();
  toast(`Úloha ${k.replace("/", " · ")}: ${clockTxt(x.s)} ${TASK_MARK[x.r][0]}${x.s > EC_TASK_MIN * 60 ? `, nad ${EC_TASK_MIN} min` : ""}`, () => {
    removeEcRun(k, x.at); delete state.del[`ecr:${k}@${x.at}`]; saveSoon(); drawTPast(); refreshEcViews();
  });
});
action("ecr-del", el => {
  const k = el.dataset.k, x = removeEcRun(k, +el.dataset.at);
  if(!x) return;
  saveSoon(); drawTPast(); refreshEcViews();
  toast(`Pokus ${clockTxt(x.s)} ${TASK_MARK[x.r][0]} je zmazaný.`, () => { addEcRun(k, x); saveSoon(); drawTPast(); refreshEcViews(); });
});
/* other places that show the stats, if on screen */
function refreshEcViews(){ if($("#testsCard")) renderTestsCard(); }
