import { expect, test } from "@playwright/test";
import { formatPlanVariance } from "../../lib/format";
import { getDataset } from "../../lib/mock/generate";
import { portfolioExplain } from "../../lib/page-model";
import { readQuery } from "../../lib/query";

function kestrelRows() {
  const view = portfolioExplain(getDataset(), readQuery({}));
  return view.rows.map((row) => ({
    name: row.asset.name,
    state: row.state,
    revenueCents: row.metrics.totalCents,
    planCents: row.metrics.planCents,
  }));
}

test("asset table exposes sort state, search reset, and vs-plan variance", async ({ page }) => {
  const rows = kestrelRows();
  const live = rows.filter((row) => row.state !== "not_live");
  const byRevenue = [...rows].sort((a, b) => b.revenueCents - a.revenueCents);

  await page.goto("/assets");
  const table = page.locator("table.table-grid");
  const revenueHeader = table.getByRole("columnheader", { name: "Revenue" });
  await expect(revenueHeader).toHaveAttribute("aria-sort", "descending");
  await expect(revenueHeader.locator("svg")).toHaveCount(1);
  await expect(table.getByRole("columnheader", { name: "Asset" })).toHaveAttribute("aria-sort", "none");
  await expect(table.getByRole("columnheader", { name: "Attention" })).not.toHaveAttribute("aria-sort");

  const names = table.locator("tbody tr td:first-child");
  await expect(names).toHaveText(byRevenue.map((row) => row.name));

  await table.getByRole("button", { name: "Asset" }).click();
  await expect(table.getByRole("columnheader", { name: "Asset" })).toHaveAttribute("aria-sort", "descending");
  await expect(revenueHeader).toHaveAttribute("aria-sort", "none");
  await table.getByRole("button", { name: "Asset" }).click();
  await expect(table.getByRole("columnheader", { name: "Asset" })).toHaveAttribute("aria-sort", "ascending");

  for (const row of live) {
    const line = table.getByRole("row", { name: new RegExp(row.name) });
    await expect(line.getByText(formatPlanVariance(row.revenueCents - row.planCents))).toBeVisible();
  }
  await expect(table.getByRole("row", { name: /Tajo Sur/ }).getByText("vs plan")).toHaveCount(0);

  await expect(page.getByRole("button", { name: "Reset filters" })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search assets" }).fill("Lech");
  await expect(table.getByRole("link", { name: "Lechfeld 1" })).toBeVisible();
  await expect(table.getByRole("link", { name: "Oderbruch" })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.getByRole("searchbox", { name: "Search assets" })).toHaveValue("");
  await expect(table.getByRole("link", { name: "Oderbruch" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search assets" }).fill("no-such-asset");
  await expect(page.getByText("No assets match these filters.")).toBeVisible();
  await table.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.getByRole("searchbox", { name: "Search assets" })).toHaveValue("");
  await expect(table.getByRole("link", { name: "Puglia Nord" })).toBeVisible();
});
