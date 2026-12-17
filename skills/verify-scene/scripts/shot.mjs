#!/usr/bin/env node
// Screenshot a page with headless Chromium (WebGL via SwiftShader) and print console and page errors.
//
// node shot.mjs <url> <out.png> [options]
//   --wait <ms>        time to let the page settle after load (default 2500; give 3D 3000–6000)
//   --size <w>x<h>     viewport (default 1512x945; phone: 390x844)
//   --scroll <target>  scroll before the shot: a pixel offset or a CSS selector
//   --full             full-page screenshot
//   --reduced          emulate prefers-reduced-motion: reduce
//   --dark | --light   emulate prefers-color-scheme
//   --clear-storage    clear localStorage and sessionStorage before load
//   --click <selector> click an element after load (repeatable, runs in order)
//
// Exit code 2 when the page logged errors, so scripts and agents notice.
// Playwright is resolved from the current working directory first, so run it from the project.

import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

function loadPlaywright() {
  for (const base of [process.cwd() + "/", import.meta.url]) {
    try {
      return createRequire(base)("playwright");
    } catch {}
  }
  console.error("Playwright not found. In the project: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const args = process.argv.slice(2);
const positional = [];
const opts = { wait: 2500, size: "1512x945", scroll: null, full: false, reduced: false, scheme: null, clear: false, clicks: [] };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--wait") opts.wait = Number(args[++i]);
  else if (a === "--size") opts.size = args[++i];
  else if (a === "--scroll") opts.scroll = args[++i];
  else if (a === "--full") opts.full = true;
  else if (a === "--reduced") opts.reduced = true;
  else if (a === "--dark") opts.scheme = "dark";
  else if (a === "--light") opts.scheme = "light";
  else if (a === "--clear-storage") opts.clear = true;
  else if (a === "--click") opts.clicks.push(args[++i]);
  else positional.push(a);
}
const [url, out = "shot.png"] = positional;
if (!url) {
  console.error("usage: node shot.mjs <url> <out.png> [--wait ms] [--size WxH] [--scroll px|selector] [--full] [--reduced] [--dark|--light] [--clear-storage] [--click selector]");
  process.exit(1);
}
const [w, h] = opts.size.split("x").map(Number);

const { chromium } = loadPlaywright();
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({
  viewport: { width: w, height: h },
  deviceScaleFactor: 1,
  reducedMotion: opts.reduced ? "reduce" : "no-preference",
  colorScheme: opts.scheme ?? "no-preference",
});

const logs = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
page.on("requestfailed", (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText ?? ""}`));

if (opts.clear) await page.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch((e) => logs.push(`[goto] ${e.message}`));
// hide framework dev overlays (Next.js dev indicator, Vite error overlay stays visible on purpose)
await page.addStyleTag({ content: "nextjs-portal{display:none !important}" }).catch(() => {});

for (const sel of opts.clicks) {
  await page.click(sel, { timeout: 10000 }).catch((e) => logs.push(`[click ${sel}] ${e.message}`));
}
if (opts.scroll != null) {
  if (/^-?\d+$/.test(opts.scroll)) await page.evaluate((y) => window.scrollTo(0, y), Number(opts.scroll));
  else await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: "start" }), opts.scroll);
}
await page.waitForTimeout(opts.wait);

const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth).catch(() => 0);
mkdirSync(dirname(resolve(out)), { recursive: true });
await page.screenshot({ path: out, fullPage: opts.full, timeout: 90000 });
await browser.close();

console.log(`saved ${out} (${w}x${h}${opts.reduced ? ", reduced motion" : ""})`);
if (overflow > 0) console.log(`HORIZONTAL OVERFLOW: ${overflow}px`);
const errors = logs.filter((l) => !l.startsWith("[warning]"));
if (logs.length) console.log(logs.slice(0, 20).join("\n") + (logs.length > 20 ? `\n… ${logs.length - 20} more` : ""));
process.exit(errors.length ? 2 : 0);
