# The relay between the computer and the phone

`worker.mjs` is a small Cloudflare Worker that holds a locked copy of the progress for at most 10 minutes, between the computer that
shows the QR code and the phone that scans it. It never sees the key. The free plan is enough (no card): 100,000 requests and
1,000 stored copies a day; past that, transfers fail until the next day and nothing is charged.

## Setup, once (about 5 minutes)

1. Make a free account at <https://dash.cloudflare.com/sign-up> and confirm the e-mail.
2. **Workers & Pages → Create application → Start with Hello World! → Get started.** Name it `maturita-prenos` and press **Deploy**.
   If Cloudflare asks for a `workers.dev` subdomain, pick a neutral one: the address ends up in this public repository.
3. Find **Workers KV** in the menu → **Create instance**, name it `prenos`, **Create**.
4. Back in the Worker `maturita-prenos`: **Bindings → Add binding → KV namespace → Add binding**. Variable name `TRANSFER` (exactly),
   namespace `prenos`, **Add binding**.
5. In the Worker press **Edit code**, delete what is there, paste the whole of [worker.mjs](worker.mjs), press **Deploy**.
6. Open the Worker's address (`https://maturita-prenos.<subdomain>.workers.dev`). It must say
   "Relay is running, storage is connected."

Then the address goes, without a slash at the end, to `RELAY_URL` in `js/data/relay.js` **and** `RELAY` in `server/app.js`
(the app's Content-Security-Policy; a change there means the desktop app must be reinstalled once).

A copy of the app at another web address also has to be added to `ORIGIN` in `worker.mjs`, and `PHONE_APP` in `js/data/relay.js` set.

Checks: `node dev/logic-check.js transfer`, `node dev/transfer-check.js`.
