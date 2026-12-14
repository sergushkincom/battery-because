import { expect, test } from "@playwright/test";

test("forecast and plan numbers open how they were made, and metered numbers do not", async ({ page }) => {
  await page.goto("/");
  const revenue = page.locator("[data-kpi='revenue']");
  await expect(revenue.getByRole("button", { name: /How this/ })).toHaveCount(0);
  const energy = page.locator("[data-kpi='energy']");
  await expect(energy.getByRole("button", { name: /How this/ })).toHaveCount(0);

  const plan = page.locator("[data-kpi='plan']").getByRole("button", { name: /How this plan/ });
  await expect(plan).toBeVisible();
  await plan.focus();
  const dialog = page.getByRole("dialog", { name: "How this number was made" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Partial", { exact: true })).toBeVisible();
  await expect(dialog.getByText("%")).toHaveCount(0);
  const why = dialog.getByRole("link", { name: /Why view/ });
  await expect(why).toHaveAttribute("href", /\/assets\/.+\/why/);
  await expect(why).toHaveAttribute("href", /compare=forecast/);
  await expect(why).toBeInViewport();
  await page.keyboard.press("Tab");
  await expect(why).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await plan.click();
  await expect(page.getByRole("dialog", { name: "How this number was made" })).toBeVisible();
  await page.keyboard.press("Escape");

  const benchmark = page.locator("[data-kpi='benchmark']").getByRole("button", { name: /How this market benchmark/ });
  await benchmark.click();
  const bench = page.getByRole("dialog", { name: "How this number was made" });
  await expect(bench.getByText("Hindsight", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/markets");
  await expect(page.getByRole("button", { name: /How this/ })).toHaveCount(0);

  await page.goto("/assets/lechfeld-1?date=2026-11-18");
  const settledRevenue = page.locator("article").filter({ has: page.getByRole("heading", { name: "Revenue", exact: true }) });
  await expect(settledRevenue.getByRole("button", { name: /How this/ })).toHaveCount(0);
  const settledPlan = page.locator("article").filter({ has: page.getByRole("heading", { name: "Vs plan", exact: true }) });
  await expect(settledPlan.getByRole("button", { name: /How this plan/ })).toBeVisible();

  await page.goto("/assets/lechfeld-1?date=2026-11-20");
  const forward = page.locator("article").filter({ has: page.getByRole("heading", { name: "Revenue", exact: true }) });
  await forward.getByRole("button", { name: /How this forecast/ }).click();
  const forecast = page.getByRole("dialog", { name: "How this number was made" });
  await expect(forecast.getByText("Forward", { exact: true })).toBeVisible();
  await expect(forecast.getByRole("link", { name: /settled book/ })).toBeVisible();
});
