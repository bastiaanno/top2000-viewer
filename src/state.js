import fs from "fs";
import https from "https";
import express from "express";
import * as socket_io from "socket.io";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { loadConfig, getFilePath } from "./config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const rootDir = join(__dirname, "..");

// --- Configuration ---
export const config = loadConfig();

// --- Express / HTTPS / Socket.io ---
export const app = express();
const certs = {
  key: fs.readFileSync(join(rootDir, "certs/Top2000-key.pem")),
  cert: fs.readFileSync(join(rootDir, "certs/Top2000.pem")),
  ca: fs.readFileSync(join(rootDir, "certs/Top2000-chain.pem")),
};
export const httpsServer = https.Server(certs, app);
export const io = new socket_io.Server(httpsServer);

// --- Data files ---
const filePath = getFilePath(config);
export const songs = JSON.parse(
  fs.readFileSync(join(rootDir, filePath + "songs-unpruned.json"))
);
export const hours = JSON.parse(
  fs.readFileSync(join(rootDir, filePath + "hours.json"))
);
export const votes = JSON.parse(
  fs.readFileSync(join(rootDir, filePath + "votes.json"))
);
export const presenters = JSON.parse(
  fs.readFileSync(join(rootDir, filePath + "presenters.json"))
);
export const maxSongsNum = config.evergreen ? 1000 : 2000;

// --- Initialize voters on songs ---
songs.positions.slice(0, maxSongsNum).forEach((pos) => {
  pos.voters = config.testMode ? ["te"] : [];
});
votes.forEach((vote) =>
  vote.votes.forEach((voteId) =>
    songs.positions[voteId - 1].voters.push(vote.abbreviation)
  )
);

// --- Mutable runtime state ---
// Uses an object (not live bindings) so importers can mutate properties.
export const state = {
  lastRequestTime: 0,
  currentSong: { title: "...", artist: "...", startTime: 0, stopTime: 0 },
  previousSong: { title: "", artist: "", startTime: 0, stopTime: 0 },
  nextSong: { title: "", artist: "", startTime: 0, stopTime: 0 },
  previousTitle: "",
  previousArtist: "",
};
