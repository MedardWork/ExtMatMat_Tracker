/* ============================================================
   TRANSFER — progress from this computer to the phone and back, through one QR code
   here:   state → JSON → gzip → AES-256-GCM with a key made for this one transfer → relay (relay/worker.mjs) → an id
   QR:     <PHONE_APP>#/prijat/<id>/<key>   what stands after # is never sent to a server, so the relay never sees the key
   phone:  #/prijat/… (VIEWS.prijat) fetches by id (the relay deletes it then), unlocks, shows a preview;
           nothing changes before a button is pressed, and the change can be taken back
   back:   "Spojiť" on the phone also sends the combined progress back, locked with the same key; the computer asks the
           relay for it while the code is valid and a little longer, and shows a preview too
   Packed: one byte PACK_V, 12 bytes of nonce, the encrypted gzip.
   ============================================================ */
const PACK_V = 1;
const UNPACKED_MAX = 40e6;   /* characters: a small file can unpack into an endless one */

const b64u = u => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

/* dir: "phone" | "back", sealed into the pack, so that a relay can't hand a pack back to the side it came from */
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

/* ---------- this computer: "Poslať do telefónu" in Nastavenia ---------- */
/* file:// has no address the relay could know it by; crypto.subtle is missing on plain http:// from another computer */
const canSend = () => !!RELAY_URL && location.protocol !== "file:" && !isPhone() && !!(window.crypto && crypto.subtle) && typeof CompressionStream === "function";
let sent = null;   /* {phase:"busy"} | {phase:"qr", svg, until} | {phase:"back", got} | {phase:"bad", msg} */
let sentTimer = null;
let waiting = null;   /* {id, key, end}: the transfer whose way back is awaited */

function sendCardHtml(){
  return canSend() ? `<section class="card" id="sendCard">
    <h2>Telefón</h2>
    ${foldTxt("Zosúladí postup v počítači a v telefóne cez QR kód.", "Telefón spojí oba postupy a výsledok pošle späť sem. Postup sa zamkne jednorazovým kľúčom, ktorý je len v QR kóde. Cez internet ide iba zamknutá kópia; zmaže sa po prvom načítaní, najneskôr po 10 minútach. Všade najprv uvidíš, čo sa načíta. Ďalšie zmeny sa samy neprenášajú, nabudúce naskenuj nový kód.", "muted")}
    <div id="sendBox">${sendBoxHtml()}</div>
  </section>` : "";
}
function sendBoxHtml(){
  if(sent && sent.phase === "back") return `<p><b>Telefón poslal späť spojený postup.</b> Z každej úrovne, poznámky aj testu je v ňom novšia verzia.</p>
    ${copiesTable(sent.got, "Spojený")}
    <div class="tools"><button class="btn" data-act="back-use">Načítať</button><button class="btn ghost" data-act="send-hide">Zahodiť</button></div>`;
  if(sent && sent.phase === "qr") return `<div class="send-qr">${sent.svg}
    <div><p><b>Naskenuj kód fotoaparátom telefónu</b> a otvor odkaz, ktorý sa ukáže.</p>
      <p class="muted">Ak v telefóne vyberieš Spojiť, spojený postup príde aj sem, niekedy až o minútu. Nechaj appku otvorenú.</p>
      <p class="muted">Platí do ${fmtStamp(sent.until).replace(/^.* o /, "")} a dá sa použiť raz.</p>
      <div class="tools"><button class="btn ghost" data-act="send-phone">Nový kód</button><button class="btn ghost" data-act="send-hide">Skryť</button></div></div></div>`;
  return `${sent && sent.phase === "bad" ? `<p class="warn">${esc(sent.msg)}</p>` : ""}
    <button class="btn" data-act="send-phone"${sent && sent.phase === "busy" ? " disabled>Pripravujem kód…" : ">Poslať do telefónu"}</button>`;
}
function sendShow(s){
  sent = s;
  clearTimeout(sentTimer);
  if(s && s.phase === "qr") sentTimer = setTimeout(() => sendShow({phase:"bad", msg:"Platnosť kódu vypršala. Ak si ho nestihol načítať, vytvor nový."}), s.until - Date.now());
  const box = $("#sendBox");
  if(box) box.innerHTML = sendBoxHtml();
}
/* what the phone sent back: asked for every 5 s, 5 minutes past the end of the code (it may have been scanned at the last moment) */
async function backPoll(){
  const w = waiting;
  if(!w) return;
  if(Date.now() > w.end){ waiting = null; return; }
  try{
    const r = await fetch(`${RELAY_URL}/${w.id}/back`, {cache:"no-store"});
    if(r.status === 200 && waiting === w){
      waiting = null;
      const got = await unpackState(new Uint8Array(await r.arrayBuffer()), w.key, "back");
      if(!isBackup(got)) throw new Error("no backup");
      sendShow({phase:"back", got:migrate(got)});
      if(ui.route.view !== "nastavenia") toast("Telefón poslal spojený postup. Načítaš ho v Nastaveniach.");
      return;
    }
  }catch(e){ if(waiting !== w){ sendShow({phase:"bad", msg:"Postup z telefónu sa nedal odomknúť. Skús to s novým kódom."}); return; } }
  if(waiting === w) setTimeout(backPoll, 5000);
}
/* combined once more with what is here now, which may have changed while the phone was busy */
action("back-use", () => {
  if(!sent || sent.phase !== "back") return;
  const before = JSON.stringify(state), got = sent.got;
  sendShow(null);
  replaceState(combineStates(state, got));
  toast("Počítač aj telefón majú rovnaký postup.", () => replaceState(migrate(JSON.parse(before))));
});
let qrLoading = null;
function loadQr(){
  return qrLoading ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "vendor/qrcode/qrcode.js";
    s.onload = ok;
    s.onerror = () => { qrLoading = null; s.remove(); no(new Error("no qrcode.js")); };
    document.head.appendChild(s);
  });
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
  let msg = "Kód sa nepodarilo vytvoriť. Skontroluj internet a skús to znova.";
  try{
    await loadQr();
    const {data, key} = await packState(state, "phone");
    const r = await fetch(RELAY_URL + "/", {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:data});
    if(!r.ok){ msg = RELAY_SAYS[r.status] || msg; throw new Error(r.status); }
    const {id, ttl} = await r.json();
    sendShow({phase:"qr", svg:qrSvg(`${PHONE_APP}#/prijat/${id}/${key}`), until:Date.now() + ttl * 1000});
    waiting = {id, key, end:Date.now() + (ttl + 300) * 1000};
    setTimeout(backPoll, 5000);
  }catch(e){ console.warn("transfer:", e.message); sendShow({phase:"bad", msg}); }
});
action("send-hide", () => { waiting = null; sendShow(null); });

/* ---------- the phone: #/prijat ---------- */
let recv = null;   /* {phase:"load" | "ready" | "done" | "bad", id, key, got, before, msg, again, back:"" | "busy" | "ok" | "bad"} */

/* called by parseRoute: takes the id and key out of the address, so they stay neither in the history nor in the "back" arrows */
function recvTake(id, key){
  if(!id) return;
  recv = /^[\w-]{22}$/.test(id) && /^[\w-]{43}$/.test(key || "") ? {phase:"load", id, key}
    : {phase:"bad", msg:"Odkaz nie je celý. Naskenuj kód ešte raz."};
  history.replaceState(history.state, "", "#/prijat");
}
async function recvLoad(){
  const me = recv, bad = (msg, again) => { if(recv === me) Object.assign(me, {phase:"bad", msg, again:!!again}); };
  me.busy = true;
  me.phase = "load";
  try{
    if(!RELAY_URL) throw new Error("no relay");
    const r = await fetch(`${RELAY_URL}/${me.id}`, {cache:"no-store"});
    if(r.status === 404) bad("Tento kód už bol použitý alebo vypršal. V počítači klikni znova na Poslať do telefónu.");
    else if(!r.ok) bad(RELAY_SAYS[r.status] || "Postup sa nepodarilo stiahnuť. Skús to znova.", true);
    else {
      const data = new Uint8Array(await r.arrayBuffer());
      try{
        const got = await unpackState(data, me.key, "phone");
        if(!isBackup(got)) bad("V prenose nie je postup, ktorý táto verzia pozná. Obnov stránku a pošli ho z počítača znova.");
        else { me.got = migrate(got); me.phase = "ready"; }
      }catch(e){ bad("Prenesený postup sa nedal odomknúť. V počítači klikni znova na Poslať do telefónu."); }
    }
  }catch(e){ bad("Nepodarilo sa spojiť. Skontroluj internet a skús to znova.", true); }
  me.busy = false;
  if(recv === me && ui.route.view === "prijat") render();
}

function copiesTable(got, head){
  const m = stateSummary(got), p = stateSummary(state), when = t => t ? fmtStamp(t) : "—";
  const rows = [["Hodnotené podtémy", "rated"], ["Poznámky", "notes"], ["Testy", "tests"], ["Príklady", "ex"], ["Denník", "log"]].map(([n, k]) => [n, m[k], p[k]]);
  rows.push(["Vlastný plán", m.plan ? "áno" : "nie", p.plan ? "áno" : "nie"], ["Posledná zmena", when(m.last), when(p.last)]);
  return `<table class="recv-tab"><thead><tr><th></th><th>${head}</th><th>Tu teraz</th></tr></thead>
    <tbody>${rows.map(([n, a, b]) => `<tr><th>${n}</th><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table>`;
}
VIEWS.prijat = {
  title: () => "Prenos z počítača",
  render(host){
    if(recv && recv.phase === "load" && !recv.busy) recvLoad();
    const ph = recv && recv.phase, empty = isEmptyState() && !state.plan.def;
    host.innerHTML = `<div class="page info"><header class="page-head"><h1>Prenos z počítača</h1></header>
      <section class="card" id="recvCard" aria-live="polite">${
      ph === "load" ? `<p>Sťahujem a odomykám postup…</p>`
      : ph === "bad" ? `<p class="warn">${esc(recv.msg)}</p>
        <div class="tools">${recv.again ? `<button class="btn" data-act="recv-again">Skúsiť znova</button>` : ""}<a class="btn ghost" href="#/">Na úvod</a></div>`
      : ph === "ready" ? `${copiesTable(recv.got, "Z počítača")}
        ${empty ? `<div class="tools"><button class="btn" data-act="recv-use" data-how="all">Načítať postup</button><a class="btn ghost" href="#/">Zrušiť</a></div>`
          : `<p><b>Spojiť</b> nechá z každej úrovne, poznámky aj testu novšiu verziu, takže nestratíš nič, čo si robil tu, a výsledok pošle aj do počítača. <b>Nahradiť</b> zahodí všetko, čo je tu teraz.</p>
        <div class="tools"><button class="btn" data-act="recv-use" data-how="both">Spojiť</button><button class="btn ghost danger" data-act="recv-use" data-how="all">Nahradiť</button><a class="btn ghost" href="#/">Zrušiť</a></div>`}`
      : ph === "done" ? `<p><b>Hotovo, postup je tu.</b> Ukladá sa v tomto prehliadači, otváraj appku vždy v ňom.</p>
        ${recv.back ? `<p${recv.back === "bad" ? ` class="warn"` : ""}>${{busy:"Posielam spojený postup do počítača…", ok:"Spojený postup je na ceste do počítača. Potvrď ho tam v Nastaveniach.", bad:"Spojený postup sa nepodarilo poslať do počítača."}[recv.back]}</p>` : ""}
        <div class="tools"><a class="btn" href="#/">Začať</a>${recv.back === "bad" ? `<button class="btn ghost" data-act="back-again">Poslať znova</button>` : ""}<button class="btn ghost" data-act="recv-undo">Vrátiť, čo tu bolo</button></div>`
      : `<p>V počítači otvor Nastavenia, klikni na <b>Poslať do telefónu</b> a naskenuj QR kód fotoaparátom telefónu.</p>`}</section></div>`;
  }
};
async function backSend(){
  const me = recv;
  me.back = "busy";
  if(ui.route.view === "prijat") render();
  try{
    const {data} = await packState(me.both, "back", me.key);
    const r = await fetch(`${RELAY_URL}/${me.id}/back`, {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:data});
    if(!r.ok) throw new Error(r.status);
    me.back = "ok";
  }catch(e){ me.back = "bad"; }
  if(recv === me && ui.route.view === "prijat") render();
}
action("back-again", () => { if(recv && recv.back === "bad") backSend(); });
function replaceState(s){
  state = s;
  newEpoch();   /* replaces what other open tabs hold */
  ui.editing = null;
  save();
  render();
}
action("recv-again", () => { recv.phase = "load"; render(); });
action("recv-use", el => {
  if(!recv || recv.phase !== "ready") return;
  const {id, key, got} = recv, both = el.dataset.how === "both" ? combineStates(state, got) : null;
  recv = {phase:"done", id, key, both, before:JSON.stringify(state)};
  replaceState(both || got);
  window.scrollTo(0, 0);
  if(both) backSend();
});
action("recv-undo", () => {
  if(!recv || !recv.before || !confirm("Vrátiť stav spred prenosu? Čo si odvtedy zmenil, sa stratí.")) return;
  const s = migrate(JSON.parse(recv.before));
  recv = null;
  replaceState(s);
  toast("Vrátené, ako to bolo.");
  go("#/");
});
