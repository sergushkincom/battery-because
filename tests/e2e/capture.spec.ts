import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const dir = "docs/screenshots";
const owner = "role=owner&portfolio=kestrel&period=7d&loc=en-GB";
const width = 1440;

test.use({
  viewport: { width, height: 1100 },
  deviceScaleFactor: 2,
  colorScheme: "dark",
  locale: "en-GB",
  reducedMotion: "reduce",
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("because-theme", "dark");
    document.documentElement.classList.add("dark");
  });
});

test("capture screens", async ({ page }) => {
    mkdirSync(dir, { recursive: true });
    const shots: { path: string; file: string; height: number; max?: number; scrollTo?: string }[] = [
      { path: `/?${owner}`, file: "portfolio.png", height: 1200, max: 1320 },
      { path: `/assets/lechfeld-1?date=2026-11-18&${owner}`, file: "asset-day.png", height: 1400, max: 1680 },
      { path: `/assets/lechfeld-1/why?${owner}`, file: "why.png", height: 1100, max: 1280 },
      { path: `/assets/lechfeld-1/control?${owner}`, file: "control.png", height: 1400, max: 1560 },
      { path: `/log?${owner}`, file: "audit.png", height: 1100 },
      { path: `/reports/2026-11?${owner}`, file: "reports.png", height: 1200, max: 1400 },
      { path: "/ops?role=operator&portfolio=kestrel&period=7d&loc=en-GB", file: "ops.png", height: 1180 },
      { path: `/assets/tajo-sur/journey?${owner}`, file: "journey.png", height: 1000, max: 1180 },
    ];

    for (const shot of shots) {
      await page.setViewportSize({ width, height: shot.height });
      await page.goto(shot.path);
      await settle(page);
      const height = shot.max ? await fit(page, shot.max) : shot.height;
      if (shot.scrollTo) await scrollMainTo(page, shot.scrollTo);
      await expectCharts(page);
      const footer = await page.getByRole("contentinfo").boundingBox();
      expect(footer, shot.file).toBeTruthy();
      expect(footer!.y + footer!.height, shot.file).toBeLessThanOrEqual(height + 1);
      expect(footer!.y, shot.file).toBeGreaterThan(height - 40);
      await page.screenshot({ path: `${dir}/${shot.file}`, type: "png" });
    }
});

async function fit(page: Page, max: number) {
  const needed = await page.evaluate(() => {
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 48;
    const footer = document.querySelector("footer")?.getBoundingClientRect().height ?? 32;
    const main = document.querySelector("main");
    if (!main) return 1100;
    const inner = main.firstElementChild as HTMLElement | null;
    const style = getComputedStyle(main);
    const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const content = inner ? inner.scrollHeight : main.scrollHeight;
    return Math.ceil(header + footer + content + pad + 2);
  });
  const height = Math.max(860, Math.min(max, needed));
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(200);
  return height;
}

async function expectCharts(page: Page) {
  const chart = page.locator(".recharts-responsive-container");
  if ((await chart.count()) === 0) return;
  const surface = chart.first().locator("svg.recharts-surface[role='application']");
  await expect(surface).toBeVisible();
  await expect.poll(async () => (await chart.first().boundingBox())?.width ?? 0).toBeGreaterThan(200);
  await page.waitForTimeout(400);
}

async function settle(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("link", { name: "Built by Denys Sergushkin" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

async function scrollMainTo(page: Page, heading: string) {
  const target = page.getByRole("heading", { name: heading, exact: true });
  await expect(target).toBeVisible();
  await target.evaluate((el) => {
    const main = document.querySelector("main");
    if (!main) return;
    const top = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
    main.scrollTop = Math.max(0, top - 12);
  });
  await page.waitForTimeout(150);
}
