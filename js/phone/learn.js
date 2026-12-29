/* ============================================================
   FULL-SCREEN LEARNING — phones only
   #/uc/<id>[/<sub>]   the topic's theory as cards: one idea with its picture per card, worked examples one by one,
                       after each subtopic "how well do you know it", at the end a summary of the topic
   #/cvic/<id>|mix     a round of up to ten worked examples: of one topic, or mixed from the topics worth reviewing
   Both draw into #view as header + body + footer (the top and bottom bars are hidden, css/phone.css) and show one
   example the same way: the task above, below it a keypad, choices or "show the solution"; the marks are the theory's
   own (state.ex, js/exercise.js), so nothing is counted twice. exExists: lrnExChanged(k) is called after every answer.
   The card last read is kept in navMem.deck; the plain Teória tab (scrolling) shows the same blocks.
   ============================================================ */

/* ---------- theory → cards ---------- */
/* {t:"b", sec, si, first, blocks:[[block, index]]} | {t:"ex", …one worked example} | {t:"rate", sec, si} | {t:"end"} */
function deckCards(id){
  const out = [];
  const secs = theorySections(id);
  const isText = b => typeof b === "string" || b.h || b.tip || b.map;
  const size = b => b.tool ? 3 : b.cards || b.steps ? 2 : typeof b === "string" && b.length > 420 ? 2 : 1;
  secs.forEach((sec, si) => {
    let cur = [], w = 0, seen = false, first = true;
    const flush = () => { if(cur.length){ out.push({t:"b", sec, si, first, blocks:cur}); first = false; } cur = []; w = 0; seen = false; };
    sec.blocks.forEach((b, j) => {
      if(b == null) return;
      if(b.ex != null){ flush(); out.push({t:"ex", sec, si, first, blocks:[[b, j]]}); first = false; return; }
      /* text after a picture starts a new card; so does whatever would make the card much longer than a screen */
      if(cur.length && (isText(b) && seen || w + size(b) > 5 || b.tool && cur.some(c => c[0].tool))) flush();
      cur.push([b, j]);
      w += size(b);
      if(!isText(b) && !b.warn) seen = true;
    });
    flush();
    out.push({t:"rate", sec, si});
  });
  out.push({t:"end"});
  return out;
}

let deck = null;    /* {id, cards, i} of the open theory */
let prac = null;    /* {id, items:[{tid, sec, b, key, k}], i, t0, res:{k: mark}} of the open round */

const lrnFrame = (cls, title, sub, act) => `<div class="lrn ${cls}">
  <header class="lrn-top">
    <button class="lrn-x" data-act="lrn-close" aria-label="Zavrieť">×</button>
    <button class="lrn-title" data-act="${act}"${act ? "" : " disabled"}><b id="lrnT">${title}</b><span id="lrnS">${sub}</span></button>
    <button class="lrn-note" data-act="lrn-note" aria-label="Poznámka">${phIcon("pen")}</button>
  </header>
  <div class="lrn-prog" id="lrnProg"></div>
  <div class="lrn-body" id="lrnBody" tabindex="-1"><p class="th-load">Načítavam…</p></div>
  <footer class="lrn-foot" id="lrnFoot"></footer>
</div>`;

/* back to the page the round or the deck was opened from; opened from a link: the topic */
action("lrn-close", () => {
  const r = ui.route, prev = navStack[navCur - 1];
  if(prev && !/^#\/(uc|cvic)\//.test(prev.hash)) navGo(navCur - 1);
  else go(r.id && r.id !== "mix" ? `#/tema/${r.id}` : "#/");
});
/* another topic in place of this one, without a step in the history */
function lrnReplace(hash){
  history.replaceState(history.state, "", hash);
  ui.route = parseRoute();
  navStack[navCur] = navEntry(ui.route, hash);
  render();
}

/* ============================================================
   THEORY DECK
   ============================================================ */
VIEWS.uc = {
  title: r => shortName(BY_ID[r.id]),
  render(host){
    const {id, sub} = ui.route, x = BY_ID[id];
    if(deck && deck.id !== id) deck = null;
    host.innerHTML = lrnFrame("deck", esc(shortName(x)), "", "deck-toc");
    markRecent(id); saveSoon();
    ui.lastTopic = id;
    navMem.deck.last = id; navSave();
    loadTheory(id).then(ok => {
      if(ui.route.view !== "uc" || ui.route.id !== id) return;
      if(!ok){ $("#lrnBody").innerHTML = `<p class="th-load">Teóriu sa nepodarilo načítať. Skontroluj pripojenie a otvor ju znova.</p>`; return; }
      const cards = deckCards(id), [k0, c0] = String(navMem.deck[id] || "").split(":");
      const start = k => cards.findIndex(c => c.sec && c.sec.k === k);
      let i = -1;
      if(sub && sub !== k0) i = start(sub);
      else if(k0){ i = start(k0); if(i >= 0) i = Math.min(i + (+c0 || 0), cards.length - 1); if(cards[i] && cards[i].sec && cards[i].sec.k !== k0) i = start(k0); }
      deck = {id, cards, i:Math.max(0, i)};
      deckDraw(0);
    });
  },
  refresh(){ if(deck && deck.id === ui.route.id){ const c = deck.cards[deck.i]; if(c.t === "rate" || c.t === "end") deckDraw(0, true); } },
  key(e){
    if(e.key === "ArrowRight") deckGo(1); else if(e.key === "ArrowLeft") deckGo(-1);
    else if(e.key === "Escape") ACTIONS["lrn-close"]();
  }
};

function deckGo(dir){
  if(!deck) return;
  const i = deck.i + dir;
  if(i < 0 || i >= deck.cards.length) return;
  deck.i = i;
  deckDraw(dir);
}
action("deck-next", () => deckGo(1));
action("deck-prev", () => deckGo(-1));

/* one segment per subtopic, filled by the cards read; the levels are the segments' colours once rated */
function deckProg(){
  const {id, cards, i} = deck, secs = theorySections(id);
  $("#lrnProg").innerHTML = secs.map((s, si) => {
    const own = cards.map((c, n) => [c, n]).filter(([c]) => c.si === si), n = own.length;
    const at = own.filter(([, m]) => m <= i).length, v = subLv(id, s.k);
    return `<i style="flex-grow:${n}" class="${v ? "l" + v : ""}"><b style="width:${at / n * 100}%"></b></i>`;
  }).join("");
}

function deckDraw(dir, keep){
  const {id, cards, i} = deck, c = cards[i], total = theorySections(id).length;
  const body = $("#lrnBody"), en = BY_ID[id].t === "c";
  $("#lrnT").textContent = c.sec ? c.sec.n : shortName(BY_ID[id]);
  $("#lrnS").textContent = c.sec ? `${shortName(BY_ID[id])} · ${c.si + 1}/${total} ▾` : "zhrnutie ▾";
  if(c.sec){
    navMem.deck[id] = `${c.sec.k}:${i - cards.findIndex(y => y.sec === c.sec)}`;
    navMem.sub[id] = c.sec.k;
    navSave();
  }
  body.innerHTML = `<div class="lrn-card${dir ? " in" : ""}">${c.t === "rate" ? deckRate(c) : c.t === "end" ? deckEnd()
    : `${c.first ? `<div class="lrn-sec"><span>Podtéma ${c.si + 1} z ${total}</span><h2>${esc(c.sec.n)}</h2></div>` : ""}${c.blocks.map(([b, j]) => theoryBlock(b, `${id}:${c.sec.k}:${j}`)).join("")}`}</div>`;
  if(!keep) body.scrollTop = 0;
  deckProg();
  deckFoot();
}
function deckFoot(){
  const {cards, i} = deck, c = cards[i], next = cards[i + 1], foot = $("#lrnFoot");
  const prev = i ? `<button class="lrn-prev" data-act="deck-prev" aria-label="Predošlá karta">${"‹"}</button>` : "";
  if(c.t === "ex"){
    const b = c.blocks[0][0];
    exFoot(foot, exKey(deck.id, b), b, {prev, next:"deck-next", skip:"Preskočiť", ahead:"Ďalej"});
    return;
  }
  foot.className = "lrn-foot";
  if(c.t === "end"){ foot.innerHTML = `${prev}<button class="btn lrn-go" data-act="lrn-close">Hotovo</button>`; return; }
  const label = c.t === "rate" ? next.t === "end" ? "Zhrnutie témy" : "Ďalšia podtéma" : next.t === "ex" ? "Vyskúšať príklad" : "Ďalej";
  foot.innerHTML = `${prev}<button class="btn lrn-go" data-act="deck-next">${label}</button>`;
}

function deckRate(c){
  const id = deck.id, v = subLv(id, c.sec.k);
  const ex = c.sec.blocks.filter(b => b && b.ex != null).map(b => exKey(id, b)), s = exStats(ex);
  return `<div class="rate">
    <span class="rate-k">Podtéma prejdená</span>
    <h2>Ako rozumieš tejto podtéme?</h2>
    <p class="rate-n">${esc(c.sec.n)}${s.done ? ` · príklady <b class="ex-ok">✓ ${s.ok}</b> <b class="ex-part">½ ${s.part}</b> <b class="ex-bad">✗ ${s.bad}</b>${s.done < s.all ? ` z ${s.all}` : ""}` : ""}</p>
    <div class="rate-l">${LV.slice(1).map(l => `<button class="l${l.k}" data-act="slv" data-id="${id}" data-k="${c.sec.k}" data-v="${l.k}" aria-pressed="${v === l.k}"><i></i><span><b>${l.label}</b>${l.desc}</span></button>`).join("")}</div>
    <div class="rate-a"><button class="linkish" data-act="note-quick" data-id="${id}" data-sub="${c.sec.k}">+ poznámka k podtéme</button><button class="linkish" data-act="deck-sec" data-k="${c.sec.k}">prejsť znova</button></div>
  </div>`;
}
function deckEnd(){
  const id = deck.id, th = THEORY[id], secs = theorySections(id), s = exStats(exList(id)), v = lv(id);
  const seq = PLAN_NONE ? [] : PLAN_ITEMS.filter(x => itemKind(x) === "top" && planStatus(x) !== 2 && planItemIn(x)).map(x => x.id).filter(t => t !== id && hasTheory(t));
  const nx = seq[0], past = ecTasksOf(id).length;
  return `<div class="lrn-end">
    <span class="rate-k">Koniec teórie</span>
    <h2>${esc(shortName(BY_ID[id]))}</h2>
    <div class="end-lv"><span class="lv-pill l${v}">${LV[v].label}</span> porozumenie <b>${Math.round(understanding(id) * 100)} %</b></div>
    <ul class="end-subs">${secs.map(x => `<li><button data-act="deck-sec" data-k="${x.k}"><i class="dot l${subLv(id, x.k)}"></i><span>${esc(x.n)}</span><em>${LV[subLv(id, x.k)].label}</em></button></li>`).join("")}</ul>
    ${th.brief ? `<details class="th-brief"><summary>V skratke (na zopakovanie)</summary><div class="md">${md(th.brief.map(l => "- " + l).join("\n"))}</div></details>` : ""}
    <div class="ph-rows">
      ${s.all ? phRow("check", "Precvičiť príklady", `${s.done} z ${s.all} spravených`, `data-act="lrn-to" data-h="#/cvic/${id}"`) : ""}
      ${past ? phRow("clock", "Úlohy z maturít", `${past} ${skTasks(past)} z minulých testov`, `href="#/tema/${id}/precvic"`) : ""}
      ${nx ? phRow("book", `Ďalej: ${esc(shortName(BY_ID[nx]))}`, "nasledujúca téma v pláne", `data-act="lrn-to" data-h="#/uc/${nx}"`) : ""}
    </div>
  </div>`;
}
action("lrn-to", el => lrnReplace(el.dataset.h));
action("deck-sec", el => {
  closeSheet();
  if(!deck) return;
  const i = deck.cards.findIndex(c => c.sec && c.sec.k === el.dataset.k);
  if(i >= 0){ const d = i - deck.i; deck.i = i; deckDraw(d); }
});
/* contents: the subtopics with their levels; the summary, the Danish terms, the same theory as one page */
action("deck-toc", () => {
  if(!deck) return;
  const id = deck.id, th = THEORY[id], cur = deck.cards[deck.i].sec;
  openSheet(() => `<ul class="end-subs">${theorySections(id).map((x, n) => {
      const s = exStats(x.blocks.filter(b => b && b.ex != null).map(b => exKey(id, b)));
      return `<li${x === cur || cur && x.k === cur.k ? ` class="cur"` : ""}><button data-act="deck-sec" data-k="${x.k}"><i class="dot l${subLv(id, x.k)}"></i><span>${n + 1}. ${esc(x.n)}</span><em>${s.all ? `${s.done}/${s.all} pr.` : ""}</em></button></li>`;
    }).join("")}</ul>
    ${th.brief ? `<details class="th-brief"><summary>V skratke (na zopakovanie)</summary><div class="md">${md(th.brief.map(l => "- " + l).join("\n"))}</div></details>` : ""}
    ${DK_TERMS[id] ? `<details class="th-brief"><summary>Dánske pojmy (${DK_TERMS[id].length})</summary><dl class="th-terms">${DK_TERMS[id].map(x => `<div><dt lang="da">${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl></details>` : ""}
    <div class="lv-acts"><a class="btn ghost" href="#/tema/${id}">Stránka témy</a><a class="btn ghost" href="#/tema/${id}/teoria${cur ? "/" + cur.k : ""}">Čítať ako jednu stránku</a></div>`,
  {title:shortName(BY_ID[id]), cls:"toc"});
});
action("lrn-note", () => {
  if(ui.route.view === "uc" && deck){ const c = deck.cards[deck.i]; openQuickNote(deck.id, c.sec ? c.sec.k : ""); }
  else if(prac && prac.items){ const it = prac.items[Math.min(prac.i, prac.items.length - 1)]; if(it) openQuickNote(it.tid, it.sec.k); }
});

/* ============================================================
   ONE EXAMPLE — the footer: keypad and check, choices' help, or the result with "Ďalej"
   ============================================================ */
const KP = [["7", "8", "9", "/", "bs"], ["4", "5", "6", "√", "("], ["1", "2", "3", "π", ")"], ["0", ",", "−", "^", ";"]];
/* o: {prev: html of the back button, next: action of "Ďalej" and of skipping, skip, ahead: their labels} */
function exFoot(foot, k, b, o){
  const x = exOf(k), u = exUi[k] || {}, exp = exExpect(b), opts = exHasOpts(b), steps = b.steps.length, hints = Math.min(u.hints || 0, steps);
  if(x){
    const mark = ["ok", "part", "bad"].map(r => `<button class="ex-mk ex-${r}${x.r === r ? " on" : ""}" data-act="ex-mark" data-k="${k}" data-r="${r}" aria-pressed="${x.r === r}" aria-label="${EX_WORD[r]}">${EX_MARK[r]}</button>`).join("");
    const auto = exp || opts;
    const t = x.r === "ok" ? "Správne" + (auto ? " na prvý pokus" : "") : x.r === "part" ? auto ? "Správne, s pomocou" : "Čiastočne" : x.r === "bad" ? auto ? "Pozri si riešenie" : "Nesprávne" : "Porovnaj a označ, ako to išlo";
    foot.className = `lrn-foot res r-${x.r || "open"}`;
    foot.innerHTML = `<div class="res-h"><b>${x.r ? EX_MARK[x.r] + " " : ""}${t}</b><span class="ex-mks" role="group" aria-label="Ako sa darilo">${mark}</span></div>
      ${o.prev || ""}<button class="btn lrn-go" data-act="${o.next}">${o.ahead}</button>`;
    return;
  }
  const help = `<div class="lrn-help">
    ${hints < steps ? `<button data-act="ex-hint" data-k="${k}">Nápoveda ${hints + 1}/${steps}</button>` : ""}
    ${exp || opts ? `<button data-act="ex-give" data-k="${k}">Neviem</button>` : ""}
    <button data-act="${o.next}">${o.skip}</button></div>`;
  foot.className = `lrn-foot${exp ? " keys" : ""}`;
  foot.innerHTML = help + (opts ? (o.prev ? `<div class="lrn-one">${o.prev}<span>Vyber jednu z možností</span></div>` : "")
    : exp ? `<div class="kp" aria-label="Klávesnica">${KP.flat().map(c => c === "bs"
        ? `<button class="fn" data-act="kp" data-c="bs" data-k="${k}" aria-label="Zmazať">⌫</button>`
        : `<button class="${/\d|,/.test(c) ? "" : "fn"}${c === ";" && exp.v.length > 1 ? " hot" : ""}" data-act="kp" data-c="${c}" data-k="${k}"${c === ";" ? ` aria-label="bodkočiarka: medzi viacerými výsledkami"` : ""}>${c}</button>`).join("")}</div>
        ${o.prev || ""}<button class="btn lrn-go" data-act="ex-check" data-k="${k}">Skontrolovať</button>`
      : `${o.prev || ""}<button class="btn lrn-go" data-act="ex-check" data-k="${k}">Ukázať riešenie</button>`);
  /* the keypad types into the answer, so the phone's own keyboard stays away */
  const inp = $("#lrnBody .ex-in");
  if(inp && exp){ inp.setAttribute("inputmode", "none"); inp.placeholder = exp.v.length > 1 ? `${exp.v.length} hodnoty oddelené bodkočiarkou` : "napíš výsledok"; }
}
action("kp", el => {
  const inp = $("#lrnBody .ex-in"), c = el.dataset.c, k = el.dataset.k;
  if(!inp) return;
  const on = document.activeElement === inp, a = on ? inp.selectionStart : inp.value.length, z = on ? inp.selectionEnd : a;
  if(c === "bs"){ if(z > a || a > 0) inp.setRangeText("", z > a ? a : a - 1, z, "end"); }
  else inp.setRangeText(c === ";" ? "; " : c, a, z, "end");
  (exUi[k] ||= {}).draft = inp.value;
  inp.scrollLeft = inp.scrollWidth;
});
document.addEventListener("mousedown", e => { if(e.target.closest && e.target.closest(".kp button")) e.preventDefault(); });   /* the caret stays in the answer */

/* called by js/exercise.js after an example changed on screen */
function lrnExChanged(k){
  const v = ui.route.view;
  if(v !== "uc" && v !== "cvic") return;
  if(v === "uc" && deck) deckFoot();
  if(v === "cvic" && prac && prac.items){ const x = exOf(k); if(x) prac.res[k] = x.r; else delete prac.res[k]; pracProg(); pracFoot(); }
  /* the answer brings the steps and the result: show where they start; a hint or a wrong try: show the message */
  const el = exEl(k);
  if(el) requestAnimationFrame(() => {
    const to = exOf(k) ? $(".th-ex-sol", el) : $(".ex-msg", el) || $(".th-ex-steps > li:not([hidden]):nth-last-child(1)", el) || $(".th-ex-ans", el);
    if(to) to.scrollIntoView({block:exOf(k) ? "start" : "nearest", behavior:"smooth"});
  });
}

/* ============================================================
   PRACTICE ROUND
   ============================================================ */
const PRAC_N = 10;
const exItems = tid => theorySections(tid).flatMap(sec => sec.blocks.map((b, j) => b && b.ex != null ? {tid, sec, b, key:`${tid}:${sec.k}:${j}`, k:exKey(tid, b)} : null).filter(Boolean));
/* new examples first, then those that went badly, then half-right ones; the rest only when nothing else is left */
const exRank = it => { const x = exOf(it.k); return !x || !x.r ? subIn(it.tid, it.sec.k) ? 0 : 1 : x.r === "bad" ? 2 : x.r === "part" ? 3 : 4; };
/* topics for the mixed round: the plan's current one, the review queue, then studied topics that are not "perfektne" */
function mixTopics(){
  const w = phoneNow(), ids = [];
  const add = id => { if(id && BY_ID[id] && hasTheory(id) && !isOff(id) && !ids.includes(id)) ids.push(id); };
  if(w.id && lv(w.id) > 0) add(w.id);
  reviewQueue().forEach(o => add(o.id));
  T.filter(x => x.t === "a" && topicIn(x.id) && lv(x.id) > 0 && lv(x.id) < 4).sort((a, b) => lv(a.id) - lv(b.id)).forEach(x => add(x.id));
  if(!ids.length) add(w.id);
  return ids.slice(0, 5);
}
function pracPick(ids){
  const by = ids.map(id => exItems(id).map((it, n) => ({it, r:exRank(it), n})).sort((a, b) => a.r - b.r || a.n - b.n).map(o => o.it));
  if(ids.length === 1){
    const left = by[0].filter(it => exRank(it) < 4);
    return (left.length ? left : by[0]).slice(0, PRAC_N);
  }
  const out = [];
  for(let r = 0; out.length < PRAC_N && by.some(l => l[r]); r++) for(const l of by) if(l[r] && out.length < PRAC_N) out.push(l[r]);
  return out;
}

VIEWS.cvic = {
  title: () => "Precvičovanie",
  render(host){
    const id = ui.route.id;
    pracStop();
    host.innerHTML = lrnFrame("prac", id === "mix" ? "Miešaná desiatka" : esc(shortName(BY_ID[id])), "", "");
    const ids = id === "mix" ? mixTopics() : [id];
    Promise.all(ids.map(loadTheory)).then(() => {
      if(ui.route.view !== "cvic" || ui.route.id !== id) return;
      pracStart(pracPick(ids.filter(t => THEORY[t])));
    });
  },
  refresh(){ if(prac && prac.i >= prac.items.length) pracDraw(); },
  key(e){ if(e.key === "Escape") ACTIONS["lrn-close"](); }
};
function pracStart(items){
  prac = {id:ui.route.id, items, i:0, t0:Date.now(), res:{}};
  items.forEach(it => { exUi[it.k] = {redo:true}; });
  pracDraw(0);
}
/* examples asked again but not answered show their old marks again */
function pracStop(){
  if(prac) prac.items.forEach(it => { if(exUi[it.k] && exUi[it.k].redo) delete exUi[it.k]; });
  prac = null;
}
window.addEventListener("hashchange", () => { if(prac && ui.route.view !== "cvic") pracStop(); });

function pracProg(){
  $("#lrnProg").innerHTML = prac.items.map((it, n) => `<i class="p-${prac.res[it.k] || (n === prac.i ? "now" : n < prac.i ? "skip" : "")}"></i>`).join("");
}
function pracDraw(dir){
  const {items, i} = prac, body = $("#lrnBody"), it = items[i];
  $("#lrnS").textContent = it ? `príklad ${i + 1} z ${items.length}` : "";
  pracProg();
  if(!it){ body.innerHTML = `<div class="lrn-card in">${pracEnd()}</div>`; body.scrollTop = 0; pracFoot(); return; }
  body.innerHTML = `<div class="lrn-card${dir ? " in" : ""}"><div class="prac-of"><i class="dot l${lv(it.tid)}"></i>${esc(shortName(BY_ID[it.tid]))} · ${esc(it.sec.n)}</div>${theoryBlock(it.b, it.key)}</div>`;
  body.scrollTop = 0;
  pracFoot();
}
function pracFoot(){
  const it = prac.items[prac.i], foot = $("#lrnFoot");
  if(!it){ foot.className = "lrn-foot"; foot.innerHTML = `<button class="btn lrn-go" data-act="lrn-close">Hotovo</button>`; return; }
  exFoot(foot, it.k, it.b, {next:"prac-next", skip:"Preskočiť", ahead:prac.i === prac.items.length - 1 ? "Výsledok" : "Ďalší príklad"});
}
action("prac-next", () => { if(!prac) return; prac.i++; pracDraw(1); });
action("prac-again", () => pracStart(prac.items.filter(it => ["bad", "part"].includes(prac.res[it.k]))));
action("prac-more", () => render());

function pracEnd(){
  const {items, res, t0} = prac, n = {ok:0, part:0, bad:0};
  if(!items.length) return `<div class="lrn-end"><h2>Tu zatiaľ nie sú príklady</h2><p class="rate-n">Vyber si inú tému v zozname.</p></div>`;
  for(const it of items) if(res[it.k]) n[res[it.k]]++;
  const done = n.ok + n.part + n.bad, min = Math.max(1, Math.round((Date.now() - t0) / 60000)), tids = [...new Set(items.map(it => it.tid))];
  return `<div class="lrn-end">
    <span class="rate-k">Hotovo za ${min} min</span>
    <h2>${done ? `${n.ok} z ${items.length} na prvý pokus` : "Nič si neodpovedal"}</h2>
    <div class="prac-bar">${["ok", "part", "bad"].map(r => n[r] ? `<i class="p-${r}" style="flex-grow:${n[r]}">${EX_MARK[r]} ${n[r]}</i>` : "").join("")}${items.length - done ? `<i style="flex-grow:${items.length - done}">– ${items.length - done}</i>` : ""}</div>
    <div class="ph-rows">
      ${n.bad + n.part ? phRow("mix", "Zopakovať, čo nešlo", `${n.bad + n.part} ${plural(n.bad + n.part, "príklad", "príklady", "príkladov")}`, `data-act="prac-again"`) : ""}
      ${phRow("check", "Ďalšie príklady", "nové kolo", `data-act="prac-more"`)}
    </div>
    <h3>${tids.length > 1 ? "Úroveň tém" : "Úroveň podtém"}</h3>
    <ul class="end-subs">${tids.length > 1
      ? tids.map(t => `<li><button data-act="lv-sheet" data-id="${t}"><i class="dot l${lv(t)}"></i><span>${esc(shortName(BY_ID[t]))}</span>${items.filter(it => it.tid === t).map(it => `<b class="ex-${res[it.k] || "no"}">${EX_MARK[res[it.k]] || "–"}</b>`).join("")}<em>${LV[lv(t)].label} ▾</em></button></li>`).join("")
      : [...new Set(items.map(it => it.sec))].map(s => `<li><button data-act="lv-sheet" data-id="${tids[0]}"><i class="dot l${subLv(tids[0], s.k)}"></i><span>${esc(s.n)}</span>${items.filter(it => it.sec === s).map(it => `<b class="ex-${res[it.k] || "no"}">${EX_MARK[res[it.k]] || "–"}</b>`).join("")}<em>${LV[subLv(tids[0], s.k)].label} ▾</em></button></li>`).join("")}</ul>
  </div>`;
}

/* ---------- a sideways swipe turns the card; not from inside a tool, a field or anything that scrolls sideways itself ---------- */
{
  let t0 = null;
  const wide = el => { for(let n = el; n && n.id !== "lrnBody"; n = n.parentElement) if(n.scrollWidth > n.clientWidth + 4 && getComputedStyle(n).overflowX !== "visible") return true; return false; };
  document.addEventListener("touchstart", e => {
    const p = e.touches[0];
    t0 = ui.route.view === "uc" && deck && !sheet && e.touches.length === 1 && p.clientX > 24 && p.clientX < innerWidth - 24
      && e.target.closest("#lrnBody") && !e.target.closest(".tw-board, .tw-ctl, input, textarea, select") && !wide(e.target) ? {x:p.clientX, y:p.clientY, at:Date.now()} : null;
  }, {passive:true});
  document.addEventListener("touchend", e => {
    if(!t0) return;
    const p = e.changedTouches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y, ok = Date.now() - t0.at < 700;
    t0 = null;
    if(ok && Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) / 2) deckGo(dx < 0 ? 1 : -1);
  }, {passive:true});
}
