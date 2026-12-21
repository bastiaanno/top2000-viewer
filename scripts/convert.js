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

const positions = songsUnpruned.positions.map((song) => ({
  edition: String(year),
  id: parseInt(song.position.current),
  title: song.track.title,
  artist: song.track.artist,
  previous: parseInt(song.position.previous),
  broadcastUnixTime: song.broadcastUnixTime,
  coverUrl: song.track.coverUrl,
  detailUrl: song.track.detailUrl,
  historyUrl: song.track.historyUrl,
}));

fs.writeFileSync(
  join(dataDir, "songs.json"),
  JSON.stringify(positions, null, 2)
);

console.log(`Wrote ${positions.length} songs to ${dataDir}/songs.json`);
