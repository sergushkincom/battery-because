import { expect, test } from "@playwright/test";

test("nav and status icons play without looping or shifting layout", async ({ page }) => {
  await page.goto("/?period=7d");

  const portfolio = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Portfolio" });
  await expect(portfolio).toBeVisible();
  const icon = portfolio.locator("[data-icon='portfolio']");
  await expect(icon).toHaveAttribute("aria-hidden", "true");

  const box = (node: Element) => ({ w: (node as HTMLElement).offsetWidth, h: (node as HTMLElement).offsetHeight });
  const before = await portfolio.evaluate(box);
  await portfolio.hover();
  const during = await portfolio.evaluate(box);
  expect(during).toEqual(before);

  const tile = await icon.locator("rect").first().evaluate((node) => getComputedStyle(node).animationName);
  expect(tile).toBe("mi-tile");

  const attention = page.locator("header [data-icon='needs-attention']");
  await expect(attention).toBeVisible();
  const motion = await attention.evaluate((node) => {
    const style = getComputedStyle(node);
    return { name: style.animationName, count: style.animationIterationCount };
  });
  expect(motion.name).toBe("mi-nudge");
  expect(motion.count).not.toBe("infinite");
  await expect(page.locator(".animate-ping")).toHaveCount(0);

  const below = page.locator("[data-icon='below-plan']").first();
  await expect(below).toBeVisible();
  const belowBefore = await below.evaluate(box);
  await below.hover();
  const belowDuring = await below.evaluate(box);
  expect(belowDuring).toEqual(belowBefore);
  await expect(page.locator("tbody").getByText(/Below plan/).first()).toBeVisible();

  await page.goto("/?portfolio=elbe&period=ytd");
  const onPlan = page.locator("[data-icon='on-plan']").first();
  await expect(onPlan).toBeVisible();
  const onBefore = await onPlan.evaluate(box);
  await onPlan.hover();
  const onDuring = await onPlan.evaluate(box);
  expect(onDuring).toEqual(onBefore);
  await expect(page.locator("tbody").getByText("On plan", { exact: true }).first()).toBeVisible();
});

test("reduced motion keeps the icons still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?period=7d");
  const portfolio = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Portfolio" });
  await portfolio.hover();
  const tile = await portfolio.locator("[data-icon='portfolio'] rect").first().evaluate((node) => getComputedStyle(node).animationName);
  expect(tile).toBe("none");
  const attention = page.locator("header [data-icon='needs-attention']");
  const name = await attention.evaluate((node) => getComputedStyle(node).animationName);
  expect(name).toBe("none");
});

test("a status icon plays when the status changes", async ({ page }) => {
  await page.goto("/assets/lechfeld-1/control");
  await page.getByLabel("Day-ahead bidding within strategy").selectOption("approval");
  await expect(page.locator(".is-playing [data-icon='needs-approval']")).toBeVisible();

  await page.getByRole("button", { name: "Confirm window" }).click();
  await expect(page.locator(".is-playing [data-icon='maintenance']")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Confirmed" })).toBeVisible();
});
