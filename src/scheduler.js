import schedule from "node-schedule";
import { config, io } from "./state.js";
import { showHourOverview } from "../modules/helpers.js";

export function setupScheduler() {
  const everyHour = new schedule.RecurrenceRule();
  everyHour.minute = 0;
  schedule.scheduleJob(everyHour, showHourOverview);

  schedule.scheduleJob(new schedule.RecurrenceRule(), () => {
    console.log("time update");
    const d = new Date();
    d.setTime(d.getTime() - config.tz * 60 * 60 * 1000);
    io.emit("time", {
      hour: d.getHours(),
      minute: d.getMinutes(),
      second: d.getSeconds(),
    });
  });
}
