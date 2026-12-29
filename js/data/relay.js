/* The relay that carries progress to the phone (relay/worker.mjs, js/transfer.js). "" = none, and nothing about it is shown.
   The same address stands in server/app.js (RELAY), whose Content-Security-Policy must allow it. */
const RELAY_URL = "https://maturita-prenos.mistykatsi.workers.dev";
/* where the QR code leads: the app on GitHub Pages */
const PHONE_APP = "https://medardwork.github.io/ExtMatMat_Tracker/";
