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
const dataDir = join(rootDir, "data", `${prefix}${year}`);

const songsUnpruned = JSON.parse(
  fs.readFileSync(join(dataDir, "songs-unpruned.json"))
);

const hours = [];
let dateHour = null;
let i = 0;
let hour = null;

songsUnpruned.positions.reverse().forEach((position) => {
  const date = new Date(position.broadcastUnixTime);
  const currentHour = date.getHours();

  if (currentHour !== dateHour) {
    if (hour) {
      hours.push(hour);
    }
    dateHour = currentHour;
    i++;
    hour = {
      day: date.getDate(),
      hour: currentHour,
      start_id: position.position.current,
      hourOfTotal: i,
    };
  }
});

// Push the last hour object
if (hour) {
  hours.push(hour);
}

fs.writeFileSync(
  join(dataDir, "hours.json"),
  JSON.stringify(hours, null, 2)
);

console.log(`Wrote ${hours.length} hours to ${dataDir}/hours.json`);
