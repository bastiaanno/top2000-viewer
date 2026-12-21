import https from "https";
import { config, io, votes, state } from "./state.js";
import { songAt, isLastSongInHour, isLive } from "../modules/helpers.js";
import { parseTitle, handleLiveSong } from "./matching.js";

export function emitAssumeNextSong(date) {
  if (!state.currentSong.id || state.currentSong.id === "...") return;
  const minute = date.getMinutes();
  if (isLastSongInHour(state.currentSong.id) && !(minute >= 2 && minute < 30)) return;

  const id = state.currentSong.id;
  const payload = {
    currentSong: songAt(id - 1),
    previousSong: songAt(id),
  };
  if (id >= 2) payload.nextSong = songAt(id - 2);
  io.emit("new song", payload);
}

export function fetchCurrentTrack() {
  const host = config.evergreen ? "www.nporadio5.nl" : "www.nporadio2.nl";
  const options = {
    host,
    port: 443,
    path: "/api/tracks",
    headers: { "User-Agent": "Top2000-viewer/1.0" },
  };
  console.log("Requesting from https://" + host + options.path + "/");

  https
    .get(options, (response) => {
      response.setEncoding("utf8");
      let data = "";
      response.on("data", (chunk) => (data += chunk));
      response.on("end", () => handleApiResponse(response, data));
    })
    .on("error", (e) => {
      console.log("requested current song, but got error: " + e.message);
      io.emit("error", e.message);
    });
}

function handleApiResponse(response, data) {
  if (response.statusCode === 200) return handleResponse(data);
  console.log("requested current song, but got error: " + response.statusCode);
  console.log(response.headers);
  io.emit(
    "error",
    "Requested current song, but got error: " + response.statusMessage
  );
}

export function getData() {
  if (config.hideShadow) io.emit("hideShadow", true);

  const date = new Date();
  const now = date.getTime();
  console.log(
    "current time = " + now + ", song ending at = " + state.currentSong.stopTime
  );
  if (now < state.currentSong.stopTime + 3000) return;

  emitAssumeNextSong(date);

  if (now < state.lastRequestTime + 5000) return;
  state.lastRequestTime = now;

  fetchCurrentTrack();
}

function logUnknownVoters() {
  if (!state.nextSong?.voters?.length) return;
  state.nextSong.voters.forEach((voter) => {
    if (!votes.find((x) => x.abbreviation == voter)) {
      console.log("voter '" + voter + "' not found");
    }
  });
}

function parseJsonResponse(data) {
  try {
    return JSON.parse(data);
  } catch (e) {
    console.log("Error while parsing JSON: " + e.message);
    console.log("    in JSON string: " + data);
    io.emit("error", "Returned JSON was invalid: " + e.message);
    return null;
  }
}

export function handleResponse(data) {
  console.log("SUCCESS: got response for currently playing song");
  const json = parseJsonResponse(data);
  if (!json) return;

  const track = json?.data?.[0];
  if (!track) {
    console.log("No track data in API response");
    io.emit("error", "No track data in API response");
    return;
  }

  const newArtist = track["artist"];
  const { parsedRank, newTitle } = parseTitle(track["title"]);
  console.log("current song: " + newArtist + " - " + newTitle);

  if (state.previousArtist === newArtist && state.previousTitle === newTitle) return;

  state.previousArtist = newArtist;
  state.previousTitle = newTitle;
  state.previousSong = state.currentSong;

  console.log("this is indeed a new song!");

  const d = new Date();
  d.setTime(d.getTime() - config.tz * 60 * 60 * 1000);
  const date = d.getDate();
  const hour = d.getHours();
  const month = d.getMonth() + 1;

  if (isLive(month, date, hour)) {
    handleLiveSong(track, newArtist, newTitle, parsedRank, date, hour);
  } else {
    state.currentSong = { title: newTitle, artist: newArtist };
    state.nextSong = null;
  }

  state.currentSong.startTime = Date.parse(track["startdatetime"]);
  state.currentSong.stopTime = Date.parse(track["enddatetime"]);
  console.log("Informing websocket subscribers");
  io.emit("new song", {
    currentSong: state.currentSong,
    previousSong: state.previousSong,
    nextSong: state.nextSong,
  });
  logUnknownVoters();
}
