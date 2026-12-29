/* Progress by QR code: the relay (relay/worker.mjs, with a made-up KV), and what combining two copies keeps.
   The whole path with encryption and two browsers: node dev/transfer-check.js */
const test = require("node:test"), assert = require("node:assert/strict");
const {openApp} = require("./app.js");
const PAGES = "https://medardwork.github.io";
const kv = () => { const m = new Map(), ttl = []; return {m, ttl, put:async (k, v, o) => { m.set(k, v); ttl.push(o.expirationTtl); }, get:async k => m.has(k) ? m.get(k) : null, delete:async k => { m.delete(k); }}; };
let ip = 0;
const relay = async (env, addr = "ip" + ++ip) => {
  const w = (await import("../../relay/worker.mjs")).default;
  return (method, path, {origin = PAGES, body, headers = {}} = {}) => w.fetch(new Request("https://relay.example" + path, {method, body, headers:{...(origin ? {origin} : {}), "cf-connecting-ip":addr, ...headers}}), env);
};

test("relay: what is stored can be read once, and expires after 10 minutes", async () => {
  const env = {TRANSFER:kv()}, ask = await relay(env);
  const r = await ask("POST", "/", {body:new Uint8Array([1, 2, 3])}), {id, ttl} = await r.json();
  assert.equal(r.status, 201);
  assert.match(id, /^[\w-]{22}$/);
  assert.deepEqual([ttl, env.TRANSFER.ttl], [600, [600]]);
  const g = await ask("GET", "/" + id);
  assert.deepEqual([...new Uint8Array(await g.arrayBuffer())], [1, 2, 3]);
  assert.equal(g.headers.get("access-control-allow-origin"), PAGES);
  assert.equal((await ask("GET", "/" + id)).status, 404);
  assert.equal(env.TRANSFER.m.size, 0);
});

test("relay: the way back has its own place, empty (204) until the phone sends", async () => {
  const env = {TRANSFER:kv()}, ask = await relay(env), {id} = await (await ask("POST", "/", {body:"to phone"})).json();
  assert.equal((await ask("GET", `/${id}/back`)).status, 204);
  assert.equal((await ask("POST", `/${id}/back`, {body:"to computer"})).status, 201);
  assert.equal(await (await ask("GET", "/" + id)).text(), "to phone");
  assert.equal(await (await ask("GET", `/${id}/back`)).text(), "to computer");
  assert.equal((await ask("GET", `/${id}/back`)).status, 204);
});

test("relay: other sites, link previews, big, empty and too many requests are refused", async () => {
  const env = {TRANSFER:kv()}, ask = await relay(env);
  const {id} = await (await ask("POST", "/", {body:"x"})).json();
  assert.equal((await ask("GET", "/" + id, {origin:"https://evil.example"})).status, 403);
  assert.equal((await ask("GET", "/" + id, {origin:""})).status, 403);
  assert.equal((await ask("GET", "/" + id, {origin:"https://medardwork.github.io.evil.example"})).status, 403);
  assert.equal(env.TRANSFER.m.size, 1);   /* none of them used it up */
  assert.equal((await ask("POST", "/", {body:new Uint8Array(2 * 1024 * 1024 + 1)})).status, 413);
  assert.equal((await ask("POST", "/", {body:""})).status, 400);
  assert.equal((await ask("POST", "/" + id, {body:"x"})).status, 404);   /* nobody overwrites a transfer */
  assert.equal((await ask("GET", "/", {origin:""})).status, 200);
  const flood = await relay(env), codes = [];
  for(let i = 0; i < 42; i++) codes.push((await flood("GET", `/${id}/back`)).status);
  assert.deepEqual([codes[39], codes[40]], [204, 429]);
});

test("the page and the Content-Security-Policy name the same relay", () => {
  assert.equal(openApp().run(() => RELAY_URL), require("../../server/app.js").RELAY);
});

/* the computer and the phone, after an import on one of them: different epochs, work on both sides since */
test("Spojiť keeps the newer version of each piece whatever the epochs, and a deletion stays a deletion", () => {
  const out = openApp().run(() => {
    const mk = (epoch, slv, slvAt, notes, del = {}) => migrate({v:4, epoch, slv, slvAt, notes, del});
    const now = Date.now(), k = subsOf("a5")[0].k, k2 = subsOf("a5")[1].k, n = (id, u, title) => ({id, title, body:"", c:1, u});
    const mac = mk(500, {["a5/" + k]:3, ["a5/" + k2]:1}, {["a5/" + k]:now - 10, ["a5/" + k2]:now - 90}, {a5:[n("x", now - 50, "mac"), n("m", now - 5, "len mac")]}, {gone:now - 1});
    const phone = mk(900, {["a5/" + k]:2, ["a5/" + k2]:4}, {["a5/" + k]:now - 20, ["a5/" + k2]:now - 30}, {a5:[n("x", now - 40, "telefón"), n("gone", now - 60, "zmazaná v macu")]});
    return [combineStates(phone, mac), combineStates(mac, phone)].map(s => [s.slv["a5/" + k], s.slv["a5/" + k2], s.notes.a5.map(x => x.title).sort()]);
  });
  const want = [3, 4, ["len mac", "telefón"]];
  assert.deepEqual(out, [want, want]);
});
