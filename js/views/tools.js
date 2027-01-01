/* ============================================================
   TOOLS PAGE — #/nastroje (all tools, each with a live miniature) and #/nastroje/<id> (one tool,
   everything unlocked). The same tools appear pre-filled inside theory; "Otvoriť v Nástrojoch"
   there lands here with the example's values carried over. The list is grouped by area; its search looks through the
   prepared examples too and opens the right one (#/nastroje/<id>/<i>).
   ============================================================ */
const tp = {tool:null, hash:null, preset:null, blk:null, from:null};

VIEWS.nastroje = {
  title: r => r.tool ? TOOLS[r.tool].name : "Nástroje",
  render(host){
    if(ui.route.tool) toolVisited(ui.route.tool);
    if(ui.route.tool) drawToolPage(host); else drawToolGrid(host);
  },
  /* saved data changing elsewhere has nothing to redraw here — leave the tool as the reader set it */
  refresh(){},
  key(e){
    if(e.key === "Escape" && ui.route.tool) go(tp.from || "#/nastroje");
  }
};

/* the last few tools opened, newest first */
function toolVisited(id){
  const old = Array.isArray(navMem.tools) ? navMem.tools : [];
  if(old[0] === id) return;
  navMem.tools = [id, ...old.filter(x => x !== id)].slice(0, 5);
  navSave();
}
const toolLink = (id, i) => `#/nastroje/${id}${i == null ? "" : "/" + i}`;
function toolCard(t){
  const key = `thumb:${t.id}`;
  TOOL_BLOCKS[key] = {tool:t.id, cfg:t.thumb || (t.presets && t.presets[0] ? t.presets[0].cfg : {})};
  return `<a class="tool-card" href="${toolLink(t.id)}" data-tool-card="${t.id}">
    <figure class="tw tw-thumb" data-tool="${t.id}" data-tk="${key}"><div class="tw-body"></div></figure>
    <b>${esc(t.name)}</b>
    <span>${esc(t.desc)}</span>
  </a>`;
}

const TOOL_AREAS = ["Základy", "Funkcie", "Planimetria", "Stereometria", "Kombinatorika", "Pravdepodobnosť", "Štatistika", "Matematická analýza"];   /* as in the syllabus */
function drawToolGrid(host){
  tp.hash = null;
  const all = Object.values(TOOLS), areas = [...new Set([...TOOL_AREAS, ...all.map(t => t.area)])].filter(a => all.some(t => t.area === a));
  /* the topic studied now, and the tools used last */
  const now = phoneNow().id, near = BY_ID[now] ? all.filter(t => (t.topics || []).includes(now)) : [];
  const last = (Array.isArray(navMem.tools) ? navMem.tools : []).filter(id => TOOLS[id]);
  const chips = list => list.map(t => `<span class="chip"><a href="${toolLink(t.id)}">${esc(t.name)}</a></span>`).join("");
  host.innerHTML = `<div class="page tools">
    <header class="page-head">
      <h1>Nástroje</h1>
      <p class="sub">Interaktívne pomôcky, s ktorými si môžeš voľne skúšať. Tie isté nájdeš vložené v teórii, tam s hodnotami nastavenými na konkrétny príklad.</p>
    </header>
    <input class="search tool-find" type="search" data-in="tool-find" placeholder="Čo chceš vyskúšať? Napr. ťažnice, zľava, derivácia" aria-label="Hľadať nástroj alebo ukážku" autocomplete="off" spellcheck="false">
    ${near.length ? `<div class="tool-near"><span>K téme ${esc(shortName(BY_ID[now]))}:</span>${chips(near)}</div>` : ""}
    ${last.length ? `<div class="tool-near"><span>Naposledy:</span>${chips(last.map(id => TOOLS[id]))}</div>` : ""}
    <div class="tool-hits" hidden></div>
    ${areas.map(a => { const list = all.filter(t => t.area === a);
      return `<section class="tool-area"><h2>${esc(a)} <small>${list.length}</small></h2><div class="tool-grid">${list.map(toolCard).join("")}</div></section>`; }).join("")}
  </div>`;
}

/* every word must begin a word of the example's name, its tip or its tool; the best place a word was found decides the order */
function toolSearch(q){
  const words = norm(q).split(/[^\p{L}\d]+/u).filter(Boolean), hits = [];
  if(!words.length) return hits;
  const has = (text, w) => (" " + norm(text).replace(/[^\p{L}\d]+/gu, " ")).includes(" " + w);
  Object.values(TOOLS).forEach(t => {
    const topics = (t.topics || []).filter(id => BY_ID[id]).map(id => BY_ID[id].n).join(" ");
    const tool = w => has(t.name, w) ? 3 : has(t.desc + " " + t.area + " " + topics, w) ? 1 : 0;
    const own = words.map(tool);
    if(own.every(Boolean)) hits.push({t, i:null, s:own.reduce((a, b) => a + b, 0) / words.length + .5});
    (t.presets || []).forEach((p, i) => {
      const pre = words.map(w => has(p.name, w) ? 4 : has(p.tip || "", w) ? 2 : 0);
      if(!pre.some(Boolean)) return;
      const sc = words.map((w, k) => Math.max(pre[k], own[k]));
      if(sc.every(Boolean)) hits.push({t, i, s:sc.reduce((a, b) => a + b, 0) / words.length});
    });
  });
  return hits.sort((a, b) => b.s - a.s);
}
onInput("tool-find", el => {
  const q = el.value.trim(), box = $(".tool-hits"), hits = toolSearch(q), cards = new Set(hits.map(h => h.t.id));
  box.hidden = !q;
  box.innerHTML = !q ? "" : hits.length ? hits.slice(0, 12).map(h =>
    `<a class="tool-hit" href="${toolLink(h.t.id, h.i)}"><b>${esc(h.i == null ? h.t.name : h.t.presets[h.i].name)}</b><span>${h.i == null ? esc(h.t.area) : "ukážka · " + esc(h.t.name)}</span></a>`).join("")
    : `<p class="muted">Nič také tu nie je. Skús iné slovo, napríklad názov témy.</p>`;
  $$(".tool-near").forEach(e => { e.hidden = !!q; });
  $$("[data-tool-card]").forEach(c => { c.hidden = !!q && !cards.has(c.dataset.toolCard); });
  $$(".tool-area").forEach(s => { s.hidden = ![...$$("[data-tool-card]", s)].some(c => !c.hidden); });
});

function drawToolPage(host){
  const t = TOOLS[ui.route.tool];
  if(tp.tool !== t.id){ tp.tool = t.id; tp.preset = 0; tp.blk = null; tp.from = null; }
  if(TOOL_HANDOFF && TOOL_HANDOFF.tool === t.id){
    const h = TOOL_HANDOFF;
    tp.blk = {tool:t.id, cfg:h.data ? Object.assign({}, h.cfg, {data:h.data}) : h.cfg, values:h.values};
    tp.preset = null;
    tp.from = h.from;
  }
  TOOL_HANDOFF = null;
  const asked = ui.route.preset;
  if(asked != null && t.presets && t.presets[asked] && tp.hash !== location.hash){ tp.preset = asked; tp.blk = {tool:t.id, cfg:t.presets[asked].cfg}; tp.from = null; }
  tp.hash = location.hash;
  if(!tp.blk) tp.blk = {tool:t.id, cfg:t.presets && t.presets[0] ? t.presets[0].cfg : {}};
  const used = (t.topics || []).filter(id => BY_ID[id] && hasTheory(id));
  host.innerHTML = `<div class="page tools tool-one">
    <div class="t-nav"><a class="t-back" href="${tp.from || "#/nastroje"}">← ${tp.from ? "Späť do teórie" : "Nástroje"}</a></div>
    <header class="page-head">
      <h1>${esc(t.name)}</h1>
      <p class="sub">${esc(t.desc)}</p>
    </header>
    ${t.presets && t.presets.length ? `<div class="chips tool-presets" role="group" aria-label="Pripravené ukážky">${t.presets.map((p, i) =>
      `<button class="chip${tp.preset === i ? " active" : ""}" data-act="tool-preset" data-i="${i}">${esc(p.name)}</button>`).join("")}
      ${tp.preset === null ? `<span class="chip active">z teórie</span>` : ""}</div>` : ""}
    <div id="toolHost"></div>
    <div class="tool-under">
      <button class="btn ghost small" data-act="tool-copy" title="Skopíruje blok, ktorý môžeš vložiť do poznámky">Skopírovať do poznámky</button>
      <span class="muted small">Vlož do ľubovoľnej poznámky a nástroj sa v nej zobrazí s týmito hodnotami.</span>
    </div>
    ${t.help ? `<details class="tool-help"><summary>Ako sa nástroj ovláda</summary><div class="md">${md(t.help)}</div></details>` : ""}
    ${used.length ? `<section class="tool-used"><h2>Použité v teórii</h2><div class="chips">${used.map(id =>
      `<span class="chip"><a href="#/tema/${id}/teoria"><i class="dot l${lv(id)}"></i>${esc(shortName(BY_ID[id]))}</a></span>`).join("")}</div></section>` : ""}
  </div>`;
  placeTool();
  const on = $(".tool-presets .active"), row = on && on.parentNode;
  if(row && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - 14;   /* phones: the row of examples scrolls */
}

function placeTool(){
  const key = `page:${tp.tool}:${uid()}`;
  /* an example may say what to try with it: the line above the tool, as "ask" is in theory */
  const pre = tp.preset != null && TOOLS[tp.tool].presets ? TOOLS[tp.tool].presets[tp.preset] : null;
  $("#toolHost").innerHTML = toolFigure(Object.assign({}, tp.blk, {kind:"skus", ask:pre && pre.tip || null, take:null, hint:null, goal:null}), key, "tw-full");
}

action("tool-preset", el => {
  const t = TOOLS[ui.route.tool], i = Number(el.dataset.i);
  tp.preset = i;
  tp.blk = {tool:t.id, cfg:t.presets[i].cfg};
  $$(".tool-presets .chip").forEach(c => { if(c.dataset.i != null) c.classList.toggle("active", Number(c.dataset.i) === i); else c.remove(); });
  placeTool();
});

/* the current state of the tool on screen as a block a note understands (see toolText in markdown.js) */
action("tool-copy", () => {
  const st = [...toolLive].find(s => s.root.closest("#toolHost"));
  if(!st) return;
  if(!st.tool.toText){ toast("Tento nástroj sa do poznámky zatiaľ vložiť nedá."); return; }
  const text = `:::nastroj ${st.tool.id}\n${st.tool.toText(st)}\n:::`;
  const done = () => toast("Skopírované. Vlož to do poznámky (Ctrl+V).");
  const manual = () => {
    const box = $(".tool-under");
    box.insertAdjacentHTML("afterend", `<textarea class="tool-snippet" rows="6" readonly>${esc(text)}</textarea>`);
    const ta = $(".tool-snippet"); ta.focus(); ta.select();
  };
  try{ navigator.clipboard.writeText(text).then(done, manual); }catch(e){ manual(); }
});
