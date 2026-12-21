/* UPDATED BY BASTIAANNO */
import { config, hours, songs, presenters, io } from "./state.js";
import { setupRoutes, setupSocketHandlers, startServer } from "./server.js";
import { getData } from "./polling.js";
import { setupScheduler } from "./scheduler.js";

setupRoutes();
setupSocketHandlers();
startServer();

getData();
setInterval(getData, config.polling.interval);

setupScheduler();

export { config, hours, songs, presenters, io };
