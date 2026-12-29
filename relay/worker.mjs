/* ============================================================
   RELAY — a Cloudflare Worker that carries progress between the Mac app and the phone (js/transfer.js).
   It only ever sees locked data: the page encrypts with a one-time key that travels in the QR code.
     POST /            the locked bytes → 201 {id, ttl}
     GET  /<id>        the bytes, once: they are deleted as they are read
     POST /<id>/back   what the phone sends back → 201
     GET  /<id>/back   that, once; 204 until it is there (the computer keeps asking)
     GET  /            opened in a browser: says whether the storage is connected
   Storage: a KV namespace bound as TRANSFER; whatever nobody picks up expires after TTL seconds.
   Setup: relay/README.md. This file is pasted into Cloudflare as it is, so it imports nothing.
   ============================================================ */
const TTL = 600;                      /* seconds */
const MAX = 2 * 1024 * 1024;          /* bytes; a year of notes packs into far less */
const PER_MINUTE = 40;                /* requests from one address; a waiting computer makes 12 */
/* the pages that may use it: GitHub Pages, the desktop app, the app run locally (npm start, Docker) */
const ORIGIN = /^(https:\/\/medardwork\.github\.io|app:\/\/tracker|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

/* kept in the memory of one running copy of the Worker, so it slows a flood down rather than stops it;
   what does stop it is Cloudflare's free daily limit, after which requests fail and nothing is charged */
const seen = new Map();
function tooMany(ip, now = Date.now()){
  if(seen.size > 5000) seen.clear();
  const hits = (seen.get(ip) || []).filter(t => now - t < 60000);
  hits.push(now);
  seen.set(ip, hits);
  return hits.length > PER_MINUTE;
}

function newId(){
  const b = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/* the body, or null once it grows past MAX (Content-Length may be missing or lie) */
async function readBody(req){
  if(+req.headers.get("content-length") > MAX) return null;
  const parts = [];
  let n = 0;
  if(req.body) for(const r = req.body.getReader();;){
    const {done, value} = await r.read();
    if(done) break;
    n += value.length;
    if(n > MAX){ await r.cancel(); return null; }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for(const p of parts){ out.set(p, at); at += p.length; }
  return out;
}

export default {
  async fetch(req, env){
    const path = new URL(req.url).pathname, origin = req.headers.get("origin") || "";
    const head = {"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff", "Vary":"Origin"};
    const say = (status, text) => new Response(text, {status, headers:{...head, "Content-Type":"text/plain; charset=utf-8"}});
    if(!origin && path === "/" && req.method === "GET") return say(200, env.TRANSFER ? "Relay is running, storage is connected." : "Relay is running, but the KV binding TRANSFER is missing.");
    /* a link preview or a mistyped address sends no Origin, so it can't use up a transfer */
    if(!ORIGIN.test(origin)) return say(403, "Not allowed from here");
    head["Access-Control-Allow-Origin"] = origin;
    if(req.method === "OPTIONS") return new Response(null, {status:204, headers:{...head, "Access-Control-Allow-Methods":"GET, POST", "Access-Control-Allow-Headers":"Content-Type", "Access-Control-Max-Age":"86400"}});
    if(!env.TRANSFER) return say(500, "The KV binding TRANSFER is missing");
    if(tooMany(req.headers.get("cf-connecting-ip") || "")) return say(429, "Too many requests, wait a minute");
    try{
      const m = /^\/([\w-]{22})(\/back)?$/.exec(path), key = m && m[1] + (m[2] ? ".back" : "");
      if(req.method === "POST" && (path === "/" || m && m[2])){
        const body = await readBody(req);
        if(!body) return say(413, "Too large");
        if(!body.length) return say(400, "Empty");
        const id = m ? m[1] : newId();
        await env.TRANSFER.put(key || id, body, {expirationTtl:TTL});
        return new Response(JSON.stringify({id, ttl:TTL}), {status:201, headers:{...head, "Content-Type":"application/json"}});
      }
      if(req.method === "GET" && m){
        const data = await env.TRANSFER.get(key, "arrayBuffer");
        if(!data && m[2]) return new Response(null, {status:204, headers:head});
        if(!data) return say(404, "Not here (any more)");
        await env.TRANSFER.delete(key);
        return new Response(data, {headers:{...head, "Content-Type":"application/octet-stream"}});
      }
    }catch(e){
      return say(503, "Storage is not available");   /* also the daily limit of the free plan */
    }
    return say(404, "Not found");
  }
};
