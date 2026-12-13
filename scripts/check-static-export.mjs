/**
 * Fails the build if the site can grow a server again.
 * Cloudflare Pages would run functions/ or _worker.js, and a Next server build
 * is what the free CPU limit was spent on.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const configPath = "next.config.ts";
const config = readFileSync(configPath, "utf8");
if (!/output\s*:\s*["']export["']/.test(config)) {
  console.error(`${configPath} must set output: "export".`);
  process.exit(1);
}

const hits = [];

function walk(dir) {
  let names;
  try {
    names = readdirSync(dir);
  } catch {
    console.error("Build output out/ is missing. Run npm run build first.");
    process.exit(1);
  }
  for (const name of names) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) {
      if (name === "functions") hits.push(path + "/");
      else walk(path);
    } else if (name === "_worker.js") {
      hits.push(path);
    }
  }
}

walk("out");

if (hits.length > 0) {
  console.error("Static build contains a server runtime:");
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}

console.log("Static export guard ok.");
