# top2000-viewer

A website to show the currently playing song in the Top 2000. My instance is running at https://top2000.bastiaanno.nl.

The Top 2000 is an annual event on the Dutch radio station Radio 2 where listeners vote on their favourite songs; then the 2000 best songs are played. See [this site](http://www.radio2.nl/top2000).

The server fetches the currently-playing song from the Radio 2 (or Radio 5) API and matches it to the Top 2000 (or Evergreen Top 1000) song list using Levenshtein distance. Clients receive real-time updates over Socket.io.

## Project structure

```
src/          Server source code (entry point: src/index.js)
modules/      Shared helper functions
scripts/      Utility scripts (data fetching, conversion)
public/       Static web assets (HTML, CSS, JS, icons)
data/         Edition data (songs, hours, votes, presenters per year)
certs/        TLS certificates (.pem files, gitignored)
config.json   Application configuration
```

## Installation

Requires [Bun](https://bun.sh) (v1.0+).

1. Clone this repository: `git clone https://github.com/bastiaanno/top2000-viewer.git`
2. Install dependencies: `bun install`
3. Place TLS certificates in `certs/`:
   - `Top2000-key.pem`
   - `Top2000.pem`
   - `Top2000-chain.pem`
4. Edit `config.json` (see below)
5. Run: `bun start`

## Configuration

All settings are in `config.json`:

| Key | Description |
|---|---|
| `ports.https` | HTTPS port to listen on (required) |
| `ports.http` | HTTP port (optional, not currently used) |
| `tz` | Hours offset from Dutch local time (Europe/Amsterdam). Use `-1` if server is UTC, `0` if already in Dutch time. |
| `top2000` | Enable Top 2000 edition (mutually exclusive with `evergreen`) |
| `evergreen` | Enable Evergreen Top 1000 edition (mutually exclusive with `top2000`) |
| `editionYear` | Year of the edition data to load from `data/` (e.g. `2025` loads `data/top2025/`) |
| `testMode` | When `true`, treats the event as live year-round and uses a fixed test voter |
| `hideShadow` | When `true`, emits a `hideShadow` event to clients on each poll |
| `hours.evergreen` | Total number of hours in the Evergreen edition |
| `hours.top2000` | Total number of hours in the Top 2000 edition |
| `api.radio2` | API hostname for Radio 2 |
| `api.radio5` | API hostname for Radio 5 |
| `slogans.radio2` | Slogan displayed for the Top 2000 edition |
| `slogans.radio5` | Slogan displayed for the Evergreen edition |
| `polling.interval` | Milliseconds between API polls (must be a positive integer) |

## Data files

Each edition directory under `data/` (e.g. `data/top2025/`) must contain:

- `songs-unpruned.json` — full song list with chart positions
- `hours.json` — hour boundaries (start IDs per broadcast hour)
- `votes.json` — listener votes per song
- `presenters.json` — DJ schedule per hour

Use the scripts in `scripts/` to fetch and convert data from the NPO API:

```
bun scripts/songParser.js 2026 top2000   # Fetch raw data
bun scripts/build_hours.js 2026 top2000  # Generate hour boundaries
bun scripts/convert.js 2026 top2000      # Generate simplified song list
```

## Docker

Pull the pre-built image from GitHub Container Registry:

```
docker pull ghcr.io/bastiaanno/top2000-viewer:latest
docker run -p 3001:3001 \
  -v $(pwd)/certs:/app/certs \
  -v $(pwd)/config.json:/app/config.json \
  -v $(pwd)/data:/app/data \
  ghcr.io/bastiaanno/top2000-viewer:latest
```

Or build locally:

```
docker build -t top2000-viewer .
docker run -p 3001:3001 -v $(pwd)/certs:/app/certs -v $(pwd)/config.json:/app/config.json top2000-viewer
```

Images are published automatically on push to `master` (tagged `master` and `latest`) and on version tags (e.g. `v1.2.0` publishes `1.2.0`, `1.2`, and `latest`).
