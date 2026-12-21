import fs from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

const year = process.argv[2] || new Date().getFullYear();
const edition = process.argv[3] || "top2000";

const config = JSON.parse(fs.readFileSync(join(rootDir, "config.json")));
const isEvergreen = edition === "evergreen" || config.evergreen;
const prefix = isEvergreen ? "evergreen" : "top";
const apiHost = isEvergreen ? "www.nporadio5.nl" : "www.nporadio2.nl";

const url = isEvergreen
  ? `https://${apiHost}/api/charts/evergreen-top-1000-van-${year}`
  : `https://${apiHost}/api/charts/npo-radio-2-top-2000-van-${year}-12-25`;

console.log(`Fetching ${url} ...`);

const req = await fetch(url, {
  headers: {
    Accept: "*/*",
    "User-Agent": "Top2000-viewer/1.0",
  },
});

if (!req.ok) {
  console.error(`HTTP ${req.status}: ${req.statusText}`);
  process.exit(1);
}

const data = await req.json();

const dataDir = join(rootDir, "data", `${prefix}${year}`);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Save the raw API response — build_hours.js and convert.js process it further.
fs.writeFileSync(
  join(dataDir, "songs-unpruned.json"),
  JSON.stringify(data, null, 2)
);

console.log(`Saved ${data.positions?.length ?? 0} positions to ${dataDir}/songs-unpruned.json`);
console.log(`Next: run build_hours.js and convert.js from the ${dataDir} directory.`);
