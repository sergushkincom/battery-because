import { mkdirSync, writeFileSync } from "node:fs";
import { getDataset } from "../lib/mock/generate";
import { COUNTRIES, DEMO_TODAY, MAINTENANCE_START, addDays, offsetHours, slotIso } from "../lib/time";

const ds = getDataset();
const forecastKeepFrom = COUNTRIES.map((country) => slotIso(MAINTENANCE_START, 0, offsetHours(country, MAINTENANCE_START))).sort()[0];
const slim = {
  ...ds,
  intervals: [],
  prices: [],
  weather: [],
  capacity: [],
  decisions: [],
  // Control prices a maintenance window from these slots. Earlier forecast days live on the asset-day files.
  forecastIntervals: ds.forecastIntervals.filter((row) => row.ts >= forecastKeepFrom),
};

mkdirSync("public", { recursive: true });
writeFileSync("public/book-slim.json", JSON.stringify(slim));

const dates = [...ds.days, ...ds.forecastDates];
let files = 0;

for (const asset of ds.assets) {
  for (const date of dates) {
    const start = slotIso(date, 0, offsetHours(asset.country, date));
    const end = slotIso(addDays(date, 1), 0, offsetHours(asset.country, addDays(date, 1)));
    const historical = date <= DEMO_TODAY;
    const dir = `public/days/${asset.id}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      `${dir}/${date}.json`,
      JSON.stringify({
        intervals: historical ? ds.intervals.filter((row) => row.assetId === asset.id && row.ts >= start && row.ts < end) : [],
        forecastIntervals: ds.forecastIntervals.filter((row) => row.assetId === asset.id && row.ts >= start && row.ts < end),
        prices: ds.prices.filter((row) => row.country === asset.country && row.ts >= start && row.ts < end),
        weather: ds.weather.filter((row) => row.country === asset.country && row.ts >= start && row.ts < end),
        decisions: ds.decisions.filter((row) => row.assetId === asset.id && row.ts < end && row.endTs >= start),
      }),
    );
    files += 1;
  }
}

for (const country of COUNTRIES) {
  for (const date of dates) {
    const start = slotIso(date, 0, offsetHours(country, date));
    const end = slotIso(addDays(date, 1), 0, offsetHours(country, addDays(date, 1)));
    const dir = `public/markets/${country}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      `${dir}/${date}.json`,
      JSON.stringify({
        prices: ds.prices.filter((row) => row.country === country && row.ts >= start && row.ts < end),
        capacity: ds.capacity.filter((row) => row.country === country && row.blockStart >= start && row.blockStart < end),
      }),
    );
    files += 1;
  }
}

console.log(`wrote public/book-slim.json (${(JSON.stringify(slim).length / 1024).toFixed(0)} KB) and ${files} day files`);
