import { expect, test } from "@playwright/test";

test("the day battery follows charge while the day plays", async ({ page }) => {
  await page.goto("/assets/lechfeld-1?date=2026-11-18");
  const meter = page.getByRole("meter", { name: /State of charge/ });
  await expect(meter).toBeVisible();
  const close = Number(await meter.getAttribute("aria-valuenow"));
  expect(close).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Play the day" }).click();
  await expect(page.getByRole("button", { name: "Pause the day" })).toBeVisible();
  await expect(page.getByText("Playing the day.")).toBeVisible();
  await expect.poll(async () => Number(await meter.getAttribute("aria-valuenow")), { timeout: 8_000 }).not.toBe(close);

  await page.getByRole("button", { name: "Pause the day" }).click();
  await expect(page.getByRole("button", { name: "Play the day" })).toBeVisible();
  const pausedClock = await page.locator("[data-clock]").textContent();
  await page.getByRole("button", { name: "Next interval" }).click();
  await expect(page.locator("[data-clock]")).not.toHaveText(pausedClock ?? "");
});

test("reduced motion keeps the charge fill and skips the slosh", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/assets/lechfeld-1?date=2026-11-18");
  const meter = page.getByRole("meter", { name: /State of charge/ });
  await expect(meter).toBeVisible();
  await expect(meter.locator("canvas")).toHaveAttribute("data-motion", "reduce");
  const before = await meter.getAttribute("aria-valuenow");
  await page.getByRole("button", { name: "Play the day" }).click();
  await expect.poll(async () => meter.getAttribute("aria-valuenow"), { timeout: 8_000 }).not.toBe(before);
  await expect(meter.locator("canvas")).toHaveAttribute("data-motion", "reduce");
});
