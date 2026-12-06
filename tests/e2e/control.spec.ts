import { expect, test } from "@playwright/test";

test.describe("maintenance clock in English", () => {
  test.use({ locale: "en-GB" });

  test("shows Europe/Berlin wall time on a 24-hour clock", async ({ page }) => {
    await page.goto("/assets/lechfeld-1/control");
    const end = page.locator("[data-wall='end']");
    await expect(end).toHaveAttribute("data-time", "13:00");
    await expect(end).toContainText("13:00");
    await end.click();
    const panel = page.locator("[data-wall-panel='end']");
    await expect(panel).toContainText("13:00");
    await expect(panel).toContainText("Europe/Berlin · 24-hour");
    expect(await panel.innerText()).not.toMatch(/\bAM\b|\bPM\b/);
  });
});

test.describe("maintenance clock in a US locale", () => {
  test.use({ locale: "en-US" });

  test("start and end stay 24-hour, and a window is priced into the audit", async ({ page }) => {
    await page.goto("/assets/lechfeld-1/control");
    await expect(page.getByRole("heading", { level: 1, name: "Autonomy and control" })).toBeVisible();
    await expect(page.locator("input[type='datetime-local']")).toHaveCount(0);

    const start = page.locator("[data-wall='start']");
    const end = page.locator("[data-wall='end']");
    await expect(start).toHaveAttribute("data-time", "09:00");
    await expect(end).toHaveAttribute("data-time", "13:00");
    await expect(start).toContainText("09:00");
    await expect(end).toContainText("13:00");
    await expect(page.getByText("Europe/Berlin, on a 24-hour clock")).toBeVisible();

    const before = await page.locator("[data-forecast]").getAttribute("data-forecast");
    expect(before).toBeTruthy();

    await end.click();
    const panel = page.locator("[data-wall-panel='end']");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Europe/Berlin · 24-hour");
    await expect(panel.getByRole("button", { name: "17:00" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "00:00" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "23:00" })).toBeVisible();
    const panelText = await panel.innerText();
    expect(panelText).not.toMatch(/\bAM\b|\bPM\b/);

    await panel.getByRole("button", { name: "08:00" }).click();
    await expect(page.locator("#maintenance-range")).toHaveText("End must be after the start.");
    await expect(page.getByRole("button", { name: "Confirm window" })).toBeDisabled();
    await expect(page.locator("[data-forecast]")).toHaveCount(0);

    await panel.getByRole("button", { name: "17:00" }).click();
    await panel.getByRole("button", { name: "17:30" }).click();
    await expect(end).toHaveAttribute("data-time", "17:30");
    await expect(end).toContainText("17:30");
    await expect(panel.locator("[data-wall-readout]")).toHaveText("17:30");
    const openText = await panel.innerText();
    expect(openText).not.toMatch(/\bAM\b|\bPM\b/);

    const forecast = page.locator("[data-forecast]");
    await expect(forecast).toBeVisible();
    await expect(forecast).not.toHaveAttribute("data-forecast", before!);
    await expect(forecast).toContainText("€");

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await page.getByRole("button", { name: "Confirm window" }).click();
    await expect(page.getByRole("status")).toContainText("Confirmed");
    await expect(page.getByText(/Confirmed .*17:30/)).toBeVisible();

    const saved = await page.evaluate(() => localStorage.getItem("because-demo-v1") ?? "");
    expect(saved).toContain("Maintenance window confirmed");
    expect(saved).toContain("Trading during this window stays Never alone.");

    await page.goto("/assets/lechfeld-1/log");
    await expect(page.locator("p.font-medium", { hasText: "Maintenance window confirmed" })).toBeVisible();
    await expect(page.getByText("Trading during this window stays Never alone.").first()).toBeVisible();
  });
});
