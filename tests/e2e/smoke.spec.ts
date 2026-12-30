import { expect, test, type Page } from "@playwright/test";
import { formatCount } from "../../lib/format";
import { rollup } from "../../lib/explain";
import { getDataset } from "../../lib/mock/generate";
import { portfolioExplain } from "../../lib/page-model";
import { readQuery } from "../../lib/query";

const routes: { path: string; heading: string }[] = [
  { path: "/", heading: "Kestrel Fund I" },
  { path: "/assets", heading: "Assets" },
  { path: "/markets", heading: "Markets" },
  { path: "/ops", heading: "Attention" },
  { path: "/log", heading: "Audit log" },
  { path: "/reports", heading: "Reports" },
  { path: "/reports/2026-11", heading: "November 2026" },
  { path: "/assets/lechfeld-1?date=2026-11-18", heading: "Lechfeld 1" },
  { path: "/assets/lechfeld-1/why", heading: "Why revenue changed" },
  { path: "/assets/lechfeld-1/control", heading: "Autonomy and control" },
  { path: "/assets/lechfeld-1/log", heading: "Lechfeld 1 audit log" },
  { path: "/assets/lechfeld-1/journey", heading: "Go-live" },
  { path: "/assets/tajo-sur/journey", heading: "Go-live" },
];

test("main screens render with a reason near the numbers", async ({ page }) => {
  for (const route of routes) {
    await page.goto(route.path);
    await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
  }
  await page.goto("/");
  await expect(page.getByText(/Revenue fell|Revenue rose|versus/)).toBeVisible();
  await page.goto("/assets/does-not-exist");
  await expect(page.getByRole("heading", { name: "That page is not in the book" })).toBeVisible();
});

test("each screen names itself in the page title", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Because — battery revenue, with the reason");
  const seen = new Map<string, string>();
  for (const { path } of routes) {
    await page.goto(path);
    const title = await page.title();
    expect(seen.get(title), `${path} and ${seen.get(title)} share "${title}"`).toBeUndefined();
    seen.set(title, path);
  }
  await page.goto("/assets/lechfeld-1/why");
  await expect(page).toHaveTitle("Lechfeld 1: Why revenue changed · Because");
  await page.goto("/assets");
  await expect(page).toHaveTitle("Assets · Because");
});

test("audit log exports a csv", async ({ page }) => {
  await page.goto("/log");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toContain(".csv");
});

test("investor report exports a pdf", async ({ page }) => {
  await page.goto("/reports/2026-11");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PDF" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toContain(".pdf");
});

test("report exports a csv and switches audience", async ({ page }) => {
  await page.goto("/reports/2026-11?portfolio=elbe");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("because-2026-11.csv");
  await page.getByRole("navigation", { name: "Audience" }).getByRole("link", { name: "Board" }).click();
  await expect(page).toHaveURL(/audience=board/);
  await expect(page.getByText("Board view: availability")).toBeVisible();
});

function bookFigures() {
  const q = readQuery({});
  const view = portfolioExplain(getDataset(), q);
  const metrics = rollup(view.actual);
  return {
    revenue: formatCount("eur", metrics.totalCents, metrics.totalCents, q.locale),
    plan: formatCount("signed-eur", metrics.totalCents - metrics.planCents, metrics.totalCents - metrics.planCents, q.locale),
    benchmark: formatCount(
      "signed-eur",
      metrics.totalCents - metrics.benchmarkCents,
      metrics.totalCents - metrics.benchmarkCents,
      q.locale,
    ),
    energy: formatCount("mwh", metrics.dischargedMwh, metrics.dischargedMwh, q.locale),
    headline: view.explanation.headline,
  };
}

function figure(page: Page, id: string) {
  return page.locator(`[data-kpi="${id}"] [data-shown]`);
}

function digits(text: string): number {
  const n = Number(text.replace(/[^\d]/g, ""));
  return text.includes("−") ? -n : n;
}

test("reduced motion shows the finished portfolio figures", async ({ page }) => {
  const book = bookFigures();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const revenue = figure(page, "revenue");
  await expect(page.locator("[data-kpi='revenue'] .kpi-reason")).toHaveAttribute("data-state", "ready");
  await expect(revenue).toHaveText(book.revenue);
  await expect(figure(page, "plan")).toHaveText(book.plan);
  await expect(figure(page, "benchmark")).toHaveText(book.benchmark);
  await expect(figure(page, "energy")).toHaveText(book.energy);
  await expect(page.locator("[data-kpi='revenue'] .kpi-reason")).toHaveText(book.headline);
  await page.waitForTimeout(500);
  await expect(revenue).toHaveText(book.revenue);
  await expect(page.locator("[data-kpi='revenue'] .kpi-reason")).toHaveCSS("opacity", "1");
});

test("a phone shows the whole reason on every portfolio figure", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const portfolio of ["kestrel", "elbe"]) {
    for (const loc of ["en-GB", "de-DE"]) {
      await page.goto(`/?role=owner&portfolio=${portfolio}&period=7d&loc=${loc}`);
      const reasons = page.locator("[data-kpi] .kpi-reason");
      await expect(reasons).toHaveCount(5);
      await expect(page.locator("[data-kpi='revenue'] .kpi-reason")).toHaveAttribute("data-state", "ready");
      const cut = await reasons.evaluateAll((items) =>
        items.filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      );
      expect(cut).toEqual([]);
    }
  }
});

test("portfolio figures count up from zero, then the reason slides in", async ({ page }) => {
  const book = bookFigures();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const samples: Record<string, string[]> = { revenue: [], plan: [], benchmark: [], energy: [] };
    (window as unknown as { __kpi: typeof samples }).__kpi = samples;
    const started = performance.now();
    const tick = () => {
      let done = true;
      for (const id of Object.keys(samples)) {
        const card = document.querySelector(`[data-kpi="${id}"]`);
        const text = card?.querySelector("[data-shown]")?.textContent?.trim();
        if (text && samples[id][samples[id].length - 1] !== text) samples[id].push(text);
        if (card?.querySelector(".kpi-reason")?.getAttribute("data-state") !== "in") done = false;
      }
      if (!done && performance.now() - started < 4000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto("/");
  for (const id of ["revenue", "plan", "benchmark", "energy"] as const) {
    await expect(page.locator(`[data-kpi="${id}"] .kpi-reason`)).toHaveAttribute("data-state", "in");
    await expect(figure(page, id)).toHaveText(book[id]);
    await expect(page.locator(`[data-kpi="${id}"] .kpi-reason`)).toHaveCSS("opacity", "1");
  }
  await expect(page.locator("[data-kpi='revenue'] .kpi-reason")).toHaveText(book.headline);
  const samples = await page.evaluate(() => (window as unknown as { __kpi: Record<string, string[]> }).__kpi);
  for (const id of ["revenue", "plan", "benchmark", "energy"] as const) {
    const seen = samples[id];
    const landed = digits(book[id]);
    expect(seen.some((text) => digits(text) === 0)).toBe(true);
    expect(seen.some((text) => {
      const value = Math.abs(digits(text));
      return value > 0 && value < Math.abs(landed);
    })).toBe(true);
    expect(digits(seen[seen.length - 1])).toBe(landed);
  }
});

test("skip link is the first tab stop", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("search and number-format names include the visible label", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Search pages, assets, reports" })).toBeVisible();
  await expect(page.getByRole("link", { name: /EN\. Numbers in English format/ })).toBeVisible();
});

test("markets country links are named and large enough to tap", async ({ page }) => {
  await page.goto("/markets");
  const germany = page.getByRole("navigation", { name: "Country" }).getByRole("link", { name: "DE" });
  await expect(germany).toHaveAttribute("aria-current", "page");
  const box = await germany.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
});

test("footer links the readme, the repository, and the author on every role", async ({ page }) => {
  const paths = ["/?role=owner&portfolio=kestrel&period=7d&loc=en-GB", "/assets?role=stadtwerk&portfolio=elbe", "/ops?role=operator"];
  for (const path of paths) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    const github = footer.getByRole("link", { name: "GitHub" });
    const readme = footer.getByRole("link", { name: "README" });
    const author = footer.getByRole("link", { name: "Built by Denys Sergushkin" });
    await expect(github).toBeVisible();
    await expect(readme).toBeVisible();
    await expect(author).toBeVisible();
    await expect(footer.getByText("MIT licensed · Design prototype")).toBeVisible();
    await expect(github).toHaveAttribute("href", "https://github.com/sergushkincom/battery-because");
    await expect(readme).toHaveAttribute("href", "https://github.com/sergushkincom/battery-because#readme");
    await expect(author).toHaveAttribute("href", "https://sergushkin.dev");
    for (const link of [github, readme, author]) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noreferrer");
    }
    const footerBox = await footer.boundingBox();
    const mainBox = await page.locator("#content").boundingBox();
    expect(footerBox && mainBox && footerBox.y).toBeGreaterThanOrEqual((mainBox?.y ?? 0) + (mainBox?.height ?? 0) - 1);
    expect(footerBox!.height).toBeLessThanOrEqual(32.5);
  }

  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/?role=owner&portfolio=kestrel&period=7d&loc=en-GB");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "README" })).toBeVisible();
  const before = await page.evaluate(() => {
    const main = document.querySelector("#content");
    if (!main) return 0;
    main.scrollTop = main.scrollHeight;
    const last = main.lastElementChild?.lastElementChild;
    return last ? last.getBoundingClientRect().bottom : 0;
  });
  const top = (await footer.boundingBox())?.y ?? 0;
  expect(before).toBeLessThanOrEqual(top + 1);

  const github = footer.getByRole("link", { name: "GitHub" });
  await github.focus();
  await page.keyboard.press("Tab");
  await expect(footer.getByRole("link", { name: "README" })).toBeFocused();
  const outline = await footer.getByRole("link", { name: "README" }).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("the top bar fits, with the role switcher in view, from tablet to desktop", async ({ page }) => {
  await page.goto("/");
  for (const width of [768, 1023, 1024, 1179, 1180, 1279, 1280, 1366, 1439, 1440, 1536]) {
    await page.setViewportSize({ width, height: 800 });
    const role = page.locator("#role");
    await expect(role).toBeVisible();
    const fit = await page.locator("#topbar").evaluate((bar) => ({
      overflow: bar.scrollWidth - bar.clientWidth,
      roleRight: bar.querySelector("#role")!.getBoundingClientRect().right,
    }));
    expect(fit.overflow, `overflow at ${width}px`).toBe(0);
    expect(fit.roleRight, `role switcher at ${width}px`).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 768, height: 800 });
  const nav = (await page.locator("#app-nav").boundingBox())!;
  const last = (await page.locator("#app-nav").getByRole("link", { name: "Window" }).boundingBox())!;
  expect(last.x + last.width).toBeLessThanOrEqual(nav.x + nav.width);
});
