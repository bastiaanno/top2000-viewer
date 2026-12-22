import express from "express";
import { join } from "path";
import { config, app, io, server, state, rootDir } from "./state.js";
import { showHourOverview } from "../modules/helpers.js";

const publicDir = join(rootDir, "public");
const sendFile = (file) => (req, res) => res.sendFile(join(publicDir, file));

export function setupRoutes() {
  app.get("/", sendFile("index.html"));
  app.get("/layout.css", (req, res) =>
    res.sendFile(
      join(publicDir, "css", config.evergreen ? "evergreen.css" : "layout.css")
    )
  );
  app.get("/client.js", sendFile("client.js"));
  app.get("/favicon.ico", sendFile("icons/favicon.ico"));
  app.get("/apple-touch-icon.png", sendFile("icons/apple-touch-icon.png"));
  app.use(express.static(publicDir));
}

export function setupSocketHandlers() {
  io.on("connection", (socket) => {
    console.log(
      "New socket connection established with user agent " +
        socket.request.headers["user-agent"]
    );
    console.log("sending song");
    socket.emit("new song", {
      currentSong: state.currentSong,
      previousSong: state.previousSong,
      nextSong: state.nextSong,
    });
    if (!config.testMode) return;
    console.log("test mode enabled, showing hour overview");
    setTimeout(showHourOverview, 5000);
  });
}

export function startServer() {
  server.listen(config.ports.http, () =>
    console.log(`HTTP server listening on port ${config.ports.http}`)
  );
}
