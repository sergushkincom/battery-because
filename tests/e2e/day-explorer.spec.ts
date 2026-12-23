import { expect, test } from "@playwright/test";

test("dispatch filters highlight matching bars and Previous Next step through them", async ({ page }) => {
  await page.goto("/assets/lechfeld-1?date=2026-11-18");
  await expect(page.getByRole("heading", { level: 1, name: "Lechfeld 1" })).toBeVisible();
  const filters = page.getByRole("group", { name: "Dispatch filter" });
  await expect(filters.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");
  await filters.getByRole("button", { name: "Charge", exact: true }).click();
  await expect(filters.getByRole("button", { name: "Charge", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/quarter-hours charged/)).toBeVisible();
  await expect(page.getByRole("img", { name: /quarter-hours charged/ })).toBeVisible();

  const chart = page.getByRole("img", { name: "Dispatch timeline for the selected day" });
  await expect(chart.locator("svg.recharts-surface[role='application']")).toBeVisible();
  const opacities = await chart.locator(".dispatch-bar").evaluateAll((nodes) =>
    nodes.map((node) => Number(getComputedStyle(node).fillOpacity || node.getAttribute("fill-opacity") || "1")),
  );
  expect(opacities.some((value) => value > 0.9)).toBe(true);
  expect(opacities.some((value) => value > 0 && value < 0.4)).toBe(true);

  await page.getByRole("button", { name: "Next interval" }).click();
  await expect(page.getByRole("heading", { name: /Charged|Discharged|Held/ }).or(page.getByText("No trade decision was logged in this quarter-hour."))).toBeVisible();
  await expect(page.getByText("1 of 24")).toBeVisible();
  await page.getByRole("button", { name: "Next interval" }).click();
  await expect(page.getByText("2 of 24")).toBeVisible();
  await page.getByRole("button", { name: "Previous interval" }).click();
  await expect(page.getByText("1 of 24")).toBeVisible();

  await filters.getByRole("button", { name: "Disagreement", exact: true }).click();
  await expect(page.getByText(/disagreed with the morning forecast/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Charged" })).toHaveCount(0);
  await page.getByRole("button", { name: "Next interval" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText(/^1 of /)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText(/^2 of /)).toBeVisible();
  await expect(page.getByRole("button", { name: "Previous interval" })).toBeEnabled();
});

test("reduced motion still dims unmatched dispatch bars", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/assets/lechfeld-1?date=2026-11-18");
  await page.getByRole("group", { name: "Dispatch filter" }).getByRole("button", { name: "Discharge", exact: true }).click();
  const chart = page.getByRole("img", { name: "Dispatch timeline for the selected day" });
  await expect(chart.locator(".dispatch-bar").first()).toBeVisible();
  const duration = await chart.locator(".dispatch-bar").first().evaluate((node) => getComputedStyle(node).transitionDuration);
  expect(duration === "0s" || duration === "0ms").toBe(true);
});
