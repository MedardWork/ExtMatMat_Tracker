/* ============================================================
   TRANSFER — the same progress on this computer and on the phone, through one QR code
   computer: state → JSON → gzip → AES-256-GCM with a key made for this one transfer → relay (relay/worker.mjs) → an id
   QR:       <PHONE_APP>#/prijat/<id>/<key>   what stands after # is never sent to a server, so the relay never sees the key
   phone:    #/prijat (VIEWS.prijat, from the link or the app's own scanner) fetches by id (the relay deletes it then), unlocks,
             shows both versions with their last change and asks which to use: both combined, the computer's, the phone's
   back:     the choice (and the progress, unless it is the computer's own) goes back locked with the same key; the computer,
             asking for it meanwhile, applies it, says what changed and confirms; the phone waits for that and says so too
   Packed: one byte PACK_V, 12 bytes of nonce, the encrypted gzip.
   ============================================================ */
const PACK_V = 2;
const UNPACKED_MAX = 40e6;   /* characters: a small file can unpack into an endless one */

const b64u = u => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

/* dir: "phone" | "back" | "ack", sealed into the pack, so that a relay can't hand a pack back to the side it came from */
const packTag = dir => ({additionalData:new TextEncoder().encode(dir)});
async function packState(s, dir, k){
  const gz = new Uint8Array(await new Response(new Blob([JSON.stringify(s)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  const raw = k ? unb64u(k) : crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv, ...packTag(dir)}, key, gz));
  const data = new Uint8Array(13 + ct.length);
  data[0] = PACK_V; data.set(iv, 1); data.set(ct, 13);
  return {data, key:b64u(raw)};
}
/* throws when the key does not fit or a single bit was changed on the way */
async function unpackState(data, key, dir){
  if(data[0] !== PACK_V) throw new Error("unknown pack");
  const k = await crypto.subtle.importKey("raw", unb64u(key), "AES-GCM", false, ["decrypt"]);
  const gz = await crypto.subtle.decrypt({name:"AES-GCM", iv:data.subarray(1, 13), ...packTag(dir)}, k, data.subarray(13));
  const r = new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TextDecoderStream()).getReader();
  let txt = "";
  for(;;){
    const {done, value} = await r.read();
    if(done) return JSON.parse(txt);
    txt += value;
    if(txt.length > UNPACKED_MAX){ r.cancel(); throw new Error("too large"); }
  }
}

/* what a copy of the progress holds, for the preview */
function stateSummary(s){
  const count = o => Object.values(o).reduce((a, l) => a + l.length, 0);
  const all = [...Object.values(s.upd), ...Object.values(s.slvAt), ...s.log.map(e => e.u), ...Object.values(s.ex).map(x => x.u), ...Object.values(s.ecRuns).flat().map(x => x.at),
    ...Object.values(s.tests).flat().map(x => x.u), ...Object.values(s.notes).flat().map(x => x.u), ...Object.values(s.plan.tests).map(x => x.at), s.plan.at];
  return {rated:Object.keys(s.slv).length, notes:count(s.notes), tests:count(s.tests), ex:Object.keys(s.ex).length, log:s.log.length, plan:!!s.plan.def, last:all.reduce((a, b) => Math.max(a, +b || 0), 0)};
}
/* two copies that went their own ways (an import on either side made their epochs differ): the newer version of each piece */
const combineStates = (a, b) => mergeStates({...a, epoch:1}, {...b, epoch:1});
/* nothing worth carrying over */
const emptyCopy = s => { const x = stateSummary(s); return !(x.rated || x.notes || x.tests || x.ex || x.log || x.plan || Object.keys(s.ecRuns).length); };
/* what differs from a to b, in words: ["Poznámky: 2 nové, 1 zmenená", …]; empty = the same progress */
function stateChanges(a, b){
  const byId = o => Object.fromEntries(Object.values(o).flat().map(x => [x.id, x]));
  const line = (name, x, y, m) => {
    const n = [0, 0, 0];
    for(const k of new Set([...Object.keys(x), ...Object.keys(y)])) if(!(k in x)) n[0]++; else if(!(k in y)) n[2]++; else if(JSON.stringify(x[k]) !== JSON.stringify(y[k])) n[1]++;
    const w = m ? [["nový", "nové", "nových"], ["zmenený", "zmenené", "zmenených"], ["zmazaný", "zmazané", "zmazaných"]] : [["nová", "nové", "nových"], ["zmenená", "zmenené", "zmenených"], ["zmazaná", "zmazané", "zmazaných"]];
    const t = n.map((c, i) => c ? `${c} ${plural(c, ...w[i])}` : "").filter(Boolean).join(", ");
    return t ? `${name}: ${t}` : "";
  };
  return [line("Úrovne podtém", a.slv, b.slv), line("Poznámky", byId(a.notes), byId(b.notes)), line("Testy", byId(a.tests), byId(b.tests), 1), line("Príklady", a.ex, b.ex, 1),
    line("Úlohy na čas", a.ecRuns, b.ecRuns), line("Denník", byId([a.log]), byId([b.log]), 1),
    line("Body z testov v pláne", a.plan.tests, b.plan.tests, 1), JSON.stringify(a.plan.def) !== JSON.stringify(b.plan.def) ? "Plán: iná verzia" : ""].filter(Boolean);
}

/* ---------- shared by both sides ---------- */
const HOW = {both:"spojené obe verzie", mac:"verzia z počítača", phone:"verzia z telefónu"};
const SYNC_KEY = "maturita-sync";   /* this device's last transfer that the other side confirmed: {at, how} */
function syncDone(how){ try{ localStorage.setItem(SYNC_KEY, JSON.stringify({at:Date.now(), how})); }catch(e){} }
function syncNote(){
  let x = null;
  try{ x = JSON.parse(localStorage.getItem(SYNC_KEY)); }catch(e){}
  return x && x.at && HOW[x.how] ? `<p class="muted">Naposledy zosúladené ${fmtStamp(x.at)} (${HOW[x.how]}).</p>` : "";
}
const syncLine = (kind, head, text) => `<div class="sync-line ${kind}"><i aria-hidden="true">${{ok:"✓", wait:"…", bad:"!"}[kind]}</i><div><b>${head}</b>${text ? `<span>${text}</span>` : ""}</div></div>`;
const changesHtml = ch => ch.length ? `<p class="sync-ch"><b>Čo sa tu zmenilo</b></p><ul class="sync-ch">${ch.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">Tu sa nič nezmenilo, táto verzia už bola aktuálna.</p>`;
const lastTxt = s => { const t = stateSummary(s).last; return t ? fmtStamp(t) : "zatiaľ prázdna"; };

/* a message to the other side, locked with the key of this transfer. A place on the relay is read by one side only:
   back = <id>/back (phone → computer), ack = an id worked out from the key (computer → phone) */
async function ackId(key){
  return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ack" + key))).subarray(0, 16));
}
async function sendMsg(id, key, dir, msg){
  const {data} = await packState(msg, dir, key);
  const r = await fetch(`${RELAY_URL}/${id}/back`, {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:data});
  if(!r.ok) throw new Error(r.status);
}
let syncPoll = 5000;   /* ms; the check makes it shorter */
/* asks until the message is there, alive() says no or the time is over; null = nothing came. Throws when it can't be unlocked */
async function waitMsg(id, key, dir, end, alive){
  while(alive() && Date.now() < end){
    let data = null;
    try{
      const r = await fetch(`${RELAY_URL}/${id}/back`, {cache:"no-store"});
      if(r.status === 200) data = new Uint8Array(await r.arrayBuffer());
    }catch(e){}   /* no internet for a moment */
    if(data) return unpackState(data, key, dir);
    await new Promise(ok => setTimeout(ok, syncPoll));
  }
  return null;
}
function replaceState(s){
  state = s;
  newEpoch();   /* replaces what other open tabs hold */
  ui.editing = null;
  save();
  render();
}
const vendorLoading = {};
function loadVendor(src){
  return vendorLoading[src] ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete vendorLoading[src]; s.remove(); no(new Error(src)); };
    document.head.appendChild(s);
  });
}

/* ---------- this computer: Nastavenia → Telefón ---------- */
/* file:// has no address the relay could know it by; crypto.subtle is missing on plain http:// from another computer */
const canSync = () => !!RELAY_URL && location.protocol !== "file:" && !!(window.crypto && crypto.subtle) && typeof CompressionStream === "function";
let sent = null;   /* {phase:"busy"} | {phase:"qr", svg, until} | {phase:"done", how, last, changes, before} | {phase:"bad", msg} */
let sentTimer = null;
let waiting = null;   /* {id, key}: the transfer whose answer from the phone is awaited */

/* a narrow window on a computer looks like a phone, but it is the side that shows the code */
function sendCardHtml(){
  if(!canSync()) return "";
  if(isPhone() && matchMedia("(pointer:coarse)").matches) return `<section class="card" id="sendCard">
    <h2>Počítač</h2>
    <p class="muted">Zosúladí postup v telefóne a v počítači. V počítači otvor Nastavenia → Telefón a naskenuj odtiaľ kód.</p>${syncNote()}
    <div class="tools"><button class="btn" data-act="scan-open">Naskenovať kód</button></div>
  </section>`;
  return `<section class="card" id="sendCard">
    <h2>Telefón</h2>
    ${foldTxt("Zosúladí postup v počítači a v telefóne cez QR kód.", "Po naskenovaní uvidíš v telefóne obe verzie s dátumom poslednej zmeny a vyberieš, ktorá sa použije. Postup sa zamkne jednorazovým kľúčom, ktorý je len v QR kóde. Cez internet ide iba zamknutá kópia; zmaže sa po prvom načítaní, najneskôr po 10 minútach. Ďalšie zmeny sa samy neprenášajú, nabudúce naskenuj nový kód.", "muted")}
    <div id="sendBox">${sendBoxHtml()}</div>
  </section>`;
}
function sendBoxHtml(){
  const p = sent && sent.phase;
  if(p === "done") return `${syncLine("ok", "Hotovo, počítač a telefón majú rovnaký postup", `Použité: ${HOW[sent.how]}. Posledná zmena v nej: ${sent.last}.`)}
    ${changesHtml(sent.changes)}
    <div class="tools"><button class="btn" data-act="send-hide">Zavrieť</button>${sent.changes.length ? `<button class="btn ghost" data-act="send-undo">Vrátiť, čo tu bolo</button>` : ""}</div>`;
  if(p === "qr") return `<div class="send-qr">${sent.svg}
    <div><p><b>Naskenuj kód telefónom</b> a vyber v ňom, ktorá verzia sa použije.</p>
      <p class="muted">Najľahšie v appke v telefóne: ☰ → Zosúladiť s počítačom. Ide to aj fotoaparátom.</p>
      <p class="muted">Čakám na telefón. Nechaj appku otvorenú, výsledok sa ukáže tu (niekedy až o minútu). Kód platí do ${fmtStamp(sent.until).replace(/^.* o /, "")} a dá sa použiť raz.</p>
      <div class="tools"><button class="btn ghost" data-act="send-phone">Nový kód</button><button class="btn ghost" data-act="send-hide">Zrušiť</button></div></div></div>`;
  return `${p === "bad" ? `<p class="warn">${esc(sent.msg)}</p>` : syncNote()}
    <button class="btn" data-act="send-phone"${p === "busy" ? " disabled>Pripravujem kód…" : ">Zosúladiť s telefónom"}</button>`;
}
function sendShow(s){
  sent = s;
  clearTimeout(sentTimer);
  if(s && s.phase === "qr") sentTimer = setTimeout(() => sendShow({phase:"bad", msg:"Platnosť kódu vypršala. Ak si ho nestihol načítať, vytvor nový."}), s.until - Date.now());
  const box = $("#sendBox");
  if(box) box.innerHTML = sendBoxHtml();
}
/* black on white in the dark theme too, with the quiet edge of 4 cells that scanners need */
function qrSvg(text){
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR kód s odkazom pre telefón" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
const RELAY_SAYS = {413:"Postup je na tento prenos priveľký. Použi Stiahnuť ako súbor.", 429:"Priveľa pokusov naraz. Skús to o minútu.", 503:"Prenos je dnes vyčerpaný alebo nedostupný. Skús to neskôr alebo použi Stiahnuť ako súbor."};
action("send-phone", async () => {
  if(sent && sent.phase === "busy") return;
  waiting = null;
  sendShow({phase:"busy"});
  let msg = "Kód sa nepodarilo vytvoriť. Skontroluj internet a skús to znova.", w = null;
  try{
    await loadVendor("vendor/qrcode/qrcode.js");
    const {data, key} = await packState(state, "phone");
    const r = await fetch(RELAY_URL + "/", {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:data});
    if(!r.ok){ msg = RELAY_SAYS[r.status] || msg; throw new Error(r.status); }
    const {id, ttl} = await r.json();
    sendShow({phase:"qr", svg:qrSvg(`${PHONE_APP}#/prijat/${id}/${key}`), until:Date.now() + ttl * 1000});
    w = waiting = {id, key, end:Date.now() + (ttl + 300) * 1000};   /* a code scanned at the last moment still gets its answer */
  }catch(e){ console.warn("transfer:", e.message); sendShow({phase:"bad", msg}); return; }
  let m = null;
  try{
    m = await waitMsg(w.id, w.key, "back", w.end, () => waiting === w);
    if(waiting !== w) return;
    if(m && !(HOW[m.how] && (m.how === "mac" || isBackup(m.state)))) throw new Error("unknown answer");
  }catch(e){ if(waiting === w){ waiting = null; sendShow({phase:"bad", msg:"Odpoveď z telefónu sa nedala prečítať, v počítači sa nič nezmenilo. Skús to s novým kódom."}); } return; }
  waiting = null;
  if(m) sendApply(m, w);
});
/* the person chose on the phone, with both versions in front of them, so it is done at once and can be taken back here */
function sendApply(m, w){
  const before = JSON.stringify(state);
  if(m.how === "both") replaceState(combineStates(state, migrate(m.state)));   /* with what is here now: it may have changed meanwhile */
  else if(m.how === "phone") replaceState(migrate(m.state));
  syncDone(m.how);
  sendShow({phase:"done", how:m.how, last:lastTxt(state), changes:stateChanges(migrate(JSON.parse(before)), state), before});
  if(ui.route.view === "nastavenia") $("#sendCard").scrollIntoView({block:"nearest"});
  else toast(`Hotovo, zosúladené s telefónom (${HOW[m.how]}).`);
  ackId(w.key).then(id => sendMsg(id, w.key, "ack", {ok:true})).catch(() => {});   /* the phone then says it had no answer */
}
action("send-undo", () => {
  if(!sent || !sent.before || !confirm("Vrátiť v počítači stav spred prenosu? Čo si tu odvtedy zmenil, sa stratí. Telefón zostane, ako je.")) return;
  const s = migrate(JSON.parse(sent.before));
  sendShow(null);
  replaceState(s);
  toast("Vrátené, ako to bolo.");
});
action("send-hide", () => { waiting = null; sendShow(null); });

/* ---------- the phone: #/prijat ---------- */
let recv = null;   /* {phase:"load" | "ready" | "done" | "bad", id, key, got, msg, again; done: how, before, changes, pc:"wait" | "ok" | "late" | "bad"} */

const LINK_RE = /#\/prijat\/([\w-]{22})\/([\w-]{43})$/;
/* called by parseRoute: takes the id and key out of the address, so they stay neither in the history nor in the "back" arrows */
function recvTake(id, key){
  if(!id) return;
  recv = LINK_RE.test(`#/prijat/${id}/${key}`) ? {phase:"load", id, key} : {phase:"bad", msg:"Odkaz nie je celý. Naskenuj kód ešte raz."};
  history.replaceState(history.state, "", "#/prijat");
}
const recvDraw = me => { if(recv === me && ui.route.view === "prijat") render(); };
async function recvLoad(){
  const me = recv, bad = (msg, again) => Object.assign(me, {phase:"bad", msg, again:!!again});
  me.busy = true;
  try{
    if(!RELAY_URL) throw new Error("no relay");
    const r = await fetch(`${RELAY_URL}/${me.id}`, {cache:"no-store"});
    if(r.status === 404) bad("Tento kód už bol použitý alebo vypršal. V počítači vytvor nový.");
    else if(!r.ok) bad(RELAY_SAYS[r.status] || "Postup sa nepodarilo stiahnuť. Skús to znova.", true);
    else {
      const data = new Uint8Array(await r.arrayBuffer());
      try{
        const got = await unpackState(data, me.key, "phone");
        if(!isBackup(got)) throw new Error("unknown pack");
        me.got = migrate(got); me.phase = "ready";
      }catch(e){ bad(e.message === "unknown pack" ? "Počítač a telefón majú rôzne verzie appky. Obnov túto stránku, v počítači aktualizuj appku a vytvor nový kód." : "Prenesený postup sa nedal odomknúť. V počítači vytvor nový kód."); }
    }
  }catch(e){ bad("Nepodarilo sa spojiť. Skontroluj internet a skús to znova.", true); }
  me.busy = false;
  recvDraw(me);
}

/* both versions side by side and the question which one to use */
function recvChoice(){
  const a = stateSummary(recv.got), b = stateSummary(state), noPc = emptyCopy(recv.got), noPhone = emptyCopy(state);
  const when = (x, y) => x.last ? `${fmtStamp(x.last)}${x.last > y.last ? ` <em>novšia</em>` : ""}` : "prázdny";
  const rows = [["Úrovne podtém", "rated"], ["Poznámky", "notes"], ["Testy", "tests"], ["Príklady", "ex"], ["Denník", "log"]].map(([n, k]) => [n, a[k], b[k]]);
  rows.push(["Plán", a.plan ? "áno" : "nie", b.plan ? "áno" : "nie"]);
  const opt = (how, head, text, cls = "") => `<button class="sync-opt ${cls}" data-act="recv-use" data-how="${how}"><b>${head}</b><span>${text}</span></button>`;
  return `<table class="recv-tab"><thead><tr><th></th><th>Počítač</th><th>Telefón</th></tr></thead>
    <tbody><tr class="when"><th>Posledná zmena</th><td>${when(a, b)}</td><td>${when(b, a)}</td></tr>
    ${rows.map(([n, x, y]) => `<tr><th>${n}</th><td>${x}</td><td>${y}</td></tr>`).join("")}</tbody></table>
    ${noPc && noPhone ? `<p>V počítači ani v telefóne zatiaľ nie je žiadny postup, niet čo preniesť.</p>` : `<h2>Ktorú verziu chceš použiť?</h2>
    <div class="sync-opts">
      ${noPc || noPhone ? "" : opt("both", "Spojiť obe", "Z každej úrovne, poznámky aj testu zostane novšia verzia. Nič sa nestratí.", "main")}
      ${noPc ? "" : opt("mac", "Z počítača", noPhone ? "Telefón je zatiaľ prázdny, postup sa doň skopíruje." : "Skopíruje sa do telefónu. Čo je len v telefóne, sa stratí.", noPhone ? "main" : "")}
      ${noPhone ? "" : opt("phone", "Z telefónu", noPc ? "Počítač je zatiaľ prázdny, postup sa doň skopíruje." : "Skopíruje sa do počítača. Čo je len v počítači, sa stratí.", noPc ? "main" : "")}
    </div>`}
    <div class="tools"><a class="btn ghost" href="#/" data-act="recv-drop">Zrušiť</a></div>`;
}
function recvResult(){
  const r = recv;
  return `${syncLine("ok", "Telefón je hotový", `Použité: ${HOW[r.how]}. Posledná zmena v nej: ${lastTxt(state)}.`)}
    ${{wait:syncLine("wait", "Čakám na počítač", "Nechaj v ňom appku otvorenú. Niekedy to trvá až minútu."),
      ok:syncLine("ok", "Počítač je hotový", "Obe zariadenia majú rovnaký postup."),
      late:syncLine("bad", "Počítač sa zatiaľ neozval", "Pozri sa v ňom do Nastavenia → Telefón. Ak tam nie je „Hotovo“, vytvor nový kód."),
      bad:syncLine("bad", "Do počítača sa to nepodarilo poslať", "Skontroluj internet a skús to znova.")}[r.pc]}
    ${changesHtml(r.changes)}
    <div class="tools"><a class="btn" href="#/">Na úvod</a>${r.pc === "bad" ? `<button class="btn ghost" data-act="back-again">Poslať znova</button>` : ""}${r.changes.length ? `<button class="btn ghost" data-act="recv-undo">Vrátiť, čo tu bolo</button>` : ""}</div>`;
}
VIEWS.prijat = {
  title: () => "Počítač a telefón",
  render(host){
    if(recv && recv.phase === "load" && !recv.busy) recvLoad();
    const ph = recv && recv.phase;
    if(!ph && scan && scan.video && scan.video.isConnected) return;   /* a redraw must not cut the camera off */
    host.innerHTML = `<div class="page info"><header class="page-head"><h1>Počítač a telefón</h1></header>
      <section class="card" id="recvCard" aria-live="polite">${
      ph === "load" ? `<p>Sťahujem a odomykám postup z počítača…</p>`
      : ph === "bad" ? `<p class="warn">${esc(recv.msg)}</p>
        <div class="tools">${recv.again ? `<button class="btn" data-act="recv-again">Skúsiť znova</button>` : `<button class="btn" data-act="scan-open">Naskenovať kód</button>`}<a class="btn ghost" href="#/">Na úvod</a></div>`
      : ph === "ready" ? recvChoice()
      : ph === "done" ? recvResult()
      : `<p>V počítači otvor <b>Nastavenia → Telefón</b> a klikni na <b>Zosúladiť s telefónom</b>. Potom naskenuj kód.</p>
        ${scanMsg ? `<p class="warn">${esc(scanMsg)}</p>` : ""}
        ${scanWant ? `<div class="scan"><video playsinline muted></video></div><p class="muted" id="scanNote">Namier fotoaparát na kód v počítači.</p>` : ""}
        <div class="tools">${scanWant ? `<a class="btn ghost" href="#/">Zrušiť</a>` : `<button class="btn" data-act="scan-open">Naskenovať kód</button>`}</div>`}</section></div>`;
    if(!ph && scanWant) scanRun($(".scan video", host));
  }
};
/* tells the computer what was chosen, then waits for its "done" */
async function backSend(){
  const me = recv;
  me.pc = "wait";
  recvDraw(me);
  try{ await sendMsg(me.id, me.key, "back", me.how === "mac" ? {how:"mac"} : {how:me.how, state:me.out}); }
  catch(e){ me.pc = "bad"; recvDraw(me); return; }
  const ok = await ackId(me.key).then(id => waitMsg(id, me.key, "ack", Date.now() + 150000, () => recv === me)).catch(() => null);
  me.pc = ok ? "ok" : "late";
  if(ok){ syncDone(me.how); if(recv === me && ui.route.view !== "prijat") toast("Hotovo, aj počítač má rovnaký postup."); }
  recvDraw(me);
}
action("back-again", () => { if(recv && recv.pc === "bad") backSend(); });
action("recv-again", () => { recv.phase = "load"; render(); });
action("recv-drop", () => { recv = null; });
action("recv-use", el => {
  if(!recv || recv.phase !== "ready") return;
  const {id, key, got} = recv, how = el.dataset.how, before = JSON.stringify(state);
  const out = how === "both" ? combineStates(state, got) : how === "mac" ? got : state;
  recv = {phase:"done", id, key, how, before, pc:"wait", out, changes:stateChanges(migrate(JSON.parse(before)), out)};
  if(how !== "phone") replaceState(out);
  window.scrollTo(0, 0);
  backSend();
});
action("recv-undo", () => {
  if(!recv || !recv.before || !confirm("Vrátiť v telefóne stav spred prenosu? Čo si tu odvtedy zmenil, sa stratí. Počítač zostane, ako je.")) return;
  const s = migrate(JSON.parse(recv.before));
  recv = null;
  replaceState(s);
  toast("Vrátené, ako to bolo.");
  go("#/");
});

/* ---------- the phone's own scanner ----------
   So that the code opens in the installed app and not in a browser tab. Android's Chrome reads codes itself (BarcodeDetector);
   elsewhere jsQR does, loaded only then. The camera runs only while its picture is on the page. */
let scan = null, scanWant = false, scanMsg = "";
action("scan-open", () => { recv = null; scanMsg = ""; scanWant = true; closeSheet(); go("#/prijat"); });
async function qrReader(){
  if(window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats().catch(() => [])).includes("qr_code")){
    const d = new BarcodeDetector({formats:["qr_code"]});
    return async v => ((await d.detect(v))[0] || {}).rawValue;
  }
  await loadVendor("vendor/jsqr/jsQR.js");
  const c = document.createElement("canvas"), g = c.getContext("2d", {willReadFrequently:true});
  return async v => {
    const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    if(!c.width) return "";
    g.drawImage(v, 0, 0, c.width, c.height);
    const x = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts:"dontInvert"});
    return x ? x.data : "";
  };
}
async function scanRun(video){
  scanWant = false;
  const me = scan = {video}, live = () => scan === me && video.isConnected;
  let stream = null, link = null;
  try{
    stream = await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:"environment", width:{ideal:1280}, height:{ideal:1280}}});
    video.srcObject = stream;
    await video.play();
    const read = await qrReader();
    while(live() && !link){
      const txt = await read(video).catch(() => "");
      link = LINK_RE.exec(txt || "");
      if(txt && !link && live()) $("#scanNote").textContent = "Toto nie je kód z tejto appky. Namier na kód v počítači.";
      if(!link) await new Promise(ok => setTimeout(ok, 200));
    }
  }catch(e){
    if(live()) scanMsg = e.name === "NotAllowedError" ? "Appka nemá povolený fotoaparát. Povoľ ho v nastaveniach stránky a skús to znova, alebo kód naskenuj fotoaparátom telefónu." : "Fotoaparát sa nepodarilo spustiť. Naskenuj kód fotoaparátom telefónu.";
  }
  if(stream) stream.getTracks().forEach(t => t.stop());
  if(!live()) return;
  scan = null;
  if(link) recv = {phase:"load", id:link[1], key:link[2]};
  render();
}
