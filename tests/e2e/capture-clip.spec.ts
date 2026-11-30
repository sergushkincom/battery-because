import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const dir = "docs/screenshots";
const owner = "role=owner&portfolio=kestrel&period=7d&loc=en-GB";
const width = 1440;
const height = 900;

test.use({
  viewport: { width, height },
  colorScheme: "dark",
  locale: "en-GB",
  video: { mode: "on", size: { width, height } },
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("because-theme", "dark");
    document.documentElement.classList.add("dark");
  });
});

test("timeline and why revenue changed", async ({ page }) => {
  await page.goto(`/assets/lechfeld-1?date=2026-11-18&${owner}`);
  await settle(page);
  const chart = page.getByRole("img", { name: "Dispatch timeline for the selected day" });
  await scrollMainTo(page, "Dispatch");
  await expect(chart.locator("svg.recharts-surface[role='application']")).toBeVisible();
  await expect.poll(async () => (await chart.boundingBox())?.width ?? 0).toBeGreaterThan(200);
  await page.waitForTimeout(500);
  const box = await chart.boundingBox();
  if (box) {
    await page.mouse.move(box.x + 120, box.y + box.height * 0.55);
    await page.waitForTimeout(500);
    await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.55, { steps: 18 });
    await page.waitForTimeout(600);
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.48, { steps: 18 });
    await page.waitForTimeout(500);
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.48);
  }
  await page.waitForTimeout(800);
  await page.goto(`/assets/lechfeld-1/why?${owner}`);
  await expect(page.getByRole("heading", { name: "Why revenue changed" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByRole("link", { name: "Why was Tuesday low?" }).click();
  await expect(page.getByText("Inverter fault")).toBeVisible();
  await page.waitForTimeout(1000);

  const video = page.video();
  await page.close();
  if (!video) throw new Error("Playwright did not record the clip");
  const webm = `${dir}/because.webm`;
  await video.saveAs(webm);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss",
      "0.6",
      "-i",
      webm,
      "-vf",
      "fps=8,scale=1440:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
      `${dir}/because.gif`,
    ],
    { stdio: "inherit" },
  );
  rmSync(webm);
});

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
