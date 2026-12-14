#!/usr/bin/env node
/* Release notes for one version: its section of CHANGELOG.md followed by the download instructions.
   Used by .github/workflows/desktop.yml for the body of the GitHub release.
   node dev/release-notes.js [version]   (default: package.json's version; a leading "v" is ignored)
   Fails when CHANGELOG.md has no section "## <version> …", so a release is never published without notes. */
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const ver = (process.argv[2] || require(path.join(root, "package.json")).version).replace(/^v/, "");
const lines = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8").replace(/\r\n/g, "\n").split("\n");

const start = lines.findIndex(l => l.startsWith("## ") && l.slice(3).split(/\s/)[0] === ver);
if(start < 0){
  console.error(`CHANGELOG.md has no section "## ${ver}". Add one before releasing.`);
  process.exit(1);
}
let end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
if(end < 0) end = lines.length;
const notes = lines.slice(start + 1, end).join("\n").trim();

const repoUrl = `https://github.com/${process.env.GITHUB_REPOSITORY || "MedardWork/ExtMatMat_Tracker"}`;
const download = `### Stiahnutie
- **Windows** — \`Maturita-…-Windows.exe\` (ak sa objaví „Windows protected your PC“: *More info → Run anyway*)
- **macOS** — \`Maturita-…-macOS.dmg\`, len pre Mac s čipom M (prvýkrát: otvor ju, potom *System Settings → Privacy & Security → Open Anyway*)
- **Linux** — \`Maturita-…-Linux.AppImage\` (\`chmod +x\`, potom spustiť)

Už nainštalovaná aplikácia (od verzie 1.5.3) si novú verziu stiahne sama, ak sa zmenili len jej súbory. Ak treba novú inštaláciu, povie to.

Všetky zmeny: [CHANGELOG.md](${repoUrl}/blob/main/CHANGELOG.md)`;

process.stdout.write(`${notes}\n\n${download}\n`);
