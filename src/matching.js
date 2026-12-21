import levenshtein from "js-levenshtein";
import { config, songs, hours, io, maxSongsNum, state, rootDir } from "./state.js";
import {
  songAt,
  removeParentheses,
  findHour,
} from "../modules/helpers.js";

export function parseTitle(originalNewTitle) {
  const ranked = originalNewTitle.match(/^#?\s*(\d{1,4})[:\s-]+(.*)$/);
  if (ranked) {
    return { parsedRank: parseInt(ranked[1]), newTitle: ranked[2].trim() };
  }
  const newTitle = isNaN(originalNewTitle.charAt(1))
    ? originalNewTitle
    : originalNewTitle.substring(originalNewTitle.indexOf(" ") + 1);
  return { parsedRank: null, newTitle };
}

export function getSearchRange(date, hour) {
  if (config.testMode) {
    return { searchFrom: maxSongsNum, searchTo: 1 };
  }

  const hourIndex = findHour(date, hour);
  if (hourIndex <= 0) return { searchFrom: undefined, searchTo: undefined };

  const hourStart = hours[hourIndex].start_id - 1;
  const hourEnd = hours[hourIndex + 1] ? hours[hourIndex + 1].start_id - 1 : 1;
  return {
    searchFrom: Math.min(maxSongsNum, hourStart + 5),
    searchTo: Math.max(hourEnd - 5, 1),
  };
}

export function trackDistance(newArtist, newTitle, position) {
  return (
    levenshtein(newArtist, position.track.artist) +
    levenshtein(
      removeParentheses(newTitle),
      removeParentheses(position.track.title)
    )
  );
}

export function findClosestMatch(newArtist, newTitle, parsedRank, searchFrom, searchTo) {
  let closestMatch = -1;
  let closestLevenshtein = Infinity;

  if (parsedRank >= 1 && parsedRank <= maxSongsNum) {
    closestMatch = parsedRank;
    closestLevenshtein = trackDistance(
      newArtist,
      newTitle,
      songs.positions[parsedRank - 1]
    );
    console.log("Parsed rank from API title, using #" + parsedRank);
  }

  for (let i = searchFrom; i >= searchTo; i--) {
    const l = trackDistance(newArtist, newTitle, songs.positions[i - 1]);
    if (l < closestLevenshtein) {
      closestMatch = i;
      closestLevenshtein = l;
    }
    if (l === 0) break;
  }

  return { closestMatch, closestLevenshtein };
}

export function handleLiveSong(track, newArtist, newTitle, parsedRank, date, hour) {
  console.log("We are live!");
  const { searchFrom, searchTo } = getSearchRange(date, hour);
  const { closestMatch, closestLevenshtein } = findClosestMatch(
    newArtist,
    newTitle,
    parsedRank,
    searchFrom,
    searchTo
  );

  if (closestLevenshtein > 25) {
    state.currentSong = {
      title: newTitle,
      artist: newArtist,
      id: "...",
      startTime: Date.parse(track["startdatetime"]),
      stopTime: Date.parse(track["enddatetime"]),
    };
    state.nextSong = null;
  } else {
    state.currentSong = songAt(closestMatch);
    state.previousSong =
      closestMatch < maxSongsNum ? songAt(closestMatch + 1) : state.previousSong;
    state.nextSong = closestMatch > 1 ? songAt(closestMatch - 1) : null;
  }
  io.emit(
    "editionSlogan",
    config.evergreen ? config.slogans.radio5 : config.slogans.radio2
  );
}
