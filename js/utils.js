/* ============================================================
   HELPERS — escaping, search normalisation, dates, Slovak plurals
   ============================================================ */
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function debounce(fn, ms){
  let t = null;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* ---------- dates ---------- */
function isoOf(ts){
  const n = new Date(ts);
  return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;
}
function todayIso(){ return isoOf(Date.now()); }
/* A longer explanation folds under its first sentence: the person (2026-11-26) wants help texts of more than two
   lines out of the way ("dobré vedieť, ale zavadzia to"). lead stays visible, rest opens with "viac". */
function foldTxt(lead, rest, cls = ""){
  if(!rest) return `<p class="${cls}">${lead}</p>`;
  return `<details class="fold ${cls}"><summary>${lead} <span class="fold-tg"></span></summary><div class="fold-body">${rest}</div></details>`;
}
/* the same, split after the first sentence of html */
function foldFirst(html, cls = ""){
  const m = html.match(/^(.+?[.!?…])\s+(?=[A-ZÁÄČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ<„])/);
  return m ? foldTxt(m[1], html.slice(m[0].length), cls) : `<p class="${cls}">${html}</p>`;
}

function fmtIso(iso){
  const [y,m,d] = iso.split("-").map(Number);
  return `${d}. ${m}. ${y}`;
}
function dateOf(iso){
  const [y,m,d] = iso.split("-").map(Number);
  return new Date(y, m-1, d);
}
/* whole days from a to b (both "YYYY-MM-DD") */
function dayDiff(a, b){ return Math.round((dateOf(b) - dateOf(a)) / 86400000); }

const WEEKDAYS = ["nedeľa","pondelok","utorok","streda","štvrtok","piatok","sobota"];
const MONTHS = ["január","február","marec","apríl","máj","jún","júl","august","september","október","november","december"];
const weekdayOf = iso => WEEKDAYS[dateOf(iso).getDay()];
const monthOf = iso => { const d = dateOf(iso); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

/* "dnes", "včera", "pred 3 dňami", otherwise the date */
function fmtAgo(iso){
  const n = dayDiff(iso, todayIso());
  if(n === 0) return "dnes";
  if(n === 1) return "včera";
  if(n > 1 && n < 7) return `pred ${n} dňami`;
  return fmtIso(iso);
}

/* a moment: "dnes o 14:05", "včera o 9:12", otherwise "28. 10. 2026 o 14:05" */
function fmtStamp(ts){
  const d = new Date(ts), iso = isoOf(ts);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2,"0")}`;
  const n = dayDiff(iso, todayIso());
  return `${n === 0 ? "dnes" : n === 1 ? "včera" : fmtIso(iso)} o ${time}`;
}

/* ---------- Slovak plurals ---------- */
const plural = (n, one, few, many) => n === 1 ? one : (n >= 2 && n <= 4 ? few : many);
const skWeeks  = n => plural(n, "týždeň", "týždne", "týždňov");
const skDays   = n => plural(n, "deň", "dni", "dní");
const skPieces = n => plural(n, "téma", "témy", "tém");
const skNotes  = n => plural(n, "poznámka", "poznámky", "poznámok");
const skEntries= n => plural(n, "záznam", "záznamy", "záznamov");

/* ---------- text ---------- */
/* first words of a topic name, for chips and "najprv:" hints: cut at the first ":", "—" or ","
   outside brackets, so "(sss, sus, …)" stays whole */
const shortName = x => {
  let d = 0, i = 0;
  for(const n = x.n; i < n.length; i++){
    const c = n[i];
    if(c === "(") d++;
    else if(c === ")") d = Math.max(0, d - 1);
    else if(!d && (c === ":" || c === "—" || c === ",")) break;
  }
  return x.n.slice(0, i).trim();
};

/* strip markdown down to a one-line snippet */
function plainText(md, max = 160){
  const s = String(md)
    .replace(/^\s*:::\s*n[aá]stroj[\s\S]*?^\s*:::\s*$/gim, "")
    .replace(/\[\[([a-c]\d+)\]\]/g, (_, id) => BY_ID[id] ? shortName(BY_ID[id]) : id)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*>\s*\[![^\]]+\]\s*/gm, "")
    .replace(/^\s*(#{1,3}|>|[-*+]\s+\[[ xX]\]|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/\$\$/g, "").replace(/\*\*|==|~~|`/g, "")
    .replace(/\s+/g, " ").trim();
  return s.length > max ? s.slice(0, max).trimEnd() + "…" : s;
}
