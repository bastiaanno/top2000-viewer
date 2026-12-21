import fs from "fs";

export function validateConfig(cfg) {
  if (!cfg || typeof cfg !== "object") {
    throw new Error("Invalid config: config is missing or invalid JSON");
  }

  const errors = [];
  const edition = cfg.evergreen ? "evergreen" : "top2000";
  const apiKey = cfg.evergreen ? "radio5" : "radio2";

  if (cfg.evergreen && cfg.top2000)
    errors.push("both evergreen and top2000 are enabled; choose one");
  if (!cfg.evergreen && !cfg.top2000)
    errors.push("neither evergreen nor top2000 is enabled; choose one");
  if (!Number.isInteger(cfg.editionYear))
    errors.push("editionYear must be an integer");
  if (!Number.isFinite(cfg.tz)) errors.push("tz must be a number");
  if (!cfg.ports || !Number.isInteger(cfg.ports.https))
    errors.push("ports.https must be set to a number");
  if (cfg.ports?.http !== undefined && !Number.isInteger(cfg.ports.http))
    errors.push("ports.http must be a number when provided");
  if (
    !cfg.polling ||
    !Number.isInteger(cfg.polling.interval) ||
    cfg.polling.interval <= 0
  )
    errors.push("polling.interval must be a positive integer (ms)");
  if (!cfg.api) errors.push("api settings missing");
  if (cfg.api && !cfg.api[apiKey])
    errors.push(`api.${apiKey} must be configured`);
  if (!cfg.hours) errors.push("hours settings missing");
  if (cfg.hours && !Number.isInteger(cfg.hours[edition]))
    errors.push(`hours.${edition} must be an integer`);

  if (errors.length) throw new Error("Invalid config: " + errors.join("; "));
}

export function getFilePath(config) {
  if (!config.evergreen && !config.top2000)
    throw new Error("No edition type specified!");
  if (!config.editionYear) throw new Error("No editionYear specified!");

  const prefix = config.evergreen ? "evergreen" : "top";
  return `data/${prefix}${config.editionYear}/`;
}

export function loadConfig() {
  const config = JSON.parse(fs.readFileSync("config.json"));
  validateConfig(config);
  return config;
}
