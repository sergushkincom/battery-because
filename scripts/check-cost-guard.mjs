/**
 * Fails if a change would put a server runtime or paid image optimisation
 * back on the host. The site is a static export: no middleware, no proxy,
 * no request-time rendering, and no Next image optimiser.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const hits = [];

const SERVER_FILES = [
  "middleware.ts",
  "middleware.js",
  "middleware.mjs",
  "proxy.ts",
  "proxy.js",
  "proxy.mjs",
  "src/middleware.ts",
  "src/middleware.js",
  "src/middleware.mjs",
  "src/proxy.ts",
  "src/proxy.js",
  "src/proxy.mjs",
];

for (const file of SERVER_FILES) {
  if (existsSync(join(ROOT, file))) hits.push(`${file}: server entry is not allowed on a static host`);
}

const SKIP_DIRS = new Set([".git", "node_modules", ".next", "out", "dist", "playwright-report", "test-results", "coverage"]);
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/i;

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) walk(path, out);
    else if (CODE.test(name)) out.push(path);
  }
  return out;
}

const configPath = ["next.config.ts", "next.config.js", "next.config.mjs"].find((file) => existsSync(join(ROOT, file)));
if (!configPath) {
  hits.push("next.config is missing");
} else {
  const config = readFileSync(join(ROOT, configPath), "utf8");
  if (!/unoptimized\s*:\s*true/.test(config)) {
    hits.push(`${configPath}: images.unoptimized must be true so the host does not run image optimisation`);
  }
}

for (const file of walk(ROOT, [])) {
  const rel = relative(ROOT, file);
  if (rel === "scripts/check-cost-guard.mjs") continue;
  const text = readFileSync(file, "utf8");
  if (/\bforce-dynamic\b/.test(text)) hits.push(`${rel}: force-dynamic turns a page into request-time SSR`);
  const usesImage = /from\s+["']next\/image["']/.test(text) || /require\(\s*["']next\/image["']\s*\)/.test(text);
  if (usesImage && configPath) {
    const config = readFileSync(join(ROOT, configPath), "utf8");
    if (!/unoptimized\s*:\s*true/.test(config)) {
      hits.push(`${rel}: next/image is unguarded image optimisation`);
    }
  }
}

if (hits.length) {
  console.error("Cost guard failed:");
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}

console.log("Cost guard ok.");
